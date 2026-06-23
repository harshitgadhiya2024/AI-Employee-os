"""Claude LLM client via kie.ai for the security agent.

Switched from Gemini: Gemini blocks security/SAST analysis due to safety filters.
Claude handles security code review without content policy restrictions.
"""

import httpx
from .config import KIE_API_KEY, CLAUDE_MODEL

_HEADERS = {"Content-Type": "application/json", "User-Agent": "AIEmployeeOS/1.0"}
_ENDPOINT = "https://api.kie.ai/claude/v1/messages"


async def security_chat(messages: list[dict], max_tokens: int = 8192, temperature: float = 0.1) -> str:
    system = next((m["content"] for m in messages if m["role"] == "system"), None)
    user_msgs = [{"role": m["role"], "content": m["content"]} for m in messages if m["role"] != "system"]
    body = {"model": CLAUDE_MODEL, "messages": user_msgs, "max_tokens": max_tokens, "stream": False}
    if system:
        body["system"] = system
    headers = {**_HEADERS, "Authorization": f"Bearer {KIE_API_KEY}"}
    async with httpx.AsyncClient(timeout=120) as client:
        r = await client.post(_ENDPOINT, headers=headers, json=body)
        r.raise_for_status()
        data = r.json()
    content = data.get("content", [])
    return content[0].get("text", "") if isinstance(content, list) and content else ""
