
using Microsoft.EntityFrameworkCore;
using TravelManagementAPI.Data;
using TravelManagementAPI.Interfaces;
using TravelManagementAPI.Models;
using TravelManagementAPI.DTOs;
using TravelManagementAPI.DTOs.Bookings;

namespace TravelManagementAPI.Repositories;

public class BookingRepository : IBookingRepository
{
    private readonly ApplicationDbContext _context;

    public BookingRepository(ApplicationDbContext context)
    {
        _context = context;
    }

   public async Task<TourPackage?> GetTourPackageByIdAsync(int id)
{
    return await _context.TourPackages
        .Include(p => p.Destination)
        .FirstOrDefaultAsync(p => p.Id == id);
}

    public async Task<Booking> CreateAsync(Booking booking)
    {
        await _context.Bookings.AddAsync(booking);

        await _context.SaveChangesAsync();

        return booking;
    }

    public async Task<List<Booking>> GetByUserIdAsync(int userId)
    {
        return await _context.Bookings
            .Include(b => b.TourPackage)
                .ThenInclude(p => p.Destination)
            .Include(b => b.Review)
            .Where(b => b.UserId == userId)
            .OrderByDescending(b => b.BookingDate)
            .ToListAsync();
    }

    public async Task<List<Booking>> GetAllAsync()
    {
        return await _context.Bookings
            .Include(b => b.User)
            .Include(b => b.TourPackage)
                .ThenInclude(p => p.Destination)
            .OrderByDescending(b => b.BookingDate)
            .ToListAsync();
    }
    public async Task<List<Booking>> GetPendingAsync()
{
    return await _context.Bookings
        .Include(b => b.User)
        .Include(b => b.TourPackage)
            .ThenInclude(p => p.Destination)
        .Where(b => b.Status == "Pending")
        .OrderByDescending(b => b.BookingDate)
        .ToListAsync();
}

public async Task<PagedResponseDto<BookingResponseDto>> GetPagedAsync(
    BookingQueryDto query)
{
    var bookings = _context.Bookings
        .Include(b => b.User)
        .Include(b => b.TourPackage)
            .ThenInclude(p => p.Destination)
        .AsQueryable();

    // Filter by booking status
    if (!string.IsNullOrWhiteSpace(query.Status))
    {
        bookings = bookings.Where(b =>
            b.Status == query.Status.Trim());
    }

    // Search by customer name or email
    if (!string.IsNullOrWhiteSpace(query.Search))
    {
        var search = query.Search.Trim();

        bookings = bookings.Where(b =>
            b.User.Name.Contains(search) ||
            b.User.Email.Contains(search));
    }

    // Filter by travel date
    if (query.TravelDate.HasValue)
    {
        var date = query.TravelDate.Value.Date;

        bookings = bookings.Where(b =>
            b.TravelDate >= date &&
            b.TravelDate < date.AddDays(1));
    }

    // Get total records before pagination
    var totalCount = await bookings.CountAsync();

    // Apply pagination
    var data = await bookings
        .OrderByDescending(b => b.BookingDate)
        .Skip((query.PageNumber - 1) * query.PageSize)
        .Take(query.PageSize)
        .Select(b => new BookingResponseDto
        {
            Id = b.Id,
            TourPackageId = b.TourPackageId,
            PackageName = b.TourPackage.PackageName,
            DestinationName = b.TourPackage.Destination.Name,
            TravelDate = b.TravelDate,
            NumberOfPeople = b.NumberOfPeople,
            TotalAmount = b.TotalAmount,
            BookingDate = b.BookingDate,
            Status = b.Status,
            CancellationReason = b.CancellationReason,
            CustomerName = b.User.Name,
            CustomerEmail = b.User.Email
        })
        .ToListAsync();

    return new PagedResponseDto<BookingResponseDto>
    {
        TotalCount = totalCount,
        PageNumber = query.PageNumber,
        PageSize = query.PageSize,
        TotalPages = (int)Math.Ceiling(
            totalCount / (double)query.PageSize),
        Data = data
    };
}

    public async Task<Booking?> GetByIdAsync(int id)
    {
        return await _context.Bookings
            .Include(b => b.User)
            .Include(b => b.TourPackage)
                .ThenInclude(p => p.Destination)
            .FirstOrDefaultAsync(b => b.Id == id);
    }

    public async Task UpdateAsync(Booking booking)
    {
        _context.Bookings.Update(booking);

        await _context.SaveChangesAsync();
    }
}
