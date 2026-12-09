using System.Text.Json;

namespace HittegodsApi.Services;

public class AccountService(IHttpClientFactory httpClients, ItemService items)
{
    public async Task<string?> OnlyOwnerOfAsync(Guid userId)
    {
        var client = httpClients.CreateClient("SupabaseAdmin");

        var owned = await GetAsync(client,
            $"rest/v1/organization_members?user_id=eq.{userId}&role=eq.owner&select=organization_id,organizations(name)");
        foreach (var row in owned)
        {
            var orgId = row.GetProperty("organization_id").GetString();
            var owners = await GetAsync(client,
                $"rest/v1/organization_members?organization_id=eq.{orgId}&role=eq.owner&select=user_id");
            if (owners.Count == 1)
                return row.GetProperty("organizations").GetProperty("name").GetString() ?? "en organisation";
        }
        return null;
    }

    public async Task DeleteAccountAsync(Guid userId)
    {
        var client = httpClients.CreateClient("SupabaseAdmin");

        var conversations = await GetAsync(client,
            $"rest/v1/conversations?or=(owner_id.eq.{userId},starter_id.eq.{userId})&select=id");
        if (conversations.Count > 0)
        {
            var ids = string.Join(",", conversations.Select(c => c.GetProperty("id").GetString()));
            await SendAsync(client, HttpMethod.Patch,
                $"rest/v1/items?resolved_conversation_id=in.({ids})", new { resolved_conversation_id = (Guid?)null });
            await SendAsync(client, HttpMethod.Delete, $"rest/v1/messages?conversation_id=in.({ids})");
            await SendAsync(client, HttpMethod.Delete, $"rest/v1/conversations?id=in.({ids})");
        }

        var ownItems = await GetAsync(client,
            $"rest/v1/items?user_id=eq.{userId}&created_in_organization_id=is.null&select=id");
        foreach (var item in ownItems)
            await items.DeleteForGoodAsync(Guid.Parse(item.GetProperty("id").GetString()!));

        await SendAsync(client, HttpMethod.Patch,
            $"rest/v1/items?user_id=eq.{userId}", new { user_id = (Guid?)null });

        await SendAsync(client, HttpMethod.Delete, $"rest/v1/organization_members?user_id=eq.{userId}");
        await SendAsync(client, HttpMethod.Patch,
            $"rest/v1/organization_invitations?invited_by=eq.{userId}", new { invited_by = (Guid?)null });
        await SendAsync(client, HttpMethod.Patch,
            $"rest/v1/organization_hidden_items?hidden_by=eq.{userId}", new { hidden_by = (Guid?)null });

        await SendAsync(client, HttpMethod.Delete, $"rest/v1/users?id=eq.{userId}");

        await SendAsync(client, HttpMethod.Delete, $"auth/v1/admin/users/{userId}");
    }

    private static async Task<List<JsonElement>> GetAsync(HttpClient client, string url)
    {
        using var response = await client.GetAsync(url);
        await ThrowIfFailed(response, $"GET {url}");
        return await response.Content.ReadFromJsonAsync<List<JsonElement>>() ?? [];
    }

    private static async Task SendAsync(HttpClient client, HttpMethod method, string url, object? body = null)
    {
        using var request = new HttpRequestMessage(method, url);
        if (body is not null) request.Content = JsonContent.Create(body);
        using var response = await client.SendAsync(request);
        await ThrowIfFailed(response, $"{method} {url}");
    }

    private static async Task ThrowIfFailed(HttpResponseMessage response, string what)
    {
        if (response.IsSuccessStatusCode) return;
        var details = await response.Content.ReadAsStringAsync();
        throw new HttpRequestException($"{what} fejlede ({(int)response.StatusCode}): {details}");
    }
}
