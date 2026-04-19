/**
 * ObjectiveForm — modal for creating a new Objective.
 */

import { useState } from "react";
import { X } from "lucide-react";
import { useCreateObjective } from "../api/hooks.js";

const QUARTERS = ["Q1", "Q2", "Q3", "Q4"];
const currentYear = new Date().getFullYear();
const YEARS = [currentYear - 1, currentYear, currentYear + 1];

export default function ObjectiveForm({ onClose }) {
  const [title, setTitle] = useState("");
  const [owner, setOwner] = useState("");
  const [quarter, setQuarter] = useState(`Q${Math.ceil((new Date().getMonth() + 1) / 3)}`);
  const [year, setYear] = useState(String(currentYear));
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  const createObj = useCreateObjective();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await createObj.mutateAsync({
        title: title.trim(),
        owner: owner.trim(),
        quarter: `${quarter}-${year}`,
        description: description.trim() || undefined,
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
          <h3>New Objective</h3>
          <button className="btn btn-icon btn-ghost" onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        <p className="text-sm text-muted mb-2">Define a high-level goal for your team this quarter.</p>
        <hr className="divider" />

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="form-group">
            <label className="form-label">Objective title *</label>
            <input
              className="form-input"
              placeholder="e.g. Grow enterprise revenue in APAC"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              maxLength={255}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Owner *</label>
            <input
              className="form-input"
              placeholder="e.g. Sarah Kim"
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
              required
              maxLength={128}
            />
          </div>

          <div className="flex gap-3">
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Quarter *</label>
              <select
                className="form-select"
                value={quarter}
                onChange={(e) => setQuarter(e.target.value)}
              >
                {QUARTERS.map((q) => (
                  <option key={q} value={q}>{q}</option>
                ))}
              </select>
            </div>
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Year *</label>
              <select
                className="form-select"
                value={year}
                onChange={(e) => setYear(e.target.value)}
              >
                {YEARS.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Description (optional)</label>
            <textarea
              className="form-textarea"
              placeholder="Why does this matter? What does success look like?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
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
            <button type="submit" className="btn btn-primary" disabled={createObj.isPending}>
              {createObj.isPending ? "Creating…" : "Create Objective"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
