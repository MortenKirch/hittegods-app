namespace HittegodsApi.Models;

// One saved notification, as GET /me/notifications sends it.
// (Notifications about messages aren't saved; the app works them out from
// unread messages.)
public class Notification
{
    public Guid Id { get; set; }
    public string Type { get; set; } = "";      // "item_resolved" or "item_deleted"
    public string Title { get; set; } = "";
    public string Body { get; set; } = "";
    public Guid? ItemId { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset? ReadAt { get; set; } // null = not seen yet
}
