export const jeu = {
  t: 0,
  mode: "titre",
  cam: { x: 0, y: 0 },
  secousse: 0,
  gel: 0,
  joueur: null,
  ennemis: [],
  projectiles: [],
  alertes: [],
  textes: [],
  boss: null,
  tache: null,
  zoneActuelle: null,
  marqueur: null,
  // progression sauvegardee
  sauve: {
    grace: "chapelle",
    graces: ["chapelle"],
    zones: [],
    bossMorts: [],
    coffres: [],
    ultime: false,
    fiolesMax: 4,
    bonusFp: 0,
    morts: 0,
    temps: 0,
  },
};

// distance au sol : le sol est vu un peu de biais, donc on ecrase l'axe vertical
export function dsol(dx, dy) {
  return Math.hypot(dx, dy * 1.6);
}

export function secoue(a) {
  jeu.secousse = Math.max(jeu.secousse, a);
}

export function fige(t) {
  jeu.gel = Math.max(jeu.gel, t);
}

export function texte(x, y, s, couleur, gros = false) {
  jeu.textes.push({ x, y, s: String(s), c: couleur, t: 0, gros, vx: (Math.random() - 0.5) * 20 });
}

// zone d'alerte au sol facon moba : se remplit puis declenche
export function alerte(o) {
  const a = { type: "cercle", r: 30, duree: 1, t: 0, couleur: 0xff2a2ae0, ...o };
  jeu.alertes.push(a);
  return a;
}

export function majAlertes(dt) {
  for (let i = jeu.alertes.length - 1; i >= 0; i--) {
    const a = jeu.alertes[i];
    a.t += dt;
    if (a.suit) {
      a.x = a.suit.x;
      a.y = a.suit.y;
    }
    if (a.t >= a.duree) {
      jeu.alertes.splice(i, 1);
      if (a.fin) a.fin(a);
    }
  }
}

// est-ce qu'un point est dans la zone (cercle, cone, ligne)
export function dans(a, x, y, marge = 0) {
  const dx = x - a.x, dy = y - a.y;
  if (a.type === "cercle") return dsol(dx, dy) < a.r + marge;
  if (a.type === "anneau") {
    const d = dsol(dx, dy);
    return d < a.r + marge && d > a.r2 - marge;
  }
  if (a.type === "cone") {
    if (dsol(dx, dy) > a.r + marge) return false;
    let da = Math.atan2(dy, dx) - a.a;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    return Math.abs(da) < a.arc / 2 || dsol(dx, dy) < 8;
  }
  if (a.type === "ligne") {
    const ux = Math.cos(a.a), uy = Math.sin(a.a);
    const l = dx * ux + dy * uy, p = -dx * uy + dy * ux;
    return l > -6 && l < a.l && Math.abs(p) < a.w / 2 + marge;
  }
  return false;
}

export function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

const CLE = "terres-cendrees-v1";

export function sauvegarde() {
  const j = jeu.joueur;
  if (!j) return;
  const s = { ...jeu.sauve, stats: j.stats, runes: j.runes, tache: jeu.tache ? { x: jeu.tache.x, y: jeu.tache.y, runes: jeu.tache.runes } : null };
  try {
    localStorage.setItem(CLE, JSON.stringify(s));
  } catch (e) {
    // stockage indisponible
  }
}

export function charge() {
  try {
    const s = JSON.parse(localStorage.getItem(CLE));
    return s && s.stats ? s : null;
  } catch (e) {
    return null;
  }
}

export function efface() {
  try {
    localStorage.removeItem(CLE);
  } catch (e) {
    // rien
  }
}
