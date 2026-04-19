/**
 * OKR Pulse — React component tests (Vitest + React Testing Library).
 */

import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ProgressBar from "../components/ProgressBar.jsx";

// ── ProgressBar ───────────────────────────────────────────────────────────────

describe("ProgressBar", () => {
  it("renders with correct aria attributes", () => {
    render(<ProgressBar pct={60} />);
    const bar = screen.getByRole("progressbar");
    expect(bar).toBeDefined();
    expect(bar.getAttribute("aria-valuenow")).toBe("60");
    expect(bar.getAttribute("aria-valuemin")).toBe("0");
    expect(bar.getAttribute("aria-valuemax")).toBe("100");
  });

  it("clamps values above 100", () => {
    render(<ProgressBar pct={150} showLabel />);
    const bar = screen.getByRole("progressbar");
    expect(bar.getAttribute("aria-valuenow")).toBe("100");
  });

  it("clamps negative values to 0", () => {
    render(<ProgressBar pct={-10} showLabel />);
    const bar = screen.getByRole("progressbar");
    expect(bar.getAttribute("aria-valuenow")).toBe("0");
  });

  it("shows label when showLabel is true", () => {
    render(<ProgressBar pct={42} showLabel />);
    expect(screen.getByText("42%")).toBeDefined();
  });

  it("does not show label by default", () => {
    render(<ProgressBar pct={42} />);
    expect(screen.queryByText("42%")).toBeNull();
  });
});
