using Microsoft.EntityFrameworkCore;
using TravelManagementAPI.Data;
using TravelManagementAPI.Interfaces;
using TravelManagementAPI.Models;

namespace TravelManagementAPI.Repositories;

public class ActivityLogRepository : IActivityLogRepository
{
    private readonly ApplicationDbContext _context;

    public ActivityLogRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task AddAsync(ActivityLog activityLog)
    {
        await _context.ActivityLogs.AddAsync(activityLog);
        await _context.SaveChangesAsync();
    }

    public async Task<List<ActivityLog>> GetRecentAsync(int count)
    {
        return await _context.ActivityLogs
            .AsNoTracking()
            .OrderByDescending(log => log.CreatedAt)
            .Take(count)
            .ToListAsync();
    }

    public async Task<List<ActivityLog>> GetByBookingIdAsync(
        int bookingId)
    {
        return await _context.ActivityLogs
            .AsNoTracking()
            .Where(log => log.BookingId == bookingId)
            .OrderBy(log => log.CreatedAt)
            .ToListAsync();
    }

    public async Task<List<ActivityLog>> GetByBookingIdsAsync(
        IReadOnlyCollection<int> bookingIds)
    {
        if (bookingIds.Count == 0)
        {
            return [];
        }

        return await _context.ActivityLogs
            .AsNoTracking()
            .Where(log => log.BookingId.HasValue && bookingIds.Contains(log.BookingId.Value))
            .OrderBy(log => log.CreatedAt)
            .ToListAsync();
    }
}
