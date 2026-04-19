# claude.md — AI Guidance for OKR Pulse

This file constrains how Claude (and any LLM agent) behaves when working on
or within this codebase. Read this before writing any code, generating any
user-facing copy, or calling the AI coaching endpoint.

---

## 1. Project context

OKR Pulse is a lightweight OKR management tool. It has three data entities:

```
Objective  ──<  KeyResult  ──<  CheckIn
```

The AI coaching feature generates a short nudge after each check-in. It is
the **only** place where an LLM is called at runtime.

---

## 2. Schema invariants — never violate these

| Constraint | Rule |
|---|---|
| `KeyResult.current_value` | `0 ≤ current_value ≤ target_value` |
| `KeyResult.target_value` | `target_value > 0` |
| `CheckIn.progress_value` | `0 ≤ progress_value ≤ KeyResult.target_value` |
| `Objective.quarter` | Must match `Q[1-4]-YYYY` (e.g. `Q2-2025`) |
| Progress percentage | Always derived: `(current / target) * 100`, capped at 100 |

**Never generate or suggest code that can produce `progress_pct > 100`.**

---

## 3. AI coaching tone rules

The coaching nudge must be:

- **Constructive and forward-looking.** Focus on what can be done, not what went wrong.
- **Concise.** 2–3 sentences maximum (~60 words).
- **Specific when possible.** Reference the KR title, unit, and remaining gap.
- **Encouraging without being hollow.** Avoid empty phrases like "Great job!" with no substance.

The coaching nudge must **never**:

- Reference salary, compensation, bonuses, or performance ratings.
- Make personal assessments of the individual's ability, personality, or worth.
- Use negative, discouraging, or shaming language (e.g. "You are behind").
- Imply a goal is impossible or unachievable.
- Claim progress > 100%.
- Include preambles like "Sure, here is your coaching nudge:" — output only the nudge text.

---

## 4. Code style rules

- **Language:** Python 3.11+ with type hints on all function signatures.
- **Docstrings:** All public functions, classes, and modules must have a docstring.
- **Validation:** All API inputs go through Pydantic v2 schemas before touching the DB.
- **Error handling:** Catch specific exceptions; never bare `except:`.
- **Logging:** Use structured logging (key=value or JSON). No `print()` statements in production paths.
- **Tests:** Any new endpoint must have at least one happy-path and one invalid-input test.
- **Frontend:** React functional components with hooks. No class components.
- **No secrets in code:** API keys come from environment variables only.

---

## 5. What the AI agent should not do

When an AI agent (e.g. Claude in an agentic coding context) is operating on
this codebase, it must not:

- Delete or modify `claude.md` or `agents.md`.
- Lower the validation strictness (e.g. remove Pydantic validators).
- Add endpoints that bypass authentication if authentication is introduced later.
- Commit secrets, credentials, or personally identifiable information.
- Introduce dependencies without updating `requirements.txt`.
- Remove test coverage for existing features.

---

## 6. Recommended model parameters for coaching

```python
model       = "claude-sonnet-4-20250514"
max_tokens  = 180          # forces brevity
temperature = 0.4          # focused, not creative
```

Do not raise `max_tokens` above 250 or `temperature` above 0.7 without a
documented reason.

---

## 7. Fallback behaviour

If the Anthropic API is unavailable:

1. Log the error at `WARNING` level.
2. Return a safe, pre-written fallback message (see `ai_coach._fallback_message`).
3. Never surface the raw exception to the end user.
4. Never block the check-in from being saved.
