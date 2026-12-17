namespace HittegodsApi.Models;

public class LoginRequest
{
    public string Email { get; set; } = "";
    public string Password { get; set; } = "";
}

public class RegisterRequest
{
    public string FullName { get; set; } = "";
    public string Email { get; set; } = "";
    public string Password { get; set; } = "";
}

public enum RegisterStatus
{
    SignedIn,
    ConfirmEmail,
    EmailTaken,
    WeakPassword,
    Invalid,
}

public class RegisterResult
{
    public RegisterStatus Status { get; set; }
    public SupabaseSession? Session { get; set; }
}

public class RefreshRequest
{
    public string RefreshToken { get; set; } = "";
}

public class SupabaseSession
{
    public string AccessToken { get; set; } = "";
    public string RefreshToken { get; set; } = "";
    public int ExpiresIn { get; set; }
    public SupabaseUser User { get; set; } = new();
}

public class SupabaseUser
{
    public Guid Id { get; set; }
    public string Email { get; set; } = "";
}

public class PasswordResetRequest
{
    public string Email { get; set; } = "";
}

// Form errors: a Danish message per field, and/or one for the whole form.
public class FormProblem
{
    public Dictionary<string, string>? Errors { get; set; }
    public string? Message { get; set; }
}

public static class PasswordRules
{
    public const int MinLength = 8;

    public static string? Problem(string password) =>
        password.Length < MinLength ? $"Adgangskoden skal være mindst {MinLength} tegn."
        : !password.Any(char.IsUpper) ? "Adgangskoden skal have mindst ét stort bogstav."
        : null;
}
