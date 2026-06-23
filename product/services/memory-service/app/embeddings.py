"""Embedding generation via kie.ai (OpenAI-compatible)."""

import os
from openai import AsyncOpenAI

_client: AsyncOpenAI | None = None

EMBED_MODEL = "text-embedding-3-small"


def _get_client() -> AsyncOpenAI:
    global _client
    if _client is None:
        _client = AsyncOpenAI(
            api_key=os.getenv("KIE_API_KEY"),
            base_url=os.getenv("KIE_BASE_URL", "https://api.kie.ai/v1"),
        )
    return _client


async def embed(text: str) -> list[float]:
    """Return a 1536-dim embedding vector for the given text."""
    client = _get_client()
    response = await client.embeddings.create(
        model=EMBED_MODEL,
        input=text[:8191],  # max token guard
    )
    return response.data[0].embedding


async def embed_batch(texts: list[str]) -> list[list[float]]:
    """Embed multiple texts in one API call."""
    client = _get_client()
    # Truncate each text
    safe_texts = [t[:8191] for t in texts]
    response = await client.embeddings.create(model=EMBED_MODEL, input=safe_texts)
    return [item.embedding for item in sorted(response.data, key=lambda x: x.index)]
