import { createFrame, clearFrame, createFx, composite, painterFor, hex } from "../lib/pixelfx/core/index.js";
import { jeu, dans, dsol, secoue, texte, majAlertes, sauvegarde, charge, efface } from "./etat.js";
import { MODS, COULEURS, fx, majEffets, dessineEffets, viderEffets } from "./fx.js";
import { genereMonde, copieFond, decors, blitSprite, lumieres, graces, portes, coffres, spriteCoffre, zoneA, zoneParId, LARG, HAUT } from "./monde.js";
import { initInput, finFrame, souris, appuye, chargeNoms } from "./input.js";
import { creeJoueur, majJoueur, dessineJoueur, ombreJoueur, remplit, majMinuteurs, videMinuteurs, niveau, hpMax } from "./joueur.js";
import { peuple, majEnnemis, majProjectiles, dessineEnnemi, ombreEnnemi, hauteur, reveilleBoss } from "./ennemis.js";
import { initHud, majHud, message, bandeau, invite, menuRepos, fermeRepos, majNomsTouches, resetBrume } from "./hud.js";
import { initSon, son, musiqueBoss, basculeMuet } from "./son.js";

const canvas = document.getElementById("ecran");
const ctx = canvas.getContext("2d");
let W = 480, H = 270, frame, img, fond;

function taille() {
  const k = Math.max(1, Math.floor(Math.min(innerWidth / 420, innerHeight / 240)));
  W = Math.ceil(innerWidth / k);
  H = Math.ceil(innerHeight / k);
  canvas.width = W;
  canvas.height = H;
  canvas.style.width = W * k + "px";
  canvas.style.height = H * k + "px";
  frame = createFrame(W, H);
  img = new ImageData(W, H);
  fond = new Uint32Array(W * H);
}

// ------------------------------------------------ ambiance
const ambiance = [];
const cendres = [];

function prepareAmbiance() {
  for (const l of lumieres) {
    if (l.type === "brasero") ambiance.push(createFx(MODS.brazier, { x: l.bx, y: l.by + 4, light: 0.9 }));
  }
  for (const g of graces) {
    g.cercle = createFx(MODS.runeCircle, { x: g.x, y: g.y + 4, palette: COULEURS.or, light: 0.6 });
    ambiance.push(g.cercle);
  }
  const chauves = [["bois", 4], ["crypte", 3], ["trone", 2]];
  for (const [z, n] of chauves) {
    const Z = zoneParId(z);
    for (let i = 0; i < n; i++) {
      const b = createFx(MODS.bat, { x: Z.x, y: Z.y, seed: i + 3 });
      b.vol = { cx: Z.x, cy: Z.y - 40, r: 60 + i * 30, v: 0.4 + i * 0.13, p: i * 2 };
      ambiance.push(b);
    }
  }
  for (let i = 0; i < 110; i++) cendres.push({ x: Math.random() * 800, y: Math.random() * 500, v: 6 + Math.random() * 14, s: Math.random() * 6, braise: Math.random() < 0.18 });
}

function majAmbiance(dt) {
  const cx = jeu.cam.x + W / 2, cy = jeu.cam.y + H / 2;
  for (const a of ambiance) {
    if (a.vol) {
      a.vol.p += dt * a.vol.v;
      const nx = a.vol.cx + Math.cos(a.vol.p) * a.vol.r, ny = a.vol.cy + Math.sin(a.vol.p * 1.3) * a.vol.r * 0.5;
      a.options.flip = nx < a.options.x;
      a.options.x = nx;
      a.options.y = ny;
    }
    if (Math.abs(a.options.x - cx) < W && Math.abs(a.options.y - cy) < H) a.update(dt);
  }
  for (const c of cendres) {
    c.y += c.v * dt;
    c.x += (Math.sin(jeu.t * 0.7 + c.s) * 6 + 5) * dt;
  }
}

// ------------------------------------------------ demarrage

