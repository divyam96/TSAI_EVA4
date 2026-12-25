"""Plain Python Tools Registry with Code-Enforced Private Isolation (session3/code3.py + code5.py)."""

from __future__ import annotations

import json
from typing import Any, Callable


def build_hive_tools(context: dict[str, Any]) -> dict[str, Callable[..., str]]:
    """Construct tool functions bound to a request's hive snapshot.
    Every shared/Queen-Bee tool physically filters out `visibility != 'project_level'` in Python code
    so Private bookmarks, Private Understanding Tabs, and Private Wisdom Traces can NEVER leak!
    """
    all_cards: list[dict[str, Any]] = list(context.get("cards") or [])
    shared_cards: list[dict[str, Any]] = [
        c for c in all_cards if c.get("visibility") == "project_level"
    ]
    events: list[dict[str, Any]] = list(context.get("events") or [])
    projects: list[dict[str, Any]] = list(context.get("projects") or [])
    tasks: list[dict[str, Any]] = list(context.get("tasks") or [])
    members: list[dict[str, Any]] = list(context.get("members") or [])
    corrections: list[dict[str, Any]] = list(context.get("corrections") or [])

    # --- Queen Bee Synthesis Tools (strictly shared_cards only!) ---

    def list_project_concepts(project_id: str = "") -> str:
        concepts: list[str] = []
        summaries: list[dict[str, Any]] = []
        for card in shared_cards:
            kc = card.get("knowledgeCard") or {}
            personal = kc.get("personalPart") or {}
            for c in personal.get("concepts") or []:
                name = c.get("name")
                if name and name not in concepts:
                    concepts.append(name)
            summaries.append(
                {
                    "bookmarkId": card.get("id") or card.get("bookmarkId"),
                    "title": card.get("title"),
                    "creatorName": card.get("creatorName"),
                    "domain": card.get("domain"),
                }
            )
        return json.dumps(
            {
                "projectId": project_id or context.get("projectId", ""),
                "sharedCardCount": len(shared_cards),
                "privateCardsBlockedInCode": len(all_cards) - len(shared_cards),
                "concepts": concepts,
                "sharedCards": summaries,
                "members": [
                    {
                        "userId": m.get("userId") or m.get("id"),
                        "displayName": m.get("displayName"),
                        "avatarInitials": m.get("avatarInitials", "WB"),
                    }
                    for m in members
                ],
            }
        )

    def search_shared_cards(query: str = "") -> str:
        needle = (query or "").lower().strip()
        matches = []
        for card in shared_cards:
            haystack = json.dumps(card).lower()
            if not needle or any(tok in haystack for tok in needle.split()):
                matches.append(
                    {
                        "bookmarkId": card.get("id") or card.get("bookmarkId"),
                        "title": card.get("title"),
                        "domain": card.get("domain"),
                        "creatorId": card.get("creatorId"),
                        "creatorName": card.get("creatorName"),
                        "userInsight": card.get("userInsight"),
                    }
                )
        return json.dumps({"matches": matches or shared_cards[:4]})

    def read_card_and_trail(bookmark_id: str) -> str:
        for card in shared_cards:
            cid = card.get("id") or card.get("bookmarkId")
            if cid == bookmark_id:
                kc = card.get("knowledgeCard") or {}
                return json.dumps(
                    {
                        "bookmarkId": cid,
                        "title": card.get("title"),
                        "domain": card.get("domain"),
                        "creatorName": card.get("creatorName"),
                        "userInsight": card.get("userInsight"),
                        "pagePart": kc.get("pagePart"),
                        "personalPart": kc.get("personalPart"),
                    }
                )
        return json.dumps(
            {
                "error": f"Shared Project-level card '{bookmark_id}' not found (Private cards are inaccessible)."
            }
        )

    def detect_claim_conflicts(card_ids: list[str] | None = None) -> str:
        target_ids = set(card_ids or [])
        claims_by_card = []
        for card in shared_cards:
            cid = card.get("id") or card.get("bookmarkId")
            if target_ids and cid not in target_ids:
                continue
            kc = card.get("knowledgeCard") or {}
            page_part = kc.get("pagePart") or {}
            claims_by_card.append(
                {
                    "bookmarkId": cid,
                    "creatorName": card.get("creatorName"),
                    "title": card.get("title"),
                    "userInsight": card.get("userInsight"),
                    "keyClaims": page_part.get("keyClaims") or [],
                }
            )
        return json.dumps({"cardsCompared": claims_by_card})

    # --- Selective Synergy & Calibration Tools (owner's own cards) ---

    def find_affected_cards(recent_topic: str = "") -> str:
        needle = (recent_topic or "").lower()
        affected = []
        for card in all_cards:
            cid = card.get("id") or card.get("bookmarkId")
            kc = card.get("knowledgeCard") or {}
            if not needle or any(w in json.dumps(card).lower() for w in needle.split()[:3]):
                affected.append(
                    {
                        "bookmarkId": cid,
                        "title": card.get("title"),
                        "userInsight": card.get("userInsight"),
                        "pinnedFields": kc.get("pinnedFields") or [],
                        "personalPart": kc.get("personalPart") or {},
                    }
                )
        chosen = affected[:3]
        return json.dumps(
            {
                "affectedCards": chosen,
                "skippedUntouchedCount": max(0, len(all_cards) - len(chosen)),
            }
        )

    def get_saved_user_corrections() -> str:
        return json.dumps({"corrections": corrections, "ownCardsCount": len(all_cards)})

    # --- Private Wisdom Tracer Tools (30-day Local Wisdom + User Insights) ---

    def scan_local_wisdom_and_insights(retention_days: int = 30) -> str:
        event_summaries = [
            {
                "eventId": e.get("id"),
                "title": e.get("title"),
                "domain": e.get("domain"),
                "localWisdom": e.get("localWisdom"),
            }
            for e in events
        ]
        insight_summaries = [
            {
                "bookmarkId": c.get("id") or c.get("bookmarkId"),
                "title": c.get("title"),
                "domain": c.get("domain"),
                "projectName": c.get("projectName"),
                "userInsight": c.get("userInsight"),
            }
            for c in all_cards
        ]
        return json.dumps(
            {
                "retentionDays": retention_days,
                "localWisdomEvents": event_summaries,
                "bookmarkUserInsights": insight_summaries,
            }
        )

    # --- Comb Organizer Tool ---

    def list_user_hives_and_tasks() -> str:
        return json.dumps({"projects": projects, "tasks": tasks})

    return {
        "list_project_concepts": list_project_concepts,
        "search_shared_cards": search_shared_cards,
        "read_card_and_trail": read_card_and_trail,
        "detect_claim_conflicts": detect_claim_conflicts,
        "find_affected_cards": find_affected_cards,
        "get_saved_user_corrections": get_saved_user_corrections,
        "scan_local_wisdom_and_insights": scan_local_wisdom_and_insights,
        "list_user_hives_and_tasks": list_user_hives_and_tasks,
    }
