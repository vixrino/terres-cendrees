import { Rng, createFx } from "../lib/pixelfx/core/index.js";
import { jeu, dsol, secoue, fige, texte, alerte, dans, angleDiff } from "./etat.js";
import { fx, MODS, COULEURS } from "./fx.js";
import { deplace, voit, pointDans, zoneParId, estSol } from "./monde.js";
import { dessinePerso, ombre, ARMES, marche, respire, chancelle, mort, poseAttaque, lacet, PALS, teinteBlanc, bras_leves, roulade } from "./perso.js";
import { blesseJoueur, setTimeoutJeu, gagneRunes } from "./joueur.js";
import { son, musiqueBoss } from "./son.js";

const TYPES = {
  soldat: {
    nom: "Soldat Creux", pal: PALS.soldat, arme: ARMES.epee, hp: 95, vit: 44, poise: 30, runes: 45, aggro: 150,
    attaques: [{ mod: MODS.swordSlash, fx: "swordSlash", dmg: 38, portee: 36, arc: 1.6, pal: COULEURS.sang }],
    coupe: true,
  },