function nouvellePartie(s) {
  jeu.sauve = {
    grace: "chapelle", graces: ["chapelle"], zones: [], bossMorts: [], coffres: [], ultime: false, fiolesMax: 4, bonusFp: 0, morts: 0, temps: 0,
    ...(s || {}),
  };
  const g = graces.find((x) => x.id === jeu.sauve.grace) || graces[0];
  jeu.joueur = creeJoueur(g.x + 14, g.y + 18, s ? s.stats : null);
  jeu.joueur.runes = s ? s.runes || 0 : 0;
  jeu.tache = null;
  if (s && s.tache) poseTache(s.tache.x, s.tache.y, s.tache.runes);
  for (const c of coffres) c.ouvert = jeu.sauve.coffres.includes(coffres.indexOf(c));
  majPortes();
  resetMonde();
  remplit(jeu.joueur);
  jeu.mode = "jeu";
  jeu.zoneActuelle = null;
  resetBrume();
  document.getElementById("titre").hidden = true;
  document.body.classList.add("enjeu");
  if (!s) {
    setTimeout(() => message("TERRES CENDRÉES", "Clic droit pour marcher · Clic gauche pour frapper", "intro"), 400);
  }
}

function resetMonde() {
  peuple();
  jeu.projectiles = [];
  jeu.alertes = [];
  jeu.textes = [];
  jeu.boss = null;
  viderEffets();
  videMinuteurs();
  musiqueBoss(false);
  if (jeu.tache) jeu.tache.fx = fx("lootBeam", { x: jeu.tache.x, y: jeu.tache.y, palette: COULEURS.sang });
}

function majPortes() {
  for (const p of portes) {
    if (p.type === "sceau") p.fermee = !jeu.sauve.bossMorts.includes("varric");
    else p.fermee = !jeu.sauve.bossMorts.includes(p.vers === "cour" ? "varric" : "malkhar");
  }
}

function poseTache(x, y, runes) {
  jeu.tache = { x, y, runes };
}

jeu.surBossMort = (e) => {
  majPortes();
  if (e.type === "varric") {
    jeu.sauve.ultime = true;
    message("ENNEMI ABATTU", "Nouveau sort appris : Chute d'Étoile", "victoire");
    son.victoire();
  } else {
    son.victoire();
    setTimeout(() => victoire(), 3500);
    message("SEIGNEUR VAINCU", "Les cendres retombent enfin", "victoire");
  }
  sauvegarde();
};

function victoire() {
  jeu.mode = "fin";
  const s = jeu.sauve;
  const m = Math.floor(s.temps / 60), sec = Math.floor(s.temps % 60);
  const el = document.getElementById("fin");
  el.querySelector(".resume").textContent = `Niveau ${niveau(jeu.joueur)} · ${s.morts} mort${s.morts > 1 ? "s" : ""} · ${m} min ${String(sec).padStart(2, "0")} s`;
  el.hidden = false;
}

// ------------------------------------------------ logique

let gracePres = null, mortTimer = 0;

function maj(dt) {
  if (jeu.mode === "titre") {
    jeu.t += dt;
    jeu.cam.x = 150 + Math.sin(jeu.t * 0.05) * 120;
    jeu.cam.y = 1360 + Math.cos(jeu.t * 0.04) * 60;
    majAmbiance(dt);
    return;
  }
  if (jeu.mode !== "jeu") {
    majAmbiance(dt * 0.5);
    return;
  }
  const j = jeu.joueur;
  jeu.sourisMonde = { x: jeu.cam.x + souris.x, y: jeu.cam.y + souris.y };
  if (jeu.gel > 0) {
    jeu.gel -= dt;
    return;
  }
  jeu.t += dt;
  jeu.sauve.temps += dt;
  majJoueur(j, dt);
  majEnnemis(dt);
  majProjectiles(dt);
  majAlertes(dt);
  majMinuteurs(dt);
  majEffets(dt);
  majAmbiance(dt);
  for (const t of jeu.textes) t.t += dt;
  jeu.textes = jeu.textes.filter((t) => t.t < 1.1);
  if (jeu.marqueur) {
    jeu.marqueur.t += dt;
    if (jeu.marqueur.t > 0.4) jeu.marqueur = null;
  }
  // camera avec un peu d'avance vers la souris
  const vx = j.x + (souris.x - W / 2) * 0.12 - W / 2, vy = j.y - 14 + (souris.y - H / 2) * 0.12 - H / 2;
  jeu.cam.x += (vx - jeu.cam.x) * Math.min(1, dt * 8);
  jeu.cam.y += (vy - jeu.cam.y) * Math.min(1, dt * 8);
  jeu.secousse = Math.max(0, jeu.secousse - dt * 20);

  if (j.mort) return gereMort(dt);
  interactions(j);
}

