// @ts-check
// Flat config, required by ESLint 10 (pre-commit hook) and supported by ESLint 8.57 (npm run lint).
// @eslint/js ships with ESLint 8; add it to package.json when moving to ESLint 10.
// CommonJS on purpose: pre-commit exposes its packages through NODE_PATH, which ES modules ignore.
const js = require("@eslint/js");
const tsPlugin = require("@typescript-eslint/eslint-plugin");
const tsParser = require("@typescript-eslint/parser");
const prettier = require("eslint-config-prettier");

/** @type {import("eslint").Linter.Config[]} */
module.exports = [
    { ignores: ["**/dist/**", "**/node_modules/**", "**/eslint.config.cjs"] },
    js.configs.recommended,
    {
        files: ["**/*.ts", "**/*.tsx"],
        languageOptions: {
            parser: tsParser,
            ecmaVersion: "latest",
            sourceType: "module",
        },
        plugins: { "@typescript-eslint": tsPlugin },
        rules: {
            ...tsPlugin.configs["eslint-recommended"].overrides[0].rules,
            ...tsPlugin.configs.recommended.rules,
            "@typescript-eslint/no-explicit-any": "warn",
            "@typescript-eslint/no-unused-vars": [
                "error",
                { argsIgnorePattern: "^_" },
            ],
        },
    },
    { rules: { "no-console": "warn" } },
    prettier,
];
