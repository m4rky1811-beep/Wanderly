using TravelManagementAPI.Models;

namespace TravelManagementAPI.Interfaces;

public interface IDestinationRepository
{
    Task<List<Destination>> GetAllAsync();
    Task<Destination?> GetByIdAsync(int id);
    Task<Destination> CreateAsync(Destination destination);
    Task UpdateAsync(Destination destination);
    Task DeleteAsync(Destination destination);
    Task<bool> ExistsAsync(int id);
    Task<bool> HasTourPackagesAsync(int destinationId);
}
