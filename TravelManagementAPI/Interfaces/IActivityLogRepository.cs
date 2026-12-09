using TravelManagementAPI.Models;

namespace TravelManagementAPI.Interfaces;

public interface IActivityLogRepository
{
    Task AddAsync(ActivityLog activityLog);

    Task<List<ActivityLog>> GetRecentAsync(int count);

    Task<List<ActivityLog>> GetByBookingIdAsync(int bookingId);

    Task<List<ActivityLog>> GetByBookingIdsAsync(IReadOnlyCollection<int> bookingIds);
}
