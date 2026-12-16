import path from "node:path";
import * as dotenv from "dotenv";
import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

dotenv.config({ path: path.resolve(__dirname, ".env") });

// Expose only vars starting with VITE_
const viteEnv = Object.keys(process.env)
  .filter((k) => k.startsWith("VITE_"))
  .reduce<Record<string, string>>((a, k) => {
    a[k] = process.env[k] ?? "";
    return a;
  }, {});

export default defineConfig(() => ({
  define: {
    "process.env": JSON.stringify(viteEnv),
  },
  build: {
    assetsInlineLimit: 0,
  },
  plugins: [reactRouter(), tsconfigPaths({ projects: [path.resolve(__dirname, "tsconfig.json")] })],
  resolve: {
    alias: {
      // Next.js compatibility shims used within web
      "next/link": path.resolve(__dirname, "app/compat/next/link.tsx"),
      "next/navigation": path.resolve(__dirname, "app/compat/next/navigation.ts"),
      "next/script": path.resolve(__dirname, "app/compat/next/script.tsx"),
    },
    dedupe: ["react", "react-dom", "@headlessui/react"],
  },
  server: {
    host: "127.0.0.1",
    // Local UI work against a real backend: PLANE_DEV_PROXY=https://your-plane-host pnpm dev
    proxy: process.env.PLANE_DEV_PROXY
      ? Object.fromEntries(
          ["/api", "/auth", "/live", "/uploads", "/god-mode", "/spaces"].map((p) => [
            p,
            {
              target: process.env.PLANE_DEV_PROXY,
              changeOrigin: true,
              secure: true,
              cookieDomainRewrite: "",
              headers: { origin: process.env.PLANE_DEV_PROXY, referer: `${process.env.PLANE_DEV_PROXY}/` },
            },
          ])
        )
      : undefined,
  },
  // No SSR-specific overrides needed; alias resolves to ESM build
}));
