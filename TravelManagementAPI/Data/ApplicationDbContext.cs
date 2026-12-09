
using Microsoft.EntityFrameworkCore;
using TravelManagementAPI.Models;

namespace TravelManagementAPI.Data;

public class ApplicationDbContext : DbContext
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
        : base(options)
    {
    }

    public DbSet<Destination> Destinations { get; set; }
    public DbSet<TourPackage> TourPackages {get; set;}
    public DbSet<User> Users { get; set; }
    public DbSet<RefreshToken> RefreshTokens { get; set; }
    public DbSet<Booking> Bookings { get; set; }
    public DbSet<ActivityLog> ActivityLogs { get; set; }
    public DbSet<PackageReview> PackageReviews { get; set; }
    protected override void OnModelCreating(ModelBuilder modelBuilder)
{
    modelBuilder.Entity<TourPackage>()
        .Property(t => t.Price)
        .HasPrecision(18, 2);
        modelBuilder.Entity<Booking>()
    .Property(b => b.TotalAmount)
    .HasPrecision(18, 2);

        modelBuilder.Entity<User>()
            .Property(user => user.Email)
            .HasMaxLength(256);

        modelBuilder.Entity<User>()
            .Property(user => user.NormalizedEmail)
            .HasMaxLength(256)
            .IsRequired();

        modelBuilder.Entity<User>()
            .HasIndex(user => user.NormalizedEmail)
            .IsUnique();

modelBuilder.Entity<Booking>()
    .HasOne(b => b.User)
    .WithMany()
    .HasForeignKey(b => b.UserId)
    .OnDelete(DeleteBehavior.Restrict);

modelBuilder.Entity<Booking>()
    .HasOne(b => b.TourPackage)
    .WithMany()
    .HasForeignKey(b => b.TourPackageId)
    .OnDelete(DeleteBehavior.Restrict);

modelBuilder.Entity<PackageReview>()
    .Property(review => review.Comment)
    .HasMaxLength(1000)
    .IsRequired();

modelBuilder.Entity<PackageReview>()
    .HasIndex(review => review.BookingId)
    .IsUnique();

modelBuilder.Entity<PackageReview>()
    .HasOne(review => review.Booking)
    .WithOne(booking => booking.Review)
    .HasForeignKey<PackageReview>(review => review.BookingId)
    .OnDelete(DeleteBehavior.Restrict);
}
}
