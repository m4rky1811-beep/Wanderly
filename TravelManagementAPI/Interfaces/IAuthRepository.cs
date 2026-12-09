
using TravelManagementAPI.Models;

namespace TravelManagementAPI.Interfaces;

public interface IAuthRepository
{
    Task<User?> GetByEmailAsync(string email);

    Task<User> CreateAsync(User user);

    Task<RefreshToken> CreateRefreshTokenAsync(RefreshToken refreshToken);
    Task<RefreshToken?> GetRefreshTokenAsync(string token);
    Task RevokeRefreshTokenAsync(RefreshToken refreshToken);
    Task RotateRefreshTokenAsync(
    RefreshToken currentToken,
    RefreshToken newToken
);
}
