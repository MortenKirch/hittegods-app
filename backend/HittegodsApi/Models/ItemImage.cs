namespace HittegodsApi.Models;

public class ItemImage
{
    public Guid Id { get; set; }
    public Guid ItemId { get; set; }
    public string FilePath { get; set; } = "";
    public string? FileName { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
}
