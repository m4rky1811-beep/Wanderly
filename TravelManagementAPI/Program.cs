using CloudinaryDotNet;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using System.Security.Claims;
using System.Threading.RateLimiting;
using TravelManagementAPI.Data;
using TravelManagementAPI.DTOs;
using TravelManagementAPI.Interfaces;
using TravelManagementAPI.Repositories;
using TravelManagementAPI.Services;
using TravelManagementAPI.Health;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.Extensions.AI;
using Microsoft.Data.SqlClient;
using System.ClientModel;
using OpenAI;
using OpenAI.Chat;
var builder = WebApplication.CreateBuilder(args);
// Cloudinary Configuration
builder.Services.AddSingleton<Cloudinary>(serviceProvider =>
{
    var configuration = serviceProvider.GetRequiredService<IConfiguration>();

    var cloudName = configuration["Cloudinary:CloudName"];
    var apiKey = configuration["Cloudinary:ApiKey"];
    var apiSecret = configuration["Cloudinary:ApiSecret"];

    if (string.IsNullOrWhiteSpace(cloudName) ||
        string.IsNullOrWhiteSpace(apiKey) ||
        string.IsNullOrWhiteSpace(apiSecret))
    {
        throw new InvalidOperationException(
            "Cloudinary configuration is missing."
        );
    }

    var account = new Account(cloudName, apiKey, apiSecret);

    return new Cloudinary(account);
});

builder.Logging.SetMinimumLevel(LogLevel.Information);
builder.Services.AddDistributedMemoryCache();
var aiApiKey = builder.Configuration["AI:ApiKey"];
if (!string.IsNullOrWhiteSpace(aiApiKey))
{
    builder.Services.AddChatClient(_ =>
    {
        var options = new OpenAIClientOptions
        {
            Endpoint = new Uri(
                "https://generativelanguage.googleapis.com/v1beta/openai/")
        };

        var model = builder.Configuration["AI:Model"] ?? "gemini-2.5-flash";
        return new ChatClient(model, new ApiKeyCredential(aiApiKey), options)
            .AsIChatClient();
    })
        .UseDistributedCache()
        .UseLogging();
}
// Controllers
builder.Services.AddControllers().ConfigureApiBehaviorOptions(options =>
{
    options.InvalidModelStateResponseFactory = context =>
    {
        var errors = context.ModelState
            .Where(entry => entry.Value?.Errors.Count > 0)
            .ToDictionary(
                entry => entry.Key,
                entry => entry.Value!.Errors
                    .Select(error => string.IsNullOrWhiteSpace(error.ErrorMessage)
                        ? "The supplied value is invalid."
                        : error.ErrorMessage)
                    .ToArray());

        var message = errors.Values
            .SelectMany(messages => messages)
            .FirstOrDefault() ?? "The request contains invalid values.";

        return new BadRequestObjectResult(new ApiErrorResponse
        {
            StatusCode = StatusCodes.Status400BadRequest,
            Message = message,
            Errors = errors
        });
    };
});
var allowedOrigins = builder.Configuration
    .GetSection("Cors:AllowedOrigins")
    .Get<string[]>() ?? Array.Empty<string>();

var codespaceName = builder.Configuration["CODESPACE_NAME"];
var codespacesDomain = builder.Configuration[
    "GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN"];
var codespacesFrontendPort = builder.Configuration[
    "Cors:CodespacesFrontendPort"] ?? "3000";
if (!string.IsNullOrWhiteSpace(codespaceName) &&
    !string.IsNullOrWhiteSpace(codespacesDomain))
{
    allowedOrigins = allowedOrigins
        .Append($"https://{codespaceName}-{codespacesFrontendPort}.{codespacesDomain}")
        .Distinct(StringComparer.OrdinalIgnoreCase)
        .ToArray();
}

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins(allowedOrigins)
        .AllowAnyHeader()
        .AllowAnyMethod();
    });
});

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.OnRejected = async (context, cancellationToken) =>
    {
        context.HttpContext.Response.ContentType = "application/json";
        await context.HttpContext.Response.WriteAsJsonAsync(
            new ApiErrorResponse
            {
                StatusCode = StatusCodes.Status429TooManyRequests,
                Message = "Too many requests. Please try again later."
            },
            cancellationToken);
    };

    options.AddPolicy("auth", httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: GetClientIp(httpContext),
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 10,
                Window = TimeSpan.FromMinutes(1),
                QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
                QueueLimit = 0,
                AutoReplenishment = true
            }));

    options.AddPolicy("ai-chat", httpContext =>
    {
        var userId = httpContext.User.FindFirstValue(ClaimTypes.NameIdentifier);
        var partitionKey = !string.IsNullOrWhiteSpace(userId)
            ? $"user:{userId}"
            : $"ip:{GetClientIp(httpContext)}";

        return RateLimitPartition.GetFixedWindowLimiter(
            partitionKey,
            _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 15,
                Window = TimeSpan.FromMinutes(1),
                QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
                QueueLimit = 0,
                AutoReplenishment = true
            });
    });
});

builder.Services.AddHealthChecks()
    .AddCheck<SqlServerHealthCheck>("sql-server");

