"""
OKR Pulse — Objectives API routes.

Endpoints:
  GET    /api/objectives          → list all objectives (with KRs)
  POST   /api/objectives          → create a new objective
  GET    /api/objectives/<id>     → get one objective with KRs
  PATCH  /api/objectives/<id>     → partial update
  DELETE /api/objectives/<id>     → hard delete (cascades to KRs & check-ins)
"""

from __future__ import annotations

import logging

from flask import Blueprint, jsonify, request
from pydantic import ValidationError

from ..extensions import db
from ..models import Objective
from ..schemas import ObjectiveCreate, ObjectiveUpdate

logger = logging.getLogger(__name__)
bp = Blueprint("objectives", __name__)


@bp.route("", methods=["GET"])
def list_objectives():
    """Return all objectives ordered by creation date descending."""
    objectives = Objective.query.order_by(Objective.created_at.desc()).all()
    return jsonify([o.to_dict() for o in objectives])


@bp.route("", methods=["POST"])
def create_objective():
    """Create a new Objective after validating the request body."""
    try:
        payload = ObjectiveCreate.model_validate(request.get_json(force=True) or {})
    except ValidationError as exc:
        return jsonify({"error": "Validation failed", "detail": exc.errors()}), 422

    try:
        obj = Objective(
            title=payload.title,
            owner=payload.owner,
            quarter=payload.quarter,
            description=payload.description,
        )
        db.session.add(obj)
        db.session.commit()
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 422

    logger.info("Objective created", extra={"id": obj.id})
    return jsonify(obj.to_dict()), 201


@bp.route("/<int:obj_id>", methods=["GET"])
def get_objective(obj_id: int):
    obj = db.get_or_404(Objective, obj_id)
    return jsonify(obj.to_dict())


@bp.route("/<int:obj_id>", methods=["PATCH"])
def update_objective(obj_id: int):
    obj = db.get_or_404(Objective, obj_id)

    try:
        payload = ObjectiveUpdate.model_validate(request.get_json(force=True) or {})
    except ValidationError as exc:
        return jsonify({"error": "Validation failed", "detail": exc.errors()}), 422

    updates = payload.model_dump(exclude_none=True)
    for field, value in updates.items():
        setattr(obj, field, value)

    try:
        db.session.commit()
    except ValueError as exc:
        db.session.rollback()
        return jsonify({"error": str(exc)}), 422

    logger.info("Objective updated", extra={"id": obj.id, "fields": list(updates)})
    return jsonify(obj.to_dict())


@bp.route("/<int:obj_id>", methods=["DELETE"])
def delete_objective(obj_id: int):
    obj = db.get_or_404(Objective, obj_id)
    db.session.delete(obj)
    db.session.commit()
    logger.info("Objective deleted", extra={"id": obj_id})
    return "", 204
