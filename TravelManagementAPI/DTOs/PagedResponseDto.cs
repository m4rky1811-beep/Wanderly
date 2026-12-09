
namespace TravelManagementAPI.DTOs;

public class PagedResponseDto<T>
{
    public int TotalCount { get; set; }

    public int PageNumber { get; set; }

    public int PageSize { get; set; }

    public int TotalPages { get; set; }

    public List<T> Data { get; set; } = new();
}
