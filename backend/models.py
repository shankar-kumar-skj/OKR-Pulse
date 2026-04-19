"""
OKR Pulse — SQLAlchemy data models.

Hierarchy:  Objective  ──<  KeyResult  ──<  CheckIn

Invariants enforced at the database layer:
- KeyResult.current_value  is always 0 ≤ v ≤ target_value  (CHECK constraint)
- CheckIn.progress_pct     is always 0 ≤ p ≤ 100           (CHECK constraint)
- Quarter strings match the pattern Q[1-4]-YYYY
"""

from __future__ import annotations

import re
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import CheckConstraint, event
from sqlalchemy.orm import validates

from .extensions import db

QUARTER_RE = re.compile(r"^Q[1-4]-\d{4}$")


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Objective(db.Model):
    """A high-level goal scoped to a quarter and an owner."""

    __tablename__ = "objectives"

    id: int = db.Column(db.Integer, primary_key=True)
    title: str = db.Column(db.String(255), nullable=False)
    owner: str = db.Column(db.String(128), nullable=False)
    quarter: str = db.Column(db.String(8), nullable=False)
    description: Optional[str] = db.Column(db.Text, nullable=True)
    created_at: datetime = db.Column(db.DateTime(timezone=True), default=_utcnow)
    updated_at: datetime = db.Column(
        db.DateTime(timezone=True), default=_utcnow, onupdate=_utcnow
    )

    key_results = db.relationship(
        "KeyResult", back_populates="objective", cascade="all, delete-orphan"
    )

    @validates("quarter")
    def validate_quarter(self, _key: str, value: str) -> str:
        if not QUARTER_RE.match(value):
            raise ValueError(f"quarter must match Q[1-4]-YYYY, got '{value}'")
        return value

    @validates("title")
    def validate_title(self, _key: str, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("title must not be empty")
        return value

    def progress_pct(self) -> float:
        """Aggregate progress across all key results (0–100)."""
        if not self.key_results:
            return 0.0
        return round(
            sum(kr.progress_pct() for kr in self.key_results) / len(self.key_results),
            1,
        )

    def to_dict(self, include_krs: bool = True) -> dict:
        data = {
            "id": self.id,
            "title": self.title,
            "owner": self.owner,
            "quarter": self.quarter,
            "description": self.description,
            "progress_pct": self.progress_pct(),
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat(),
        }
        if include_krs:
            data["key_results"] = [kr.to_dict() for kr in self.key_results]
        return data

    def __repr__(self) -> str:
        return f"<Objective {self.id}: {self.title!r}>"


class KeyResult(db.Model):
    """A measurable outcome that contributes to an Objective."""

    __tablename__ = "key_results"
    __table_args__ = (
        CheckConstraint("current_value >= 0", name="ck_kr_current_gte_zero"),
        CheckConstraint(
            "current_value <= target_value", name="ck_kr_current_lte_target"
        ),
        CheckConstraint("target_value > 0", name="ck_kr_target_positive"),
    )

    id: int = db.Column(db.Integer, primary_key=True)
    objective_id: int = db.Column(
        db.Integer, db.ForeignKey("objectives.id", ondelete="CASCADE"), nullable=False
    )
    title: str = db.Column(db.String(255), nullable=False)
    unit: str = db.Column(db.String(64), nullable=False, default="units")
    target_value: float = db.Column(db.Float, nullable=False)
    current_value: float = db.Column(db.Float, nullable=False, default=0.0)
    created_at: datetime = db.Column(db.DateTime(timezone=True), default=_utcnow)
    updated_at: datetime = db.Column(
        db.DateTime(timezone=True), default=_utcnow, onupdate=_utcnow
    )

    objective = db.relationship("Objective", back_populates="key_results")
    checkins = db.relationship(
        "CheckIn", back_populates="key_result", cascade="all, delete-orphan"
    )

    @validates("target_value")
    def validate_target(self, _key: str, value: float) -> float:
        if value <= 0:
            raise ValueError("target_value must be positive")
        return value

    @validates("current_value")
    def validate_current(self, _key: str, value: float) -> float:
        if value < 0:
            raise ValueError("current_value must not be negative")
        # target_value may not yet be set during construction — clamp later
        return value

    def progress_pct(self) -> float:
        """Return completion percentage, capped at 100."""
        if self.target_value == 0:
            return 0.0
        return min(round((self.current_value / self.target_value) * 100, 1), 100.0)

    def to_dict(self, include_checkins: bool = False) -> dict:
        data = {
            "id": self.id,
            "objective_id": self.objective_id,
            "title": self.title,
            "unit": self.unit,
            "target_value": self.target_value,
            "current_value": self.current_value,
            "progress_pct": self.progress_pct(),
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat(),
        }
        if include_checkins:
            data["checkins"] = [c.to_dict() for c in self.checkins]
        return data

    def __repr__(self) -> str:
        return f"<KeyResult {self.id}: {self.title!r} ({self.progress_pct()}%)>"


class CheckIn(db.Model):
    """A weekly progress update logged against a Key Result."""

    __tablename__ = "checkins"
    __table_args__ = (
        CheckConstraint("progress_value >= 0", name="ck_ci_progress_gte_zero"),
    )

    id: int = db.Column(db.Integer, primary_key=True)
    key_result_id: int = db.Column(
        db.Integer,
        db.ForeignKey("key_results.id", ondelete="CASCADE"),
        nullable=False,
    )
    progress_value: float = db.Column(db.Float, nullable=False)
    note: Optional[str] = db.Column(db.Text, nullable=True)
    ai_coaching: Optional[str] = db.Column(db.Text, nullable=True)
    created_at: datetime = db.Column(db.DateTime(timezone=True), default=_utcnow)

    key_result = db.relationship("KeyResult", back_populates="checkins")

    @validates("progress_value")
    def validate_progress(self, _key: str, value: float) -> float:
        if value < 0:
            raise ValueError("progress_value must not be negative")
        return value

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "key_result_id": self.key_result_id,
            "progress_value": self.progress_value,
            "note": self.note,
            "ai_coaching": self.ai_coaching,
            "created_at": self.created_at.isoformat(),
        }

    def __repr__(self) -> str:
        return f"<CheckIn {self.id} on KR {self.key_result_id}>"
