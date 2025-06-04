import { jeu, dsol, secoue, fige, texte, alerte, dans, angleDiff, sauvegarde } from "./etat.js";
import { fx, MODS, COULEURS } from "./fx.js";
import { deplace, libre } from "./monde.js";
import { touches, souris, appuye } from "./input.js";
import { son } from "./son.js";
import { dessinePerso, ombre, ARMES, marche, respire, roulade, incante, bras_leves, mort, chancelle, poseAttaque, lacet, PALS, teinteBlanc } from "./perso.js";
import { blesse } from "./ennemis.js";

export const SORTS = {
  Q: { nom: "Lame de Braise", desc: "Projette une boule de feu qui explose au contact.", cout: 12, cd: 2.5 },
  W: { nom: "Nova de Givre", desc: "Gèle les ennemis autour de vous.", cout: 28, cd: 10 },
  E: { nom: "Pas du Vide", desc: "Téléportation courte vers le curseur.", cout: 10, cd: 6 },
  R: { nom: "Chute d'Étoile", desc: "Une météore s'écrase sur la zone ciblée.", cout: 45, cd: 30 },
};

const COMBO = [
  { mod: MODS.swordSlash, dmg: 26, portee: 40, arc: 2.0, debut: -0.3, vit: 1.6 },
  { mod: MODS.doubleSlash, dmg: 17, portee: 40, arc: 2.2, debut: -0.22, vit: 1.6 },
  { mod: MODS.spinSlash, dmg: 40, portee: 44, arc: 6.3, debut: -0.3, vit: 1.5 },
];
const NOMS_FX = ["swordSlash", "doubleSlash", "spinSlash"];

export function creeJoueur(x, y, stats) {
  const j = {
    x, y, rayon: 6,
    face: { x: 1, y: 0.2 },
    stats: stats || { vig: 10, esp: 10, end: 10, for: 10, int: 10 },
    runes: 0,
    hp: 1, fp: 1, stam: 1,
    action: null,
    cible: null,
    invul: 0,
    flash: 0,
    cd: { Q: 0, W: 0, E: 0, R: 0 },
    fioles: 4,
    reposStam: 0,
    combo: 0,
    tamponClic: 0,
    phase: 0,
    vitesse: 0,
    fantomes: [],
    racine: 0,
    mort: false,
  };
  remplit(j);
  return j;
}

