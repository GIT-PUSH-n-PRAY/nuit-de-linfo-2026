import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist", "node_modules", ".playwright-mcp", "scripts", "api", "test-results", "playwright-report", "coverage", "evidence"] },
  {
    files: ["**/*.{ts,tsx}"],
    extends: [
      js.configs.recommended,
      ...tseslint.configs.strict,
      reactHooks.configs.flat["recommended-latest"],
      reactRefresh.configs.vite,
    ],
    languageOptions: { ecmaVersion: 2022, globals: globals.browser },
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
    },
  },
  {
    // React Three Fiber: scenes mutate three.js objects (uniforms, camera, meshes) inside
    // useFrame on purpose, outside React's render, and seed geometry with Math.random once.
    files: ["src/components/three/**/*.tsx"],
    rules: { "react-hooks/immutability": "off", "react-hooks/purity": "off" },
  },
  {
    files: ["**/*.test.{ts,tsx}", "src/test/**", "e2e/**/*.ts"],
    rules: { "@typescript-eslint/no-non-null-assertion": "off" },
  },
);
