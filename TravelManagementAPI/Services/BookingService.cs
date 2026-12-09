using TravelManagementAPI.DTOs;
using TravelManagementAPI.DTOs.Bookings;
using TravelManagementAPI.Interfaces;
using TravelManagementAPI.Models;

namespace TravelManagementAPI.Services;

public class BookingService : IBookingService
{
    private readonly IBookingRepository _repository;

    public BookingService(IBookingRepository repository)
    {
        _repository = repository;
    }

    // Create a new booking
    public async Task<BookingResponseDto> CreateBookingAsync(
        int userId,
        CreateBookingDto dto)
    {
        if (dto.TravelDate.Date <= DateTime.UtcNow.Date)
        {
            throw new ArgumentException(
                "Travel date must be in the future."
            );
        }

        var package = await _repository.GetTourPackageByIdAsync(
            dto.TourPackageId
        );

        if (package == null)
        {
            throw new ArgumentException(
                "Selected tour package does not exist."
            );
        }

        var totalAmount = package.Price * dto.NumberOfPeople;

        var booking = new Booking
        {
            UserId = userId,
            TourPackageId = package.Id,
            TravelDate = dto.TravelDate,
            NumberOfPeople = dto.NumberOfPeople,
            TotalAmount = totalAmount,
            BookingDate = DateTime.UtcNow,
            Status = "Pending"
        };

        var createdBooking = await _repository.CreateAsync(booking);

        return new BookingResponseDto
        {
            Id = createdBooking.Id,
            TourPackageId = package.Id,
            PackageName = package.PackageName,
            DestinationName = package.Destination?.Name ?? string.Empty,
            TravelDate = createdBooking.TravelDate,
            NumberOfPeople = createdBooking.NumberOfPeople,
            TotalAmount = createdBooking.TotalAmount,
            BookingDate = createdBooking.BookingDate,
            Status = createdBooking.Status
        };
    }

    // Get bookings belonging to logged-in customer
    public async Task<List<BookingResponseDto>> GetMyBookingsAsync(
        int userId)
    {
        var bookings = await _repository.GetByUserIdAsync(userId);

        return bookings.Select(MapToDto).ToList();
    }

    // Admin: get all bookings
    public async Task<List<BookingResponseDto>> GetAllBookingsAsync()
    {
        var bookings = await _repository.GetAllAsync();

        return bookings.Select(MapToDto).ToList();
    }

// Admin: get filtered and paginated bookings
public async Task<PagedResponseDto<BookingResponseDto>>
    GetPagedBookingsAsync(BookingQueryDto query)
{
    // Validate booking status
    if (!string.IsNullOrWhiteSpace(query.Status))
    {
        var allowedStatuses = new[]
        {
            "Pending",
            "Confirmed",
            "Rejected",
            "Cancelled"
        };

        var status = allowedStatuses.FirstOrDefault(s =>
            string.Equals(
                s,
                query.Status.Trim(),
                StringComparison.OrdinalIgnoreCase));

        if (status == null)
        {
            throw new ArgumentException(
                "Invalid booking status.");
        }

        query.Status = status;
    }

    return await _repository.GetPagedAsync(query);
}


    // Admin: get only pending bookings
    public async Task<List<BookingResponseDto>> GetPendingBookingsAsync()
    {
        var bookings = await _repository.GetPendingAsync();

        return bookings.Select(MapToDto).ToList();
    }

    // Admin: approve a pending booking
    public async Task<bool> ApproveBookingAsync(int bookingId)
    {
        var booking = await _repository.GetByIdAsync(bookingId);

        if (booking == null || booking.Status != "Pending")
            return false;

        booking.Status = "Confirmed";

        await _repository.UpdateAsync(booking);

        return true;
    }

    // Admin: reject a pending booking
    public async Task<bool> RejectBookingAsync(int bookingId)
    {
        var booking = await _repository.GetByIdAsync(bookingId);

        if (booking == null || booking.Status != "Pending")
            return false;

        booking.Status = "Rejected";

        await _repository.UpdateAsync(booking);

        return true;
    }

    // Get one booking, checking ownership
    public async Task<BookingResponseDto?> GetBookingByIdAsync(
        int bookingId,
        int userId,
        bool isAdmin)
    {
        var booking = await _repository.GetByIdAsync(bookingId);

        if (booking == null)
            return null;

        if (!isAdmin && booking.UserId != userId)
            return null;

        return MapToDto(booking);
    }

    // Cancel a booking
  public async Task<bool> CancelBookingAsync(
    int bookingId,
    int userId,
    bool isAdmin,
    string cancellationReason)
{
    if (string.IsNullOrWhiteSpace(cancellationReason))
    {
        throw new ArgumentException(
            "Cancellation reason is required.");
    }

    if (cancellationReason.Length > 500)
    {
        throw new ArgumentException(
            "Cancellation reason cannot exceed 500 characters.");
    }

    var booking = await _repository.GetByIdAsync(bookingId);
    if (booking == null)
        return false;

    if (!isAdmin && booking.UserId != userId)
        return false;

    if (booking.Status != "Pending" &&
    booking.Status != "Confirmed")
{
    return false;
}
    booking.Status = "Cancelled";
    booking.CancellationReason = cancellationReason.Trim();

    await _repository.UpdateAsync(booking);

    return true;
}
    // Convert database entity into response DTO
   private static BookingResponseDto MapToDto(Booking booking)
{
    return new BookingResponseDto
    {
        Id = booking.Id,
        TourPackageId = booking.TourPackageId,
        PackageName = booking.TourPackage.PackageName,
        DestinationName =
            booking.TourPackage.Destination?.Name ?? string.Empty,
        TravelDate = booking.TravelDate,
        NumberOfPeople = booking.NumberOfPeople,
        TotalAmount = booking.TotalAmount,
        BookingDate = booking.BookingDate,
        Status = booking.Status,
        CustomerName = booking.User?.Name,
        CustomerEmail = booking.User?.Email,
        CancellationReason = booking.CancellationReason,
        HasReview = booking.Review != null,
        CanReview = booking.Review == null &&
            booking.Status == "Confirmed" &&
            booking.TravelDate.Date.AddDays(booking.TourPackage.DurationDays) < DateTime.UtcNow.Date
    };
}
}
