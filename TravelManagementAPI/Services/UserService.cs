using TravelManagementAPI.DTOs;
using TravelManagementAPI.Interfaces;

namespace TravelManagementAPI.Services;

public class UserService : IUserService
{
    private readonly IUserRepository _userRepository;

    public UserService(IUserRepository userRepository)
    {
        _userRepository = userRepository;
    }

    public async Task<List<UserResponseDto>> GetAllUsersAsync()
    {
        var users = await _userRepository.GetAllAsync();

        return users.Select(user => new UserResponseDto
        {
            Id = user.Id,
            Name = user.Name,
            Email = user.Email,
            Role = user.Role
        }).ToList();
    }

    public async Task UpdateUserRoleAsync(
        int userId,
        string role,
        int currentAdminId)
    {
        if (role != "User" && role != "Admin")
        {
            throw new ArgumentException("Invalid role.");
        }

        // Find the user whose role we want to change.
        var user = await _userRepository.GetByIdAsync(userId);

        if (user == null)
        {
            throw new KeyNotFoundException("User not found.");
        }

        // Prevent an Admin from changing their own role.
        if (userId == currentAdminId)
        {
            throw new InvalidOperationException(
                "You cannot change your own role.");
        }

        // Prevent demoting the last remaining Admin.
        if (user.Role == "Admin" && role == "User")
        {
            var adminCount = await _userRepository.CountAdminsAsync();

            if (adminCount <= 1)
            {
                throw new InvalidOperationException(
                    "You cannot demote the last remaining Admin.");
            }
        }

        // Update the role.
        user.Role = role;

        await _userRepository.UpdateAsync(user);
    }
}