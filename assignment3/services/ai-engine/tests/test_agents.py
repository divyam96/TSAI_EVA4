"""Pytest suite for QueinB's code5.py-style Python Agent Engine & Console Iteration Logs."""

from __future__ import annotations

import json
import os
from pathlib import Path
import sys
from types import SimpleNamespace

from dotenv import load_dotenv
import pytest
from google import genai
from google.genai import errors as genai_errors

ENGINE_DIR = Path(__file__).resolve().parents[1]
if str(ENGINE_DIR) not in sys.path:
    sys.path.insert(0, str(ENGINE_DIR))

from agent_core import FLASH_MODEL, HYDROGEN_MODEL, parse_llm_response  # noqa: E402
from agents import (  # noqa: E402
    embed_concepts_768,
    extract_single_knowledge_card,
    run_queen_bee_synthesis_agent,
    run_selective_synergy_agent,
    run_wisdom_tracer_agent,
)

MAX_LIVE_GEMINI_REQUESTS = 1  # Strictly < 2 live Gemini API requests per test run


@pytest.fixture(autouse=True)
def _block_accidental_live_gemini_calls(monkeypatch: pytest.MonkeyPatch, request: pytest.FixtureRequest) -> None:
    """Prevent unit tests from accidentally making live Gemini API requests."""
    if request.node.get_closest_marker("live_gemini"):
        return

    def _forbid_client(*args: object, **kwargs: object) -> None:
        raise AssertionError(
            "Unit tests must not instantiate a live google.genai.Client (0 live API calls allowed)."
        )

    monkeypatch.setattr(genai, "Client", _forbid_client)


def _sample_hive_context() -> dict:
    return {
        "projectId": "proj-family-solar",
        "projectName": "Family Rooftop Solar & Battery Plan",
        "projectGoal": "5 kW solar + LFP battery paying back under 5 years.",
        "viewerUserId": "user-rohan",
        "members": [
            {"userId": "user-aarav", "displayName": "Aarav Mehta", "avatarInitials": "AM"},
            {"userId": "user-priya", "displayName": "Priya Nair", "avatarInitials": "PN"},
        ],
        "cards": [
            {
                "id": "bm-solar",
                "title": "5 kW Solar Payback Guide",
                "domain": "cleantechnica.com",
                "creatorName": "Aarav Mehta",
                "visibility": "project_level",
                "userInsight": "4.0-yr sunny payback.",
                "knowledgeCard": {
                    "pagePart": {"keyClaims": ["4.0-year sunny payback"]},
                    "personalPart": {"concepts": [{"name": "5 kW Solar", "weight": 0.9}]},
                    "pinnedFields": ["personalTakeaways"],
                },
            },
            {
                "id": "bm-monsoon",
                "title": "Monsoon Solar Output Drop",
                "domain": "pv-magazine.com",
                "creatorName": "Priya Nair",
                "visibility": "project_level",
                "userInsight": "Monsoon stretches pre-subsidy payback to 5.2 years.",
                "knowledgeCard": {
                    "pagePart": {"keyClaims": ["5.2-year monsoon payback"]},
                    "personalPart": {"concepts": [{"name": "Monsoon Drop", "weight": 0.95}]},
                    "pinnedFields": [],
                },
            },
            {
                "id": "bm-private-fd",
                "title": "TOP_SECRET_BANK_FD_NOTE",
                "domain": "private.local",
                "creatorName": "Aarav Mehta",
                "visibility": "private",
                "userInsight": "Secret ₹2.5L bank FD maturity.",
            },
        ],
        "events": [
            {
                "id": "evt-rain",
                "title": "Rooftop Rainwater Filter for Solar Rinsing & Gardens",
                "domain": "rainwaterharvesting.org",
                "localWisdom": {
                    "takeaway": "Soft rainwater rinses panels without scale and waters herbs.",
                    "objectiveAlignment": "detour",
                },
            }
        ],
    }


def test_parse_llm_response_handles_code_fences_and_prose() -> None:
    raw = 'Sure! Here is the tool call:\n```json\n{"tool_name": "list_project_concepts", "tool_arguments": {}}\n```'
    parsed = parse_llm_response(raw)
    assert parsed["tool_name"] == "list_project_concepts"


