import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

const unusedVars = ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }];

export default tseslint.config(
  { ignores: ["dist", "dist-server", "node_modules", "web/.next", "web/node_modules", "web/public/admin"] },
  js.configs.recommended,
  {
    files: ["**/*.ts"],
    extends: [tseslint.configs.recommended],
    languageOptions: { globals: globals.node },
    rules: { "@typescript-eslint/no-unused-vars": unusedVars },
  },
  {
    files: ["src/**/*.{js,jsx}", "web/**/*.{js,jsx}"],
    languageOptions: { globals: globals.browser, parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { react, "react-hooks": reactHooks },
    rules: {
      "react/jsx-uses-vars": "error",
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "error",
      "no-unused-vars": unusedVars,
    },
  },
  {
    files: [
      "*.js",
      "tests/**/*.js",
      "web/*.js",
      "web/scripts/*.mjs",
      "scripts/*.mjs",
      "web/lib/serverApi.js",
      "web/app/*.js",
    ],
    languageOptions: { globals: globals.node },
  },
  prettier,
);
