"""
OKR Pulse — Backend test suite (pytest).

Run with:  pytest backend/tests/ -v

Tests cover:
  - Objective CRUD and validation
  - KeyResult creation + invalid-state guards
  - Check-in creation + progress cap enforcement
  - AI coaching fallback when API key absent
"""

from __future__ import annotations

import pytest

from backend.app import create_app
from backend.extensions import db as _db


@pytest.fixture()
def app():
    """Create a test Flask app backed by an in-memory SQLite database."""
    test_app = create_app()
    test_app.config.update(
        {
            "TESTING": True,
            "SQLALCHEMY_DATABASE_URI": "sqlite:///:memory:",
        }
    )
    with test_app.app_context():
        _db.create_all()
        yield test_app
        _db.drop_all()


@pytest.fixture()
def client(app):
    return app.test_client()


# ── Helper factories ──────────────────────────────────────────────────────────

def _make_objective(client, **overrides):
    payload = {
        "title": "Grow ARR",
        "owner": "Alice",
        "quarter": "Q2-2025",
        **overrides,
    }
    return client.post("/api/objectives", json=payload)


def _make_kr(client, objective_id: int, **overrides):
    payload = {
        "objective_id": objective_id,
        "title": "Close 10 enterprise deals",
        "unit": "deals",
        "target_value": 10,
        **overrides,
    }
    return client.post("/api/key-results", json=payload)


# ── Objectives ────────────────────────────────────────────────────────────────

class TestObjectives:
    def test_create_and_list(self, client):
        resp = _make_objective(client)
        assert resp.status_code == 201
        data = resp.get_json()
        assert data["title"] == "Grow ARR"
        assert data["progress_pct"] == 0.0

        list_resp = client.get("/api/objectives")
        assert list_resp.status_code == 200
        assert len(list_resp.get_json()) == 1

    def test_invalid_quarter(self, client):
        resp = _make_objective(client, quarter="2025-Q2")
        assert resp.status_code == 422

    def test_empty_title_rejected(self, client):
        resp = _make_objective(client, title="   ")
        assert resp.status_code == 422

    def test_update_objective(self, client):
        obj_id = _make_objective(client).get_json()["id"]
        resp = client.patch(f"/api/objectives/{obj_id}", json={"title": "New Title"})
        assert resp.status_code == 200
        assert resp.get_json()["title"] == "New Title"

    def test_delete_objective(self, client):
        obj_id = _make_objective(client).get_json()["id"]
        resp = client.delete(f"/api/objectives/{obj_id}")
        assert resp.status_code == 204
        assert client.get(f"/api/objectives/{obj_id}").status_code == 404

    def test_404_for_missing(self, client):
        assert client.get("/api/objectives/9999").status_code == 404


# ── Key Results ───────────────────────────────────────────────────────────────

class TestKeyResults:
    def test_create_kr(self, client):
        obj_id = _make_objective(client).get_json()["id"]
        resp = _make_kr(client, obj_id)
        assert resp.status_code == 201
        assert resp.get_json()["progress_pct"] == 0.0

    def test_current_exceeds_target_rejected(self, client):
        obj_id = _make_objective(client).get_json()["id"]
        resp = _make_kr(client, obj_id, target_value=5, current_value=10)
        assert resp.status_code == 422

    def test_negative_target_rejected(self, client):
        obj_id = _make_objective(client).get_json()["id"]
        resp = _make_kr(client, obj_id, target_value=-1)
        assert resp.status_code == 422

    def test_objective_not_found(self, client):
        resp = _make_kr(client, 9999)
        assert resp.status_code == 404

    def test_progress_pct_calculation(self, client):
        obj_id = _make_objective(client).get_json()["id"]
        kr = _make_kr(client, obj_id, target_value=10, current_value=5).get_json()
        assert kr["progress_pct"] == 50.0


# ── Check-ins ─────────────────────────────────────────────────────────────────

class TestCheckIns:
    def _setup(self, client):
        obj_id = _make_objective(client).get_json()["id"]
        kr_id = _make_kr(client, obj_id, target_value=10).get_json()["id"]
        return kr_id

    def test_create_checkin(self, client):
        kr_id = self._setup(client)
        resp = client.post(
            "/api/checkins",
            json={"key_result_id": kr_id, "progress_value": 4, "note": "Good week"},
        )
        assert resp.status_code == 201
        data = resp.get_json()
        assert data["progress_value"] == 4
        assert "ai_coaching" in data

    def test_progress_exceeds_target_rejected(self, client):
        kr_id = self._setup(client)
        resp = client.post(
            "/api/checkins",
            json={"key_result_id": kr_id, "progress_value": 99},
        )
        assert resp.status_code == 422

    def test_negative_progress_rejected(self, client):
        kr_id = self._setup(client)
        resp = client.post(
            "/api/checkins",
            json={"key_result_id": kr_id, "progress_value": -1},
        )
        assert resp.status_code == 422

    def test_kr_current_value_updated(self, client):
        kr_id = self._setup(client)
        client.post("/api/checkins", json={"key_result_id": kr_id, "progress_value": 7})
        kr = client.get(f"/api/key-results/{kr_id}").get_json()
        assert kr["current_value"] == 7


# ── AI Coach ─────────────────────────────────────────────────────────────────

class TestAICoach:
    def test_fallback_when_no_api_key(self, monkeypatch):
        monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)
        from backend.ai_coach import generate_coaching_nudge

        result = generate_coaching_nudge(
            kr_title="Close deals",
            unit="deals",
            target_value=10,
            current_value=5,
            progress_pct=50.0,
            note="On track",
            quarter="Q2-2025",
        )
        assert isinstance(result, str)
        assert len(result) > 10

    def test_progress_clamped_in_fallback(self):
        from backend.ai_coach import _fallback_message

        msg = _fallback_message(105.0)
        assert isinstance(msg, str)
