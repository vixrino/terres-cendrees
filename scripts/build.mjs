import { build } from "esbuild";
import { readFileSync, writeFileSync, mkdirSync } from "fs";

mkdirSync("dist", { recursive: true });
const r = await build({ entryPoints: ["src/main.js"], bundle: true, minify: true, format: "iife", write: false, legalComments: "none" });
const js = r.outputFiles[0].text;
const css = readFileSync("style.css", "utf8");
let html = readFileSync("index.html", "utf8");
html = html.replace('<link rel="stylesheet" href="style.css">', () => "<style>\n" + css + "</style>");
html = html.replace('<script type="module" src="src/main.js"></script>', () => "<script>\n" + js.replace(/<\/script/g, "<\\/script") + "</script>");
writeFileSync("dist/index.html", html);
console.log("dist/index.html", Math.round(html.length / 1024) + " ko");