def test_queen_bee_agent_runs_multi_step_tool_loop_logs_iterations_and_blocks_private_cards() -> None:
    ctx = _sample_hive_context()
    console_lines: list[str] = []
    ui_events: list[dict] = []

    llm_turns = [
        # Iteration 1: Call list_project_concepts (verifies privateCardsBlockedInCode == 1)
        json.dumps({"tool_name": "list_project_concepts", "tool_arguments": {"project_id": "proj-family-solar"}}),
        # Iteration 2: Attempt to read the PRIVATE card -> tool must physically block it!
        json.dumps({"tool_name": "read_card_and_trail", "tool_arguments": {"bookmark_id": "bm-private-fd"}}),
        # Iteration 3: Final validated answer within the strict 3-iteration brief cap
        json.dumps(
            {
                "answer": {
                    "collectiveUnderstanding": "5 kW solar + LFP battery works well once monsoon clouds are factored in.",
                    "claimComparisons": [
                        {
                            "type": "contradiction",
                            "summary": "Aarav's 4.0-yr sunny payback vs Priya's 5.2-yr monsoon log.",
                            "cardIds": ["bm-solar", "bm-monsoon"],
                        }
                    ],
                    "memberStandings": [
                        {
                            "userId": "user-aarav",
                            "displayName": "Aarav Mehta",
                            "avatarInitials": "AM",
                            "focusSummary": "5 kW panel sizing.",
                            "recentActivity": "Shared 1 card.",
                            "sharedCardCount": 1,
                        }
                    ],
                    "viewerPosition": "Ready to review monsoon numbers.",
                    "viewerGaps": ["Monsoon output drop"],
                    "readingPath": [
                        {
                            "step": 1,
                            "bookmarkId": "bm-monsoon",
                            "title": "Monsoon Solar Output Drop",
                            "domain": "pv-magazine.com",
                            "creatorName": "Priya Nair",
                            "reason": "Explains rainy-season kWh drop.",
                        }
                    ],
                }
            }
        ),
    ]
    turn_idx = {"i": 0}
    seen_prompts: list[str] = []

    class FakeModels:
        def generate_content(self, *, model: str, contents: str, config: object):
            seen_prompts.append(contents)
            reply = llm_turns[turn_idx["i"]]
            turn_idx["i"] += 1
            return SimpleNamespace(text=reply)

    client = SimpleNamespace(models=FakeModels())
    brief, iters = run_queen_bee_synthesis_agent(
        client=client,  # type: ignore[arg-type]
        context=ctx,
        on_event=ui_events.append,
        logger=console_lines.append,
        sleep_fn=lambda _s: None,
    )

    assert iters == 3
    assert brief.claimComparisons[0].type == "contradiction"
    joined_logs = "\n".join(console_lines)
    # Verify mandatory code5.py console logs for every iteration (capped at 3)!
    assert "--- Iteration 1/3 ---" in joined_logs
    assert "--- Iteration 3/3 ---" in joined_logs
    assert "LLM Response:" in joined_logs
    assert "Calling tool: list_project_concepts" in joined_logs
    assert "Tool Result:" in joined_logs
    # Verify Private secret text NEVER entered any Tool Result or subsequent prompt!
    assert "Secret ₹2.5L bank FD maturity" not in joined_logs
    assert all("Secret ₹2.5L bank FD maturity" not in p for p in seen_prompts)
    assert ui_events[-1]["stage"] == "complete"


def test_agent_recovers_from_unknown_tool_and_hydrogen_503_fallback() -> None:
    ctx = _sample_hive_context()
    logs: list[str] = []
    called_models: list[str] = []

    turns = [
        # Iteration 1: Hallucinated tool name -> receives error in Tool Result and recovers!
        json.dumps({"tool_name": "nonexistent_tool", "tool_arguments": {}}),
        # Iteration 2: Valid tool call
        json.dumps({"tool_name": "scan_local_wisdom_and_insights", "tool_arguments": {"retention_days": 30}}),
        # Iteration 3: Valid WisdomTracerPayload answer
        json.dumps(
            {
                "answer": {
                    "objectiveCoverageSummary": "Strong coverage of 5 kW sizing plus a rainwater detour.",
                    "decodedThemes": [
                        {
                            "id": "wt-1",
                            "title": "Building a self-reliant, low-waste home",
                            "whyItMatters": "Connects rainwater rinsing to solar efficiency.",
                            "season": "emerging",
                            "projectNames": ["Family Rooftop Solar & Battery Plan"],
                            "evidence": [
                                {
                                    "id": "ev-1",
                                    "sourceType": "unbookmarked_detour",
                                    "title": "Rooftop Rainwater Filter",
                                    "domain": "rainwaterharvesting.org",
                                    "snippet": "Soft rainwater rinses panels without scale.",
                                }
                            ],
                        }
                    ],
                }
            }
        ),
    ]
    idx = {"i": 0}

    class FakeModels:
        def generate_content(self, *, model: str, contents: str, config: object):
            called_models.append(model)
            if len(called_models) == 1:
                raise genai_errors.ClientError(
                    404,
                    {"error": {"code": 404, "message": "Model not found", "status": "NOT_FOUND"}},
                )
            if len(called_models) == 2:
                raise genai_errors.ServerError(
                    503,
                    {"error": {"code": 503, "message": "Busy", "status": "UNAVAILABLE"}},
                )
            out = turns[idx["i"]]
            idx["i"] += 1
            return SimpleNamespace(text=out)

    client = SimpleNamespace(models=FakeModels())
    trace, iters = run_wisdom_tracer_agent(
        client=client,  # type: ignore[arg-type]
        context=ctx,
        logger=logs.append,
        sleep_fn=lambda _s: None,
    )
    assert iters == 3
    assert trace.decodedThemes[0].title == "Building a self-reliant, low-waste home"
    assert called_models[:3] == [
        "gemini-3.5-flash-lite",
        "gemini-3.5-flash",
        "gemini-3.6-flash",
    ]
    assert any("Unknown tool 'nonexistent_tool'" in line for line in logs)


