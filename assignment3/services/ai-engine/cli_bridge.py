"""NDJSON CLI bridge: writes code5.py iteration logs to stderr (console) & NDJSON events to stdout."""

from __future__ import annotations

import json
import os
from pathlib import Path
import sys
from typing import Any

from dotenv import load_dotenv
from google import genai

from agent_core import default_console_logger
from agents import (
    extract_single_knowledge_card,
    run_comb_organizer_agent,
    run_queen_bee_synthesis_agent,
    run_selective_synergy_agent,
    run_understanding_calibration_agent,
    run_wisdom_tracer_agent,
)


def emit_ndjson(event: dict[str, Any]) -> None:
    sys.stdout.write(json.dumps(event) + "\n")
    sys.stdout.flush()


def main() -> int:
    load_dotenv(Path(__file__).resolve().parents[2] / ".env")
    load_dotenv()
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        emit_ndjson(
            {
                "stage": "error",
                "label": "GEMINI_API_KEY is not set for QUEINB_AI_MODE=python.",
                "retryable": False,
            }
        )
        return 1

    req = json.loads(sys.stdin.read())
    task = req.get("task")
    ctx = req.get("context") or {}
    client = genai.Client(api_key=api_key)

    try:
        if task == "queen_bee_synthesis":
            run_queen_bee_synthesis_agent(
                client, ctx, on_event=emit_ndjson, logger=default_console_logger
            )
        elif task == "selective_synergy":
            run_selective_synergy_agent(
                client, ctx, on_event=emit_ndjson, logger=default_console_logger
            )
        elif task == "wisdom_tracer":
            run_wisdom_tracer_agent(
                client, ctx, on_event=emit_ndjson, logger=default_console_logger
            )
        elif task == "understanding_calibration":
            run_understanding_calibration_agent(
                client, ctx, on_event=emit_ndjson, logger=default_console_logger
            )
        elif task == "comb_organizer":
            run_comb_organizer_agent(
                client, ctx, on_event=emit_ndjson, logger=default_console_logger
            )
        elif task == "knowledge_card":
            emit_ndjson({"stage": "start", "label": "Extracting Knowledge Card via Gemini Flash…"})
            card = extract_single_knowledge_card(client, ctx, logger=default_console_logger)
            emit_ndjson(
                {
                    "stage": "complete",
                    "label": "Validated Knowledge Card.",
                    "payload": card.model_dump(),
                }
            )
        else:
            emit_ndjson({"stage": "error", "label": f"Unknown task: {task}", "retryable": False})
            return 2
    except Exception as exc:  # noqa: BLE001
        default_console_logger(f"[Agent Error] {exc}")
        emit_ndjson({"stage": "error", "label": str(exc), "retryable": True})
        return 3

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
