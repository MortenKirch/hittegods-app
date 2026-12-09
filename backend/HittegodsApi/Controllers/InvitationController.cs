using System.Security.Claims;
using HittegodsApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HittegodsApi.Controllers;

[ApiController]
[Route("me/invitations")]
[Authorize]
public class InvitationController(OrganizationService organizations) : ControllerBase
{
    private Guid UserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    private string UserEmail => User.FindFirstValue(ClaimTypes.Email) ?? "";

    [HttpGet]
    public async Task<IActionResult> GetMine()
    {
        return Ok(await organizations.GetMyInvitationsAsync(UserEmail));
    }

    [HttpPost("{invitationId:guid}/accept")]
    public Task<IActionResult> Accept(Guid invitationId) => Answer(invitationId, accept: true);

    [HttpPost("{invitationId:guid}/decline")]
    public Task<IActionResult> Decline(Guid invitationId) => Answer(invitationId, accept: false);

    private async Task<IActionResult> Answer(Guid invitationId, bool accept)
    {
        if (!await organizations.AnswerInvitationAsync(invitationId, UserId, UserEmail, accept))
            return NotFound(new { message = "Invitationen findes ikke længere" });

        return NoContent();
    }
}
