// eslint.config.js
import js from "@eslint/js";
import globals from "globals";
import { defineConfig } from "eslint/config";

export default defineConfig([
	// Ignore folders
	{
		ignores: [
			"node_modules/**",
			"dist/**",
			"build/**",
			"tests/**",
			"output/**",
			"examples/**",
			"internal.config.*",
			"rollup.config.js",
			"eslint.config.js",
			".eslintrc*",
		],
	},

	// ESLint recommended rules
	js.configs.recommended,

	// Main config
	{
		files: ["**/*.{js,jsx}"],

		languageOptions: {
			ecmaVersion: "latest",
			sourceType: "module",

			globals: {
				...globals.browser,
				...globals.node,
			},
		},

		rules: {
			// Style
			semi: ["warn", "always"],
			quotes: ["warn", "double"],
			indent: ["warn", "double"],

			// Best Practice
			"no-unused-vars": "warn",
			"no-console": "warn",
			"no-debugger": "warn",

			// Modern JS
			"no-var": "error",
			"prefer-const": "error",
		},
	},
]);