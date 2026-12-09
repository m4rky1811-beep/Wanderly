using TravelManagementAPI.DTOs;
using TravelManagementAPI.Models;

namespace TravelManagementAPI.Interfaces;

public interface IDestinationService
{
    Task<List<Destination>> GetAllAsync();
    Task<Destination?> GetByIdAsync(int id);
    Task<Destination> CreateAsync(CreateDestinationDto dto);
    Task<Destination?> UpdateAsync(int id, UpdateDestinationDto dto);
    Task<bool> DeleteAsync(int id);
}