using System.Globalization;
using HittegodsApi.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;

CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;

var builder = WebApplication.CreateBuilder(args);

var supabaseUrl = builder.Configuration["Supabase:Url"]
    ?? throw new InvalidOperationException("Supabase:Url mangler i appsettings.json");
var supabaseKey = builder.Configuration["Supabase:Key"]
    ?? throw new InvalidOperationException("Supabase:Key mangler i appsettings.json");

builder.Services.AddControllers();

void ConfigureSupabaseHttp(HttpClient client)
{
    client.BaseAddress = new Uri($"{supabaseUrl}/");
    client.DefaultRequestHeaders.Add("apikey", supabaseKey);
}
builder.Services.AddHttpClient<AuthService>(ConfigureSupabaseHttp);
builder.Services.AddHttpClient<UserService>(ConfigureSupabaseHttp);
builder.Services.AddHttpClient<ItemService>(ConfigureSupabaseHttp);
builder.Services.AddHttpClient<CategoryService>(ConfigureSupabaseHttp);
builder.Services.AddHttpClient<AuthMailService>(ConfigureSupabaseHttp);

// Our own account mails (Resend), so they come from info@ instead of Supabase.
builder.Services.AddSingleton<HittegodsApi.Mail.MailTemplates>();
builder.Services.AddHttpClient<HittegodsApi.Mail.MailSender>();
builder.Services.AddSingleton<RateLimiter>();

void ConfigureSupabaseAdminHttp(HttpClient client)
{
    var secretKey = builder.Configuration["Supabase:SecretKey"]
        ?? throw new InvalidOperationException(
            "Supabase:SecretKey mangler. Kør: dotnet user-secrets set \"Supabase:SecretKey\" \"sb_secret_...\"");
    client.BaseAddress = new Uri($"{supabaseUrl}/");
    client.DefaultRequestHeaders.Add("apikey", secretKey);
}
builder.Services.AddHttpClient<OrganizationService>(ConfigureSupabaseAdminHttp);
builder.Services.AddHttpClient<MessageService>(ConfigureSupabaseAdminHttp);
builder.Services.AddHttpClient("SupabaseAdmin", ConfigureSupabaseAdminHttp);

builder.Services.AddScoped<NotificationService>();

builder.Services.AddScoped<AccountService>();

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

builder.Services.AddAuthorization();

var app = builder.Build();

app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();
