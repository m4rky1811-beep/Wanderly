using TravelManagementAPI.DTOs.Dashboard;

namespace TravelManagementAPI.Interfaces;

public interface IDashboardRepository
{
    Task<DashboardResponseDto> GetDashboardDataAsync();
}