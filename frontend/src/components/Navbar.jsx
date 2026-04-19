import { Link, useLocation } from "react-router-dom";
import { Target } from "lucide-react";

export default function Navbar() {
  const { pathname } = useLocation();

  return (
    <header
      style={{
        borderBottom: "1px solid var(--border)",
        background: "var(--white)",
        position: "sticky",
        top: 0,
        zIndex: 100,
      }}
    >
      <div
        className="container"
        style={{
          height: 60,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        {/* Logo */}
        <Link
          to="/"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            textDecoration: "none",
          }}
        >
          <div
            style={{
              width: 32,
              height: 32,
              background: "var(--ink)",
              borderRadius: 8,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Target size={17} color="white" />
          </div>
          <span
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "1.2rem",
              color: "var(--ink)",
            }}
          >
            OKR Pulse
          </span>
        </Link>

        {/* Nav */}
        <nav style={{ display: "flex", gap: 4 }}>
          {[{ label: "Dashboard", to: "/" }].map(({ label, to }) => (
            <Link
              key={to}
              to={to}
              style={{
                padding: "6px 14px",
                borderRadius: "var(--r-sm)",
                fontSize: ".875rem",
                fontWeight: pathname === to ? 600 : 400,
                color: pathname === to ? "var(--ink)" : "var(--ink-muted)",
                background: pathname === to ? "var(--surface-2)" : "transparent",
                textDecoration: "none",
                transition: "background .15s",
              }}
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
