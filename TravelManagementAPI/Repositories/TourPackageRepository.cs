
using Microsoft.EntityFrameworkCore;
using TravelManagementAPI.Data;
using TravelManagementAPI.DTOs;
using TravelManagementAPI.Interfaces;
using TravelManagementAPI.Models;

namespace TravelManagementAPI.Repositories;

public class TourPackageRepository : ITourPackageRepository
{
    private readonly ApplicationDbContext _context;

    public TourPackageRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<PagedResponseDto<TourPackage>> GetPagedAsync(
        TourPackageQueryDto query)
    {
        // Exclude soft-deleted packages
        IQueryable<TourPackage> packages = _context.TourPackages
            .Where(p => !p.IsDeleted);

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            packages = packages.Where(p =>
                p.PackageName.Contains(query.Search.Trim()));
        }

        if (query.DestinationId.HasValue)
        {
            packages = packages.Where(p =>
                p.DestinationId == query.DestinationId.Value);
        }

        if (query.MinPrice.HasValue)
        {
            packages = packages.Where(p =>
                p.Price >= query.MinPrice.Value);
        }

        if (query.MaxPrice.HasValue)
        {
            packages = packages.Where(p =>
                p.Price <= query.MaxPrice.Value);
        }

        var totalCount = await packages.CountAsync();

        var isDescending = query.SortOrder.Equals(
            "desc", StringComparison.OrdinalIgnoreCase);

        packages = query.SortBy.ToLowerInvariant() switch
        {
            "price" => isDescending
                ? packages.OrderByDescending(p => p.Price).ThenBy(p => p.Id)
                : packages.OrderBy(p => p.Price).ThenBy(p => p.Id),

            "duration" => isDescending
                ? packages.OrderByDescending(p => p.DurationDays).ThenBy(p => p.Id)
                : packages.OrderBy(p => p.DurationDays).ThenBy(p => p.Id),

            _ => isDescending
                ? packages.OrderByDescending(p => p.PackageName).ThenBy(p => p.Id)
                : packages.OrderBy(p => p.PackageName).ThenBy(p => p.Id)
        };

        var data = await packages
            .Include(p => p.Destination)
            .Skip((query.PageNumber - 1) * query.PageSize)
            .Take(query.PageSize)
            .ToListAsync();

        return new PagedResponseDto<TourPackage>
        {
            TotalCount = totalCount,
            PageNumber = query.PageNumber,
            PageSize = query.PageSize,
            TotalPages = (int)Math.Ceiling(
                totalCount / (double)query.PageSize),
            Data = data
        };
    }

    public async Task<TourPackage?> GetByIdAsync(int id)
    {
        return await _context.TourPackages
            .Where(p => !p.IsDeleted)
            .Include(p => p.Destination)
            .FirstOrDefaultAsync(p => p.Id == id);
    }

    public async Task<TourPackage> CreateAsync(TourPackage package)
    {
        _context.TourPackages.Add(package);
        await _context.SaveChangesAsync();

        return package;
    }

    public async Task UpdateAsync(TourPackage package)
    {
        await _context.SaveChangesAsync();
    }

    public async Task DeleteAsync(TourPackage package)
    {
        // Soft delete: preserve the package and its booking references
        package.IsDeleted = true;

        await _context.SaveChangesAsync();
    }
}
