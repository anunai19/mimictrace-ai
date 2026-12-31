import { z } from "zod";

export const LOCAL_API_BASE_URL = "http://127.0.0.1:5000";
export type ActiveEnvironment = "local" | "online";
export type FrontendEnvironment = Record<string, string | undefined>;
export type ApiConfiguration = {
  activeEnvironment: ActiveEnvironment;
  apiBaseUrl: string;
  configurationError: string | null;
};

function envValue(env: FrontendEnvironment, name: string): string {
  const value = env[name];
  return typeof value === "string" ? value.trim() : "";
}

function trimTrailingSlashes(value: string): string {
  return value.trim().replace(/\/+$/, "");
}

function isLocalHostname(hostname: string): boolean {
  const normalized = hostname
    .toLowerCase()
    .replace(/^\[|\]$/g, "")
    .replace(/\.$/, "");
  return (
    normalized === "localhost" ||
    normalized === "0.0.0.0" ||
    normalized === "::1" ||
    normalized === "127.0.0.1" ||
    normalized.startsWith("127.") ||
    normalized.endsWith(".localhost")
  );
}

function validateApiBaseUrl(
  apiBaseUrl: string,
  activeEnvironment: ActiveEnvironment,
): string | null {
  const environmentName = activeEnvironment.toUpperCase();
  if (!apiBaseUrl) {
    return activeEnvironment === "online"
      ? "ONLINE mode requires VITE_ONLINE_API_BASE_URL (or legacy VITE_BACKEND_URL) " +
          "to contain a public HTTPS API base URL."
      : "LOCAL API base URL is missing.";
  }

  let parsed: URL;
  try {
    parsed = new URL(apiBaseUrl);
  } catch {
    return `${environmentName} API base URL must be a valid absolute URL.`;
  }

  if (parsed.username || parsed.password) {
    return `${environmentName} API base URL must not contain embedded credentials.`;
  }
  if (parsed.search || parsed.hash) {
    return `${environmentName} API base URL must not contain a query string or fragment.`;
  }

  if (activeEnvironment === "online") {
    if (parsed.protocol !== "https:") return "ONLINE API base URL must use HTTPS.";
    if (isLocalHostname(parsed.hostname)) {
      return "ONLINE API base URL must not point to localhost or a loopback address.";
    }
  } else if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return "LOCAL API base URL must use HTTP or HTTPS.";
  }

  return null;
}

/** Resolve public, build-time configuration. No secret or mock fallback exists. */
export function resolveApiConfiguration(env: FrontendEnvironment): ApiConfiguration {
  const rawMode = envValue(env, "VITE_MIMICTRACE_MODE").toLowerCase();
  const legacyBackendUrl = trimTrailingSlashes(envValue(env, "VITE_BACKEND_URL"));
  const configuredLocalUrl = trimTrailingSlashes(envValue(env, "VITE_LOCAL_API_BASE_URL"));
  const configuredOnlineUrl = trimTrailingSlashes(envValue(env, "VITE_ONLINE_API_BASE_URL"));

  const isRemoteHttpsUrl = (candidate: string): boolean => {
    try {
      const parsed = new URL(candidate);
      return parsed.protocol === "https:" && !isLocalHostname(parsed.hostname);
    } catch {
      return false;
    }
  };

  // If VITE_MIMICTRACE_MODE is omitted but a public HTTPS backend URL is configured
  // (for example, legacy VITE_BACKEND_URL in Lovable), treat the build as ONLINE so
  // remote-gateway restrictions such as logo-upload disabling apply accurately.
  const inferredMode =
    rawMode ||
    (isRemoteHttpsUrl(configuredOnlineUrl || legacyBackendUrl) ? "online" : "local");
  const modeError =
    inferredMode === "local" || inferredMode === "online"
      ? null
      : 'VITE_MIMICTRACE_MODE must be exactly "local" or "online".';
  const activeEnvironment: ActiveEnvironment = inferredMode === "online" ? "online" : "local";

  // VITE_BACKEND_URL is retained as a backwards-compatible alias. The
  // environment-specific variables take precedence in LOCAL and ONLINE modes.
  const apiBaseUrl =
    activeEnvironment === "online"
      ? configuredOnlineUrl || legacyBackendUrl
      : configuredLocalUrl || legacyBackendUrl || LOCAL_API_BASE_URL;

  return {
    activeEnvironment,
    apiBaseUrl,
    configurationError: modeError ?? validateApiBaseUrl(apiBaseUrl, activeEnvironment),
  };
}

