using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using TravelManagementAPI.DTOs;
using TravelManagementAPI.Interfaces;

namespace TravelManagementAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class TravelAgentController : ControllerBase
{
    private readonly ITravelAgentService _agentService;

    public TravelAgentController(ITravelAgentService agentService)
    {
        _agentService = agentService;
    }

    [EnableRateLimiting("ai-chat")]
    [HttpPost("chat")]
    public async Task<ActionResult<AgentChatResponse>> Chat([FromBody] AgentChatRequest request, CancellationToken ct)
    {
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(userIdClaim, out var userId))
            return Unauthorized();

        var reply = await _agentService.ChatAsync(userId, request.History, ct);
        return Ok(new AgentChatResponse(reply));
    }
}
