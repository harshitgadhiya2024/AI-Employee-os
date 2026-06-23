"""Claude LLM client via kie.ai Anthropic-compatible endpoint.

kie.ai Claude endpoint: POST https://api.kie.ai/claude/v1/messages
Uses Anthropic Messages API format (not OpenAI chat completions).
"""

import asyncio
import httpx
from .config import KIE_API_KEY, CLAUDE_MODEL

_BASE_URL = "https://api.kie.ai/claude/v1/messages"

_HEADERS = {
    "Content-Type": "application/json",
    "Authorization": f"Bearer {KIE_API_KEY}",
}


async def pm_chat(
    messages: list[dict],
    temperature: float = 0.3,
    max_tokens: int = 8192,
) -> str:
    """Claude LLM call via kie.ai Anthropic Messages API. Retries on transient errors."""
    # Anthropic API: system prompt is a top-level field, not a message role
    system_prompt = ""
    filtered = []
    for m in messages:
        if m.get("role") == "system":
            system_prompt = m.get("content", "")
        else:
            filtered.append(m)

    body: dict = {
        "model": CLAUDE_MODEL,
        "messages": filtered,
        "stream": False,
        "max_tokens": max_tokens,
    }
    if system_prompt:
        body["system"] = system_prompt

    last_exc: Exception | None = None
    for attempt in range(3):
        try:
            async with httpx.AsyncClient(timeout=180) as client:
                r = await client.post(_BASE_URL, headers=_HEADERS, json=body)
                r.raise_for_status()
                data = r.json()
            # Anthropic response: {"content": [{"type": "text", "text": "..."}], ...}
            content_blocks = data.get("content", [])
            text = next(
                (block.get("text", "") for block in content_blocks if block.get("type") == "text"),
                "",
            )
            if text.strip():
                return text
            if attempt < 2:
                await asyncio.sleep(2 ** attempt)
        except (httpx.RemoteProtocolError, httpx.ReadError, httpx.ConnectError,
                httpx.HTTPStatusError) as exc:
            last_exc = exc
            if attempt < 2:
                await asyncio.sleep(2 ** attempt)

    if last_exc:
        raise last_exc
    return ""
