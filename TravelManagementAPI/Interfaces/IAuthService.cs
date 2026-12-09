
using TravelManagementAPI.DTOs;

namespace TravelManagementAPI.Interfaces;

public interface IAuthService
{
    Task<AuthResponseDto> RegisterAsync(RegisterDto dto);

    Task<AuthResponseDto?> LoginAsync(LoginDto dto);

    Task<AuthResponseDto?> RefreshTokenAsync(RefreshTokenDto dto);

    Task<bool> LogoutAsync(RefreshTokenDto dto);
}
