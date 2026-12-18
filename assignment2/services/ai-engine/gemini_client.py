"""Direct Gemini API streaming & 768-dim Matryoshka embedding functions (No OpenRouter)."""

from __future__ import annotations

import json
import time
from typing import Any, Callable, TypeVar

from google import genai
from google.genai import errors as genai_errors
from google.genai import types
from pydantic import BaseModel

from schemas import (
    CatchUpBriefPayload,
    KnowledgeCardPayload,
    ProjectRefreshPayload,
    UnderstandingTabPayload,
)
from validator import validate_and_diagnose

FLASH_MODEL = "gemini-2.5-flash"
HYDROGEN_MODEL = "gemini-4-hydrogen"
EMBEDDING_MODEL = "gemini-embedding-001"
MATRYOSHKA_DIMS = 768
TRANSIENT_CODES = {429, 500, 503, 504}

TModel = TypeVar("TModel", bound=BaseModel)
EventEmitter = Callable[[dict[str, Any]], None]


def _stream_once(
    client: genai.Client,
    model: str,
    prompt: str,
    schema_cls: type[BaseModel],
    api_retries: int = 3,
    sleep_fn: Callable[[float], None] = time.sleep,
    on_event: EventEmitter | None = None,
) -> str:
    for attempt in range(1, api_retries + 1):
        try:
            stream = client.models.generate_content_stream(
                model=model,
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=schema_cls,
                    temperature=0.2,
                ),
            )
            chunks: list[str] = []
            char_count = 0
            for chunk in stream:
                text = chunk.text or ""
                if text:
                    chunks.append(text)
                    char_count += len(text)
                    if on_event:
                        on_event(
                            {
                                "stage": "progress",
                                "label": f"Streaming validated structure from {model} ({char_count} chars)…",
                            }
                        )
            return "".join(chunks)
        except genai_errors.APIError as exc:
            if exc.code in TRANSIENT_CODES and attempt < api_retries:
                delay = float(2**attempt)
                if on_event:
                    on_event(
                        {
                            "stage": "retrying",
                            "label": f"{model} busy ({exc.code}); retrying in {int(delay)}s…",
                        }
                    )
                sleep_fn(delay)
                continue
            raise
    raise RuntimeError(f"Exhausted API retries for {model}")


def stream_validated_json(
    client: genai.Client,
    prompt: str,
    schema_cls: type[TModel],
    primary_model: str,
    fallback_model: str | None = None,
    max_validation_retries: int = 3,
    api_retries: int = 3,
    sleep_fn: Callable[[float], None] = time.sleep,
    on_event: EventEmitter | None = None,
) -> TModel:
    """Stream JSON from Gemini, fallback on persistent 503, and self-correct schema errors."""
    active_model = primary_model
    current_prompt = prompt

    if on_event:
        on_event({"stage": "start", "label": f"Connecting to {active_model}…"})

    for val_attempt in range(1, max_validation_retries + 1):
        try:
            raw_text = _stream_once(
                client=client,
                model=active_model,
                prompt=current_prompt,
                schema_cls=schema_cls,
                api_retries=api_retries,
                sleep_fn=sleep_fn,
                on_event=on_event,
            )
        except genai_errors.APIError as exc:
            if (
                fallback_model
                and active_model != fallback_model
                and exc.code in TRANSIENT_CODES
            ):
                active_model = fallback_model
                if on_event:
                    on_event(
                        {
                            "stage": "retrying",
                            "label": f"Primary model unavailable; falling back to {active_model}…",
                        }
                    )
                raw_text = _stream_once(
                    client=client,
                    model=active_model,
                    prompt=current_prompt,
                    schema_cls=schema_cls,
                    api_retries=api_retries,
                    sleep_fn=sleep_fn,
                    on_event=on_event,
                )
            else:
                raise

        diagnosis = validate_and_diagnose(raw_text, schema_cls, original_prompt=prompt)
        if diagnosis.is_valid and diagnosis.data is not None:
            if on_event:
                on_event(
                    {
                        "stage": "complete",
                        "label": f"Validated {schema_cls.__name__} cleanly.",
                        "payload": diagnosis.data.model_dump(),
                    }
                )
            return diagnosis.data

        if val_attempt < max_validation_retries and diagnosis.correction_prompt:
            if on_event:
                on_event(
                    {
                        "stage": "retrying",
                        "label": f"Refining JSON structure (attempt {val_attempt + 1}/{max_validation_retries})…",
                    }
                )
            current_prompt = diagnosis.correction_prompt
            continue

        raise ValueError(
            f"Validation failed for {schema_cls.__name__} after {max_validation_retries} attempts:\n"
            f"{diagnosis.diagnostic_report}"
        )

    raise ValueError(f"Unable to produce valid {schema_cls.__name__}")


