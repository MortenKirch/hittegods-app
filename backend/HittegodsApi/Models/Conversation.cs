namespace HittegodsApi.Models;

public class ConversationSummary
{
    public Guid Id { get; set; }
    public Guid ItemId { get; set; }
    public string ItemTitle { get; set; } = "";
    public string ItemType { get; set; } = "";
    public string ItemStatus { get; set; } = "";
    public bool IOwnItem { get; set; }
    public string OtherName { get; set; } = "";
    public string? LastBody { get; set; }
    public bool LastFromMe { get; set; }
    public DateTimeOffset? LastMessageAt { get; set; }
    public int Unread { get; set; }
}

public class ConversationDetail
{
    public Guid Id { get; set; }
    public Guid ItemId { get; set; }
    public string ItemTitle { get; set; } = "";
    public string ItemType { get; set; } = "";
    public string ItemStatus { get; set; } = "";
    public string OtherName { get; set; } = "";
    public List<ChatMessage> Messages { get; set; } = [];
}

public class ChatMessage
{
    public Guid Id { get; set; }
    public string Body { get; set; } = "";
    public bool FromMe { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset? ReadAt { get; set; }
}

public class StartConversationRequest
{
    public Guid ItemId { get; set; }
}

public class SendMessageRequest
{
    public string Body { get; set; } = "";
}
