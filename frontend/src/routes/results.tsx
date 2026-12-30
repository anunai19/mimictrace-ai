import { createFileRoute, Link } from "@tanstack/react-router";
import { FileSearch, ArrowRight, ScanEye, ShieldAlert, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAnalysis } from "@/components/mimic/analysis-context";
import { pageHead } from "@/lib/mimic/meta";
import { verdictLabels } from "@/lib/mimic/api";
export const Route = createFileRoute("/results")({
  head: () =>
    pageHead(
      "Analysis Results",
      "Review backend-reported verdicts, evidence, and limitations for your latest MimicTrace AI URL analysis.",
    ),
  component: Results,
});
function Results() {
  const { analysis } = useAnalysis();
  const groups = [
    { title: "URL characteristics", keys: ["url_characteristics", "url_features"] },
    { title: "Domain & DNS evidence", keys: ["domain", "dns", "domain_evidence"] },
    { title: "Certificate information", keys: ["certificate", "ssl", "tls"] },
    { title: "HTML & website evidence", keys: ["html", "website", "html_evidence"] },
    {
      title: "Visual similarity & brand evidence",
      keys: ["visual", "visual_similarity", "brand", "visual_evidence"],
    },
    { title: "Relationship graph evidence", keys: ["relationships"] },
    { title: "Limitations & missing evidence", keys: ["limitations", "missing_evidence"] },
  ];
  const knownKeys = new Set(groups.flatMap((group) => group.keys));
  const extra = analysis
    ? Object.fromEntries(Object.entries(analysis.evidence).filter(([key]) => !knownKeys.has(key)))
    : {};
  const sourceStatuses = analysis?.risk?.evidence_summary?.source_statuses ?? {};
  const infraStatuses = ["domain", "tls", "html"].map((key) => sourceStatuses[key]);
  const allInfraStatusesReturned = infraStatuses.every(
    (status) => typeof status === "string" && status.length > 0,
  );
  const infraStatusLabel =
    !analysis?.risk || !allInfraStatusesReturned
      ? "Unknown / not returned"
      : infraStatuses.every((status) => status === "not_run")
        ? "Not run (Quick Scan)"
        : infraStatuses.every((status) => status === "observed")
          ? "Verified (domain, TLS, HTML observed)"
          : "Partial / unavailable live checks";
  return (
    <main className="page-container">
      <div className="page-title-row">
        <div>
          <span className="eyebrow">THE EVIDENCE, IN FOCUS</span>
          <h1 className="page-title">Analysis Results</h1>
          <p className="page-intro">
            A clear assessment starts with knowing what was found—and what wasn’t.
          </p>
        </div>
        {analysis && (
          <Button asChild variant="outline">
            <Link to="/analyzer">
              New analysis <ArrowRight />
            </Link>
          </Button>
        )}
      </div>
      {!analysis ? (
        <div className="empty-state">
          <FileSearch />
          <h2>No analysis to review. Yet.</h2>
          <p>
            Results appear here after a successful response from your connected Flask backend. No
            sample results or assumed verdicts are shown.
          </p>
          <Button asChild>
            <Link to="/analyzer">
              <ScanEye /> Analyze a URL <ArrowRight />
            </Link>
          </Button>
        </div>
      ) : (
        <>
          <div className="verdict-banner">
            <ShieldAlert />
            <div>
              <span className="source-label">
                {analysis.verdict
                  ? "BACKEND-REPORTED VERDICT"
                  : "STANDARD · URL FEATURES & MODEL ESTIMATE"}
              </span>
              <h2>{analysis.verdict ? verdictLabels[analysis.verdict] : "No overall verdict"}</h2>
              <p className="evidence-url">{analysis.url}</p>
              {analysis.verdict === "likely_safe" && (
                <p className="verdict-safety-note">
                  Backend-reported assessment, not a guarantee or proof of safety. Verify website
                  identity through official channels; missing or inconclusive evidence is not safe.
                </p>
              )}
            </div>
          </div>
          <div className="evidence-list">
            <details open>
              <summary>Assessment breakdown</summary>
              <span className="source-label">
                SEPARATE SIGNAL SUMMARY · MODEL ESTIMATE VS. OVERALL VERDICT
              </span>
              <p>
                <strong>ML prediction:</strong>{" "}
                {analysis.prediction
                  ? analysis.prediction.status === "available"
                    ? `${analysis.prediction.label} (model estimate only; no probability or confidence percentage returned)`
                    : `Unavailable (${analysis.prediction.error})`
                  : "Not returned"}
              </p>
              <p>
                <strong>Heuristic risk score:</strong>{" "}
                {analysis.risk
                  ? `${analysis.risk.risk_score} / 100 · ${analysis.risk.risk_level} (signal strength, not a probability)`
                  : "Not returned"}
              </p>
              <p>
                <strong>Overall security verdict:</strong>{" "}
                {analysis.verdict ? verdictLabels[analysis.verdict] : "No overall verdict"}
              </p>
              <p>
                <strong>Infrastructure verification:</strong> {infraStatusLabel}
              </p>
            </details>
            <details open>
              <summary>Verdict explanation</summary>
              <span className="source-label">
                {analysis.explanation
                  ? "BACKEND-REPORTED EXPLANATION"
                  : "FRONTEND CONTEXT · NO OVERALL VERDICT RETURNED"}
              </span>
              <p>
                {analysis.explanation ||
                  "Standard analysis does not return an overall risk assessment. A model estimate alone does not establish that a website is safe."}
              </p>
            </details>
            {analysis.prediction && (
              <details open>
                <summary>Model prediction · {analysis.prediction.status}</summary>
                <span className="source-label">
                  BACKEND-REPORTED MODEL OUTPUT · NOT AN OVERALL VERDICT
                </span>
                <p>
                  {analysis.prediction.status === "available"
                    ? `${analysis.prediction.label}. ${analysis.prediction.disclaimer}`
                    : analysis.prediction.error}
                </p>
                {analysis.prediction.status === "unavailable" && (
                  <p>
                    Model prediction is unavailable. No probability or confidence is shown; this is
                    not an overall verdict and does not indicate the website is safe.
                  </p>
                )}
                <pre>{JSON.stringify(analysis.prediction, null, 2)}</pre>
              </details>
            )}
            {analysis.risk && (
              <>
                <details open>
                  <summary>Risk assessment · {analysis.risk.evidence_sufficiency} evidence</summary>
                  <span className="source-label">BACKEND-REPORTED ASSESSMENT</span>
                  <p>
                    Risk score: {analysis.risk.risk_score} / 100 · Risk level:{" "}
                    {analysis.risk.risk_level} · State: {analysis.risk.assessment_state}. This score
                    is heuristic signal strength, not a probability or confidence percentage.
                  </p>
                  <pre>{JSON.stringify(analysis.risk, null, 2)}</pre>
                </details>
                <details open>
                  <summary>Recommended actions</summary>
                  <span className="source-label">BACKEND-REPORTED GUIDANCE</span>
                  {analysis.risk.recommended_actions.length ? (
                    analysis.risk.recommended_actions.map((action, index) => (
                      <p key={index}>{action}</p>
                    ))
                  ) : (
                    <p>Unavailable. No recommended actions were returned.</p>
                  )}
                </details>
              </>
            )}
            {groups.map((group) => {
              const evidence = Object.fromEntries(
                group.keys
                  .filter((key) => analysis.evidence[key] != null)
                  .map((key) => [key, analysis.evidence[key]]),
              );
              return (
                <details key={group.title}>
                  <summary>{group.title}</summary>
                  {Object.keys(evidence).length ? (
                    <>
                      <span className="source-label">BACKEND-REPORTED EVIDENCE</span>
                      <pre>{JSON.stringify(evidence, null, 2)}</pre>
                    </>
                  ) : (
                    <p>Unavailable. This evidence was not returned by the backend.</p>
                  )}
                </details>
              );
            })}
            {Object.keys(extra).length > 0 && (
              <details>
                <summary>Additional analysis information</summary>
                <span className="source-label">BACKEND-REPORTED DATA</span>
                <pre>{JSON.stringify(extra, null, 2)}</pre>
              </details>
            )}
          </div>
          <div className="notice">
            <Info />
            <p>
              Frontend context: this assessment is not a guarantee of safety. Missing or
              inconclusive evidence does not establish that a website is safe. Results are held only
              for this browsing session.
            </p>
          </div>
        </>
      )}
    </main>
  );
}
