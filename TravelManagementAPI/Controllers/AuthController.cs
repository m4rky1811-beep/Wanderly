
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using TravelManagementAPI.DTOs;
using TravelManagementAPI.Interfaces;

namespace TravelManagementAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;

    public AuthController(IAuthService authService)
    {
        _authService = authService;
    }

    [EnableRateLimiting("auth")]
    [HttpPost("register")]
    public async Task<IActionResult> Register(RegisterDto dto)
    {
        var result = await _authService.RegisterAsync(dto);

        return Ok(result);
    }

    [EnableRateLimiting("auth")]
    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginDto dto)
    {
        var result = await _authService.LoginAsync(dto);

        if (result == null)
            return Unauthorized(new ApiErrorResponse
            {
                StatusCode = StatusCodes.Status401Unauthorized,
                Message = "Invalid email or password."
            });

        return Ok(result);
    }
    [HttpPost("refresh-token")]
public async Task<IActionResult> RefreshToken(RefreshTokenDto dto)
{
    var result = await _authService.RefreshTokenAsync(dto);

    if (result == null)
    {
        return Unauthorized(new ApiErrorResponse
        {
            StatusCode = StatusCodes.Status401Unauthorized,
            Message = "Invalid or expired refresh token."
        });
    }

    return Ok(result);
}
[HttpPost("logout")]
public async Task<IActionResult> Logout(RefreshTokenDto dto)
{
    var result = await _authService.LogoutAsync(dto);

    if (!result)
    {
        return Unauthorized(new ApiErrorResponse
        {
            StatusCode = StatusCodes.Status401Unauthorized,
            Message = "Invalid or expired refresh token."
        });
    }

    return Ok(new
    {
        message = "Logout successful."
    });
}
}
