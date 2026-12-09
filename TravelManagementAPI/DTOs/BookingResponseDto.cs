
namespace TravelManagementAPI.DTOs.Bookings;

public class BookingResponseDto
{
    public int Id { get; set; }

    public int TourPackageId { get; set; }

    public string PackageName { get; set; } = string.Empty;

    public string DestinationName { get; set; } = string.Empty;

    public DateTime TravelDate { get; set; }

    public int NumberOfPeople { get; set; }

    public decimal TotalAmount { get; set; }

    public DateTime BookingDate { get; set; }

    public string Status { get; set; } = string.Empty;

    public string? CustomerName { get; set; }

    public string? CustomerEmail { get; set; }
    public string? CancellationReason { get; set; }

    public bool HasReview { get; set; }

    public bool CanReview { get; set; }
}
