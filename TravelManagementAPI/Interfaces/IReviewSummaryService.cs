using TravelManagementAPI.DTOs;

namespace TravelManagementAPI.Interfaces;

public interface IReviewSummaryService
{
    Task<ReviewSummaryDto?> GetPackageReviewSummaryAsync(int packageId, CancellationToken ct = default);
}
