
using TravelManagementAPI.Models;

namespace TravelManagementAPI.Interfaces;

public interface IUserRepository
{
    Task<List<User>> GetAllAsync();

    Task<User?> GetByIdAsync(int id);

    Task<int> CountAdminsAsync();

    Task UpdateAsync(User user);
}
