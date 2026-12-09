using Microsoft.EntityFrameworkCore;
using TravelManagementAPI.Data;
using TravelManagementAPI.Interfaces;
using TravelManagementAPI.Models;

namespace TravelManagementAPI.Repositories;

public class DestinationRepository : IDestinationRepository
{
    private readonly ApplicationDbContext _context;

    public DestinationRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<List<Destination>> GetAllAsync()
    {
        return await _context.Destinations.ToListAsync();
    }

    public async Task<Destination?> GetByIdAsync(int id)
    {
        return await _context.Destinations.FindAsync(id);
    }

    public async Task<Destination> CreateAsync(Destination destination)
    {
        _context.Destinations.Add(destination);
        await _context.SaveChangesAsync();

        return destination;
    }

    public async Task UpdateAsync(Destination destination)
    {
        await _context.SaveChangesAsync();
    }

    public async Task DeleteAsync(Destination destination)
    {
        _context.Destinations.Remove(destination);
        await _context.SaveChangesAsync();
    }
    public async Task<bool> ExistsAsync(int id)
{
    return await _context.Destinations.AnyAsync(d => d.Id == id);
}

    public async Task<bool> HasTourPackagesAsync(int destinationId)
    {
        return await _context.TourPackages
            .AnyAsync(package => package.DestinationId == destinationId);
    }
}
