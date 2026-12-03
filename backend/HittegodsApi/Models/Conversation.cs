namespace HittegodsApi.Models;

// One conversation in the inbox (GET /conversations).
public class ConversationSummary
{
    public Guid Id { get; set; }
    public Guid ItemId { get; set; }
    public string ItemTitle { get; set; } = "";
    public string ItemType { get; set; } = "";     // "lost" or "found"
    public string ItemStatus { get; set; } = "";   // "active", or "resolved"/"archived" = the conversation has ended
    public bool IOwnItem { get; set; }             // true = the item is mine, the other person wrote to me
    public string OtherName { get; set; } = "";    // the person I'm talking to
    public string? LastBody { get; set; }          // the newest message, or null if none yet
    public bool LastFromMe { get; set; }           // to show "Dig: …"
    public DateTimeOffset? LastMessageAt { get; set; }
    public int Unread { get; set; }                // messages to me that I haven't read
}

// One conversation with all its messages (GET /conversations/{id}).
public class ConversationDetail
{
    public Guid Id { get; set; }
    public Guid ItemId { get; set; }
    public string ItemTitle { get; set; } = "";
    public string ItemType { get; set; } = "";
    public string ItemStatus { get; set; } = "";   // "active", or "resolved"/"archived" = ended
    public string OtherName { get; set; } = "";
    public List<ChatMessage> Messages { get; set; } = [];
}

// One message, as the app shows it.
public class ChatMessage
{
    public Guid Id { get; set; }
    public string Body { get; set; } = "";
    public bool FromMe { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset? ReadAt { get; set; }    // when the other person read it, or null
}

// What the app sends to POST /conversations: the item to write about.
public class StartConversationRequest
{
    public Guid ItemId { get; set; }
}

// What the app sends to POST /conversations/{id}/messages.
public class SendMessageRequest
{
    public string Body { get; set; } = "";
}
