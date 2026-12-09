using TravelManagementAPI.DTOs.Reviews;
using TravelManagementAPI.Interfaces;
using TravelManagementAPI.Models;

namespace TravelManagementAPI.Services;

public class PackageReviewService : IPackageReviewService
{
    private const int DisplayedReviewCount = 20;
    private readonly IPackageReviewRepository _reviewRepository;
    private readonly IBookingRepository _bookingRepository;

    public PackageReviewService(
        IPackageReviewRepository reviewRepository,
        IBookingRepository bookingRepository)
    {
        _reviewRepository = reviewRepository;
        _bookingRepository = bookingRepository;
    }

    public async Task<PackageReviewSummaryDto> GetPackageReviewsAsync(
        int packageId)
    {
        if (!await _reviewRepository.PackageExistsAsync(packageId))
        {
            throw new KeyNotFoundException("Tour package not found.");
        }

        var count = await _reviewRepository.CountForPackageAsync(packageId);
        var average = await _reviewRepository.AverageRatingForPackageAsync(packageId);
        var reviews = await _reviewRepository.GetLatestForPackageAsync(
            packageId,
            DisplayedReviewCount);

        return new PackageReviewSummaryDto
        {
            AverageRating = average ?? 0,
            ReviewCount = count,
            Reviews = reviews.Select(MapToDto).ToList()
        };
    }

    public async Task<PackageReviewResponseDto> CreateAsync(
        int userId,
        int bookingId,
        CreatePackageReviewDto dto)
    {
        var booking = await _bookingRepository.GetByIdAsync(bookingId);
        if (booking == null || booking.UserId != userId)
        {
            throw new KeyNotFoundException("Booking not found.");
        }

        if (booking.Status != "Confirmed")
        {
            throw new InvalidOperationException(
                "Only approved bookings can be reviewed.");
        }

        var tripEndDate = booking.TravelDate.Date
            .AddDays(booking.TourPackage.DurationDays);
        if (tripEndDate >= DateTime.UtcNow.Date)
        {
            throw new InvalidOperationException(
                "You can review this trip after its travel dates have passed.");
        }

        if (string.IsNullOrWhiteSpace(dto.Comment))
        {
            throw new ArgumentException("Please write a comment for your review.");
        }

        if (await _reviewRepository.GetByBookingIdAsync(bookingId) != null)
        {
            throw new InvalidOperationException(
                "You have already reviewed this trip.");
        }

        var review = new PackageReview
        {
            BookingId = bookingId,
            Rating = dto.Rating,
            Comment = dto.Comment.Trim(),
            CreatedAt = DateTime.UtcNow
        };

        await _reviewRepository.AddAsync(review);
        review.Booking = booking;
        return MapToDto(review);
    }

    private static PackageReviewResponseDto MapToDto(PackageReview review) =>
        new()
        {
            Id = review.Id,
            BookingId = review.BookingId,
            ReviewerName = review.Booking.User.Name,
            Rating = review.Rating,
            Comment = review.Comment,
            CreatedAt = review.CreatedAt
        };
}
