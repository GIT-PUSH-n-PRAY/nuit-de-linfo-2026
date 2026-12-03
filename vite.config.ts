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
  // three.js stays out of the main bundle because /hall-3d is a lazy route (see router.tsx)
  build: { chunkSizeWarningLimit: 1200 },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: ["./src/test/setup.ts"],
    restoreMocks: true,
    coverage: {
      provider: "v8",
      // every source file is reported (untested ones at 0 %), exactly like SonarCloud counts them
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/**/*.test.{ts,tsx}", "src/test/**", "src/**/*.d.ts"],
      reporter: ["text-summary", "lcov", "html"],
    },
  },
});
