
using System.ComponentModel.DataAnnotations;

namespace TravelManagementAPI.DTOs;

public class UpdateUserRoleDto
{
    [Required]
    [RegularExpression("^(User|Admin)$",
        ErrorMessage = "Role must be either User or Admin.")]
    public string Role { get; set; } = string.Empty;
}
