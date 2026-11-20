namespace HittegodsApi.Models;

// A row from the categories table.
// C# names become the table's column names automatically: UserCreated ↔ user_created.
public class Category
{
    public short Id { get; set; }
    public string Name { get; set; } = "";
    public bool UserCreated { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
}
