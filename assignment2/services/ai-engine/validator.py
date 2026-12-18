"""JSON cleaning, code-frame syntax diagnostics, Pydantic validation & repair prompts."""

from __future__ import annotations

from dataclasses import dataclass, field
import json
import re
from typing import Any, Generic, Literal, TypeVar

from pydantic import BaseModel, ValidationError

TModel = TypeVar("TModel", bound=BaseModel)

_FENCE_RE = re.compile(
    r"^\s*```(?:json)?\s*\n?(.*?)\n?\s*```\s*$",
    re.DOTALL | re.IGNORECASE,
)


@dataclass
class ValidationDiagnosis(Generic[TModel]):
    is_valid: bool
    raw_text: str
    cleaned_json: str
    data: TModel | None = None
    warnings: list[str] = field(default_factory=list)
    error_kind: Literal["empty", "json_syntax", "schema_validation"] | None = None
    error_summary: str | None = None
    diagnostic_report: str | None = None
    correction_prompt: str | None = None


def extract_json_candidate(raw_text: str) -> tuple[str, list[str]]:
    """Strip accidental markdown fences or surrounding prose to isolate JSON."""
    warnings: list[str] = []
    text = raw_text.strip()

    fence_match = _FENCE_RE.match(text)
    if fence_match:
        warnings.append("Stripped markdown code fences around JSON payload.")
        text = fence_match.group(1).strip()

    if text and not text.startswith("{"):
        first_brace = text.find("{")
        last_brace = text.rfind("}")
        if first_brace != -1 and last_brace > first_brace:
            warnings.append("Trimmed non-JSON text outside root object.")
            text = text[first_brace : last_brace + 1]

    return text, warnings


def _infer_syntax_hint(candidate: str, exc: json.JSONDecodeError) -> str:
    msg = exc.msg.lower()
    open_braces, close_braces = candidate.count("{"), candidate.count("}")
    open_brackets, close_brackets = candidate.count("["), candidate.count("]")

    if open_braces > close_braces or open_brackets > close_brackets:
        return (
            f"Unclosed delimiters ({{: {open_braces}/{close_braces}, "
            f"[: {open_brackets}/{close_brackets}). Stream was likely truncated."
        )
    if "trailing comma" in msg or re.search(r",\s*[}\]]", candidate):
        return "Trailing comma before '}' or ']'. Remove trailing commas."
    if "single quote" in msg or "'" in candidate:
        return "Ensure all keys and string literals use double quotes (\")."
    if "control character" in msg:
        return "Escape raw newlines inside string values as \\n."
    return "Follow strict RFC 8259 JSON syntax with balanced braces and double quotes."


def format_json_syntax_error(candidate: str, exc: json.JSONDecodeError) -> str:
    lines = candidate.splitlines() or [""]
    err_idx = max(0, min(exc.lineno - 1, len(lines) - 1))
    start = max(0, err_idx - 2)
    end = min(len(lines), err_idx + 3)

    out = [
        f"JSON Syntax Error: {exc.msg} (line {exc.lineno}, column {exc.colno}, char {exc.pos})",
    ]
    for idx in range(start, end):
        marker = ">> " if idx == err_idx else "   "
        out.append(f"{marker}{idx + 1:4d} | {lines[idx]}")
        if idx == err_idx:
            out.append(f"        | {' ' * max(0, exc.colno - 1)}^")
    out.append(f"Hint: {_infer_syntax_hint(candidate, exc)}")
    return "\n".join(out)


def _format_loc(loc: tuple[Any, ...]) -> str:
    if not loc:
        return "$"
    parts = ["$"]
    for item in loc:
        parts.append(f"[{item}]" if isinstance(item, int) else f".{item}")
    return "".join(parts)


def format_schema_errors(exc: ValidationError) -> list[str]:
    lines: list[str] = []
    for err in exc.errors():
        path = _format_loc(err.get("loc", ()))
        preview = repr(err.get("input"))
        if len(preview) > 75:
            preview = preview[:72] + "..."
        lines.append(f"  - {path} [{err.get('type')}]: {err.get('msg')} (got: {preview})")
    return lines


def build_correction_prompt(
    original_prompt: str,
    bad_output: str,
    diagnostic_report: str,
    schema_cls: type[BaseModel],
) -> str:
    schema_str = json.dumps(schema_cls.model_json_schema(), indent=2)
    return (
        "Your previous JSON response failed validation.\n\n"
        f"Diagnostic Report:\n{diagnostic_report}\n\n"
        f"Previous Output:\n{bad_output}\n\n"
        f"Target JSON Schema:\n{schema_str}\n\n"
        "Return ONLY valid JSON fixing every issue above for the original request:\n"
        f"{original_prompt}"
    )


def validate_and_diagnose(
    raw_text: str,
    schema_cls: type[TModel],
    original_prompt: str = "",
) -> ValidationDiagnosis[TModel]:
    if not raw_text or not raw_text.strip():
        report = "Empty response received from Gemini; expected a JSON object."
        return ValidationDiagnosis(
            is_valid=False,
            raw_text=raw_text,
            cleaned_json="",
            error_kind="empty",
            error_summary="Empty model response",
            diagnostic_report=report,
            correction_prompt=build_correction_prompt(
                original_prompt, raw_text, report, schema_cls
            ),
        )

    cleaned, warnings = extract_json_candidate(raw_text)

    try:
        parsed = json.loads(cleaned)
    except json.JSONDecodeError as exc:
        report = format_json_syntax_error(cleaned, exc)
        return ValidationDiagnosis(
            is_valid=False,
            raw_text=raw_text,
            cleaned_json=cleaned,
            warnings=warnings,
            error_kind="json_syntax",
            error_summary=f"{exc.msg} (line {exc.lineno}, col {exc.colno})",
            diagnostic_report=report,
            correction_prompt=build_correction_prompt(
                original_prompt, cleaned, report, schema_cls
            ),
        )

    try:
        validated = schema_cls.model_validate(parsed)
    except ValidationError as exc:
        report = (
            f"Pydantic Schema Validation Error ({exc.error_count()} issue(s)):\n"
            + "\n".join(format_schema_errors(exc))
        )
        return ValidationDiagnosis(
            is_valid=False,
            raw_text=raw_text,
            cleaned_json=cleaned,
            warnings=warnings,
            error_kind="schema_validation",
            error_summary=f"{exc.error_count()} schema violation(s)",
            diagnostic_report=report,
            correction_prompt=build_correction_prompt(
                original_prompt, cleaned, report, schema_cls
            ),
        )

    return ValidationDiagnosis(
        is_valid=True,
        raw_text=raw_text,
        cleaned_json=cleaned,
        data=validated,
        warnings=warnings,
    )
