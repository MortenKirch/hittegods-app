namespace HittegodsApi.Models;

// A row from the item_images table: one picture of an item.
// C# names become the table's column names automatically: FilePath ↔ file_path.
public class ItemImage
{
    public Guid Id { get; set; }
    public Guid ItemId { get; set; }
    public string FilePath { get; set; } = "";
    public string? FileName { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
}
