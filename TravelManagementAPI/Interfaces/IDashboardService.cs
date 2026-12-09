using TravelManagementAPI.DTOs.Dashboard;

namespace TravelManagementAPI.Interfaces;

public interface IDashboardService
{
    Task<DashboardResponseDto> GetDashboardDataAsync();
}