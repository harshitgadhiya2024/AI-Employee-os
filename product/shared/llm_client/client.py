"""
kie.ai unified LLM client.

kie.ai uses DIFFERENT endpoints per model family (not a single /v1):
  Claude  → https://api.kie.ai/claude/v1/messages       (Anthropic Messages API)
  Gemini  → https://api.kie.ai/gemini-3-pro/v1/chat/completions  (OpenAI-compatible)
  GPT-5   → https://api.kie.ai/codex/v1/responses       (OpenAI Responses API)

Model routing by agent role:
  backend / qa / devops / reviewer / supervisor  → Claude (claude-sonnet-4-6)
  frontend                                        → GPT    (gpt-5-4)
  pm / security                                   → Gemini (gemini-3-pro)
"""

from __future__ import annotations

import json
import os
from enum import Enum
from typing import Any, AsyncGenerator

import httpx
from pydantic import BaseModel

# ── Model names ───────────────────────────────────────────────────────────────
_CLAUDE_MODEL = os.getenv("CLAUDE_MODEL", "claude-sonnet-4-6")
_GPT_MODEL    = os.getenv("GPT_MODEL",    "gpt-5-4")
_GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3-pro")

# ── kie.ai per-family endpoints ────────────────────────────────────────────────
_KIE_KEY         = lambda: os.getenv("KIE_API_KEY", "")
_CLAUDE_ENDPOINT = "https://api.kie.ai/claude/v1/messages"
_GEMINI_ENDPOINT = f"https://api.kie.ai/{_GEMINI_MODEL}/v1/chat/completions"
_GPT_ENDPOINT    = "https://api.kie.ai/codex/v1/responses"

_COMMON_HEADERS = {
    "Content-Type": "application/json",
    "User-Agent": "AIEmployeeOS/1.0",
}


class AgentRole(str, Enum):
    BACKEND    = "backend"
    FRONTEND   = "frontend"
    QA         = "qa"
    DEVOPS     = "devops"
    SECURITY   = "security"
    REVIEWER   = "reviewer"
    PM         = "pm"
    SUPERVISOR = "supervisor"


def _family(role: AgentRole | str) -> str:
    """Return 'claude' | 'gemini' | 'gpt' for a given role."""
    r = AgentRole(role) if isinstance(role, str) else role
    if r in (AgentRole.FRONTEND,):
        return "gpt"
    if r in (AgentRole.PM, AgentRole.SECURITY):
        return "gemini"
    return "claude"


def model_for_role(role: AgentRole | str) -> str:
    f = _family(role)
    return {"claude": _CLAUDE_MODEL, "gpt": _GPT_MODEL, "gemini": _GEMINI_MODEL}[f]


class LLMMessage(BaseModel):
    role: str       # system | user | assistant
    content: str


class LLMResponse(BaseModel):
    content: str
    model: str
    role: AgentRole
    prompt_tokens: int
    completion_tokens: int
    total_tokens: int


# ── Claude (Anthropic Messages API) ──────────────────────────────────────────

async def _claude_chat(messages: list[LLMMessage], max_tokens: int, temperature: float) -> dict:
    system = next((m.content for m in messages if m.role == "system"), None)
    user_msgs = [{"role": m.role, "content": m.content} for m in messages if m.role != "system"]
    body: dict[str, Any] = {
        "model": _CLAUDE_MODEL,
        "messages": user_msgs,
        "max_tokens": max_tokens,
        "stream": False,
    }
    if system:
        body["system"] = system

    headers = {**_COMMON_HEADERS, "Authorization": f"Bearer {_KIE_KEY()}"}
    async with httpx.AsyncClient(timeout=120) as client:
        r = await client.post(_CLAUDE_ENDPOINT, headers=headers, json=body)
        r.raise_for_status()
        return r.json()


def _claude_text(data: dict) -> tuple[str, int, int]:
    content = data.get("content", [])
    text = content[0].get("text", "") if isinstance(content, list) and content else str(content)
    usage = data.get("usage", {})
    return text, usage.get("input_tokens", 0), usage.get("output_tokens", 0)


