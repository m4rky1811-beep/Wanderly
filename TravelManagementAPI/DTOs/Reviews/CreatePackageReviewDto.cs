using System.ComponentModel.DataAnnotations;

namespace TravelManagementAPI.DTOs.Reviews;

public class CreatePackageReviewDto
{
    [Range(1, 5)]
    public int Rating { get; set; }

    [Required]
    [StringLength(1000, MinimumLength = 3)]
    public string Comment { get; set; } = string.Empty;
}
