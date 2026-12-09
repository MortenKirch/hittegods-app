using System.Security.Claims;
using HittegodsApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HittegodsApi.Controllers;

[ApiController]
[Route("join")]
public class JoinController(OrganizationService organizations) : ControllerBase
{
    [HttpGet("{code}")]
    [AllowAnonymous]
    public async Task<IActionResult> Preview(string code)
    {
        var preview = await organizations.GetJoinPreviewAsync(code);
        return preview is null
            ? NotFound(new { message = "Linket virker ikke længere" })
            : Ok(preview);
    }

    [HttpPost("{code}")]
    [Authorize]
    public async Task<IActionResult> Join(string code)
    {
        var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var joined = await organizations.JoinWithCodeAsync(code, userId);
        return joined is null
            ? NotFound(new { message = "Linket virker ikke længere" })
            : Ok(joined);
    }
}
