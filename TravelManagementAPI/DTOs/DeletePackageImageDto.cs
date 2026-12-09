using System.ComponentModel.DataAnnotations;

namespace TravelManagementAPI.DTOs;

public class DeletePackageImageDto
{
    [Required]
    public string ImageUrl { get; set; } = string.Empty;
}
