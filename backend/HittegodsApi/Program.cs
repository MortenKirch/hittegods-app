using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Supabase.Core.Http;
using Supabase.Extensions.DependencyInjection;
using HittegodsApi.Services;

var builder = WebApplication.CreateBuilder(args);

// Læses én gang og bruges både af Supabase-klienten og JWT-valideringen.
var supabaseUrl = builder.Configuration["Supabase:Url"]!;
var supabaseKey = builder.Configuration["Supabase:Key"]!;

builder.Services.AddControllers();
builder.Services.AddHttpClient<AuthService>(client =>
{
    client.BaseAddress = new Uri($"{supabaseUrl}/");
    client.DefaultRequestHeaders.Add("apikey", supabaseKey);
});
builder.Services.AddSupabase(
    supabaseUrl: supabaseUrl,
    supabaseKey: supabaseKey,
    configureOptions: options =>
    {
        options.AutoConnectRealtime = true;
        options.PostgrestRetry = new RetryOptions { MaxRetries = 3 };
    });

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        // Nye signing keys: nøglerne hentes automatisk herfra
        options.Authority = $"{supabaseUrl}/auth/v1";
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidIssuer = $"{supabaseUrl}/auth/v1",
            ValidAudience = "authenticated",
        };
    });
builder.Services.AddAuthorization();
var app = builder.Build();

app.UseHttpsRedirection();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();