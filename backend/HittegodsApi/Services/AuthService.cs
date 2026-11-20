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