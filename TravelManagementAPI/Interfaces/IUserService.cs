
using TravelManagementAPI.DTOs;

namespace TravelManagementAPI.Interfaces;

public interface IUserService
{
    Task<List<UserResponseDto>> GetAllUsersAsync();

    Task UpdateUserRoleAsync(
        int userId,
        string role,
        int currentAdminId
    );
}
