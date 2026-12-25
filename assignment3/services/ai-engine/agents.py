"""Concrete QueinB Agents built on the session3/code5.py run_agent() loop."""

from __future__ import annotations

import json
from typing import Any

from google import genai

from agent_core import (
    ConsoleLogger,
    EMBEDDING_MODEL,
    EventEmitter,
    FLASH_MODEL,
    HYDROGEN_MODEL,
    MATRYOSHKA_DIMS,
    call_llm,
    default_console_logger,
    parse_llm_response,
    run_agent,
)
from google.genai import types
from schemas import (
    CatchUpBriefPayload,
    CombOrganizerPayload,
    KnowledgeCardPayload,
    SelectiveSynergyPayload,
    UnderstandingTabPayload,
    WisdomTracerPayload,
)
from tools_registry import build_hive_tools


def run_queen_bee_synthesis_agent(
    client: genai.Client,
    context: dict[str, Any],
    on_event: EventEmitter | None = None,
    logger: ConsoleLogger = default_console_logger,
    sleep_fn: Any = None,
) -> tuple[CatchUpBriefPayload, int]:
    """Queen Bee Synthesis Agent (S7): Investigates shared cards, detects claim reinforcements
    and contradictions, and pours the Project Catch-Up Brief without ranking workers.
    """
    tools = build_hive_tools(context)
    queen_tools = {
        k: tools[k]
        for k in (
            "list_project_concepts",
            "search_shared_cards",
            "read_card_and_trail",
            "detect_claim_conflicts",
        )
    }
    tool_docs = (
        "1. list_project_concepts(project_id: str = '') -> str\n"
        "   List high-level concepts, members, and shared Project-level card IDs.\n"
        "2. search_shared_cards(query: str = '') -> str\n"
        "   Search shared Project-level cards by keyword.\n"
        "3. read_card_and_trail(bookmark_id: str) -> str\n"
        "   Read a shared card's full claims, takeaways, and context.\n"
        "4. detect_claim_conflicts(card_ids: list[str] = []) -> str\n"
        "   Compare claims across teammates' shared cards to spot reinforcements or contradictions."
    )
    role = (
        "You are QueinB Intelligence — the Queen Bee of this research hive. "
        "You have a strict 3-iteration budget: "
        "(1) call list_project_concepts to see members and shared cards, "
        "(2) call detect_claim_conflicts with all shared card IDs to compare claims and insights in one step, "
        "and (3) return the final {'answer': ...} Catch-Up Brief JSON surfacing reinforcements and contradictions, "
        "describing where each member stands WITHOUT ever scoring or ranking workers, and providing a Suggested Reading Path."
    )
    viewer = context.get("viewerUserId") or "public_read_only_visitor"
    query = (
        f"Synthesize the Project Catch-Up Brief for project '{context.get('projectName', '')}' "
        f"(Goal: {context.get('projectGoal', '')}) for viewer '{viewer}'."
    )
    kwargs = {"sleep_fn": sleep_fn} if sleep_fn is not None else {}
    return run_agent(
        agent_name="queen_bee_synthesis",
        client=client,
        user_query=query,
        role_instructions=role,
        tool_descriptions=tool_docs,
        tools=queen_tools,
        answer_schema_cls=CatchUpBriefPayload,
        primary_model=HYDROGEN_MODEL,
        fallback_model=FLASH_MODEL,
        max_iterations=3,
        on_event=on_event,
        logger=logger,
        **kwargs,
    )


def run_selective_synergy_agent(
    client: genai.Client,
    context: dict[str, Any],
    on_event: EventEmitter | None = None,
    logger: ConsoleLogger = default_console_logger,
    sleep_fn: Any = None,
) -> tuple[SelectiveSynergyPayload, int]:
    """Selective Synergy Agent: Identifies the 2–4 affected cards and updates unpinned personal parts."""
    tools = build_hive_tools(context)
    synergy_tools = {"find_affected_cards": tools["find_affected_cards"]}
    tool_docs = (
        "1. find_affected_cards(recent_topic: str = '') -> str\n"
        "   Find the subset of cards in this project affected by recent Local Wisdom, including their pinnedFields."
    )
    role = (
        "You are QueinB's Selective Synergy Agent. Inspect which cards are genuinely affected "
        "by recent foraging and return updated personal parts ONLY for those affected cards."
    )
    query = f"Refresh affected cards in project '{context.get('projectName', '')}'."
    kwargs = {"sleep_fn": sleep_fn} if sleep_fn is not None else {}
    return run_agent(
        agent_name="selective_synergy",
        client=client,
        user_query=query,
        role_instructions=role,
        tool_descriptions=tool_docs,
        tools=synergy_tools,
        answer_schema_cls=SelectiveSynergyPayload,
        primary_model=FLASH_MODEL,
        max_iterations=5,
        on_event=on_event,
        logger=logger,
        **kwargs,
    )


