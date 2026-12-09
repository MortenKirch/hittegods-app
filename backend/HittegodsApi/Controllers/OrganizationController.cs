using System.Security.Claims;
using HittegodsApi.Models;
using HittegodsApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HittegodsApi.Controllers;

[ApiController]
[Route("organizations")]
[Authorize]
public class OrganizationController(OrganizationService organizations, ItemService items, IConfiguration config)
    : ControllerBase
{
    private Guid UserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet("/me/organizations")]
    public async Task<IActionResult> GetMyOrganizations()
    {
        return Ok(await organizations.GetMyOrganizationsAsync(UserId));
    }

    [HttpGet("{organizationId:guid}/members")]
    public async Task<IActionResult> GetMembers(Guid organizationId)
    {
        var role = await organizations.GetRoleAsync(organizationId, UserId);

        if (role is not ("owner" or "admin"))
            return StatusCode(403, new { message = "Kun ejere og administratorer kan se medlemmerne" });

        return Ok(await organizations.GetMembersAsync(organizationId));
    }

    [HttpPost("{organizationId:guid}/items/{itemId:guid}/resolve")]
    public async Task<IActionResult> ResolveItem(Guid organizationId, Guid itemId)
    {
        if (await CheckCanManageItem(organizationId, itemId) is { } problem) return problem;

        await items.ResolveItemAsync(itemId, UserId);

        return NoContent();
    }

    [HttpDelete("{organizationId:guid}/items/{itemId:guid}")]
    public async Task<IActionResult> DeleteItem(Guid organizationId, Guid itemId)
    {
        if (await CheckCanManageItem(organizationId, itemId) is { } problem) return problem;

        await items.DeleteItemAsync(itemId, UserId);

        return NoContent();
    }

    [HttpPost("{organizationId:guid}/items/{itemId:guid}/hide")]
    public async Task<IActionResult> HideItem(Guid organizationId, Guid itemId)
    {
        var role = await organizations.GetRoleAsync(organizationId, UserId);
        if (role is not ("owner" or "admin"))
            return StatusCode(403, new { message = "Kun ejere og administratorer kan fjerne opslag" });

        if (await organizations.IsOrganizationItemAsync(organizationId, itemId))
            return BadRequest(new { message = "Organisationens egne opslag slettes i stedet for at blive fjernet" });

        await organizations.HideItemAsync(organizationId, itemId, UserId);

        return NoContent();
    }

    private async Task<IActionResult?> CheckCanManageItem(Guid organizationId, Guid itemId)
    {
        var role = await organizations.GetRoleAsync(organizationId, UserId);
        if (role is not ("owner" or "admin"))
            return StatusCode(403, new { message = "Kun ejere og administratorer kan redigere opslag" });

        if (!await organizations.IsOrganizationItemAsync(organizationId, itemId))
            return NotFound(new { message = "Opslaget findes ikke i organisationen" });

        return null;
    }

    [HttpPatch("{organizationId:guid}")]
    public async Task<IActionResult> UpdateOrganization(
        Guid organizationId, [FromForm] UpdateOrganizationRequest request)
    {
        foreach (var color in new[] { request.PrimaryColor, request.SecondaryColor })
        {
            if (color is not null && !System.Text.RegularExpressions.Regex.IsMatch(color, "^#[0-9A-Fa-f]{6}$"))
                return BadRequest(new { message = $"\"{color}\" er ikke en farve som #2B5F82" });
        }

        var role = await organizations.GetRoleAsync(organizationId, UserId);
        if (role is not ("owner" or "admin"))
            return StatusCode(403, new { message = "Kun ejere og administratorer kan tilpasse organisationen" });

        var organization = await organizations.UpdateOrganizationAsync(organizationId, role, request);

        return Ok(organization);
    }

    private async Task<IActionResult?> MustManageMembers(Guid organizationId)
    {
        var role = await organizations.GetRoleAsync(organizationId, UserId);
        return role is "owner" or "admin"
            ? null
            : StatusCode(403, new { message = "Kun ejere og administratorer kan invitere" });
    }

    [HttpPost("{organizationId:guid}/invitations")]
    public async Task<IActionResult> Invite(Guid organizationId, InviteMemberRequest request)
    {
        var email = request.Email.Trim();
        if (!System.Text.RegularExpressions.Regex.IsMatch(email, @"^[^\s@]+@[^\s@]+\.[^\s@]+$"))
            return BadRequest(new { message = "Skriv en gyldig e-mail" });

        if (await MustManageMembers(organizationId) is { } denied) return denied;

        return await organizations.InviteAsync(organizationId, UserId, email) switch
        {
            InviteStatus.Invited => NoContent(),
            InviteStatus.AlreadyMember => Conflict(new { message = "Personen er allerede medlem" }),
            _ => Conflict(new { message = "Der er allerede sendt en invitation til den e-mail" }),
        };
    }

    [HttpGet("{organizationId:guid}/invitations")]
    public async Task<IActionResult> GetInvitations(Guid organizationId)
    {
        if (await MustManageMembers(organizationId) is { } denied) return denied;
        return Ok(await organizations.GetPendingInvitationsAsync(organizationId));
    }

    [HttpDelete("{organizationId:guid}/invitations/{invitationId:guid}")]
    public async Task<IActionResult> CancelInvitation(Guid organizationId, Guid invitationId)
    {
        if (await MustManageMembers(organizationId) is { } denied) return denied;

        if (!await organizations.CancelInvitationAsync(organizationId, invitationId))
            return NotFound(new { message = "Invitationen findes ikke" });

        return NoContent();
    }

    private JoinLink ToJoinLink(string code) => new()
    {
        Code = OrganizationService.FormatJoinCode(code),
        Url = $"{config["JoinLinks:BaseUrl"]}{OrganizationService.FormatJoinCode(code)}",
    };

    [HttpGet("{organizationId:guid}/join-link")]
    public async Task<IActionResult> GetJoinLink(Guid organizationId)
    {
        if (await MustManageMembers(organizationId) is { } denied) return denied;

        var code = await organizations.GetJoinCodeAsync(organizationId);
        return code is null ? NoContent() : Ok(ToJoinLink(code));
    }

    [HttpPost("{organizationId:guid}/join-link")]
    public async Task<IActionResult> CreateJoinLink(Guid organizationId)
    {
        if (await MustManageMembers(organizationId) is { } denied) return denied;

        return Ok(ToJoinLink(await organizations.CreateJoinCodeAsync(organizationId, UserId)));
    }

    [HttpDelete("{organizationId:guid}/join-link")]
    public async Task<IActionResult> DeleteJoinLink(Guid organizationId)
    {
        if (await MustManageMembers(organizationId) is { } denied) return denied;

        await organizations.DeleteJoinCodeAsync(organizationId);
        return NoContent();
    }
}
