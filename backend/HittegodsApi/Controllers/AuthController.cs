using System.Security.Claims;
using HittegodsApi.Models;
using HittegodsApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HittegodsApi.Controllers;

[ApiController]
[Route("auth")]
public class AuthController(AuthService auth) : ControllerBase
{
    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginRequest request)
    {
        var session = await auth.LoginAsync(request.Email, request.Password);
        if (session is null)
            return Unauthorized(new { message = "Forkert e-mail eller adgangskode" });

        return Ok(session);
    }

    [HttpPost("refresh")]
    public async Task<IActionResult> Refresh(RefreshRequest request)
    {
        var session = await auth.RefreshAsync(request.RefreshToken);
        if (session is null)
            return Unauthorized(new { message = "Sessionen er udløbet. Log ind igen." });

        return Ok(session);
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register(RegisterRequest request)
    {
        var fullName = request.FullName.Trim();
        var email = request.Email.Trim();

        if (fullName.Length == 0)
            return BadRequest(new { message = "Skriv dit fulde navn" });
        if (request.Password.Length < 8)
            return BadRequest(new { message = "Adgangskoden skal være mindst 8 tegn" });

        var result = await auth.RegisterAsync(fullName, email, request.Password);

        return result.Status switch
        {
            RegisterStatus.SignedIn => Ok(result.Session),
            RegisterStatus.ConfirmEmail => Accepted(new
            {
                confirmationRequired = true,
                message = "Tjek din e-mail for at bekræfte din konto",
            }),
            RegisterStatus.EmailTaken => Conflict(new { message = "Der findes allerede en konto med den e-mail" }),
            RegisterStatus.WeakPassword => UnprocessableEntity(new { message = "Adgangskoden er for nem at gætte" }),
            _ => BadRequest(new { message = "Kontoen kunne ikke oprettes. Tjek din e-mail." }),
        };
    }
}
