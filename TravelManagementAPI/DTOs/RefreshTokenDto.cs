using System.ComponentModel.DataAnnotations;

namespace TravelManagementAPI.DTOs;

public class RefreshTokenDto
{
    [Required]
    public string RefreshToken { get; set; } = string.Empty;
}