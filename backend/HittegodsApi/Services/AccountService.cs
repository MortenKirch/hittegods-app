using System.Text.Json;

namespace HittegodsApi.Services;

// "Slet konto": deletes a user and everything that is theirs.
//
// VIGTIGT: Bruger Supabases secret key, som springer RLS over. Bruger-id'et
// kommer altid fra det verificerede token i controlleren, så en bruger kan
// kun slette sig selv.
//
// The client with the secret key is made only when an account is deleted, so
// the rest of /me (the profile) still works if the key is missing.
public class AccountService(IHttpClientFactory httpClients, ItemService items)
{
    // Is the user the only owner of an organization? Then the account can't be
    // deleted, because nobody would be left to manage the organization.
    // Returns the organization's name, or null if there is no such organization.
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

    // Deletes the account. The order matters: rows that point at other rows
    // are deleted first, and the login itself last.
    public async Task DeleteAccountAsync(Guid userId)
    {
        var client = httpClients.CreateClient("SupabaseAdmin");

        // 1. The user's conversations (about their own items, and the ones they
        //    started) with all their messages. An item can point at the
        //    conversation it was resolved through, so that link is removed first.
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

        // 2. The user's own items are deleted, with their pictures.
        var ownItems = await GetAsync(client,
            $"rest/v1/items?user_id=eq.{userId}&created_in_organization_id=is.null&select=id");
        foreach (var item in ownItems)
            await items.DeleteForGoodAsync(Guid.Parse(item.GetProperty("id").GetString()!));

        // 3. Items the user created in an organization belong to the
        //    organization, so they stay, just without a person as owner.
        await SendAsync(client, HttpMethod.Patch,
            $"rest/v1/items?user_id=eq.{userId}", new { user_id = (Guid?)null });

        // 4. Memberships, and the user's name on invitations and hidden items.
        await SendAsync(client, HttpMethod.Delete, $"rest/v1/organization_members?user_id=eq.{userId}");
        await SendAsync(client, HttpMethod.Patch,
            $"rest/v1/organization_invitations?invited_by=eq.{userId}", new { invited_by = (Guid?)null });
        await SendAsync(client, HttpMethod.Patch,
            $"rest/v1/organization_hidden_items?hidden_by=eq.{userId}", new { hidden_by = (Guid?)null });

        // 5. The profile (name and phone). Saved notifications go with it.
        await SendAsync(client, HttpMethod.Delete, $"rest/v1/users?id=eq.{userId}");

        // 6. The login (e-mail and password) in Supabase Auth. Afterwards the
        //    user's tokens no longer work.
        await SendAsync(client, HttpMethod.Delete, $"auth/v1/admin/users/{userId}");
    }

    private static async Task<List<JsonElement>> GetAsync(HttpClient client, string url)
    {
        using var response = await client.GetAsync(url);
        await ThrowIfFailed(response, $"GET {url}");
        return await response.Content.ReadFromJsonAsync<List<JsonElement>>() ?? [];
    }

    // DELETE, or PATCH with the fields to change.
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
