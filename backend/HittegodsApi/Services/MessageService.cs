using System.Text.Json;
using HittegodsApi.Models;

namespace HittegodsApi.Services;

// Samtaler og beskeder mellem en genstands ejer og den, der skriver om den.
//
// VIGTIGT: Bruger Supabases secret key (se Program.cs), som springer RLS over.
// Derfor tjekker hver metode selv, at brugeren er en af de to i samtalen, og
// bruger-id'et kommer altid fra det verificerede token i controlleren.
public class MessageService(HttpClient http)
{
    private static readonly JsonSerializerOptions SnakeCase =
        new(JsonSerializerDefaults.Web) { PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower };

    // --- Indbakken ---------------------------------------------------------------

    // The user's conversations, newest message first.
    // For simplicity every message in the user's conversations is fetched to find
    // the newest one and count the unread ones. Fine for a few hundred messages;
    // with many more, that should be done in a database function instead.
    public async Task<List<ConversationSummary>> GetConversationsAsync(Guid userId)
    {
        // "or=(...)": conversations where I own the item OR I started the chat.
        var conversations = await GetAsync<List<ConversationRow>>(
            $"rest/v1/conversations?or=(owner_id.eq.{userId},starter_id.eq.{userId})"
            + "&select=id,item_id,owner_id,starter_id,created_at,last_message_at");
        if (conversations.Count == 0) return [];

        var ids = string.Join(",", conversations.Select(c => c.Id));
        var messages = await GetAsync<List<Message>>(
            $"rest/v1/messages?conversation_id=in.({ids})&select=id,conversation_id,sender_id,body,created_at,read_at"
            + "&order=created_at.desc");
        var items = await GetItemsAsync(conversations.Select(c => c.ItemId));
        var names = await GetNamesAsync(conversations.Select(c => OtherPerson(c, userId)));

        return conversations
            .Select(c =>
            {
                var mine = messages.Where(m => m.ConversationId == c.Id).ToList();
                var last = mine.FirstOrDefault();   // newest, because of order=created_at.desc
                items.TryGetValue(c.ItemId, out var item);
                return new ConversationSummary
                {
                    Id = c.Id,
                    ItemId = c.ItemId,
                    ItemTitle = item?.Title ?? "Slettet opslag",
                    ItemType = item?.Type ?? "",
                    ItemStatus = item?.Status ?? "archived",
                    IOwnItem = c.OwnerId == userId,
                    OtherName = names.GetValueOrDefault(OtherPerson(c, userId)) ?? "Ukendt bruger",
                    LastBody = last?.Body,
                    LastFromMe = last?.SenderId == userId,
                    LastMessageAt = last?.CreatedAt ?? c.CreatedAt,
                    Unread = mine.Count(m => m.SenderId != userId && m.ReadAt is null),
                };
            })
            .OrderByDescending(c => c.LastMessageAt)
            .ToList();
    }

    // --- Starte en samtale -------------------------------------------------------

    public enum StartResult { Started, NotFound, OwnItem, NoOwner, Ended }

    // Starts a conversation about an item with its owner, or returns the one the
    // user already has about it (so writing twice doesn't make two chats).
    public async Task<(StartResult Result, Guid ConversationId)> StartConversationAsync(Guid itemId, Guid userId)
    {
        // Only items the user is allowed to see: public ones, or ones created in
        // an organization the user is a member of.
        var items = await GetAsync<List<JsonElement>>(
            $"rest/v1/items?id=eq.{itemId}&select=user_id,is_public,created_in_organization_id,status");
        if (items.Count == 0) return (StartResult.NotFound, Guid.Empty);
        var row = items[0];
        if (row.GetProperty("status").GetString() != "active") return (StartResult.Ended, Guid.Empty);

        if (!row.GetProperty("is_public").GetBoolean())
        {
            var orgId = row.GetProperty("created_in_organization_id").GetString();
            var member = orgId is not null && (await GetAsync<List<JsonElement>>(
                $"rest/v1/organization_members?organization_id=eq.{orgId}&user_id=eq.{userId}&select=role")).Count > 0;
            if (!member) return (StartResult.NotFound, Guid.Empty);
        }

        var ownerText = row.GetProperty("user_id").GetString();
        if (ownerText is null) return (StartResult.NoOwner, Guid.Empty);
        var ownerId = Guid.Parse(ownerText);
        if (ownerId == userId) return (StartResult.OwnItem, Guid.Empty);

        var existing = await GetAsync<List<ConversationRow>>(
            $"rest/v1/conversations?item_id=eq.{itemId}&starter_id=eq.{userId}&select=id");
        if (existing.Count > 0) return (StartResult.Started, existing[0].Id);

        var created = await SendAsync<List<ConversationRow>>(
            HttpMethod.Post, "rest/v1/conversations?select=id",
            new { item_id = itemId, owner_id = ownerId, starter_id = userId });
        return (StartResult.Started, created[0].Id);
    }

    // --- Én samtale --------------------------------------------------------------

    // The conversation, if the user is one of its two people; otherwise null.
    public async Task<ConversationRow?> GetIfParticipantAsync(Guid conversationId, Guid userId)
    {
        var rows = await GetAsync<List<ConversationRow>>(
            $"rest/v1/conversations?id=eq.{conversationId}"
            + $"&or=(owner_id.eq.{userId},starter_id.eq.{userId})"
            + "&select=id,item_id,owner_id,starter_id,created_at,last_message_at");
        return rows.FirstOrDefault();
    }

