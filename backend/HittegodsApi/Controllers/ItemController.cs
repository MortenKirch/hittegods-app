using System.Net.Http.Headers;
using System.Security.Claims;
using HittegodsApi.Models;
using HittegodsApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HittegodsApi.Controllers;

[ApiController]
[Route("items")]
[Authorize]
public class ItemController(ItemService items) : ControllerBase
{
    private string AccessToken =>
        AuthenticationHeaderValue.Parse(Request.Headers.Authorization!).Parameter!;

    private Guid UserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    private ObjectResult NotAMember() =>
        StatusCode(403, new { message = "Du er ikke medlem af organisationen" });

    [HttpGet]
    public async Task<IActionResult> GetItems([FromQuery] ItemQuery query)
    {
        if (query.Limit < 1 || query.Limit > 50)
            return BadRequest(new { message = "limit skal være mellem 1 og 50" });
        if (query.Offset < 0)
            return BadRequest(new { message = "offset må ikke være negativ" });

        if (query.Organization is { } organizationId && !await items.IsMemberAsync(organizationId, UserId))
            return NotAMember();

        var page = await items.GetItemsAsync(query, AccessToken);

        return Ok(page);
    }

    [HttpGet("/me/items")]
    public async Task<IActionResult> GetMyItems([FromQuery] int limit = 10, [FromQuery] int offset = 0)
    {
        if (limit < 1 || limit > 50)
            return BadRequest(new { message = "limit skal være mellem 1 og 50" });

        var query = new ItemQuery { Limit = limit, Offset = Math.Max(0, offset) };
        return Ok(await items.GetItemsAsync(query, AccessToken, ownerId: UserId));
    }

    [HttpPost("/me/items/{itemId:guid}/resolve")]
    public async Task<IActionResult> ResolveMyItem(Guid itemId)
    {
        if (!await items.IsOwnItemAsync(itemId, UserId)) return NotYourItem();
        await items.ResolveItemAsync(itemId, UserId);

        return NoContent();
    }

    [HttpDelete("/me/items/{itemId:guid}")]
    public async Task<IActionResult> DeleteMyItem(Guid itemId)
    {
        if (!await items.IsOwnItemAsync(itemId, UserId)) return NotYourItem();
        await items.DeleteItemAsync(itemId, UserId);

        return NoContent();
    }

    private ObjectResult NotYourItem() =>
        NotFound(new { message = "Opslaget findes ikke blandt dine opslag" });

    [HttpGet("filters")]
    public async Task<IActionResult> GetFilterOptions()
    {
        return Ok(await items.GetFilterOptionsAsync(AccessToken));
    }

    [HttpPost]
    public async Task<IActionResult> CreateItem([FromForm] CreateItemRequest request)
    {
        if (request.Type is not ("lost" or "found"))
            return BadRequest(new { message = "type skal være \"lost\" eller \"found\"" });
        if (string.IsNullOrWhiteSpace(request.Title))
            return BadRequest(new { message = "Skriv hvad genstanden er" });

        if (request.OrganizationId is { } organizationId && !await items.IsMemberAsync(organizationId, UserId))
            return NotAMember();

        var id = await items.CreateItemAsync(UserId, AccessToken, request);

        return Ok(new CreateItemResponse { Id = id });
    }
}
