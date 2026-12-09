using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TravelManagementAPI.DTOs;
using TravelManagementAPI.Interfaces;

namespace TravelManagementAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class ActivityLogController : ControllerBase
{
    private readonly IActivityLogService _activityLogService;

    public ActivityLogController(
        IActivityLogService activityLogService)
    {
        _activityLogService = activityLogService;
    }

    [HttpGet]
    public async Task<IActionResult> GetRecentLogs(
        [FromQuery] int count = 50)
    {
        if (count < 1 || count > 100)
        {
            return BadRequest(new ApiErrorResponse
            {
                StatusCode = StatusCodes.Status400BadRequest,
                Message = "Count must be between 1 and 100."
            });
        }

        var logs = await _activityLogService.GetRecentAsync(count);

        return Ok(logs);
    }

    [HttpGet("booking/{bookingId:int}")]
    public async Task<IActionResult> GetBookingHistory(int bookingId)
    {
        if (bookingId <= 0)
        {
            return BadRequest(new ApiErrorResponse
            {
                StatusCode = StatusCodes.Status400BadRequest,
                Message = "Invalid booking ID."
            });
        }

        var logs = await _activityLogService
            .GetByBookingAsync(bookingId);

        return Ok(logs);
    }
}
