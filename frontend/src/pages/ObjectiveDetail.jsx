/**
 * ObjectiveDetail — shows full KR list with check-in history and coaching.
 */

import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft, PlusCircle, Sparkles, Trash2, ClipboardCheck, TrendingUp,
} from "lucide-react";
import { useObjective, useDeleteKeyResult, useCheckins } from "../api/hooks.js";
import ProgressBar from "../components/ProgressBar.jsx";
import KeyResultForm from "../components/KeyResultForm.jsx";
import CheckinForm from "../components/CheckinForm.jsx";

function CheckinHistory({ kr }) {
  const { data: checkins = [], isLoading } = useCheckins(kr.id);

  if (isLoading) return <div className="skeleton" style={{ height: 60, borderRadius: 8 }} />;
  if (!checkins.length) return (
    <p className="text-xs text-muted" style={{ fontStyle: "italic", padding: "4px 0" }}>
      No check-ins yet.
    </p>
  );

  return (
    <ul style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {checkins.map((ci) => (
        <li
          key={ci.id}
          style={{
            background: "var(--surface)",
            borderRadius: "var(--r-md)",
            border: "1px solid var(--border)",
            padding: "12px 16px",
          }}
        >
          <div className="flex items-center justify-between mb-1">
            <span style={{ fontWeight: 600, fontSize: ".85rem", color: "var(--ink)" }}>
              {ci.progress_value} {kr.unit}
            </span>
            <span className="text-xs text-muted">
              {new Date(ci.created_at).toLocaleDateString(undefined, {
                month: "short", day: "numeric", year: "numeric",
              })}
            </span>
          </div>
          {ci.note && (
            <p className="text-sm" style={{ color: "var(--ink-muted)", marginBottom: 8 }}>
              {ci.note}
            </p>
          )}
          {ci.ai_coaching && (
            <div
              style={{
                background: "var(--accent-dim)",
                borderLeft: "3px solid var(--accent)",
                borderRadius: "0 var(--r-sm) var(--r-sm) 0",
                padding: "8px 12px",
              }}
            >
              <div className="flex items-center gap-1 mb-1">
                <Sparkles size={11} style={{ color: "var(--accent)" }} />
                <span style={{ fontSize: ".72rem", fontWeight: 700, color: "var(--accent)", letterSpacing: ".04em", textTransform: "uppercase" }}>
                  AI Coaching
                </span>
              </div>
              <p style={{ fontSize: ".83rem", color: "var(--ink)", lineHeight: 1.6 }}>
                {ci.ai_coaching}
              </p>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

function KRRow({ kr, objectiveId, onCheckin }) {
  const deleteKR = useDeleteKeyResult();
  const [showHistory, setShowHistory] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleDelete = async () => {
    if (!confirmDelete) { setConfirmDelete(true); return; }
    await deleteKR.mutateAsync({ id: kr.id, objectiveId });
  };

  return (
    <div
      style={{
        background: "var(--white)",
        border: "1px solid var(--border)",
        borderRadius: "var(--r-lg)",
        overflow: "hidden",
        boxShadow: "var(--shadow-sm)",
      }}
    >
      <div style={{ padding: "18px 20px" }}>
        {/* Title + actions */}
        <div className="flex items-center justify-between mb-3">
          <h4 style={{ fontSize: ".95rem" }}>{kr.title}</h4>
          <div className="flex items-center gap-2">
            <button
              className="btn btn-sm btn-accent"
              onClick={() => onCheckin(kr)}
            >
              <ClipboardCheck size={13} /> Check-in
            </button>
            <button
              className={`btn btn-sm ${confirmDelete ? "btn-danger" : "btn-ghost"}`}
              onClick={handleDelete}
            >
              <Trash2 size={13} />
              {confirmDelete ? "Confirm?" : ""}
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="flex items-center gap-4 mb-3">
          <div>
            <span className="text-xs text-muted">Current</span>
            <p style={{ fontWeight: 700, fontSize: "1.1rem" }}>
              {kr.current_value} <span style={{ fontSize: ".8rem", fontWeight: 400, color: "var(--ink-muted)" }}>{kr.unit}</span>
            </p>
          </div>
          <div>
            <span className="text-xs text-muted">Target</span>
            <p style={{ fontWeight: 700, fontSize: "1.1rem" }}>
              {kr.target_value} <span style={{ fontSize: ".8rem", fontWeight: 400, color: "var(--ink-muted)" }}>{kr.unit}</span>
            </p>
          </div>
          <div style={{ marginLeft: "auto" }}>
            <span
              style={{
                fontSize: "1.5rem",
                fontFamily: "var(--font-display)",
                color: kr.progress_pct >= 80 ? "var(--success)" : kr.progress_pct >= 40 ? "var(--accent)" : "var(--warn)",
              }}
            >
              {kr.progress_pct?.toFixed(0)}%
            </span>
          </div>
        </div>

        <ProgressBar pct={kr.progress_pct} />

        {/* Toggle history */}
        <button
          className="btn btn-ghost btn-sm mt-4"
          onClick={() => setShowHistory((v) => !v)}
          style={{ fontSize: ".78rem" }}
        >
          <TrendingUp size={12} />
          {showHistory ? "Hide" : "Show"} check-in history
        </button>
      </div>

      {showHistory && (
        <div
          style={{
            borderTop: "1px solid var(--border)",
            padding: "16px 20px",
            background: "var(--surface)",
          }}
        >
          <CheckinHistory kr={kr} />
        </div>
      )}
    </div>
  );
}

export default function ObjectiveDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: objective, isLoading, isError } = useObjective(Number(id));
  const [showKRForm, setShowKRForm] = useState(false);
  const [checkinKR, setCheckinKR] = useState(null);

  if (isLoading) {
    return (
      <main className="container" style={{ paddingTop: 36 }}>
        <div className="skeleton" style={{ height: 200, borderRadius: 18 }} />
      </main>
    );
  }

  if (isError || !objective) {
    return (
      <main className="container" style={{ paddingTop: 36, textAlign: "center" }}>
        <p>Objective not found.</p>
        <button className="btn btn-ghost mt-4" onClick={() => navigate("/")}>
          Back
        </button>
      </main>
    );
  }

  const krs = objective.key_results ?? [];

  return (
    <main className="container" style={{ paddingTop: 36, paddingBottom: 60 }}>
      {/* Breadcrumb */}
      <button
        className="btn btn-ghost btn-sm"
        style={{ marginBottom: 20 }}
        onClick={() => navigate("/")}
      >
        <ArrowLeft size={14} /> All Objectives
      </button>

      {/* Objective header */}
      <div
        style={{
          background: "var(--white)",
          border: "1px solid var(--border)",
          borderRadius: "var(--r-xl)",
          padding: "28px 32px",
          marginBottom: 28,
          boxShadow: "var(--shadow-sm)",
        }}
      >
        <div className="flex items-center gap-2 mb-3">
          <span className="badge badge-teal">{objective.quarter}</span>
          <span className="badge badge-muted">{objective.owner}</span>
        </div>
        <h2 style={{ marginBottom: 16 }}>{objective.title}</h2>
        {objective.description && (
          <p className="text-sm" style={{ marginBottom: 16 }}>{objective.description}</p>
        )}
        <ProgressBar pct={objective.progress_pct} showLabel />
        <p className="text-xs text-muted mt-2">
          Overall progress: {objective.progress_pct?.toFixed(0)}% across {krs.length} key result{krs.length !== 1 ? "s" : ""}
        </p>
      </div>

      {/* Key results */}
      <div className="flex items-center justify-between" style={{ marginBottom: 16 }}>
        <h3 style={{ fontSize: "1rem" }}>Key Results</h3>
        <button className="btn btn-primary btn-sm" onClick={() => setShowKRForm(true)}>
          <PlusCircle size={13} /> Add Key Result
        </button>
      </div>

      {krs.length === 0 ? (
        <div className="empty-state">
          <p className="text-muted">No key results. Add one to start tracking progress.</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {krs.map((kr) => (
            <KRRow
              key={kr.id}
              kr={kr}
              objectiveId={objective.id}
              onCheckin={(kr) => setCheckinKR(kr)}
            />
          ))}
        </div>
      )}

      {/* Modals */}
      {showKRForm && (
        <KeyResultForm objective={objective} onClose={() => setShowKRForm(false)} />
      )}
      {checkinKR && (
        <CheckinForm keyResult={checkinKR} onClose={() => setCheckinKR(null)} />
      )}
    </main>
  );
}
