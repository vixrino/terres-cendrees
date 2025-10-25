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
  lancier: {
    nom: "Lancier de Velmor", pal: PALS.lancier, arme: ARMES.lance, hp: 115, vit: 40, poise: 40, runes: 65, aggro: 170,
    attaques: [
      { mod: MODS.thrust, fx: "thrust", dmg: 44, portee: 54, arc: 0.7, pal: COULEURS.braise },
      { mod: MODS.spearSweep, fx: "spearSweep", dmg: 40, portee: 48, arc: 2.6 },
    ],
    coupe: true,
  },
  faucheur: {
    nom: "Faucheur Pâle", pal: PALS.faucheur, arme: ARMES.faux, hp: 150, vit: 50, poise: 60, runes: 120, aggro: 190,
    attaques: [{ mod: MODS.scytheReap, fx: "scytheReap", dmg: 56, portee: 50, arc: 2.4 }],
    teleporte: true,
  },
  chevalier: {
    nom: "Chevalier Noir", pal: PALS.chevalier, arme: ARMES.marteau, hp: 380, vit: 30, poise: 140, runes: 280, aggro: 150,
    attaques: [{ mod: MODS.hammerSmash, fx: "hammerSmash", dmg: 92, portee: 44, arc: 1.4, lourd: true }],
  },
  crane: {
    nom: "Crâne Hurlant", hp: 60, vit: 56, poise: 20, runes: 55, aggro: 200, vol: true,
  },
};

export const BOSS = {
  varric: { nom: "Ser Varric, le Serment Brisé", pal: PALS.varric, arme: ARMES.espadon, hp: 1700, vit: 50, poise: 320, runes: 2400, echelle: 2, zone: "cour" },
  malkhar: { nom: "Malkhar, Seigneur Cendré", pal: PALS.malkhar, arme: ARMES.espadon, hp: 3900, vit: 56, poise: 480, runes: 12000, echelle: 2, zone: "trone" },
};

const PEUPLEMENT = {
  champ: { soldat: 6, lancier: 1, crane: 2 },
  ruines: { lancier: 3, soldat: 2, chevalier: 1 },
  bois: { faucheur: 3, soldat: 3, crane: 2 },
  crypte: { chevalier: 2, faucheur: 2, crane: 2 },
};

export function peuple() {
  jeu.ennemis = [];
  const rng = new Rng(77);
  for (const zid in PEUPLEMENT) {
    for (const type in PEUPLEMENT[zid]) {
      for (let i = 0; i < PEUPLEMENT[zid][type]; i++) {
        const [x, y] = pointDans(zid, rng, 50);
        jeu.ennemis.push(creeEnnemi(type, x, y));
      }
    }
  }
  for (const id in BOSS) {
    if (jeu.sauve.bossMorts.includes(id)) continue;
    const z = zoneParId(BOSS[id].zone);
    jeu.ennemis.push(creeBoss(id, z.x, z.y - 30));
  }
}

function creeEnnemi(type, x, y) {
  const T = TYPES[type];
  const e = {
    type, T, x, y, ox: x, oy: y, rayon: 7, hp: T.hp, hpMax: T.hp, poise: T.poise,
    etat: "repos", face: { x: Math.random() < 0.5 ? -1 : 1, y: 0.3 }, action: null, cd: 1, flash: 0, gele: 0,
    chancelle: 0, phase: Math.random() * 6, mort: false, vu: 0, t: Math.random() * 5, barre: 0, brule: 0,
  };
  if (T.vol) e.sprite = createFx(MODS.flyingSkull, { x, y });
  return e;
}

function creeBoss(id, x, y) {
  const B = BOSS[id];
  return {
    type: id, T: B, boss: true, x, y, ox: x, oy: y, rayon: 16, hp: B.hp, hpMax: B.hp, poise: B.poise,
    etat: "dort", face: { x: 0, y: 1 }, action: null, cd: 1.5, flash: 0, gele: 0, chancelle: 0, phase: 0,
    mort: false, t: 0, phase2: false, brule: 0, saut: 0, aura: null,
  };
}

