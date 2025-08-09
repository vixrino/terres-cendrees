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

export const niveau = (j) => j.stats.vig + j.stats.esp + j.stats.end + j.stats.for + j.stats.int - 49;
export const hpMax = (j) => 260 + j.stats.vig * 18;
export const fpMax = (j) => 50 + j.stats.esp * 6 + jeu.sauve.bonusFp;
export const stamMax = (j) => 70 + j.stats.end * 3;
const multFor = (j) => 1 + (j.stats.for - 10) * 0.07;
const multInt = (j) => 1 + (j.stats.int - 10) * 0.08;
export const coutNiveau = (n) => Math.floor(120 * Math.pow(1.13, n - 1) + 25 * (n - 1));

export function remplit(j) {
  j.hp = hpMax(j);
  j.fp = fpMax(j);
  j.stam = stamMax(j);
  j.fioles = jeu.sauve.fiolesMax;
  j.cd = { Q: 0, W: 0, E: 0, R: 0 };
}

function utiliseStam(j, n) {
  j.stam -= n;
  j.reposStam = 0.65;
}

function vise(j) {
  const m = jeu.sourisMonde;
  let dx = m.x - j.x, dy = m.y - (j.y - 14);
  const l = Math.hypot(dx, dy) || 1;
  return { x: dx / l, y: dy / l, d: l, cx: m.x, cy: m.y };
}

export function majJoueur(j, dt) {
  j.invul = Math.max(0, j.invul - dt);
  j.flash = Math.max(0, j.flash - dt);
  j.racine = Math.max(0, j.racine - dt);
  j.tamponClic = Math.max(0, j.tamponClic - dt);
  for (const k in j.cd) j.cd[k] = Math.max(0, j.cd[k] - dt);
  j.reposStam -= dt;
  if (j.reposStam <= 0 && (!j.action || j.action.type === "boire")) j.stam = Math.min(stamMax(j), j.stam + 48 * dt);
  j.fp = Math.min(fpMax(j), j.fp + 1.2 * dt);
  for (const f of j.fantomes) f.t += dt;
  j.fantomes = j.fantomes.filter((f) => f.t < 0.3);

  if (j.mort) {
    j.action.t += dt;
    return;
  }

  if (souris.clicG) j.tamponClic = 0.35;

  // les actions
  if (j.action) {
    actionEnCours(j, dt);
    if (j.action) return;
  }

  // nouvelles actions
  if (appuye("Space")) return lanceRoulade(j);
  if (j.tamponClic > 0 && j.stam > 0) return lanceAttaque(j, 0);
  if (appuye("KeyQ")) return lanceSort(j, "Q");
  if (appuye("KeyW")) return lanceSort(j, "W");
  if (appuye("KeyE")) return lanceSort(j, "E");
  if (appuye("KeyR")) return lanceSort(j, "R");
  if (appuye("KeyD") || appuye("Digit1")) return boit(j);

  deplacement(j, dt, 1);
}

function deplacement(j, dt, k) {
  if (souris.droit) {
    j.cible = { x: jeu.sourisMonde.x, y: jeu.sourisMonde.y };
    if (souris.clicD) jeu.marqueur = { x: j.cible.x, y: j.cible.y, t: 0 };
  }
  let dx = 0, dy = 0;
  if (touches.has("ArrowLeft")) dx -= 1;
  if (touches.has("ArrowRight")) dx += 1;
  if (touches.has("ArrowUp")) dy -= 1;
  if (touches.has("ArrowDown")) dy += 1;
  if (dx || dy) j.cible = null;
  else if (j.cible) {
    dx = j.cible.x - j.x;
    dy = j.cible.y - j.y;
    if (Math.hypot(dx, dy) < 3) {
      j.cible = null;
      dx = dy = 0;
    }
  }
  const l = Math.hypot(dx, dy);
  if (l > 0 && j.racine <= 0) {
    const v = 78 * k;
    const bouge = deplace(j, (dx / l) * v * dt, (dy / l) * v * dt);
    if (!bouge && j.cible) j.cible = null;
    j.face = { x: dx / l, y: dy / l };
    j.phase += dt * 11;
    j.vitesse = 1;
  } else {
    j.vitesse = 0;
  }
}

