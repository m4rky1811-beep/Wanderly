using TravelManagementAPI.DTOs;

namespace TravelManagementAPI.Interfaces;

public interface ITravelAgentService
{
    Task<string> ChatAsync(
        int currentUserId,
        List<AgentMessageDto> history,
        CancellationToken cancellationToken = default);
}
