
using TravelManagementAPI.DTOs;
using TravelManagementAPI.Interfaces;
using TravelManagementAPI.Models;

namespace TravelManagementAPI.Services;

public class DestinationService : IDestinationService
{
    private readonly IDestinationRepository _repository;
    private readonly ILogger<DestinationService> _logger;

    public DestinationService(
        IDestinationRepository destinationRepository,
        ILogger<DestinationService> logger)
    {
        _repository = destinationRepository;
        _logger = logger;
    }

    public async Task<List<Destination>> GetAllAsync()
    {
        _logger.LogInformation("Fetching all destinations");

        return await _repository.GetAllAsync();
    }

    public async Task<Destination?> GetByIdAsync(int id)
    {
        _logger.LogInformation("Fetching destination with ID: {Id}", id);

        return await _repository.GetByIdAsync(id);
    }

    public async Task<Destination> CreateAsync(CreateDestinationDto dto)
    {
        _logger.LogInformation("Creating destination: {Name}", dto.Name);

        var destination = new Destination
        {
            Name = dto.Name,
            Country = dto.Country,
            Description = dto.Description
        };

        return await _repository.CreateAsync(destination);
    }

    public async Task<Destination?> UpdateAsync(int id, UpdateDestinationDto dto)
    {
        _logger.LogInformation("Updating destination with ID: {Id}", id);

        var destination = await _repository.GetByIdAsync(id);

        if (destination == null)
        {
            _logger.LogWarning("Destination with ID {Id} not found", id);
            return null;
        }

        destination.Name = dto.Name;
        destination.Country = dto.Country;
        destination.Description = dto.Description;

        await _repository.UpdateAsync(destination);

        return destination;
    }

    public async Task<bool> DeleteAsync(int id)
    {
        _logger.LogInformation("Deleting destination with ID: {Id}", id);

        var destination = await _repository.GetByIdAsync(id);

        if (destination == null)
        {
            _logger.LogWarning("Destination with ID {Id} not found", id);
            return false;
        }

        if (await _repository.HasTourPackagesAsync(id))
        {
            throw new InvalidOperationException(
                "This destination cannot be deleted while any tour packages remain linked to it, including archived packages.");
        }

        await _repository.DeleteAsync(destination);

        return true;
    }
}
