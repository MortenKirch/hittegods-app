using System.Text.Json;
using HittegodsApi.Models;

namespace HittegodsApi.Services;

public class AuthService(HttpClient http)
{
    // Supabase svarer med snake_case (access_token), C# bruger AccessToken
    private static readonly JsonSerializerOptions SnakeCase =
        new() { PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower };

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
}