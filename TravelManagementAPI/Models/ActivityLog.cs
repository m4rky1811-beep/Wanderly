
namespace TravelManagementAPI.Models;

public class ActivityLog
{
    public int Id { get; set; }

    public int? BookingId { get; set; }
    
    public int? AdminUserId { get; set; }

    public string AdminName { get; set; } = string.Empty;

    public string Action { get; set; } = string.Empty;

    public string Details { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
