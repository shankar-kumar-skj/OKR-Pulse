"""
OKR Pulse — Key Results API routes.

Endpoints:
  GET    /api/key-results                     → list all KRs
  POST   /api/key-results                     → create a KR linked to an objective
  GET    /api/key-results/<id>                → get one KR (with check-ins)
  PATCH  /api/key-results/<id>                → partial update
  DELETE /api/key-results/<id>                → hard delete
"""

from __future__ import annotations

import logging

from flask import Blueprint, jsonify, request
from pydantic import ValidationError

from ..extensions import db
from ..models import KeyResult, Objective
from ..schemas import KeyResultCreate, KeyResultUpdate

logger = logging.getLogger(__name__)
bp = Blueprint("key_results", __name__)


@bp.route("", methods=["GET"])
def list_key_results():
    objective_id = request.args.get("objective_id", type=int)
    query = KeyResult.query
    if objective_id:
        query = query.filter_by(objective_id=objective_id)
    krs = query.order_by(KeyResult.created_at.asc()).all()
    return jsonify([kr.to_dict() for kr in krs])


@bp.route("", methods=["POST"])
def create_key_result():
    try:
        payload = KeyResultCreate.model_validate(request.get_json(force=True) or {})
    except ValidationError as exc:
        return jsonify({"error": "Validation failed", "detail": exc.errors()}), 422

    # Ensure the parent objective exists
    db.get_or_404(Objective, payload.objective_id)

    try:
        kr = KeyResult(
            objective_id=payload.objective_id,
            title=payload.title,
            unit=payload.unit,
            target_value=payload.target_value,
            current_value=payload.current_value,
        )
        db.session.add(kr)
        db.session.commit()
    except ValueError as exc:
        db.session.rollback()
        return jsonify({"error": str(exc)}), 422

    logger.info("KeyResult created", extra={"id": kr.id, "objective_id": kr.objective_id})
    return jsonify(kr.to_dict()), 201


@bp.route("/<int:kr_id>", methods=["GET"])
def get_key_result(kr_id: int):
    kr = db.get_or_404(KeyResult, kr_id)
    return jsonify(kr.to_dict(include_checkins=True))


@bp.route("/<int:kr_id>", methods=["PATCH"])
def update_key_result(kr_id: int):
    kr = db.get_or_404(KeyResult, kr_id)

    try:
        payload = KeyResultUpdate.model_validate(request.get_json(force=True) or {})
    except ValidationError as exc:
        return jsonify({"error": "Validation failed", "detail": exc.errors()}), 422

    updates = payload.model_dump(exclude_none=True)

    # Compute effective target before applying so we can validate current <= target
    new_target = updates.get("target_value", kr.target_value)
    new_current = updates.get("current_value", kr.current_value)
    if new_current > new_target:
        return jsonify({"error": "current_value must not exceed target_value"}), 422

    for field, value in updates.items():
        setattr(kr, field, value)

    try:
        db.session.commit()
    except Exception as exc:  # noqa: BLE001
        db.session.rollback()
        return jsonify({"error": str(exc)}), 422

    logger.info("KeyResult updated", extra={"id": kr.id})
    return jsonify(kr.to_dict())


@bp.route("/<int:kr_id>", methods=["DELETE"])
def delete_key_result(kr_id: int):
    kr = db.get_or_404(KeyResult, kr_id)
    db.session.delete(kr)
    db.session.commit()
    logger.info("KeyResult deleted", extra={"id": kr_id})
    return "", 204
