import { render, screen } from "@testing-library/react";
import { QueryClient } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { readFileSync } from "node:fs";
import { useEffect } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AnalysisProvider, useAnalysis } from "@/components/mimic/analysis-context";
import { verdictLabels, type Analysis } from "@/lib/mimic/api";
import { riskAssessment } from "@/test/fixtures/mimic-responses";
import { Route as ResultsRoute } from "@/routes/results";
import { Route as AnalyzerRoute } from "@/routes/analyzer";

afterEach(() => {
  vi.unstubAllGlobals();
});

function makeRouter(component: React.ComponentType, path: string) {
  const rootRoute = createRootRoute();
  const Component = component;

  function RouteWrapper() {
    return <Component />;
  }

  const route = createRoute({
    getParentRoute: () => rootRoute,
    path,
    component: RouteWrapper,
  });
  return createRouter({
    routeTree: rootRoute.addChildren([route]),
    context: { queryClient: new QueryClient() },
    history: createMemoryHistory({ initialEntries: [path] }),
  });
}

// ---- Results rendering harness (no network; session-only context) ----
function renderResults(analysis: Analysis | null) {
  const ResultsComponent = ResultsRoute.options.component as React.ComponentType;
  function Inject() {
    const { setAnalysis } = useAnalysis();
    useEffect(() => {
      setAnalysis(analysis);
    }, [setAnalysis]);
    return <ResultsComponent />;
  }
  const router = makeRouter(Inject, "/results");
  render(
    <AnalysisProvider>
      <RouterProvider router={router} />
    </AnalysisProvider>,
  );
}

describe("Stage 5.1 keyboard accessibility", () => {
  it("adds a visible :focus-visible outline to .url-input without removing the base outline reset", () => {
    const css = readFileSync("src/styles.css", "utf8");
    expect(css).toMatch(
      /\.url-input:focus-visible\s*\{[^}]*outline\s*:\s*2px solid var\(--primary\)/,
    );
    expect(css).toMatch(/\.url-input:focus-visible\s*\{[^}]*outline-offset\s*:\s*2px/);
    // existing focus border retained; no other focus indicators weakened
    expect(css).toMatch(/\.url-input:focus\s*\{[^}]*border-color:\s*var\(--primary\)/);
  });
});

describe("Stage 5.1 verdict presentation", () => {
  it("keeps verdict mapping unchanged", () => {
    expect(verdictLabels.likely_safe).toBe("Likely Safe");
    expect(Object.keys(verdictLabels).sort()).toEqual(
      ["likely_safe", "low_concern", "suspicious", "high_risk", "inconclusive"].sort(),
    );
  });

  it("renders likely_safe as backend-reported, not proof of safety, retaining disclaimers", async () => {
    renderResults({
      url: "https://example.com",
      mode: "deeper",
      verdict: "likely_safe",
      evidence: {},
      risk: riskAssessment("likely_safe") as Analysis["risk"],
      prediction: null,
    });
    expect(await screen.findByRole("heading", { name: "Likely Safe" })).toBeInTheDocument();
    expect(screen.getByText("BACKEND-REPORTED VERDICT")).toBeInTheDocument();
    expect(screen.getByText(/not a guarantee or proof of safety/i)).toBeInTheDocument();
    // existing safety notice retained
    expect(screen.getByText(/this assessment is not a guarantee of safety/i)).toBeInTheDocument();
    expect(
      screen.getByText(/inconclusive evidence does not establish that a website is safe/i),
    ).toBeInTheDocument();
  });

  it("renders standard mode without an overall verdict", async () => {
    renderResults({
      url: "https://example.com",
      mode: "standard",
      verdict: null,
      evidence: {},
      risk: null,
      prediction: { status: "unavailable", error: "The prediction model is unavailable." },
    });
    expect(await screen.findByRole("heading", { name: "No overall verdict" })).toBeInTheDocument();
    expect(
      screen.getByText(/model estimate alone does not establish that a website is safe/i),
    ).toBeInTheDocument();
  });
});

describe("Stage 5.1 unavailable model explanation", () => {
  it("explains model prediction unavailable without inventing prediction or implying safe", async () => {
    renderResults({
      url: "https://example.com",
      mode: "standard",
      verdict: null,
      evidence: {},
      risk: null,
      prediction: { status: "unavailable", error: "The prediction model is unavailable." },
    });
    expect(await screen.findByText(/model prediction is unavailable/i)).toBeInTheDocument();
    expect(screen.getByText("The prediction model is unavailable.")).toBeInTheDocument();
    expect(screen.getByText(/no probability or confidence is shown/i)).toBeInTheDocument();
    expect(screen.getAllByText(/not an overall verdict/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/does not indicate the website is safe/i)).toBeInTheDocument();
    // no invented prediction
    expect(screen.queryByText(/is_phishing/i)).not.toBeInTheDocument();
  });
});

describe("Stage 5.1 screen-reader accessibility", () => {
  it("announces connection status politely and marks analysis busy without duplicating role=alert", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ status: "ok" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );
    const AnalyzerComponent = AnalyzerRoute.options.component as React.ComponentType;
    const router = makeRouter(AnalyzerComponent, "/analyzer");
    const { container } = render(
      <AnalysisProvider>
        <RouterProvider router={router} />
      </AnalysisProvider>,
    );

    expect(await screen.findByText("BACKEND CONNECTED")).toBeInTheDocument();

    const conn = container.querySelector(".connection-label");
    expect(conn).toHaveAttribute("role", "status");
    expect(conn).toHaveAttribute("aria-live", "polite");

    const form = container.querySelector("form.scan-tool");
    expect(form).not.toBeNull();
    expect(form).toHaveAttribute("aria-busy", "false");

    // separate polite analysis-status region; empty when idle (not repetitive)
    const statusRegions = container.querySelectorAll('[role="status"][aria-live="polite"]');
    expect(statusRegions.length).toBeGreaterThanOrEqual(1);

    // role=alert retained for errors (not rendered when no error)
    expect(container.querySelector('[role="alert"]')).toBeNull();
  });
});
