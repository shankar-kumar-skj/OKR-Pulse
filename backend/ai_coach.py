"""
OKR Pulse — AI coaching nudge generator.

Calls the Anthropic Messages API to produce a short, constructive coaching
comment after each check-in.  The prompt is deliberately constrained so the
model stays within its allowed scope (see claude.md for the full policy).

Guardrails enforced here:
- Temperature capped at 0.4 — keeps output focused, not creative
- Max tokens: 180 — forces brevity (≈2–3 sentences)
- System prompt forbids salary info, personal assessments, and negative framing
- Progress percentage is clamped to [0, 100] before being sent to the model
- A fallback message is returned on any API error so the UI never breaks
"""

from __future__ import annotations

import logging
import os
from typing import Optional

logger = logging.getLogger(__name__)

_SYSTEM_PROMPT = """
You are an OKR performance coach embedded in OKR Pulse.

Your role is to deliver a SHORT (2–3 sentence), CONSTRUCTIVE coaching nudge
after an employee logs a weekly check-in.

STRICT RULES — never violate these:
1. Be encouraging and solution-focused. Never criticise the person.
2. Do NOT reference salary, compensation, bonuses, or personal assessments.
3. Do NOT make assumptions about the individual's ability or worth.
4. Never state that a goal is impossible or that the person is behind schedule
   in a discouraging way.
5. Progress values are between 0 and 100 percent. Never imply progress > 100%.
6. Respond ONLY with the coaching nudge text — no preamble, no sign-off.
7. Keep your response under 60 words.
""".strip()


def generate_coaching_nudge(
    kr_title: str,
    unit: str,
    target_value: float,
    current_value: float,
    progress_pct: float,
    note: Optional[str],
    quarter: str,
) -> str:
    """
    Call the Anthropic API and return a coaching comment.

    Falls back gracefully to a generic message if the API is unavailable or
    the key is not configured.

    Args:
        kr_title:      Human-readable name of the Key Result.
        unit:          Unit of measurement (e.g. "deals", "NPS points").
        target_value:  Numeric goal for the quarter.
        current_value: Latest reported value after this check-in.
        progress_pct:  Derived percentage (0–100).
        note:          Optional free-text note from the employee.
        quarter:       The active quarter string, e.g. "Q2-2025".

    Returns:
        A short coaching string suitable for display in the UI.
    """
    api_key = os.getenv("ANTHROPIC_API_KEY")
    if not api_key:
        logger.warning("ANTHROPIC_API_KEY not set — skipping AI coaching")
        return _fallback_message(progress_pct)

    # Clamp percentage defensively before sending to the model
    safe_pct = max(0.0, min(100.0, progress_pct))

    user_message = (
        f"Key Result: {kr_title}\n"
        f"Quarter: {quarter}\n"
        f"Target: {target_value} {unit}\n"
        f"Current: {current_value} {unit} ({safe_pct:.1f}% complete)\n"
    )
    if note:
        user_message += f"Employee note: {note}\n"

    user_message += "\nProvide a brief coaching nudge."

    try:
        import anthropic  # imported lazily so tests don't require the package

        client = anthropic.Anthropic(api_key=api_key)
        response = client.messages.create(
            model="claude-sonnet-4-20250514",
            max_tokens=180,
            temperature=0.4,
            system=_SYSTEM_PROMPT,
            messages=[{"role": "user", "content": user_message}],
        )
        nudge = response.content[0].text.strip()
        logger.info("AI coaching nudge generated", extra={"kr_title": kr_title})
        return nudge

    except Exception as exc:  # noqa: BLE001
        logger.error("AI coaching call failed: %s", exc)
        return _fallback_message(safe_pct)


def _fallback_message(progress_pct: float) -> str:
    """Return a generic, safe coaching message when the API is unavailable."""
    if progress_pct >= 80:
        return "Great momentum — you're almost there! Keep the cadence steady through the finish line."
    if progress_pct >= 50:
        return "Solid progress so far. Consider what actions would make the biggest impact in the weeks ahead."
    if progress_pct >= 25:
        return "You've made a start — now is a great time to identify any blockers and double down on what's working."
    return "Every journey starts with a first step. Log your early wins to build momentum and visibility."
