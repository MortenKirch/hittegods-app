namespace HittegodsApi.Models;

// What the app sends to PATCH /me/profile.
public class UpdateProfileRequest
{
    public string FullName { get; set; } = "";
    public string? Phone { get; set; }
    public string Email { get; set; } = "";
}
