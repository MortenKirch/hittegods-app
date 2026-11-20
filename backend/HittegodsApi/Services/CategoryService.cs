using System.Net.Http.Headers;
using System.Text.Json;
using HittegodsApi.Models;

namespace HittegodsApi.Services;

public class CategoryService(HttpClient http)
{
    // Supabase svarer med snake_case (user_created), C# bruger UserCreated
    private static readonly JsonSerializerOptions SnakeCase =
        new(JsonSerializerDefaults.Web) { PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower };

    // Alle kategorier, sorteret efter id (samme rækkefølge som i databasen).
    public async Task<List<Category>> GetCategoriesAsync(string accessToken)
    {
        using var request = new HttpRequestMessage(
            HttpMethod.Get,
            "rest/v1/categories?select=id,name,user_created,created_at&order=id");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);

        using var response = await http.SendAsync(request);
        response.EnsureSuccessStatusCode();

        return await response.Content.ReadFromJsonAsync<List<Category>>(SnakeCase) ?? [];
    }
}
