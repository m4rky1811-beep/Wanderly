
namespace TravelManagementAPI.Models;

public class Booking
{
    public int Id { get; set; }

    public int UserId { get; set; }
    public User User { get; set; } = null!;

    public int TourPackageId { get; set; }
    public TourPackage TourPackage { get; set; } = null!;

    public DateTime TravelDate { get; set; }

    public int NumberOfPeople { get; set; }

    public decimal TotalAmount { get; set; }

    public DateTime BookingDate { get; set; } = DateTime.UtcNow;

    public string Status { get; set; } = "Pending";
    
    public string? CancellationReason { get; set; }

    public PackageReview? Review { get; set; }
}
