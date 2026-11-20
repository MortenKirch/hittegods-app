namespace HittegodsApi.Models;

// One item in a list (front page, Genstande tab), as sent to the app.
public class ItemSummary
{
    public Guid Id { get; set; }
    public string Type { get; set; } = "";     // "lost" or "found"
    public string Title { get; set; } = "";
    public string? Description { get; set; }
    public string? Address { get; set; }
    public string? City { get; set; }
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }
    public DateTimeOffset OccurredAt { get; set; }  // when it was lost or found
    public DateTimeOffset CreatedAt { get; set; }   // when it was posted
    public string? CategoryName { get; set; }
    public string? ImageUrl { get; set; }           // the first picture, or null
    public Guid? CreatedInOrganizationId { get; set; } // the organization it was created in, or null
}

// One page of items, plus how many items match in total (for "37 genstande").
public class ItemPage
{
    public List<ItemSummary> Items { get; set; } = [];
    public int Total { get; set; }
}

// What the app can ask for: GET /items?type=found&search=pung&sort=oldest&limit=10&offset=20
public class ItemQuery
{
    public string? Type { get; set; }       // "lost", "found", or empty for both
    public string? Search { get; set; }     // searches title, description, address and city
    public string? Sort { get; set; }       // "oldest", or empty for newest first
    public int Limit { get; set; } = 10;    // how many items to get
    public int Offset { get; set; } = 0;    // how many items to skip (10 = get page 2)

    // Only items lost or found in this period. Either can be left out.
    public DateTimeOffset? From { get; set; }
    public DateTimeOffset? To { get; set; }

    // Only items in these regions or cities. A list is sent by repeating the
    // name in the URL: ?region=Midtjylland&region=Hovedstaden&city=Aarhus
    public List<string> Region { get; set; } = [];
    public List<string> City { get; set; } = [];

    // Only items inside this organization's area (its geographic_area).
    public Guid? Organization { get; set; }
}

// What GET /items/filters answers: the choices on the "Filtre" screen.
public class FilterOptions
{
    public List<RegionOption> Regions { get; set; } = [];
    public List<CityOption> Cities { get; set; } = [];
}

// One region, and how many items there are in it ("Midtjylland 14").
public class RegionOption
{
    public string Name { get; set; } = "";
    public int Count { get; set; }
}

// One city, its postal codes (so searching "8000" finds Aarhus), and its count.
public class CityOption
{
    public string Name { get; set; } = "";
    public List<string> PostalCodes { get; set; } = [];
    public int Count { get; set; }
}
