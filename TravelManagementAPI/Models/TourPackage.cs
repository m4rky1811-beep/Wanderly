namespace TravelManagementAPI.Models;

public class TourPackage
{
    public int Id { get; set; }
    public string PackageName { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public int DurationDays { get; set; }
    public int DestinationId { get; set; }
    public Destination? Destination { get; set; }

    public string? ImageUrl { get; set; }
    public bool IsDeleted { get; set; } = false;
}