export function blesse(e, dmg, o = {}) {
  if (e.mort || e.invincible) return;
  dmg = Math.round(dmg * (e.gele > 0 ? 1.2 : 1));
  e.hp -= dmg;
  e.flash = 0.1;
  e.barre = 3;
  if (e.etat === "repos" || e.etat === "dort") e.etat = e.boss ? e.etat : "chasse";
  texte(e.x + (Math.random() - 0.5) * 10, e.y - (e.boss ? 70 : 38), dmg, o.crit ? 0xff4ad8ff : 0xffffffff, o.crit);
  fx(o.crit ? "critHit" : "hitSpark", { x: e.x, y: e.y - (e.boss ? 30 : 16), flip: (o.kx || 0) < 0, light: 0.8 });
  son.touche();
  if (o.gele) {
    e.gele = Math.max(e.gele, o.gele);
    if (!e.fxGel || e.fxGel.done()) e.fxGel = fx("frozen", { x: e.x, y: e.y, suit: e });
    if (!e.boss) e.action = null;
  }
  if (o.brule) {
    e.brule = o.brule;
    if (!e.fxFeu || e.fxFeu.done()) e.fxFeu = fx("burning", { x: e.x, y: e.y, suit: e });
  }
  if (o.kx !== undefined && !e.boss) {
    const l = Math.hypot(o.kx, o.ky) || 1;
    deplace(e, (o.kx / l) * 5, (o.ky / l) * 5);
  }
  e.poise -= dmg;
  if (e.poise <= 0) {
    e.poise = e.T.poise;
    e.chancelle = e.boss ? 1.6 : 1.1;
    e.action = null;
    fx("stunned", { x: e.x, y: e.y - (e.boss ? 40 : 0), suit: e });
    if (e.boss) texte(e.x, e.y - 90, "BRISE !", 0xff40d0ff, true);
  } else if (e.T.coupe && e.action && e.action.t < 0) {
    e.action = null;
    e.cd = 0.5;
  }
  if (e.hp <= 0) meurt(e);
}

function meurt(e) {
  e.mort = true;
  e.hp = 0;
  e.tMort = 0;
  e.action = null;
  const j = jeu.joueur;
  gagneRunes(j, e.T.runes);
  texte(e.x, e.y - 50, "+" + e.T.runes, 0xff4ad8ff);
  son.runes();
  if (e.T.vol) fx("poof", { x: e.x, y: e.y - 20, palette: COULEURS.ombre });
  else fx("soulRise", { x: e.x, y: e.y, palette: e.boss ? COULEURS.or : COULEURS.arcane });
  if (e.fxGel) e.fxGel.stop();
  if (e.fxFeu) e.fxFeu.stop();
  if (e.aura) e.aura.stop();
  if (e.boss) {
    jeu.sauve.bossMorts.push(e.type);
    jeu.boss = null;
    musiqueBoss(false);
    secoue(8);
    fx("holyPillar", { x: e.x, y: e.y, palette: COULEURS.or });
    if (jeu.surBossMort) jeu.surBossMort(e);
  }
}

// ------------------------------------------------------------ mise a jour

