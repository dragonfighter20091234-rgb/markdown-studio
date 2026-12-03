import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist", "node_modules"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: { globals: { console: "readonly", document: "readonly", window: "readonly", localStorage: "readonly", navigator: "readonly", URL: "readonly", Blob: "readonly", FileReader: "readonly", KeyboardEvent: "readonly", HTMLInputElement: "readonly", setTimeout: "readonly", clearTimeout: "readonly" } },
    plugins: { "react-hooks": reactHooks, "react-refresh": reactRefresh },
    rules: { ...reactHooks.configs.recommended.rules, "react-hooks/set-state-in-effect": "off", "react-refresh/only-export-components": ["warn", { allowConstantExport: true }] },
  },
);