function lanceRoulade(j) {
  if (j.stam <= 0 || j.racine > 0) return;
  utiliseStam(j, 20);
  let dx = 0, dy = 0;
  if (j.cible) { dx = j.cible.x - j.x; dy = j.cible.y - j.y; }
  if (touches.has("ArrowLeft")) dx = -1;
  if (touches.has("ArrowRight")) dx = 1;
  if (touches.has("ArrowUp")) dy = -1;
  if (touches.has("ArrowDown")) dy = 1;
  if (!dx && !dy) {
    const v = vise(j);
    dx = v.x;
    dy = v.y;
  }
  const l = Math.hypot(dx, dy) || 1;
  j.face = { x: dx / l, y: dy / l };
  j.cible = null;
  j.action = { type: "roulade", t: 0, dx: dx / l, dy: dy / l };
  son.roulade();
  fx("poof", { x: j.x, y: j.y, palette: COULEURS.cendre, light: 0.2 });
}

function lanceAttaque(j, n) {
  const a = COMBO[n];
  const v = vise(j);
  j.face = { x: v.x, y: v.y };
  j.cible = null;
  j.tamponClic = 0;
  utiliseStam(j, 14);
  j.action = { type: "attaque", n, t: a.debut, a, fxLance: false, coups: 0, touches: new Set() };
  son.coup();
}

function lanceSort(j, k) {
  const s = SORTS[k];
  if (k === "R" && !jeu.sauve.ultime) {
    texte(j.x, j.y - 44, "VERROUILLE", 0xff8a8a90);
    return son.vide();
  }
  if (j.cd[k] > 0) return son.vide();
  if (j.fp < s.cout) {
    texte(j.x, j.y - 44, "PC INSUFFISANTS", 0xffff9a50);
    return son.vide();
  }
  const v = vise(j);
  j.face = { x: v.x, y: v.y };
  j.cible = null;
  j.fp -= s.cout;
  j.cd[k] = s.cd;
  if (k === "Q") j.action = { type: "sortQ", t: 0, v };
  if (k === "W") {
    j.action = { type: "sortW", t: 0 };
    fx("frostNova", { x: j.x, y: j.y, reach: 92 });
    son.glace();
  }
  if (k === "E") blink(j, v);
  if (k === "R") {
    let cx = v.cx, cy = v.cy;
    const d = Math.hypot(cx - j.x, cy - j.y);
    if (d > 260) { cx = j.x + ((cx - j.x) / d) * 260; cy = j.y + ((cy - j.y) / d) * 260; }
    j.action = { type: "sortR", t: 0 };
    alerte({ x: cx, y: cy, r: 72, duree: 1.05, couleur: 0xff40a0ff, ami: true });
    setTimeoutJeu(0.42, () => fx("meteor", { x: cx, y: cy }));
    setTimeoutJeu(1.04, () => {
      son.explosion();
      secoue(5);
      for (const e of jeu.ennemis) {
        if (!e.mort && dsol(e.x - cx, e.y - cy) < 72 + e.rayon) {
          blesse(e, 230 * multInt(j), { crit: true, kx: e.x - cx, ky: e.y - cy, brule: 4 });
        }
      }
    });
  }
}

// petits minuteurs lies au temps du jeu (s'arretent pendant la pause)
const minuteurs = [];
export function setTimeoutJeu(t, f) {
  minuteurs.push({ t, f });
}
export function majMinuteurs(dt) {
  for (let i = minuteurs.length - 1; i >= 0; i--) {
    minuteurs[i].t -= dt;
    if (minuteurs[i].t <= 0) {
      const m = minuteurs.splice(i, 1)[0];
      m.f();
    }
  }
}
export function videMinuteurs() {
  minuteurs.length = 0;
}

function blink(j, v) {
  fx("blinkOut", { x: j.x, y: j.y, flip: v.x < 0 });
  son.blink();
  const max = Math.min(120, v.d);
  let x = j.x, y = j.y;
  for (let d = 0; d <= max; d += 4) {
    const nx = j.x + v.x * d, ny = j.y + v.y * d;
    if (libre(nx, ny, j.rayon)) { x = nx; y = ny; }
  }
  j.fantomes.push({ x: j.x, y: j.y, t: 0, pose: posePerso(j), flip: j.face.x < 0 });
  j.x = x;
  j.y = y;
  j.invul = Math.max(j.invul, 0.25);
  fx("blinkIn", { x, y, flip: v.x < 0 });
  j.action = { type: "pause", t: 0, duree: 0.15 };
}

