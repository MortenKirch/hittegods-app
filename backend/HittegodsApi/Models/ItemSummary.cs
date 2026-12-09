namespace HittegodsApi.Models;

public class ItemSummary
{
    public Guid Id { get; set; }
    public string Type { get; set; } = "";
    public string Title { get; set; } = "";
    public string? Description { get; set; }
    public string? Address { get; set; }
    public string? City { get; set; }
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }
    public DateTimeOffset OccurredAt { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public string? CategoryName { get; set; }
    public string? ImageUrl { get; set; }
    public Guid? CreatedInOrganizationId { get; set; }
}

public class ItemPage
{
    public List<ItemSummary> Items { get; set; } = [];
    public int Total { get; set; }
}

public class ItemQuery
{
    public string? Type { get; set; }
    public string? Search { get; set; }
    public string? Sort { get; set; }
    public int Limit { get; set; } = 10;
    public int Offset { get; set; } = 0;

    public DateTimeOffset? From { get; set; }
    public DateTimeOffset? To { get; set; }

    public List<string> Region { get; set; } = [];
    public List<string> City { get; set; } = [];

    public Guid? Organization { get; set; }
}

public class FilterOptions
{
    public List<RegionOption> Regions { get; set; } = [];
    public List<CityOption> Cities { get; set; } = [];
}

public class RegionOption
{
    public string Name { get; set; } = "";
    public int Count { get; set; }
}

public class CityOption
{
    public string Name { get; set; } = "";
    public List<string> PostalCodes { get; set; } = [];
    public int Count { get; set; }
}
