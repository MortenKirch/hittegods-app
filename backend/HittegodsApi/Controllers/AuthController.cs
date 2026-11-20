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

 
}
