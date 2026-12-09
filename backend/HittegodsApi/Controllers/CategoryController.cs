using System.Net.Http.Headers;
using HittegodsApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HittegodsApi.Controllers;

[ApiController]
[Route("categories")]
[Authorize]
public class CategoryController(CategoryService categories) : ControllerBase
{
    private string AccessToken =>
        AuthenticationHeaderValue.Parse(Request.Headers.Authorization!).Parameter!;

    [HttpGet]
    public async Task<IActionResult> GetCategories()
    {
        return Ok(await categories.GetCategoriesAsync(AccessToken));
    }
}
