using System.Globalization;
using System.Net.Http.Headers;
using System.Text.Json;
using HittegodsApi.Models;

namespace HittegodsApi.Services;

public class ItemService(HttpClient http)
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
    public async Task<ItemPage> GetItemsAsync(ItemQuery query, string accessToken)
    {
        // The columns to get. "...categories(category_name:name)" fetches the
        // category's name from the categories table and puts it directly on the
        // item as category_name. "images:item_images(file_path)" fetches the
        // item's pictures as a list called images.
        var select = "id,type,title,description,address,city,latitude,longitude,occurred_at,created_at,"
                   + "...categories(category_name:name),images:item_images(file_path)";

        // Only items everyone may see, and that are still active (not handed back).
        var filters = "is_public=eq.true&status=eq.active";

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

        using var request = new HttpRequestMessage(
            HttpMethod.Get,
            $"rest/v1/items?select={select}&{filters}&images.limit=1"
            + $"&order={order}&limit={query.Limit}&offset={query.Offset}");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);
        // Also count every matching item, not just the ones on this page.
        request.Headers.Add("Prefer", "count=exact");

        using var response = await http.SendAsync(request);
        response.EnsureSuccessStatusCode();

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
        response.EnsureSuccessStatusCode();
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