    // The conversation with all its messages, oldest first (as a chat reads).
    public async Task<ConversationDetail> GetDetailAsync(ConversationRow conversation, Guid userId)
    {
        var messages = await GetAsync<List<Message>>(
            $"rest/v1/messages?conversation_id=eq.{conversation.Id}"
            + "&select=id,conversation_id,sender_id,body,created_at,read_at&order=created_at.asc");
        var items = await GetItemsAsync([conversation.ItemId]);
        var other = OtherPerson(conversation, userId);
        var names = await GetNamesAsync([other]);
        items.TryGetValue(conversation.ItemId, out var item);

        return new ConversationDetail
        {
            Id = conversation.Id,
            ItemId = conversation.ItemId,
            ItemTitle = item?.Title ?? "Slettet opslag",
            ItemType = item?.Type ?? "",
            ItemStatus = item?.Status ?? "archived",
            OtherName = names.GetValueOrDefault(other) ?? "Ukendt bruger",
            Messages = messages.Select(m => ToChatMessage(m, userId)).ToList(),
        };
    }

    // Has the conversation ended? Yes when its item is no longer active:
    // resolved, removed ("archived") or deleted.
    public async Task<bool> HasEndedAsync(ConversationRow conversation)
    {
        var items = await GetItemsAsync([conversation.ItemId]);
        return !items.TryGetValue(conversation.ItemId, out var item) || item.Status != "active";
    }

    // Saves a message and moves the conversation to the top of both inboxes.
    public async Task<ChatMessage> SendMessageAsync(Guid conversationId, Guid userId, string body)
    {
        var created = await SendAsync<List<Message>>(
            HttpMethod.Post, "rest/v1/messages?select=id,conversation_id,sender_id,body,created_at,read_at",
            new { conversation_id = conversationId, sender_id = userId, body });

        await SendAsync<List<JsonElement>>(
            HttpMethod.Patch, $"rest/v1/conversations?id=eq.{conversationId}&select=id",
            new { last_message_at = created[0].CreatedAt });

        return ToChatMessage(created[0], userId);
    }

    // Marks the other person's messages to the user as read.
    public async Task MarkReadAsync(Guid conversationId, Guid userId)
    {
        await SendAsync<List<JsonElement>>(
            HttpMethod.Patch,
            $"rest/v1/messages?conversation_id=eq.{conversationId}&sender_id=neq.{userId}&read_at=is.null&select=id",
            new { read_at = DateTimeOffset.UtcNow });
    }

    // --- Hjælpere ----------------------------------------------------------------

    // The person in the conversation who isn't the user.
    private static Guid OtherPerson(ConversationRow c, Guid userId) =>
        c.OwnerId == userId ? c.StarterId : c.OwnerId;

    private static ChatMessage ToChatMessage(Message m, Guid userId) => new()
    {
        Id = m.Id,
        Body = m.Body,
        FromMe = m.SenderId == userId,
        CreatedAt = m.CreatedAt,
        ReadAt = m.ReadAt,
    };

    // Title and type of the items, by id.
    private async Task<Dictionary<Guid, ItemInfo>> GetItemsAsync(IEnumerable<Guid> itemIds)
    {
        var ids = string.Join(",", itemIds.Distinct());
        var rows = await GetAsync<List<ItemInfo>>($"rest/v1/items?id=in.({ids})&select=id,title,type,status");
        return rows.ToDictionary(i => i.Id);
    }

    // Full names from the users table, by id. Only names: never e-mail or phone,
    // so the two people's contact details stay private.
    private async Task<Dictionary<Guid, string?>> GetNamesAsync(IEnumerable<Guid> userIds)
    {
        var ids = string.Join(",", userIds.Distinct());
        var rows = await GetAsync<List<UserName>>($"rest/v1/users?id=in.({ids})&select=id,full_name");
        return rows.ToDictionary(u => u.Id, u => u.FullName);
    }

    private async Task<T> GetAsync<T>(string url)
    {
        using var response = await http.GetAsync(url);
        await ThrowIfFailed(response, $"GET {url}");
        return (await response.Content.ReadFromJsonAsync<T>(SnakeCase))!;
    }

    // POST or PATCH that sends the changed rows back ("return=representation").
    private async Task<T> SendAsync<T>(HttpMethod method, string url, object body)
    {
        using var request = new HttpRequestMessage(method, url);
        request.Headers.Add("Prefer", "return=representation");
        request.Content = JsonContent.Create(body);
        using var response = await http.SendAsync(request);
        await ThrowIfFailed(response, $"{method} {url}");
        return (await response.Content.ReadFromJsonAsync<T>(SnakeCase))!;
    }

    private static async Task ThrowIfFailed(HttpResponseMessage response, string what)
    {
        if (response.IsSuccessStatusCode) return;
        var details = await response.Content.ReadAsStringAsync();
        throw new HttpRequestException($"{what} fejlede ({(int)response.StatusCode}): {details}");
    }

    private class ItemInfo
    {
        public Guid Id { get; set; }
        public string Title { get; set; } = "";
        public string Type { get; set; } = "";
        public string Status { get; set; } = "";
    }

    private class UserName
    {
        public Guid Id { get; set; }
        public string? FullName { get; set; }
    }
}
