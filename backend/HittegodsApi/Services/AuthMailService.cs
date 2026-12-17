using System.Collections.Concurrent;
using System.Net.Http.Headers;
using System.Text.Json;
using System.Text.Json.Nodes;
using HittegodsApi.Mail;
using HittegodsApi.Models;

namespace HittegodsApi.Services;

public record AuthError(string? Code, string? Message);

// Sign-up and password reset with our own mails. Supabase makes the tokens (admin generate_link, so it
// sends nothing itself); we mail the link from info@ through Resend. The link opens a page on this
// server (AuthPagesController), which hands the token back to Supabase.
public class AuthMailService(
    HttpClient http, // publishable key: acts as the user
    IHttpClientFactory httpClients,
    MailTemplates templates,
    MailSender mail,
    ILogger<AuthMailService> logger)
{
    private static readonly JsonSerializerOptions SnakeCase = new() { PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower };

    // Secret key: may create users and links.
    private HttpClient Admin => httpClients.CreateClient("SupabaseAdmin");

    public static async Task<AuthError> ErrorOf(HttpResponseMessage response)
    {
        var body = await response.Content.ReadAsStringAsync();
        try
        {
            var json = JsonNode.Parse(body);
            var code = json?["error_code"]?.ToString() ?? json?["code"]?.ToString();
            var message = json?["msg"]?.ToString() ?? json?["message"]?.ToString() ?? json?["error_description"]?.ToString();
            return new AuthError(code, message);
        }
        catch (JsonException)
        {
            return new AuthError(null, body);
        }
    }

    private static string? Prop(JsonNode? link, string name) =>
        link?[name]?.GetValue<string>() ?? link?["properties"]?[name]?.GetValue<string>();

    private static string FullName(JsonNode? link) =>
        (link?["user_metadata"] ?? link?["user"]?["user_metadata"])?["full_name"] is JsonValue v
        && v.TryGetValue<string>(out var name) ? name : "";

    private static string Link(string baseUrl, string page, string tokenHash, string type) =>
        $"{baseUrl}/konto/{page}?token_hash={Uri.EscapeDataString(tokenHash)}&type={Uri.EscapeDataString(type)}";

    // Creates the unconfirmed user and mails the confirmation link.
    public async Task<AuthError?> SignUpAsync(string fullName, string email, string password, string baseUrl)
    {
        using var response = await Admin.PostAsJsonAsync("auth/v1/admin/generate_link", new
        {
            type = "signup",
            email,
            password,
            data = new { full_name = fullName },
        });
        if (!response.IsSuccessStatusCode) return await ErrorOf(response);

        var link = await response.Content.ReadFromJsonAsync<JsonNode>();
        var tokenHash = Prop(link, "hashed_token");
        var type = Prop(link, "verification_type") ?? "signup";
        if (tokenHash is null) return new AuthError("no_token", "generate_link gav intet token");

        var sent = await mail.SendAsync(email, templates.ConfirmEmail(fullName, Link(baseUrl, "bekraeft", tokenHash, type)));
        return sent ? null : new AuthError("mail_failed", null);
    }

    // Doesn't reveal whether the e-mail has an account: the caller answers the same either way.
    public async Task RequestPasswordResetAsync(string email, string baseUrl)
    {
        using var response = await Admin.PostAsJsonAsync("auth/v1/admin/generate_link", new { type = "recovery", email });
        if (!response.IsSuccessStatusCode)
        {
            var error = await ErrorOf(response);
            if (error.Code != "user_not_found") logger.LogError("Nulstilling af adgangskode fejlede: {Error}", error.Message);
            return;
        }
        var link = await response.Content.ReadFromJsonAsync<JsonNode>();
        var tokenHash = Prop(link, "hashed_token");
        if (tokenHash is null) return;
        await mail.SendAsync(email, templates.ResetPassword(FullName(link), Link(baseUrl, "ny-adgangskode", tokenHash, "recovery")));
    }

    // Uses up the one-time token from a mail. Null if it is expired or already used.
    public async Task<(SupabaseSession Session, string FullName)?> VerifyAsync(string tokenHash, string type)
    {
        using var response = await http.PostAsJsonAsync("auth/v1/verify", new { type, token_hash = tokenHash });
        if (!response.IsSuccessStatusCode)
        {
            logger.LogWarning("Bekræftelse af link fejlede: {Error}", (await ErrorOf(response)).Message);
            return null;
        }
        var json = await response.Content.ReadFromJsonAsync<JsonNode>();
        var session = json.Deserialize<SupabaseSession>(SnakeCase);
        if (session is not { AccessToken.Length: > 0 }) return null;
        return (session, FullName(json?["user"]));
    }

    // Sets the password with the session from a recovery link, then ends that session and tells the owner.
    public async Task<AuthError?> SetPasswordAsync(SupabaseSession session, string password, string fullName)
    {
        using (var request = new HttpRequestMessage(HttpMethod.Put, "auth/v1/user"))
        {
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", session.AccessToken);
            request.Content = JsonContent.Create(new { password });
            using var response = await http.SendAsync(request);
            if (!response.IsSuccessStatusCode) return await ErrorOf(response);
        }

        using (var logout = new HttpRequestMessage(HttpMethod.Post, "auth/v1/logout?scope=local"))
        {
            logout.Headers.Authorization = new AuthenticationHeaderValue("Bearer", session.AccessToken);
            using var _ = await http.SendAsync(logout);
        }

        if (session.User.Email is { Length: > 0 } email)
            await mail.SendAsync(email, templates.PasswordChanged(fullName));
        return null;
    }
}

// Max attempts per hour, per kind and key (IP or e-mail). In memory: resets when the server restarts.
public class RateLimiter
{
    private static readonly Dictionary<string, int> Limits = new()
    {
        ["signup"] = 5,
        ["reset"] = 5,
        ["reset-email"] = 3,
    };

    private readonly ConcurrentDictionary<string, List<DateTimeOffset>> attempts = new();

    public bool WithinLimit(string kind, string key)
    {
        var now = DateTimeOffset.UtcNow;
        var list = attempts.GetOrAdd($"{kind}:{key}", _ => []);
        lock (list)
        {
            list.RemoveAll(t => t < now.AddHours(-1));
            if (list.Count >= Limits[kind]) return false;
            list.Add(now);
            return true;
        }
    }
}
