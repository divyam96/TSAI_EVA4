"""Reusable session3/code5.py Agent Loop with Defensive JSON Parsing & Console Iteration Logs."""

from __future__ import annotations

import json
import re
import sys
import time
from typing import Any, Callable, TypeVar

from google import genai
from google.genai import errors as genai_errors
from google.genai import types
from pydantic import BaseModel, ValidationError

FLASH_MODEL = "gemini-3.5-flash-lite"
HYDROGEN_MODEL = "gemini-4-hydrogen"
EMBEDDING_MODEL = "gemini-embedding-001"
MATRYOSHKA_DIMS = 768
TRANSIENT_CODES = {429, 500, 503, 504}
FALLBACK_CODES = {404, 429, 500, 503, 504}
LIGHTWEIGHT_FALLBACK_MODELS: tuple[str, ...] = (
    "gemini-3.5-flash-lite",
    "gemini-3.5-flash",
    "gemini-3.6-flash",
    "gemini-3.7-flash",
    "gemini-3.8-flash",
    "gemini-3.1-flash-lite",
)

TModel = TypeVar("TModel", bound=BaseModel)
ToolFn = Callable[..., str]
EventEmitter = Callable[[dict[str, Any]], None]
ConsoleLogger = Callable[[str], None]


def default_console_logger(line: str) -> None:
    """Write code5.py-style iteration logs to stderr so stdout stays clean for NDJSON."""
    sys.stderr.write(line + "\n")
    sys.stderr.flush()


def parse_llm_response(text: str) -> dict[str, Any]:
    """Parse LLM JSON response, stripping markdown code fences or surrounding prose (code5.py)."""
    cleaned = (text or "").strip()
    if cleaned.startswith("```"):
        lines = cleaned.split("\n")
        lines = lines[1:-1] if lines and lines[-1].strip() == "```" else lines[1:]
        cleaned = "\n".join(lines).strip()
        if cleaned.lower().startswith("json"):
            cleaned = cleaned[4:].strip()

    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        decoder = json.JSONDecoder()
        for idx, ch in enumerate(cleaned):
            if ch == "{":
                try:
                    obj, _ = decoder.raw_decode(cleaned[idx:])
                    if isinstance(obj, dict):
                        return obj
                except json.JSONDecodeError:
                    continue
        raise ValueError(f"Could not parse LLM JSON response: {cleaned[:240]}")


def _build_candidate_models(
    primary: str, fallback_model: str | None
) -> list[str]:
    ordered: list[str] = []
    for m in (primary, fallback_model, *LIGHTWEIGHT_FALLBACK_MODELS):
        if m and m not in ordered:
            ordered.append(m)
    return ordered


def call_llm(
    client: genai.Client,
    prompt: str,
    system_prompt: str,
    model: str = FLASH_MODEL,
    fallback_model: str | None = None,
    sleep_fn: Callable[[float], None] = time.sleep,
    logger: ConsoleLogger = default_console_logger,
) -> str:
    """Single LLM call with automatic 404/503/429 fallback across lightweight Gemini models."""
    candidates = _build_candidate_models(model, fallback_model)
    candidate_idx = 0
    retries_on_last = 0

    while True:
        active_model = candidates[candidate_idx]
        try:
            response = client.models.generate_content(
                model=active_model,
                contents=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=system_prompt,
                    response_mime_type="application/json",
                    temperature=0.1,
                ),
            )
            return response.text or ""
        except genai_errors.APIError as exc:
            if exc.code in FALLBACK_CODES and candidate_idx + 1 < len(candidates):
                next_model = candidates[candidate_idx + 1]
                logger(
                    f"[Model Fallback] {active_model} returned {exc.code}; switching to {next_model}..."
                )
                candidate_idx += 1
                continue

            if exc.code in TRANSIENT_CODES and retries_on_last < 2:
                retries_on_last += 1
                match = re.search(r"retry in ([\d.]+)s", str(exc))
                wait = float(match.group(1)) + 1.0 if match else float(2**retries_on_last)
                logger(
                    f"Rate/capacity limit ({exc.code}) on {active_model}. Waiting {wait:.0f}s before retry..."
                )
                sleep_fn(wait)
                continue

            raise


def build_agent_system_prompt(
    role_instructions: str,
    tool_descriptions: str,
    answer_schema_cls: type[BaseModel],
) -> str:
    schema_json = json.dumps(answer_schema_cls.model_json_schema(), indent=2)
    return (
        f"{role_instructions}\n\n"
        f"You have access to the following tools:\n{tool_descriptions}\n\n"
        "You MUST respond in ONE of these two strict JSON formats on every turn:\n\n"
        '1. If you need to call a tool to inspect data:\n'
        '{"tool_name": "<name>", "tool_arguments": {"<arg_name>": <value>}}\n\n'
        '2. Once you have gathered enough tool evidence and are ready with the final answer:\n'
        '{"answer": <object matching the Final Answer JSON Schema below>}\n\n'
        f"Final Answer JSON Schema:\n{schema_json}\n\n"
        "IMPORTANT:\n"
        "- Respond with ONLY valid JSON. No markdown fences or extra commentary.\n"
        "- Always call at least one tool to ground your answer in real hive data before answering.\n"
    )


