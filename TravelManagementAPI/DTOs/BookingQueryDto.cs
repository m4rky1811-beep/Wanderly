
using System.ComponentModel.DataAnnotations;

namespace TravelManagementAPI.DTOs.Bookings;

public class BookingQueryDto
{
    public string? Status { get; set; }

    public string? Search { get; set; }

    public DateTime? TravelDate { get; set; }

    [Range(1, int.MaxValue)]
    public int PageNumber { get; set; } = 1;

    [Range(1, 100)]
    public int PageSize { get; set; } = 10;
}