function gereMort(dt) {
  mortTimer += dt;
  if (mortTimer > 0.6 && !jeu.mortAffichee) {
    jeu.mortAffichee = true;
    message("VOUS AVEZ PÉRI", "", "mort");
    son.mort();
    musiqueBoss(false);
  }
  if (mortTimer > 3.6) {
    const j = jeu.joueur;
    jeu.sauve.morts++;
    if (jeu.tache && jeu.tache.fx) jeu.tache.fx.stop();
    jeu.tache = j.runes > 0 ? { x: j.x, y: j.y, runes: j.runes } : null;
    j.runes = 0;
    respawn();
  }
}

function respawn() {
  const j = jeu.joueur;
  const g = graces.find((x) => x.id === jeu.sauve.grace);
  j.x = g.x + 14;
  j.y = g.y + 18;
  j.mort = false;
  j.action = null;
  j.cible = null;
  j.racine = 0;
  j.invul = 1;
  remplit(j);
  mortTimer = 0;
  jeu.mortAffichee = false;
  resetMonde();
  jeu.cam.x = j.x - W / 2;
  jeu.cam.y = j.y - H / 2;
  fx("holyPillar", { x: j.x, y: j.y, palette: COULEURS.or, light: 0.6 });
  sauvegarde();
}

function interactions(j) {
  let txt = null, act = null;
  // zones
  const z = zoneA(j.x, j.y);
  if (z && z !== jeu.zoneActuelle) {
    jeu.zoneActuelle = z;
    if (!jeu.sauve.zones.includes(z.id)) {
      jeu.sauve.zones.push(z.id);
      bandeau(z.nom);
    }
  }
  // graces
  gracePres = null;
  for (const g of graces) {
    const d = Math.hypot(j.x - g.x, j.y - g.y);
    if (d < 70 && !jeu.sauve.graces.includes(g.id)) {
      jeu.sauve.graces.push(g.id);
      message("GRÂCE DÉCOUVERTE", g.nom, "grace");
      fx("holyPillar", { x: g.x, y: g.y, palette: COULEURS.or });
      son.grace();
    }
    if (d < 30 && !jeu.boss) {
      gracePres = g;
      txt = "Se reposer";
      act = () => repos(g);
    }
  }
  // coffres
  for (const c of coffres) {
    if (c.ouvert || Math.hypot(j.x - c.x, j.y - c.y) > 26) continue;
    txt = "Ouvrir le coffre";
    act = () => ouvre(c);
  }
  // brumes
  for (const p of portes) {
    if (!p.fermee) continue;
    const d = Math.hypot(j.x - p.x, j.y - p.y), cote = (j.x - p.x) * p.ux + (j.y - p.y) * p.uy;
    if (d > 60) continue;
    if (p.type === "sceau") {
      txt = "Scellé par la volonté de Ser Varric";
      act = () => son.vide();
    } else if (cote < 0) {
      txt = "Traverser la brume";
      act = () => traverse(p);
    }
  }
  // tache de sang
  if (jeu.tache && Math.hypot(j.x - jeu.tache.x, j.y - jeu.tache.y) < 16) {
    j.runes += jeu.tache.runes;
    texte(j.x, j.y - 46, "+" + jeu.tache.runes, 0xff4ad8ff, true);
    fx("collectBurst", { x: jeu.tache.x, y: jeu.tache.y - 10, palette: COULEURS.or });
    son.runes();
    if (jeu.tache.fx) jeu.tache.fx.stop();
    jeu.tache = null;
  }
  invite(txt);
  if (act && appuye("KeyF")) act();
}

