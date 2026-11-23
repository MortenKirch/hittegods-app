using System.Net.Http.Headers;
using System.Text.Json;
using HittegodsApi.Models;

namespace HittegodsApi.Services;

public class AuthService(HttpClient http)
{
    // Supabase svarer med snake_case (access_token), C# bruger AccessToken
    private static readonly JsonSerializerOptions SnakeCase =
        new() { PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower };

    // Logger ind med e-mail og adgangskode. Null betyder, at Supabase afviste
    // dem (forkert e-mail eller adgangskode).
    public async Task<SupabaseSession?> LoginAsync(string email, string password)
    {
        var response = await http.PostAsJsonAsync(
            "auth/v1/token?grant_type=password",
            new { email, password });

        if (!response.IsSuccessStatusCode) return null;

        return await response.Content.ReadFromJsonAsync<SupabaseSession>(SnakeCase);
    }

    // Opretter en ny bruger i Supabase. Navnet sendes med som "metadata"
    // (full_name), så databasens trigger handle_new_user kan lægge det i
    // users-tabellen, når brugeren oprettes.
    public async Task<RegisterResult> RegisterAsync(string fullName, string email, string password)
    {
        var response = await http.PostAsJsonAsync(
            "auth/v1/signup",
            new { email, password, data = new { full_name = fullName } });
        var body = await response.Content.ReadAsStringAsync();

        if (!response.IsSuccessStatusCode)
        {
            // Supabase says what went wrong in "error_code" (newer) or "code".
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

        // Without e-mail confirmation, Supabase logs the user in right away and
        // sends a session (with access_token). With it, only the new user comes
        // back, and the user must click the link in the mail first.
        if (!body.Contains("\"access_token\""))
            return new RegisterResult { Status = RegisterStatus.ConfirmEmail };

        return new RegisterResult
        {
            Status = RegisterStatus.SignedIn,
            Session = JsonSerializer.Deserialize<SupabaseSession>(body, SnakeCase),
        };
    }

    // Bytter et refresh token til en ny session. Supabase giver samtidig et nyt
    // refresh token, og det gamle kan ikke bruges igen.
    public async Task<SupabaseSession?> RefreshAsync(string refreshToken)
    {
        var response = await http.PostAsJsonAsync(
            "auth/v1/token?grant_type=refresh_token",
            new { refresh_token = refreshToken });

        if (!response.IsSuccessStatusCode) return null;

        return await response.Content.ReadFromJsonAsync<SupabaseSession>(SnakeCase);
    }

    // Beder Supabase om at skifte brugerens e-mail. Supabase sender en
    // bekræftelsesmail, og e-mailen skifter først, når linket er klikket.
    // False betyder, at Supabase afviste den (fx ugyldig eller allerede i brug).
    public async Task<bool> RequestEmailChangeAsync(string accessToken, string email)
    {
        using var request = new HttpRequestMessage(HttpMethod.Put, "auth/v1/user");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);
        request.Content = JsonContent.Create(new { email });

        using var response = await http.SendAsync(request);
        return response.IsSuccessStatusCode;
    }
}