export function majEnnemis(dt) {
  const j = jeu.joueur;
  for (const e of jeu.ennemis) {
    e.t += dt;
    e.flash = Math.max(0, e.flash - dt);
    e.barre = Math.max(0, e.barre - dt);
    if (e.sprite) {
      e.sprite.options.x = e.x;
      e.sprite.options.y = e.y - 22 + Math.sin(e.t * 3) * 3;
      e.sprite.options.flip = e.face.x < 0;
      e.sprite.update(dt * (e.gele > 0 ? 0 : 1));
    }
    if (e.mort) {
      e.tMort += dt;
      continue;
    }
    if (e.brule > 0) {
      e.brule -= dt;
      e.feuTick = (e.feuTick || 0) + dt;
      if (e.feuTick > 0.5) {
        e.feuTick = 0;
        e.hp -= 8;
        texte(e.x, e.y - 30, 8, 0xff3a8aff);
        if (e.hp <= 0) { meurt(e); continue; }
      }
      if (e.brule <= 0 && e.fxFeu) e.fxFeu.stop();
    }
    if (e.gele > 0) {
      e.gele -= dt;
      if (e.gele <= 0 && e.fxGel) e.fxGel.stop();
      if (!e.boss) continue;
    }
    if (e.chancelle > 0) {
      e.chancelle -= dt;
      continue;
    }
    if (e.boss) majBoss(e, dt * (e.gele > 0 ? 0.5 : 1), j);
    else majNormal(e, dt, j);
  }
}

function majNormal(e, dt, j) {
  const dx = j.x - e.x, dy = j.y - e.y, d = Math.hypot(dx, dy);
  const T = e.T;
  e.cd -= dt;
  if (j.mort) {
    e.etat = "retour";
  }
  if (e.action) return actionEnnemi(e, dt, j);
  if (e.etat === "repos") {
    if (d < T.aggro && voit(e.x, e.y - 6, j.x, j.y - 6)) {
      e.etat = "chasse";
      texte(e.x, e.y - 44, "!", 0xff3a3aff, true);
    }
    e.phase += dt * 0.5;
    return;
  }
  if (e.etat === "retour") {
    const rx = e.ox - e.x, ry = e.oy - e.y, rd = Math.hypot(rx, ry);
    if (rd < 4) { e.etat = "repos"; e.hp = e.hpMax; return; }
    marcheVers(e, rx / rd, ry / rd, T.vit * 1.3, dt);
    if (!j.mort && d < T.aggro * 0.6) e.etat = "chasse";
    return;
  }
  // chasse
  if (Math.hypot(e.x - e.ox, e.y - e.oy) > 420) { e.etat = "retour"; return; }
  if (T.vol) return majCrane(e, dt, j, dx, dy, d);
  const portee = T.attaques[0].portee;
  if (d < portee * 0.85 && e.cd <= 0) {
    const possibles = T.attaques.filter((a) => d < a.portee * 0.9);
    const a = possibles[Math.floor(Math.random() * possibles.length)] || T.attaques[0];
    e.face = { x: dx / d, y: dy / d };
    e.action = { type: "attaque", a, t: a.mod.act.poses[0][0], fxLance: false };
    return;
  }
  if (T.teleporte && e.cd <= 0 && d > 70 && d < 200 && Math.random() < dt * 0.8) {
    // le faucheur reapparait derriere le joueur
    const bx = j.x - j.face.x * 40, by = j.y - j.face.y * 30;
    if (estSol(bx, by)) {
      fx("blinkOut", { x: e.x, y: e.y, palette: COULEURS.ombre });
      e.x = bx; e.y = by;
      fx("blinkIn", { x: e.x, y: e.y, palette: COULEURS.ombre });
      e.cd = 0.25;
      son.blink();
      return;
    }
  }
  // tourne autour quand il attend son cooldown
  let mx = dx / d, my = dy / d;
  if (d < portee * 1.4 && e.cd > 0) {
    const s = Math.sin(e.t * 0.7 + e.ox) > 0 ? 1 : -1;
    mx = -dy / d * s * 0.8 - (dx / d) * 0.2;
    my = dx / d * s * 0.8 - (dy / d) * 0.2;
  }
  marcheVers(e, mx, my, T.vit * (d < portee * 1.4 && e.cd > 0 ? 0.55 : 1), dt);
  e.face = { x: dx / d, y: dy / d };
}

function marcheVers(e, ux, uy, v, dt) {
  deplace(e, ux * v * dt, uy * v * dt);
  e.face = { x: ux, y: uy };
  e.phase += dt * 10 * (v / 50);
  e.marche = 0.15;
}

