namespace TravelManagementAPI.DTOs;

public record AgentMessageDto(string Role, string Content); // "user" or "assistant"
public record AgentChatRequest(List<AgentMessageDto> History);
public record AgentChatResponse(string Reply);