const resolvedConfiguration = resolveApiConfiguration(import.meta.env);
export const activeEnvironment = resolvedConfiguration.activeEnvironment;
export const apiBaseUrl = resolvedConfiguration.apiBaseUrl;
export const configurationError = resolvedConfiguration.configurationError;
export const environmentLabel = activeEnvironment === "online" ? "ONLINE" : "LOCAL";
// Backwards-compatible name used by existing integrations.
export const backendUrl = apiBaseUrl;
export const urlSchema = z
  .string()
  .trim()
  .min(1, "Enter a URL to analyze.")
  .max(2048, "URL must be 2,048 characters or fewer.")
  .transform((value) => {
    const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(value);
    const hostWithPort = /^[^/?#]+:\d+(?:[/?#]|$)/.test(value);
    return hasScheme && !hostWithPort ? value : `https://${value}`;
  })
  .pipe(z.url({ protocol: /^https?$/ }))
  .refine((value) => {
    const url = new URL(value);
    return Boolean(url.hostname) && !url.username && !url.password;
  }, "URLs containing credentials are not supported.")
  .refine((value) => {
    const hostname = new URL(value).hostname.toLowerCase().replace(/^\[|\]$/g, "");
    return hostname === "localhost" || hostname.includes(".") || hostname.includes(":");
  }, "Enter a valid website URL, such as https://example.com.");

export const verdicts = [
  "likely_safe",
  "low_concern",
  "suspicious",
  "high_risk",
  "inconclusive",
] as const;
export type Verdict = (typeof verdicts)[number];
export const verdictLabels: Record<Verdict, string> = {
  likely_safe: "Likely Safe",
  low_concern: "Low Concern",
  suspicious: "Suspicious",
  high_risk: "High Risk",
  inconclusive: "Inconclusive",
};
export type AnalysisMode = "standard" | "lite" | "deeper";
export const requestTimeouts = {
  health: 30000,
  standard: 20000,
  lite: 20000,
  deeper: 60000,
} as const;
const object = z.record(z.string(), z.unknown());
const predictionSchema = z.discriminatedUnion("status", [
  z
    .object({
      status: z.literal("available"),
      label: z.enum(["legitimate", "phishing"]),
      is_phishing: z.boolean(),
      disclaimer: z.string(),
    })
    .passthrough(),
  z.object({ status: z.literal("unavailable"), error: z.string() }).passthrough(),
]);
const featureSchema = z
  .object({
    url_length: z.number().int(),
    hostname_length: z.number().int(),
    path_length: z.number().int(),
    dot_count: z.number().int(),
    hyphen_count: z.number().int(),
    at_symbol_count: z.number().int(),
    digit_count: z.number().int(),
    uses_https: z.number().int(),
    uses_ip_address: z.number().int(),
    suspicious_keyword_count: z.number().int(),
  })
  .passthrough();
const urlAnalysisSchema = z
  .object({
    normalized_url: z.url({ protocol: /^https?$/ }),
    hostname: z.string(),
    features: featureSchema,
    prediction: predictionSchema,
  })
  .passthrough();
const indicator = z.object({ signal_id: z.string(), description: z.string() }).passthrough();
const riskSchema = z
  .object({
    verdict: z.enum(verdicts),
    verdict_reason: z.string(),
    risk_score: z.number().int().min(0).max(100),
    risk_level: z.enum(["low", "moderate", "high", "critical", "inconclusive"]),
    assessment_state: z.enum(["conclusive", "inconclusive"]),
    evidence_sufficiency: z.enum(["sufficient", "partial", "limited"]),
    contributing_indicators: z.array(indicator),
    negative_indicators: z.array(indicator),
    evidence_summary: z
      .object({
        source_statuses: z.record(z.string(), z.string()),
        positive_signal_count: z.number().int(),
        negative_signal_count: z.number().int(),
      })
      .passthrough(),
    recommended_actions: z.array(z.string()),
    limitations: z.array(z.string()),
  })
  .passthrough()
  .refine(
    (risk) =>
      risk.verdict === "inconclusive"
        ? risk.assessment_state === "inconclusive" && risk.risk_level === "inconclusive"
        : risk.assessment_state === "conclusive" && risk.risk_level !== "inconclusive",
    "The backend returned conflicting assessment states.",
  );
const evidenceRecord = z
  .object({
    source: z.string(),
    observation: object,
    status: z.enum(["observed", "unavailable", "error", "not_run"]),
    uncertainty: z.array(z.string()),
  })
  .passthrough();
const deeperEvidence = z
  .object({
    html: evidenceRecord,
    dns: z
      .object({
        A: evidenceRecord,
        AAAA: evidenceRecord,
        MX: evidenceRecord,
        NS: evidenceRecord,
        TXT: evidenceRecord,
      })
      .passthrough(),
    domain: evidenceRecord,
    tls: evidenceRecord,
    brand: evidenceRecord,
    visual: evidenceRecord,
    relationships: evidenceRecord,
  })
  .passthrough();
const base = z.object({ success: z.literal(true), message: z.string() });
const schemas = {
  standard: base.extend({ analysis: urlAnalysisSchema }).passthrough(),
  lite: base.extend({ analysis: urlAnalysisSchema, risk_assessment: riskSchema }).passthrough(),
  deeper: base.extend({ evidence: deeperEvidence, risk_assessment: riskSchema }).passthrough(),
};
export type RiskAssessment = z.infer<typeof riskSchema>;
export type Analysis = {
  url: string;
  mode: AnalysisMode;
  verdict: Verdict | null;
  evidence: Record<string, unknown>;
  risk: RiskAssessment | null;
  prediction: z.infer<typeof predictionSchema> | null;
  explanation?: string;
};
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly kind: "network" | "timeout" | "http" | "response" | "configuration",
    public readonly status?: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}
