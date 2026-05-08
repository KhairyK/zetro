import resolve from "@rollup/plugin-node-resolve";
import esbuild from "rollup-plugin-esbuild";
import { existsSync, rmSync } from "node:fs";

if (existsSync("dist")) {
  console.log("🧹 Cleaning dist directory...");
  rmSync("dist", { recursive: true, force: true });
  console.log("🧹 Cleaning dist directory: Done");
}

const banner = `/*! 
  * Zetro (C) 2026 Sholehuddin Khairy
  * License: Apache 2.0 (https://www.apache.org/licenses/LICENSE-2.0)
  * Zetro is a lightweight JavaScript library for building user interfaces.
  * It provides a simple and efficient way to create interactive web applications.
  * For more information, visit https://kyrt.my.id/l/ZetroDocs
*/

`;

export default {
  input: "src/index.js",

  external: [],

  output: [
    {
      file: "dist/zetro.esm.js",
      format: "esm",
      sourcemap: false,
      banner
    },
    {
      file: "dist/zetro.iife.js",
      format: "iife",
      name: "Zetro",
      sourcemap: false,
      banner
    }
  ],

  plugins: [
    resolve(),
    esbuild({
      minify: true,
      target: "es2020",
      platform: "browser",
      jsx: "automatic",
      jsxImportSource: "./src"
    })
  ],

  treeshake: {
    moduleSideEffects: false
  }
};