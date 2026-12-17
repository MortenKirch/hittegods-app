using HittegodsApi.Mail;
using HittegodsApi.Models;
using HittegodsApi.Services;
using Microsoft.AspNetCore.Mvc;

namespace HittegodsApi.Controllers;

// The pages the links in our account mails open. Opening a link only shows a button: the one-time
// token is used when the button is pressed, so mail scanners that open links don't use it up.
[Route("konto")]
public class AuthPagesController(AuthMailService authMail) : ControllerBase
{
    private static readonly string[] ConfirmTypes = ["signup", "email"];

    private const string LinkExpired =
        "Linket er udløbet eller allerede brugt. Bed om et nyt i appen.";

    [HttpGet("bekraeft")]
    public IActionResult Confirm([FromQuery(Name = "token_hash")] string? tokenHash, string? type)
    {
        if (string.IsNullOrEmpty(tokenHash) || !ConfirmTypes.Contains(type))
            return Page("Linket virker ikke", Paragraph(LinkExpired));

        return Page("Bekræft din e-mail", $"""
            {Paragraph("Tryk på knappen for at bekræfte din e-mail og gøre din konto klar.")}
            <form method="post">
              {Hidden("token_hash", tokenHash)}{Hidden("type", type!)}
              <button type="submit">Bekræft e-mail</button>
            </form>
            """);
    }

    [HttpPost("bekraeft")]
    public async Task<IActionResult> ConfirmPost([FromForm(Name = "token_hash")] string? tokenHash, [FromForm] string? type)
    {
        if (string.IsNullOrEmpty(tokenHash) || !ConfirmTypes.Contains(type))
            return Page("Linket virker ikke", Paragraph(LinkExpired));

        var verified = await authMail.VerifyAsync(tokenHash, type!);
        return verified is null
            ? Page("Linket virker ikke", Paragraph(LinkExpired))
            : Page("Din e-mail er bekræftet", Paragraph("Din konto er klar. Gå tilbage til appen, og log ind."));
    }

    [HttpGet("ny-adgangskode")]
    public IActionResult NewPassword([FromQuery(Name = "token_hash")] string? tokenHash) =>
        string.IsNullOrEmpty(tokenHash)
            ? Page("Linket virker ikke", Paragraph(LinkExpired))
            : PasswordForm(tokenHash, null);

    [HttpPost("ny-adgangskode")]
    public async Task<IActionResult> NewPasswordPost(
        [FromForm(Name = "token_hash")] string? tokenHash,
        [FromForm] string? password,
        [FromForm] string? repeat)
    {
        if (string.IsNullOrEmpty(tokenHash)) return Page("Linket virker ikke", Paragraph(LinkExpired));
        password ??= "";

        // Checked before the token is used, since it only works once.
        var problem = PasswordRules.Problem(password)
            ?? (password != repeat ? "Adgangskoderne er ikke ens." : null);
        if (problem is not null) return PasswordForm(tokenHash, problem);

        var verified = await authMail.VerifyAsync(tokenHash, "recovery");
        if (verified is not { } v) return Page("Linket virker ikke", Paragraph(LinkExpired));

        var error = await authMail.SetPasswordAsync(v.Session, password, v.FullName);
        return error?.Code switch
        {
            null => Page("Din adgangskode er ændret", Paragraph("Gå tilbage til appen, og log ind med din nye adgangskode.")),
            "same_password" => Page("Adgangskoden er ikke ændret",
                Paragraph("Du valgte den samme adgangskode som før. Bed om et nyt link i appen, og vælg en anden.")),
            "weak_password" => Page("Adgangskoden er ikke ændret",
                Paragraph("Adgangskoden er for svag. Bed om et nyt link i appen, og vælg en længere eller mindre almindelig.")),
            _ => Page("Adgangskoden er ikke ændret", Paragraph("Noget gik galt. Bed om et nyt link i appen, og prøv igen.")),
        };
    }

    private ContentResult PasswordForm(string tokenHash, string? error) =>
        Page("Vælg en ny adgangskode", $"""
            {Paragraph($"Mindst {PasswordRules.MinLength} tegn og ét stort bogstav.")}
            {(error is null ? "" : $"""<p class="error" role="alert">{MailTemplates.EscapeHtml(error)}</p>""")}
            <form method="post">
              {Hidden("token_hash", tokenHash)}
              <label for="password">Ny adgangskode</label>
              <input id="password" name="password" type="password" autocomplete="new-password" required minlength="{PasswordRules.MinLength}">
              <label for="repeat">Gentag adgangskode</label>
              <input id="repeat" name="repeat" type="password" autocomplete="new-password" required>
              <button type="submit">Gem adgangskode</button>
            </form>
            """);

    private static string Paragraph(string text) => $"<p>{MailTemplates.EscapeHtml(text)}</p>";

    private static string Hidden(string name, string value) =>
        $"""<input type="hidden" name="{name}" value="{MailTemplates.EscapeHtml(value)}">""";

    private ContentResult Page(string title, string body)
    {
        Response.Headers["Cache-Control"] = "no-store";
        Response.Headers["Referrer-Policy"] = "no-referrer";
        Response.Headers["Content-Security-Policy"] = "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'";
        return new ContentResult
        {
            ContentType = "text/html; charset=utf-8",
            Content = $$"""
                <!doctype html>
                <html lang="da"><head>
                <meta charset="utf-8">
                <meta name="viewport" content="width=device-width, initial-scale=1">
                <title>{{MailTemplates.EscapeHtml(title)}} · Hittegodscentralen</title>
                <style>
                  body { margin:0; background:#f4f4f5; font-family:Arial,Helvetica,sans-serif; color:#18181b; padding:24px 12px; }
                  main { max-width:440px; margin:0 auto; }
                  header { background:{{MailTemplates.Brown}}; border-radius:12px 12px 0 0; padding:16px 20px;
                           font-family:Georgia,serif; font-size:20px; font-weight:bold; color:#fff; }
                  section { background:#fff; border-radius:0 0 12px 12px; padding:24px; line-height:1.55; font-size:15px; }
                  h1 { margin:0 0 8px; font-family:Georgia,serif; font-size:24px; color:{{MailTemplates.Brown}}; }
                  label { display:block; margin:16px 0 6px; font-weight:bold; font-size:13px; }
                  input[type=password] { box-sizing:border-box; width:100%; height:48px; padding:0 14px; font-size:16px;
                                         border:1px solid #d4d4d8; border-radius:10px; }
                  button { margin-top:20px; width:100%; height:50px; border:0; border-radius:10px; font-size:15px;
                           font-weight:bold; color:#fff; background:{{MailTemplates.Rust}}; cursor:pointer; }
                  .error { color:#b42318; font-weight:bold; }
                </style>
                </head><body><main>
                <header>Hittegodscentralen</header>
                <section>
                <h1>{{MailTemplates.EscapeHtml(title)}}</h1>
                {{body}}
                </section>
                </main></body></html>
                """,
        };
    }
}