function majCrane(e, dt, j, dx, dy, d) {
  e.face = { x: dx / d, y: dy / d };
  const ideal = 110;
  const s = Math.sin(e.t * 0.6 + e.ox) > 0 ? 1 : -1;
  let mx = (dx / d) * (d > ideal ? 1 : -0.8) - (dy / d) * s * 0.6;
  let my = (dy / d) * (d > ideal ? 1 : -0.8) + (dx / d) * s * 0.6;
  const l = Math.hypot(mx, my) || 1;
  deplace(e, (mx / l) * e.T.vit * dt, (my / l) * e.T.vit * dt);
  if (e.cd <= 0 && d < 220 && voit(e.x, e.y, j.x, j.y)) {
    e.cd = 2.2 + Math.random();
    const ax = j.x - e.x, ay = j.y - 12 - (e.y - 22), al = Math.hypot(ax, ay);
    const p = {
      x: e.x, y: e.y - 22, vx: (ax / al) * 125, vy: (ay / al) * 125, vie: 2.4, ami: false, rayon: 6, dmg: 32,
      fx: fx("fireball", { x: e.x, y: e.y - 22, angle: Math.atan2(ay, ax), palette: COULEURS.arcane, light: 0.9 }),
    };
    p.fx.suit = p;
    jeu.projectiles.push(p);
    son.feu();
  }
}

function actionEnnemi(e, dt, j) {
  const A = e.action;
  if (A.type === "attaque") {
    const a = A.a;
    const t0 = A.t;
    A.t += dt * (a.vit || 1) * (e.rage ? 1.25 : 1);
    // suit le joueur pendant l'elan
    if (A.t < -0.18) {
      const dx = j.x - e.x, dy = j.y - e.y, d = Math.hypot(dx, dy) || 1;
      e.face = { x: dx / d, y: dy / d };
    }
    if (A.t < 0.12 && A.t > -0.1) deplace(e, e.face.x * (a.avance || 30) * dt, e.face.y * (a.avance || 30) * dt);
    if (t0 < 0 && A.t >= 0) {
      const flip = e.face.x < 0;
      const ang = (flip ? Math.atan2(-e.face.y, -e.face.x) : Math.atan2(e.face.y, e.face.x)) * 0.4;
      const k = e.T.echelle || 1;
      fx(a.fx, { x: e.x + e.face.x * (k - 1) * 14, y: e.y, flip, angle: ang, palette: a.pal, light: 0.8 });
      if (a.lourd) { son.lourd(); secoue(4); } else son.coup();
    }
    for (const h of a.mod.act.hits) {
      if (t0 < h.t && A.t >= h.t) {
        const zone = { type: "cone", x: e.x, y: e.y, r: a.portee, a: Math.atan2(e.face.y, e.face.x), arc: a.arc };
        if (dans(zone, j.x, j.y, j.rayon)) blesseJoueur(a.dmg / a.mod.act.hits.length, { kx: j.x - e.x, ky: j.y - e.y, pousse: a.lourd ? 18 : 8 });
        if (a.apres) a.apres(e);
      }
    }
    const fin = a.mod.act.poses[a.mod.act.poses.length - 1][0];
    if (A.t >= fin * (a.coupeFin || 0.8)) {
      e.action = null;
      if (e.suite) {
        e.action = e.suite();
        e.suite = null;
        return;
      }
      e.cd = (e.boss ? 0.5 : 0.9) + Math.random() * (e.boss ? 0.6 : 0.9);
    }
    return;
  }
  if (A.type === "anim") {
    A.t += dt;
    if (A.maj) A.maj(e, A, dt);
    if (A.t >= A.duree) {
      e.action = null;
      e.cd = A.cdApres ?? 0.6;
    }
  }
}

// ------------------------------------------------------------ boss

