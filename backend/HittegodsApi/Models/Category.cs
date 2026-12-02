namespace HittegodsApi.Models;


public class Category
{
    public short Id { get; set; }
    public string Name { get; set; } = "";
    public bool UserCreated { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
}
