using TravelManagementAPI.DTOs;

namespace TravelManagementAPI.Interfaces;

public interface IActivityLogService
{
    Task LogAsync(
        int? adminUserId,
        string adminName,
        string action,
        string details,
        int? bookingId = null
    );

    Task<List<ActivityLogResponseDto>> GetRecentAsync(int count);

    Task<List<ActivityLogResponseDto>> GetByBookingAsync(int bookingId);

    Task<List<ActivityLogResponseDto>> GetByBookingsAsync(IReadOnlyCollection<int> bookingIds);
}
