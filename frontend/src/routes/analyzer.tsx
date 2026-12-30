import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Globe,
  ScanEye,
  ArrowRight,
  X,
  LoaderCircle,
  Info,
  Fingerprint,
  ShieldCheck,
  BrainCircuit,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAnalysis } from "@/components/mimic/analysis-context";
import {
  activeEnvironment,
  analyzeUrl,
  ApiError,
  apiBaseUrl,
  checkHealth,
  logoSchema,
  urlSchema,
} from "@/lib/mimic/api";
import { pageHead } from "@/lib/mimic/meta";
export const Route = createFileRoute("/analyzer")({
  head: () =>
    pageHead(
      "URL Analyzer",
      "Investigate suspicious URLs with MimicTrace AI. Connect your Flask API for evidence-driven analysis and transparent verdicts.",
    ),
  component: Analyzer,
});
function Analyzer() {
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<"standard" | "lite" | "deeper">("lite");
  const [logo, setLogo] = useState<File | undefined>();
  const [status, setStatus] = useState<"checking" | "online" | "offline">("checking");
  const [error, setError] = useState("");
  const [connectionError, setConnectionError] = useState("");
  const [busy, setBusy] = useState(false);
  const onlineGatewayOnly = activeEnvironment === "online";
  const { setAnalysis } = useAnalysis();
  const navigate = useNavigate();
  const refresh = async () => {
    setStatus("checking");
    setConnectionError("");
    try {
      await checkHealth();
      setStatus("online");
      setConnectionError("");
    } catch (err) {
      setStatus("offline");
      setConnectionError(
        err instanceof Error
          ? err.message
          : "Backend health check failed. No connection confirmed.",
      );
    }
  };
  useEffect(() => {
    void refresh();
  }, []);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    const parsed = urlSchema.safeParse(input);
    if (!parsed.success) {
      setError(
        input.trim()
          ? "Enter a valid website URL, such as https://example.com. Credentials and non-web protocols are not supported."
          : "Enter a URL to analyze.",
      );
      return;
    }
    setBusy(true);
    setAnalysis(null);
    try {
      const result = await analyzeUrl(parsed.data, mode, mode === "deeper" ? logo : undefined);
      setAnalysis(result);
      setStatus("online");
      await navigate({ to: "/results" });
    } catch (err) {
      if (
        err instanceof ApiError &&
        (err.kind === "network" || err.kind === "timeout" || err.kind === "configuration")
      ) {
        setStatus("offline");
      }
      setError(
        err instanceof Error ? err.message : "Analysis unavailable. No verdict has been assigned.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="page-container">
      <div className="page-title-row">
        <div>
          <span className="eyebrow">LOOK BENEATH THE LINK</span>
          <h1 className="page-title">URL Analyzer</h1>
          <p className="page-intro">
            Turn a suspicious link into a better-informed decision.
            <br />
            Submit a URL and examine the evidence returned by your analysis engine.
          </p>
        </div>
        <div className="connection-stack">
          <span className="endpoint connection-environment" aria-label="Active environment">
            ENVIRONMENT · {activeEnvironment === "online" ? "ONLINE" : "LOCAL"}
          </span>
          <div
            className={`connection-label ${status === "online" ? "connected" : ""}`}
            role="status"
            aria-live="polite"
          >
            <span className="status-dot" />
            {status === "checking"
              ? "CHECKING CONNECTION"
              : status === "online"
                ? "BACKEND CONNECTED"
                : "BACKEND OFFLINE"}
            <Button
              variant="ghost"
              size="icon"
              aria-label="Retry backend connection"
              onClick={refresh}
              disabled={status === "checking"}
            >
              <RefreshCw />
            </Button>
          </div>
          {connectionError && status === "offline" && (
            <p className="field-error connection-error" role="alert">
              {connectionError}
            </p>
          )}
        </div>
      </div>
      <div className="analyzer-layout">
        <form className="scan-tool" onSubmit={submit} aria-busy={busy}>
          <div className="tool-header">
            <ScanEye size={22} />
            <h2>Investigate a website</h2>
          </div>
          <label htmlFor="url" className="field-label">
            Website URL
          </label>
          <div className="url-field">
            <Globe />
            <input
              id="url"
              className="url-input"
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                setError("");
              }}
              placeholder="https://example.com"
              aria-invalid={Boolean(error)}
              maxLength={2048}
              autoComplete="off"
              spellCheck={false}
              aria-describedby={error ? "scan-error" : "scan-notice"}
              disabled={busy}
            />
            <Button
              className="clear-input"
              size="icon"
              variant="ghost"
              type="button"
              aria-label="Clear URL"
              onClick={() => {
                setInput("");
                setError("");
              }}
              disabled={busy}
            >
              <X />
            </Button>
          </div>
          <div className="mode-row">
            <span className="field-label">Analysis depth</span>
            <div className="segmented" role="group" aria-label="Analysis depth">
              {(["lite", "standard", "deeper"] as const).map((item) => {
                const localOnly = onlineGatewayOnly && item !== "lite";
                return (
                  <Button
                    type="button"
                    variant={item === mode ? "secondary" : "ghost"}
                    aria-pressed={item === mode}
                    key={item}
                    title={
                      localOnly
                        ? "Requires your local Flask backend. Online mode supports Quick Scan only."
                        : undefined
                    }
                    onClick={() => {
                      if (localOnly) return;
                      setMode(item);
                      setLogo(undefined);
                    }}
                    disabled={busy || localOnly}
                  >
                    {item === "lite"
                      ? "Quick"
                      : item === "standard"
                        ? localOnly
                          ? "Standard (local only)"
                          : "Standard"
                        : localOnly
                          ? "Deeper (local only)"
                          : "Deeper"}
                  </Button>
                );
              })}
            </div>
          </div>
          {mode === "deeper" && (
            <div className="mb-6 min-w-0">
              <label htmlFor="logo-crop" className="field-label">
                Optional logo crop · PNG/JPEG · up to 5 MB
              </label>
              <input
                id="logo-crop"
                type="file"
                accept="image/png,image/jpeg"
                disabled={busy}
                className="w-full min-w-0 rounded border border-border bg-background p-3 text-xs text-foreground file:mr-3 file:border-0 file:bg-secondary file:text-secondary-foreground"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  const parsedLogo = file ? logoSchema.safeParse(file) : null;
                  if (parsedLogo && !parsedLogo.success) {
                    setError(parsedLogo.error.issues[0]?.message || "Choose a valid logo crop.");
                    setLogo(undefined);
                    event.target.value = "";
                    return;
                  }
                  setLogo(file);
                  setError("");
                }}
              />
            </div>
          )}
          <Button className="w-full h-11" disabled={busy} type="submit">
            {busy ? <LoaderCircle className="animate-spin" /> : <ScanEye />}
            {busy ? "Waiting for analysis…" : error ? "Retry analysis" : "Analyze URL"}
            {!busy && <ArrowRight />}
          </Button>
          {error && (
            <p className="field-error" id="scan-error" role="alert">
              {error}
            </p>
          )}
          <div className="notice" id="scan-notice">
            <Info />
            <p>
              {status !== "online"
                ? status === "checking"
                  ? "Checking the Flask connection. No analysis result has been assigned."
                  : "Your Flask backend is not connected. A hosted preview cannot reach the backend on your computer. Local use requires a development proxy; hosted use requires a hardened service and a same-origin proxy or CORS."
                : "The URL is sent to your connected Flask backend. Only returned evidence and verdicts will be shown. Avoid submitting private or credential-bearing URLs."}{" "}
              {mode === "standard"
                ? "Standard returns URL features and an optional model estimate, not an overall safety verdict."
                : mode === "lite"
                  ? onlineGatewayOnly
                    ? "Quick uses URL, model and brand signals without contacting the target website. Standard and Deeper require your local Flask backend."
                    : "Quick uses local URL, model and brand signals without contacting the target website."
                  : "Deeper checks network evidence and may take up to 60 seconds. Visual matching covers only the MimicTrace AI mark, not third-party brands."}
            </p>
          </div>
          <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
            {busy ? "Analysis in progress." : ""}
          </p>
        </form>
        <aside className="analysis-aside">
          <h3>Evidence, not guesswork.</h3>
          <div className="aside-item">
            <Globe /> URL characteristics
          </div>
          <div className="aside-item">
            <Fingerprint /> Domain & DNS signals
          </div>
          <div className="aside-item">
            <ShieldCheck /> Certificate information
          </div>
          <div className="aside-item">
            <ScanEye /> Website & visual evidence
          </div>
          <div className="aside-item">
            <BrainCircuit /> Verdict explanation
          </div>
          <p className="body-copy">
            Evidence availability depends on the connected backend and the selected analysis depth.
          </p>
          <p className="endpoint">API · {apiBaseUrl}</p>
        </aside>
      </div>
    </main>
  );
}
