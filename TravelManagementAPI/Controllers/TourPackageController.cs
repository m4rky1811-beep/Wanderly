
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TravelManagementAPI.DTOs;
using TravelManagementAPI.Interfaces;

namespace TravelManagementAPI.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class TourPackageController : ControllerBase
{
    private readonly ITourPackageService _service;
    private readonly IActivityLogService _activityLogService;
    private readonly ILogger<TourPackageController> _logger;

    public TourPackageController(
        ITourPackageService service,
        IActivityLogService activityLogService,
        ILogger<TourPackageController> logger)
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

    // GET: api/TourPackage
    [AllowAnonymous]
    [HttpGet]
    public async Task<IActionResult> GetAllPackages(
        [FromQuery] TourPackageQueryDto query)
    {
        var packages = await _service.GetAllAsync(query);

        var response = new PagedResponseDto<TourPackageResponseDto>
        {
            TotalCount = packages.TotalCount,
            PageNumber = packages.PageNumber,
            PageSize = packages.PageSize,
            TotalPages = packages.TotalPages,
            Data = packages.Data.Select(p => new TourPackageResponseDto
            {
                Id = p.Id,
                PackageName = p.PackageName,
                Price = p.Price,
                DurationDays = p.DurationDays,
                DestinationId = p.DestinationId,
                DestinationName = p.Destination?.Name,
                ImageUrl = p.ImageUrl
            }).ToList()
        };

        return Ok(response);
    }

    // GET: api/TourPackage/{id}
    [AllowAnonymous]
    [HttpGet("{id}")]
    public async Task<IActionResult> GetPackageById(int id)
    {
        var package = await _service.GetByIdAsync(id);

        if (package == null)
            return NotFound(new ApiErrorResponse
            {
                StatusCode = StatusCodes.Status404NotFound,
                Message = "Tour package not found."
            });

        var response = new TourPackageResponseDto
        {
            Id = package.Id,
            PackageName = package.PackageName,
            Price = package.Price,
            DurationDays = package.DurationDays,
            DestinationId = package.DestinationId,
            DestinationName = package.Destination?.Name,
            ImageUrl = package.ImageUrl
        };

        return Ok(response);
    }

    // POST: api/TourPackage
    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<IActionResult> CreatePackage(
        CreateTourPackageDto dto)
    {
        var package = await _service.CreateAsync(dto);

        await LogAdminActivityAsync(
            "Package Created",
            $"Created tour package '{package.PackageName}' (ID: {package.Id})."
        );

        var response = new TourPackageResponseDto
        {
            Id = package.Id,
            PackageName = package.PackageName,
            Price = package.Price,
            DurationDays = package.DurationDays,
            DestinationId = package.DestinationId,
            DestinationName = package.Destination?.Name,
            ImageUrl = package.ImageUrl
        };

        return CreatedAtAction(
            nameof(GetPackageById),
            new { id = package.Id },
            response
        );
    }

    // PUT: api/TourPackage/{id}
    [Authorize(Roles = "Admin")]
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdatePackage(
        int id, UpdateTourPackageDto dto)
    {
        var package = await _service.UpdateAsync(id, dto);

        if (package == null)
            return NotFound(new ApiErrorResponse
            {
                StatusCode = StatusCodes.Status404NotFound,
                Message = "Tour package not found."
            });

        await LogAdminActivityAsync(
            "Package Updated",
            $"Updated tour package '{package.PackageName}' (ID: {package.Id})."
        );

        var response = new TourPackageResponseDto
        {
            Id = package.Id,
            PackageName = package.PackageName,
            Price = package.Price,
            DurationDays = package.DurationDays,
            DestinationId = package.DestinationId,
            DestinationName = package.Destination?.Name,
            ImageUrl = package.ImageUrl
        };

        return Ok(response);
    }

    // DELETE: api/TourPackage/{id}
    [Authorize(Roles = "Admin")]
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeletePackage(int id)
    {
        var deleted = await _service.DeleteAsync(id);

        if (!deleted)
            return NotFound(new ApiErrorResponse
            {
                StatusCode = StatusCodes.Status404NotFound,
                Message = "Tour package not found."
            });

        await LogAdminActivityAsync(
            "Package Deleted",
            $"Deleted tour package with ID {id}."
        );

        return Ok("Tour package deleted successfully");
    }
}
