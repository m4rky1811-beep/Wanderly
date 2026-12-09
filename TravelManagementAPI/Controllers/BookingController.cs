
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using TravelManagementAPI.DTOs;
using TravelManagementAPI.DTOs.Bookings;
using TravelManagementAPI.Interfaces;

namespace TravelManagementAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class BookingController : ControllerBase
{
    private readonly IBookingService _bookingService;
    private readonly IActivityLogService _activityLogService;
    private readonly ILogger<BookingController> _logger;

    public BookingController(
        IBookingService bookingService,
        IActivityLogService activityLogService,
        ILogger<BookingController> logger)
    {
        _bookingService = bookingService;
        _activityLogService = activityLogService;
        _logger = logger;
    }

    private int GetCurrentUserId()
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (!int.TryParse(userId, out var id))
        {
            throw new UnauthorizedAccessException("Invalid user identity.");
        }

        return id;
    }

    private async Task LogBookingActivityAsync(
    string action,
    string details,
    int bookingId)
{
    try
    {
        var userIdValue = User.FindFirstValue(
            ClaimTypes.NameIdentifier);

        int? userId = int.TryParse(userIdValue, out var id)
            ? id
            : null;

        var isAdmin = User.IsInRole("Admin");

        var actorName = User.FindFirstValue(ClaimTypes.Name)
            ?? (isAdmin ? "Admin" : "Customer");

        await _activityLogService.LogAsync(
            isAdmin ? userId : null,
            actorName,
            action,
            details,
            bookingId);
    }
    catch (Exception ex)
    {
        _logger.LogWarning(
            ex,
            "Failed to save booking activity log.");
    }
}

    [HttpPost]
    public async Task<IActionResult> CreateBooking(CreateBookingDto dto)
    {
        try
        {
            var userId = GetCurrentUserId();

            var booking = await _bookingService.CreateBookingAsync(userId, dto);
            await LogBookingActivityAsync(
    "Booking Created",
    $"Booking #{booking.Id} was created.",
    booking.Id);

            return CreatedAtAction(
                nameof(GetBookingById),
                new { id = booking.Id },
                booking
            );
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new ApiErrorResponse
            {
                StatusCode = StatusCodes.Status400BadRequest,
                Message = ex.Message
            });
        }
        catch (UnauthorizedAccessException)
        {
            return Unauthorized(new ApiErrorResponse
            {
                StatusCode = StatusCodes.Status401Unauthorized,
                Message = "Invalid user identity."
            });
        }
    }

    [HttpGet("my-bookings")]
    public async Task<IActionResult> GetMyBookings()
    {
        var userId = GetCurrentUserId();
        var bookings = await _bookingService.GetMyBookingsAsync(userId);

        return Ok(bookings);
    }

    [HttpGet("my-bookings/history")]
    public async Task<IActionResult> GetMyBookingHistory()
    {
        var userId = GetCurrentUserId();
        var bookings = await _bookingService.GetMyBookingsAsync(userId);
        var bookingIds = bookings.Select(booking => booking.Id).ToArray();
        var history = await _activityLogService.GetByBookingsAsync(bookingIds);

        return Ok(history);
    }

   
[HttpGet]
[Authorize(Roles = "Admin")]
public async Task<IActionResult> GetAllBookings(
    [FromQuery] BookingQueryDto query)
{
    var bookings = await _bookingService.GetPagedBookingsAsync(query);

    return Ok(bookings);
}


    [HttpGet("pending")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetPendingBookings()
    {
        var bookings = await _bookingService.GetPendingBookingsAsync();
        return Ok(bookings);
    }

    [HttpPut("{id:int}/approve")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> ApproveBooking(int id)
    {
        var result = await _bookingService.ApproveBookingAsync(id);

        if (!result)
        {
            return BadRequest(new ApiErrorResponse
            {
                StatusCode = StatusCodes.Status400BadRequest,
                Message = "Booking not found or is no longer pending."
            });
        }

        await LogBookingActivityAsync(
    "Booking Approved",
    $"Booking #{id} was approved.",
    id
);

        return Ok(new
        {
            message = "Booking approved successfully.",
            status = "Confirmed"
        });
    }

    [HttpPut("{id:int}/reject")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> RejectBooking(int id)
    {
        var result = await _bookingService.RejectBookingAsync(id);

        if (!result)
        {
            return BadRequest(new ApiErrorResponse
            {
                StatusCode = StatusCodes.Status400BadRequest,
                Message = "Booking not found or is no longer pending."
            });
        }

        await LogBookingActivityAsync(
    "Booking Rejected",
    $"Booking #{id} was rejected.",
    id);

        return Ok(new
        {
            message = "Booking rejected successfully.",
            status = "Rejected"
        });
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetBookingById(int id)
    {
        var userId = GetCurrentUserId();
        var isAdmin = User.IsInRole("Admin");

        var booking = await _bookingService.GetBookingByIdAsync(
            id, userId, isAdmin);

        if (booking == null)
            return NotFound(new ApiErrorResponse
            {
                StatusCode = StatusCodes.Status404NotFound,
                Message = "Booking not found."
            });

        return Ok(booking);
    }

   [HttpPost("{id:int}/cancel")]
public async Task<IActionResult> CancelBooking(
    int id,
    CancelBookingDto dto)
{
    var userId = GetCurrentUserId();
    var isAdmin = User.IsInRole("Admin");

    var result = await _bookingService.CancelBookingAsync(
        id, userId, isAdmin, dto.CancellationReason);

    if (!result)
    {
        return NotFound(new ApiErrorResponse
        {
            StatusCode = StatusCodes.Status404NotFound,
            Message = "Booking not found or cannot be cancelled."
        });
    }

    await LogBookingActivityAsync(
        "Booking Cancelled",
        $"Booking #{id} was cancelled. Reason: {dto.CancellationReason}",
        id);

    return Ok(new
    {
        message = "Booking cancelled successfully."
    });
}
}
