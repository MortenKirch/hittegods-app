namespace HittegodsApi.Models;

public class CreateItemRequest
{
    public string Type { get; set; } = "";
    public string Title { get; set; } = "";
    public string? Description { get; set; }
    public short CategoryId { get; set; }
    public string Address { get; set; } = "";
    public string? Region { get; set; }
    public string? PostalCode { get; set; }
    public string City { get; set; } = "";
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }
    public bool LocationExact { get; set; }
    public DateTimeOffset OccurredAt { get; set; }
    public IFormFile? Photo { get; set; }
    public Guid? OrganizationId { get; set; }
}

public class CreateItemResponse
{
    public Guid Id { get; set; }
}