export function reveilleBoss(id) {
  const e = jeu.ennemis.find((x) => x.type === id && !x.mort);
  if (!e) return;
  e.etat = "combat";
  e.cd = 1.2;
  jeu.boss = e;
  musiqueBoss(true);
  son.boss();
  secoue(4);
}

function attaqueBoss(e, mod, nomFx, o = {}) {
  return { type: "attaque", a: { mod, fx: nomFx, ...o }, t: mod.act.poses[0][0] * (o.elan ?? 1) };
}

function majBoss(e, dt, j) {
  if (e.etat === "dort") return;
  if (e.action) return actionEnnemi(e, dt, j);
  if (j.mort) return;
  const dx = j.x - e.x, dy = j.y - e.y, d = Math.hypot(dx, dy) || 1;
  e.cd -= dt;
  e.face = { x: dx / d, y: dy / d };

  // passage en phase 2
  if (!e.phase2 && e.hp < e.hpMax * 0.5) {
    e.phase2 = true;
    return transformation(e);
  }

  if (e.cd > 0) {
    if (d > 60) marcheVers(e, dx / d, dy / d, e.T.vit * (e.rage ? 1.3 : 1), dt);
    else marcheVers(e, -dy / d * 0.6, dx / d * 0.6, e.T.vit * 0.5, dt);
    e.face = { x: dx / d, y: dy / d };
    return;
  }
  if (e.type === "varric") choixVarric(e, j, d);
  else choixMalkhar(e, j, d);
}

const r = (n) => Math.floor(Math.random() * n);

function choixVarric(e, j, d) {
  const c = r(10);
  if (d < 75 && c < 5) {
    e.action = attaqueBoss(e, MODS.heavyCleave, "heavyCleave", { dmg: 95, portee: 78, arc: 1.8, lourd: true, avance: 50, pal: COULEURS.or, vit: e.rage ? 1.15 : 0.9, apres: (b) => fx("groundSlam", { x: b.x + b.face.x * 50, y: b.y + b.face.y * 30, reach: 50 }) });
  } else if (d < 70 && c < 8) {
    e.action = attaqueBoss(e, MODS.spinSlash, "spinSlash", { dmg: 70, portee: 70, arc: 6.3, avance: 20, pal: COULEURS.or, vit: 0.85 });
  } else if (c < 7 || d > 160) {
    saut(e, j, 110, 60);
  } else {
    pics(e, j, 5, 60);
  }
}

function choixMalkhar(e, j, d) {
  const c = r(12);
  const P2 = e.phase2;
  if (d < 80 && c < 4) {
    // double coup de grande epee
    e.action = attaqueBoss(e, MODS.heavyCleave, "heavyCleave", {
      dmg: 110, portee: 82, arc: 1.9, lourd: true, avance: 60, pal: COULEURS.feu, vit: P2 ? 1.2 : 1, coupeFin: 0.5,
      apres: (b) => {
        fx("groundSlam", { x: b.x + b.face.x * 55, y: b.y + b.face.y * 32, reach: 60 });
        if (Math.random() < 0.6) b.suite = () => attaqueBoss(b, MODS.spinSlash, "spinSlash", { dmg: 80, portee: 74, arc: 6.3, avance: 30, pal: COULEURS.feu, vit: 1 });
      },
    });
  } else if (c < 6 && d > 70) {
    charge(e, j);
  } else if (c < 8) {
    piliers(e, j, P2 ? 6 : 4);
  } else if (P2 && c < 10) {
    if (Math.random() < 0.5) pluie(e, j); else mains(e, j);
  } else if (P2 && d < 120) {
    nova(e);
  } else {
    saut(e, j, 130, 70);
  }
}

