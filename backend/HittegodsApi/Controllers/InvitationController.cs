using System.Security.Claims;
using HittegodsApi.Models;
using HittegodsApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HittegodsApi.Controllers;

[ApiController]
[Route("invitations")]  // Every endpoint in this controller starts with /invitations
[Authorize]             // The user must be logged in to accept an invitation
public class InvitationController(OrganizationService organizations) : ControllerBase
{
    // POST /invitations/accept: the logged-in user accepts the invitation in a link.
    [HttpPost("accept")]
    public async Task<IActionResult> Accept(AcceptInvitationRequest request)
    {
        var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var email = User.FindFirstValue(ClaimTypes.Email) ?? "";

        var result = await organizations.AcceptInvitationAsync(userId, email, request.Token);

        // Each outcome gets its own status code, so the app can show the right message:
        //   200 Ok        = accepted (now a member)
        //   404 NotFound  = no invitation with this token
        //   410 Gone      = it existed, but can't be used anymore (expired, revoked or used)
        //   403 Forbidden = a personal invitation for another e-mail address
        return result.Status switch
        {
            AcceptStatus.Accepted => Ok(new
            {
                result.OrganizationId,
                result.OrganizationName,
                result.Role,
            }),
            AcceptStatus.NotFound => NotFound(new { message = "Invitationen findes ikke" }),
            AcceptStatus.Expired => StatusCode(410, new { message = "Invitationen er udløbet" }),
            AcceptStatus.Revoked => StatusCode(410, new { message = "Invitationen er trukket tilbage" }),
            AcceptStatus.AlreadyUsed => StatusCode(410, new { message = "Invitationen er allerede brugt" }),
            AcceptStatus.WrongEmail => StatusCode(403, new { message = "Invitationen er til en anden e-mail" }),
            _ => StatusCode(500),
        };
    }
}
