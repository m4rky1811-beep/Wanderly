
using System.ComponentModel.DataAnnotations;

namespace TravelManagementAPI.DTOs.Bookings;

public class CreateBookingDto
{
    [Required]
    [Range(1, int.MaxValue)]
    public int TourPackageId { get; set; }

    [Required]
    public DateTime TravelDate { get; set; }

    [Required]
    [Range(1, int.MaxValue)]
    public int NumberOfPeople { get; set; }
}