function transformation(e) {
  e.invincible = true;
  e.action = {
    type: "anim", t: 0, duree: 2.6, cdApres: 0.4,
    maj: (b, A) => {
      if (A.t > 0.2 && !A.a) { A.a = 1; fx("implosion", { x: b.x, y: b.y - 40, palette: b.type === "varric" ? COULEURS.or : COULEURS.feu }); son.boss(); }
      if (A.t > 1.4 && !A.b) {
        A.b = 1;
        fx(b.type === "varric" ? "plasmaExplosion" : "darkExplosion", { x: b.x, y: b.y + 10, palette: b.type === "varric" ? COULEURS.or : COULEURS.feu });
        secoue(10);
        son.explosion();
        b.aura = fx(b.type === "varric" ? "burning" : "shadowFlames", { x: b.x, y: b.y, suit: b, palette: b.type === "varric" ? COULEURS.or : COULEURS.feu });
        b.aura.dy = b.type === "varric" ? -10 : 0;
        const j = jeu.joueur;
        if (dsol(j.x - b.x, j.y - b.y) < 70) blesseJoueur(60, { kx: j.x - b.x, ky: j.y - b.y, pousse: 30 });
      }
      if (A.t > 2.5) {
        b.invincible = false;
        b.rage = true;
      }
    },
  };
  texte(e.x, e.y - 100, e.type === "varric" ? "SA FUREUR S'EMBRASE" : "LES CENDRES S'EVEILLENT", 0xff4ab4ff, true);
}

function saut(e, j, dmg, rayon) {
  const tx = j.x, ty = j.y;
  const sx = e.x, sy = e.y;
  alerte({ x: tx, y: ty, r: rayon, duree: 1.0 });
  e.action = {
    type: "anim", t: 0, duree: 1.35, cdApres: 0.7,
    maj: (b, A) => {
      const u = Math.min(1, A.t / 1.0);
      b.x = sx + (tx - sx) * u;
      b.y = sy + (ty - sy) * u;
      b.saut = Math.sin(u * Math.PI) * 70;
      if (A.t >= 1.0 && !A.fait) {
        A.fait = true;
        b.saut = 0;
        fx("groundSlam", { x: b.x, y: b.y, reach: rayon + 20 });
        son.explosion();
        secoue(8);
        if (dsol(j.x - b.x, j.y - b.y) < rayon + j.rayon) blesseJoueur(dmg, { kx: j.x - b.x, ky: j.y - b.y, pousse: 26 });
      }
    },
  };
}

function pics(e, j, n, dmg) {
  const dx = j.x - e.x, dy = j.y - e.y, d = Math.hypot(dx, dy) || 1;
  e.action = { type: "anim", t: 0, duree: 0.9, cdApres: 1.0, maj: (b, A) => {} };
  e.poseSpe = "leve";
  for (let i = 0; i < n; i++) {
    const x = e.x + (dx / d) * (40 + i * 34), y = e.y + (dy / d) * (40 + i * 34);
    setTimeoutJeu(0.3 + i * 0.16, () => {
      alerte({ x, y, r: 24, duree: 0.5, fin: () => {
        fx("earthSpike", { x, y: y + 6, palette: e.rage ? COULEURS.or : undefined });
        setTimeoutJeu(0.34, () => {
          secoue(2);
          if (dsol(jeu.joueur.x - x, jeu.joueur.y - y) < 24 + 6) blesseJoueur(dmg, { kx: jeu.joueur.x - x, ky: jeu.joueur.y - y, pousse: 14 });
        });
      } });
    });
  }
}

function charge(e, j) {
  const dx = j.x - e.x, dy = j.y - e.y, d = Math.hypot(dx, dy) || 1;
  const ux = dx / d, uy = dy / d;
  const l = Math.min(220, d + 40);
  alerte({ type: "ligne", x: e.x, y: e.y, a: Math.atan2(uy, ux), l, w: 34, duree: 0.75 });
  e.face = { x: ux, y: uy };
  e.action = {
    type: "anim", t: 0, duree: 1.3, cdApres: 0.8,
    maj: (b, A, dt) => {
      if (A.t > 0.75 && A.t < 1.05) {
        if (!A.go) { A.go = 1; fx("thrust", { x: b.x, y: b.y, flip: ux < 0, palette: COULEURS.feu }); son.lourd(); }
        deplace(b, ux * (l / 0.3) * dt, uy * (l / 0.3) * dt);
        if (!A.touche && dsol(j.x - b.x, j.y - b.y) < 30) {
          A.touche = 1;
          blesseJoueur(90, { kx: j.x - b.x, ky: j.y - b.y, pousse: 30 });
        }
      }
    },
  };
  e.poseSpe = "charge";
}

