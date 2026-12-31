import { describe, expect, it } from "vitest";
import {
  LOCAL_API_BASE_URL,
  resolveApiConfiguration,
  type FrontendEnvironment,
} from "@/lib/mimic/api";

function resolve(env: FrontendEnvironment = {}) {
  return resolveApiConfiguration(env);
}

describe("LOCAL / ONLINE API configuration", () => {
  it("defaults LOCAL mode to the real Windows loopback Flask backend", () => {
    expect(resolve()).toEqual({
      activeEnvironment: "local",
      apiBaseUrl: "http://127.0.0.1:5000",
      configurationError: null,
    });
    expect(LOCAL_API_BASE_URL).toBe("http://127.0.0.1:5000");
  });

  it("honors an explicit LOCAL base URL and strips trailing slashes", () => {
    const result = resolve({
      VITE_MIMICTRACE_MODE: "local",
      VITE_LOCAL_API_BASE_URL: "http://127.0.0.1:5000///",
    });
    expect(result.apiBaseUrl).toBe("http://127.0.0.1:5000");
    expect(result.configurationError).toBeNull();
  });

  it("supports legacy VITE_BACKEND_URL without overriding the explicit local setting", () => {
    expect(resolve({ VITE_BACKEND_URL: "http://localhost:5000" }).apiBaseUrl).toBe(
      "http://localhost:5000",
    );
    expect(
      resolve({
        VITE_BACKEND_URL: "http://localhost:5000",
        VITE_LOCAL_API_BASE_URL: "http://127.0.0.1:5000",
      }).apiBaseUrl,
    ).toBe("http://127.0.0.1:5000");
  });

  it("selects a separate configurable ONLINE base URL", () => {
    const result = resolve({
      VITE_MIMICTRACE_MODE: "online",
      VITE_ONLINE_API_BASE_URL: "https://mimictrace-api.example.com/",
      VITE_LOCAL_API_BASE_URL: "http://127.0.0.1:5000",
    });
    expect(result).toEqual({
      activeEnvironment: "online",
      apiBaseUrl: "https://mimictrace-api.example.com",
      configurationError: null,
    });
  });

  it("accepts legacy VITE_BACKEND_URL only when VITE_ONLINE_API_BASE_URL is absent", () => {
    expect(
      resolve({
        VITE_MIMICTRACE_MODE: "online",
        VITE_BACKEND_URL: "https://mimictrace-api.example.com",
      }).apiBaseUrl,
    ).toBe("https://mimictrace-api.example.com");
  });

  it("fails closed when ONLINE has no API base URL", () => {
    const result = resolve({ VITE_MIMICTRACE_MODE: "online" });
    expect(result.apiBaseUrl).toBe("");
    expect(result.configurationError).toContain("VITE_ONLINE_API_BASE_URL");
  });

  it.each([
    "http://api.example.com",
    "https://localhost",
    "https://127.0.0.1",
    "https://127.0.0.1:5000",
    "https://localhost:5000",
    "https://[::1]",
    "https://0.0.0.0",
    "https://user:pass@api.example.com",
    "https://api.example.com/?token=secret",
    "https://api.example.com/#fragment",
    "not a URL",
    "ftp://api.example.com",
  ])("rejects unsafe ONLINE API base URL %s", (url) => {
    const result = resolve({ VITE_MIMICTRACE_MODE: "online", VITE_ONLINE_API_BASE_URL: url });
    expect(result.configurationError).not.toBeNull();
  });

  it("does not reject a remote name merely containing localhost", () => {
    expect(
      resolve({
        VITE_MIMICTRACE_MODE: "online",
        VITE_ONLINE_API_BASE_URL: "https://localhost.example.com.evil.test",
      }).configurationError,
    ).toBeNull();
  });

  it("rejects invalid modes instead of silently choosing another backend", () => {
    const result = resolve({ VITE_MIMICTRACE_MODE: "mock" });
    expect(result.configurationError).toContain("VITE_MIMICTRACE_MODE");
    expect(result.configurationError).not.toContain("mock");
  });

  it("rejects a malformed LOCAL API base URL", () => {
    expect(resolve({ VITE_LOCAL_API_BASE_URL: "not a URL" }).configurationError).toContain(
      "valid absolute URL",
    );
  });


  it.each([
    ["standard", "/api/analyze"],
    ["deeper", "/api/analyze/deeper"],
  ] as const)(
    "routes %s mode in ONLINE configuration to %s without falling back to Lite",
    async (mode, expectedPath) => {
      vi.resetModules();
      vi.stubEnv("VITE_MIMICTRACE_MODE", "online");
      vi.stubEnv("VITE_ONLINE_API_BASE_URL", "https://mimictrace-api.example.com");
      const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
        new Response(JSON.stringify({ success: false, error: "Upstream unavailable" }), {
          status: 502,
          headers: { "Content-Type": "application/json" },
        }),
      );
      try {
        const { analyzeUrl } = await import("@/lib/mimic/api");
        await expect(analyzeUrl("https://example.com", mode)).rejects.toThrow("Upstream unavailable");
        expect(fetchSpy).toHaveBeenCalledTimes(1);
        expect(fetchSpy.mock.calls[0]?.[0]).toBe(
          `https://mimictrace-api.example.com${expectedPath}`,
        );
      } finally {
        fetchSpy.mockRestore();
        vi.unstubAllEnvs();
      }
    },
  );

  it("infers ONLINE mode when VITE_MIMICTRACE_MODE is omitted and legacy VITE_BACKEND_URL is a public HTTPS URL", () => {
    expect(
      resolve({ VITE_BACKEND_URL: "https://mimictrace-ai-gateway.onrender.com/" }),
    ).toEqual({
      activeEnvironment: "online",
      apiBaseUrl: "https://mimictrace-ai-gateway.onrender.com",
      configurationError: null,
    });
  });

  it("keeps LOCAL mode when VITE_MIMICTRACE_MODE is explicitly local", () => {
    expect(
      resolve({
        VITE_MIMICTRACE_MODE: "local",
        VITE_LOCAL_API_BASE_URL: "http://127.0.0.1:5000",
      }).activeEnvironment,
    ).toBe("local");
  });
});
