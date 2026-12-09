
using TravelManagementAPI.Models;
using TravelManagementAPI.DTOs;
using TravelManagementAPI.DTOs.Bookings;

namespace TravelManagementAPI.Interfaces;

public interface IBookingRepository
{
    Task<TourPackage?> GetTourPackageByIdAsync(int id);

    Task<Booking> CreateAsync(Booking booking);

    Task<List<Booking>> GetByUserIdAsync(int userId);

    Task<List<Booking>> GetAllAsync();

    Task<List<Booking>> GetPendingAsync();

    Task<Booking?> GetByIdAsync(int id);

    Task UpdateAsync(Booking booking);

    Task<PagedResponseDto<BookingResponseDto>> GetPagedAsync(
    BookingQueryDto query);
}
