"""NDJSON stdin/stdout CLI bridge connecting Next.js backend to Python Gemini functions."""

from __future__ import annotations

import json
import os
import sys
from typing import Any

from dotenv import load_dotenv
from google import genai

from gemini_client import (
    generate_catch_up_brief_stream,
    generate_knowledge_card_stream,
    generate_understanding_tab_stream,
    refresh_project_cards_stream,
)


def emit(event: dict[str, Any]) -> None:
    sys.stdout.write(json.dumps(event) + "\n")
    sys.stdout.flush()


def main() -> int:
    load_dotenv()
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        emit(
            {
                "stage": "error",
                "label": "GEMINI_API_KEY is not set for QUEINB_AI_MODE=python.",
                "retryable": False,
            }
        )
        return 1

    raw_req = sys.stdin.read()
    req = json.loads(raw_req)
    task = req.get("task")
    client = genai.Client(api_key=api_key)

    try:
        if task == "knowledge_card":
            generate_knowledge_card_stream(client, req["context"], on_event=emit)
        elif task == "project_refresh":
            refresh_project_cards_stream(client, req["context"], on_event=emit)
        elif task == "understanding_tab":
            generate_understanding_tab_stream(
                client,
                project_goal=req.get("projectGoal", ""),
                cards=req.get("cards", []),
                user_corrections=req.get("corrections", []),
                on_event=emit,
            )
        elif task == "catch_up_brief":
            generate_catch_up_brief_stream(
                client,
                project_name=req.get("projectName", ""),
                project_goal=req.get("projectGoal", ""),
                cards=req.get("cards", []),
                viewer_user_id=req.get("viewerUserId"),
                on_event=emit,
            )
        else:
            emit({"stage": "error", "label": f"Unknown AI task: {task}", "retryable": False})
            return 2
    except Exception as exc:  # noqa: BLE001
        emit({"stage": "error", "label": str(exc), "retryable": True})
        return 3

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