function boit(j) {
  if (j.fioles <= 0) {
    texte(j.x, j.y - 44, "PLUS DE FIOLES", 0xff8a8a90);
    return son.vide();
  }
  j.fioles--;
  j.cible = null;
  j.action = { type: "boire", t: 0, soigne: false };
}

function actionEnCours(j, dt) {
  const A = j.action;
  if (A.type === "roulade") {
    A.t += dt;
    const v = 210 * Math.max(0, 1 - A.t / 0.48) + 30;
    deplace(j, A.dx * v * dt, A.dy * v * dt);
    if (A.t > 0.04 && A.t < 0.36) j.invul = Math.max(j.invul, 0.02);
    if (Math.floor(A.t / 0.06) !== Math.floor((A.t - dt) / 0.06)) j.fantomes.push({ x: j.x, y: j.y, t: 0, pose: posePerso(j), flip: j.face.x < 0 });
    if (A.t >= 0.46) j.action = null;
    else if (A.t > 0.34 && j.tamponClic > 0 && j.stam > 0) lanceAttaque(j, 2);
    return;
  }
  if (A.type === "attaque") {
    const a = A.a;
    const t0 = A.t;
    A.t += dt * a.vit;
    // petit pas en avant pendant l'elan
    if (A.t < 0.1) deplace(j, j.face.x * 22 * dt, j.face.y * 22 * dt);
    if (t0 < 0 && A.t >= 0) {
      const flip = j.face.x < 0;
      const ang = (flip ? Math.atan2(-j.face.y, -j.face.x) : Math.atan2(j.face.y, j.face.x)) * 0.45;
      fx(NOMS_FX[A.n], { x: j.x, y: j.y, flip, angle: ang, light: 0.8 });
    }
    for (const h of a.mod.act.hits) {
      if (t0 < h.t && A.t >= h.t) frappe(j, a, A);
    }
    const fin = a.mod.act.poses[a.mod.act.poses.length - 1][0];
    const hitFin = a.mod.act.hits[a.mod.act.hits.length - 1].t;
    // enchainer le combo
    if (A.t > hitFin + 0.05 && j.tamponClic > 0 && j.stam > 0) {
      lanceAttaque(j, (A.n + 1) % COMBO.length);
      return;
    }
    if (A.t > hitFin + 0.08 && (appuye("Space"))) {
      j.action = null;
      lanceRoulade(j);
      return;
    }
    if (A.t > hitFin + 0.2 && (souris.droit || touches.has("ArrowLeft") || touches.has("ArrowRight") || touches.has("ArrowUp") || touches.has("ArrowDown"))) {
      j.action = null;
      return;
    }
    if (A.t >= Math.min(fin, hitFin + 0.45)) {
      j.action = null;
      j.combo = 0;
    }
    return;
  }
  if (A.type === "sortQ") {
    A.t += dt;
    if (A.t >= 0.16 && !A.parti) {
      A.parti = true;
      const v = A.v;
      tireBoule(j.x + v.x * 10, j.y - 14 + v.y * 10, v.x, v.y);
      son.feu();
    }
    if (A.t > 0.32) j.action = null;
    return;
  }
  if (A.type === "sortW") {
    A.t += dt;
    if (A.t >= 0.62 && !A.fait) {
      A.fait = true;
      secoue(3);
      for (const e of jeu.ennemis) {
        if (!e.mort && dsol(e.x - j.x, e.y - j.y) < 96 + e.rayon) blesse(e, 48 * multInt(j), { gele: e.boss ? 1 : 3, kx: e.x - j.x, ky: e.y - j.y });
      }
    }
    if (A.t > 0.75) j.action = null;
    return;
  }
  if (A.type === "sortR") {
    A.t += dt;
    if (A.t > 0.45) j.action = null;
    return;
  }
  if (A.type === "boire") {
    A.t += dt;
    deplacement(j, dt, 0.35);
    if (A.t > 0.45 && !A.soigne) {
      A.soigne = true;
      const gain = Math.round(hpMax(j) * 0.45);
      j.hp = Math.min(hpMax(j), j.hp + gain);
      texte(j.x, j.y - 40, "+" + gain, 0xff7ee88a, true);
      fx("heal", { x: j.x, y: j.y, suit: j, palette: COULEURS.soin });
      son.soin();
    }
    if (A.t > 0.95) j.action = null;
    return;
  }
  if (A.type === "pause" || A.type === "touche") {
    A.t += dt;
    if (A.t > (A.duree || 0.3)) j.action = null;
  }
}

