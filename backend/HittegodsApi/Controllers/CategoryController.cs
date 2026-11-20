using System.Net.Http.Headers;
using HittegodsApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HittegodsApi.Controllers;

[ApiController]
[Route("categories")]  // Every endpoint in this controller starts with /categories
[Authorize]            // Every endpoint needs a valid access token, otherwise 401
public class CategoryController(CategoryService categories) : ControllerBase
{
    // The raw token from the "Authorization: Bearer <token>" header, sent on to Supabase.
    private string AccessToken =>
        AuthenticationHeaderValue.Parse(Request.Headers.Authorization!).Parameter!;

    // GET /categories: every category, for the "Kategori" picker when creating an item.
    [HttpGet]
    public async Task<IActionResult> GetCategories()
    {
        // Ok = status 200: the list is sent as JSON.
        return Ok(await categories.GetCategoriesAsync(AccessToken));
    }
}
