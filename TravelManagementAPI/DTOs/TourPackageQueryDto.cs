
using System.ComponentModel.DataAnnotations;

namespace TravelManagementAPI.DTOs;

public class TourPackageQueryDto
{
    public string? Search { get; set; }

    [Range(1, int.MaxValue)]
    public int? DestinationId { get; set; }

    [Range(typeof(decimal), "0", "999999999")]
    public decimal? MinPrice { get; set; }

    [Range(typeof(decimal), "0", "999999999")]
    public decimal? MaxPrice { get; set; }

    public string SortBy { get; set; } = "name";

    public string SortOrder { get; set; } = "asc";

    [Range(1, int.MaxValue)]
    public int PageNumber { get; set; } = 1;

    [Range(1, 100)]
    public int PageSize { get; set; } = 10;
}
