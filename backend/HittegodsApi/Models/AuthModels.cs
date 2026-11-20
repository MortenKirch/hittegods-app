namespace HittegodsApi.Models;

public record LoginRequest(string Email, string Password);

public record RefreshRequest(string RefreshToken);

public record SupabaseSession(
    string AccessToken,
    string RefreshToken,
    int ExpiresIn,
    SupabaseUser User);

public record SupabaseUser(Guid Id, string Email);
