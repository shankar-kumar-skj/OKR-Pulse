"""
OKR Pulse — Pydantic v2 validation schemas.

All incoming request bodies are validated here before touching the database.
This gives us a single source of truth for API contracts and clear error messages.
"""

from __future__ import annotations

import re
from typing import Optional

from pydantic import BaseModel, Field, field_validator, model_validator

QUARTER_RE = re.compile(r"^Q[1-4]-\d{4}$")


# ── Objectives ────────────────────────────────────────────────────────────────

class ObjectiveCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    owner: str = Field(..., min_length=1, max_length=128)
    quarter: str
    description: Optional[str] = None

    @field_validator("quarter")
    @classmethod
    def quarter_format(cls, v: str) -> str:
        if not QUARTER_RE.match(v):
            raise ValueError("quarter must match Q[1-4]-YYYY (e.g. Q2-2025)")
        return v

    @field_validator("title", "owner", mode="before")
    @classmethod
    def strip_strings(cls, v: str) -> str:
        return v.strip()


class ObjectiveUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    owner: Optional[str] = Field(None, min_length=1, max_length=128)
    quarter: Optional[str] = None
    description: Optional[str] = None

    @field_validator("quarter")
    @classmethod
    def quarter_format(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and not QUARTER_RE.match(v):
            raise ValueError("quarter must match Q[1-4]-YYYY (e.g. Q2-2025)")
        return v


# ── Key Results ───────────────────────────────────────────────────────────────

class KeyResultCreate(BaseModel):
    objective_id: int
    title: str = Field(..., min_length=1, max_length=255)
    unit: str = Field(default="units", min_length=1, max_length=64)
    target_value: float = Field(..., gt=0)
    current_value: float = Field(default=0.0, ge=0)

    @model_validator(mode="after")
    def current_lte_target(self) -> "KeyResultCreate":
        if self.current_value > self.target_value:
            raise ValueError("current_value must not exceed target_value")
        return self


class KeyResultUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    unit: Optional[str] = Field(None, min_length=1, max_length=64)
    target_value: Optional[float] = Field(None, gt=0)
    current_value: Optional[float] = Field(None, ge=0)


# ── Check-ins ─────────────────────────────────────────────────────────────────

class CheckInCreate(BaseModel):
    key_result_id: int
    progress_value: float = Field(..., ge=0)
    note: Optional[str] = Field(None, max_length=2000)

    @field_validator("note", mode="before")
    @classmethod
    def sanitise_note(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            v = v.strip()
            return v or None
        return v
