using System.Globalization;
using HittegodsApi.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;

// Læs tal og datoer på samme måde, uanset computerens sprog. Ellers læser en
// dansk computer "56.15" (fra appens formularer) som 5615, fordi punktum på
// dansk er tusindtalsseparator.
CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;

var builder = WebApplication.CreateBuilder(args);

// Supabase-projektets adresse og nøgle, fra appsettings.json.
// Mangler en af dem, stopper serveren med det samme og siger hvorfor.
var supabaseUrl = builder.Configuration["Supabase:Url"]
    ?? throw new InvalidOperationException("Supabase:Url mangler i appsettings.json");
var supabaseKey = builder.Configuration["Supabase:Key"]
    ?? throw new InvalidOperationException("Supabase:Key mangler i appsettings.json");

// Gør det muligt at bruge controllers (klasserne i Controllers/).
builder.Services.AddControllers();

// Registrerer services, så controllers kan få dem i deres constructor.
// Hver service får en HttpClient, der allerede peger på Supabase og sender
// nøglen ("apikey"), som Supabase kræver på alle kald.
void ConfigureSupabaseHttp(HttpClient client)
{
    client.BaseAddress = new Uri($"{supabaseUrl}/");
    client.DefaultRequestHeaders.Add("apikey", supabaseKey);
}
builder.Services.AddHttpClient<AuthService>(ConfigureSupabaseHttp);
builder.Services.AddHttpClient<UserService>(ConfigureSupabaseHttp);
builder.Services.AddHttpClient<ItemService>(ConfigureSupabaseHttp);
builder.Services.AddHttpClient<CategoryService>(ConfigureSupabaseHttp);

// Tjekker access tokens fra appen ("Authorization: Bearer <token>").
// Et token er gyldigt, når det er signeret af Supabase, ikke er udløbet,
// og er udstedt til en logget ind bruger ("authenticated").
// Nøglerne til at tjekke signaturen hentes automatisk fra Supabase.
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.Authority = $"{supabaseUrl}/auth/v1";
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidIssuer = $"{supabaseUrl}/auth/v1",
            ValidAudience = "authenticated",
        };
    });

// Gør det muligt at bruge [Authorize] på controllers.
builder.Services.AddAuthorization();

var app = builder.Build();

// Rækkefølgen betyder noget: først finde ud af hvem brugeren er (token),
// så tjekke om de må, og til sidst sende forespørgslen til den rigtige controller.
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();
