
using TravelManagementAPI.DTOs;
using TravelManagementAPI.Models;

namespace TravelManagementAPI.Interfaces;

public interface ITourPackageService
{
    Task<PagedResponseDto<TourPackage>> GetAllAsync(
        TourPackageQueryDto query);

    Task<TourPackage?> GetByIdAsync(int id);

    Task<TourPackage> CreateAsync(CreateTourPackageDto dto);

    Task<TourPackage?> UpdateAsync(int id, UpdateTourPackageDto dto);

    Task<bool> DeleteAsync(int id);
}