// Repositories
builder.Services.AddScoped<ITourPackageRepository, TourPackageRepository>();
builder.Services.AddScoped<IDestinationRepository, DestinationRepository>();
builder.Services.AddScoped<IAuthRepository, AuthRepository>();
builder.Services.AddScoped<IBookingRepository, BookingRepository>();
builder.Services.AddScoped<IBookingService, BookingService>();
builder.Services.AddScoped<IDashboardRepository, DashboardRepository>();
builder.Services.AddScoped<IDashboardService, DashboardService>();
builder.Services.AddScoped<IActivityLogRepository, ActivityLogRepository>();
builder.Services.AddScoped<IActivityLogService, ActivityLogService>();
builder.Services.AddScoped<IPackageReviewRepository, PackageReviewRepository>();
builder.Services.AddScoped<IPackageReviewService, PackageReviewService>();
// Services
builder.Services.AddScoped<ITourPackageService, TourPackageService>();
builder.Services.AddScoped<IUserRepository, UserRepository>();
builder.Services.AddScoped<IUserService, UserService>();
builder.Services.AddScoped<IDestinationService, DestinationService>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IReviewSummaryService, ReviewSummaryService>();
builder.Services.AddScoped<ITravelAgentService, TravelAgentService>();
// Database
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? throw new InvalidOperationException(
        "Connection string 'DefaultConnection' is missing.");

// The local SQL Server container uses a self-generated TLS certificate.
// Trust it only in Development; production must use a trusted server certificate.
if (builder.Environment.IsDevelopment())
{
    var sqlConnectionString = new SqlConnectionStringBuilder(connectionString)
    {
        TrustServerCertificate = true
    };
    connectionString = sqlConnectionString.ConnectionString;
}

builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseSqlServer(connectionString));

// JWT Authentication
var jwtKey = builder.Configuration["Jwt:Key"]
    ?? throw new InvalidOperationException("JWT Key is missing.");

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,

            ValidIssuer = builder.Configuration["Jwt:Issuer"],
            ValidAudience = builder.Configuration["Jwt:Audience"],

            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(jwtKey))
        };
    });

builder.Services.AddAuthorization();

// Swagger with JWT support
builder.Services.AddEndpointsApiExplorer();

builder.Services.AddSwaggerGen(options =>
{
    options.AddSecurityDefinition("Bearer",
        new Microsoft.OpenApi.Models.OpenApiSecurityScheme
        {
            Name = "Authorization",
            Type = Microsoft.OpenApi.Models.SecuritySchemeType.Http,
            Scheme = "bearer",
            BearerFormat = "JWT",
            In = Microsoft.OpenApi.Models.ParameterLocation.Header,
            Description = "Enter your JWT token"
        });

    options.AddSecurityRequirement(
        new Microsoft.OpenApi.Models.OpenApiSecurityRequirement
        {
            {
                new Microsoft.OpenApi.Models.OpenApiSecurityScheme
                {
                    Reference = new Microsoft.OpenApi.Models.OpenApiReference
                    {
                        Type = Microsoft.OpenApi.Models.ReferenceType.SecurityScheme,
                        Id = "Bearer"
                    }
                },
                Array.Empty<string>()
            }
        });
});

var app = builder.Build();

// Global exception handler
app.UseExceptionHandler(errorApp =>
{
    errorApp.Run(async context =>
    {
        var exceptionFeature = context.Features
            .Get<IExceptionHandlerFeature>();

        var exception = exceptionFeature?.Error;

        var logger = context.RequestServices
            .GetRequiredService<ILogger<Program>>();

        logger.LogError(
            exception,
            "An unhandled exception occurred while processing the request.");

        var isDevelopment = app.Environment.IsDevelopment();

        var statusCode = exception switch
        {
            ArgumentException => StatusCodes.Status400BadRequest,
            UnauthorizedAccessException => StatusCodes.Status401Unauthorized,
            KeyNotFoundException => StatusCodes.Status404NotFound,
            _ => StatusCodes.Status500InternalServerError
        };

        context.Response.StatusCode = statusCode;
        context.Response.ContentType = "application/json";

        await context.Response.WriteAsJsonAsync(new ApiErrorResponse
        {
            StatusCode = statusCode,
            Message = statusCode == 500 && !isDevelopment
                ? "An unexpected server error occurred."
                : exception?.Message ?? "An unexpected error occurred.",
            Details = isDevelopment ? exception?.StackTrace : null
        });
    });
});

app.UseStatusCodePages(async statusContext =>
{
    var context = statusContext.HttpContext;
    if (!context.Request.Path.StartsWithSegments("/api"))
    {
        return;
    }

    var statusCode = context.Response.StatusCode;
    var message = statusCode switch
    {
        StatusCodes.Status401Unauthorized => "Authentication is required for this request.",
        StatusCodes.Status403Forbidden => "You are not authorized to perform this action.",
        StatusCodes.Status404NotFound => "The requested API endpoint was not found.",
        _ => "The request could not be completed."
    };

    context.Response.ContentType = "application/json";
    await context.Response.WriteAsJsonAsync(new ApiErrorResponse
    {
        StatusCode = statusCode,
        Message = message
    });
});

// HTTP request pipeline
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();

app.MapGet("/", () => "Welcome to Travel Management API!");
app.UseCors("AllowFrontend");
app.UseRouting();
app.UseAuthentication();
app.UseRateLimiter();
app.UseAuthorization();

app.MapControllers();
app.MapHealthChecks("/health").AllowAnonymous();

app.Run();

static string GetClientIp(HttpContext context) =>
    context.Connection.RemoteIpAddress?.ToString() ?? "unknown";
