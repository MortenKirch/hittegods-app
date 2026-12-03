using System.Security.Claims;
using HittegodsApi.Models;
using HittegodsApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HittegodsApi.Controllers;

[ApiController]
[Route("organizations")]  // Every endpoint in this controller starts with /organizations
[Authorize]               // Every endpoint needs a valid access token, otherwise 401
public class OrganizationController(OrganizationService organizations, ItemService items)
    : ControllerBase
{
    private Guid UserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    // GET /me/organizations: the organizations the user is a member of, with their role.
    // The "/" at the start means the address starts from the root, not from
    // /organizations. It lives here (not in UserController) because it needs
    // OrganizationService: if the secret key is missing, only this controller
    // fails, and /me/profile etc. still work.
    [HttpGet("/me/organizations")]
    public async Task<IActionResult> GetMyOrganizations()
    {
        // Ok = status 200: the list is sent as JSON (empty if not a member anywhere).
        return Ok(await organizations.GetMyOrganizationsAsync(UserId));
    }

    // GET /organizations/{organizationId}/members: everyone in the organization.
    // Only owner or admin; members don't get to see the member list.
    [HttpGet("{organizationId:guid}/members")]
    public async Task<IActionResult> GetMembers(Guid organizationId)
    {
        var role = await organizations.GetRoleAsync(organizationId, UserId);

        // Forbid = status 403: logged in, but not allowed to see this.
        if (role is not ("owner" or "admin"))
            return StatusCode(403, new { message = "Kun ejere og administratorer kan se medlemmerne" });

        // Ok = status 200: the list is sent as JSON.
        return Ok(await organizations.GetMembersAsync(organizationId));
    }

    // POST /organizations/{organizationId}/items/{itemId}/resolve: marks one of
    // the organization's items as resolved. Only owner or admin.
    [HttpPost("{organizationId:guid}/items/{itemId:guid}/resolve")]
    public async Task<IActionResult> ResolveItem(Guid organizationId, Guid itemId)
    {
        if (await CheckCanManageItem(organizationId, itemId) is { } problem) return problem;

        await items.ResolveItemAsync(itemId, UserId);

        // NoContent = status 204: done, and there is nothing to send back.
        return NoContent();
    }

    // DELETE /organizations/{organizationId}/items/{itemId}: deletes one of the
    // organization's items, with its pictures. Only owner or admin.
    [HttpDelete("{organizationId:guid}/items/{itemId:guid}")]
    public async Task<IActionResult> DeleteItem(Guid organizationId, Guid itemId)
    {
        if (await CheckCanManageItem(organizationId, itemId) is { } problem) return problem;

        await items.DeleteItemAsync(itemId, UserId);

        // NoContent = status 204: deleted, and there is nothing to send back.
        return NoContent();
    }

    // POST /organizations/{organizationId}/items/{itemId}/hide: removes another
    // user's public item from the organization's page (it isn't deleted; it can
    // still be seen in the whole network). Only owner or admin.
    [HttpPost("{organizationId:guid}/items/{itemId:guid}/hide")]
    public async Task<IActionResult> HideItem(Guid organizationId, Guid itemId)
    {
        var role = await organizations.GetRoleAsync(organizationId, UserId);
        if (role is not ("owner" or "admin"))
            return StatusCode(403, new { message = "Kun ejere og administratorer kan fjerne opslag" });

        // The organization's own items are resolved or deleted instead, not hidden.
        if (await organizations.IsOrganizationItemAsync(organizationId, itemId))
            return BadRequest(new { message = "Organisationens egne opslag slettes i stedet for at blive fjernet" });

        await organizations.HideItemAsync(organizationId, itemId, UserId);

        // NoContent = status 204: done, and there is nothing to send back.
        return NoContent();
    }

    // The rules for changing an item. Returns the error to send back, or null if allowed.
    // (These are checked here, because the service uses the secret key.)
    private async Task<IActionResult?> CheckCanManageItem(Guid organizationId, Guid itemId)
    {
        var role = await organizations.GetRoleAsync(organizationId, UserId);
        if (role is not ("owner" or "admin"))
            return StatusCode(403, new { message = "Kun ejere og administratorer kan redigere opslag" });

        // NotFound = status 404: the item doesn't exist, or wasn't created in this organization.
        if (!await organizations.IsOrganizationItemAsync(organizationId, itemId))
            return NotFound(new { message = "Opslaget findes ikke i organisationen" });

        return null;
    }

    // PATCH /organizations/{organizationId}: changes the organization's look
    // (colors, pickup text, logo and front page picture). Only owner or admin.
    // [FromForm] = the values come from a form, because it can contain pictures.
    [HttpPatch("{organizationId:guid}")]
    public async Task<IActionResult> UpdateOrganization(
        Guid organizationId, [FromForm] UpdateOrganizationRequest request)
    {
        // A color must be "#" and 6 hex digits, e.g. "#2B5F82", or empty.
        foreach (var color in new[] { request.PrimaryColor, request.SecondaryColor })
        {
            if (color is not null && !System.Text.RegularExpressions.Regex.IsMatch(color, "^#[0-9A-Fa-f]{6}$"))
                return BadRequest(new { message = $"\"{color}\" er ikke en farve som #2B5F82" });
        }

        var role = await organizations.GetRoleAsync(organizationId, UserId);
        if (role is not ("owner" or "admin"))
            return StatusCode(403, new { message = "Kun ejere og administratorer kan tilpasse organisationen" });

        var organization = await organizations.UpdateOrganizationAsync(organizationId, role, request);

        // Ok = status 200: saved. The organization is sent back with its new look.
        return Ok(organization);
    }

    // POST /organizations/{organizationId}/invitations: creates an invitation link.
    // Only an owner or admin of the organization may do this.
    [HttpPost("{organizationId:guid}/invitations")]
    public async Task<IActionResult> CreateInvitation(Guid organizationId, CreateInvitationRequest request)
    {
        // BadRequest = status 400: something in the request is wrong.
        if (request.Role is not ("admin" or "member"))
            return BadRequest(new { message = "role skal være \"admin\" eller \"member\"" });
        if (request.ExpiresInDays is < 1 or > 90)
            return BadRequest(new { message = "expiresInDays skal være mellem 1 og 90" });

        // The rule is checked here, because the service uses the secret key and
        // Supabase's own rules (RLS) don't apply to it.
        var role = await organizations.GetRoleAsync(organizationId, UserId);

        // Forbid = status 403: logged in, but not allowed to do this.
        if (role is not ("owner" or "admin"))
            return StatusCode(403, new { message = "Kun ejere og administratorer kan invitere" });

        var invitation = await organizations.CreateInvitationAsync(organizationId, UserId, request);

        // Ok = status 200: the invitation is created; the link is sent back.
        return Ok(invitation);
    }
}
