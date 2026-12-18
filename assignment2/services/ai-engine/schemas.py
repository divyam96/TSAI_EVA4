"""Pydantic v2 JSON schemas for QueinB's four prototype AI workloads."""

from __future__ import annotations

from typing import Literal
from pydantic import BaseModel, ConfigDict, Field


class ConceptWeightModel(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(..., min_length=1, max_length=80)
    weight: float = Field(..., ge=0.0, le=1.0)


class KnowledgeCardPayload(BaseModel):
    """Streaming JSON schema for a single bookmark's Living Knowledge Card."""

    model_config = ConfigDict(extra="forbid")

    aiSummary: str = Field(..., min_length=20, max_length=900)
    keyClaims: list[str] = Field(..., min_length=1, max_length=6)
    personalTakeaways: list[str] = Field(..., min_length=1, max_length=5)
    concepts: list[ConceptWeightModel] = Field(..., min_length=1, max_length=8)
    readingDepth: Literal["skimmed", "moderate", "deep"]
    connections: list[str] = Field(default_factory=list, max_length=5)
    aiTrailSummary: str = Field(..., min_length=10, max_length=240)


class ProjectCardPersonalUpdate(BaseModel):
    """Updated Personal Part for one card during a batched Project-Wide Refresh."""

    model_config = ConfigDict(extra="forbid")

    bookmarkId: str = Field(..., min_length=1)
    personalTakeaways: list[str] = Field(..., min_length=1, max_length=5)
    concepts: list[ConceptWeightModel] = Field(..., min_length=1, max_length=8)
    readingDepth: Literal["skimmed", "moderate", "deep"]
    connections: list[str] = Field(default_factory=list, max_length=5)


class ProjectRefreshPayload(BaseModel):
    """Simultaneous synergy refresh across all of a member's cards in a Project."""

    model_config = ConfigDict(extra="forbid")

    updatedCards: list[ProjectCardPersonalUpdate] = Field(..., min_length=1)


class UnderstandingStatementModel(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str = Field(..., min_length=1)
    category: Literal["solid_grasp", "partial_view", "unexplored"]
    text: str = Field(..., min_length=10, max_length=600)
    supportingBookmarkIds: list[str] = Field(default_factory=list)


class UnderstandingTabPayload(BaseModel):
    """Plain-words narrative of a member's understanding relative to the Project."""

    model_config = ConfigDict(extra="forbid")

    overview: str = Field(..., min_length=20, max_length=900)
    statements: list[UnderstandingStatementModel] = Field(..., min_length=1, max_length=10)


class MemberStandingModel(BaseModel):
    """Descriptive, strictly unranked member focus summary."""

    model_config = ConfigDict(extra="forbid")

    userId: str = Field(..., min_length=1)
    displayName: str = Field(..., min_length=1)
    avatarInitials: str = Field(..., min_length=1, max_length=3)
    focusSummary: str = Field(..., min_length=10, max_length=500)
    recentActivity: str = Field(..., min_length=5, max_length=300)
    sharedCardCount: int = Field(..., ge=0)


class ReadingPathStepModel(BaseModel):
    model_config = ConfigDict(extra="forbid")

    step: int = Field(..., ge=1)
    bookmarkId: str = Field(..., min_length=1)
    title: str = Field(..., min_length=1)
    domain: str = Field(..., min_length=1)
    creatorName: str = Field(..., min_length=1)
    reason: str = Field(..., min_length=10, max_length=400)


class CatchUpBriefPayload(BaseModel):
    """Project-level Catch-Up Brief ('The Waggle Dance')."""

    model_config = ConfigDict(extra="forbid")

    collectiveUnderstanding: str = Field(..., min_length=20, max_length=1200)
    memberStandings: list[MemberStandingModel] = Field(..., min_length=1)
    viewerPosition: str | None = None
    viewerGaps: list[str] = Field(default_factory=list)
    readingPath: list[ReadingPathStepModel] = Field(default_factory=list)
