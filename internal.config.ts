export default {
  entry: "examples/**/*.{js,jsx}",
  outDir: "output",
  serveDir: "output",
  port: 3000,

  jsxImportSource: "../dist",

  target: "es2020",
  sourcemap: true,
  minify: false,

  watch: true,
  spa: true
};