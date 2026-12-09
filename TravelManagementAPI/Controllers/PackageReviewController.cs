using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TravelManagementAPI.DTOs;
using TravelManagementAPI.DTOs.Reviews;
using TravelManagementAPI.Interfaces;

namespace TravelManagementAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class PackageReviewController : ControllerBase
{
    private readonly IPackageReviewService _reviewService;
    private readonly IReviewSummaryService _reviewSummaryService;

    public PackageReviewController(
        IPackageReviewService reviewService,
        IReviewSummaryService reviewSummaryService)
    {
        _reviewService = reviewService;
        _reviewSummaryService = reviewSummaryService;
    }

    [AllowAnonymous]
    [HttpGet("package/{packageId:int}")]
    public async Task<IActionResult> GetPackageReviews(int packageId)
    {
        var reviews = await _reviewService.GetPackageReviewsAsync(packageId);
        return Ok(reviews);
    }

    [HttpPost("booking/{bookingId:int}")]
    public async Task<IActionResult> CreateReview(
        int bookingId,
        CreatePackageReviewDto dto)
    {
        var userIdValue = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(userIdValue, out var userId))
        {
            return Unauthorized(new ApiErrorResponse
            {
                StatusCode = StatusCodes.Status401Unauthorized,
                Message = "Invalid user identity."
            });
        }

        try
        {
            var review = await _reviewService.CreateAsync(userId, bookingId, dto);
            return Ok(review);
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new ApiErrorResponse
            {
                StatusCode = StatusCodes.Status400BadRequest,
                Message = exception.Message
            });
        }
        catch (InvalidOperationException exception)
        {
            return Conflict(new ApiErrorResponse
            {
                StatusCode = StatusCodes.Status409Conflict,
                Message = exception.Message
            });
        }
    }
    [HttpGet("package/{packageId:int}/summary")]
    [AllowAnonymous]
    public async Task<ActionResult<ReviewSummaryDto>> GetReviewSummary(
        int packageId,
        CancellationToken cancellationToken)
    {
        ReviewSummaryDto? summary;
        try
        {
            summary = await _reviewSummaryService
                .GetPackageReviewSummaryAsync(packageId, cancellationToken);
        }
        catch (InvalidOperationException exception)
        {
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new ApiErrorResponse
            {
                StatusCode = StatusCodes.Status503ServiceUnavailable,
                Message = exception.Message
            });
        }

        if (summary is null)
        {
            return NotFound(new ApiErrorResponse
            {
                StatusCode = StatusCodes.Status404NotFound,
                Message = "No reviews are available to summarize yet."
            });
        }

        return Ok(summary);
    }
}
