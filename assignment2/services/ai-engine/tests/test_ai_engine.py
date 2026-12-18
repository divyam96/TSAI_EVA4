"""Unit tests for QueinB's Python Gemini streaming, JSON validation, fallback & privacy guards."""

from __future__ import annotations

import json
from pathlib import Path
import sys
from types import SimpleNamespace

import pytest
from google.genai import errors as genai_errors

ENGINE_DIR = Path(__file__).resolve().parents[1]
if str(ENGINE_DIR) not in sys.path:
    sys.path.insert(0, str(ENGINE_DIR))

from gemini_client import (  # noqa: E402
    EMBEDDING_MODEL,
    FLASH_MODEL,
    HYDROGEN_MODEL,
    MATRYOSHKA_DIMS,
    embed_concepts_768,
    generate_catch_up_brief_stream,
    generate_understanding_tab_stream,
    stream_validated_json,
)
from schemas import CatchUpBriefPayload, KnowledgeCardPayload, UnderstandingTabPayload  # noqa: E402
from validator import validate_and_diagnose  # noqa: E402


def _sample_card_payload() -> dict:
    return {
        "aiSummary": "Attention-weighted DOM pruning reduces LLM tokens by 68% while keeping raw scroll telemetry local.",
        "keyClaims": ["68% token savings via passage-level dwell filtering."],
        "personalTakeaways": ["Filter skimmed sections to headings inside Chrome MV3."],
        "concepts": [{"name": "Attention Pruning", "weight": 0.94}],
        "readingDepth": "deep",
        "connections": ["Pairs with streaming JSON repair loop."],
        "aiTrailSummary": "Deep-read arXiv pruning paper after checking Chrome Gemini Nano docs.",
    }


def test_validator_catches_syntax_and_schema_errors() -> None:
    bad_syntax = '{\n  "aiSummary": "Broken trailing comma",\n}'
    diag1 = validate_and_diagnose(bad_syntax, KnowledgeCardPayload)
    assert not diag1.is_valid
    assert diag1.error_kind == "json_syntax"
    assert "^" in (diag1.diagnostic_report or "")

    bad_schema = _sample_card_payload()
    bad_schema["concepts"] = [{"name": "Invalid Weight", "weight": 1.7}]
    diag2 = validate_and_diagnose(json.dumps(bad_schema), KnowledgeCardPayload)
    assert not diag2.is_valid
    assert diag2.error_kind == "schema_validation"
    assert "$.concepts[0].weight" in (diag2.diagnostic_report or "")


def test_stream_validated_json_self_corrects_on_second_attempt() -> None:
    outputs = [
        '```json\n{"aiSummary": "Too short"}\n```',
        json.dumps(_sample_card_payload()),
    ]
    prompts: list[str] = []
    events: list[dict] = []

    class FakeModels:
        def generate_content_stream(self, *, model: str, contents: str, config: object):
            prompts.append(contents)
            payload = outputs[len(prompts) - 1]
            yield SimpleNamespace(text=payload[:25])
            yield SimpleNamespace(text=payload[25:])

    client = SimpleNamespace(models=FakeModels())
    res = stream_validated_json(
        client=client,  # type: ignore[arg-type]
        prompt="Extract Knowledge Card",
        schema_cls=KnowledgeCardPayload,
        primary_model=FLASH_MODEL,
        sleep_fn=lambda _s: None,
        on_event=events.append,
    )
    assert res.readingDepth == "deep"
    assert len(prompts) == 2
    assert "Pydantic Schema Validation Error" in prompts[1]
    assert events[-1]["stage"] == "complete"


def test_hydrogen_falls_back_to_flash_on_503_unavailable() -> None:
    called_models: list[str] = []
    valid_tab = {
        "overview": "You have a strong grasp of attention pruning and streaming JSON repair.",
        "statements": [
            {
                "id": "st-1",
                "category": "solid_grasp",
                "text": "You understand on-device Attention-Weighted Context Pruning.",
                "supportingBookmarkIds": ["bm-1"],
            }
        ],
    }

    class FakeModels:
        def generate_content_stream(self, *, model: str, contents: str, config: object):
            called_models.append(model)
            if model == HYDROGEN_MODEL:
                raise genai_errors.ServerError(
                    503,
                    {"error": {"code": 503, "message": "High demand", "status": "UNAVAILABLE"}},
                )
            yield SimpleNamespace(text=json.dumps(valid_tab))

    client = SimpleNamespace(models=FakeModels())
    tab = generate_understanding_tab_stream(
        client=client,  # type: ignore[arg-type]
        project_goal="Build ₹0 hive prototype",
        cards=[],
        user_corrections=[{"statementId": "st-1", "action": "confirmed"}],
    )
    assert isinstance(tab, UnderstandingTabPayload)
    assert HYDROGEN_MODEL in called_models
    assert called_models[-1] == FLASH_MODEL


def test_catch_up_brief_strips_private_cards_before_prompting_model() -> None:
    captured_prompts: list[str] = []
    valid_brief = {
        "collectiveUnderstanding": "The hive understands on-device pruning and 768d embeddings.",
        "memberStandings": [
            {
                "userId": "user-tenzin",
                "displayName": "Tenzin Dorje",
                "avatarInitials": "TD",
                "focusSummary": "Researching on-device attention pruning.",
                "recentActivity": "Shared 1 Project-level card.",
                "sharedCardCount": 1,
            }
        ],
        "viewerPosition": "Up to date on pruning.",
        "viewerGaps": [],
        "readingPath": [],
    }

    class FakeModels:
        def generate_content_stream(self, *, model: str, contents: str, config: object):
            captured_prompts.append(contents)
            yield SimpleNamespace(text=json.dumps(valid_brief))

    client = SimpleNamespace(models=FakeModels())
    cards = [
        {"id": "bm-shared", "title": "Shared Pruning Paper", "visibility": "project_level"},
        {"id": "bm-secret", "title": "TOP_SECRET_PRIVATE_DIARY", "visibility": "private"},
    ]
    brief = generate_catch_up_brief_stream(
        client=client,  # type: ignore[arg-type]
        project_name="Hive AI",
        project_goal="Prototype",
        cards=cards,
        viewer_user_id="user-arjun",
    )
    assert isinstance(brief, CatchUpBriefPayload)
    assert "Shared Pruning Paper" in captured_prompts[0]
    assert "TOP_SECRET_PRIVATE_DIARY" not in captured_prompts[0]


def test_embed_concepts_requests_768_matryoshka_dimensions() -> None:
    recorded: dict = {}

    class FakeModels:
        def embed_content(self, *, model: str, contents: list[str], config: object):
            recorded["model"] = model
            recorded["dims"] = config.output_dimensionality
            return SimpleNamespace(embeddings=[SimpleNamespace(values=[0.1] * 768)])

    client = SimpleNamespace(models=FakeModels())
    vecs = embed_concepts_768(client, ["Attention Pruning"])  # type: ignore[arg-type]
    assert recorded["model"] == EMBEDDING_MODEL
    assert recorded["dims"] == MATRYOSHKA_DIMS
    assert len(vecs[0]) == 768
