using System.Net.Http.Headers;

namespace HittegodsApi.Mail;

public record Mail(string Subject, string Text, string Html);

// Sends mail through Resend. All mail goes out from info@; hittegodscentralen.dk must be a verified
// domain in Resend. The logo travels inside each mail (cid:logo), so it shows without the reader
// loading remote images.
public class MailSender(HttpClient http, IConfiguration config, IWebHostEnvironment env, ILogger<MailSender> logger)
{
    public const string From = "Hittegodscentralen <info@hittegodscentralen.dk>";
    // Where the contact form on /kontakt is delivered.
    public const string ContactInbox = "kontakt@hittegodscentralen.dk";
    public const string LogoCid = "logo";

    private static string? logoBase64;

    // Null if the file is missing: the mail then goes out without the logo instead of not at all.
    private string? Logo()
    {
        if (logoBase64 is not null) return logoBase64;
        var path = Path.Combine(AppContext.BaseDirectory, "Assets", "email-logo.png");
        if (!File.Exists(path)) path = Path.Combine(env.ContentRootPath, "Assets", "email-logo.png");
        if (!File.Exists(path))
        {
            logger.LogError("Logoet til mails mangler: {Path}", path);
            return null;
        }
        return logoBase64 = Convert.ToBase64String(File.ReadAllBytes(path));
    }

    // Without replyTo, replies go to info@. Returns false (and logs) when Resend refuses.
    public async Task<bool> SendAsync(string to, Mail mail, string? replyTo = null)
    {
        var apiKey = config["Resend:ApiKey"];
        if (string.IsNullOrEmpty(apiKey))
        {
            logger.LogError("Resend:ApiKey mangler, mail til {To} ikke sendt: {Subject}", to, mail.Subject);
            return false;
        }

        using var request = new HttpRequestMessage(HttpMethod.Post, "https://api.resend.com/emails");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", apiKey);
        var body = new Dictionary<string, object>
        {
            ["from"] = From,
            ["to"] = new[] { to },
            ["subject"] = mail.Subject,
            ["text"] = mail.Text,
            ["html"] = mail.Html,
        };
        if (Logo() is { } logo)
            body["attachments"] = new[] { new { filename = "hittegodscentralen.png", content = logo, content_id = LogoCid } };
        if (replyTo is not null) body["reply_to"] = replyTo;
        request.Content = JsonContent.Create(body);

        try
        {
            using var response = await http.SendAsync(request);
            if (response.IsSuccessStatusCode) return true;
            logger.LogError("Resend afviste mail til {To} ({Status}): {Body}",
                to, (int)response.StatusCode, await response.Content.ReadAsStringAsync());
        }
        catch (Exception e)
        {
            logger.LogError(e, "Mail til {To} kunne ikke sendes", to);
        }
        return false;
    }
}
