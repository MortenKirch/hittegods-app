namespace HittegodsApi.Models;

// What the app sends to POST /auth/login.
public class LoginRequest
{
    public string Email { get; set; } = "";
    public string Password { get; set; } = "";
}

// What the app sends to POST /auth/register.
public class RegisterRequest
{
    public string FullName { get; set; } = "";
    public string Email { get; set; } = "";
    public string Password { get; set; } = "";
}

// How creating an account went. The controller turns it into a status code.
public enum RegisterStatus
{
    SignedIn,      // created and logged in right away
    ConfirmEmail,  // created, but the user must click the link in the mail first
    EmailTaken,    // another account already uses the e-mail
    WeakPassword,  // Supabase thinks the password is too easy to guess
    Invalid,       // something else is wrong, e.g. an invalid e-mail
}

public class RegisterResult
{
    public RegisterStatus Status { get; set; }
    public SupabaseSession? Session { get; set; }   // only when SignedIn
}

// What the app sends to POST /auth/refresh.
public class RefreshRequest
{
    public string RefreshToken { get; set; } = "";
}

// What Supabase answers when logging in or refreshing, and what is sent on to the app.
// Supabase's names become C# names automatically: access_token ↔ AccessToken.
public class SupabaseSession
{
    public string AccessToken { get; set; } = "";
    public string RefreshToken { get; set; } = "";
    public int ExpiresIn { get; set; }
    public SupabaseUser User { get; set; } = new();
}

// The logged-in user, as part of SupabaseSession.
public class SupabaseUser
{
    public Guid Id { get; set; }
    public string Email { get; set; } = "";
}
