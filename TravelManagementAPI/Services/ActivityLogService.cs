using TravelManagementAPI.DTOs;
using TravelManagementAPI.Interfaces;
using TravelManagementAPI.Models;

namespace TravelManagementAPI.Services;

public class ActivityLogService : IActivityLogService
{
    private readonly IActivityLogRepository _repository;

    public ActivityLogService(IActivityLogRepository repository)
    {
        _repository = repository;
    }

    public async Task LogAsync(
        int? adminUserId,
        string adminName,
        string action,
        string details,
        int? bookingId = null)
    {
        var activityLog = new ActivityLog
        {
            AdminUserId = adminUserId,
            AdminName = adminName,
            Action = action,
            Details = details,
            BookingId = bookingId,
            CreatedAt = DateTime.UtcNow
        };

        await _repository.AddAsync(activityLog);
    }

    public async Task<List<ActivityLogResponseDto>> GetRecentAsync(
        int count)
    {
        var logs = await _repository.GetRecentAsync(count);

        return logs.Select(MapToDto).ToList();
    }

    public async Task<List<ActivityLogResponseDto>> GetByBookingAsync(
        int bookingId)
    {
        var logs = await _repository.GetByBookingIdAsync(bookingId);

        return logs.Select(MapToDto).ToList();
    }

    public async Task<List<ActivityLogResponseDto>> GetByBookingsAsync(
        IReadOnlyCollection<int> bookingIds)
    {
        var logs = await _repository.GetByBookingIdsAsync(bookingIds);

        return logs.Select(MapToDto).ToList();
    }

    private static ActivityLogResponseDto MapToDto(ActivityLog log)
    {
        return new ActivityLogResponseDto
        {
            Id = log.Id,
            BookingId = log.BookingId,
            AdminUserId = log.AdminUserId,
            AdminName = log.AdminName,
            Action = log.Action,
            Details = log.Details,
            CreatedAt = log.CreatedAt
        };
    }
}
