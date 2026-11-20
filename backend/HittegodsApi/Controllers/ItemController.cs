using System.Net.Http.Headers;
using System.Security.Claims;
using HittegodsApi.Models;
using HittegodsApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HittegodsApi.Controllers;

[ApiController]
[Route("items")]  // Every endpoint in this controller starts with /items
[Authorize]       // Every endpoint needs a valid access token, otherwise 401
public class ItemController(ItemService items) : ControllerBase
{
    // The raw token from the "Authorization: Bearer <token>" header, sent on to Supabase.
    private string AccessToken =>
        AuthenticationHeaderValue.Parse(Request.Headers.Authorization!).Parameter!;

    // GET /items: one page of lost and found items, newest first.
    // Front page:    GET /items?limit=6
    // Genstande tab: GET /items?limit=10&offset=0, then offset=10, offset=20, ...
    // [FromQuery] = the values come from the URL after the "?".
    [HttpGet]
    public async Task<IActionResult> GetItems([FromQuery] ItemQuery query)
    {
        // BadRequest = status 400: the app asked for something that doesn't make sense.
        if (query.Limit < 1 || query.Limit > 50)
            return BadRequest(new { message = "limit skal være mellem 1 og 50" });
        if (query.Offset < 0)
            return BadRequest(new { message = "offset må ikke være negativ" });

        var page = await items.GetItemsAsync(query, AccessToken);

        // Ok = status 200: the page is sent as JSON.
        return Ok(page);
    }

    // GET /items/filters: the choices on the "Filtre" screen (regions and cities,
    // each with how many items there are in it).
    [HttpGet("filters")]
    public async Task<IActionResult> GetFilterOptions()
    {
        // Ok = status 200: the choices are sent as JSON.
        return Ok(await items.GetFilterOptionsAsync(AccessToken));
    }

    // POST /items: creates a lost or found item, with an optional picture.
    // [FromForm] = the values come from a form ("multipart/form-data"), not JSON,
    // because the request can contain a picture file.
    [HttpPost]
    public async Task<IActionResult> CreateItem([FromForm] CreateItemRequest request)
    {
        // BadRequest = status 400: something required is missing or wrong.
        if (request.Type is not ("lost" or "found"))
            return BadRequest(new { message = "type skal være \"lost\" eller \"found\"" });
        if (string.IsNullOrWhiteSpace(request.Title))
            return BadRequest(new { message = "Skriv hvad genstanden er" });

        // The owner is always the logged-in user, read from the token, never from the app.
        var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var id = await items.CreateItemAsync(userId, AccessToken, request);

        // Ok = status 200: created. The new id is sent back so the app can open the item.
        return Ok(new CreateItemResponse { Id = id });
    }
}
