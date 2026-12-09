using System.Security.Cryptography;
using System.Text.Json;
using HittegodsApi.Models;

namespace HittegodsApi.Services;

public class OrganizationService(HttpClient http)
{
    private static readonly JsonSerializerOptions SnakeCase =
        new(JsonSerializerDefaults.Web) { PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower };

    public async Task<List<MyOrganization>> GetMyOrganizationsAsync(Guid userId)
    {
        var rows = await GetAsync<List<MembershipRow>>(
            $"rest/v1/organization_members?user_id=eq.{userId}&select=role,...organizations({OrganizationColumns})");

        return rows.Where(r => r.IsActive).Select(ToMyOrganization).OrderBy(o => o.Name).ToList();
    }

    private const string OrganizationColumns =
        "id,name,slug,description,email,phone,is_active,"
        + "logo_url,cover_image_url,primary_color,secondary_color,pickup_info";

    public async Task<bool> IsOrganizationItemAsync(Guid organizationId, Guid itemId)
    {
        var rows = await GetAsync<List<JsonElement>>(
            $"rest/v1/items?id=eq.{itemId}&created_in_organization_id=eq.{organizationId}&select=id");
        return rows.Count > 0;
    }

    public async Task HideItemAsync(Guid organizationId, Guid itemId, Guid hiddenBy)
    {
        await PostAsync<List<JsonElement>>(
            "rest/v1/organization_hidden_items?on_conflict=organization_id,item_id",
            new { organization_id = organizationId, item_id = itemId, hidden_by = hiddenBy },
            prefer: "resolution=ignore-duplicates,return=minimal");
    }

    public async Task<List<OrganizationMember>> GetMembersAsync(Guid organizationId)
    {
        var members = await GetAsync<List<OrganizationMember>>(
            $"rest/v1/organization_members?organization_id=eq.{organizationId}"
            + "&select=user_id,role,joined_at,...users(full_name,avatar_url)&order=joined_at");

        var order = new[] { "owner", "admin", "member" };
        return members.OrderBy(m => Array.IndexOf(order, m.Role)).ToList();
    }