def run_agent(
    *,
    agent_name: str,
    client: genai.Client,
    user_query: str,
    role_instructions: str,
    tool_descriptions: str,
    tools: dict[str, ToolFn],
    answer_schema_cls: type[TModel],
    primary_model: str = FLASH_MODEL,
    fallback_model: str | None = None,
    max_iterations: int = 5,
    sleep_fn: Callable[[float], None] = time.sleep,
    on_event: EventEmitter | None = None,
    logger: ConsoleLogger = default_console_logger,
) -> tuple[TModel, int]:
    """Full session3/code5.py Agent Loop:
    LLM decides -> tool executes -> result feeds back -> LLM decides again -> Pydantic validates answer.
    Logs every LLM and tool response on each iteration to the console.
    """
    system_prompt = build_agent_system_prompt(
        role_instructions=role_instructions,
        tool_descriptions=tool_descriptions,
        answer_schema_cls=answer_schema_cls,
    )

    logger(f"\n{'=' * 60}")
    logger(f"[Agent: {agent_name}] Query: {user_query}")
    logger(f"{'=' * 60}")

    messages: list[dict[str, str]] = [{"role": "user", "content": user_query}]

    if on_event:
        on_event(
            {
                "stage": "start",
                "agentName": agent_name,
                "iteration": 1,
                "maxIterations": max_iterations,
                "label": f"Step 1/{max_iterations}: Starting {agent_name} loop…",
            }
        )

    for iteration in range(1, max_iterations + 1):
        logger(f"\n--- Iteration {iteration}/{max_iterations} ---")

        prompt = ""
        for msg in messages:
            if msg["role"] == "user":
                prompt += f"User: {msg['content']}\n\n"
            elif msg["role"] == "assistant":
                prompt += f"Assistant: {msg['content']}\n\n"
            elif msg["role"] == "tool":
                prompt += f"Tool Result: {msg['content']}\n\n"

        if iteration == max_iterations:
            prompt += (
                "System Note: This is your FINAL iteration. Do NOT call any more tools. "
                'Synthesize the tool results above and respond NOW with {"answer": ...} '
                "strictly matching the Final Answer JSON Schema.\n\n"
            )

        response_text = call_llm(
            client=client,
            prompt=prompt,
            system_prompt=system_prompt,
            model=primary_model,
            fallback_model=fallback_model,
            sleep_fn=sleep_fn,
            logger=logger,
        )
        logger(f"LLM Response: {response_text}")

        try:
            parsed = parse_llm_response(response_text)
        except (ValueError, json.JSONDecodeError) as exc:
            logger(f"Parse error: {exc} — asking LLM to respond with valid JSON.")
            messages.append({"role": "assistant", "content": response_text})
            messages.append(
                {
                    "role": "user",
                    "content": f"JSON parse error ({exc}). Respond with ONLY valid JSON.",
                }
            )
            continue

        # Branch 1: Final Answer -> validate strictly against Pydantic schema
        if "answer" in parsed:
            try:
                validated = answer_schema_cls.model_validate(parsed["answer"])
                logger(f"\n{'=' * 60}")
                logger(
                    f"[Agent: {agent_name}] Validated {answer_schema_cls.__name__} in {iteration} iteration(s)."
                )
                logger(f"{'=' * 60}")
                if on_event:
                    on_event(
                        {
                            "stage": "complete",
                            "agentName": agent_name,
                            "iteration": iteration,
                            "maxIterations": max_iterations,
                            "label": f"Completed {agent_name} cleanly in {iteration} step(s).",
                            "payload": validated.model_dump(),
                        }
                    )
                return validated, iteration
            except ValidationError as exc:
                err_summary = "; ".join(
                    f"{'.'.join(str(p) for p in e['loc'])}: {e['msg']}" for e in exc.errors()
                )
                logger(f"Schema validation error: {err_summary} — feeding back for self-correction.")
                messages.append({"role": "assistant", "content": response_text})
                messages.append(
                    {
                        "role": "user",
                        "content": (
                            f"Your 'answer' object violated {answer_schema_cls.__name__}: {err_summary}. "
                            "Fix those fields and return {'answer': ...} in valid JSON."
                        ),
                    }
                )
                continue

        # Branch 2: Tool Call -> execute plain Python function & feed result back
        if "tool_name" in parsed:
            tool_name = str(parsed["tool_name"])
            tool_args = parsed.get("tool_arguments") or {}
            logger(f"Calling tool: {tool_name}({tool_args})")

            if on_event:
                human_tool = tool_name.replace("_", " ")
                on_event(
                    {
                        "stage": "progress",
                        "agentName": agent_name,
                        "iteration": iteration,
                        "maxIterations": max_iterations,
                        "label": f"Step {iteration}/{max_iterations}: Running {human_tool}…",
                    }
                )

            messages.append({"role": "assistant", "content": response_text})

            if tool_name not in tools:
                unknown_err = json.dumps(
                    {
                        "error": f"Unknown tool '{tool_name}'. Available tools: {', '.join(tools.keys())}"
                    }
                )
                logger(f"Tool Result: {unknown_err}")
                messages.append({"role": "tool", "content": unknown_err})
                continue

            try:
                tool_result = tools[tool_name](**tool_args)
            except TypeError as exc:
                tool_result = json.dumps({"error": f"Bad arguments for {tool_name}: {exc}"})
            except Exception as exc:  # noqa: BLE001
                tool_result = json.dumps({"error": f"Tool {tool_name} failed: {exc}"})

            logger(f"Tool Result: {tool_result}")
            messages.append({"role": "tool", "content": tool_result})
            continue

        # Neither 'tool_name' nor 'answer' present
        logger("Invalid envelope (missing 'tool_name' or 'answer') — prompting retry.")
        messages.append({"role": "assistant", "content": response_text})
        messages.append(
            {
                "role": "user",
                "content": "Include either 'tool_name' + 'tool_arguments' OR 'answer' in JSON.",
            }
        )

    raise ValueError(f"Agent '{agent_name}' reached max_iterations ({max_iterations}) without a valid answer.")
