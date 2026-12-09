namespace TravelManagementAPI.DTOs.Reviews;

public class PackageReviewSummaryDto
{
    public double AverageRating { get; set; }
    public int ReviewCount { get; set; }
    public List<PackageReviewResponseDto> Reviews { get; set; } = [];
}
