using System.Text.Json;
using HittegodsApi.Models;

namespace HittegodsApi.Services;

// Gemte notifikationer (tabellen notifications).
// Bruger secret key, så hver metode filtrerer selv på brugerens id.
// The secret-key client is only created when a method runs, so services that
// use this one keep working without the key (only notifications fail).
public class NotificationService(IHttpClientFactory httpClients)
{
    private HttpClient Http => httpClients.CreateClient("SupabaseAdmin");

    private static readonly JsonSerializerOptions SnakeCase =
        new(JsonSerializerDefaults.Web) { PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower };

    // The user's unread notifications, newest first.
    public async Task<List<Notification>> GetUnreadAsync(Guid userId)
    {
        using var response = await Http.GetAsync(
            $"rest/v1/notifications?user_id=eq.{userId}&read_at=is.null"
            + "&select=id,type,title,body,item_id,created_at,read_at&order=created_at.desc&limit=50");
        await ThrowIfFailed(response, "Hentning af notifikationer");
        return await response.Content.ReadFromJsonAsync<List<Notification>>(SnakeCase) ?? [];
    }

    // Marks all the user's notifications as seen.
    public async Task MarkAllReadAsync(Guid userId)
    {
        using var request = new HttpRequestMessage(
            HttpMethod.Patch, $"rest/v1/notifications?user_id=eq.{userId}&read_at=is.null");
        request.Content = JsonContent.Create(new { read_at = DateTimeOffset.UtcNow });
        using var response = await Http.SendAsync(request);
        await ThrowIfFailed(response, "Markering af notifikationer som set");
    }

    // Saves one notification per user. Does nothing for an empty list.
    public async Task CreateAsync(IEnumerable<Guid> userIds, string type, string title, string body, Guid itemId)
    {
        var rows = userIds.Distinct()
            .Select(id => new { user_id = id, type, title, body, item_id = itemId })
            .ToList();
        if (rows.Count == 0) return;

        using var response = await Http.PostAsJsonAsync("rest/v1/notifications", rows);
        await ThrowIfFailed(response, "Oprettelse af notifikationer");
    }

    private static async Task ThrowIfFailed(HttpResponseMessage response, string what)
    {
        if (response.IsSuccessStatusCode) return;
        var details = await response.Content.ReadAsStringAsync();
        throw new HttpRequestException($"{what} fejlede ({(int)response.StatusCode}): {details}");
    }
}
