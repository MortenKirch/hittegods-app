using System.Security.Claims;
using HittegodsApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HittegodsApi.Controllers;

[ApiController]
[Route("me/notifications")]  // Every endpoint in this controller starts with /me/notifications
[Authorize]                  // Every endpoint needs a valid access token, otherwise 401
public class NotificationController(NotificationService notifications) : ControllerBase
{
    private Guid UserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    // GET /me/notifications: the user's unread saved notifications, newest first.
    // (Notifications about messages aren't in here; the app works them out itself.)
    [HttpGet]
    public async Task<IActionResult> GetNotifications()
    {
        return Ok(await notifications.GetUnreadAsync(UserId));
    }

    // POST /me/notifications/read: marks them all as seen, e.g. when the user
    // has looked at the list.
    [HttpPost("read")]
    public async Task<IActionResult> MarkAllRead()
    {
        await notifications.MarkAllReadAsync(UserId);

        // NoContent = status 204: done, and there is nothing to send back.
        return NoContent();
    }
}
