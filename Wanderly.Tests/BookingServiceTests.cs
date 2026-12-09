using Moq;
using TravelManagementAPI.DTOs.Bookings;
using TravelManagementAPI.Interfaces;
using TravelManagementAPI.Models;
using TravelManagementAPI.Services;

namespace Wanderly.Tests;

public class BookingServiceTests
{
    private readonly Mock<IBookingRepository> _repository = new();
    private readonly BookingService _service;

    public BookingServiceTests() => _service = new BookingService(_repository.Object);

    [Fact]
    public async Task CreateBookingAsync_ValidFutureDate_CalculatesTotalAndSavesPending()
    {
        var package = new TourPackage
        {
            Id = 17,
            PackageName = "Coastal Escape",
            Price = 1250m,
            Destination = new Destination { Name = "Goa" }
        };
        _repository.Setup(r => r.GetTourPackageByIdAsync(package.Id)).ReturnsAsync(package);
        _repository.Setup(r => r.CreateAsync(It.IsAny<Booking>()))
            .ReturnsAsync((Booking booking) => { booking.Id = 91; return booking; });
        var dto = new CreateBookingDto
        {
            TourPackageId = package.Id,
            TravelDate = DateTime.UtcNow.Date.AddDays(20),
            NumberOfPeople = 3
        };

        var result = await _service.CreateBookingAsync(8, dto);

        Assert.Equal(3750m, result.TotalAmount);
        Assert.Equal("Pending", result.Status);
        Assert.Equal(91, result.Id);
        _repository.Verify(r => r.CreateAsync(It.Is<Booking>(b =>
            b.UserId == 8 && b.TourPackageId == package.Id &&
            b.TotalAmount == 3750m && b.Status == "Pending")), Times.Once);
    }

    [Fact]
    public async Task CreateBookingAsync_PastTravelDate_ThrowsArgumentException()
    {
        var dto = new CreateBookingDto { TourPackageId = 2, TravelDate = DateTime.UtcNow.Date.AddDays(-1), NumberOfPeople = 1 };

        var exception = await Assert.ThrowsAsync<ArgumentException>(() => _service.CreateBookingAsync(4, dto));

        Assert.Contains("future", exception.Message, StringComparison.OrdinalIgnoreCase);
        _repository.Verify(r => r.GetTourPackageByIdAsync(It.IsAny<int>()), Times.Never);
        _repository.Verify(r => r.CreateAsync(It.IsAny<Booking>()), Times.Never);
    }

    [Fact]
    public async Task CancelBookingAsync_BelongsToAnotherUser_DoesNotCancel()
    {
        _repository.Setup(r => r.GetByIdAsync(22)).ReturnsAsync(new Booking
        {
            Id = 22, UserId = 100, Status = "Pending"
        });

        var cancelled = await _service.CancelBookingAsync(22, 200, false, "Plans changed");

        Assert.False(cancelled);
        _repository.Verify(r => r.UpdateAsync(It.IsAny<Booking>()), Times.Never);
    }

    [Fact]
    public async Task CreateBookingAsync_MissingPackage_ThrowsArgumentException()
    {
        _repository.Setup(r => r.GetTourPackageByIdAsync(404)).ReturnsAsync((TourPackage?)null);
        var dto = new CreateBookingDto { TourPackageId = 404, TravelDate = DateTime.UtcNow.Date.AddDays(1), NumberOfPeople = 1 };

        await Assert.ThrowsAsync<ArgumentException>(() => _service.CreateBookingAsync(4, dto));

        _repository.Verify(r => r.CreateAsync(It.IsAny<Booking>()), Times.Never);
    }
}
