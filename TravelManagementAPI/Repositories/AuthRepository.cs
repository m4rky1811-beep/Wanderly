
using Microsoft.EntityFrameworkCore;
using TravelManagementAPI.Data;
using TravelManagementAPI.Interfaces;
using TravelManagementAPI.Models;

namespace TravelManagementAPI.Repositories;

public class AuthRepository : IAuthRepository
{
    private readonly ApplicationDbContext _context;

    public AuthRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<User?> GetByEmailAsync(string email)
    {
        var normalizedEmail = email.Trim().ToUpperInvariant();

        return await _context.Users
            .FirstOrDefaultAsync(u => u.NormalizedEmail == normalizedEmail);
    }
    public async Task<RefreshToken> CreateRefreshTokenAsync(
    RefreshToken refreshToken)
{
    _context.RefreshTokens.Add(refreshToken);

    await _context.SaveChangesAsync();

    return refreshToken;
}
    public async Task<User> CreateAsync(User user)
    {
        _context.Users.Add(user);

        await _context.SaveChangesAsync();

        return user;
    }
    public async Task<RefreshToken?> GetRefreshTokenAsync(string token)
{
    return await _context.RefreshTokens
        .Include(rt => rt.User)
        .FirstOrDefaultAsync(rt => rt.Token == token);
}
public async Task RevokeRefreshTokenAsync(RefreshToken refreshToken)
{
    refreshToken.IsRevoked = true;

    await _context.SaveChangesAsync();
}
public async Task RotateRefreshTokenAsync(
    RefreshToken currentToken,
    RefreshToken newToken)
{
    currentToken.IsRevoked = true;

    _context.RefreshTokens.Add(newToken);

    await _context.SaveChangesAsync();
}
}