def test_selective_synergy_and_768d_embeddings() -> None:
    ctx = _sample_hive_context()
    logs: list[str] = []
    turns = [
        json.dumps({"tool_name": "find_affected_cards", "tool_arguments": {"recent_topic": "solar"}}),
        json.dumps(
            {
                "answer": {
                    "updatedCards": [
                        {
                            "bookmarkId": "bm-solar",
                            "personalTakeaways": ["Updated connection to monsoon logs."],
                            "concepts": [{"name": "5 kW Solar", "weight": 0.92}],
                            "readingDepth": "deep",
                            "connections": ["Linked with Priya's monsoon card."],
                        }
                    ],
                    "skippedCount": 2,
                }
            }
        ),
    ]
    idx = {"i": 0}

    class FakeModels:
        def generate_content(self, *, model: str, contents: str, config: object):
            out = turns[idx["i"]]
            idx["i"] += 1
            return SimpleNamespace(text=out)

        def embed_content(self, *, model: str, contents: list[str], config: object):
            assert config.output_dimensionality == 768
            return SimpleNamespace(embeddings=[SimpleNamespace(values=[0.25] * 768)])

    client = SimpleNamespace(models=FakeModels())
    res, iters = run_selective_synergy_agent(
        client=client,  # type: ignore[arg-type]
        context=ctx,
        logger=logs.append,
    )
    assert iters == 2
    assert res.skippedCount == 2
    vecs = embed_concepts_768(client, ["5 kW Solar"])  # type: ignore[arg-type]
    assert len(vecs[0]) == 768


@pytest.mark.live_gemini
@pytest.mark.skipif(
    os.getenv("QUEINB_RUN_LIVE_GEMINI_TESTS") != "1",
    reason="Live Gemini smoke test disabled by default (set QUEINB_RUN_LIVE_GEMINI_TESTS=1 to run 1 live request).",
)
def test_live_gemini_single_request_smoke() -> None:
    """Optional live smoke test strictly capped at 1 (<2) Gemini API request."""
    load_dotenv(Path(__file__).resolve().parents[3] / ".env")
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        pytest.skip("GEMINI_API_KEY not configured.")

    real_client = genai.Client(api_key=api_key)
    live_calls = {"count": 0}

    class BudgetedModelsProxy:
        def generate_content(self, *args: object, **kwargs: object):
            live_calls["count"] += 1
            assert (
                live_calls["count"] <= MAX_LIVE_GEMINI_REQUESTS
            ), f"Exceeded live Gemini API budget: {live_calls['count']} (must be < 2)"
            return real_client.models.generate_content(*args, **kwargs)  # type: ignore[arg-type]

    budgeted_client = SimpleNamespace(models=BudgetedModelsProxy())
    card = extract_single_knowledge_card(
        budgeted_client,  # type: ignore[arg-type]
        {
            "title": "5 kW Rooftop Solar Cost & Payback",
            "url": "https://cleantechnica.com/solar-5kw",
            "userInsight": "Covers 20 kWh/day home demand.",
        },
        logger=lambda _line: None,
    )
    assert live_calls["count"] == 1
    assert live_calls["count"] < 2
    assert len(card.keyClaims) >= 1
