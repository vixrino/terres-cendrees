import { build } from "esbuild";
import { readFileSync, writeFileSync, mkdirSync } from "fs";

mkdirSync("dist", { recursive: true });
const r = await build({ entryPoints: ["src/main.js"], bundle: true, minify: true, format: "iife", write: false, legalComments: "none" });
const js = r.outputFiles[0].text;
const css = readFileSync("style.css", "utf8");
let html = readFileSync("index.html", "utf8");
