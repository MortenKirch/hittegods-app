namespace HittegodsApi.Models;

// A row from the messages table: one message in a conversation.
// C# names become the table's column names automatically: SenderId ↔ sender_id.
public class Message
{
    public Guid Id { get; set; }
    public Guid ConversationId { get; set; }
    public Guid SenderId { get; set; }
    public string Body { get; set; } = "";
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset? ReadAt { get; set; }
    public DateTimeOffset? RemindedAt { get; set; }
}
