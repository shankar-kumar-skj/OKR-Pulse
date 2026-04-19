/**
 * CheckinForm — modal form for logging a weekly progress check-in.
 * Shows AI coaching nudge inline after submission.
 */

import { useState } from "react";
import { X, Sparkles, Loader } from "lucide-react";
import { useCreateCheckin } from "../api/hooks.js";

export default function CheckinForm({ keyResult, onClose }) {
  const [progressValue, setProgressValue] = useState(
    String(keyResult.current_value)
  );
  const [note, setNote] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const createCheckin = useCreateCheckin();

  const pct =
    keyResult.target_value > 0
      ? Math.min(100, (parseFloat(progressValue || 0) / keyResult.target_value) * 100)
      : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const val = parseFloat(progressValue);
    if (isNaN(val) || val < 0) {
      setError("Please enter a valid non-negative number.");
      return;
    }
    if (val > keyResult.target_value) {
      setError(`Value cannot exceed the target of ${keyResult.target_value} ${keyResult.unit}.`);
      return;
    }

    try {
      const data = await createCheckin.mutateAsync({
        key_result_id: keyResult.id,
        progress_value: val,
        note: note.trim() || undefined,
      });
      setResult(data);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between mb-2">
          <h3 style={{ fontSize: "1.1rem" }}>Log Check-in</h3>
          <button className="btn btn-icon btn-ghost" onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        <p className="text-sm text-muted mb-2">
          <strong style={{ color: "var(--ink)" }}>{keyResult.title}</strong>
          &nbsp;·&nbsp;Target: {keyResult.target_value} {keyResult.unit}
        </p>
        <hr className="divider" />

        {/* After submission — show coaching */}
        {result ? (
          <div>
            <div
              style={{
                background: "var(--accent-dim)",
                border: "1px solid var(--accent-mid)",
                borderRadius: "var(--r-md)",
                padding: "16px 20px",
              }}
            >
              <div className="flex items-center gap-2 mb-2">
                <Sparkles size={15} style={{ color: "var(--accent)" }} />
                <span style={{ fontWeight: 600, fontSize: ".85rem", color: "var(--accent)" }}>
                  AI Coaching Nudge
                </span>
              </div>
              <p style={{ fontSize: ".9rem", color: "var(--ink)", lineHeight: 1.65 }}>
                {result.ai_coaching}
              </p>
            </div>
            <p className="text-sm text-muted mt-4">
              Progress logged: <strong>{result.progress_value} {keyResult.unit}</strong>
            </p>
            <button className="btn btn-primary mt-4 w-full" onClick={onClose}>
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {/* Progress input */}
            <div className="form-group">
              <label className="form-label">
                Current value ({keyResult.unit})
              </label>
              <input
                className="form-input"
                type="number"
                step="any"
                min="0"
                max={keyResult.target_value}
                value={progressValue}
                onChange={(e) => setProgressValue(e.target.value)}
                required
              />
              {/* Live progress preview */}
              <div style={{ marginTop: 6 }}>
                <div
                  style={{
                    height: 6,
                    background: "var(--surface-2)",
                    borderRadius: 99,
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${pct}%`,
                      background:
                        pct >= 80
                          ? "var(--success)"
                          : pct >= 40
                          ? "var(--accent)"
                          : "var(--warn)",
                      borderRadius: 99,
                      transition: "width .3s",
                    }}
                  />
                </div>
                <p className="text-xs text-muted mt-1">{pct.toFixed(0)}% of target</p>
              </div>
            </div>

            {/* Note */}
            <div className="form-group">
              <label className="form-label">Note (optional)</label>
              <textarea
                className="form-textarea"
                placeholder="What's driving this? Any blockers or wins to share?"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={2000}
              />
            </div>

            {error && (
              <p
                style={{
                  color: "var(--danger)",
                  fontSize: ".85rem",
                  background: "#fef2f2",
                  padding: "8px 12px",
                  borderRadius: "var(--r-sm)",
                }}
              >
                {error}
              </p>
            )}

            <button
              className="btn btn-accent w-full"
              type="submit"
              disabled={createCheckin.isPending}
              style={{ justifyContent: "center" }}
            >
              {createCheckin.isPending ? (
                <>
                  <Loader size={14} style={{ animation: "spin 1s linear infinite" }} />
                  Getting AI coaching…
                </>
              ) : (
                <>
                  <Sparkles size={14} /> Submit & Get Coaching
                </>
              )}
            </button>
          </form>
        )}
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
