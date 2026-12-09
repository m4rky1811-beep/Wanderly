
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TravelManagementAPI.DTOs;
using TravelManagementAPI.Interfaces;

namespace TravelManagementAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class AdminUserController : ControllerBase
{
    private readonly IUserService _userService;
    private readonly IActivityLogService _activityLogService;
    private readonly ILogger<AdminUserController> _logger;

    public AdminUserController(
        IUserService userService,
        IActivityLogService activityLogService,
        ILogger<AdminUserController> logger)
    {
        _userService = userService;
        _activityLogService = activityLogService;
        _logger = logger;
    }

    private async Task LogAdminActivityAsync(string action, string details)
    {
        try
        {
            var adminIdValue = User.FindFirstValue(ClaimTypes.NameIdentifier);
            int? adminId = int.TryParse(adminIdValue, out var id) ? id : null;
            var adminName = User.FindFirstValue(ClaimTypes.Name) ?? "Admin";

            await _activityLogService.LogAsync(
                adminId, adminName, action, details);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to save admin activity log.");
        }
    }

    [HttpGet]
    public async Task<IActionResult> GetAllUsers()
    {
        var users = await _userService.GetAllUsersAsync();
        return Ok(users);
    }

    [HttpPut("{id:int}/role")]
    public async Task<IActionResult> UpdateUserRole(
        int id,
        UpdateUserRoleDto dto)
    {
        var adminIdValue = User.FindFirstValue(
            ClaimTypes.NameIdentifier);

        if (!int.TryParse(adminIdValue, out var currentAdminId))
        {
            return Unauthorized(new ApiErrorResponse
            {
                StatusCode = StatusCodes.Status401Unauthorized,
                Message = "Admin identity could not be determined."
            });
        }

        try
        {
            await _userService.UpdateUserRoleAsync(
                id, dto.Role, currentAdminId);

            await LogAdminActivityAsync(
                "User Role Updated",
                $"Changed the role of user #{id} to {dto.Role}."
            );

            return Ok(new
            {
                message = "User role updated successfully."
            });
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new ApiErrorResponse
            {
                StatusCode = StatusCodes.Status404NotFound,
                Message = ex.Message
            });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new ApiErrorResponse
            {
                StatusCode = StatusCodes.Status400BadRequest,
                Message = ex.Message
            });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new ApiErrorResponse
            {
                StatusCode = StatusCodes.Status400BadRequest,
                Message = ex.Message
            });
        }
    }
}
