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
