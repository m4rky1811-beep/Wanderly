using TravelManagementAPI.Models;

namespace TravelManagementAPI.Interfaces;

public interface IPackageReviewRepository
{
    Task<bool> PackageExistsAsync(int packageId);
    Task<PackageReview?> GetByBookingIdAsync(int bookingId);
    Task<List<PackageReview>> GetByPackageIdAsync(int packageId);
    Task AddAsync(PackageReview review);
    Task<int> CountForPackageAsync(int packageId);
    Task<double?> AverageRatingForPackageAsync(int packageId);
    Task<List<PackageReview>> GetLatestForPackageAsync(int packageId, int count);
}
