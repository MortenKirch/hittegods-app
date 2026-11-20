namespace HittegodsApi.Models;

// The columns sent to Supabase when a new row is created in the items table.
// C# names become the table's column names automatically: CategoryId ↔ category_id.
//
// Properties that are null are left out of the request completely, so the
// database fills in its own default value for that column (for example
// expires_at, status and created_at). That's also why there is no Id: the
// database creates it.
public class NewItem
{
    public Guid UserId { get; set; }
    public short CategoryId { get; set; }
    public string Type { get; set; } = "";
    public string Title { get; set; } = "";
    public string? Description { get; set; }
    public string? Region { get; set; }
    public string? City { get; set; }
    public string? PostalCode { get; set; }
    public string? Address { get; set; }
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }
    public bool LocationExact { get; set; }
    public DateTimeOffset OccurredAt { get; set; }
    public DateTimeOffset? ExpiresAt { get; set; }
    public bool IsPublic { get; set; } = true;
    public Guid? CreatedInOrganizationId { get; set; }  // null = not in an organization
}
