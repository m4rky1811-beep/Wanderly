
namespace TravelManagementAPI.DTOs;

public class TourPackageResponseDto
{
    public int Id { get; set; }
    public string PackageName { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public int DurationDays { get; set; }
    public int DestinationId { get; set; }
    public string? DestinationName { get; set; }

    public string? ImageUrl { get; set; }
}
