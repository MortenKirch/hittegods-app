using System.Net.Http.Headers;
using System.Text.Json;
using HittegodsApi.Models;

namespace HittegodsApi.Services;

public class UserService(HttpClient http)
{
    // Supabase svarer med snake_case (full_name), C# bruger FullName
    private static readonly JsonSerializerOptions SnakeCase =
        new(JsonSerializerDefaults.Web) { PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower };

    // Henter brugerens egen række. Brugerens eget token sendes med, så
    // Supabase ser forespørgslen som den bruger, og RLS-regler som
    // "auth.uid() = id" virker.
    public async Task<UserProfile?> GetProfileAsync(Guid userId, string accessToken)
    {
        using var request = new HttpRequestMessage(
            HttpMethod.Get,
            $"rest/v1/users?select=id,full_name,phone,avatar_url,created_at&id=eq.{userId}&limit=1");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);

        using var response = await http.SendAsync(request);
        response.EnsureSuccessStatusCode();

        var rows = await response.Content.ReadFromJsonAsync<List<UserProfile>>(SnakeCase);
        return rows?.FirstOrDefault();
    }

    // Ændrer navn og telefon på brugerens egen række og returnerer den nye
    // version. Null betyder, at ingen række blev ændret: den findes ikke,
    // eller RLS tillader ikke brugeren at opdatere den.
    public async Task<UserProfile?> UpdateProfileAsync(
        Guid userId, string accessToken, string fullName, string? phone)
    {
        using var request = new HttpRequestMessage(
            HttpMethod.Patch,
            $"rest/v1/users?id=eq.{userId}&select=id,full_name,phone,avatar_url,created_at");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);
        // Få den ændrede række tilbage i svaret i stedet for et tomt svar.
        request.Headers.Add("Prefer", "return=representation");
        request.Content = JsonContent.Create(new { full_name = fullName, phone });

        using var response = await http.SendAsync(request);
        response.EnsureSuccessStatusCode();

        var rows = await response.Content.ReadFromJsonAsync<List<UserProfile>>(SnakeCase);
        return rows?.FirstOrDefault();
    }
}
