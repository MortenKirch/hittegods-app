using System.Text.RegularExpressions;

namespace HittegodsApi.Mail;

// The account mails. Same look and wording as the website's (Hittegods-combined-backend/Mail/MailTemplates.cs).
public partial class MailTemplates(IConfiguration config)
{
    private string SiteUrl => (config["Site:Url"] ?? "https://hittegodscentralen.dk").TrimEnd('/');

    // Brand colours from the site's globals.css.
    public const string Brown = "#493326";
    public const string Rust = "#ba4e2f";
    public const string Gold = "#f2c269";

    public static string EscapeHtml(string text) =>
        text
            .Replace("&", "&amp;")
            .Replace("<", "&lt;")
            .Replace(">", "&gt;")
            .Replace("\"", "&quot;")
            .Replace("'", "&#39;");

    [GeneratedRegex(@"\s+")]
    private static partial Regex Whitespace();

    private static string Greeting(string fullName)
    {
        var first = Whitespace().Split(fullName.Trim())[0];
        return first.Length > 0 ? $"Hej {first}" : "Hej";
    }

    // Shared frame so all mails look alike. `body` must already be escaped.
    private string MailHtml(string body) => $"""
        <!doctype html>
        <html lang="da"><body style="margin:0;background:#f4f4f5;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#18181b;">
        <div style="max-width:560px;margin:0 auto;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:{Brown};border-radius:12px 12px 0 0;">
        <tr><td style="padding:12px 20px;">
        <a href="{SiteUrl}" style="text-decoration:none;">
        <table role="presentation" cellpadding="0" cellspacing="0"><tr>
        <td style="padding-right:12px;"><img src="cid:{MailSender.LogoCid}" width="76" height="76" alt="Hittegodscentralen" style="display:block;border:0;border-radius:50%;"></td>
        <td>
        <div style="font-family:Georgia,serif;font-size:22px;font-weight:bold;line-height:1.2;color:#fff;">Hittegodscentralen</div>
        <div style="margin-top:3px;font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:{Gold};">Dækker alt - over alt</div>
        </td>
        </tr></table>
        </a>
        </td></tr>
        </table>
        <div style="background:#fff;border-radius:0 0 12px 12px;padding:28px;line-height:1.55;font-size:15px;">
        {body}
        </div>
        <p style="margin:16px 0 0;font-size:12px;color:#71717a;text-align:center;">
        <a href="{SiteUrl}" style="color:#71717a;">Hittegodscentralen</a> · Den hurtigste vej mellem taber og finder
        </p>
        </div></body></html>
        """;

    private static string MailButton(string href, string label) =>
        $"""<p style="margin:24px 0;"><a href="{EscapeHtml(href)}" style="display:inline-block;background:{Rust};color:#fff;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:10px;">{EscapeHtml(label)}</a></p>""";

    public Mail ConfirmEmail(string fullName, string link)
    {
        const string intro = "Tak fordi du har oprettet en konto. Bekræft din e-mail, så er du klar.";
        const string outro =
            "Linket virker kun én gang og udløber efter kort tid. Har du ikke oprettet en konto, kan du se bort fra denne e-mail.";
        return new Mail(
            "Bekræft din e-mail · Hittegodscentralen",
            $"{Greeting(fullName)},\n\n{intro}\n\nBekræft din e-mail: {link}\n\n{outro}",
            MailHtml($"""
                <p style="margin-top:0;">{EscapeHtml(Greeting(fullName))},</p>
                <p>{intro}</p>
                {MailButton(link, "Bekræft e-mail")}
                <p style="font-size:13px;color:#71717a;">{outro}</p>
                """));
    }

    public Mail ResetPassword(string fullName, string link)
    {
        const string intro = "Vi har fået en anmodning om at nulstille adgangskoden til din konto.";
        const string outro =
            "Linket virker kun én gang og udløber efter kort tid. Har du ikke bedt om det, kan du se bort fra denne e-mail. Din adgangskode er uændret.";
        return new Mail(
            "Nulstil din adgangskode · Hittegodscentralen",
            $"{Greeting(fullName)},\n\n{intro}\n\nVælg en ny adgangskode: {link}\n\n{outro}",
            MailHtml($"""
                <p style="margin-top:0;">{EscapeHtml(Greeting(fullName))},</p>
                <p>{intro}</p>
                {MailButton(link, "Vælg ny adgangskode")}
                <p style="font-size:13px;color:#71717a;">{outro}</p>
                """));
    }

    public Mail PasswordChanged(string fullName)
    {
        const string intro = "Adgangskoden til din konto på Hittegodscentralen er netop blevet ændret.";
        const string notYou =
            "Var det ikke dig, så nulstil din adgangskode med det samme via \"Glemt adgangskode\", og skriv til os.";
        return new Mail(
            "Din adgangskode er ændret",
            $"{Greeting(fullName)},\n\n{intro}\n\nVar det dig, behøver du ikke gøre noget.\n\n{notYou} {SiteUrl}/kontakt",
            MailHtml($"""
                <p style="margin-top:0;">{EscapeHtml(Greeting(fullName))},</p>
                <p>{intro} Var det dig, behøver du ikke gøre noget.</p>
                <p style="padding:12px 16px;background:#fdecea;border-radius:10px;font-size:14px;">{EscapeHtml(notYou)} <a href="{SiteUrl}/kontakt" style="color:{Rust};font-weight:bold;">Kontakt os</a></p>
                """));
    }
}