function repos(g) {
  const j = jeu.joueur;
  jeu.sauve.grace = g.id;
  remplit(j);
  resetMonde();
  son.grace();
  fx("heal", { x: j.x, y: j.y, suit: j, palette: COULEURS.or });
  sauvegarde();
  jeu.mode = "repos";
  invite(null);
  menuRepos(
    g,
    (dest) => {
      fermeRepos();
      jeu.mode = "jeu";
      fx("blinkOut", { x: j.x, y: j.y, palette: COULEURS.or });
      j.x = dest.x + 14;
      j.y = dest.y + 18;
      jeu.sauve.grace = dest.id;
      jeu.cam.x = j.x - W / 2;
      jeu.cam.y = j.y - H / 2;
      fx("blinkIn", { x: j.x, y: j.y, palette: COULEURS.or });
      sauvegarde();
    },
    () => {
      fermeRepos();
      jeu.mode = "jeu";
      sauvegarde();
    },
    () => {
      remplit(j);
      fx("levelUp", { x: j.x, y: j.y, palette: COULEURS.or });
      son.grace();
      sauvegarde();
    },
  );
}

function ouvre(c) {
  c.ouvert = true;
  jeu.sauve.coffres.push(coffres.indexOf(c));
  fx("chestOpen", { x: c.x, y: c.y + 4 });
  const j = jeu.joueur;
  setTimeout(() => {
    if (c.contenu === "graine") {
      jeu.sauve.fiolesMax++;
      j.fioles++;
      message("GRAINE DORÉE", "Fioles de larmes : " + jeu.sauve.fiolesMax, "grace");
    } else if (c.contenu === "larme") {
      jeu.sauve.bonusFp += 30;
      j.fp += 30;
      message("LARME D'ESPRIT", "+30 PC maximum", "grace");
    } else {
      j.runes += 800;
      message("RUNES ANCIENNES", "+800 runes", "grace");
    }
    son.runes();
    sauvegarde();
  }, 900);
}

function traverse(p) {
  const j = jeu.joueur;
  fx("blinkOut", { x: j.x, y: j.y, palette: COULEURS.or });
  j.x = p.x + p.ux * 30;
  j.y = p.y + p.uy * 30;
  j.cible = null;
  fx("blinkIn", { x: j.x, y: j.y, palette: COULEURS.or });
  son.blink();
  const boss = p.vers === "cour" ? "varric" : "malkhar";
  setTimeout(() => reveilleBoss(boss), 600);
}

// ------------------------------------------------ dessin

const ORANGE = hex("#ffb060"), BLEU = hex("#58b4ec");

