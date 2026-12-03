using System.Globalization;
using System.Net.Http.Headers;
using System.Text.Json;
using HittegodsApi.Models;

namespace HittegodsApi.Services;

// http = the normal client (publishable key + the user's token).
// httpClients = used to get the "SupabaseAdmin" client (secret key) when needed.
public class ItemService(
    HttpClient http,
    IHttpClientFactory httpClients,
    NotificationService notifications,
    ILogger<ItemService> logger)
{
    // Supabase svarer med snake_case (category_name), C# bruger CategoryName
    private static readonly JsonSerializerOptions SnakeCase =
        new(JsonSerializerDefaults.Web) { PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower };

    // Som SnakeCase, men felter der er null sendes slet ikke med. Så bruger
    // databasen sin egen standardværdi for dem (fx expires_at og status).
    private static readonly JsonSerializerOptions SnakeCaseWithoutNulls = new(SnakeCase)
    {
        DefaultIgnoreCondition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull,
    };

    // Opretter en genstand i tre trin og returnerer dens nye id:
    //   1. en række i items-tabellen
    //   2. billedet i storage (bucket'en item-images), hvis der er et
    //   3. en række i item_images, der peger på billedet
    public async Task<Guid> CreateItemAsync(Guid userId, string accessToken, CreateItemRequest item)
    {
        // 1. The item itself. "Prefer: return=representation" makes Supabase
        //    send the new row back, so we can read the id the database made.
        var newItem = new NewItem
        {
            UserId = userId,
            CategoryId = item.CategoryId,
            Type = item.Type,
            Title = item.Title,
            Description = item.Description,
            // Always "Midtjylland", never "Region Midtjylland", so the region filter matches.
            Region = item.Region?.Replace("Region ", "").Trim(),
            City = item.City,
            PostalCode = item.PostalCode,
            Address = item.Address,
            Latitude = item.Latitude,
            Longitude = item.Longitude,
            // The app tells whether the position is the phone's own (exact) or
            // looked up from the typed address. Without a position it can't be exact.
            LocationExact = item.LocationExact && item.Latitude != null && item.Longitude != null,
            OccurredAt = item.OccurredAt,
            // Created in an organization: it belongs to it, and only its members
            // can see it (not public in the whole network). The controller has
            // already checked that the user is a member.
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

        // 2. The picture. Saved as "<user id>/<item id>/<random id>.jpg", so every
        //    user's pictures are in their own folder.
        var extension = Path.GetExtension(item.Photo.FileName);
        var filePath = $"{userId}/{itemId}/{Guid.NewGuid()}{(extension == "" ? ".jpg" : extension)}";

        using var uploadRequest = new HttpRequestMessage(
            HttpMethod.Post, $"storage/v1/object/item-images/{filePath}");
        uploadRequest.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);
        uploadRequest.Content = new StreamContent(item.Photo.OpenReadStream());
        // The file type, e.g. "image/jpeg". If the app didn't say, assume JPEG.
        var contentType = string.IsNullOrEmpty(item.Photo.ContentType) ? "image/jpeg" : item.Photo.ContentType;
        uploadRequest.Content.Headers.ContentType = new MediaTypeHeaderValue(contentType);

        using var uploadResponse = await http.SendAsync(uploadRequest);
        await ThrowIfFailed(uploadResponse, "Upload af billedet");

        // 3. The row that connects the picture to the item.
        using var imageRequest = new HttpRequestMessage(HttpMethod.Post, "rest/v1/item_images");
        imageRequest.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);
        imageRequest.Content = JsonContent.Create(
            new { item_id = itemId, file_path = filePath, file_name = item.Photo.FileName });

        using var imageResponse = await http.SendAsync(imageRequest);
        await ThrowIfFailed(imageResponse, "Gemning af billedet på genstanden");

        return itemId;
    }

    // Stops with an error that includes Supabase's own explanation, so you can
    // see in the terminal what went wrong (for example a missing RLS policy).
    private static async Task ThrowIfFailed(HttpResponseMessage response, string what)
    {
        if (response.IsSuccessStatusCode) return;
        var details = await response.Content.ReadAsStringAsync();
        throw new HttpRequestException($"{what} fejlede ({(int)response.StatusCode}): {details}");
    }

    // Henter én side med genstande, nyeste først (eller ældste først).
    // ownerId = only this user's own items (for "Mine opslag"). It always comes
    // from the verified token in the controller, never from the app.
    public async Task<ItemPage> GetItemsAsync(ItemQuery query, string accessToken, Guid? ownerId = null)
    {
        // The columns to get. "...categories(category_name:name)" fetches the
        // category's name from the categories table and puts it directly on the
        // item as category_name. "images:item_images(file_path)" fetches the
        // item's pictures as a list called images.
        var select = "id,type,title,description,address,city,latitude,longitude,occurred_at,created_at,created_in_organization_id,"
                   + "...categories(category_name:name),images:item_images(file_path)";

        var isOrganization = query.Organization is not null;

        // Only active items (not handed back). In the whole network also only
        // public ones. Not for an organization (the database function below
        // decides what it shows), and not for the user's own items (their own
        // items in organizations aren't public, but they are still theirs).
        var filters = isOrganization ? "status=eq.active"
            : ownerId is { } owner ? $"status=eq.active&user_id=eq.{owner}"
            : "is_public=eq.true&status=eq.active";

        if (query.Type is "lost" or "found")
            filters += $"&type=eq.{query.Type}";

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            // Characters Supabase uses in its own query syntax are removed, so a
            // search for "a,b" can't break the query. "*" means "anything here".
            var text = new string(query.Search.Where(c => !",()*\"".Contains(c)).ToArray()).Trim();
            var like = Uri.EscapeDataString($"*{text}*");
            filters += $"&or=(title.ilike.{like},description.ilike.{like},address.ilike.{like},city.ilike.{like})";
        }

        // gte = "greater than or equal" (on or after), lt = "less than" (before).
        // "o" writes the date like 2026-11-20T00:00:00.0000000+00:00.
        if (query.From is { } from)
            filters += $"&occurred_at=gte.{Uri.EscapeDataString(from.ToString("o"))}";
        if (query.To is { } to)
            filters += $"&occurred_at=lt.{Uri.EscapeDataString(to.ToString("o"))}";

        // in.(...) = "is one of these". Older items can have "Region Midtjylland"
        // instead of "Midtjylland", so both spellings are included.
        if (query.Region.Count > 0)
            filters += $"&region=in.{InList(query.Region.SelectMany(r => new[] { r, $"Region {r}" }))}";
        if (query.City.Count > 0)
            filters += $"&city=in.{InList(query.City)}";

        var order = query.Sort == "oldest" ? "created_at.asc" : "created_at.desc";

        // Normally the items table. For one organization: the database function
        // items_for_organization, which returns the items created in it plus the
        // public items inside its area. Everything else (filters, order, pages)
        // works the same on it.
        var source = query.Organization is { } organizationId
            ? $"rpc/items_for_organization?org_id={organizationId}&"
            : "items?";

        using var request = new HttpRequestMessage(
            HttpMethod.Get,
            $"rest/v1/{source}select={select}&{filters}&images.limit=1"
            + $"&order={order}&limit={query.Limit}&offset={query.Offset}");
        // Also count every matching item, not just the ones on this page.
        request.Headers.Add("Prefer", "count=exact");

        // An organization's own items aren't public, so the user's token can't
        // read them. They are fetched with the secret key instead; the
        // controller has already checked that the user is a member. The same
        // for the user's own items, which are filtered on their id above.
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

        // The total is after the "/" in a header like "Content-Range: 0-9/37".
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

    // --- Changing an item (owner of the item, or owner/admin of its organization) ---
    // These use the secret key, because an admin changes items that aren't their
    // own. The controller has already checked that the user is allowed to.

    // Was the item created by this user?
    public async Task<bool> IsOwnItemAsync(Guid itemId, Guid userId)
    {
        var client = httpClients.CreateClient("SupabaseAdmin");
        using var response = await client.GetAsync($"rest/v1/items?id=eq.{itemId}&user_id=eq.{userId}&select=id");
        await ThrowIfFailed(response, "Tjek af opslagets ejer");
        var rows = await response.Content.ReadFromJsonAsync<List<JsonElement>>() ?? [];
        return rows.Count > 0;
    }

    // Marks the item as resolved (e.g. handed back). It then disappears from
    // the lists, which only show active items.
    // actorId = the user doing it (the owner, or an organization's admin). They
    // don't get a notification about what they did themselves.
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

    // "Slet opslag". If people have written about the item, it is not really
    // deleted but "archived": it disappears from every list (they only show
    // active items), but the conversations stay, so they can show that they
    // have ended. Without conversations, it is deleted for good.
    public async Task DeleteItemAsync(Guid itemId, Guid actorId)
    {
        var client = httpClients.CreateClient("SupabaseAdmin");
        // Read before deleting: afterwards the item may be gone.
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

    // The same, for AccountService when a user deletes their account.
    public Task DeleteForGoodAsync(Guid itemId) =>
        DeleteForGoodAsync(httpClients.CreateClient("SupabaseAdmin"), itemId);

    // Deletes the item, its pictures in storage and their rows in item_images.
    private async Task DeleteForGoodAsync(HttpClient client, Guid itemId)
    {

        // 1. The pictures' paths in storage, e.g. "<user id>/<item id>/<id>.jpg".
        using var imagesResponse = await client.GetAsync($"rest/v1/item_images?item_id=eq.{itemId}&select=file_path");
        await ThrowIfFailed(imagesResponse, "Hentning af billeder");
        var images = await imagesResponse.Content.ReadFromJsonAsync<List<JsonElement>>() ?? [];
        var paths = images.Select(i => i.GetProperty("file_path").GetString()).OfType<string>().ToList();

        // 2. The picture files. Supabase deletes several files at once from a
        //    list of paths ("prefixes").
        if (paths.Count > 0)
        {
            using var request = new HttpRequestMessage(HttpMethod.Delete, "storage/v1/object/item-images");
            request.Content = JsonContent.Create(new { prefixes = paths });
            using var response = await client.SendAsync(request);
            await ThrowIfFailed(response, "Sletning af billeder");
        }

        // 3. The rows: first the pictures (they point at the item), then the item.
        using var imageRows = await client.DeleteAsync($"rest/v1/item_images?item_id=eq.{itemId}");
        await ThrowIfFailed(imageRows, "Sletning af billedrækker");
        using var itemRow = await client.DeleteAsync($"rest/v1/items?id=eq.{itemId}");
        await ThrowIfFailed(itemRow, "Sletning af opslaget");
    }

    // --- Notifications when an item is resolved or deleted ----------------------

    // The people who should hear about something happening to an item.
    private record ItemPeople(string Title, Guid? OwnerId, List<Guid> ChatPeople, List<Guid> ConversationIds);

    // The item's title and owner, and everyone in conversations about it.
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

    // The owner gets one text, the others in conversations about the item another.
    // Nobody gets a notification about what they did themselves. A notification
    // that can't be saved doesn't undo the change: it's only written to the log.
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

    // Is the user a member of the organization (any role)? Asked with the secret
    // key, because the user may not be allowed to read organization_members.
    public async Task<bool> IsMemberAsync(Guid organizationId, Guid userId)
    {
        var client = httpClients.CreateClient("SupabaseAdmin");
        using var response = await client.GetAsync(
            $"rest/v1/organization_members?organization_id=eq.{organizationId}&user_id=eq.{userId}&select=role");
        await ThrowIfFailed(response, "Tjek af medlemskab");
        var rows = await response.Content.ReadFromJsonAsync<List<JsonElement>>() ?? [];
        return rows.Count > 0;
    }

    // A list for Supabase's in.(...) filter: ("Aarhus","København N"). Each value
    // is in quotes so spaces and commas in names work; quotes in names are removed.
    private static string InList(IEnumerable<string> values) =>
        Uri.EscapeDataString(
            "(" + string.Join(",", values.Select(v => $"\"{v.Replace("\"", "").Replace("\\", "")}\"")) + ")");

    // The five Danish regions, always shown on the "Filtre" screen (also with 0 items).
    private static readonly string[] Regions =
        ["Hovedstaden", "Midtjylland", "Nordjylland", "Sjælland", "Syddanmark"];

    // The choices on the "Filtre" screen: each region and city, with how many
    // active items there are in it. Counted here in C# from every item's region
    // and city, which is fine while there are a few thousand items.
    public async Task<FilterOptions> GetFilterOptionsAsync(string accessToken)
    {
        using var request = new HttpRequestMessage(
            HttpMethod.Get,
            "rest/v1/items?select=region,city,postal_code&is_public=eq.true&status=eq.active");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);

        using var response = await http.SendAsync(request);
        await ThrowIfFailed(response, "Hentning af filtre");
        var rows = await response.Content.ReadFromJsonAsync<List<PlaceRow>>(SnakeCase) ?? [];

        // "Region Midtjylland" counts as "Midtjylland".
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

            // Group the items by city name, alphabetically.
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

    // Turns a row from Supabase into what the app gets. The only difference is
    // the picture: Supabase gives its path in storage, the app needs a full URL.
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

    // What Supabase answers for each item: the same as ItemSummary, but with
    // the pictures as a list of storage paths instead of one URL.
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

    // Where one item is: what GetFilterOptionsAsync counts.
    private class PlaceRow
    {
        public string? Region { get; set; }
        public string? City { get; set; }
        public string? PostalCode { get; set; }
    }
}
