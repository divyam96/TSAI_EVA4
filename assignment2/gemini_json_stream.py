"""Simple script to stream and validate a JSON payload from Gemini 4 Hydrogen."""

import argparse
import json
import os
import re
import time
from typing import Literal

from dotenv import load_dotenv
from google import genai
from google.genai import errors as genai_errors
from google.genai import types
from pydantic import BaseModel, Field, ValidationError

MODEL_ID = "gemini-4-hydrogen"
TRANSIENT_STATUS_CODES = {429, 500, 503, 504}


class TopicOverview(BaseModel):
    topic: str = Field(..., min_length=1)
    summary: str = Field(..., min_length=10)
    key_points: list[str] = Field(..., min_length=1)
    difficulty: Literal["beginner", "intermediate", "advanced"]


def clean_json(raw_text: str) -> str:
    """Remove accidental markdown code fences if the model wraps the JSON."""
    text = raw_text.strip()
    match = re.match(r"^```(?:json)?\s*\n?(.*?)\n?\s*```$", text, re.DOTALL | re.IGNORECASE)
    return match.group(1).strip() if match else text


def validate_json(raw_text: str) -> tuple[TopicOverview | None, str | None]:
    """Validate raw JSON text and return (parsed_model, error_report)."""
    cleaned = clean_json(raw_text)
    if not cleaned:
        return None, "Empty response received from model."

    try:
        data = json.loads(cleaned)
    except json.JSONDecodeError as exc:
        lines = cleaned.splitlines() or [""]
        line = lines[min(exc.lineno - 1, len(lines) - 1)]
        pointer = " " * max(0, exc.colno - 1) + "^"
        report = (
            f"JSON syntax error at line {exc.lineno}, column {exc.colno}: {exc.msg}\n"
            f"  {line}\n"
            f"  {pointer}"
        )
        return None, report

    try:
        return TopicOverview.model_validate(data), None
    except ValidationError as exc:
        issues = []
        for err in exc.errors():
            path = ".".join(str(p) for p in err["loc"]) or "root"
            issues.append(f"  - {path}: {err['msg']} (got: {err['input']!r})")
        return None, "Schema validation error:\n" + "\n".join(issues)


def stream_json_response(
    client: genai.Client,
    prompt: str,
    model: str = MODEL_ID,
    api_retries: int = 3,
) -> str:
    """Stream a JSON response from Gemini with backoff on transient 503/429 errors."""
    for attempt in range(1, api_retries + 1):
        try:
            stream = client.models.generate_content_stream(
                model=model,
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=TopicOverview,
                    temperature=0.2,
                ),
            )

            chunks: list[str] = []
            for chunk in stream:
                if chunk.text:
                    print(chunk.text, end="", flush=True)
                    chunks.append(chunk.text)
            print()
            return "".join(chunks)
        except genai_errors.APIError as exc:
            if exc.code in TRANSIENT_STATUS_CODES and attempt < api_retries:
                wait_seconds = 2**attempt
                print(
                    f"\n[Transient {exc.code}] {exc.message} "
                    f"Retrying in {wait_seconds}s ({attempt}/{api_retries})..."
                )
                time.sleep(wait_seconds)
                continue
            raise SystemExit(f"Gemini API error ({exc.code}): {exc.message}") from exc

    raise SystemExit("Exhausted API retries.")


def main() -> None:
    load_dotenv()
    parser = argparse.ArgumentParser(description="Stream validated JSON from Gemini.")
    parser.add_argument("--model", default=MODEL_ID, help=f"Gemini model ID (default: {MODEL_ID})")
    args = parser.parse_args()

    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise SystemExit("Set GEMINI_API_KEY in your environment or assignment2/.env")

    client = genai.Client(api_key=api_key)
    prompt = "Give me a concise overview of how REST APIs work for a beginner."
    max_retries = 3

    current_prompt = prompt
    for attempt in range(1, max_retries + 1):
        print(f"\n--- Streaming from {args.model} (attempt {attempt}/{max_retries}) ---")
        raw_output = stream_json_response(client, current_prompt, model=args.model)

        parsed, error_report = validate_json(raw_output)
        if parsed is not None:
            print("\n--- Validated JSON Payload ---")
            print(parsed.model_dump_json(indent=2))
            return

        print(f"\n[Invalid JSON]\n{error_report}")
        current_prompt = (
            "Your previous JSON response had an error.\n\n"
            f"{error_report}\n\n"
            f"Previous output:\n{raw_output}\n\n"
            f"Please fix the JSON and answer the original request:\n{prompt}"
        )

    raise SystemExit(f"Failed to get valid JSON after {max_retries} attempts.")


if __name__ == "__main__":
    main()
