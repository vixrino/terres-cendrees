import { createFrame, clearFrame, createFx, composite } from "../lib/pixelfx/core/index.js";
import { jeu } from "./etat.js";
import { MODS, COULEURS } from "./fx.js";
import { SORTS, hpMax, fpMax, stamMax, niveau, coutNiveau } from "./joueur.js";
import { NOMS } from "./input.js";
import { sol, GW, GH, CASE, graces, portes } from "./monde.js";

const $ = (id) => document.getElementById(id);

const SLOTS = [
  { k: "Q", code: "KeyQ", fx: "fireball", t: 0.45, o: { palette: COULEURS.feu } },
  { k: "W", code: "KeyW", fx: "frostNova", t: 0.95, o: {} },
  { k: "E", code: "KeyE", fx: "blinkIn", t: 0.55, o: {} },
  { k: "R", code: "KeyR", fx: "meteor", t: 0.72, o: {} },
  { k: "D", code: "KeyD", fx: "heal", t: 0.7, o: { palette: COULEURS.soin }, nom: "Fiole de Larmes", desc: "Rend 45 % des PV. Rechargée aux sites de grâce." },
  { k: "␣", code: "Space", fx: "poof", t: 0.25, o: { palette: COULEURS.cendre }, nom: "Roulade", desc: "Esquive avec invincibilité. Coûte de l'endurance." },
];

// icone dessinee avec l'effet pixelfx lui-meme
function icone(nom, t, o) {
  const mod = MODS[nom];
  const [w, h] = mod.meta.size;
  const [ox, oy] = mod.meta.origin;
  const f = createFrame(w, h, -ox, -oy);
  const e = createFx(mod, { x: 0, y: 0, ...o });
  for (let s = 0; s < t; s += 1 / 30) e.update(1 / 30);
  clearFrame(f);
  e.draw(f);
  const img = new ImageData(w, h);
  composite(f, img.data, null);
