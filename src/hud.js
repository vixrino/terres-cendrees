import { createFrame, clearFrame, createFx, composite } from "../lib/pixelfx/core/index.js";
import { jeu } from "./etat.js";
import { MODS, COULEURS } from "./fx.js";
import { SORTS, hpMax, fpMax, stamMax, niveau, coutNiveau } from "./joueur.js";
import { NOMS } from "./input.js";
import { sol, GW, GH, CASE, graces, portes } from "./monde.js";

const $ = (id) => document.getElementById(id);

