
using TravelManagementAPI.DTOs.Bookings;
using TravelManagementAPI.DTOs;

namespace TravelManagementAPI.Interfaces;

public interface IBookingService
{
    Task<BookingResponseDto> CreateBookingAsync(
        int userId,
        CreateBookingDto dto
    );

    Task<List<BookingResponseDto>> GetMyBookingsAsync(int userId);

    Task<List<BookingResponseDto>> GetAllBookingsAsync();

    Task<BookingResponseDto?> GetBookingByIdAsync(
        int bookingId,
        int userId,
        bool isAdmin
    );

  Task<bool> CancelBookingAsync(
    int bookingId,
    int userId,
    bool isAdmin,
    string cancellationReason
);
    Task<List<BookingResponseDto>> GetPendingBookingsAsync();

Task<bool> ApproveBookingAsync(int bookingId);

Task<bool> RejectBookingAsync(int bookingId);

Task<PagedResponseDto<BookingResponseDto>> GetPagedBookingsAsync(
    BookingQueryDto query);
}
