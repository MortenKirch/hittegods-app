using System.Security.Claims;
using HittegodsApi.Models;
using HittegodsApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HittegodsApi.Controllers;

[ApiController]
[Route("conversations")]  // Every endpoint in this controller starts with /conversations
[Authorize]               // Every endpoint needs a valid access token, otherwise 401
public class ConversationController(MessageService messages) : ControllerBase
{
    private Guid UserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    // NotFound = status 404: the conversation doesn't exist, or the user isn't in it.
    // (404 rather than 403, so nobody can find out which conversations exist.)
    private ObjectResult NotFoundConversation() =>
        NotFound(new { message = "Samtalen findes ikke" });

    // GET /conversations: the user's inbox, newest message first.
    [HttpGet]
    public async Task<IActionResult> GetConversations()
    {
        return Ok(await messages.GetConversationsAsync(UserId));
    }

    // POST /conversations: starts a conversation with an item's owner (or opens
    // the one the user already has about that item). Answers with its id.
    [HttpPost]
    public async Task<IActionResult> StartConversation(StartConversationRequest request)
    {
        var (result, conversationId) = await messages.StartConversationAsync(request.ItemId, UserId);
        return result switch
        {
            MessageService.StartResult.Started => Ok(new { id = conversationId }),
            MessageService.StartResult.OwnItem => BadRequest(new { message = "Det er dit eget opslag" }),
            MessageService.StartResult.NoOwner => BadRequest(new { message = "Opslaget har ingen ejer, man kan skrive til" }),
            MessageService.StartResult.Ended => BadRequest(new { message = "Opslaget er afsluttet" }),
            _ => NotFound(new { message = "Opslaget findes ikke" }),
        };
    }

    // GET /conversations/{id}: one conversation with all its messages.
    [HttpGet("{conversationId:guid}")]
    public async Task<IActionResult> GetConversation(Guid conversationId)
    {
        var conversation = await messages.GetIfParticipantAsync(conversationId, UserId);
        if (conversation is null) return NotFoundConversation();

        return Ok(await messages.GetDetailAsync(conversation, UserId));
    }

    // POST /conversations/{id}/messages: sends a message.
    [HttpPost("{conversationId:guid}/messages")]
    public async Task<IActionResult> SendMessage(Guid conversationId, SendMessageRequest request)
    {
        var body = request.Body.Trim();
        // BadRequest = status 400: nothing to send, or far too long.
        if (body.Length == 0) return BadRequest(new { message = "Skriv en besked" });
        if (body.Length > 2000) return BadRequest(new { message = "Beskeden er for lang (højst 2000 tegn)" });

        var conversation = await messages.GetIfParticipantAsync(conversationId, UserId);
        if (conversation is null) return NotFoundConversation();

        // The item is resolved or removed: the conversation is over.
        if (await messages.HasEndedAsync(conversation))
            return BadRequest(new { message = "Samtalen er afsluttet" });

        return Ok(await messages.SendMessageAsync(conversationId, UserId, body));
    }

    // POST /conversations/{id}/read: marks the other person's messages as read.
    [HttpPost("{conversationId:guid}/read")]
    public async Task<IActionResult> MarkRead(Guid conversationId)
    {
        if (await messages.GetIfParticipantAsync(conversationId, UserId) is null) return NotFoundConversation();

        await messages.MarkReadAsync(conversationId, UserId);

        // NoContent = status 204: done, and there is nothing to send back.
        return NoContent();
    }
}