# ── Gemini (OpenAI-compatible) ────────────────────────────────────────────────

async def _gemini_chat(messages: list[LLMMessage], max_tokens: int, temperature: float) -> dict:
    oai_msgs = [{"role": m.role if m.role != "system" else "user", "content": m.content} for m in messages]
    body = {"messages": oai_msgs, "stream": False, "reasoning_effort": "low"}

    headers = {**_COMMON_HEADERS, "Authorization": f"Bearer {_KIE_KEY()}"}
    gemini_url = f"https://api.kie.ai/{_GEMINI_MODEL}/v1/chat/completions"
    async with httpx.AsyncClient(timeout=120) as client:
        r = await client.post(gemini_url, headers=headers, json=body)
        r.raise_for_status()
        return r.json()


def _gemini_text(data: dict) -> tuple[str, int, int]:
    choices = data.get("choices", [{}])
    text = choices[0].get("message", {}).get("content", "") if choices else ""
    usage = data.get("usage", {})
    return text, usage.get("prompt_tokens", 0), usage.get("completion_tokens", 0)


# ── GPT-5 (OpenAI Responses API) ──────────────────────────────────────────────

async def _gpt_chat(messages: list[LLMMessage], max_tokens: int, temperature: float) -> dict:
    input_msgs = [
        {"role": m.role, "content": [{"type": "input_text", "text": m.content}]}
        for m in messages if m.role != "system"
    ]
    body = {"model": _GPT_MODEL, "input": input_msgs, "stream": False}

    headers = {**_COMMON_HEADERS, "Authorization": f"Bearer {_KIE_KEY()}"}
    async with httpx.AsyncClient(timeout=120) as client:
        r = await client.post(_GPT_ENDPOINT, headers=headers, json=body)
        r.raise_for_status()
        return r.json()


def _gpt_text(data: dict) -> tuple[str, int, int]:
    # Responses API returns output array
    output = data.get("output", [])
    text = ""
    for item in output:
        if item.get("type") == "message":
            for part in item.get("content", []):
                if part.get("type") == "output_text":
                    text += part.get("text", "")
    usage = data.get("usage", {})
    return text, usage.get("input_tokens", 0), usage.get("output_tokens", 0)


# ── Unified client ─────────────────────────────────────────────────────────────

class KieAIClient:
    """Unified kie.ai client — routes to the correct endpoint per model family."""

    def model_for_role(self, role: AgentRole | str) -> str:
        return model_for_role(role)

    async def chat(
        self,
        messages: list[LLMMessage],
        role: AgentRole | str,
        temperature: float = 0.2,
        max_tokens: int = 8192,
        **_: Any,
    ) -> LLMResponse:
        family = _family(role)
        model = model_for_role(role)

        if family == "claude":
            data = await _claude_chat(messages, max_tokens, temperature)
            text, pt, ct = _claude_text(data)
        elif family == "gemini":
            data = await _gemini_chat(messages, max_tokens, temperature)
            text, pt, ct = _gemini_text(data)
        else:
            data = await _gpt_chat(messages, max_tokens, temperature)
            text, pt, ct = _gpt_text(data)

        return LLMResponse(
            content=text,
            model=model,
            role=AgentRole(role) if isinstance(role, str) else role,
            prompt_tokens=pt,
            completion_tokens=ct,
            total_tokens=pt + ct,
        )

    async def chat_stream(
        self,
        messages: list[LLMMessage],
        role: AgentRole | str,
        temperature: float = 0.2,
        max_tokens: int = 8192,
    ) -> AsyncGenerator[str, None]:
        """Yield text chunks. Falls back to single response for non-streaming families."""
        resp = await self.chat(messages, role, temperature, max_tokens)
        yield resp.content


_client_instance: KieAIClient | None = None


def get_llm_client() -> KieAIClient:
    global _client_instance
    if _client_instance is None:
        _client_instance = KieAIClient()
    return _client_instance
