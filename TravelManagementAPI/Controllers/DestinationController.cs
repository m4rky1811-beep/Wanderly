
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TravelManagementAPI.DTOs;
using TravelManagementAPI.Interfaces;

namespace TravelManagementAPI.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class DestinationController : ControllerBase
{
    private readonly IDestinationService _service;
    private readonly IActivityLogService _activityLogService;
    private readonly ILogger<DestinationController> _logger;

    public DestinationController(
        IDestinationService service,
        IActivityLogService activityLogService,
        ILogger<DestinationController> logger)
    {
        _service = service;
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

    [AllowAnonymous]
    [HttpGet]
    public async Task<IActionResult> GetAllDestinations()
    {
        var destinations = await _service.GetAllAsync();

        var response = destinations.Select(d => new DestinationResponseDto
        {
            Id = d.Id,
            Name = d.Name,
            Country = d.Country,
            Description = d.Description
        });

        return Ok(response);
    }

    [AllowAnonymous]
    [HttpGet("{id}")]
    public async Task<IActionResult> GetDestinationById(int id)
    {
        var destination = await _service.GetByIdAsync(id);

        if (destination == null)
            return NotFound(new ApiErrorResponse
            {
                StatusCode = StatusCodes.Status404NotFound,
                Message = "Destination not found."
            });

        var response = new DestinationResponseDto
        {
            Id = destination.Id,
            Name = destination.Name,
            Country = destination.Country,
            Description = destination.Description
        };

        return Ok(response);
    }

    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<IActionResult> CreateDestination(
        CreateDestinationDto dto)
    {
        var destination = await _service.CreateAsync(dto);

        await LogAdminActivityAsync(
            "Destination Created",
            $"Created destination '{destination.Name}' (ID: {destination.Id})."
        );

        var response = new DestinationResponseDto
        {
            Id = destination.Id,
            Name = destination.Name,
            Country = destination.Country,
            Description = destination.Description
        };

        return CreatedAtAction(
            nameof(GetDestinationById),
            new { id = destination.Id },
            response
        );
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateDestination(
        int id, UpdateDestinationDto dto)
    {
        var destination = await _service.UpdateAsync(id, dto);

        if (destination == null)
            return NotFound(new ApiErrorResponse
            {
                StatusCode = StatusCodes.Status404NotFound,
                Message = "Destination not found."
            });

        await LogAdminActivityAsync(
            "Destination Updated",
            $"Updated destination '{destination.Name}' (ID: {destination.Id})."
        );

        var response = new DestinationResponseDto
        {
            Id = destination.Id,
            Name = destination.Name,
            Country = destination.Country,
            Description = destination.Description
        };

        return Ok(response);
    }

    [Authorize(Roles = "Admin")]
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteDestination(int id)
    {
        bool deleted;
        try
        {
            deleted = await _service.DeleteAsync(id);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new ApiErrorResponse
            {
                StatusCode = StatusCodes.Status409Conflict,
                Message = ex.Message
            });
        }

        if (!deleted)
            return NotFound(new ApiErrorResponse
            {
                StatusCode = StatusCodes.Status404NotFound,
                Message = "Destination not found."
            });

        await LogAdminActivityAsync(
            "Destination Deleted",
            $"Deleted destination with ID {id}."
        );

        return Ok("Destination deleted successfully");
    }
}
