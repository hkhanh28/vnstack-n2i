import js from "@eslint/js";
import globals from "globals";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";

export default [
  js.configs.recommended,
  {
    files: ["src/**/*.{js,jsx}"],
    plugins: { react, "react-hooks": reactHooks },
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: { ...globals.browser },
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
    settings: { react: { version: "detect" } },
    rules: {
      ...react.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      "react/react-in-jsx-scope": "off", // Vite uses the automatic JSX runtime
      "react/prop-types": "off", // project uses no prop-types dependency (deliberate: few deps)
      "no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
    },
  },
  {
    // Vitest test files run under the Node runtime and read the repo root via
    // process.cwd() (e.g. no-french-jsx.test.js); give them process & friends.
    files: ["src/**/*.test.{js,jsx}", "src/**/__tests__/**/*.test.{js,jsx}"],
    languageOptions: { globals: { ...globals.node } },
  },
];