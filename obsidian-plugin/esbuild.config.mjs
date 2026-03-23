import esbuild from "esbuild";
import { copyFileSync, mkdirSync, cpSync } from "fs";

const prod = process.argv[2] === "production";

// Copy assets to dist
mkdirSync("dist/assets/characters", { recursive: true });
mkdirSync("dist/assets/furniture/DESK", { recursive: true });
mkdirSync("dist/assets/furniture/PC", { recursive: true });
cpSync("assets/characters", "dist/assets/characters", { recursive: true });
cpSync("assets/furniture", "dist/assets/furniture", { recursive: true });
copyFileSync("manifest.json", "dist/manifest.json");
copyFileSync("styles.css", "dist/styles.css");

esbuild.build({
  entryPoints: ["main.ts"],
  bundle: true,
  external: ["obsidian", "electron", "@codemirror/*", "@lezer/*"],
  platform: "node",
  format: "cjs",
  target: "es2020",
  logLevel: "info",
  sourcemap: prod ? false : "inline",
  treeShaking: true,
  outfile: "dist/main.js",
  minify: prod,
}).catch(() => process.exit(1));
