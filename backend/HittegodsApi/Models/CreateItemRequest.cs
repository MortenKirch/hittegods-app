namespace HittegodsApi.Models;

// What the app sends to POST /items. It is sent as a form ("multipart/form-data")
// instead of JSON, because it can contain a picture, and JSON can't hold files.
public class CreateItemRequest
{
    public string Type { get; set; } = "";          // "lost" or "found"
    public string Title { get; set; } = "";
    public string? Description { get; set; }
    public short CategoryId { get; set; }
    public string Address { get; set; } = "";
    public string? Region { get; set; }
    public string? PostalCode { get; set; }
    public string City { get; set; } = "";
    public double? Latitude { get; set; }            // where it is on a map, when known
    public double? Longitude { get; set; }
    public bool LocationExact { get; set; }          // true = the phone's own position,
                                                     // false = looked up from the address
    public DateTimeOffset OccurredAt { get; set; }   // when it was lost or found
    public IFormFile? Photo { get; set; }            // the picture, if one was taken
    public Guid? OrganizationId { get; set; }        // set = created in this organization,
                                                     // and only visible to its members
}

// The answer: the new item's id, so the app can open it.
public class CreateItemResponse
{
    public Guid Id { get; set; }
}