    public async Task<MyOrganization> UpdateOrganizationAsync(
        Guid organizationId, string role, UpdateOrganizationRequest request)
    {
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

    public async Task<string?> GetRoleAsync(Guid organizationId, Guid userId)
    {
        var rows = await GetAsync<List<MembershipRow>>(
            $"rest/v1/organization_members?organization_id=eq.{organizationId}&user_id=eq.{userId}&select=role");
        return rows.FirstOrDefault()?.Role;
    }

    private const int InvitationDays = 30;

    private static string Unanswered() =>
        "accepted_at=is.null&declined_at=is.null&revoked_at=is.null"
        + $"&expires_at=gt.{Uri.EscapeDataString(DateTimeOffset.UtcNow.ToString("o"))}";

    public async Task<InviteStatus> InviteAsync(Guid organizationId, Guid invitedBy, string email)
    {
        email = email.Trim().ToLowerInvariant();

        var isMember = await PostAsync<bool>("rest/v1/rpc/organization_has_member_email",
            new { org_id = organizationId, member_email = email });
        if (isMember) return InviteStatus.AlreadyMember;

        var existing = await GetAsync<List<InvitationRow>>(
            $"rest/v1/organization_invitations?organization_id=eq.{organizationId}"
            + $"&invited_email=eq.{Uri.EscapeDataString(email)}&{Unanswered()}&select=id");
        if (existing.Count > 0) return InviteStatus.AlreadyInvited;

        await PostAsync<List<InvitationRow>>("rest/v1/organization_invitations", new
        {
            organization_id = organizationId,
            invited_by = invitedBy,
            invited_email = email,
            role = "member",
            expires_at = DateTimeOffset.UtcNow.AddDays(InvitationDays),
        }, prefer: "return=minimal");
        return InviteStatus.Invited;
    }

    public async Task<List<PendingInvitation>> GetPendingInvitationsAsync(Guid organizationId)
    {
        var rows = await GetAsync<List<InvitationRow>>(
            $"rest/v1/organization_invitations?organization_id=eq.{organizationId}&{Unanswered()}"
            + "&select=id,invited_email,created_at,expires_at&order=created_at.desc");
        return rows.Select(r => new PendingInvitation
        {
            Id = r.Id,
            Email = r.InvitedEmail ?? "",
            CreatedAt = r.CreatedAt,
            ExpiresAt = r.ExpiresAt,
        }).ToList();
    }

    public async Task<bool> CancelInvitationAsync(Guid organizationId, Guid invitationId)
    {
        var changed = await PatchAsync<List<InvitationRow>>(
            $"rest/v1/organization_invitations?id=eq.{invitationId}&organization_id=eq.{organizationId}"
            + $"&{Unanswered()}&select=id",
            new { revoked_at = DateTimeOffset.UtcNow });
        return changed.Count > 0;
    }

    public async Task<List<MyInvitation>> GetMyInvitationsAsync(string userEmail)
    {
        var email = Uri.EscapeDataString(userEmail.Trim().ToLowerInvariant());
        var rows = await GetAsync<List<InvitationRow>>(
            $"rest/v1/organization_invitations?invited_email=eq.{email}&{Unanswered()}"
            + "&select=id,organization_id,created_at,expires_at,"
            + "organizations(name,logo_url,primary_color),inviter:users(full_name)"
            + "&order=created_at.desc");
        return rows.Select(r => new MyInvitation
        {
            Id = r.Id,
            OrganizationId = r.OrganizationId,
            OrganizationName = r.Organizations?.Name ?? "",
            LogoUrl = r.Organizations?.LogoUrl,
            PrimaryColor = r.Organizations?.PrimaryColor,
            InvitedByName = r.Inviter?.FullName,
            CreatedAt = r.CreatedAt,
            ExpiresAt = r.ExpiresAt,
        }).ToList();
    }

    public async Task<bool> AnswerInvitationAsync(Guid invitationId, Guid userId, string userEmail, bool accept)
    {
        var email = Uri.EscapeDataString(userEmail.Trim().ToLowerInvariant());
        object change = accept
            ? new { accepted_at = DateTimeOffset.UtcNow }
            : new { declined_at = DateTimeOffset.UtcNow };

        var answered = await PatchAsync<List<InvitationRow>>(
            $"rest/v1/organization_invitations?id=eq.{invitationId}&invited_email=eq.{email}"
            + $"&{Unanswered()}&select=id,organization_id,role",
            change);
        if (answered.Count == 0) return false;

        if (accept)
            await PostAsync<List<MembershipRow>>(
                "rest/v1/organization_members?on_conflict=organization_id,user_id",
                new { organization_id = answered[0].OrganizationId, user_id = userId, role = answered[0].Role },
                prefer: "resolution=ignore-duplicates,return=minimal");
        return true;
    }

    private const string JoinCodeAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    public static string NormalizeJoinCode(string code) =>
        new(code.ToUpperInvariant().Where(char.IsAsciiLetterOrDigit).ToArray());

    public static string FormatJoinCode(string code) =>
        code.Length == 8 ? $"{code[..4]}-{code[4..]}" : code;

    public async Task<string?> GetJoinCodeAsync(Guid organizationId)
    {
        var rows = await GetAsync<List<JoinLinkRow>>(
            $"rest/v1/organization_join_links?organization_id=eq.{organizationId}&select=code");
        return rows.FirstOrDefault()?.Code;
    }

    public async Task<string> CreateJoinCodeAsync(Guid organizationId, Guid createdBy)
    {
        for (var attempt = 0; ; attempt++)
        {
            var code = new string(RandomNumberGenerator.GetItems<char>(JoinCodeAlphabet, 8));
            try
            {
                await PostAsync<List<JoinLinkRow>>(
                    "rest/v1/organization_join_links?on_conflict=organization_id",
                    new { organization_id = organizationId, code, created_by = createdBy, created_at = DateTimeOffset.UtcNow },
                    prefer: "resolution=merge-duplicates,return=minimal");
                return code;
            }
            catch (HttpRequestException) when (attempt < 2)
            {
            }
        }
    }

    public async Task DeleteJoinCodeAsync(Guid organizationId)
    {
        using var response = await http.DeleteAsync(
            $"rest/v1/organization_join_links?organization_id=eq.{organizationId}");
        await ThrowIfFailed(response, "DELETE organization_join_links");
    }

    public async Task<JoinPreview?> GetJoinPreviewAsync(string code)
    {
        code = NormalizeJoinCode(code);
        if (code.Length != 8) return null;

        var rows = await GetAsync<List<JoinLinkRow>>(
            $"rest/v1/organization_join_links?code=eq.{code}"
            + "&select=organization_id,organizations(name,logo_url,primary_color,is_active)");
        var row = rows.FirstOrDefault();
        if (row?.Organizations is not { IsActive: true } org) return null;

        return new JoinPreview
        {
            OrganizationId = row.OrganizationId,
            Name = org.Name,
            LogoUrl = org.LogoUrl,
            PrimaryColor = org.PrimaryColor,
        };
    }

    public async Task<JoinPreview?> JoinWithCodeAsync(string code, Guid userId)
    {
        var preview = await GetJoinPreviewAsync(code);
        if (preview is null) return null;

        await PostAsync<List<MembershipRow>>(
            "rest/v1/organization_members?on_conflict=organization_id,user_id",
            new { organization_id = preview.OrganizationId, user_id = userId, role = "member" },
            prefer: "resolution=ignore-duplicates,return=minimal");
        return preview;
    }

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

        if (prefer.Contains("return=minimal")) return default!;
        return (await response.Content.ReadFromJsonAsync<T>(SnakeCase))!;
    }

    private static async Task ThrowIfFailed(HttpResponseMessage response, string what)
    {
        if (response.IsSuccessStatusCode) return;
        var details = await response.Content.ReadAsStringAsync();
        throw new HttpRequestException($"{what} fejlede ({(int)response.StatusCode}): {details}");
    }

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

    private class InvitationRow
    {
        public Guid Id { get; set; }
        public Guid OrganizationId { get; set; }
        public string? InvitedEmail { get; set; }
        public string Role { get; set; } = "";
        public DateTimeOffset CreatedAt { get; set; }
        public DateTimeOffset ExpiresAt { get; set; }
        public InvitationOrganization? Organizations { get; set; }
        public InvitationInviter? Inviter { get; set; }
    }

    private class InvitationOrganization
    {
        public string Name { get; set; } = "";
        public string? LogoUrl { get; set; }
        public string? PrimaryColor { get; set; }
    }

    private class InvitationInviter
    {
        public string? FullName { get; set; }
    }

    private class JoinLinkRow
    {
        public Guid OrganizationId { get; set; }
        public string Code { get; set; } = "";
        public JoinOrganization? Organizations { get; set; }
    }

    private class JoinOrganization
    {
        public string Name { get; set; } = "";
        public string? LogoUrl { get; set; }
        public string? PrimaryColor { get; set; }
        public bool IsActive { get; set; }
    }
}
