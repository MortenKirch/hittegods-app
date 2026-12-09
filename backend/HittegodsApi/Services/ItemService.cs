using System.Globalization;
using System.Net.Http.Headers;
using System.Text.Json;
using HittegodsApi.Models;

namespace HittegodsApi.Services;

public class ItemService(
    HttpClient http,
    IHttpClientFactory httpClients,
    NotificationService notifications,
    ILogger<ItemService> logger)
{
    private static readonly JsonSerializerOptions SnakeCase =
        new(JsonSerializerDefaults.Web) { PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower };

    private static readonly JsonSerializerOptions SnakeCaseWithoutNulls = new(SnakeCase)
    {
        DefaultIgnoreCondition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull,
    };

    public async Task<Guid> CreateItemAsync(Guid userId, string accessToken, CreateItemRequest item)
    {
        var newItem = new NewItem
        {
            UserId = userId,
            CategoryId = item.CategoryId,
            Type = item.Type,
            Title = item.Title,
            Description = item.Description,
            Region = item.Region?.Replace("Region ", "").Trim(),
            City = item.City,
            PostalCode = item.PostalCode,
            Address = item.Address,
            Latitude = item.Latitude,
            Longitude = item.Longitude,
            LocationExact = item.LocationExact && item.Latitude != null && item.Longitude != null,
            OccurredAt = item.OccurredAt,
            CreatedInOrganizationId = item.OrganizationId,
            IsPublic = item.OrganizationId is null,
        };

        using var itemRequest = new HttpRequestMessage(HttpMethod.Post, "rest/v1/items?select=id");
        itemRequest.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);
        itemRequest.Headers.Add("Prefer", "return=representation");
        itemRequest.Content = JsonContent.Create(newItem, options: SnakeCaseWithoutNulls);

        using var itemResponse = await http.SendAsync(itemRequest);
        await ThrowIfFailed(itemResponse, "Oprettelse af genstanden");
        var created = await itemResponse.Content.ReadFromJsonAsync<List<CreateItemResponse>>(SnakeCase);
        var itemId = created![0].Id;

        if (item.Photo is null) return itemId;

        var extension = Path.GetExtension(item.Photo.FileName);
        var filePath = $"{userId}/{itemId}/{Guid.NewGuid()}{(extension == "" ? ".jpg" : extension)}";

        using var uploadRequest = new HttpRequestMessage(
            HttpMethod.Post, $"storage/v1/object/item-images/{filePath}");
        uploadRequest.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);
        uploadRequest.Content = new StreamContent(item.Photo.OpenReadStream());
        var contentType = string.IsNullOrEmpty(item.Photo.ContentType) ? "image/jpeg" : item.Photo.ContentType;
        uploadRequest.Content.Headers.ContentType = new MediaTypeHeaderValue(contentType);

        using var uploadResponse = await http.SendAsync(uploadRequest);
        await ThrowIfFailed(uploadResponse, "Upload af billedet");

        using var imageRequest = new HttpRequestMessage(HttpMethod.Post, "rest/v1/item_images");
        imageRequest.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);
        imageRequest.Content = JsonContent.Create(
            new { item_id = itemId, file_path = filePath, file_name = item.Photo.FileName });

        using var imageResponse = await http.SendAsync(imageRequest);
        await ThrowIfFailed(imageResponse, "Gemning af billedet på genstanden");

        return itemId;
    }

    private static async Task ThrowIfFailed(HttpResponseMessage response, string what)
    {
        if (response.IsSuccessStatusCode) return;
        var details = await response.Content.ReadAsStringAsync();
        throw new HttpRequestException($"{what} fejlede ({(int)response.StatusCode}): {details}");
    }

    public async Task<ItemPage> GetItemsAsync(ItemQuery query, string accessToken, Guid? ownerId = null)
    {
        var select = "id,type,title,description,address,city,latitude,longitude,occurred_at,created_at,created_in_organization_id,"
                   + "...categories(category_name:name),images:item_images(file_path)";

        var isOrganization = query.Organization is not null;

        var filters = isOrganization ? "status=eq.active"
            : ownerId is { } owner ? $"status=eq.active&user_id=eq.{owner}"
            : "is_public=eq.true&status=eq.active";

        if (query.Type is "lost" or "found")
            filters += $"&type=eq.{query.Type}";

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var text = new string(query.Search.Where(c => !",()*\"".Contains(c)).ToArray()).Trim();
            var like = Uri.EscapeDataString($"*{text}*");
            filters += $"&or=(title.ilike.{like},description.ilike.{like},address.ilike.{like},city.ilike.{like})";
        }

        if (query.From is { } from)
            filters += $"&occurred_at=gte.{Uri.EscapeDataString(from.ToString("o"))}";
        if (query.To is { } to)
            filters += $"&occurred_at=lt.{Uri.EscapeDataString(to.ToString("o"))}";

        if (query.Region.Count > 0)
            filters += $"&region=in.{InList(query.Region.SelectMany(r => new[] { r, $"Region {r}" }))}";
        if (query.City.Count > 0)
            filters += $"&city=in.{InList(query.City)}";

        var order = query.Sort == "oldest" ? "created_at.asc" : "created_at.desc";

        var source = query.Organization is { } organizationId
            ? $"rpc/items_for_organization?org_id={organizationId}&"
            : "items?";

        using var request = new HttpRequestMessage(
            HttpMethod.Get,
            $"rest/v1/{source}select={select}&{filters}&images.limit=1"
            + $"&order={order}&limit={query.Limit}&offset={query.Offset}");
        request.Headers.Add("Prefer", "count=exact");

        HttpClient client;
        if (isOrganization || ownerId is not null)
        {
            client = httpClients.CreateClient("SupabaseAdmin");
        }
        else
        {
            client = http;
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);
        }

        using var response = await client.SendAsync(request);
        await ThrowIfFailed(response, "Hentning af genstande");

        var rows = await response.Content.ReadFromJsonAsync<List<ItemRow>>(SnakeCase) ?? [];

        var range = response.Content.Headers.TryGetValues("Content-Range", out var values)
            ? values.First()
            : "";
        int.TryParse(range.Split('/').Last(), out var total);

        return new ItemPage
        {
            Items = rows.Select(ToSummary).ToList(),
            Total = total,
        };
    }

    public async Task<bool> IsOwnItemAsync(Guid itemId, Guid userId)
    {
        var client = httpClients.CreateClient("SupabaseAdmin");
        using var response = await client.GetAsync($"rest/v1/items?id=eq.{itemId}&user_id=eq.{userId}&select=id");
        await ThrowIfFailed(response, "Tjek af opslagets ejer");
        var rows = await response.Content.ReadFromJsonAsync<List<JsonElement>>() ?? [];
        return rows.Count > 0;
    }

    public async Task ResolveItemAsync(Guid itemId, Guid actorId)
    {
        var client = httpClients.CreateClient("SupabaseAdmin");
        var people = await GetPeopleAsync(client, itemId);

        using var response = await client.PatchAsJsonAsync(
            $"rest/v1/items?id=eq.{itemId}",
            new { status = "resolved", status_changed_at = DateTimeOffset.UtcNow });
        await ThrowIfFailed(response, "Markering som løst");

        await NotifyAsync(people, actorId, itemId, "item_resolved",
            ownerTitle: "Din genstand er markeret som løst",
            ownerBody: "Din sag er afsluttet og vises ikke længere i søgeresultater.",
            otherTitle: "Et opslag er markeret som løst",
            otherBody: $"\"{people.Title}\", som du har skrevet om, er markeret som løst.");
    }

    public async Task DeleteItemAsync(Guid itemId, Guid actorId)
    {
        var client = httpClients.CreateClient("SupabaseAdmin");
        var people = await GetPeopleAsync(client, itemId);

        if (people.ConversationIds.Count > 0)
        {
            using var archived = await client.PatchAsJsonAsync(
                $"rest/v1/items?id=eq.{itemId}",
                new { status = "archived", status_changed_at = DateTimeOffset.UtcNow });
            await ThrowIfFailed(archived, "Fjernelse af opslaget");
        }
        else
        {
            await DeleteForGoodAsync(client, itemId);
        }

        await NotifyAsync(people, actorId, itemId, "item_deleted",
            ownerTitle: "Dit opslag er fjernet",
            ownerBody: $"\"{people.Title}\" er fjernet af en administrator.",
            otherTitle: "Et opslag er fjernet",
            otherBody: $"\"{people.Title}\", som du har skrevet om, er fjernet. Samtalen er afsluttet.");
    }

    public Task DeleteForGoodAsync(Guid itemId) =>
        DeleteForGoodAsync(httpClients.CreateClient("SupabaseAdmin"), itemId);

    private async Task DeleteForGoodAsync(HttpClient client, Guid itemId)
    {
        using var imagesResponse = await client.GetAsync($"rest/v1/item_images?item_id=eq.{itemId}&select=file_path");
        await ThrowIfFailed(imagesResponse, "Hentning af billeder");
        var images = await imagesResponse.Content.ReadFromJsonAsync<List<JsonElement>>() ?? [];
        var paths = images.Select(i => i.GetProperty("file_path").GetString()).OfType<string>().ToList();

        if (paths.Count > 0)
        {
            using var request = new HttpRequestMessage(HttpMethod.Delete, "storage/v1/object/item-images");
            request.Content = JsonContent.Create(new { prefixes = paths });
            using var response = await client.SendAsync(request);
            await ThrowIfFailed(response, "Sletning af billeder");
        }

        using var imageRows = await client.DeleteAsync($"rest/v1/item_images?item_id=eq.{itemId}");
        await ThrowIfFailed(imageRows, "Sletning af billedrækker");
        using var itemRow = await client.DeleteAsync($"rest/v1/items?id=eq.{itemId}");
        await ThrowIfFailed(itemRow, "Sletning af opslaget");
    }

    private record ItemPeople(string Title, Guid? OwnerId, List<Guid> ChatPeople, List<Guid> ConversationIds);

    private async Task<ItemPeople> GetPeopleAsync(HttpClient client, Guid itemId)
    {
        using var itemResponse = await client.GetAsync($"rest/v1/items?id=eq.{itemId}&select=title,user_id");
        await ThrowIfFailed(itemResponse, "Hentning af opslaget");
        var item = (await itemResponse.Content.ReadFromJsonAsync<List<JsonElement>>())?.FirstOrDefault();
        var title = item?.GetProperty("title").GetString() ?? "Et opslag";
        var ownerText = item?.GetProperty("user_id").GetString();

        using var chatResponse = await client.GetAsync(
            $"rest/v1/conversations?item_id=eq.{itemId}&select=id,owner_id,starter_id");
        await ThrowIfFailed(chatResponse, "Hentning af samtaler");
        var chats = await chatResponse.Content.ReadFromJsonAsync<List<ConversationRow>>(SnakeCase) ?? [];

        return new ItemPeople(
            title,
            ownerText is null ? null : Guid.Parse(ownerText),
            chats.SelectMany(c => new[] { c.OwnerId, c.StarterId }).Distinct().ToList(),
            chats.Select(c => c.Id).ToList());
    }

    private async Task NotifyAsync(
        ItemPeople people, Guid actorId, Guid itemId, string type,
        string ownerTitle, string ownerBody, string otherTitle, string otherBody)
    {
        try
        {
            if (people.OwnerId is { } owner && owner != actorId)
                await notifications.CreateAsync([owner], type, ownerTitle, ownerBody, itemId);

            var others = people.ChatPeople.Where(id => id != actorId && id != people.OwnerId);
            await notifications.CreateAsync(others, type, otherTitle, otherBody, itemId);
        }
        catch (Exception e)
        {
            logger.LogWarning(e, "Notifikationer om opslag {ItemId} kunne ikke gemmes", itemId);
        }
    }

    public async Task<bool> IsMemberAsync(Guid organizationId, Guid userId)
    {
        var client = httpClients.CreateClient("SupabaseAdmin");
        using var response = await client.GetAsync(
            $"rest/v1/organization_members?organization_id=eq.{organizationId}&user_id=eq.{userId}&select=role");
        await ThrowIfFailed(response, "Tjek af medlemskab");
        var rows = await response.Content.ReadFromJsonAsync<List<JsonElement>>() ?? [];
        return rows.Count > 0;
    }

    private static string InList(IEnumerable<string> values) =>
        Uri.EscapeDataString(
            "(" + string.Join(",", values.Select(v => $"\"{v.Replace("\"", "").Replace("\\", "")}\"")) + ")");

    private static readonly string[] Regions =
        ["Hovedstaden", "Midtjylland", "Nordjylland", "Sjælland", "Syddanmark"];

    public async Task<FilterOptions> GetFilterOptionsAsync(string accessToken)
    {
        using var request = new HttpRequestMessage(
            HttpMethod.Get,
            "rest/v1/items?select=region,city,postal_code&is_public=eq.true&status=eq.active");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);

        using var response = await http.SendAsync(request);
        await ThrowIfFailed(response, "Hentning af filtre");
        var rows = await response.Content.ReadFromJsonAsync<List<PlaceRow>>(SnakeCase) ?? [];

        string? RegionName(string? region) => region?.Replace("Region ", "").Trim();

        return new FilterOptions
        {
            Regions = Regions
                .Select(name => new RegionOption
                {
                    Name = name,
                    Count = rows.Count(r => RegionName(r.Region) == name),
                })
                .ToList(),

            Cities = rows
                .Where(r => !string.IsNullOrWhiteSpace(r.City))
                .GroupBy(r => r.City!.Trim())
                .OrderBy(g => g.Key, StringComparer.Create(new CultureInfo("da-DK"), true))
                .Select(g => new CityOption
                {
                    Name = g.Key,
                    PostalCodes = g.Select(r => r.PostalCode).OfType<string>().Distinct().ToList(),
                    Count = g.Count(),
                })
                .ToList(),
        };
    }

    private ItemSummary ToSummary(ItemRow row) => new()
    {
        Id = row.Id,
        Type = row.Type,
        Title = row.Title,
        Description = row.Description,
        Address = row.Address,
        City = row.City,
        Latitude = row.Latitude,
        Longitude = row.Longitude,
        OccurredAt = row.OccurredAt,
        CreatedAt = row.CreatedAt,
        CategoryName = row.CategoryName,
        CreatedInOrganizationId = row.CreatedInOrganizationId,
        ImageUrl = row.Images.FirstOrDefault() is { } image
            ? $"{http.BaseAddress}storage/v1/object/public/item-images/{image.FilePath}"
            : null,
    };

    private class ItemRow
    {
        public Guid Id { get; set; }
        public string Type { get; set; } = "";
        public string Title { get; set; } = "";
        public string? Description { get; set; }
        public string? Address { get; set; }
        public string? City { get; set; }
        public double? Latitude { get; set; }
        public double? Longitude { get; set; }
        public DateTimeOffset OccurredAt { get; set; }
        public DateTimeOffset CreatedAt { get; set; }
        public string? CategoryName { get; set; }
        public Guid? CreatedInOrganizationId { get; set; }
        public List<ImagePath> Images { get; set; } = [];
    }

    private class ImagePath
    {
        public string FilePath { get; set; } = "";
    }

    private class PlaceRow
    {
        public string? Region { get; set; }
        public string? City { get; set; }
        public string? PostalCode { get; set; }
    }
}
