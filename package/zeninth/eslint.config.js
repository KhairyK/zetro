import eslintConfigPrettier from "eslint-config-prettier/flat";

const sharedGlobals = {
  console: "readonly",
  process: "readonly",
  __dirname: "readonly",
  __filename: "readonly",
  module: "readonly",
  require: "readonly",
  exports: "readonly",
  global: "readonly",
  globalThis: "readonly",
  window: "readonly",
  document: "readonly",
  navigator: "readonly",
  setTimeout: "readonly",
  clearTimeout: "readonly",
  setInterval: "readonly",
  clearInterval: "readonly",
  queueMicrotask: "readonly"
};

const zeninthBaseConfig = {
  ignores: ["**/node_modules/**", "**/dist/**", "**/output/**", "**/.git/**", "**/coverage/**"],
  languageOptions: {
    ecmaVersion: "latest",
    sourceType: "module",
    globals: sharedGlobals
  },
  rules: {
    "no-undef": "error",
    "no-unused-vars": ["error", {
      argsIgnorePattern: "^_",
      varsIgnorePattern: "^_",
      caughtErrorsIgnorePattern: "^_"
    }],
    "no-redeclare": "error",
    "no-var": "error",
    "prefer-const": "error",
    "no-debugger": "error",
    "no-empty": "warn",
    "no-constant-condition": "warn",
    "curly": ["error", "all"],
    "eqeqeq": ["error", "smart"]
  }
};

export default [zeninthBaseConfig, eslintConfigPrettier];
