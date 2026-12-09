
using CloudinaryDotNet;
using CloudinaryDotNet.Actions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TravelManagementAPI.Data;
using TravelManagementAPI.DTOs;

namespace TravelManagementAPI.Controllers;

[Authorize(Roles = "Admin")]
[ApiController]
[Route("api/[controller]")]
public class ImageUploadController : ControllerBase
{
    private readonly Cloudinary _cloudinary;
    private readonly ILogger<ImageUploadController> _logger;
    private readonly ApplicationDbContext _context;
    private readonly IConfiguration _configuration;

    private const string PackageImageFolder = "travel-management/packages";

    private const long MaxFileSize = 5 * 1024 * 1024;

    public ImageUploadController(
        Cloudinary cloudinary,
        ILogger<ImageUploadController> logger,
        ApplicationDbContext context,
        IConfiguration configuration)
    {
        _cloudinary = cloudinary;
        _logger = logger;
        _context = context;
        _configuration = configuration;
    }

    [HttpPost]
    [RequestSizeLimit(MaxFileSize)]
    public async Task<IActionResult> UploadImage(
        IFormFile file,
        CancellationToken cancellationToken)
    {
        if (file == null || file.Length == 0)
            return BadRequest(CreateError(
                StatusCodes.Status400BadRequest,
                "Please select an image."));

        if (file.Length > MaxFileSize)
            return BadRequest(CreateError(
                StatusCodes.Status400BadRequest,
                "Image size cannot exceed 5 MB."));

        await using var stream = new MemoryStream();
        await file.CopyToAsync(stream, cancellationToken);

        var imageFormat = DetectImageFormat(
            stream.GetBuffer(),
            checked((int)stream.Length));

        if (imageFormat == null)
        {
            return BadRequest(CreateError(
                StatusCodes.Status400BadRequest,
                "Upload a valid JPG, PNG or WebP image."));
        }

        stream.Position = 0;
        var fileName = Path.GetFileNameWithoutExtension(file.FileName);
        if (string.IsNullOrWhiteSpace(fileName))
        {
            fileName = "package-image";
        }

        var uploadParams = new ImageUploadParams
        {
            File = new FileDescription(fileName + imageFormat, stream),
            Folder = PackageImageFolder,
            PublicId = Guid.NewGuid().ToString("N"),
            Overwrite = false
        };

        try
        {
            var result = await _cloudinary.UploadAsync(
                uploadParams,
                cancellationToken
            );

            if (result.Error != null)
            {
                _logger.LogError(
                    "Cloudinary upload failed: {Error}",
                    result.Error.Message
                );

                return StatusCode(StatusCodes.Status502BadGateway, CreateError(
                    StatusCodes.Status502BadGateway,
                    "Image upload failed. Please try again."));
            }

            return Ok(new
            {
                imageUrl = result.SecureUrl?.ToString()
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unexpected error during image upload.");

            return StatusCode(StatusCodes.Status502BadGateway, CreateError(
                StatusCodes.Status502BadGateway,
                "Unable to upload image right now."));
        }
    }

    [HttpDelete]
    public async Task<IActionResult> DeletePackageImage(
        DeletePackageImageDto dto,
        CancellationToken cancellationToken)
    {
        var publicId = GetPackageImagePublicId(dto.ImageUrl);
        if (publicId == null)
        {
            return BadRequest(CreateError(
                StatusCodes.Status400BadRequest,
                "Only package images uploaded to Wanderly can be deleted."));
        }

        var isStillUsed = await _context.TourPackages
            .AnyAsync(package => package.ImageUrl == dto.ImageUrl, cancellationToken);

        if (isStillUsed)
        {
            return Conflict(CreateError(
                StatusCodes.Status409Conflict,
                "This image is still assigned to a tour package."));
        }

        try
        {
            var result = await _cloudinary.DestroyAsync(
                new DeletionParams(publicId));

            if (result.Error != null)
            {
                _logger.LogWarning(
                    "Cloudinary image deletion failed for {PublicId}: {Error}",
                    publicId,
                    result.Error.Message);

                return StatusCode(StatusCodes.Status502BadGateway, CreateError(
                    StatusCodes.Status502BadGateway,
                    "The old image could not be removed from storage."));
            }

            return NoContent();
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Unexpected error while deleting a package image.");
            return StatusCode(StatusCodes.Status502BadGateway, CreateError(
                StatusCodes.Status502BadGateway,
                "The old image could not be removed from storage."));
        }
    }

    private static ApiErrorResponse CreateError(int statusCode, string message)
    {
        return new ApiErrorResponse
        {
            StatusCode = statusCode,
            Message = message
        };
    }

    private static string? DetectImageFormat(byte[] bytes, int length)
    {
        if (length >= 3 && bytes[0] == 0xFF && bytes[1] == 0xD8 && bytes[2] == 0xFF)
        {
            return ".jpg";
        }

        if (length >= 8 && bytes.AsSpan(0, 8).SequenceEqual(
                new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A }))
        {
            return ".png";
        }

        if (length >= 12 &&
            bytes.AsSpan(0, 4).SequenceEqual("RIFF"u8) &&
            bytes.AsSpan(8, 4).SequenceEqual("WEBP"u8))
        {
            return ".webp";
        }

        return null;
    }

    private string? GetPackageImagePublicId(string imageUrl)
    {
        var cloudName = _configuration["Cloudinary:CloudName"];
        if (string.IsNullOrWhiteSpace(cloudName) ||
            !Uri.TryCreate(imageUrl, UriKind.Absolute, out var uri) ||
            !string.Equals(uri.Scheme, Uri.UriSchemeHttps, StringComparison.OrdinalIgnoreCase) ||
            !string.Equals(uri.Host, "res.cloudinary.com", StringComparison.OrdinalIgnoreCase))
        {
            return null;
        }

        var segments = uri.AbsolutePath
            .Split('/', StringSplitOptions.RemoveEmptyEntries)
            .Select(Uri.UnescapeDataString)
            .ToArray();

        if (segments.Length < 5 ||
            !string.Equals(segments[0], cloudName, StringComparison.Ordinal) ||
            segments[1] != "image" ||
            segments[2] != "upload")
        {
            return null;
        }

        var assetSegments = segments.Skip(3).ToList();
        if (assetSegments[0].Length > 1 &&
            assetSegments[0][0] == 'v' &&
            assetSegments[0][1..].All(char.IsDigit))
        {
            assetSegments.RemoveAt(0);
        }

        if (assetSegments.Count == 0)
        {
            return null;
        }

        var fileName = assetSegments[^1];
        var extensionIndex = fileName.LastIndexOf('.');
        if (extensionIndex > 0)
        {
            assetSegments[^1] = fileName[..extensionIndex];
        }

        var publicId = string.Join('/', assetSegments);
        return publicId.StartsWith(PackageImageFolder + "/", StringComparison.Ordinal)
            ? publicId
            : null;
    }
}
