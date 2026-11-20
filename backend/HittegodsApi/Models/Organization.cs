namespace HittegodsApi.Models;

// One organization the logged-in user is a member of, with their role in it.
// What GET /me/organizations sends to the app.
public class MyOrganization
{
    public Guid Id { get; set; }
    public string Name { get; set; } = "";
    public string Slug { get; set; } = "";
    public string? Description { get; set; }
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string Role { get; set; } = "";   // "owner", "admin" or "member"

    // How the organization's pages look in the app. Null = the app's own look.
    public string? LogoUrl { get; set; }
    public string? CoverImageUrl { get; set; }   // the big picture on the front page
    public string? PrimaryColor { get; set; }    // e.g. "#2B5F82": header, menu, info card
    public string? SecondaryColor { get; set; }  // e.g. "#E8BD5F": highlights
    public string? PickupInfo { get; set; }      // "Afhentning af hittegods" text
}

// One member of an organization, for the "Medlemmer" tab (owner/admin only).
public class OrganizationMember
{
    public Guid UserId { get; set; }
    public string? FullName { get; set; }
    public string? AvatarUrl { get; set; }
    public string Role { get; set; } = "";
    public DateTimeOffset JoinedAt { get; set; }
}

// What an owner or admin sends to PATCH /organizations/{id}. Sent as a form
// ("multipart/form-data"), because it can contain pictures.
// The texts and colors are always sent, so an empty value clears it. The
// pictures are only sent when they are changed.
public class UpdateOrganizationRequest
{
    public string? PrimaryColor { get; set; }
    public string? SecondaryColor { get; set; }
    public string? PickupInfo { get; set; }
    public IFormFile? Logo { get; set; }
    public IFormFile? CoverImage { get; set; }
}

// What an owner or admin sends to POST /organizations/{id}/invitations.
public class CreateInvitationRequest
{
    // Set = a personal invitation, only for this e-mail, usable once.
    // Empty = an organization link (e.g. for a QR code) that many can use.
    public string? Email { get; set; }
    public string Role { get; set; } = "member";  // "admin" or "member"
    public int ExpiresInDays { get; set; } = 7;
}

// The answer: the link to share. The token in it is only shown this once;
// the database only keeps a hash of it.
public class CreateInvitationResponse
{
    public Guid Id { get; set; }
    public string Link { get; set; } = "";
    public string Token { get; set; } = "";
    public string? Email { get; set; }
    public string Role { get; set; } = "";
    public DateTimeOffset ExpiresAt { get; set; }
}

// What the app sends to POST /invitations/accept: the token from the link.
public class AcceptInvitationRequest
{
    public string Token { get; set; } = "";
}

// How accepting an invitation went. The controller turns it into a status code.
public enum AcceptStatus
{
    Accepted,      // the user is now a member (or already was)
    NotFound,      // no invitation with this token
    Expired,       // too old
    Revoked,       // cancelled by an admin
    AlreadyUsed,   // a personal invitation that has been accepted before
    WrongEmail,    // a personal invitation for someone else's e-mail
}

public class AcceptInvitationResult
{
    public AcceptStatus Status { get; set; }
    public Guid OrganizationId { get; set; }
    public string OrganizationName { get; set; } = "";
    public string Role { get; set; } = "";
}
