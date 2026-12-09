using System.Security.Claims;
using HittegodsApi.Models;
using HittegodsApi.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HittegodsApi.Controllers;

[ApiController]
[Route("conversations")]
[Authorize]
public class ConversationController(MessageService messages) : ControllerBase
{
    private Guid UserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    private ObjectResult NotFoundConversation() =>
        NotFound(new { message = "Samtalen findes ikke" });

    [HttpGet]
    public async Task<IActionResult> GetConversations()
    {
        return Ok(await messages.GetConversationsAsync(UserId));
    }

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

    [HttpGet("{conversationId:guid}")]
    public async Task<IActionResult> GetConversation(Guid conversationId)
    {
        var conversation = await messages.GetIfParticipantAsync(conversationId, UserId);
        if (conversation is null) return NotFoundConversation();

        return Ok(await messages.GetDetailAsync(conversation, UserId));
    }

    [HttpPost("{conversationId:guid}/messages")]
    public async Task<IActionResult> SendMessage(Guid conversationId, SendMessageRequest request)
    {
        var body = request.Body.Trim();
        if (body.Length == 0) return BadRequest(new { message = "Skriv en besked" });
        if (body.Length > 2000) return BadRequest(new { message = "Beskeden er for lang (højst 2000 tegn)" });

        var conversation = await messages.GetIfParticipantAsync(conversationId, UserId);
        if (conversation is null) return NotFoundConversation();

        if (await messages.HasEndedAsync(conversation))
            return BadRequest(new { message = "Samtalen er afsluttet" });

        return Ok(await messages.SendMessageAsync(conversationId, UserId, body));
    }

    [HttpPost("{conversationId:guid}/read")]
    public async Task<IActionResult> MarkRead(Guid conversationId)
    {
        if (await messages.GetIfParticipantAsync(conversationId, UserId) is null) return NotFoundConversation();

        await messages.MarkReadAsync(conversationId, UserId);

        return NoContent();
    }
}
