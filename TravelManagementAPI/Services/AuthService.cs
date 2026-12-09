
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using TravelManagementAPI.DTOs;
using TravelManagementAPI.Interfaces;
using TravelManagementAPI.Models;

namespace TravelManagementAPI.Services;

public class AuthService : IAuthService
{
    private readonly IAuthRepository _repository;
    private readonly PasswordHasher<User> _passwordHasher;
    private readonly IConfiguration _configuration;

    public AuthService(
        IAuthRepository repository,
        IConfiguration configuration)
    {
        _repository = repository;
        _configuration = configuration;
        _passwordHasher = new PasswordHasher<User>();
    }

    // Generate a cryptographically secure refresh token
    private string GenerateRefreshToken()
    {
        return Convert.ToBase64String(
            RandomNumberGenerator.GetBytes(64)
        );
    }

    // Convert original refresh token into SHA-256 hash
    private string HashRefreshToken(string token)
    {
        var tokenBytes = Encoding.UTF8.GetBytes(token);
        var hashBytes = SHA256.HashData(tokenBytes);

        return Convert.ToHexString(hashBytes);
    }

    // Generate refresh token and store only its hash
    private async Task<string> CreateAndStoreRefreshTokenAsync(User user)
    {
        var rawToken = GenerateRefreshToken();

        var refreshToken = new RefreshToken
        {
            Token = HashRefreshToken(rawToken),
            UserId = user.Id,
            ExpiresAt = DateTime.UtcNow.AddDays(7),
            IsRevoked = false
        };

        await _repository.CreateRefreshTokenAsync(refreshToken);

        // Return original token to client
        return rawToken;
    }

    // Register a new user
    public async Task<AuthResponseDto> RegisterAsync(RegisterDto dto)
    {
        var email = dto.Email.Trim();
        var existingUser = await _repository.GetByEmailAsync(email);

        if (existingUser != null)
            throw new ArgumentException("Email already registered.");

        var user = new User
        {
            Name = dto.Name,
            Email = email,
            NormalizedEmail = email.ToUpperInvariant(),
            Role = "User"
        };

        user.PasswordHash = _passwordHasher.HashPassword(
            user,
            dto.Password
        );

        try
        {
            await _repository.CreateAsync(user);
        }
        catch (DbUpdateException ex)
            when (ex.InnerException is Microsoft.Data.SqlClient.SqlException sqlException &&
                  sqlException.Number is 2601 or 2627)
        {
            throw new ArgumentException(
                "Email already registered.",
                nameof(dto.Email),
                ex);
        }

        var rawRefreshToken =
            await CreateAndStoreRefreshTokenAsync(user);

        return new AuthResponseDto
        {
            Token = GenerateToken(user),
            RefreshToken = rawRefreshToken,
            Name = user.Name,
            Email = user.Email,
            Role = user.Role
        };
    }

    // Login existing user
    public async Task<AuthResponseDto?> LoginAsync(LoginDto dto)
    {
        var user = await _repository.GetByEmailAsync(dto.Email);

        if (user == null)
            return null;

        var result = _passwordHasher.VerifyHashedPassword(
            user,
            user.PasswordHash,
            dto.Password
        );

        if (result == PasswordVerificationResult.Failed)
            return null;

        var rawRefreshToken =
            await CreateAndStoreRefreshTokenAsync(user);

        return new AuthResponseDto
        {
            Token = GenerateToken(user),
            RefreshToken = rawRefreshToken,
            Name = user.Name,
            Email = user.Email,
            Role = user.Role
        };
    }

    // Generate JWT access token
    private string GenerateToken(User user)
    {
        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Name, user.Name),
            new Claim(ClaimTypes.Email, user.Email),
            new Claim(ClaimTypes.Role, user.Role)
        };

        var key = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(_configuration["Jwt:Key"]!)
        );

        var credentials = new SigningCredentials(
            key,
            SecurityAlgorithms.HmacSha256
        );

        var token = new JwtSecurityToken(
            issuer: _configuration["Jwt:Issuer"],
            audience: _configuration["Jwt:Audience"],
            claims: claims,
            expires: DateTime.UtcNow.AddHours(1),
            signingCredentials: credentials
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    // Refresh access token and rotate refresh token
    public async Task<AuthResponseDto?> RefreshTokenAsync(RefreshTokenDto dto)
    {
        // Hash incoming original token
        var tokenHash = HashRefreshToken(dto.RefreshToken);

        // Find token using its hash
        var existingToken =
            await _repository.GetRefreshTokenAsync(tokenHash);

        if (existingToken == null)
            return null;

        // Check expiry and revocation
        if (existingToken.IsRevoked ||
            existingToken.ExpiresAt <= DateTime.UtcNow)
        {
            return null;
        }

        // Generate new original refresh token
        var newRawToken = GenerateRefreshToken();

        // Store only the new token hash
        var newRefreshToken = new RefreshToken
        {
            Token = HashRefreshToken(newRawToken),
            UserId = existingToken.UserId,
            ExpiresAt = DateTime.UtcNow.AddDays(7),
            IsRevoked = false
        };

        // Revoke old token and save new token together
        await _repository.RotateRefreshTokenAsync(
            existingToken,
            newRefreshToken
        );

        return new AuthResponseDto
        {
            Token = GenerateToken(existingToken.User),
            RefreshToken = newRawToken,
            Name = existingToken.User.Name,
            Email = existingToken.User.Email,
            Role = existingToken.User.Role
        };
    }

    // Logout by revoking refresh token
    public async Task<bool> LogoutAsync(RefreshTokenDto dto)
    {
        // Hash incoming original token
        var tokenHash = HashRefreshToken(dto.RefreshToken);

        var refreshToken =
            await _repository.GetRefreshTokenAsync(tokenHash);

        if (refreshToken == null ||
            refreshToken.IsRevoked ||
            refreshToken.ExpiresAt <= DateTime.UtcNow)
        {
            return false;
        }

        await _repository.RevokeRefreshTokenAsync(refreshToken);

        return true;
    }
}
