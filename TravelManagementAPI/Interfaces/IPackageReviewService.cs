using TravelManagementAPI.DTOs.Reviews;

namespace TravelManagementAPI.Interfaces;

public interface IPackageReviewService
{
    Task<PackageReviewSummaryDto> GetPackageReviewsAsync(int packageId);
    Task<PackageReviewResponseDto> CreateAsync(
        int userId,
        int bookingId,
        CreatePackageReviewDto dto);
}
