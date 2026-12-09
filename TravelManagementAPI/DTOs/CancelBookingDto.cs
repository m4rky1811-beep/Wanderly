using System.ComponentModel.DataAnnotations;
namespace TravelManagementAPI.DTOs.Bookings;

public class CancelBookingDto
{
    [Required]
    [StringLength(500)]
    public string CancellationReason {get; set;} = string.Empty;
}
