# Wanderly

Wanderly is a full-stack travel booking platform with a .NET Web API backend and a Next.js frontend. Customers can browse trips, request bookings, and review completed travel; an AI Travel Concierge helps find packages and prepare booking requests.

**Stack:** ASP.NET Core Web API / .NET 10 · SQL Server · EF Core 10 · Next.js 16 · TypeScript · Tailwind CSS 4 · Microsoft.Extensions.AI + Gemini API · Cloudinary · xUnit + Moq

## Key Features

- **Customer:** Browse public destinations and tour packages, submit booking requests, view bookings, and review completed trips.
- **Admin:** Manage packages and destinations, manage user roles, and approve bookings by moving them from `Pending` to `Confirmed`.
- **Security and operations:** JWT authentication, hashed refresh-token storage and rotation, role-based authorization, fixed-window rate limits for authentication and AI chat, and an anonymous `/health` endpoint that checks SQL Server connectivity.

## Architecture

The backend uses an N-tier flow: `Controller → Service → Repository → DbContext`. DTOs define API inputs and outputs, interfaces separate service and persistence concerns, and package removal uses soft deletes. Global exception handling returns consistent API errors. The `Wanderly.Tests` xUnit + Moq suite tests booking, review, and AI booking-tool business rules without connecting to SQL Server or Gemini.

## AI Travel Concierge

`TravelAgentService` uses `Microsoft.Extensions.AI` with Gemini's OpenAI-compatible endpoint and exposes two C# tools: `search_tour_packages` searches live package data, and `create_booking` creates a booking request. The API gets `userId` from the authenticated JWT claims; the backend resolves the package against SQL Server using its name and destination, rather than trusting a model-supplied package ID. New requests are saved as `Pending` for admin approval.

## Local Setup

### Prerequisites

- .NET 10 SDK
- Node.js and npm
- SQL Server (local or remote)
- Gemini API key and Cloudinary credentials for AI chat and image uploads

### Backend

Run these commands from the repository root. The project already has a `UserSecretsId`; values are stored outside the repository.

```bash
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=localhost,1433;Database=Wanderly;User Id=sa;Password=<your-sql-password>;Encrypt=True;TrustServerCertificate=True" --project TravelManagementAPI/TravelManagementAPI.csproj
dotnet user-secrets set "Jwt:Key" "<a-long-random-signing-key>" --project TravelManagementAPI/TravelManagementAPI.csproj
dotnet user-secrets set "Jwt:Issuer" "Wanderly" --project TravelManagementAPI/TravelManagementAPI.csproj
dotnet user-secrets set "Jwt:Audience" "Wanderly" --project TravelManagementAPI/TravelManagementAPI.csproj
dotnet user-secrets set "AI:ApiKey" "<your-gemini-api-key>" --project TravelManagementAPI/TravelManagementAPI.csproj
dotnet user-secrets set "AI:Model" "gemini-2.5-flash" --project TravelManagementAPI/TravelManagementAPI.csproj
dotnet user-secrets set "Cloudinary:CloudName" "<your-cloud-name>" --project TravelManagementAPI/TravelManagementAPI.csproj
dotnet user-secrets set "Cloudinary:ApiKey" "<your-cloudinary-api-key>" --project TravelManagementAPI/TravelManagementAPI.csproj
dotnet user-secrets set "Cloudinary:ApiSecret" "<your-cloudinary-api-secret>" --project TravelManagementAPI/TravelManagementAPI.csproj
```

Adjust the SQL Server host, port, database, and credentials for your instance. Install the EF Core command-line tool if needed, apply the checked-in migrations, then start the API:

```bash
dotnet tool install --global dotnet-ef --version 10.0.0
dotnet ef database update --project TravelManagementAPI/TravelManagementAPI.csproj --startup-project TravelManagementAPI/TravelManagementAPI.csproj
dotnet run --project TravelManagementAPI/TravelManagementAPI.csproj
```

Run the unit tests from the repository root:

```bash
dotnet test Wanderly.Tests/Wanderly.Tests.csproj
```

The API listens on its configured ASP.NET Core URL (the frontend example uses `http://localhost:5117`). In Development, Swagger is available at `/swagger` and the SQL Server connection trusts the local development certificate.

### Frontend

Set `NEXT_PUBLIC_API_URL` in `travel-management-frontend/.env.local`. The repository includes `.env.example` with the local API URL; copy it and adjust the URL if needed:

```bash
cp travel-management-frontend/.env.example travel-management-frontend/.env.local
```

Then install dependencies and start Next.js:

```bash
cd travel-management-frontend
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Configure the backend's `Cors:AllowedOrigins` for the frontend origin when using a different host; Codespaces port forwarding is detected by the API automatically.

## Screenshots

<!-- Home / Browse: replace with a screenshot path, for example docs/screenshots/home-browse.png -->
<!-- ![Wanderly home and package browsing](docs/screenshots/home-browse.png) -->

<!-- AI Concierge Booking Flow: replace with a screenshot path, for example docs/screenshots/ai-concierge.png -->
<!-- ![AI Travel Concierge booking flow](docs/screenshots/ai-concierge.png) -->

<!-- Admin Dashboard: replace with a screenshot path, for example docs/screenshots/admin-dashboard.png -->
<!-- ![Wanderly admin dashboard](docs/screenshots/admin-dashboard.png) -->
