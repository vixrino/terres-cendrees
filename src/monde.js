import { fbm, noise2, rand, Rng, hex, createFrame, painterFor } from "../lib/pixelfx/core/index.js";

export const LARG = 2400, HAUT = 1760, CASE = 8;
export const GW = LARG / CASE, GH = HAUT / CASE;

export const ZONES = [
  { id: "chapelle", nom: "Chapelle de l'Aube Morte", x: 260, y: 1500, r: 125, sol: "dalle", amb: 0.62 },
  { id: "champ", nom: "Champ des Cendres", x: 640, y: 1170, r: 205, sol: "cendre", amb: 0.6 },
  { id: "ruines", nom: "Ruines de Velmor", x: 330, y: 690, r: 165, sol: "dalle", amb: 0.55 },
