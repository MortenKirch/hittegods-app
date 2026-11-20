using Supabase.Postgrest.Attributes;
using Supabase.Postgrest.Models;

namespace HittegodsApi.Models;


[Table("conversations")]
public class ConversationRow : BaseModel
{
    [PrimaryKey("id")]
    public Guid Id { get; set; }

    [Column("item_id")]
    public Guid ItemId { get; set; }

    [Column("owner_id")]
    public Guid OwnerId { get; set; }

    [Column("starter_id")]
    public Guid StarterId { get; set; }

    [Column("created_at")]
    public DateTimeOffset CreatedAt { get; set; }

    [Column("last_message_at")]
    public DateTimeOffset LastMessageAt { get; set; }
}
