namespace HittegodsApi.Models;

public class MyOrganization
{
    public Guid Id { get; set; }
    public string Name { get; set; } = "";
    public string Slug { get; set; } = "";
    public string? Description { get; set; }
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string Role { get; set; } = "";

    public string? LogoUrl { get; set; }
    public string? CoverImageUrl { get; set; }
    public string? PrimaryColor { get; set; }
    public string? SecondaryColor { get; set; }
    public string? PickupInfo { get; set; }
}

public class OrganizationMember
{
    public Guid UserId { get; set; }
    public string? FullName { get; set; }
    public string? AvatarUrl { get; set; }
    public string Role { get; set; } = "";
    public DateTimeOffset JoinedAt { get; set; }
}

public class UpdateOrganizationRequest
{
    public string? PrimaryColor { get; set; }
    public string? SecondaryColor { get; set; }
    public string? PickupInfo { get; set; }
    public IFormFile? Logo { get; set; }
    public IFormFile? CoverImage { get; set; }
}

public class InviteMemberRequest
{
    public string Email { get; set; } = "";
}

public class PendingInvitation
{
    public Guid Id { get; set; }
    public string Email { get; set; } = "";
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset ExpiresAt { get; set; }
}

public class MyInvitation
{
    public Guid Id { get; set; }
    public Guid OrganizationId { get; set; }
    public string OrganizationName { get; set; } = "";
    public string? LogoUrl { get; set; }
    public string? PrimaryColor { get; set; }
    public string? InvitedByName { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset ExpiresAt { get; set; }
}

public enum InviteStatus
{
    Invited,
    AlreadyMember,
    AlreadyInvited,
}

public class JoinLink
{
    public string Code { get; set; } = "";
    public string Url { get; set; } = "";
}

public class JoinPreview
{
    public Guid OrganizationId { get; set; }
    public string Name { get; set; } = "";
    public string? LogoUrl { get; set; }
    public string? PrimaryColor { get; set; }
}
