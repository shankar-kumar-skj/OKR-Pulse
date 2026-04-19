/**
 * OKRCard — displays one Objective with its aggregate progress and KR list.
 */

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Trash2, ChevronRight, PlusCircle, Zap } from "lucide-react";
import ProgressBar from "./ProgressBar.jsx";
import { useDeleteObjective } from "../api/hooks.js";

export default function OKRCard({ objective, onAddKR }) {
  const navigate = useNavigate();
  const deleteObj = useDeleteObjective();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleDelete = async (e) => {
    e.stopPropagation();
    if (!confirmDelete) { setConfirmDelete(true); return; }
    await deleteObj.mutateAsync(objective.id);
    setConfirmDelete(false);
  };

  const krs = objective.key_results ?? [];
  const pct = objective.progress_pct ?? 0;

  return (
    <article className="card" style={{ transition: "box-shadow .2s" }}>
      {/* Header */}
      <div
        style={{
          padding: "20px 24px 16px",
          cursor: "pointer",
          borderBottom: "1px solid var(--border)",
        }}
        onClick={() => navigate(`/objectives/${objective.id}`)}
      >
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="badge badge-teal">{objective.quarter}</span>
            <span className="badge badge-muted">{objective.owner}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              className={`btn btn-sm ${confirmDelete ? "btn-danger" : "btn-ghost"}`}
              onClick={handleDelete}
              title={confirmDelete ? "Click again to confirm" : "Delete objective"}
            >
              <Trash2 size={13} />
              {confirmDelete ? "Confirm?" : ""}
            </button>
            <ChevronRight size={16} style={{ color: "var(--ink-muted)" }} />
          </div>
        </div>

        <h3 style={{ marginBottom: 12, fontSize: "1.1rem" }}>{objective.title}</h3>

        <ProgressBar pct={pct} showLabel />
        <p className="text-xs text-muted mt-1">
          {krs.length} key result{krs.length !== 1 ? "s" : ""} · {pct.toFixed(0)}% complete
        </p>
      </div>

      {/* Key results mini-list */}
      <div style={{ padding: "12px 24px 16px" }}>
        {krs.length === 0 ? (
          <p className="text-sm text-muted" style={{ fontStyle: "italic" }}>
            No key results yet.
          </p>
        ) : (
          <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: 10 }}>
            {krs.map((kr) => (
              <li key={kr.id}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm" style={{ color: "var(--ink)", fontWeight: 500 }}>
                    {kr.title}
                  </span>
                  <span className="text-xs text-muted">
                    {kr.current_value} / {kr.target_value} {kr.unit}
                  </span>
                </div>
                <ProgressBar pct={kr.progress_pct} size="sm" />
              </li>
            ))}
          </ul>
        )}

        <button
          className="btn btn-ghost btn-sm mt-4"
          onClick={(e) => { e.stopPropagation(); onAddKR(objective); }}
          style={{ width: "100%", justifyContent: "center" }}
        >
          <PlusCircle size={14} /> Add Key Result
        </button>
      </div>
    </article>
  );
}
