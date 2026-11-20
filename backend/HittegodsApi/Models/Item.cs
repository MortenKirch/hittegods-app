namespace HittegodsApi.Models;

// A row from the items table: a lost or found item.
// C# names become the table's column names automatically: CategoryId ↔ category_id.
// "?" means the column may be empty (null) in the database.
public class Item
{
    public Guid Id { get; set; }
    public Guid? UserId { get; set; }
    public short? CategoryId { get; set; }
    public string Type { get; set; } = "";
    public string Title { get; set; } = "";
    public string? Brand { get; set; }
    public string? Description { get; set; }
    public string Status { get; set; } = "";
    public DateTimeOffset StatusChangedAt { get; set; }
    public string? StatusNote { get; set; }
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }
    public string? Address { get; set; }
    public string? PostalCode { get; set; }
    public string? City { get; set; }
    public string? Municipality { get; set; }
    public string? Region { get; set; }
    public string CountryCode { get; set; } = "DK";
    public DateTimeOffset OccurredAt { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
    public string? Resolution { get; set; }
    public Guid? ResolvedConversationId { get; set; }
    public bool LocationExact { get; set; }
    public DateTimeOffset ExpiresAt { get; set; }
    public bool IsPublic { get; set; } = true;
    public Guid? CreatedInOrganizationId { get; set; }
    public DateTimeOffset? ExpiryWarnedAt { get; set; }
}
