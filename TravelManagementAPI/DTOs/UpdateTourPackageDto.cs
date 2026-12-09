using System.ComponentModel.DataAnnotations;

namespace TravelManagementAPI.DTOs;

public class UpdateTourPackageDto
{
    [Required]
    [StringLength(100, MinimumLength = 3)]
    public string PackageName { get; set; } = string.Empty;

    [Range(1, 1000000)]
    public decimal Price { get; set; }

    [Range(1, 60)]
    public int DurationDays { get; set; }

    [Range(1, int.MaxValue)]
    public int DestinationId { get; set; }
    public string? ImageUrl { get; set; }
}