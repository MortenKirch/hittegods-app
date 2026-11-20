using Supabase.Postgrest.Attributes;
using Supabase.Postgrest.Models;

namespace HittegodsApi.Models;


[Table("items")]
public class Item : BaseModel
{
 
    [PrimaryKey("id")]
    public Guid Id { get; set; }

    [Column("user_id")]
    public Guid? UserId { get; set; }

    [Column("category_id")]
    public short? CategoryId { get; set; }

     [Column("type")]
    public string Type { get; set; } = "";

    [Column("title")]
    public string Title { get; set; } = "";

    [Column("brand")]
    public string? Brand { get; set; }

    [Column("description")]
    public string? Description { get; set; }

     [Column("status")]
    public string Status { get; set; } = "";

    [Column("status_changed_at")]
    public DateTimeOffset StatusChangedAt { get; set; }

    [Column("status_note")]
    public string? StatusNote { get; set; }

    [Column("latitude")]
    public double? Latitude { get; set; }

    [Column("longitude")]
    public double? Longitude { get; set; }

    [Column("address")]
    public string? Address { get; set; }

    [Column("postal_code")]
    public string? PostalCode { get; set; }

    [Column("city")]
    public string? City { get; set; }

    [Column("municipality")]
    public string? Municipality { get; set; }

    [Column("region")]
    public string? Region { get; set; }

    [Column("country_code")]
    public string CountryCode { get; set; } = "DK";

    [Column("occurred_at")]
    public DateTimeOffset OccurredAt { get; set; }

    [Column("created_at")]
    public DateTimeOffset CreatedAt { get; set; }

    [Column("updated_at")]
    public DateTimeOffset UpdatedAt { get; set; }

    [Column("resolution")]
    public string? Resolution { get; set; }

    [Column("resolved_conversation_id")]
    public Guid? ResolvedConversationId { get; set; }

    [Column("location_exact")]
    public bool LocationExact { get; set; }

    [Column("expires_at")]
    public DateTimeOffset ExpiresAt { get; set; }

    [Column("is_public")]
    public bool IsPublic { get; set; } = true;

    [Column("created_in_organization_id")]
    public Guid? CreatedInOrganizationId { get; set; }

     [Column("expiry_warned_at")]
    public DateTimeOffset? ExpiryWarnedAt { get; set; }
}
