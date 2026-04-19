"""
OKR Pulse — Flask application factory.

Initialises extensions, registers blueprints, and configures structured
logging so every request leaves an observable trace.
"""

from __future__ import annotations

import logging
import sys
from typing import Optional

from flask import Flask, jsonify, request
from flask_cors import CORS

from .extensions import db
from .routes.objectives import bp as objectives_bp
from .routes.key_results import bp as key_results_bp
from .routes.checkins import bp as checkins_bp


def create_app(config_object: Optional[str] = None) -> Flask:
    """Create and configure the Flask application."""
    app = Flask(__name__)

    # ── Configuration ────────────────────────────────────────────────────────
    app.config.setdefault("SQLALCHEMY_DATABASE_URI", "sqlite:///okr_pulse.db")
    app.config.setdefault("SQLALCHEMY_TRACK_MODIFICATIONS", False)
    app.config.setdefault("JSON_SORT_KEYS", False)

    if config_object:
        app.config.from_object(config_object)

    # ── Logging ──────────────────────────────────────────────────────────────
    _configure_logging(app)

    # ── Extensions ───────────────────────────────────────────────────────────
    db.init_app(app)
    CORS(app, origins=["http://localhost:3000", "http://localhost:5173"])

    # ── Blueprints ───────────────────────────────────────────────────────────
    app.register_blueprint(objectives_bp, url_prefix="/api/objectives")
    app.register_blueprint(key_results_bp, url_prefix="/api/key-results")
    app.register_blueprint(checkins_bp, url_prefix="/api/checkins")

    # ── Database init ────────────────────────────────────────────────────────
    with app.app_context():
        db.create_all()

    # ── Error handlers ───────────────────────────────────────────────────────
    @app.errorhandler(400)
    def bad_request(e):
        return jsonify({"error": "Bad request", "detail": str(e)}), 400

    @app.errorhandler(404)
    def not_found(e):
        return jsonify({"error": "Resource not found"}), 404

    @app.errorhandler(500)
    def internal_error(e):
        app.logger.error("Unhandled exception", exc_info=True)
        return jsonify({"error": "Internal server error"}), 500

    @app.after_request
    def log_request(response):
        app.logger.info(
            "request",
            extra={
                "method": request.method,
                "path": request.path,
                "status": response.status_code,
            },
        )
        return response

    return app


def _configure_logging(app: Flask) -> None:
    handler = logging.StreamHandler(sys.stdout)
    handler.setFormatter(
        logging.Formatter(
            fmt='{"time":"%(asctime)s","level":"%(levelname)s","msg":"%(message)s"}',
            datefmt="%Y-%m-%dT%H:%M:%S",
        )
    )
    app.logger.handlers = [handler]
    app.logger.setLevel(logging.INFO)
    app.logger.propagate = False
