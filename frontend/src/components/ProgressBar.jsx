/**
 * ProgressBar — animated progress indicator with colour-coded fill.
 *
 * Props:
 *   pct        {number}  0–100
 *   size       "sm"|"md" bar height
 *   showLabel  {boolean} render percentage text
 */

export default function ProgressBar({ pct = 0, size = "md", showLabel = false }) {
  const safePct = Math.min(100, Math.max(0, pct));

  const color =
    safePct >= 80
      ? "var(--success)"
      : safePct >= 40
      ? "var(--accent)"
      : "var(--warn)";

  const height = size === "sm" ? "5px" : "8px";

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <div
        className="progress-track"
        style={{ height, flex: 1 }}
        role="progressbar"
        aria-valuenow={safePct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="progress-fill"
          style={{ width: `${safePct}%`, background: color }}
        />
      </div>
      {showLabel && (
        <span
          style={{
            fontSize: ".78rem",
            fontWeight: 600,
            color: "var(--ink-muted)",
            minWidth: 36,
            textAlign: "right",
          }}
        >
          {safePct.toFixed(0)}%
        </span>
      )}
    </div>
  );
}
