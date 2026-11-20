namespace HittegodsApi.Models;

// A row from the users table: the user's profile.
// C# names become the table's column names automatically: FullName ↔ full_name.
// Id is the same id as the user's login in Supabase Auth.
public class UserProfile
{
    public Guid Id { get; set; }
    public string? FullName { get; set; }
    public string? Phone { get; set; }
    public string? AvatarUrl { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
}
