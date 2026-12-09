using System.Net.Http.Headers;
using System.Text.Json;
using HittegodsApi.Models;

namespace HittegodsApi.Services;

public class UserService(HttpClient http)
{
    private static readonly JsonSerializerOptions SnakeCase =
        new(JsonSerializerDefaults.Web) { PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower };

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

    public async Task<UserProfile?> UpdateProfileAsync(
        Guid userId, string accessToken, string fullName, string? phone)
    {
        using var request = new HttpRequestMessage(
            HttpMethod.Patch,
            $"rest/v1/users?id=eq.{userId}&select=id,full_name,phone,avatar_url,created_at");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);
        request.Headers.Add("Prefer", "return=representation");
        request.Content = JsonContent.Create(new { full_name = fullName, phone });

        using var response = await http.SendAsync(request);
        response.EnsureSuccessStatusCode();

        var rows = await response.Content.ReadFromJsonAsync<List<UserProfile>>(SnakeCase);
        return rows?.FirstOrDefault();
    }
}
