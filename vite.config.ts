/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { createViteBghMiddleware } from "./server/bghAgent.mjs";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: "bgh-groq-agent-api",
      configureServer(server) {
        server.middlewares.use(createViteBghMiddleware());
      },
      configurePreviewServer(server) {
        server.middlewares.use(createViteBghMiddleware());
      },
    },
  ],
  // three.js stays out of the main bundle because the hall ("/") is a lazy route (see router.tsx)
  build: { chunkSizeWarningLimit: 1200 },
  test: {
    // two test suites, each in the environment it needs
    projects: [
      {
        // the museum app: React components and hooks, in a simulated browser
        extends: true,
        test: {
          name: "app",
          environment: "jsdom",
          include: ["src/**/*.test.{ts,tsx}"],
          setupFiles: ["./src/test/setup.ts"],
          restoreMocks: true,
        },
      },
      {
        // the MNÉMO casino core and its API server, in plain Node
        extends: true,
        test: {
          name: "server",
          environment: "node",
          include: ["tests/**/*.test.ts"],
        },
      },
    ],
    coverage: {
      provider: "v8",
      // every source file is reported (untested ones at 0 %), exactly like SonarCloud counts them
      include: ["src/**/*.{ts,tsx}", "server/**/*.{ts,mjs}"],
      exclude: ["src/**/*.test.{ts,tsx}", "src/test/**", "src/**/*.d.ts"],
      reporter: ["text-summary", "lcov", "html"],
      // a red run still reports its coverage: the scan never reads 0 % because one test failed
      reportOnFailure: true,
    },
  },
});
