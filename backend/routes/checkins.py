"""
OKR Pulse — Check-ins API routes.

Endpoints:
  GET    /api/checkins               → list check-ins (filter by key_result_id)
  POST   /api/checkins               → log a new check-in (triggers AI coaching)
  GET    /api/checkins/<id>          → get one check-in
  DELETE /api/checkins/<id>          → hard delete

On POST the route:
  1. Validates the payload via Pydantic
  2. Ensures progress_value ≤ target_value of the parent KR
  3. Updates KeyResult.current_value to the new progress value
  4. Asynchronously generates an AI coaching nudge
  5. Persists everything in one commit
"""

from __future__ import annotations

import logging

from flask import Blueprint, jsonify, request
from pydantic import ValidationError

from ..ai_coach import generate_coaching_nudge
from ..extensions import db
from ..models import CheckIn, KeyResult
from ..schemas import CheckInCreate

logger = logging.getLogger(__name__)
bp = Blueprint("checkins", __name__)


@bp.route("", methods=["GET"])
def list_checkins():
    kr_id = request.args.get("key_result_id", type=int)
    query = CheckIn.query
    if kr_id:
        query = query.filter_by(key_result_id=kr_id)
    checkins = query.order_by(CheckIn.created_at.desc()).all()
    return jsonify([c.to_dict() for c in checkins])


@bp.route("", methods=["POST"])
def create_checkin():
    try:
        payload = CheckInCreate.model_validate(request.get_json(force=True) or {})
    except ValidationError as exc:
        return jsonify({"error": "Validation failed", "detail": exc.errors()}), 422

    kr: KeyResult = db.get_or_404(KeyResult, payload.key_result_id)

    # Enforce: progress cannot exceed the KR's target
    if payload.progress_value > kr.target_value:
        return jsonify(
            {
                "error": (
                    f"progress_value ({payload.progress_value}) exceeds "
                    f"target_value ({kr.target_value})"
                )
            }
        ), 422

    # Update the KR's current value to the latest check-in value
    kr.current_value = payload.progress_value
    progress_pct = kr.progress_pct()

    # Generate AI coaching nudge
    objective = kr.objective
    coaching = generate_coaching_nudge(
        kr_title=kr.title,
        unit=kr.unit,
        target_value=kr.target_value,
        current_value=payload.progress_value,
        progress_pct=progress_pct,
        note=payload.note,
        quarter=objective.quarter if objective else "Unknown",
    )

    checkin = CheckIn(
        key_result_id=kr.id,
        progress_value=payload.progress_value,
        note=payload.note,
        ai_coaching=coaching,
    )
    db.session.add(checkin)
    db.session.commit()

    logger.info(
        "CheckIn created",
        extra={"id": checkin.id, "kr_id": kr.id, "progress_pct": progress_pct},
    )
    return jsonify(checkin.to_dict()), 201


@bp.route("/<int:ci_id>", methods=["GET"])
def get_checkin(ci_id: int):
    ci = db.get_or_404(CheckIn, ci_id)
    return jsonify(ci.to_dict())


@bp.route("/<int:ci_id>", methods=["DELETE"])
def delete_checkin(ci_id: int):
    ci = db.get_or_404(CheckIn, ci_id)
    db.session.delete(ci)
    db.session.commit()
    logger.info("CheckIn deleted", extra={"id": ci_id})
    return "", 204
