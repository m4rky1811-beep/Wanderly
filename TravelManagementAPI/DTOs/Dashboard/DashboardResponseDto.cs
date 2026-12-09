namespace TravelManagementAPI.DTOs.Dashboard;

public class DashboardResponseDto
{
    public int TotalBookings { get; set; }
    public int TotalCustomers { get; set; }
    public int TotalTourPackages { get; set; }
    public int PendingBookings { get; set; }
    public int CancelledBookings { get; set; }
    public decimal TotalBookingValue { get; set; }
    public int ConfirmedBookings { get; set; }
    public decimal ConfirmedBookingValue { get; set; }

    public List<RecentBookingDto> RecentBookings { get; set; } = new();
}

public class RecentBookingDto
{
    public int BookingId { get; set; }
    public string CustomerName { get; set; } = string.Empty;
    public string PackageName { get; set; } = string.Empty;
    public DateTime BookingDate { get; set; }
    public decimal TotalAmount { get; set; }
    public string Status { get; set; } = string.Empty;
}
