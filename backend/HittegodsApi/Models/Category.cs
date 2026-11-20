using Supabase.Postgrest.Attributes;
using Supabase.Postgrest.Models;

namespace HittegodsApi.Models;


[Table("categories")]
public class Category : BaseModel
{
    [PrimaryKey("id")]
    public short Id { get; set; }

    [Column("name")]
    public string Name { get; set; } = "";

    [Column("user_created")]
    public bool UserCreated { get; set; }

    [Column("created_at")]
    public DateTimeOffset CreatedAt { get; set; }
}
