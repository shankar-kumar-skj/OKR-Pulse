/**
 * Dashboard — lists all Objectives with progress cards.
 * Entry point for the application.
 */

import { useState } from "react";
import { PlusCircle, Target } from "lucide-react";
import { useObjectives } from "../api/hooks.js";
import OKRCard from "../components/OKRCard.jsx";
import ObjectiveForm from "../components/ObjectiveForm.jsx";
import KeyResultForm from "../components/KeyResultForm.jsx";

export default function Dashboard() {
  const { data: objectives, isLoading, isError } = useObjectives();
  const [showObjForm, setShowObjForm] = useState(false);
  const [addKRFor, setAddKRFor] = useState(null); // objective object

  return (
    <main className="container" style={{ paddingTop: 36, paddingBottom: 60 }}>
      {/* Page header */}
      <div className="flex items-center justify-between" style={{ marginBottom: 32 }}>
        <div>
          <h1 style={{ fontSize: "2rem", marginBottom: 4 }}>Objectives</h1>
          <p className="text-sm text-muted">
            Track goals, key results, and weekly check-ins across your team.
          </p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => setShowObjForm(true)}
        >
          <PlusCircle size={15} /> New Objective
        </button>
      </div>

      {/* Content */}
      {isLoading && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))",
            gap: 20,
          }}
        >
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton" style={{ height: 200, borderRadius: 18 }} />
          ))}
        </div>
      )}

      {isError && (
        <div
          style={{
            textAlign: "center",
            padding: "48px 24px",
            color: "var(--danger)",
          }}
        >
          Could not load objectives. Is the backend running?
        </div>
      )}

      {!isLoading && !isError && objectives?.length === 0 && (
        <div className="empty-state">
          <div className="icon">
            <Target size={48} strokeWidth={1} />
          </div>
          <h3 style={{ marginBottom: 8 }}>No objectives yet</h3>
          <p className="text-sm text-muted" style={{ marginBottom: 20 }}>
            Create your first objective to start tracking progress.
          </p>
          <button className="btn btn-primary" onClick={() => setShowObjForm(true)}>
            <PlusCircle size={15} /> Create Objective
          </button>
        </div>
      )}

      {!isLoading && objectives?.length > 0 && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))",
            gap: 20,
          }}
        >
          {objectives.map((obj) => (
            <OKRCard
              key={obj.id}
              objective={obj}
              onAddKR={(o) => setAddKRFor(o)}
            />
          ))}
        </div>
      )}

      {/* Modals */}
      {showObjForm && <ObjectiveForm onClose={() => setShowObjForm(false)} />}
      {addKRFor && (
        <KeyResultForm objective={addKRFor} onClose={() => setAddKRFor(null)} />
      )}
    </main>
  );
}
