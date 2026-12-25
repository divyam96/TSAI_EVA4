"""Pydantic v2 output schemas for QueinB's Python Agents."""

from __future__ import annotations

from typing import Literal
from pydantic import BaseModel, ConfigDict, Field


class ConceptWeightModel(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(..., min_length=1, max_length=80)
    weight: float = Field(..., ge=0.0, le=1.0)


class KnowledgeCardPayload(BaseModel):
    model_config = ConfigDict(extra="forbid")

    aiSummary: str = Field(..., min_length=15, max_length=900)
    keyClaims: list[str] = Field(..., min_length=1, max_length=6)
    personalTakeaways: list[str] = Field(..., min_length=1, max_length=5)
    concepts: list[ConceptWeightModel] = Field(..., min_length=1, max_length=8)
    readingDepth: Literal["skimmed", "moderate", "deep"]
    connections: list[str] = Field(default_factory=list, max_length=5)
    aiTrailSummary: str = Field(..., min_length=8, max_length=240)


class SelectiveCardUpdateModel(BaseModel):
    model_config = ConfigDict(extra="forbid")

    bookmarkId: str = Field(..., min_length=1)
    personalTakeaways: list[str] = Field(..., min_length=1, max_length=5)
    concepts: list[ConceptWeightModel] = Field(..., min_length=1, max_length=8)
    readingDepth: Literal["skimmed", "moderate", "deep"]
    connections: list[str] = Field(default_factory=list, max_length=5)


class SelectiveSynergyPayload(BaseModel):
    model_config = ConfigDict(extra="forbid")

    updatedCards: list[SelectiveCardUpdateModel] = Field(default_factory=list)
    skippedCount: int = Field(default=0, ge=0)


class ClaimComparisonModel(BaseModel):
    model_config = ConfigDict(extra="forbid")

    type: Literal["reinforced", "contradiction"]
    summary: str = Field(..., min_length=10, max_length=500)
    cardIds: list[str] = Field(default_factory=list)


class MemberStandingModel(BaseModel):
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
    reason: str = Field(..., min_length=8, max_length=400)


class CatchUpBriefPayload(BaseModel):
    model_config = ConfigDict(extra="forbid")

    collectiveUnderstanding: str = Field(..., min_length=15, max_length=1200)
    claimComparisons: list[ClaimComparisonModel] = Field(default_factory=list)
    memberStandings: list[MemberStandingModel] = Field(..., min_length=1)
    viewerPosition: str | None = None
    viewerGaps: list[str] = Field(default_factory=list)
    readingPath: list[ReadingPathStepModel] = Field(default_factory=list)


class DecodedThemeEvidenceModel(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str = Field(..., min_length=1)
    sourceType: Literal["bookmark_insight", "unbookmarked_detour"]
    bookmarkId: str | None = None
    title: str = Field(..., min_length=1)
    domain: str = Field(..., min_length=1)
    projectName: str | None = None
    snippet: str = Field(..., min_length=3)


class DecodedLatentThemeModel(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str = Field(..., min_length=1)
    title: str = Field(..., min_length=5, max_length=140)
    whyItMatters: str = Field(..., min_length=10, max_length=500)
    season: Literal["emerging", "deepening", "bridging", "dormant"]
    projectNames: list[str] = Field(default_factory=list)
    evidence: list[DecodedThemeEvidenceModel] = Field(default_factory=list)


class WisdomTracerPayload(BaseModel):
    model_config = ConfigDict(extra="forbid")

    objectiveCoverageSummary: str = Field(..., min_length=15, max_length=700)
    decodedThemes: list[DecodedLatentThemeModel] = Field(default_factory=list)


class UnderstandingStatementModel(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str = Field(..., min_length=1)
    category: Literal["solid_grasp", "partial_view", "unexplored"]
    text: str = Field(..., min_length=10, max_length=600)
    supportingBookmarkIds: list[str] = Field(default_factory=list)


class UnderstandingTabPayload(BaseModel):
    model_config = ConfigDict(extra="forbid")

    overview: str = Field(..., min_length=15, max_length=900)
    statements: list[UnderstandingStatementModel] = Field(..., min_length=1, max_length=10)


class CombOrganizerPayload(BaseModel):
    model_config = ConfigDict(extra="forbid")

    objectiveAlignment: Literal["strong", "moderate", "detour"]
    objectiveLabel: str = Field(..., min_length=5)
    latentThemeLabel: str | None = None
    suggestedThemeId: str = Field(..., min_length=1)
    suggestedProjectId: str = Field(..., min_length=1)
    suggestedTaskId: str | None = None
    combReason: str = Field(..., min_length=5)
