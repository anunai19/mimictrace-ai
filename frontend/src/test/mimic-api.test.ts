import { afterEach, describe, expect, it, vi } from "vitest";
import {
  analyzeUrl,
  apiBaseUrl,
  checkHealth,
  logoSchema,
  parseAnalysis,
  requestTimeouts,
  urlSchema,
  verdicts,
} from "@/lib/mimic/api";
import { deeperResponse, liteResponse, standardResponse } from "./fixtures/mimic-responses";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
const reply = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });

describe("Verified Flask contract", () => {
  it("normalizes schemeless web URLs and permits valid ports and IP addresses", () => {
    expect(urlSchema.parse(" example.com ")).toBe("https://example.com");
    expect(urlSchema.parse("example.com:8443/login")).toBe("https://example.com:8443/login");
    expect(urlSchema.parse("http://127.0.0.1:5000")).toBe("http://127.0.0.1:5000");
  });
  it.each([
    "",
    "https://",
    "https://example.com:bad",
    "javascript:alert(1)",
    "data:text/html,test",
    "mailto:a@example.com",
    "file:///tmp/test",
    "ftp://example.com",
    "https://user:pass@example.com",
  ])("rejects invalid input %s", async (input) => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(analyzeUrl(input, "lite")).rejects.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("enforces the 2048-character input limit", () => {
    expect(urlSchema.safeParse(`https://example.com/${"a".repeat(2048)}`).success).toBe(false);
    expect(urlSchema.safeParse("not-a-valid-url").success).toBe(false);
  });
  it("Standard preserves features and a phishing model estimate without inventing an overall verdict", () => {
    const result = parseAnalysis(standardResponse, "https://example.com", "standard");
    expect(result.url).toBe("https://example.com/login");
    expect(result.verdict).toBeNull();
    expect(result.risk).toBeNull();
    expect(result.prediction).toEqual(standardResponse.analysis.prediction);
    expect(result.evidence["url_features"]).toEqual(standardResponse.analysis.features);
  });
  it.each(["standard", "lite"] as const)("preserves model unavailability in %s", (mode) => {
    const response = {
      ...liteResponse(),
      analysis: {
        ...standardResponse.analysis,
        prediction: { status: "unavailable", error: "The prediction model is unavailable." },
      },
    };
    expect(parseAnalysis(response, "https://example.com", mode).prediction).toEqual(
      response.analysis.prediction,
    );
  });
  it.each(verdicts)("preserves nested Quick and Deeper verdict %s", (verdict) => {
    expect(parseAnalysis(liteResponse(verdict), "https://example.com", "lite").verdict).toBe(
      verdict,
    );
    expect(parseAnalysis(deeperResponse(verdict), "https://example.com", "deeper").verdict).toBe(
      verdict,
    );
  });
  it("keeps inconclusive even when the backend score is zero", () => {
    const response = deeperResponse();
    response.risk_assessment.risk_score = 0;
    expect(parseAnalysis(response, "https://example.com", "deeper").verdict).toBe("inconclusive");
  });
  it("preserves backend risk scores, actions, limitations and source failures without fabricated confidence", () => {
    const response = deeperResponse();
    response.evidence.tls.status = "error";
    response.evidence.tls.observation.availability = "timeout";
    const result = parseAnalysis(response, "https://example.com", "deeper");
    expect(result.risk).toEqual(response.risk_assessment);
    expect(result.risk?.risk_score).toBe(18);
    expect(result.evidence["tls"]).toEqual(response.evidence.tls);
    expect(result.evidence["visual"]).toEqual(response.evidence.visual);
    expect(result).not.toHaveProperty("confidence");
    expect(result.prediction).toBeNull();
  });
  it.each([
    {},
    { success: true },
    { success: false, error: "Failed" },
    { verdict: "Likely Safe" },
    {
      ...liteResponse(),
      risk_assessment: { ...liteResponse().risk_assessment, verdict: "unknown" },
    },
    {
      ...liteResponse(),
      risk_assessment: { ...liteResponse().risk_assessment, assessment_state: "conclusive" },
    },
  ])("rejects invalid or contradictory responses without assigning a verdict", (response) => {
    expect(() => parseAnalysis(response, "https://example.com", "lite")).toThrow(
      "No verdict has been assigned",
    );
  });
  it.each(["standard", "lite", "deeper"] as const)(
    "posts only the normalized URL to the actual %s endpoint",
    async (mode) => {
      const responses = {
        standard: standardResponse,
        lite: liteResponse(),
        deeper: deeperResponse(),
      };
      const fetchMock = vi.fn().mockResolvedValue(reply(responses[mode]));
      vi.stubGlobal("fetch", fetchMock);
      await analyzeUrl("example.com", mode);
      expect(fetchMock.mock.calls[0]?.[0]).toBe(
        `${apiBaseUrl}${mode === "standard" ? "/api/analyze" : `/api/analyze/${mode}`}`,
      );
      expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: '{"url":"https://example.com"}',
        credentials: "omit",
        cache: "no-store",
      });
    },
  );
  it("requires the exact health status ok", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(reply({ status: "ok" }))
      .mockResolvedValueOnce(reply({ status: "offline" }))
      .mockResolvedValueOnce(reply({ ready: true }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(checkHealth()).resolves.toEqual({ status: "ok" });
    expect(fetchMock.mock.calls[0]?.[0]).toBe(`${apiBaseUrl}/health`);
    await expect(checkHealth()).rejects.toThrow("Invalid health response");
    await expect(checkHealth()).rejects.toThrow("Invalid health response");
  });
  it.each([400, 413, 429, 500, 503])(
    "surfaces the backend error at HTTP %s without a result",
    async (status) => {
      vi.stubGlobal(
        "fetch",
        vi
          .fn()
          .mockResolvedValue(
            reply(
              { success: false, error: "Deeper analysis is busy. Please try again shortly." },
              status,
            ),
          ),
      );
      await expect(analyzeUrl("example.com", "deeper")).rejects.toMatchObject({
        status,
        message:
          "Deeper analysis is busy. Please try again shortly. No analysis result is available.",
      });
    },
  );
  it("rejects a success:false envelope even on HTTP 200", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(reply({ success: false, error: "Analysis failed." })),
    );
    await expect(analyzeUrl("example.com", "lite")).rejects.toThrow("Analysis failed");
  });
  it("rejects a bare success:false envelope and never accepts contradictory health", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(reply({ success: false })));
    await expect(analyzeUrl("example.com", "lite")).rejects.toThrow("No analysis result");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(reply({ success: false, status: "ok" })));
    await expect(checkHealth()).rejects.toThrow("No analysis result");
  });
  it("reports offline and allows an explicit retry to succeed", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockRejectedValueOnce(new TypeError("Failed to fetch"))
        .mockResolvedValueOnce(reply(liteResponse())),
    );
    await expect(analyzeUrl("example.com", "lite")).rejects.toThrow("Unable to reach the backend");
    await expect(analyzeUrl("example.com", "lite")).resolves.toMatchObject({
      verdict: "inconclusive",
    });
  });
  it("rejects non-JSON responses without reporting a verdict", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("<html>offline</html>")));
    await expect(analyzeUrl("example.com", "lite")).rejects.toThrow("invalid JSON");
  });
  it.each(["standard", "lite", "deeper"] as const)(
    "aborts %s at its configured timeout",
    async (mode) => {
      vi.useFakeTimers();
      vi.stubGlobal(
        "fetch",
        vi.fn(
          (_url: string, options: RequestInit) =>
            new Promise((_resolve, reject) => {
              options.signal?.addEventListener("abort", () =>
                reject(new DOMException("Aborted", "AbortError")),
              );
            }),
        ),
      );
      const pending = expect(analyzeUrl("example.com", mode)).rejects.toThrow(
        `within ${requestTimeouts[mode] / 1000} seconds`,
      );
      await vi.advanceTimersByTimeAsync(requestTimeouts[mode]);
      await pending;
      expect(vi.getTimerCount()).toBe(0);
    },
  );
  it("enforces PNG/JPEG logo crops up to exactly 5 MB", () => {
    expect(logoSchema.safeParse({ type: "image/png", size: 5 * 1024 * 1024 }).success).toBe(true);
    expect(logoSchema.safeParse({ type: "image/jpeg", size: 5 * 1024 * 1024 + 1 }).success).toBe(
      false,
    );
    expect(logoSchema.safeParse({ type: "image/gif", size: 100 }).success).toBe(false);
    expect(logoSchema.safeParse({ type: "image/jpeg", size: 0 }).success).toBe(false);
  });
  it("sends a single optional logo_crop in multipart without forcing a Content-Type boundary", async () => {
    const fetchMock = vi.fn().mockResolvedValue(reply(deeperResponse()));
    vi.stubGlobal("fetch", fetchMock);
    const logo = new File(["test image"], "logo.png", { type: "image/png" });
    await analyzeUrl("example.com", "deeper", logo);
    const options = fetchMock.mock.calls[0]?.[1] as RequestInit | undefined;
    expect(options?.headers).toBeUndefined();
    expect(options?.body).toBeInstanceOf(FormData);
    if (!(options?.body instanceof FormData)) throw new Error("Missing multipart body");
    expect(options.body.getAll("url")).toEqual(["https://example.com"]);
    expect(options.body.getAll("logo_crop")).toHaveLength(1);
  });
  it("does not submit a logo in non-Deeper modes", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(
      analyzeUrl("example.com", "lite", new File(["image"], "logo.png", { type: "image/png" })),
    ).rejects.toThrow("only for Deeper");
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("uses a 30-second health timeout for Render cold starts", () => {
    expect(requestTimeouts.health).toBe(30000);
  });
  it("retries checkHealth with exponential backoff on transient failures and succeeds", async () => {
    vi.useFakeTimers();
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValueOnce(new Response("Unavailable", { status: 503 }))
      .mockResolvedValueOnce(reply({ status: "ok" }));
    vi.stubGlobal("fetch", fetchMock);
    const pending = checkHealth({ maxRetries: 2, initialDelayMs: 100 });
    await vi.advanceTimersByTimeAsync(100);
    await vi.advanceTimersByTimeAsync(200);
    await expect(pending).resolves.toEqual({ status: "ok" });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
  it("does not retry checkHealth on non-retryable 4xx HTTP errors", async () => {
    const fetchMock = vi.fn().mockResolvedValue(reply({ error: "Denied" }, 401));
    vi.stubGlobal("fetch", fetchMock);
    await expect(checkHealth({ maxRetries: 2, initialDelayMs: 10 })).rejects.toThrow("Denied");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
  it("distinguishes possible browser extension blocking on TypeError network failures", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    await expect(checkHealth({ maxRetries: 0 })).rejects.toThrow(/browser extension|Tracking Prevention/i);
  });
});
