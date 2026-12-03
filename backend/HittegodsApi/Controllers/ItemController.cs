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

    private Guid UserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    // Forbid = status 403: logged in, but not a member of the organization.
    private ObjectResult NotAMember() =>
        StatusCode(403, new { message = "Du er ikke medlem af organisationen" });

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

        // An organization's items include its non-public ones, so only members may list them.
        if (query.Organization is { } organizationId && !await items.IsMemberAsync(organizationId, UserId))
            return NotAMember();

        var page = await items.GetItemsAsync(query, AccessToken);

        // Ok = status 200: the page is sent as JSON.
        return Ok(page);
    }

    // --- The user's own items ("Mine opslag" on the profile) ---------------------
    // The "/" at the start means the address starts from the root (/me/...), not
    // from /items.

    // GET /me/items: the logged-in user's own active items, newest first.
    // Includes items created in organizations, which aren't public.
    [HttpGet("/me/items")]
    public async Task<IActionResult> GetMyItems([FromQuery] int limit = 10, [FromQuery] int offset = 0)
    {
        if (limit < 1 || limit > 50)
            return BadRequest(new { message = "limit skal være mellem 1 og 50" });

        var query = new ItemQuery { Limit = limit, Offset = Math.Max(0, offset) };
        // The owner is the user from the token, so nobody can list someone else's items.
        return Ok(await items.GetItemsAsync(query, AccessToken, ownerId: UserId));
    }

    // POST /me/items/{itemId}/resolve: marks one of the user's own items as resolved.
    [HttpPost("/me/items/{itemId:guid}/resolve")]
    public async Task<IActionResult> ResolveMyItem(Guid itemId)
    {
        if (!await items.IsOwnItemAsync(itemId, UserId)) return NotYourItem();
        await items.ResolveItemAsync(itemId, UserId);

        // NoContent = status 204: done, and there is nothing to send back.
        return NoContent();
    }

    // DELETE /me/items/{itemId}: deletes one of the user's own items, with its pictures.
    [HttpDelete("/me/items/{itemId:guid}")]
    public async Task<IActionResult> DeleteMyItem(Guid itemId)
    {
        if (!await items.IsOwnItemAsync(itemId, UserId)) return NotYourItem();
        await items.DeleteItemAsync(itemId, UserId);

        // NoContent = status 204: deleted, and there is nothing to send back.
        return NoContent();
    }

    // NotFound = status 404: the item doesn't exist, or belongs to someone else.
    // (404 rather than 403, so nobody can find out which item ids exist.)
    private ObjectResult NotYourItem() =>
        NotFound(new { message = "Opslaget findes ikke blandt dine opslag" });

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

        // Only members may create items in an organization.
        if (request.OrganizationId is { } organizationId && !await items.IsMemberAsync(organizationId, UserId))
            return NotAMember();

        // The owner is always the logged-in user, read from the token, never from the app.
        var id = await items.CreateItemAsync(UserId, AccessToken, request);

        // Ok = status 200: created. The new id is sent back so the app can open the item.
        return Ok(new CreateItemResponse { Id = id });
    }
}
