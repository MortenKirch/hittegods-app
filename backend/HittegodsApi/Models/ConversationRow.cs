namespace HittegodsApi.Models;

// A row from the conversations table: a chat about one item between the
// item's owner and the user who started the conversation.
// C# names become the table's column names automatically: ItemId ↔ item_id.
public class ConversationRow
{
    public Guid Id { get; set; }
    public Guid ItemId { get; set; }
    public Guid OwnerId { get; set; }
    public Guid StarterId { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset LastMessageAt { get; set; }
}
