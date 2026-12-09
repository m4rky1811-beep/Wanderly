
using Microsoft.Extensions.Logging;
using TravelManagementAPI.DTOs;
using TravelManagementAPI.Interfaces;
using TravelManagementAPI.Models;

namespace TravelManagementAPI.Services;

public class TourPackageService : ITourPackageService
{
    private readonly ITourPackageRepository _repository;
    private readonly IDestinationRepository _destinationRepository;
    private readonly ILogger<TourPackageService> _logger;

    public TourPackageService(
        ITourPackageRepository repository,
        IDestinationRepository destinationRepository,
        ILogger<TourPackageService> logger)
    {
        _repository = repository;
        _destinationRepository = destinationRepository;
        _logger = logger;
    }

    public async Task<PagedResponseDto<TourPackage>> GetAllAsync(
        TourPackageQueryDto query)
    {
        query.SortBy = string.IsNullOrWhiteSpace(query.SortBy)
            ? "name"
            : query.SortBy.Trim().ToLowerInvariant();

        query.SortOrder = string.IsNullOrWhiteSpace(query.SortOrder)
            ? "asc"
            : query.SortOrder.Trim().ToLowerInvariant();

        var allowedSortFields = new[] { "name", "price", "duration" };

        if (!allowedSortFields.Contains(query.SortBy))
            throw new ArgumentException("Invalid sortBy value.");

        if (query.SortOrder != "asc" && query.SortOrder != "desc")
            throw new ArgumentException("Invalid sortOrder value.");

        if (query.MinPrice.HasValue &&
            query.MaxPrice.HasValue &&
            query.MinPrice > query.MaxPrice)
        {
            throw new ArgumentException(
                "Minimum price cannot be greater than maximum price.");
        }

        _logger.LogInformation("Fetching filtered tour packages.");

        return await _repository.GetPagedAsync(query);
    }

    public async Task<TourPackage?> GetByIdAsync(int id)
    {
        _logger.LogInformation(
            "Fetching tour package with ID: {Id}", id);

        return await _repository.GetByIdAsync(id);
    }

    public async Task<TourPackage> CreateAsync(CreateTourPackageDto dto)
    {
        _logger.LogInformation(
            "Creating tour package: {PackageName}", dto.PackageName);

        if (!await _destinationRepository.ExistsAsync(dto.DestinationId))
        {
            _logger.LogWarning(
                "Invalid DestinationId: {DestinationId}", dto.DestinationId);

            throw new ArgumentException(
                "Invalid DestinationId. Destination does not exist.");
        }

        var package = new TourPackage
        {
            PackageName = dto.PackageName,
            Price = dto.Price,
            DurationDays = dto.DurationDays,
            DestinationId = dto.DestinationId,
            ImageUrl = dto.ImageUrl,
            IsDeleted = false
        };

        var createdPackage = await _repository.CreateAsync(package);

        _logger.LogInformation(
            "Tour package created successfully. ID: {Id}",
            createdPackage.Id);

        return createdPackage;
    }

    public async Task<TourPackage?> UpdateAsync(
        int id, UpdateTourPackageDto dto)
    {
        _logger.LogInformation(
            "Updating tour package with ID: {Id}", id);

        if (!await _destinationRepository.ExistsAsync(dto.DestinationId))
        {
            _logger.LogWarning(
                "Invalid DestinationId: {DestinationId}", dto.DestinationId);

            throw new ArgumentException(
                "Invalid DestinationId. Destination does not exist.");
        }

        var package = await _repository.GetByIdAsync(id);

        if (package == null)
        {
            _logger.LogWarning(
                "Tour package with ID {Id} was not found.", id);

            return null;
        }

        package.PackageName = dto.PackageName;
        package.Price = dto.Price;
        package.DurationDays = dto.DurationDays;
        package.DestinationId = dto.DestinationId;

        if (!string.IsNullOrWhiteSpace(dto.ImageUrl))
        {
            package.ImageUrl = dto.ImageUrl;
        }

        await _repository.UpdateAsync(package);

        _logger.LogInformation(
            "Tour package with ID {Id} updated successfully.", id);

        return package;
    }

    public async Task<bool> DeleteAsync(int id)
    {
        _logger.LogInformation(
            "Soft deleting tour package with ID: {Id}", id);

        var package = await _repository.GetByIdAsync(id);

        if (package == null)
        {
            _logger.LogWarning(
                "Tour package with ID {Id} was not found.", id);

            return false;
        }

        await _repository.DeleteAsync(package);

        _logger.LogInformation(
            "Tour package with ID {Id} soft deleted successfully.", id);

        return true;
    }
}