function dessine() {
  const sx = (Math.random() - 0.5) * jeu.secousse, sy = (Math.random() - 0.5) * jeu.secousse;
  const cx = Math.round(jeu.cam.x + sx), cy = Math.round(jeu.cam.y + sy);
  frame.ox = cx;
  frame.oy = cy;
  copieFond(fond, cx, cy, W, H);
  clearFrame(frame);
  const p = painterFor(frame);

  // alertes au sol
  for (const a of jeu.alertes) dessineAlerte(p, a);
  // ambiance (braseros, graces)
  for (const a of ambiance) if (!a.vol) a.draw(frame);
  painterFor(frame);
  for (const g of graces) {
    const on = jeu.sauve.graces.includes(g.id);
    p.reset();
    p.glow(g.x, g.y - 10, on ? 26 : 12, hex("#ffd84a"), on ? 0.5 : 0.2);
    for (let i = 0; i < 6; i++) {
      const t = jeu.t * 0.8 + i * 1.3, h = (t % 1) * 30;
      p.dot(g.x + Math.sin(t * 3 + i) * 5, g.y - h, hex("#ffe89a"), 1 - (t % 1));
    }
    p.rect(g.x - 1, g.y - 12, 2, 10, hex("#ffd84a"), 0.9);
    p.rect(g.x - 4, g.y - 9, 8, 2, hex("#ffd84a"), 0.9);
  }
  if (jeu.mode !== "titre") {
    if (jeu.tache && jeu.tache.fx) jeu.tache.fx.options.x = jeu.tache.x;
    dessineEffets(frame, "back");
    // ombres puis personnages et decors tries en profondeur
    const liste = [];
    for (const d of decors) if (Math.abs(d.x - cx - W / 2) < W / 2 + 40 && d.y > cy - 10 && d.y < cy + H + 90) liste.push(d);
    for (const c of coffres) if (!c.ouvert) liste.push({ type: "coffre", x: c.x, y: c.y });
    for (const e of jeu.ennemis) {
      if (Math.abs(e.x - cx - W / 2) > W / 2 + 80 || Math.abs(e.y - cy - H / 2) > H / 2 + 100) continue;
      ombreEnnemi(frame, e);
      liste.push({ type: "ennemi", e, y: e.y, x: e.x });
    }
    const j = jeu.joueur;
    ombreJoueur(frame, j);
    liste.push({ type: "joueur", y: j.y, x: j.x });
    liste.sort((a, b) => a.y - b.y);
    for (const o of liste) {
      if (o.type === "ennemi") dessineEnnemi(frame, o.e);
      else if (o.type === "joueur") dessineJoueur(frame, j);
      else if (o.type === "coffre") blitSprite(frame, spriteCoffre(), o.x, o.y + 6);
      else blitSprite(frame, o.spr, o.x, o.y);
    }
    dessineEffets(frame, "front");
    dessinePortes(p);
    p.reset();
    p.glow(j.x, j.y - 14, 60, ORANGE, 0.12);
    barres(p);
    dessineTextes(p);
    if (jeu.marqueur) {
      const m = jeu.marqueur, r = 6 - m.t * 10;
      if (r > 1) p.ring(m.x, m.y, r, 1, hex("#6cf08a"));
    }
  } else {
    for (const d of decors) if (Math.abs(d.x - cx - W / 2) < W / 2 + 40 && d.y > cy - 10 && d.y < cy + H + 90) blitSprite(frame, d.spr, d.x, d.y);
  }
  for (const a of ambiance) if (a.vol) a.draw(frame);
  dessineCendres(p, cx, cy);
  composite(frame, img.data, fond);
  ctx.putImageData(img, 0, 0);
}

function dessineAlerte(p, a) {
  p.reset();
  const u = Math.min(1, a.t / a.duree);
  const c = a.couleur, ami = a.ami;
  const R = a.type === "ligne" ? a.l + 10 : a.r + 2;
  const x0 = Math.floor(a.x - R), x1 = Math.ceil(a.x + R), y0 = Math.floor(a.y - R), y1 = Math.ceil(a.y + R);
  const bord = ami ? hex("#8ad0ff") : hex("#ff5a4a"), fond = ami ? hex("#2a6ad0") : hex("#c01818");
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      if (!dans(a, x, y)) continue;
      let interieur = false;
      if (a.type === "cercle") {
        const d = dsol(x - a.x, y - a.y);
        if (d > a.r - 1.6) { p.put(x, y, bord, 0.9); continue; }
        interieur = d < a.r * u;
      } else if (a.type === "ligne") {
        const l = (x - a.x) * Math.cos(a.a) + (y - a.y) * Math.sin(a.a);
        interieur = l < a.l * u;
      } else interieur = true;
      p.put(x, y, interieur ? bord : fond, interieur ? 0.42 : 0.22);
    }
}

function dessinePortes(p) {
  for (const g of portes) {
    if (!g.fermee) continue;
    p.reset();
    const n = Math.ceil(Math.hypot(g.bx - g.ax, g.by - g.ay));
    const sceau = g.type === "sceau";
    const c1 = hex(sceau ? "#ff4a2a" : "#fff0c0"), c2 = hex(sceau ? "#a01810" : "#d8b36a");
    for (let i = 0; i < n; i++) {
      const u = i / n, x = g.ax + (g.bx - g.ax) * u, y = g.ay + (g.by - g.ay) * u;
      const h = 34 + Math.sin(u * 20 + jeu.t * 2) * 6 + Math.sin(u * 7 - jeu.t * 3) * 4;
      for (let k = 0; k < h; k++) {
        const a = (1 - k / h) * (0.35 + 0.25 * Math.sin(u * 40 + k * 0.2 + jeu.t * 4));
        if (a > 0.05) p.put(Math.round(x), Math.round(y - k), k % 3 ? c2 : c1, a);
      }
      if (i % 3 === 0) p.light(x, y - 10, c2, 0.12);
    }
  }
}