function piliers(e, j, n) {
  e.action = { type: "anim", t: 0, duree: 1.1, cdApres: 0.9 };
  e.poseSpe = "leve";
  son.feu();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random(), rr = i === 0 ? 0 : 30 + Math.random() * 50;
    const x = j.x + Math.cos(a) * rr, y = j.y + Math.sin(a) * rr * 0.7;
    if (!estSol(x, y)) continue;
    setTimeoutJeu(i * 0.12, () => {
      alerte({ x, y, r: 20, duree: 0.55, couleur: 0xff2a60ff });
      fx("flamePillar", { x, y });
      let ticks = 0;
      for (let k = 0; k < 5; k++) {
        setTimeoutJeu(0.6 + k * 0.28, () => {
          if (ticks < 2 && dsol(jeu.joueur.x - x, jeu.joueur.y - y) < 22) { ticks++; blesseJoueur(38, {}); }
        });
      }
    });
  }
}

function pluie(e, j) {
  e.action = { type: "anim", t: 0, duree: 1.4, cdApres: 1.2 };
  e.poseSpe = "leve";
  texte(e.x, e.y - 100, "PLUIE DE CENDRES", 0xff4a8aff, true);
  for (let i = 0; i < 7; i++) {
    setTimeoutJeu(0.3 + i * 0.32, () => {
      const p = jeu.joueur;
      const x = p.x + (Math.random() - 0.5) * 140, y = p.y + (Math.random() - 0.5) * 90;
      if (!estSol(x, y)) return;
      alerte({ x, y, r: 40, duree: 1.0 });
      setTimeoutJeu(0.38, () => fx("meteor", { x, y }));
      setTimeoutJeu(1.0, () => {
        son.explosion();
        secoue(5);
        if (dsol(jeu.joueur.x - x, jeu.joueur.y - y) < 40 + 6) blesseJoueur(85, { kx: jeu.joueur.x - x, ky: jeu.joueur.y - y, pousse: 20 });
      });
    });
  }
}

function mains(e, j) {
  e.action = { type: "anim", t: 0, duree: 0.8, cdApres: 0.7 };
  e.poseSpe = "leve";
  const x = j.x, y = j.y;
  alerte({ x, y, r: 34, duree: 0.65, couleur: 0xffa02a8a });
  setTimeoutJeu(0.35, () => fx("graspingHands", { x, y: y + 4 }));
  setTimeoutJeu(0.66, () => {
    if (dsol(jeu.joueur.x - x, jeu.joueur.y - y) < 34 + 6) blesseJoueur(45, { racine: 1.3 });
  });
}

function nova(e) {
  e.action = { type: "anim", t: 0, duree: 1.6, cdApres: 0.8 };
  e.poseSpe = "leve";
  alerte({ x: e.x, y: e.y, r: 115, duree: 1.0, couleur: 0xffa02a8a });
  setTimeoutJeu(0.5, () => fx("darkExplosion", { x: e.x, y: e.y + 20, palette: COULEURS.feu }));
  setTimeoutJeu(1.02, () => {
    secoue(9);
    son.explosion();
    const p = jeu.joueur;
    if (dsol(p.x - e.x, p.y - e.y) < 115 + 6) blesseJoueur(120, { kx: p.x - e.x, ky: p.y - e.y, pousse: 34 });
  });
}

// ------------------------------------------------------------ projectiles

