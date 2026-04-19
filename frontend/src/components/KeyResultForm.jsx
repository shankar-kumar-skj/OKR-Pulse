/**
 * KeyResultForm — modal for adding a Key Result to an Objective.
 */

import { useState } from "react";
import { X } from "lucide-react";
import { useCreateKeyResult } from "../api/hooks.js";

export default function KeyResultForm({ objective, onClose }) {
  const [title, setTitle] = useState("");
  const [unit, setUnit] = useState("units");
  const [targetValue, setTargetValue] = useState("");
  const [error, setError] = useState("");

  const createKR = useCreateKeyResult();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const target = parseFloat(targetValue);
    if (isNaN(target) || target <= 0) {
      setError("Target must be a positive number.");
      return;
    }

    try {
      await createKR.mutateAsync({
        objective_id: objective.id,
        title: title.trim(),
        unit: unit.trim() || "units",
        target_value: target,
        current_value: 0,
      });
      onClose();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-2">
          <h3>Add Key Result</h3>
          <button className="btn btn-icon btn-ghost" onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        <p className="text-sm text-muted mb-2">
          For: <strong style={{ color: "var(--ink)" }}>{objective.title}</strong>
        </p>
        <hr className="divider" />

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="form-group">
            <label className="form-label">Key Result *</label>
            <input
              className="form-input"
              placeholder="e.g. Close 10 new enterprise deals"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              maxLength={255}
            />
          </div>

          <div className="flex gap-3">
            <div className="form-group" style={{ flex: 2 }}>
              <label className="form-label">Target value *</label>
              <input
                className="form-input"
                type="number"
                step="any"
                min="0.01"
                placeholder="e.g. 10"
                value={targetValue}
                onChange={(e) => setTargetValue(e.target.value)}
                required
              />
            </div>
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Unit</label>
              <input
                className="form-input"
                placeholder="deals"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                maxLength={64}
              />
            </div>
          </div>

          {error && (
            <p style={{ color: "var(--danger)", fontSize: ".85rem", background: "#fef2f2", padding: "8px 12px", borderRadius: "var(--r-sm)" }}>
              {error}
            </p>
          )}

          <div className="flex gap-3 justify-between">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={createKR.isPending}>
              {createKR.isPending ? "Saving…" : "Add Key Result"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
