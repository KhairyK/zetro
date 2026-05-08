interface ZetroConfig {
  entry: string;
  outDir: string;
  serveDir: string;
  port: number;

  jsxImportSource: string;

  target: string;
  sourcemap: boolean;
  minify: boolean;

  watch: boolean;
  spa: boolean;
}

const config: ZetroConfig = {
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

export default config;