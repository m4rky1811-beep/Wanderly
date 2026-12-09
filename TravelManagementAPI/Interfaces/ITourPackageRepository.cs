
using TravelManagementAPI.DTOs;
using TravelManagementAPI.Models;

namespace TravelManagementAPI.Interfaces;

public interface ITourPackageRepository
{
    Task<PagedResponseDto<TourPackage>> GetPagedAsync(
        TourPackageQueryDto query);

    Task<TourPackage?> GetByIdAsync(int id);

    Task<TourPackage> CreateAsync(TourPackage package);

    Task UpdateAsync(TourPackage package);

    Task DeleteAsync(TourPackage package);
}
