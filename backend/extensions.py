"""Shared Flask extensions — imported by app.py and models.py to avoid circular imports."""

from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()