export function parseAnalysis(
  raw: unknown,
  url: string,
  mode: AnalysisMode = "standard",
): Analysis {
  const parsed = schemas[mode].safeParse(raw);
  if (!parsed.success)
    throw new ApiError(
      "The backend returned an unrecognized analysis response. No verdict has been assigned.",
      "response",
    );
  const data = parsed.data;
  const urlAnalysis = "analysis" in data ? urlAnalysisSchema.parse(data["analysis"]) : null;
  const risk =
    mode !== "standard" && "risk_assessment" in data
      ? riskSchema.parse(data["risk_assessment"])
      : null;
  const evidence: Record<string, unknown> =
    "evidence" in data ? object.parse(data["evidence"]) : {};
  if (urlAnalysis) {
    evidence["url_features"] = urlAnalysis.features;
    evidence["url_analysis"] = urlAnalysis;
  }
  if (risk) evidence["limitations"] = risk.limitations;
  // Preserve unexpected returned fields instead of silently dropping backend information.
  for (const [key, value] of Object.entries(data)) {
    if (!["success", "analysis", "evidence", "risk_assessment"].includes(key))
      evidence[key] = value;
  }
  return {
    url: urlAnalysis?.normalized_url ?? url,
    mode,
    verdict: risk?.verdict ?? null,
    evidence,
    risk,
    prediction: urlAnalysis?.prediction ?? null,
    ...(risk ? { explanation: risk.verdict_reason } : {}),
  };
}
async function request(path: string, timeout: number, options: RequestInit = {}): Promise<unknown> {
  if (configurationError) throw new ApiError(configurationError, "configuration");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(`${apiBaseUrl}${path}`, {
      ...options,
      signal: controller.signal,
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
    let body: unknown;
    try {
      body = await response.json();
    } catch (error) {
      if (controller.signal.aborted) throw error;
      throw new ApiError(
        response.ok
          ? "The backend returned invalid JSON. No analysis result is available."
          : `Backend request failed (${response.status}). No analysis result is available.`,
        response.ok ? "response" : "http",
        response.status,
      );
    }
    const bodyRecord =
      typeof body === "object" && body !== null ? (body as Record<string, unknown>) : null;
    const backendReportedFailure = bodyRecord?.["success"] === false;
    const returnedError = typeof bodyRecord?.["error"] === "string" ? bodyRecord["error"] : "";
    if (!response.ok || backendReportedFailure) {
      throw new ApiError(
        returnedError
          ? `${returnedError} No analysis result is available.`
          : `Backend request failed (${response.status}). No analysis result is available.`,
        response.ok ? "response" : "http",
        response.status,
      );
    }
    return body;
  } catch (error) {
    if (controller.signal.aborted)
      throw new ApiError(
        `The backend did not respond within ${timeout / 1000} seconds. No verdict has been assigned.`,
        "timeout",
      );
    if (error instanceof TypeError)
      throw new ApiError(
        "Unable to reach the backend. It may be offline, blocked by a browser extension or Tracking Prevention, or unreachable from this browser profile. Try an Incognito/InPrivate window to check.",
        "network",
      );
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
function isRetryableHealthError(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false;
  if (error.kind === "timeout" || error.kind === "network") return true;
  return error.kind === "http" && (error.status === 502 || error.status === 503 || error.status === 504);
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function checkHealth(options: { maxRetries?: number; initialDelayMs?: number } = {}) {
  const maxRetries = options.maxRetries ?? 2;
  const initialDelayMs = options.initialDelayMs ?? 1000;
  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const data = await request("/health", requestTimeouts.health);
      const parsed = z
        .object({ status: z.literal("ok") })
        .strict()
        .safeParse(data);
      if (!parsed.success)
        throw new ApiError(
          "Invalid health response. The backend has not confirmed it is online.",
          "response",
        );
      return parsed.data;
    } catch (error) {
      lastError = error;
      if (attempt < maxRetries && isRetryableHealthError(error)) {
        const delayMs = initialDelayMs * 2 ** attempt;
        await wait(delayMs);
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}
export const logoSchema = z.object({
  type: z.enum(["image/png", "image/jpeg"], { error: "Choose a PNG or JPEG logo crop." }),
  size: z
    .number()
    .positive("Choose a non-empty logo crop.")
    .max(5 * 1024 * 1024, "Logo crop must be 5 MB or smaller."),
});
export async function analyzeUrl(input: string, mode: AnalysisMode, logo?: File) {
  const url = urlSchema.parse(input);
  if (activeEnvironment === "online" && logo) {
    throw new ApiError(
      "Optional logo crop uploads require the local Flask backend. Remove the logo crop to run Deeper analysis online.",
      "response",
    );
  }
  const path = mode === "standard" ? "/api/analyze" : `/api/analyze/${mode}`;
  let options: RequestInit = {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  };
  if (logo) {
    if (mode !== "deeper") throw new Error("Logo crops are supported only for Deeper analysis.");
    logoSchema.parse(logo);
    const body = new FormData();
    body.append("url", url);
    body.append("logo_crop", logo);
    options = { method: "POST", body };
  }
  return parseAnalysis(await request(path, requestTimeouts[mode], options), url, mode);
}
