using Microsoft.EntityFrameworkCore;
using TravelManagementAPI.Data;
using TravelManagementAPI.Interfaces;
using TravelManagementAPI.Models;

namespace TravelManagementAPI.Repositories;

public class PackageReviewRepository : IPackageReviewRepository
{
    private readonly ApplicationDbContext _context;

    public PackageReviewRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public Task<bool> PackageExistsAsync(int packageId) =>
        _context.TourPackages.AnyAsync(package =>
            package.Id == packageId && !package.IsDeleted);

    public Task<PackageReview?> GetByBookingIdAsync(int bookingId) =>
        _context.PackageReviews
            .AsNoTracking()
            .FirstOrDefaultAsync(review => review.BookingId == bookingId);

    public Task<List<PackageReview>> GetByPackageIdAsync(int packageId) =>
        _context.PackageReviews
            .AsNoTracking()
            .Where(review => review.Booking.TourPackageId == packageId)
            .OrderByDescending(review => review.CreatedAt)
            .ToListAsync();

    public async Task AddAsync(PackageReview review)
    {
        await _context.PackageReviews.AddAsync(review);
        await _context.SaveChangesAsync();
    }

    public Task<int> CountForPackageAsync(int packageId) =>
        _context.PackageReviews.CountAsync(review =>
            review.Booking.TourPackageId == packageId);

    public Task<double?> AverageRatingForPackageAsync(int packageId) =>
        _context.PackageReviews
            .Where(review => review.Booking.TourPackageId == packageId)
            .Select(review => (double?)review.Rating)
            .AverageAsync();

    public Task<List<PackageReview>> GetLatestForPackageAsync(
        int packageId,
        int count) =>
        _context.PackageReviews
            .AsNoTracking()
            .Where(review => review.Booking.TourPackageId == packageId)
            .Include(review => review.Booking)
                .ThenInclude(booking => booking.User)
            .OrderByDescending(review => review.CreatedAt)
            .Take(count)
            .ToListAsync();
}
