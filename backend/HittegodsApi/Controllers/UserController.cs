using System.Net.Http.Headers;
using System.Security.Claims;
using HittegodsApi.Models;
using HittegodsApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HittegodsApi.Controllers;

[ApiController]
[Route("me")]
[Authorize]
public class UserController(UserService users, AuthService auth, AccountService account) : ControllerBase
{
    private Guid UserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    private string CurrentEmail => User.FindFirstValue(ClaimTypes.Email)!;

    private string AccessToken =>
        AuthenticationHeaderValue.Parse(Request.Headers.Authorization!).Parameter!;

    [HttpGet("profile")]
    public async Task<IActionResult> GetProfile()
    {
        var profile = await users.GetProfileAsync(UserId, AccessToken);

        if (profile is null)
            return NotFound(new { message = "Profilen findes ikke" });

        return Ok(profile);
    }

    [HttpPatch("profile")]
    public async Task<IActionResult> UpdateProfile(UpdateProfileRequest request)
    {
        if (request.Email != CurrentEmail)
        {
            var emailAccepted = await auth.RequestEmailChangeAsync(AccessToken, request.Email);

            if (!emailAccepted)
                return UnprocessableEntity(new { message = "E-mailen er ugyldig eller allerede i brug" });
        }

        var profile = await users.UpdateProfileAsync(UserId, AccessToken, request.FullName, request.Phone);

        if (profile is null)
            return NotFound(new { message = "Profilen findes ikke" });

        return Ok(profile);
    }

    [HttpDelete]
    public async Task<IActionResult> DeleteAccount()
    {
        var organization = await account.OnlyOwnerOfAsync(UserId);
        if (organization is not null)
            return Conflict(new { message = $"Du er eneste ejer af {organization}. Gør en anden til ejer, før du sletter din konto." });

        await account.DeleteAccountAsync(UserId);

        return NoContent();
    }
}
