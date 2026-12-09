using Microsoft.Extensions.AI;
using Microsoft.Extensions.Logging;
using Moq;
using TravelManagementAPI.DTOs;
using TravelManagementAPI.DTOs.Bookings;
using TravelManagementAPI.Interfaces;
using TravelManagementAPI.Models;
using TravelManagementAPI.Services;

namespace Wanderly.Tests;

public class TravelAgentServiceTests
{
    private readonly Mock<ITourPackageService> _packages = new();
    private readonly Mock<IBookingService> _bookings = new();
    private readonly Mock<ILogger<TravelAgentService>> _logger = new();
    private readonly Mock<IChatClient> _chat = new();

    [Fact]
    public async Task ChatAsync_CreateBooking_MatchesPackageAndDestinationIgnoringCaseAndWhitespace()
    {
        SetupCreateBookingToolCall();
        var package = NewPackage();
        _packages.Setup(s => s.GetAllAsync(It.IsAny<TourPackageQueryDto>()))
            .ReturnsAsync(new PagedResponseDto<TourPackage> { Data = [package] });
        _bookings.Setup(s => s.CreateBookingAsync(42, It.IsAny<CreateBookingDto>()))
            .ReturnsAsync(new BookingResponseDto
            {
                Id = 19, PackageName = package.PackageName, TotalAmount = 800m, Status = "Pending"
            });
        var service = CreateService();

        var result = await service.ChatAsync(42, BookingHistory());

        Assert.Contains("Booking request created successfully", result);
        Assert.Contains("#19", result);
        _bookings.Verify(s => s.CreateBookingAsync(42, It.Is<CreateBookingDto>(dto =>
            dto.TourPackageId == package.Id && dto.NumberOfPeople == 2)), Times.Once);
    }

    [Fact]
    public async Task ChatAsync_CreateBookingUnexpectedException_LogsAndReturnsSanitizedMessage()
    {
        SetupCreateBookingToolCall();
        var package = NewPackage();
        _packages.Setup(s => s.GetAllAsync(It.IsAny<TourPackageQueryDto>()))
            .ReturnsAsync(new PagedResponseDto<TourPackage> { Data = [package] });
        var rawMessage = "database password and internal details";
        var failure = new InvalidOperationException(rawMessage);
        _bookings.Setup(s => s.CreateBookingAsync(42, It.IsAny<CreateBookingDto>()))
            .ThrowsAsync(failure);
        var service = CreateService();

        var result = await service.ChatAsync(42, BookingHistory());

        Assert.Equal("Could not complete the booking right now. Please try again.", result);
        Assert.DoesNotContain(rawMessage, result);
        _logger.Verify(logger => logger.Log(
            LogLevel.Error,
            It.IsAny<EventId>(),
            It.IsAny<It.IsAnyType>(),
            failure,
            It.IsAny<Func<It.IsAnyType, Exception?, string>>()), Times.Once);
    }

    private TravelAgentService CreateService() => new(
        _packages.Object, _bookings.Object, _logger.Object, _chat.Object);

    private void SetupCreateBookingToolCall()
    {
        var functionCall = new FunctionCallContent("call-1", "create_booking",
            new Dictionary<string, object?>
            {
                ["packageName"] = "  SUNSET BEACH  ",
                ["destinationName"] = "  gOa ",
                ["travelDate"] = DateTime.UtcNow.Date.AddDays(14).ToString("yyyy-MM-dd"),
                ["numberOfPeople"] = 2
            });
        var response = new ChatResponse(new ChatMessage(ChatRole.Assistant, [functionCall]));
        _chat.Setup(c => c.GetResponseAsync(
                It.IsAny<IEnumerable<ChatMessage>>(), It.IsAny<ChatOptions>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(response);
    }

    private static TourPackage NewPackage() => new()
    {
        Id = 73,
        PackageName = "Sunset Beach",
        Price = 400m,
        Destination = new Destination { Name = "Goa" }
    };

    private static List<AgentMessageDto> BookingHistory() =>
    [
        new("user", "Please book this package for two people"),
        new("assistant", "Sunset Beach in Goa for two travelers on the selected date will cost ₹800. Please confirm."),
        new("user", "Confirmed")
    ];
}
