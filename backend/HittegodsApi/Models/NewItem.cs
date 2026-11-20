namespace HittegodsApi.Models;

// The columns sent to Supabase when a new row is created in the items table.
// There is no Id: the database creates it. (A C# Guid can't be "missing", so
// an Id here would be sent as 00000000-0000-... and the insert would fail.)
// C# names become the table's column names automatically: CategoryId ↔ category_id.
public class NewItem
{
    public Guid? UserId { get; set; }
    public short? CategoryId { get; set; }
    public string Type { get; set; } = "";
    public string Title { get; set; } = "";
    public string? Description { get; set; }
    public string? Region { get; set; }
    public string? City { get; set; }
    public string? PostalCode { get; set; }
    public string? Address { get; set; }
    public string? Municipality { get; set; }
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }
    public bool LocationExact { get; set; }
    public DateTimeOffset OccurredAt { get; set; }
    public string? ContactEmail { get; set; }
    public DateTimeOffset ExpiresAt { get; set; }
    public bool IsPublic { get; set; } = true;
    public Guid? CreatedInOrganizationId { get; set; }
}
