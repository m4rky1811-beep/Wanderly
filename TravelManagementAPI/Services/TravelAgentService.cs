using System.ComponentModel;
using System.ClientModel;
using System.Globalization;
using Microsoft.Extensions.AI;
using TravelManagementAPI.DTOs;
using TravelManagementAPI.DTOs.Bookings;
using TravelManagementAPI.Interfaces;

namespace TravelManagementAPI.Services;

public class TravelAgentService : ITravelAgentService
{
    private readonly IChatClient? _chatClient;
    private readonly ITourPackageService _packageService;
    private readonly IBookingService _bookingService;
    private readonly ILogger<TravelAgentService> _logger;

    public TravelAgentService(
        ITourPackageService packageService,
        IBookingService bookingService,
        ILogger<TravelAgentService> logger,
        IChatClient? chatClient = null)
    {
        _chatClient = chatClient;
        _packageService = packageService;
        _bookingService = bookingService;
        _logger = logger;
    }

    public async Task<string> ChatAsync(int currentUserId, List<AgentMessageDto> history, CancellationToken ct = default)
    {
        if (_chatClient is null)
        {
            throw new InvalidOperationException(
                "AI chat is not configured. Set AI:ApiKey to enable the travel agent.");
        }

        // Tool 1: Read-only search against your SQL Server packages
        var searchPackagesTool = AIFunctionFactory.Create(
            async (
                [Description("Destination or keyword, e.g., Goa, Manali, beach. Use an empty string when no keyword filter is needed.")] string query,
                [Description("Maximum price per person in INR. Use 0 when there is no price limit.")] decimal maxPrice,
                [Description("Maximum trip duration in days. Use 0 when there is no duration limit.")] int maxDays) =>
            {
                var result = await _packageService.GetAllAsync(new TourPackageQueryDto
                {
                    MaxPrice = maxPrice > 0 ? maxPrice : null,
                    PageSize = 100
                });
                var packages = result.Data
                    .Where(package => maxDays <= 0 || package.DurationDays <= maxDays)
                    .Where(package => string.IsNullOrWhiteSpace(query) ||
                        package.Destination?.Name.Contains(query, StringComparison.OrdinalIgnoreCase) == true ||
                        package.PackageName.Contains(query, StringComparison.OrdinalIgnoreCase))
                    .Take(5)
                    .ToList();

                if (packages.Count == 0)
                    return "No matching tour packages found in the database.";

                return string.Join("\n", packages.Select(p =>
                    $"ID: {p.Id} | Name: {p.PackageName} | Destination: {p.Destination?.Name ?? "Unknown"} | Price: ₹{p.Price} | Duration: {p.DurationDays} days"));
            },
            name: "search_tour_packages",
            description: "Searches Wanderly's live tour packages by destination/keyword, max price, and duration."
        );

        // Tool 2: Create a real booking using the authenticated user's ID
        var createBookingTool = AIFunctionFactory.Create(
            async (
                [Description("The exact package name returned by search_tour_packages")] string packageName,
                [Description("The exact destination name returned by search_tour_packages")] string destinationName,
                [Description("Travel start date in YYYY-MM-DD format (must be in the future)")] string travelDate,
                [Description("Number of travelers")] int numberOfPeople) =>
            {
                if (!DateTime.TryParseExact(
                        travelDate,
                        "yyyy-MM-dd",
                        CultureInfo.InvariantCulture,
                        DateTimeStyles.None,
                        out var parsedDate) ||
                    parsedDate.Date <= DateTime.UtcNow.Date)
                    return "Booking failed: Travel date must be a valid future date (YYYY-MM-DD).";

                if (numberOfPeople < 1)
                    return "Booking failed: Number of travelers must be at least 1.";

                try
                {
                    var normalizedPackageName = packageName.Trim();
                    var normalizedDestinationName = destinationName.Trim();
                    var matchingPackages = await _packageService.GetAllAsync(
                        new TourPackageQueryDto
                        {
                            Search = normalizedPackageName,
                            PageSize = 100
                        });
                    var package = matchingPackages.Data.FirstOrDefault(candidate =>
                        string.Equals(
                            candidate.PackageName.Trim(),
                            normalizedPackageName,
                            StringComparison.OrdinalIgnoreCase) &&
                        string.Equals(
                            candidate.Destination?.Name?.Trim(),
                            normalizedDestinationName,
                            StringComparison.OrdinalIgnoreCase));

                    if (package is null)
                    {
                        return $"Booking failed: I couldn't find '{normalizedPackageName}' in {normalizedDestinationName}. Please search the live package list again and choose one of those results.";
                    }

                    var booking = await _bookingService.CreateBookingAsync(
                        currentUserId,
                        new CreateBookingDto
                        {
                            TourPackageId = package.Id,
                            TravelDate = parsedDate,
                            NumberOfPeople = numberOfPeople
                        });

                    return $"Booking request created successfully! Booking ID: #{booking.Id}, Package: {booking.PackageName}, Total Amount: ₹{booking.TotalAmount}, Status: {booking.Status}.";
                }
                catch (ArgumentException exception) when (
                    exception.Message.Contains("travel date", StringComparison.OrdinalIgnoreCase))
                {
                    return "Booking failed: Travel date must be a valid future date (YYYY-MM-DD).";
                }
                catch (ArgumentException exception) when (
                    exception.Message.Contains("tour package does not exist", StringComparison.OrdinalIgnoreCase))
                {
                    return $"Booking failed: I couldn't find '{packageName.Trim()}' in {destinationName.Trim()}. Please search the live package list again and choose one of those results.";
                }
                catch (Exception ex)
                {
                    _logger.LogError(
                        ex,
                        "Failed to create booking for user {UserId}, package {PackageName}, destination {DestinationName}.",
                        currentUserId,
                        packageName,
                        destinationName);
                    return "Could not complete the booking right now. Please try again.";
                }
            },
            name: "create_booking",
            description: "Creates a booking request for an exact package name and destination from search_tour_packages. Call only after the user explicitly confirms the package, date, and traveler count.");

        // Build conversation messages
        var messages = new List<ChatMessage>
        {
            new(ChatRole.System, $"""
                You are Wanderly's friendly AI Travel Concierge. Today's date is {DateTime.Today:yyyy-MM-dd}.
                - Always use 'search_tour_packages' to recommend real packages from our database. Never invent packages or prices.
                - Before calling 'create_booking', clearly state the package name, travel date, number of travelers, and total price, and ask the user to confirm.
                - Keep responses concise and helpful.
                """)
        };

        foreach (var msg in history.TakeLast(12)) // Cap history to keep token costs low
        {
            var role = msg.Role.Equals("assistant", StringComparison.OrdinalIgnoreCase)
                ? ChatRole.Assistant
                : ChatRole.User;
            messages.Add(new ChatMessage(role, msg.Content));
        }

        try
        {
            var toolFunctions = new Dictionary<string, AIFunction>
            {
                [searchPackagesTool.Name] = searchPackagesTool,
                [createBookingTool.Name] = createBookingTool
            };
            var response = await _chatClient.GetResponseAsync(
                messages,
                new ChatOptions { Tools = [searchPackagesTool, createBookingTool] },
                ct);

            var functionCalls = response.Messages
                .SelectMany(message => message.Contents)
                .OfType<FunctionCallContent>()
                .ToList();

            if (functionCalls.Count == 0)
            {
                if (IsBookingRequest(history))
                {
                    return "I haven't submitted a booking. Choose a package and provide a future travel date and number of travelers; I'll show you the details to confirm before submitting it.";
                }

                return response.Text ?? "Sorry, I couldn't process that right now.";
            }

            var toolResults = new List<string>();
            foreach (var functionCall in functionCalls)
            {
                if (!toolFunctions.TryGetValue(functionCall.Name, out var function))
                {
                    toolResults.Add($"Unknown tool: {functionCall.Name}");
                    continue;
                }

                var arguments = new AIFunctionArguments();
                if (functionCall.Arguments is not null)
                {
                    foreach (var argument in functionCall.Arguments)
                        arguments[argument.Key] = argument.Value;
                }

                var result = await function.InvokeAsync(arguments, ct);
                if (functionCall.Name == createBookingTool.Name)
                {
                    return result?.ToString()
                        ?? "Booking could not be completed. Please try again.";
                }

                toolResults.Add($"{functionCall.Name} result: {result}");
            }

            // Gemini requires thought signatures when a function-call message is
            // replayed. Send tool output as ordinary context instead so the
            // OpenAI-compatible client does not need to round-trip that metadata.
            messages.Add(new ChatMessage(
                ChatRole.User,
                $"Tool results:\n{string.Join("\n", toolResults)}\n\n" +
                "Use these results to answer the user's original request. Do not claim a booking unless the result confirms it."));

            var finalResponse = await _chatClient.GetResponseAsync(
                messages,
                cancellationToken: ct);

            if (IsBookingRequest(history))
            {
                return "I haven't submitted a booking yet. Choose a package and provide a future travel date and number of travelers; I'll show you the details to confirm before submitting it.";
            }

            return finalResponse.Text ?? "Sorry, I couldn't process that right now.";
        }
        catch (ClientResultException exception)
        {
            var responseBody = exception.GetRawResponse()?.Content?.ToString();
            var details = string.IsNullOrWhiteSpace(responseBody)
                ? exception.Message
                : responseBody;

            throw new InvalidOperationException(
                $"Gemini API returned HTTP {exception.Status}: {details}",
                exception);
        }
    }

    private static bool IsBookingRequest(IEnumerable<AgentMessageDto> history)
    {
        var latestUserMessage = history.LastOrDefault(message =>
            message.Role.Equals("user", StringComparison.OrdinalIgnoreCase));
        if (latestUserMessage is null)
            return false;

        return System.Text.RegularExpressions.Regex.IsMatch(
            latestUserMessage.Content,
            @"\b(book|booking|reserve|reservation)\b",
            System.Text.RegularExpressions.RegexOptions.IgnoreCase |
            System.Text.RegularExpressions.RegexOptions.CultureInvariant);
    }
}
