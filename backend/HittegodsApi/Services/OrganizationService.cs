using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using HittegodsApi.Models;

namespace HittegodsApi.Services;

// VIGTIGT: Denne service bruger Supabases secret key (se Program.cs), ikke
// brugerens eget token. Secret key springer alle RLS-regler over, så Supabase
// stopper ingenting. Derfor skal hver metode her selv tjekke, hvem der må hvad,
// og altid filtrere på det bruger-id, der kommer fra det verificerede token.
public class OrganizationService(HttpClient http, IConfiguration config)
{
    private static readonly JsonSerializerOptions SnakeCase =
        new(JsonSerializerDefaults.Web) { PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower };

    // The organizations the user is a member of, with their role, A–Å.
    public async Task<List<MyOrganization>> GetMyOrganizationsAsync(Guid userId)
    {
        // "...organizations(...)" puts the organization's columns directly on
        // each membership row, so every row is one MyOrganization.
        var rows = await GetAsync<List<MembershipRow>>(
            $"rest/v1/organization_members?user_id=eq.{userId}&select=role,...organizations({OrganizationColumns})");

        return rows.Where(r => r.IsActive).Select(ToMyOrganization).OrderBy(o => o.Name).ToList();
    }

    // The organization's columns the app needs.
    private const string OrganizationColumns =
        "id,name,slug,description,email,phone,is_active,"
        + "logo_url,cover_image_url,primary_color,secondary_color,pickup_info";

    // --- An organization's items (owner/admin) --------------------------------

    // Was the item created in this organization? Only those may be changed by
    // the organization's owners and admins (not public items from others that
    // just happen to be inside the organization's area).
    public async Task<bool> IsOrganizationItemAsync(Guid organizationId, Guid itemId)
    {
        var rows = await GetAsync<List<JsonElement>>(
            $"rest/v1/items?id=eq.{itemId}&created_in_organization_id=eq.{organizationId}&select=id");
        return rows.Count > 0;
    }

    // Removes another user's public item from the organization's page. The item
    // itself is not changed and can still be seen in the whole network.
    // "ignore-duplicates": hiding an item that is already hidden does nothing.
    public async Task HideItemAsync(Guid organizationId, Guid itemId, Guid hiddenBy)
    {
        await PostAsync<List<JsonElement>>(
            "rest/v1/organization_hidden_items?on_conflict=organization_id,item_id",
            new { organization_id = organizationId, item_id = itemId, hidden_by = hiddenBy },
            prefer: "resolution=ignore-duplicates,return=minimal");
    }

    // Everyone in the organization, owners first, then admins, then members.
    // The caller (the controller) has already checked that the user is owner or admin.
    public async Task<List<OrganizationMember>> GetMembersAsync(Guid organizationId)
    {
        // "...users(full_name,avatar_url)" puts the member's name and picture
        // from the users table directly on each membership row.
        var members = await GetAsync<List<OrganizationMember>>(
            $"rest/v1/organization_members?organization_id=eq.{organizationId}"
            + "&select=user_id,role,joined_at,...users(full_name,avatar_url)&order=joined_at");

        var order = new[] { "owner", "admin", "member" };
        return members.OrderBy(m => Array.IndexOf(order, m.Role)).ToList();
    }

    // Saves the organization's look: colors, pickup text and (if sent) new
    // pictures. The caller (the controller) has already checked that the user
    // is owner or admin.
    public async Task<MyOrganization> UpdateOrganizationAsync(
        Guid organizationId, string role, UpdateOrganizationRequest request)
    {
        // Only the fields set here are changed in the database.
        var changes = new Dictionary<string, object?>
        {
            ["primary_color"] = request.PrimaryColor,
            ["secondary_color"] = request.SecondaryColor,
            ["pickup_info"] = string.IsNullOrWhiteSpace(request.PickupInfo) ? null : request.PickupInfo.Trim(),
        };
        if (request.Logo is not null)
            changes["logo_url"] = await UploadAsync(organizationId, "logo", request.Logo);
        if (request.CoverImage is not null)
            changes["cover_image_url"] = await UploadAsync(organizationId, "cover", request.CoverImage);

        var updated = await PatchAsync<List<MembershipRow>>(
            $"rest/v1/organizations?id=eq.{organizationId}&select={OrganizationColumns}", changes);

        var organization = ToMyOrganization(updated[0]);
        organization.Role = role;
        return organization;
    }

