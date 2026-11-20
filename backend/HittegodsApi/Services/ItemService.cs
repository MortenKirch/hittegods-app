using System.Net.Http.Headers;
using System.Text.Json;
using HittegodsApi.Models;

namespace HittegodsApi.Services;

public class ItemService(HttpClient http)
{
    // Supabase svarer med snake_case (category_name), C# bruger CategoryName
    private static readonly JsonSerializerOptions SnakeCase =
        new(JsonSerializerDefaults.Web) { PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower };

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
}
