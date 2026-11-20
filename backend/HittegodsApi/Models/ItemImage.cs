using Supabase.Postgrest.Attributes;
using Supabase.Postgrest.Models;

namespace HittegodsApi.Models;

[Table("item_images")]
public class ItemImage : BaseModel
{
    [PrimaryKey("id")]
    public Guid Id { get; set; }

    [Column("item_id")]
    public Guid ItemId { get; set; }

    [Column("file_path")]
    public string FilePath { get; set; } = "";

    [Column("file_name")]
    public string? FileName { get; set; }

     [Column("created_at", ignoreOnInsert: true, ignoreOnUpdate: true)]
    public DateTimeOffset CreatedAt { get; set; }
}
