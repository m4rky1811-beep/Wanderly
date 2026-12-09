using TravelManagementAPI.DTOs.Dashboard;
using TravelManagementAPI.Interfaces;

namespace TravelManagementAPI.Services;

public class DashboardService : IDashboardService
{
    private readonly IDashboardRepository _repository;

    public DashboardService(IDashboardRepository repository)
    {
        _repository = repository;
    }

    public async Task<DashboardResponseDto> GetDashboardDataAsync()
    {
        return await _repository.GetDashboardDataAsync();
    }
}