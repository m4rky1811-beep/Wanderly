using Microsoft.Extensions.Diagnostics.HealthChecks;
using TravelManagementAPI.Data;

namespace TravelManagementAPI.Health;

public sealed class SqlServerHealthCheck : IHealthCheck
{
    private readonly ApplicationDbContext _dbContext;

    public SqlServerHealthCheck(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<HealthCheckResult> CheckHealthAsync(
        HealthCheckContext context,
        CancellationToken cancellationToken = default)
    {
        try
        {
            return await _dbContext.Database.CanConnectAsync(cancellationToken)
                ? HealthCheckResult.Healthy("SQL Server is reachable.")
                : HealthCheckResult.Unhealthy("SQL Server is unreachable.");
        }
        catch (Exception exception)
        {
            return HealthCheckResult.Unhealthy(
                "SQL Server is unreachable.",
                exception);
        }
    }
}