function barres(p) {
  for (const e of jeu.ennemis) {
    if (e.mort || e.boss || (e.barre <= 0 && e.hp >= e.hpMax)) continue;
    const y = e.y - hauteur(e) - 4, w = 20;
    p.rect(e.x - w / 2 - 1, y - 1, w + 2, 4, hex("#0b0a10"));
    p.rect(e.x - w / 2, y, w * (e.hp / e.hpMax), 2, hex("#d83a3a"));
  }
  const j = jeu.joueur;
  if (j.mort) return;
  const y = j.y - 46, w = 26;
  p.rect(j.x - w / 2 - 1, y - 1, w + 2, 5, hex("#0b0a10"));
  p.rect(j.x - w / 2, y, w * (j.hp / hpMax(j)), 3, hex("#4ae070"));
  for (let k = 1; k < 6; k++) p.rect(j.x - w / 2 + (w * k) / 6, y, 1, 3, hex("#0b0a10"));
  p.rect(j.x - w / 2 - 8, y - 2, 7, 7, hex("#0b0a10"));
  p.text(String(niveau(j)), j.x - w / 2 - 4.5, y - 1, hex("#ffd84a"), { align: "center" });
}

function dessineTextes(p) {
  for (const t of jeu.textes) {
    p.reset();
    const u = t.t / 1.1;
    const y = t.y - u * 22 - (t.gros ? Math.sin(Math.min(1, u * 4) * Math.PI) * 4 : 0);
    p.text(t.s, t.x + t.vx * u, y, t.c, { font: t.gros ? "big" : "mini", align: "center", outline: hex("#0b0a10"), a: u > 0.7 ? (1 - u) / 0.3 : 1 });
  }
}

function dessineCendres(p, cx, cy) {
  p.reset();
  for (const c of cendres) {
    const x = cx + (((c.x - cx * 0.3) % W) + W) % W, y = cy + (((c.y - cy * 0.3) % H) + H) % H;
    if (c.braise) {
      p.put(Math.round(x), Math.round(y), hex("#ff8a3a"));
      p.light(x, y, hex("#ff6a2a"), 0.4);
    } else p.put(Math.round(x), Math.round(y), hex("#8a7a80"), 0.7);
  }
}

// ------------------------------------------------ boucle

let avant = performance.now();
function boucle(t) {
  const dt = Math.min(1 / 30, (t - avant) / 1000);
  avant = t;
  maj(dt);
  dessine();
  if (jeu.mode === "jeu" || jeu.mode === "repos") majHud();
  if (jeu.mode === "jeu" && appuye("Escape")) pause(true);
  else if (jeu.mode === "pause" && appuye("Escape")) pause(false);
  finFrame();
  requestAnimationFrame(boucle);
}

function pause(on) {
  jeu.mode = on ? "pause" : "jeu";
  document.getElementById("pause").hidden = !on;
}

// ------------------------------------------------ init

function demarre() {
  taille();
  addEventListener("resize", taille);
  initInput(canvas);
  genereMonde();
  prepareAmbiance();
  initHud();
  chargeNoms().then(majNomsTouches);
  const s = charge();
  const cont = document.getElementById("continuer");
  cont.hidden = !s;
  cont.onclick = () => { initSon(); nouvellePartie(charge()); };
  document.getElementById("nouvelle").onclick = () => {
    initSon();
    efface();
    nouvellePartie(null);
  };
  document.getElementById("reprendre").onclick = () => pause(false);
  document.getElementById("son").onclick = (e) => {
    initSon();
    e.target.textContent = basculeMuet() ? "Activer le son" : "Couper le son";
  };
  document.getElementById("rejouer").onclick = () => {
    document.getElementById("fin").hidden = true;
    efface();
    nouvellePartie(null);
  };
  document.getElementById("chargement").hidden = true;
  document.getElementById("titre").hidden = false;
  requestAnimationFrame(boucle);
}

setTimeout(demarre, 30);
