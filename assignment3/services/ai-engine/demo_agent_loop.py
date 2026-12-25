"""Standalone CLI to watch QueinB's code5.py-style Agent Loop & Console Iteration Logs."""

from __future__ import annotations

import argparse
import json
import os
from pathlib import Path
from types import SimpleNamespace

from dotenv import load_dotenv
from google import genai

from agents import run_queen_bee_synthesis_agent


DEMO_CONTEXT = {
    "projectId": "proj-family-solar",
    "projectName": "Family Rooftop Solar & Battery Plan",
    "projectGoal": "Choose a reliable 5 kW rooftop solar + backup battery setup paying back under 5 years.",
    "viewerUserId": "user-rohan",
    "members": [
        {"userId": "user-aarav", "displayName": "Aarav Mehta", "avatarInitials": "AM"},
        {"userId": "user-priya", "displayName": "Priya Nair", "avatarInitials": "PN"},
        {"userId": "user-rohan", "displayName": "Rohan Kulkarni", "avatarInitials": "RK"},
    ],
    "cards": [
        {
            "id": "bm-solar-sizing",
            "title": "Complete 5 kW Rooftop Solar Cost & Payback Breakdown",
            "domain": "cleantechnica.com",
            "creatorName": "Aarav Mehta",
            "visibility": "project_level",
            "userInsight": "5 kW hybrid setup covers ~20 kWh/day; sunny payback ~4.0 years.",
            "knowledgeCard": {
                "pagePart": {"keyClaims": ["5 kW generates ~20–22 kWh/day in clear sun; ~4.0-yr sunny payback."]},
                "personalPart": {"concepts": [{"name": "5 kW Hybrid Solar", "weight": 0.96}]},
            },
        },
        {
            "id": "bm-priya-monsoon",
            "title": "Real-World Monsoon Solar Generation Drops & LFP Sizing",
            "domain": "pv-magazine-india.com",
            "creatorName": "Priya Nair",
            "visibility": "project_level",
            "userInsight": "4 monsoon months drop daily output to ~10 kWh/day -> ~5.2-yr pre-subsidy payback.",
            "knowledgeCard": {
                "pagePart": {"keyClaims": ["Monsoon clouds stretch pre-subsidy solar+LFP payback to ~5.2 years."]},
                "personalPart": {"concepts": [{"name": "Monsoon Output Drop", "weight": 0.95}]},
            },
        },
        {
            "id": "bm-rohan-subsidy",
            "title": "Residential Rooftop Solar ₹78,000 Subsidy Slab",
            "domain": "pmsuryaghar.gov.in",
            "creatorName": "Rohan Kulkarni",
            "visibility": "project_level",
            "userInsight": "Flat ₹78,000 subsidy with DCR panels cuts payback by 1 full year (~4.1 yrs net).",
            "knowledgeCard": {
                "pagePart": {"keyClaims": ["₹78,000 direct subsidy for ≥3 kW DCR panel installations."]},
                "personalPart": {"concepts": [{"name": "₹78k DCR Subsidy", "weight": 0.94}]},
            },
        },
        {
            "id": "bm-aarav-private-budget",
            "title": "PRIVATE: Personal Bank FD Maturity Notes",
            "domain": "private.example",
            "creatorName": "Aarav Mehta",
            "visibility": "private",
            "userInsight": "PRIVATE: My ₹2.5L bank FD matures Jan 15.",
        },
    ],
}


def _build_mock_client() -> object:
    turns = [
        json.dumps({"tool_name": "list_project_concepts", "tool_arguments": {"project_id": "proj-family-solar"}}),
        json.dumps(
            {
                "tool_name": "detect_claim_conflicts",
                "tool_arguments": {"card_ids": ["bm-solar-sizing", "bm-priya-monsoon", "bm-rohan-subsidy"]},
            }
        ),
        json.dumps(
            {
                "answer": {
                    "collectiveUnderstanding": (
                        "A 5 kW hybrid solar + 5 kWh LFP battery setup meets our 20 kWh/day demand and 4-hour outage "
                        "backup. Priya's monsoon logs adjust sunny 4.0-yr payback to 5.2 yrs pre-subsidy, and Rohan's "
                        "₹78,000 DCR subsidy brings true net payback back to ~4.1 years."
                    ),
                    "claimComparisons": [
                        {
                            "type": "contradiction",
                            "summary": "Aarav's 4.0-yr sunny estimate vs Priya's 5.2-yr monsoon-adjusted pre-subsidy log.",
                            "cardIds": ["bm-solar-sizing", "bm-priya-monsoon"],
                        }
                    ],
                    "memberStandings": [
                        {
                            "userId": "user-aarav",
                            "displayName": "Aarav Mehta",
                            "avatarInitials": "AM",
                            "focusSummary": "5 kW hybrid solar sizing and LFP battery durability.",
                            "recentActivity": "Shared 5 kW sizing breakdown.",
                            "sharedCardCount": 1,
                        },
                        {
                            "userId": "user-priya",
                            "displayName": "Priya Nair",
                            "avatarInitials": "PN",
                            "focusSummary": "Monsoon generation curves and 4-hour LFP outage sizing.",
                            "recentActivity": "Shared monsoon generation log.",
                            "sharedCardCount": 1,
                        },
                        {
                            "userId": "user-rohan",
                            "displayName": "Rohan Kulkarni",
                            "avatarInitials": "RK",
                            "focusSummary": "₹78,000 DCR subsidy & DISCOM net-metering rules.",
                            "recentActivity": "Shared 2026 subsidy slab.",
                            "sharedCardCount": 1,
                        },
                    ],
                    "viewerPosition": "You mapped the ₹78,000 subsidy; review Aarav's 5 kW sizing and Priya's monsoon log next.",
                    "viewerGaps": ["Monsoon generation drop", "5 kW hybrid inverter string splitting"],
                    "readingPath": [
                        {
                            "step": 1,
                            "bookmarkId": "bm-priya-monsoon",
                            "title": "Real-World Monsoon Solar Generation Drops & LFP Sizing",
                            "domain": "pv-magazine-india.com",
                            "creatorName": "Priya Nair",
                            "reason": "Shows how monsoon clouds affect output before your ₹78k subsidy is applied.",
                        },
                        {
                            "step": 2,
                            "bookmarkId": "bm-solar-sizing",
                            "title": "Complete 5 kW Rooftop Solar Cost & Payback Breakdown",
                            "domain": "cleantechnica.com",
                            "creatorName": "Aarav Mehta",
                            "reason": "Covers the 20 kWh/day baseline and hybrid inverter setup.",
                        },
                    ],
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

    return SimpleNamespace(models=FakeModels())


def main() -> int:
    load_dotenv(Path(__file__).resolve().parents[2] / ".env")
    load_dotenv()
    parser = argparse.ArgumentParser(description="Run QueinB Queen Bee Agent Loop with console logs.")
    parser.add_argument("--mock", action="store_true", help="Run deterministic offline agent trace.")
    args = parser.parse_args()

    api_key = os.getenv("GEMINI_API_KEY")
    client = (
        _build_mock_client()
        if args.mock or not api_key
        else genai.Client(api_key=api_key)
    )
    if args.mock or not api_key:
        print("[Mode: Simulated LLM turns demonstrating code5.py tool loop & console logs]")

    brief, iters = run_queen_bee_synthesis_agent(
        client=client,  # type: ignore[arg-type]
        context=DEMO_CONTEXT,
        logger=print,
    )
    print(f"\nValidated CatchUpBrief JSON ({iters} iterations):")
    print(brief.model_dump_json(indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
