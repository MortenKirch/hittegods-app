namespace HittegodsApi.Models;


public class ConversationRow
{
    public Guid Id { get; set; }
    public Guid ItemId { get; set; }
    public Guid OwnerId { get; set; }
    public Guid StarterId { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset? LastMessageAt { get; set; }  // null until the first message
}