    // Uploads a picture to the organization-assets bucket and returns its
    // public URL. Saved as "<organization id>/logo-<random id>.png": a new name
    // every time, so phones don't keep showing an old copy of the picture.
    private async Task<string> UploadAsync(Guid organizationId, string kind, IFormFile file)
    {
        var extension = Path.GetExtension(file.FileName);
        var path = $"{organizationId}/{kind}-{Guid.NewGuid()}{(extension == "" ? ".jpg" : extension)}";

        using var request = new HttpRequestMessage(HttpMethod.Post, $"storage/v1/object/organization-assets/{path}");
        request.Content = new StreamContent(file.OpenReadStream());
        request.Content.Headers.ContentType = new System.Net.Http.Headers.MediaTypeHeaderValue(
            string.IsNullOrEmpty(file.ContentType) ? "image/jpeg" : file.ContentType);

        using var response = await http.SendAsync(request);
        await ThrowIfFailed(response, $"Upload af {kind}");

        return $"{http.BaseAddress}storage/v1/object/public/organization-assets/{path}";
    }

    private static MyOrganization ToMyOrganization(MembershipRow row) => new()
    {
        Id = row.Id,
        Name = row.Name,
        Slug = row.Slug,
        Description = row.Description,
        Email = row.Email,
        Phone = row.Phone,
        Role = row.Role,
        LogoUrl = row.LogoUrl,
        CoverImageUrl = row.CoverImageUrl,
        PrimaryColor = row.PrimaryColor,
        SecondaryColor = row.SecondaryColor,
        PickupInfo = row.PickupInfo,
    };

    // The user's role in the organization ("owner", "admin", "member"), or null
    // if they aren't a member.
    public async Task<string?> GetRoleAsync(Guid organizationId, Guid userId)
    {
        var rows = await GetAsync<List<MembershipRow>>(
            $"rest/v1/organization_members?organization_id=eq.{organizationId}&user_id=eq.{userId}&select=role");
        return rows.FirstOrDefault()?.Role;
    }

