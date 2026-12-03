using System.Net.Http.Headers;
using System.Security.Claims;
using HittegodsApi.Models;
using HittegodsApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HittegodsApi.Controllers;

[ApiController]
[Route("me")]  // Every endpoint in this controller starts with /me
[Authorize]    // Every endpoint needs a valid access token, otherwise 401
public class UserController(UserService users, AuthService auth, AccountService account) : ControllerBase
{
    // The logged-in user's id. Read from the verified token (the "sub" claim),
    // so a user can never ask for someone else's data.
    private Guid UserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    // The logged-in user's e-mail, also read from the token.
    private string CurrentEmail => User.FindFirstValue(ClaimTypes.Email)!;

    // The raw token from the "Authorization: Bearer <token>" header. It is sent
    // on to Supabase, so Supabase knows which user is asking (needed for RLS).
    private string AccessToken =>
        AuthenticationHeaderValue.Parse(Request.Headers.Authorization!).Parameter!;

    // GET /me/profile: the logged-in user's own profile.
    [HttpGet("profile")]
    public async Task<IActionResult> GetProfile()
    {
        var profile = await users.GetProfileAsync(UserId, AccessToken);

        // NotFound = status 404: no row in the users table for this user.
        if (profile is null)
            return NotFound(new { message = "Profilen findes ikke" });

        // Ok = status 200: everything went well, the profile is sent as JSON.
        return Ok(profile);
    }

    // PATCH /me/profile: saves name, phone and e-mail.
    // (PATCH means "change some fields on something that already exists".)
    [HttpPatch("profile")]
    public async Task<IActionResult> UpdateProfile(UpdateProfileRequest request)
    {
        // The e-mail lives in Supabase Auth, not in the users table, so it is
        // changed separately, and only if the user typed a new one. Supabase
        // then mails a confirmation link; the e-mail changes once it is clicked.
        if (request.Email != CurrentEmail)
        {
            var emailAccepted = await auth.RequestEmailChangeAsync(AccessToken, request.Email);

            // UnprocessableEntity = status 422: the request was understood, but
            // the value can't be used (here: Supabase rejected the e-mail because
            // it is invalid or another account already uses it).
            if (!emailAccepted)
                return UnprocessableEntity(new { message = "E-mailen er ugyldig eller allerede i brug" });
        }

        // Name and phone live in the users table.
        var profile = await users.UpdateProfileAsync(UserId, AccessToken, request.FullName, request.Phone);

        // NotFound = status 404: no row was changed (it doesn't exist, or RLS
        // doesn't allow this user to update it).
        if (profile is null)
            return NotFound(new { message = "Profilen findes ikke" });

        // Ok = status 200: saved. The updated profile is sent back as JSON.
        return Ok(profile);
    }

    // DELETE /me: deletes the account and everything that is the user's:
    // their own items, conversations, memberships, profile and login.
    [HttpDelete]
    public async Task<IActionResult> DeleteAccount()
    {
        // Conflict = status 409: not possible right now, because the user is
        // the only owner of an organization, which would then have no owner.
        var organization = await account.OnlyOwnerOfAsync(UserId);
        if (organization is not null)
            return Conflict(new { message = $"Du er eneste ejer af {organization}. Gør en anden til ejer, før du sletter din konto." });

        await account.DeleteAccountAsync(UserId);

        // NoContent = status 204: deleted, and there is nothing to send back.
        return NoContent();
    }
}
