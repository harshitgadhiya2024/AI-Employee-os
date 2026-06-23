"""Claude LLM client via kie.ai for the devops agent.

kie.ai Claude endpoint: https://api.kie.ai/claude/v1/messages
Format: Anthropic Messages API (system param + messages array)
"""

import asyncio
import httpx
from .config import KIE_API_KEY, CLAUDE_MODEL

_HEADERS = {"Content-Type": "application/json", "User-Agent": "AIEmployeeOS/1.0"}
_ENDPOINT = "https://api.kie.ai/claude/v1/messages"


async def devops_chat(messages: list[dict], max_tokens: int = 8192, temperature: float = 0.2) -> str:
    """Single Claude call via Anthropic Messages API. Retries on transient errors."""
    system = next((m["content"] for m in messages if m["role"] == "system"), None)
    user_msgs = [
        {"role": m["role"], "content": m["content"]}
        for m in messages if m["role"] != "system"
    ]
    body = {
        "model": CLAUDE_MODEL,
        "messages": user_msgs,
        "max_tokens": max_tokens,
        "stream": False,
    }
    if system:
        body["system"] = system

    headers = {**_HEADERS, "Authorization": f"Bearer {KIE_API_KEY}"}
    last_exc: Exception | None = None
    for attempt in range(3):
        try:
            async with httpx.AsyncClient(timeout=120) as client:
                r = await client.post(_ENDPOINT, headers=headers, json=body)
                r.raise_for_status()
                data = r.json()
            content = data.get("content", [])
            return content[0].get("text", "") if isinstance(content, list) and content else ""
        except (httpx.RemoteProtocolError, httpx.ReadError, httpx.ConnectError,
                httpx.HTTPStatusError) as exc:
            last_exc = exc
            if attempt < 2:
                await asyncio.sleep(2 ** attempt)
    raise last_exc  # type: ignore
