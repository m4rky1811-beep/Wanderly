using Microsoft.Extensions.AI;
using TravelManagementAPI.DTOs;
using TravelManagementAPI.Interfaces;

namespace TravelManagementAPI.Services;

public class ReviewSummaryService : IReviewSummaryService
{
    private readonly IChatClient? _chatClient;
    private readonly IPackageReviewRepository _reviewRepo;

    public ReviewSummaryService(
        IPackageReviewRepository reviewRepo,
        IChatClient? chatClient = null)
    {
        _reviewRepo = reviewRepo;
        _chatClient = chatClient;
    }

    public async Task<ReviewSummaryDto?> GetPackageReviewSummaryAsync(int packageId, CancellationToken ct = default)
    {
        // 1. Fetch reviews for this package from SQL Server
        var reviews = await _reviewRepo.GetByPackageIdAsync(packageId);
        if (reviews == null || !reviews.Any())
            return null;

        if (_chatClient is null)
        {
            throw new InvalidOperationException(
                "AI review summaries are not configured. Add AI:ApiKey to backend user secrets.");
        }

        // Limit to latest 30 reviews to keep token usage fast & cheap
        var reviewLines = reviews
            .OrderByDescending(r => r.CreatedAt)
            .Take(30)
            .Select(r => $"- Rating: {r.Rating}/5 | Comment: {r.Comment}");

        var messages = new List<ChatMessage>
        {
            new(ChatRole.System, """
                You are a travel assistant for Wanderly. Summarize customer reviews for a tour package.
                Keep OverallVibe to 1-2 sentences. Provide up to 3 concise TopPros and up to 3 CommonCons.
                Base your response strictly on the provided reviews.
                """),
            new(ChatRole.User, $"Here are {reviews.Count} customer reviews:\n{string.Join("\n", reviewLines)}")
        };

        // 2. Request structured output directly into ReviewSummaryDto
        var response = await _chatClient.GetResponseAsync<ReviewSummaryDto>(messages, cancellationToken: ct);

        return response.Result is not null
            ? response.Result with { ReviewCount = reviews.Count }
            : null;
    }
}
