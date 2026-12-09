using System.Security.Claims;
using HittegodsApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HittegodsApi.Controllers;

[ApiController]
[Route("me/notifications")]
[Authorize]
public class NotificationController(NotificationService notifications) : ControllerBase
{
    private Guid UserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet]
    public async Task<IActionResult> GetNotifications()
    {
        return Ok(await notifications.GetUnreadAsync(UserId));
    }

    [HttpPost("read")]
    public async Task<IActionResult> MarkAllRead()
    {
        await notifications.MarkAllReadAsync(UserId);

        return NoContent();
    }
}
