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

