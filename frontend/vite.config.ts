// The Lovable config supplies framework, React, Tailwind and hosting plugins.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { loadEnv } from "vite";

// Development only: Flask remains loopback-bound and unmodified.
const env = loadEnv("development", process.cwd(), "MIMICTRACE_DEV_");
const target = env["MIMICTRACE_DEV_PROXY_TARGET"] || "http://127.0.0.1:5000";
export default defineConfig({
  tanstackStart: { server: { entry: "server" } },
  vite: {
    server: {
      proxy: {
        "/api": { target, changeOrigin: true },
        "^/health$": { target, changeOrigin: true },
      },
    },
  },
});
