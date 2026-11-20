using Supabase.Postgrest.Attributes;
using Supabase.Postgrest.Models;

namespace HittegodsApi.Models;

[Table("messages")]
public class Message : BaseModel
{
    [PrimaryKey("id")]
    public Guid Id { get; set; }

    [Column("conversation_id")]
    public Guid ConversationId { get; set; }

    [Column("sender_id")]
    public Guid SenderId { get; set; }

    [Column("body")]
    public string Body { get; set; } = "";

    [Column("created_at")]
    public DateTimeOffset CreatedAt { get; set; }

    [Column("read_at")]
    public DateTimeOffset? ReadAt { get; set; }

    [Column("reminded_at")]
    public DateTimeOffset? RemindedAt { get; set; }
}