function frappe(j, a, A) {
  const ang = Math.atan2(j.face.y, j.face.x);
  const zone = { type: "cone", x: j.x, y: j.y, r: a.portee, a: ang, arc: a.arc };
  let touche = false;
  for (const e of jeu.ennemis) {
    if (e.mort) continue;
    if (dans(zone, e.x, e.y, e.rayon)) {
      const crit = A.n === 2;
      blesse(e, a.dmg * multFor(j) * (0.9 + Math.random() * 0.2), { crit, kx: e.x - j.x, ky: e.y - j.y });
      touche = true;
    }
  }
  if (touche) {
    j.fp = Math.min(fpMax(j), j.fp + 3);
    fige(0.06);
    secoue(A.n === 2 ? 3 : 1.5);
  }
}

function tireBoule(x, y, vx, vy) {
  const ang = Math.atan2(vy, vx);
  const p = {
    x, y, vx: vx * 240, vy: vy * 240, vie: 1.2, ami: true, rayon: 7, dmg: 58 * multInt(jeu.joueur),
    fx: fx("fireball", { x, y, angle: ang, light: 1 }),
  };
  p.fx.suit = p;
  jeu.projectiles.push(p);
}

export function blesseJoueur(dmg, o = {}) {
  const j = jeu.joueur;
  if (!j || j.mort || jeu.mode !== "jeu") return false;
  if (j.invul > 0) return false;
  dmg = Math.round(dmg * (0.92 + Math.random() * 0.16));
  j.hp -= dmg;
  j.flash = 0.12;
  j.invul = 0.45;
  texte(j.x, j.y - 40, dmg, 0xffff4a4a, dmg > 60);
  fx("hitSpark", { x: j.x, y: j.y - 16, palette: COULEURS.sang, flip: (o.kx || 0) > 0 });
  son.touche();
  secoue(dmg > 60 ? 6 : 3);
  fige(dmg > 60 ? 0.09 : 0.04);
  document.body.classList.remove("aie");
  void document.body.offsetWidth;
  document.body.classList.add("aie");
  if (o.kx !== undefined) {
    const l = Math.hypot(o.kx, o.ky) || 1;
    deplace(j, (o.kx / l) * (o.pousse || 8), (o.ky / l) * (o.pousse || 8));
  }
  if (o.racine) j.racine = o.racine;
  if (j.hp <= 0) {
    j.hp = 0;
    j.mort = true;
    j.action = { type: "mort", t: 0 };
    return true;
  }
  if (dmg > 50 && j.action && j.action.type !== "roulade") j.action = { type: "touche", t: 0, duree: 0.3 };
  return true;
}

function posePerso(j) {
  const base = ARMES.epee;
  const A = j.action;
  const yaw = lacet(j.face.x, j.face.y);
  let p;
  if (!A) p = j.vitesse ? marche(base, j.phase) : respire(base, jeu.t);
  else if (A.type === "roulade") p = roulade(base, A.t);
  else if (A.type === "attaque") p = poseAttaque(A.a.mod, A.t, ARMES.epee);
  else if (A.type === "sortQ") p = incante(base, A.t * 3);
  else if (A.type === "sortW" || A.type === "sortR") p = bras_leves(base);
  else if (A.type === "boire") p = { ...base, fx: 6, fy: -30, bx: 9, by: -21, hy: -2 };
  else if (A.type === "mort") p = mort(base, A.t);
  else if (A.type === "touche") p = chancelle(base, A.t);
  else p = respire(base, jeu.t);
  return { ...p, yaw: (p.yaw || 0) + yaw };
}

export function dessineJoueur(frame, j) {
  const pose = posePerso(j);
  const flip = j.face.x < 0;
  for (const f of j.fantomes) dessinePerso(frame, f.pose, f.x, f.y, { flip: f.flip, pal: PALS.heros, teinte: 0xffa86a4a, a: 0.45 - f.t });
  let a = 1;
  if (j.mort) a = Math.max(0, 1 - Math.max(0, j.action.t - 1.2));
  if (j.invul > 0 && !j.action && Math.floor(jeu.t * 20) % 2) a = 0.6;
  dessinePerso(frame, pose, j.x, j.y, { flip, pal: PALS.heros, teinte: j.flash > 0 ? teinteBlanc() : 0, a });
}

export function ombreJoueur(frame, j) {
  ombre(frame, j.x, j.y, 9, 3);
}

export function gagneRunes(j, n) {
  j.runes += n;
}

export { sauvegarde };
