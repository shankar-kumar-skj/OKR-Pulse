# agents.md — Agentic Constraints for OKR Pulse

This file defines the operating boundaries for any AI agent (Claude Code,
Copilot Workspace, or similar) that has write access to this repository.

---

## Allowed actions

- Read any file in the repository.
- Write new tests under `backend/tests/` or `frontend/src/test/`.
- Add new React components under `frontend/src/components/`.
- Add new Flask routes under `backend/routes/`.
- Update `backend/requirements.txt` when adding a dependency.
- Refactor code for clarity, provided all existing tests still pass.

## Restricted actions (require human approval)

| Action | Reason |
|---|---|
| Modifying `claude.md` or `agents.md` | Guards the AI guidance itself |
| Removing or weakening Pydantic validators | Could allow invalid data into the DB |
| Changing the database schema | Requires migration review |
| Adding new LLM calls outside `ai_coach.py` | Single point of AI control |
| Altering the system prompt in `ai_coach.py` | Tone/safety guardrail |
| Removing tests | Reduces coverage |

## Prohibited actions

- Hardcoding API keys, tokens, or credentials anywhere.
- Sending user data (notes, names, emails) to any third-party service other
  than the Anthropic Messages API via `ai_coach.py`.
- Generating content that violates the tone rules in `claude.md §3`.
- Disabling CORS protections.
- Creating endpoints that expose raw database IDs in a way that enables IDOR.

---

## Verification checklist before committing

1. `pytest backend/tests/ -v` passes with no failures.
2. `vitest run` passes with no failures.
3. No secrets in any staged file (`git diff --staged | grep -i key`).
4. New endpoints have Pydantic validation and at least one test.
5. `claude.md` and `agents.md` are unchanged.