    // Creates an invitation and returns the link to share. The caller (the
    // controller) has already checked that the user is owner or admin.
    public async Task<CreateInvitationResponse> CreateInvitationAsync(
        Guid organizationId, Guid invitedBy, CreateInvitationRequest request)
    {
        // A random token that is impossible to guess: 32 random bytes, written
        // with letters, digits, "-" and "_" so it can be used in a URL.
        var token = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32))
            .Replace('+', '-').Replace('/', '_').TrimEnd('=');
        var expiresAt = DateTimeOffset.UtcNow.AddDays(request.ExpiresInDays);
        var email = string.IsNullOrWhiteSpace(request.Email) ? null : request.Email.Trim().ToLowerInvariant();

        // Only the hash is saved. If someone reads the database, they still
        // can't use the invitations, because the token can't be worked out from it.
        var created = await PostAsync<List<InvitationRow>>("rest/v1/organization_invitations", new
        {
            organization_id = organizationId,
            invited_by = invitedBy,
            invited_email = email,
            role = request.Role,
            token_hash = Hash(token),
            expires_at = expiresAt,
        });

        return new CreateInvitationResponse
        {
            Id = created[0].Id,
            Link = $"{config["Invitations:LinkBase"]}{token}",
            Token = token,
            Email = email,
            Role = request.Role,
            ExpiresAt = expiresAt,
        };
    }

    // Makes the user a member of the invitation's organization, if the
    // invitation is valid for them.
    public async Task<AcceptInvitationResult> AcceptInvitationAsync(Guid userId, string userEmail, string token)
    {
        var invitations = await GetAsync<List<InvitationRow>>(
            $"rest/v1/organization_invitations?token_hash=eq.{Hash(token)}"
            + "&select=id,organization_id,invited_email,role,expires_at,accepted_at,revoked_at,"
            + "...organizations(organization_name:name)");

        var invitation = invitations.FirstOrDefault();
        if (invitation is null) return Result(AcceptStatus.NotFound);
        if (invitation.RevokedAt is not null) return Result(AcceptStatus.Revoked);
        if (invitation.ExpiresAt <= DateTimeOffset.UtcNow) return Result(AcceptStatus.Expired);

        var isPersonal = invitation.InvitedEmail is not null;
        if (isPersonal)
        {
            if (!string.Equals(invitation.InvitedEmail, userEmail, StringComparison.OrdinalIgnoreCase))
                return Result(AcceptStatus.WrongEmail);

            // Mark it as accepted, but only if nobody has accepted it yet. The
            // check and the change happen in one step in the database, so even
            // if two requests arrive at the same moment, only one of them gets
            // a row back. The other gets nothing and is told it's already used.
            var now = Uri.EscapeDataString(DateTimeOffset.UtcNow.ToString("o"));
            var claimed = await PatchAsync<List<InvitationRow>>(
                $"rest/v1/organization_invitations?id=eq.{invitation.Id}"
                + $"&accepted_at=is.null&revoked_at=is.null&expires_at=gt.{now}&select=id",
                new { accepted_at = DateTimeOffset.UtcNow });
            if (claimed.Count == 0) return Result(AcceptStatus.AlreadyUsed);
        }

        // Add the membership. If the user is already a member, nothing changes
        // (their current role is kept): "ignore-duplicates" skips rows that
        // would break the UNIQUE (organization_id, user_id) rule.
        await PostAsync<List<MembershipRow>>(
            "rest/v1/organization_members?on_conflict=organization_id,user_id",
            new { organization_id = invitation.OrganizationId, user_id = userId, role = invitation.Role },
            prefer: "resolution=ignore-duplicates,return=minimal");

        return new AcceptInvitationResult
        {
            Status = AcceptStatus.Accepted,
            OrganizationId = invitation.OrganizationId,
            OrganizationName = invitation.OrganizationName ?? "",
            Role = invitation.Role,
        };

        static AcceptInvitationResult Result(AcceptStatus status) => new() { Status = status };
    }

    // SHA-256 of the token, as 64 hex characters. The same token always gives
    // the same hash, so the invitation can be found by hashing the link's token.
    private static string Hash(string token) =>
        Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(token)));

    // --- Small helpers for talking to Supabase --------------------------------

    private async Task<T> GetAsync<T>(string url)
    {
        using var response = await http.GetAsync(url);
        await ThrowIfFailed(response, $"GET {url}");
        return (await response.Content.ReadFromJsonAsync<T>(SnakeCase))!;
    }

    private Task<T> PostAsync<T>(string url, object body, string prefer = "return=representation") =>
        SendAsync<T>(HttpMethod.Post, url, body, prefer);

    private Task<T> PatchAsync<T>(string url, object body) =>
        SendAsync<T>(HttpMethod.Patch, url, body, "return=representation");

    private async Task<T> SendAsync<T>(HttpMethod method, string url, object body, string prefer)
    {
        using var request = new HttpRequestMessage(method, url);
        request.Headers.Add("Prefer", prefer);
        request.Content = JsonContent.Create(body);

        using var response = await http.SendAsync(request);
        await ThrowIfFailed(response, $"{method} {url}");

        // "return=minimal" answers with no body at all.
        if (prefer.Contains("return=minimal")) return default!;
        return (await response.Content.ReadFromJsonAsync<T>(SnakeCase))!;
    }

    // Stops with an error that includes Supabase's own explanation.
    private static async Task ThrowIfFailed(HttpResponseMessage response, string what)
    {
        if (response.IsSuccessStatusCode) return;
        var details = await response.Content.ReadAsStringAsync();
        throw new HttpRequestException($"{what} fejlede ({(int)response.StatusCode}): {details}");
    }

    // --- What Supabase answers ------------------------------------------------

    // One row from organization_members with its organization's columns, or
    // one row from organizations (then Role is empty).
    private class MembershipRow
    {
        public string Role { get; set; } = "";
        public Guid Id { get; set; }
        public string Name { get; set; } = "";
        public string Slug { get; set; } = "";
        public string? Description { get; set; }
        public string? Email { get; set; }
        public string? Phone { get; set; }
        public bool IsActive { get; set; }
        public string? LogoUrl { get; set; }
        public string? CoverImageUrl { get; set; }
        public string? PrimaryColor { get; set; }
        public string? SecondaryColor { get; set; }
        public string? PickupInfo { get; set; }
    }

    // One row from organization_invitations, with its organization's name.
    private class InvitationRow
    {
        public Guid Id { get; set; }
        public Guid OrganizationId { get; set; }
        public string? InvitedEmail { get; set; }
        public string Role { get; set; } = "";
        public DateTimeOffset ExpiresAt { get; set; }
        public DateTimeOffset? AcceptedAt { get; set; }
        public DateTimeOffset? RevokedAt { get; set; }
        public string? OrganizationName { get; set; }
    }
}
