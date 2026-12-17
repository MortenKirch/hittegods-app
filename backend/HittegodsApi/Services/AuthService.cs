using System.Net.Http.Headers;
using System.Text.Json;
using HittegodsApi.Models;

namespace HittegodsApi.Services;

public class AuthService(HttpClient http)
{
    private static readonly JsonSerializerOptions SnakeCase =
        new() { PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower };

    // On failure, the Supabase error code (e.g. invalid_credentials, email_not_confirmed).
    public async Task<(SupabaseSession? Session, string? ErrorCode)> LoginAsync(string email, string password)
    {
        using var response = await http.PostAsJsonAsync(
            "auth/v1/token?grant_type=password",
            new { email, password });

        if (!response.IsSuccessStatusCode) return (null, (await AuthMailService.ErrorOf(response)).Code);

        return (await response.Content.ReadFromJsonAsync<SupabaseSession>(SnakeCase), null);
    }

    public async Task<RegisterResult> RegisterAsync(string fullName, string email, string password)
    {
        var response = await http.PostAsJsonAsync(
            "auth/v1/signup",
            new { email, password, data = new { full_name = fullName } });
        var body = await response.Content.ReadAsStringAsync();

        if (!response.IsSuccessStatusCode)
        {
            using var error = JsonDocument.Parse(body);
            var code = error.RootElement.TryGetProperty("error_code", out var c) ? c.GetString()
                     : error.RootElement.TryGetProperty("code", out c) ? c.ToString()
                     : null;
            return new RegisterResult
            {
                Status = code switch
                {
                    "user_already_exists" or "email_exists" => RegisterStatus.EmailTaken,
                    "weak_password" => RegisterStatus.WeakPassword,
                    _ => RegisterStatus.Invalid,
                },
            };
        }

        if (!body.Contains("\"access_token\""))
            return new RegisterResult { Status = RegisterStatus.ConfirmEmail };

        return new RegisterResult
        {
            Status = RegisterStatus.SignedIn,
            Session = JsonSerializer.Deserialize<SupabaseSession>(body, SnakeCase),
        };
    }

    public async Task<SupabaseSession?> RefreshAsync(string refreshToken)
    {
        var response = await http.PostAsJsonAsync(
            "auth/v1/token?grant_type=refresh_token",
            new { refresh_token = refreshToken });

        if (!response.IsSuccessStatusCode) return null;

        return await response.Content.ReadFromJsonAsync<SupabaseSession>(SnakeCase);
    }

    public async Task<bool> RequestEmailChangeAsync(string accessToken, string email)
    {
        using var request = new HttpRequestMessage(HttpMethod.Put, "auth/v1/user");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);
        request.Content = JsonContent.Create(new { email });

        using var response = await http.SendAsync(request);
        return response.IsSuccessStatusCode;
    }
}