export function majProjectiles(dt) {
  const j = jeu.joueur;
  for (let i = jeu.projectiles.length - 1; i >= 0; i--) {
    const p = jeu.projectiles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vie -= dt;
    let fin = p.vie <= 0 || !estSol(p.x, p.y + 14);
    if (p.ami) {
      for (const e of jeu.ennemis) {
        if (e.mort) continue;
        const hy = e.T.vol ? e.y - 22 : e.y - (e.boss ? 30 : 14);
        if (Math.hypot(p.x - e.x, p.y - hy) < p.rayon + e.rayon + (e.boss ? 12 : 4)) {
          fin = true;
          break;
        }
      }
      if (fin) {
        fx("plasmaExplosion", { x: p.x, y: p.y + 14, palette: COULEURS.feu, light: 0.9 });
        son.explosion();
        secoue(2);
        for (const e of jeu.ennemis) {
          if (!e.mort && dsol(e.x - p.x, e.y - (p.y + 14)) < 30 + e.rayon) blesse(e, p.dmg, { kx: p.vx, ky: p.vy, brule: 3 });
        }
      }
    } else if (!fin && Math.hypot(p.x - j.x, p.y - (j.y - 12)) < p.rayon + 6) {
      if (blesseJoueur(p.dmg, { kx: p.vx, ky: p.vy })) fin = true;
    }
    if (fin) {
      if (!p.ami) fx("hitSpark", { x: p.x, y: p.y, palette: COULEURS.arcane });
      p.fx.stop();
      p.fx.suit = null;
      jeu.projectiles.splice(i, 1);
    }
  }
}

// ------------------------------------------------------------ dessin

function poseEnnemi(e) {
  const base = e.T.arme || ARMES.epee;
  const yaw = lacet(e.face.x, e.face.y);
  let p;
  const A = e.action;
  if (e.mort) p = mort(base, e.tMort);
  else if (e.chancelle > 0) p = chancelle(base, e.t);
  else if (A && A.type === "attaque") p = poseAttaque(A.a.mod, A.t, base);
  else if (A && A.type === "anim") {
    if (e.saut > 0) p = roulade(base, A.t);
    else if (e.poseSpe === "charge") p = A.t < 0.75 ? { ...base, crouch: 8, lean: 6, fx: 4, fy: -24, sa: -0.2, ffx: 10, fbx: -10 } : { ...base, crouch: 4, lean: 10, fx: 20, fy: -22, sa: 0, ffx: 13, fbx: -12, ghost: 1 };
    else p = bras_leves(base);
  } else if (e.etat === "repos" || e.etat === "dort") p = respire(base, e.t);
  else p = marche(base, e.phase);
  return { ...p, yaw: (p.yaw || 0) + yaw };
}

export function dessineEnnemi(frame, e) {
  if (e.T.vol) {
    const a = e.mort ? Math.max(0, 1 - e.tMort * 2) : 1;
    if (a > 0) e.sprite.draw(frame);
    return;
  }
  const k = e.T.echelle || 1;
  let a = 1;
  if (e.mort) a = Math.max(0, 1 - Math.max(0, e.tMort - 0.6) * 1.5);
  if (a <= 0) return;
  const pose = poseEnnemi(e);
  let teinte = 0;
  if (e.flash > 0) teinte = teinteBlanc();
  else if (e.gele > 0 && Math.floor(e.t * 8) % 3 === 0) teinte = 0xffffe0a8;
  dessinePerso(frame, pose, e.x, e.y - (e.saut || 0), { flip: e.face.x < 0, pal: e.T.pal, echelle: k, teinte, a });
}

export function ombreEnnemi(frame, e) {
  if (e.mort && e.tMort > 1.2) return;
  const k = e.T.echelle || 1;
  const s = e.saut ? Math.max(0.4, 1 - e.saut / 100) : 1;
  ombre(frame, e.x, e.y, (e.T.vol ? 6 : 9) * k * s, 3 * k * s);
}

export function hauteur(e) {
  if (e.T.vol) return 40;
  return (e.T.echelle || 1) * 40;
}