def run_wisdom_tracer_agent(
    client: genai.Client,
    context: dict[str, Any],
    on_event: EventEmitter | None = None,
    logger: ConsoleLogger = default_console_logger,
    sleep_fn: Any = None,
) -> tuple[WisdomTracerPayload, int]:
    """Wisdom Tracer Agent (S8): Decodes Objective alignment & Latent Wisdom Themes from
    30-day Local Wisdom packets + bookmark User Insights.
    """
    tools = build_hive_tools(context)
    tracer_tools = {"scan_local_wisdom_and_insights": tools["scan_local_wisdom_and_insights"]}
    tool_docs = (
        "1. scan_local_wisdom_and_insights(retention_days: int = 30) -> str\n"
        "   Retrieve the user's 30-day Local Wisdom packets (including unbookmarked detours) and bookmark User Insights."
    )
    role = (
        "You are QueinB's private Wisdom Tracer Agent. Use scan_local_wisdom_and_insights to inspect "
        "both declared objective progress and recurring detours/User Insights, then decode clean, "
        "relatable Latent Wisdom Themes ('Unspoken Ragas') with their season and supporting evidence."
    )
    query = (
        f"Trace objective coverage and decode Latent Wisdom Themes for project "
        f"'{context.get('projectName', '')}' (Goal: {context.get('projectGoal', '')})."
    )
    kwargs = {"sleep_fn": sleep_fn} if sleep_fn is not None else {}
    return run_agent(
        agent_name="wisdom_tracer",
        client=client,
        user_query=query,
        role_instructions=role,
        tool_descriptions=tool_docs,
        tools=tracer_tools,
        answer_schema_cls=WisdomTracerPayload,
        primary_model=FLASH_MODEL,
        max_iterations=5,
        on_event=on_event,
        logger=logger,
        **kwargs,
    )


def run_understanding_calibration_agent(
    client: genai.Client,
    context: dict[str, Any],
    on_event: EventEmitter | None = None,
    logger: ConsoleLogger = default_console_logger,
    sleep_fn: Any = None,
) -> tuple[UnderstandingTabPayload, int]:
    """Understanding Calibration Agent (S6): Adapts plain-words Understanding Tab to user corrections."""
    tools = build_hive_tools(context)
    cal_tools = {
        "get_saved_user_corrections": tools["get_saved_user_corrections"],
        "find_affected_cards": tools["find_affected_cards"],
    }
    tool_docs = (
        "1. get_saved_user_corrections() -> str\n"
        "   Fetch the user's confirmed, disputed, or rewritten Understanding Corrections.\n"
        "2. find_affected_cards(recent_topic: str = '') -> str\n"
        "   Inspect the user's Knowledge Cards in this project."
    )
    role = (
        "You are QueinB's private Understanding Calibration Agent. Check the user's saved corrections "
        "and cards, and write a plain-words Understanding Tab that strictly honors every user correction."
    )
    query = f"Calibrate Understanding Tab relative to goal: {context.get('projectGoal', '')}"
    kwargs = {"sleep_fn": sleep_fn} if sleep_fn is not None else {}
    return run_agent(
        agent_name="understanding_calibration",
        client=client,
        user_query=query,
        role_instructions=role,
        tool_descriptions=tool_docs,
        tools=cal_tools,
        answer_schema_cls=UnderstandingTabPayload,
        primary_model=HYDROGEN_MODEL,
        fallback_model=FLASH_MODEL,
        max_iterations=6,
        on_event=on_event,
        logger=logger,
        **kwargs,
    )


def run_comb_organizer_agent(
    client: genai.Client,
    context: dict[str, Any],
    on_event: EventEmitter | None = None,
    logger: ConsoleLogger = default_console_logger,
    sleep_fn: Any = None,
) -> tuple[CombOrganizerPayload, int]:
    """Comb Organizer Agent (S1): Matches active webpage against real Themes/Projects/Tasks."""
    tools = build_hive_tools(context)
    comb_tools = {"list_user_hives_and_tasks": tools["list_user_hives_and_tasks"]}
    tool_docs = (
        "1. list_user_hives_and_tasks() -> str\n"
        "   List the user's real Projects (with themeId and goal) and Tasks."
    )
    role = (
        "You are QueinB's Comb Organizer Agent. Call list_user_hives_and_tasks first and match "
        "the webpage to an existing Theme/Project/Task ID (never invent nonexistent IDs)."
    )
    query = f"Match webpage: {context.get('title', '')} ({context.get('url', '')})"
    kwargs = {"sleep_fn": sleep_fn} if sleep_fn is not None else {}
    return run_agent(
        agent_name="comb_organizer",
        client=client,
        user_query=query,
        role_instructions=role,
        tool_descriptions=tool_docs,
        tools=comb_tools,
        answer_schema_cls=CombOrganizerPayload,
        primary_model=FLASH_MODEL,
        max_iterations=5,
        on_event=on_event,
        logger=logger,
        **kwargs,
    )


def extract_single_knowledge_card(
    client: genai.Client,
    bookmark_context: dict[str, Any],
    logger: ConsoleLogger = default_console_logger,
) -> KnowledgeCardPayload:
    """Direct single-card extraction with console log & Pydantic validation."""
    sys_prompt = (
        "You are QueinB's Knowledge Card extractor. Return ONLY valid JSON matching:\n"
        f"{json.dumps(KnowledgeCardPayload.model_json_schema(), indent=2)}"
    )
    prompt = f"Extract Knowledge Card from:\n{json.dumps(bookmark_context, indent=2)}"
    logger(f"\n[KnowledgeCard Extractor] Calling {FLASH_MODEL} for '{bookmark_context.get('title')}'")
    raw = call_llm(client, prompt, sys_prompt, model=FLASH_MODEL, logger=logger)
    logger(f"LLM Response: {raw}")
    parsed = parse_llm_response(raw)
    return KnowledgeCardPayload.model_validate(parsed)


def embed_concepts_768(client: genai.Client, texts: list[str]) -> list[list[float]]:
    if not texts:
        return []
    resp = client.models.embed_content(
        model=EMBEDDING_MODEL,
        contents=texts,
        config=types.EmbedContentConfig(output_dimensionality=MATRYOSHKA_DIMS),
    )
    return [list(emb.values) for emb in (resp.embeddings or [])]
