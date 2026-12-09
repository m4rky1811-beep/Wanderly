using Moq;
using TravelManagementAPI.DTOs.Reviews;
using TravelManagementAPI.Interfaces;
using TravelManagementAPI.Models;
using TravelManagementAPI.Services;

namespace Wanderly.Tests;

public class PackageReviewServiceTests
{
    private readonly Mock<IPackageReviewRepository> _reviews = new();
    private readonly Mock<IBookingRepository> _bookings = new();
    private readonly PackageReviewService _service;

    public PackageReviewServiceTests() => _service = new PackageReviewService(_reviews.Object, _bookings.Object);

    [Fact]
    public async Task CreateAsync_SecondReviewForBooking_ThrowsInvalidOperationException()
    {
        const int bookingId = 35;
        var booking = new Booking
        {
            Id = bookingId,
            UserId = 7,
            Status = "Confirmed",
            TravelDate = DateTime.UtcNow.Date.AddDays(-30),
            TourPackage = new TourPackage { DurationDays = 3 }
        };
        _bookings.Setup(r => r.GetByIdAsync(bookingId)).ReturnsAsync(booking);
        _reviews.Setup(r => r.GetByBookingIdAsync(bookingId)).ReturnsAsync(new PackageReview { BookingId = bookingId });

        var exception = await Assert.ThrowsAsync<InvalidOperationException>(() =>
            _service.CreateAsync(7, bookingId, new CreatePackageReviewDto { Rating = 5, Comment = "Great trip" }));

        Assert.Contains("already reviewed", exception.Message, StringComparison.OrdinalIgnoreCase);
        _reviews.Verify(r => r.AddAsync(It.IsAny<PackageReview>()), Times.Never);
    }

    [Fact]
    public async Task CreateAsync_ValidReview_AddsReviewAndReturnsReviewerName()
    {
        const int bookingId = 36;
        var booking = new Booking
        {
            Id = bookingId,
            UserId = 7,
            Status = "Confirmed",
            TravelDate = DateTime.UtcNow.Date.AddDays(-30),
            TourPackage = new TourPackage { DurationDays = 3 },
            User = new User { Name = "Alex" }
        };
        _bookings.Setup(r => r.GetByIdAsync(bookingId)).ReturnsAsync(booking);
        _reviews.Setup(r => r.GetByBookingIdAsync(bookingId)).ReturnsAsync((PackageReview?)null);

        var result = await _service.CreateAsync(7, bookingId,
            new CreatePackageReviewDto { Rating = 4, Comment = "  Lovely trip  " });

        Assert.Equal("Alex", result.ReviewerName);
        Assert.Equal("Lovely trip", result.Comment);
        _reviews.Verify(r => r.AddAsync(It.Is<PackageReview>(review =>
            review.BookingId == bookingId && review.Rating == 4 && review.Comment == "Lovely trip")), Times.Once);
    }
}
