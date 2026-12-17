using System.Text.RegularExpressions;
using HittegodsApi.Models;
using HittegodsApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HittegodsApi.Controllers;

[ApiController]
[Route("auth")]
public partial class AuthController(AuthService auth, AuthMailService authMail, RateLimiter rateLimiter, IConfiguration config)
    : ControllerBase
{
    [GeneratedRegex(@"^[^\s@]+@[^\s@]+\.[^\s@]+$")]
    private static partial Regex EmailRegex();

    // Where the links in our mails point: this server, as the app reached it, unless Api:PublicUrl says otherwise.
    private string PublicUrl =>
        (config["Api:PublicUrl"] is { Length: > 0 } url ? url : $"{Request.Scheme}://{Request.Host}").TrimEnd('/');

    private string ClientIp => HttpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown";

    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginRequest request)
    {
        var (session, errorCode) = await auth.LoginAsync(request.Email.Trim().ToLowerInvariant(), request.Password);
        if (session is not null) return Ok(session);

        return errorCode == "email_not_confirmed"
            ? Unauthorized(new { code = errorCode, message = "Du skal bekræfte din e-mail først. Tjek din indbakke." })
            : Unauthorized(new { code = errorCode, message = "Forkert e-mail eller adgangskode." });
    }

    [HttpPost("refresh")]
    public async Task<IActionResult> Refresh(RefreshRequest request)
    {
        var session = await auth.RefreshAsync(request.RefreshToken);
        if (session is null)
            return Unauthorized(new { message = "Sessionen er udløbet. Log ind igen." });

        return Ok(session);
    }

    // Sign-up from the app. Answers 202 when the confirmation mail is sent; log in after confirming.
    [HttpPost("signup")]
    public async Task<IActionResult> SignUp(RegisterRequest request)
    {
        var fullName = request.FullName.Trim();
        var email = request.Email.Trim().ToLowerInvariant();
        var errors = new Dictionary<string, string>();
        if (fullName.Length < 2) errors["fullName"] = "Skriv dit fulde navn.";
        else if (fullName.Length > 100) errors["fullName"] = "Navnet er for langt.";
        if (!EmailRegex().IsMatch(email)) errors["email"] = "Skriv en gyldig e-mailadresse.";
        if (PasswordRules.Problem(request.Password) is { } passwordError) errors["password"] = passwordError;
        if (errors.Count > 0) return BadRequest(new FormProblem { Errors = errors });

        if (!rateLimiter.WithinLimit("signup", ClientIp))
            return StatusCode(429, new FormProblem { Message = "Du har prøvet mange gange på kort tid. Vent lidt, og prøv igen." });

        var error = await authMail.SignUpAsync(fullName, email, request.Password, PublicUrl);
        return error?.Code switch
        {
            null => Accepted(new { checkEmail = true }),
            "user_already_exists" or "email_exists" => Conflict(new FormProblem
            {
                Errors = new() { ["email"] = "Der findes allerede en konto med denne e-mail. Log ind i stedet." },
            }),
            "weak_password" => UnprocessableEntity(new FormProblem
            {
                Errors = new() { ["password"] = "Adgangskoden er for svag. Vælg en længere eller mindre almindelig." },
            }),
            "mail_failed" => StatusCode(502, new FormProblem { Message = "Vi kunne ikke sende bekræftelsesmailen. Prøv igen om lidt." }),
            _ => StatusCode(502, new FormProblem { Message = "Kontoen kunne ikke oprettes lige nu. Prøv igen om lidt." }),
        };
    }

    // Always the same answer, so it doesn't reveal whether the e-mail has an account.
    [HttpPost("password-reset")]
    public async Task<IActionResult> RequestPasswordReset(PasswordResetRequest request)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        if (!EmailRegex().IsMatch(email))
            return BadRequest(new FormProblem { Errors = new() { ["email"] = "Skriv en gyldig e-mailadresse." } });

        if (!rateLimiter.WithinLimit("reset", ClientIp) || !rateLimiter.WithinLimit("reset-email", email))
            return StatusCode(429, new FormProblem { Message = "Du har bedt om for mange links. Vent lidt, og prøv igen." });

        await authMail.RequestPasswordResetAsync(email, PublicUrl);
        return Accepted(new { checkEmail = true });
    }

    // Old sign-up: Supabase sends its own mail. Kept for app builds that still call it.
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
