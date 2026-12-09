namespace TravelManagementAPI.DTOs;

public record ReviewSummaryDto(
    string OverallVibe,
    string[] TopPros,
    string[] CommonCons,
    int ReviewCount
);