# ---------------------------------------------------------------------------
# QueinB Workload Functions (PDP Section 5.7 Model Split)
# ---------------------------------------------------------------------------


def generate_knowledge_card_stream(
    client: genai.Client,
    bookmark_context: dict[str, Any],
    on_event: EventEmitter | None = None,
) -> KnowledgeCardPayload:
    """Workload 1: Gemini Flash for Attention-Weighted Knowledge Card & Trail Summary."""
    prompt = (
        "You are QueinB's Knowledge Card synthesis engine. "
        "Using the attention-pruned webpage text, highlights, User Insight, and surrounding "
        "click-linked foraging trail, generate a clean Knowledge Card JSON.\n\n"
        f"Context:\n{json.dumps(bookmark_context, indent=2)}"
    )
    return stream_validated_json(
        client=client,
        prompt=prompt,
        schema_cls=KnowledgeCardPayload,
        primary_model=FLASH_MODEL,
        on_event=on_event,
    )


def refresh_project_cards_stream(
    client: genai.Client,
    project_context: dict[str, Any],
    on_event: EventEmitter | None = None,
) -> ProjectRefreshPayload:
    """Workload 2: Gemini Flash batched synergy refresh across all project cards."""
    prompt = (
        "You are QueinB's Project-Wide Synergy Refresh engine. "
        "Refresh the personal takeaways, concept weights, reading depth, and cross-card "
        "connections for all of the member's Knowledge Cards in this Project simultaneously.\n\n"
        f"Project Cards & Latest Foraging Events:\n{json.dumps(project_context, indent=2)}"
    )
    return stream_validated_json(
        client=client,
        prompt=prompt,
        schema_cls=ProjectRefreshPayload,
        primary_model=FLASH_MODEL,
        on_event=on_event,
    )


def generate_understanding_tab_stream(
    client: genai.Client,
    project_goal: str,
    cards: list[dict[str, Any]],
    user_corrections: list[dict[str, Any]],
    on_event: EventEmitter | None = None,
) -> UnderstandingTabPayload:
    """Workload 3: Gemini 4 Hydrogen (Flash fallback) for Private Understanding Tab."""
    prompt = (
        "You are QueinB's private Understanding Tab narrator. "
        "Express in plain, clear words what this researcher has understood so far relative "
        "to the Project goal. Strictly honor and adapt to all saved user corrections below.\n\n"
        f"Project Goal: {project_goal}\n"
        f"Saved User Corrections (MUST override conflicting guesses):\n"
        f"{json.dumps(user_corrections, indent=2)}\n\n"
        f"Member's Knowledge Cards:\n{json.dumps(cards, indent=2)}"
    )
    return stream_validated_json(
        client=client,
        prompt=prompt,
        schema_cls=UnderstandingTabPayload,
        primary_model=HYDROGEN_MODEL,
        fallback_model=FLASH_MODEL,
        on_event=on_event,
    )


def generate_catch_up_brief_stream(
    client: genai.Client,
    project_name: str,
    project_goal: str,
    cards: list[dict[str, Any]],
    viewer_user_id: str | None,
    on_event: EventEmitter | None = None,
) -> CatchUpBriefPayload:
    """Workload 4: Gemini 4 Hydrogen (Flash fallback) for Project Catch-Up Brief ('Waggle Dance')."""
    # Defense-in-depth privacy filter: strip any card not explicitly marked project_level!
    shared_only = [c for c in cards if c.get("visibility") == "project_level"]
    prompt = (
        "You are QueinB Intelligence — the Queen Bee of this research hive. "
        "Synthesize the team's Collective Understanding ('honey'), describe where each "
        "member stands without ever ranking, scoring, or supervising workers, and propose "
        "a waggle-dance Suggested Reading Path for the viewer.\n\n"
        f"Project: {project_name}\nGoal: {project_goal}\n"
        f"Viewer User ID: {viewer_user_id or 'public_read_only_visitor'}\n"
        f"Shared Project-Level Cards Only:\n{json.dumps(shared_only, indent=2)}"
    )
    return stream_validated_json(
        client=client,
        prompt=prompt,
        schema_cls=CatchUpBriefPayload,
        primary_model=HYDROGEN_MODEL,
        fallback_model=FLASH_MODEL,
        on_event=on_event,
    )


def embed_concepts_768(client: genai.Client, concept_texts: list[str]) -> list[list[float]]:
    """Workload 5: Matryoshka 768-dimensional concept embeddings via gemini-embedding-001."""
    if not concept_texts:
        return []
    resp = client.models.embed_content(
        model=EMBEDDING_MODEL,
        contents=concept_texts,
        config=types.EmbedContentConfig(output_dimensionality=MATRYOSHKA_DIMS),
    )
    return [list(emb.values) for emb in (resp.embeddings or [])]
