using Microsoft.EntityFrameworkCore;
using TravelManagementAPI.Data;
using TravelManagementAPI.DTOs.Dashboard;
using TravelManagementAPI.Interfaces;

namespace TravelManagementAPI.Repositories;

public class DashboardRepository : IDashboardRepository
{
    private readonly ApplicationDbContext _context;

    public DashboardRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<DashboardResponseDto> GetDashboardDataAsync()
    {
        var totalBookings = await _context.Bookings.CountAsync();

        var totalCustomers = await _context.Users
            .CountAsync(u => u.Role == "User");

        var totalTourPackages = await _context.TourPackages.CountAsync();

        var pendingBookings = await _context.Bookings
            .CountAsync(b => b.Status == "Pending");

        var cancelledBookings = await _context.Bookings
            .CountAsync(b => b.Status == "Cancelled");

        var confirmedBookings = await _context.Bookings
            .CountAsync(b => b.Status == "Confirmed");

        var confirmedBookingValue = await _context.Bookings
            .Where(b => b.Status == "Confirmed")
            .SumAsync(b => (decimal?)b.TotalAmount) ?? 0;

        var totalBookingValue = await _context.Bookings
            .Where(b => b.Status != "Cancelled")
            .SumAsync(b => (decimal?)b.TotalAmount) ?? 0;

        var recentBookings = await _context.Bookings
            .Include(b => b.User)
            .Include(b => b.TourPackage)
            .OrderByDescending(b => b.BookingDate)
            .Take(5)
            .Select(b => new RecentBookingDto
            {
                BookingId = b.Id,
                CustomerName = b.User.Name,
                PackageName = b.TourPackage.PackageName,
                BookingDate = b.BookingDate,
                TotalAmount = b.TotalAmount,
                Status = b.Status
            })
            .ToListAsync();

        return new DashboardResponseDto
        {
            TotalBookings = totalBookings,
            TotalCustomers = totalCustomers,
            TotalTourPackages = totalTourPackages,
            PendingBookings = pendingBookings,
            CancelledBookings = cancelledBookings,
            TotalBookingValue = totalBookingValue,
            ConfirmedBookings = confirmedBookings,
            ConfirmedBookingValue = confirmedBookingValue,
            RecentBookings = recentBookings
        };
    }
}
