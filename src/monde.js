import { fbm, noise2, rand, Rng, hex, createFrame, painterFor } from "../lib/pixelfx/core/index.js";

export const LARG = 2400, HAUT = 1760, CASE = 8;
export const GW = LARG / CASE, GH = HAUT / CASE;

export const ZONES = [
  { id: "chapelle", nom: "Chapelle de l'Aube Morte", x: 260, y: 1500, r: 125, sol: "dalle", amb: 0.62 },
  { id: "champ", nom: "Champ des Cendres", x: 640, y: 1170, r: 205, sol: "cendre", amb: 0.6 },
  { id: "ruines", nom: "Ruines de Velmor", x: 330, y: 690, r: 165, sol: "dalle", amb: 0.55 },
  { id: "bois", nom: "Bois des Pendus", x: 1170, y: 1340, r: 185, sol: "herbe", amb: 0.48 },
  { id: "crypte", nom: "Crypte Engloutie", x: 1020, y: 650, r: 150, sol: "dalle", amb: 0.42 },
  { id: "cour", nom: "Cour du Serment", x: 1640, y: 1130, r: 165, sol: "dalle", amb: 0.55 },
  { id: "porte", nom: "Porte de Cendre", x: 1720, y: 720, r: 95, sol: "dalle", amb: 0.6 },
  { id: "trone", nom: "Trône Cendré", x: 1780, y: 300, r: 225, sol: "marbre", amb: 0.5 },
];
const Z = Object.fromEntries(ZONES.map((z) => [z.id, z]));

export const COULOIRS = [
  ["chapelle", "champ"], ["champ", "ruines"], ["champ", "bois"], ["champ", "crypte"],
  ["ruines", "crypte"], ["bois", "cour"], ["cour", "porte"], ["porte", "trone"],
];

export const sol = new Uint8Array(GW * GH);
export const bg = new Uint32Array(LARG * HAUT);
export const decors = [];
export const obstacles = [];
export const lumieres = [];
export const portes = [];
export const graces = [];
export const coffres = [];

function distSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}

export function zoneA(x, y) {
  let best = null, bd = 1e9;
  for (const z of ZONES) {
    const d = Math.hypot(x - z.x, y - z.y) / z.r;
    if (d < bd) { bd = d; best = z; }
  }
  return bd < 1.15 ? best : null;
}

function creuse() {
  for (let gy = 0; gy < GH; gy++)
    for (let gx = 0; gx < GW; gx++) {
      const x = gx * CASE + 4, y = gy * CASE + 4;
      let f = 0;
      for (const z of ZONES) {
        const n = fbm(x / 90, y / 90, 7, 3);
        if (Math.hypot(x - z.x, (y - z.y) * 1.08) < z.r * (0.92 + 0.22 * n)) f = 1;
      }
      for (const [a, b] of COULOIRS) {
        const A = Z[a], B = Z[b];
        const n = noise2(x / 60, y / 60, 3);
        if (distSeg(x, y, A.x, A.y, B.x, B.y) < 34 + 12 * n) f = 1;
      }
      if (x < 40 || y < 60 || x > LARG - 40 || y > HAUT - 40) f = 0;
      sol[gy * GW + gx] = f;
    }
}

export function estSol(x, y) {
  const gx = Math.floor(x / CASE), gy = Math.floor(y / CASE);
  if (gx < 0 || gy < 0 || gx >= GW || gy >= GH) return false;
  return sol[gy * GW + gx] === 1;
}

export function libre(x, y, r) {
  if (!estSol(x, y) || !estSol(x - r, y) || !estSol(x + r, y) || !estSol(x, y - r * 0.6) || !estSol(x, y + r * 0.6)) return false;
  for (const o of obstacles) {
    const dx = x - o.x, dy = (y - o.y) * 1.6;
    if (dx * dx + dy * dy < (r + o.r) * (r + o.r)) return false;
  }
  for (const p of portes) {
    if (!p.fermee) continue;
    if (distSeg(x, y, p.ax, p.ay, p.bx, p.by) < r + 4) return false;
  }
  return true;
}

export function deplace(e, dx, dy) {
  const r = e.rayon || 6;
  let bouge = false;
  if (libre(e.x + dx, e.y, r)) { e.x += dx; bouge = true; }
  if (libre(e.x, e.y + dy, r)) { e.y += dy; bouge = true; }
  return bouge;
}

// ligne de vue simple
export function voit(ax, ay, bx, by) {
  const d = Math.hypot(bx - ax, by - ay), n = Math.ceil(d / 6);
  for (let i = 1; i < n; i++) {
    if (!estSol(ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n)) return false;
  }
  return true;
}

// -------- couleurs du sol
const rgb = (r, g, b) => ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
const R_ = (c) => c & 255, G_ = (c) => (c >>> 8) & 255, B_ = (c) => (c >>> 16) & 255;
function mul(c, k, tr = 1, tg = 1, tb = 1) {
  return rgb(Math.min(255, R_(c) * k * tr) | 0, Math.min(255, G_(c) * k * tg) | 0, Math.min(255, B_(c) * k * tb) | 0);
}

const TEINTES = {
  cendre: [hex("#2e2629"), hex("#3a3034"), hex("#463b3d"), hex("#55494a")],
  dalle: [hex("#2a2832"), hex("#35323e"), hex("#403c4a"), hex("#4d4858")],
  herbe: [hex("#232a1e"), hex("#2c3424"), hex("#363f2b"), hex("#434c33")],
  marbre: [hex("#2e2a36"), hex("#3c3646"), hex("#4a4456"), hex("#5c5468")],
  chemin: [hex("#2c241f"), hex("#372d26"), hex("#43372e"), hex("#504236")],
};
const MUR_HAUT = [hex("#0b090e"), hex("#110e15"), hex("#17131c")];
const MUR_FACE = [hex("#1c1720"), hex("#261f2b"), hex("#302736"), hex("#3a3042")];

function solAt(x, y) {
  let best = null, bd = 1e9;
  for (const z of ZONES) {
    const d = Math.hypot(x - z.x, y - z.y) / z.r;
    if (d < bd) { bd = d; best = z; }
  }
  return bd < 1.0 ? best.sol : "chemin";
}

function pixelSol(x, y, type) {
  const T = TEINTES[type];
  const n = fbm(x / 40, y / 40, 11, 2) * 0.6 + rand(x, y, 5) * 0.5;
  let i = Math.max(0, Math.min(3, Math.floor((n + 0.5) * 2.2)));
  if (type === "dalle" || type === "marbre") {
    const tx = Math.floor(x / 16), ty = Math.floor(y / 12);
    const decal = ty & 1 ? 8 : 0;
    const bx = (x + decal) % 16, by = y % 12;
    const v = rand(Math.floor((x + decal) / 16), ty, 9);
    i = Math.max(0, Math.min(3, Math.floor(v * 2.6 + rand(x, y, 3) * 0.7)));
    if (bx === 0 || by === 0) i = 0;
    else if (bx === 1 || by === 1) i = Math.min(3, i + 1);
    if (v < 0.12 && fbm(x / 6, y / 6, tx, 2) > 0.1) i = 0;
  } else if (type === "cendre") {
    if (rand(x, y, 77) > 0.985) i = 3;
    const fis = Math.abs(fbm(x / 30, y / 30, 21, 3));
    if (fis < 0.02) i = 0;
  } else if (type === "herbe") {
    if (rand(x >> 1, y, 6) > 0.93) i = 3;
  } else if (type === "chemin") {
    if (rand(x, y, 8) > 0.97) i = 3;
  }
  return T[i];
}

function solPres(gx, gy, d) {
  for (let k = 1; k <= d; k++) {
    if (gy + k < GH && sol[(gy + k) * GW + gx]) return k;
  }
  return 0;
}

function dessineSol() {
  const types = new Array(GW * GH);
  for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) types[gy * GW + gx] = solAt(gx * CASE + 4, gy * CASE + 4);
  for (let y = 0; y < HAUT; y++) {
    const gy = Math.floor(y / CASE);
    for (let x = 0; x < LARG; x++) {
      const gx = Math.floor(x / CASE);
      let c;
      if (sol[gy * GW + gx]) {
        c = pixelSol(x, y, types[gy * GW + gx]);
        // ombre au pied des murs
        const up = gy > 0 && !sol[(gy - 1) * GW + gx];
        if (up && y % CASE < 4) c = mul(c, 0.62);
      } else {
        // face du mur visible si sol juste en dessous
        const k = solPres(gx, gy, 3);
        if (k) {
          const ly = (k - 1) * CASE + (CASE - 1 - (y % CASE));
          const t = 1 - ly / (3 * CASE);
          let i = Math.floor(t * 3.2);
          if (rand(x >> 2, gy, 4) > 0.8) i = Math.max(0, i - 1);
          if ((x + Math.floor(y / 6) * 5) % 11 === 0) i = Math.max(0, i - 1);
          c = MUR_FACE[Math.max(0, Math.min(3, i))];
          if (ly > 3 * CASE - 2) c = hex("#4a3e52");
        } else {
          const n = fbm(x / 20, y / 20, 33, 2);
          c = MUR_HAUT[n > 0.15 ? 2 : n > -0.15 ? 1 : 0];
          if (rand(x, y, 13) > 0.996) c = hex("#2a2230");
        }
      }
      bg[y * LARG + x] = c;
    }
  }
}

// un faux "frame" sur le fond pour utiliser le painter pixelfx
const fondFrame = { w: LARG, h: HAUT, ox: 0, oy: 0, color: bg, light: new Uint32Array(LARG * HAUT) };

function peintDecorsSol(rng) {
  const p = painterFor(fondFrame);
  const os = hex("#cfc6b4"), osD = hex("#8e8676"), sang = hex("#3e1418"), herbe = hex("#4d5a36"), herbeD = hex("#3a4628");
  for (let i = 0; i < 2600; i++) {
    const x = rng.range(40, LARG - 40), y = rng.range(60, HAUT - 40);
    if (!estSol(x, y) || !estSol(x + 8, y + 4)) continue;
    const z = solAt(x, y), r = rng.next();
    p.reset();
    if (z === "herbe" || (z === "chemin" && r < 0.3)) {
      for (let k = 0; k < 4; k++) p.line(x + k * 2, y, x + k * 2 + rng.range(-2, 2), y - rng.range(3, 7), k & 1 ? herbe : herbeD);
    } else if (r < 0.07) {
      // crane
      p.rect(x, y, 5, 4, os); p.rect(x + 1, y + 4, 3, 1, osD); p.dot(x + 1, y + 1, hex("#1a1418")); p.dot(x + 3, y + 1, hex("#1a1418"));
    } else if (r < 0.2) {
      p.line(x, y, x + rng.range(4, 9), y + rng.range(-2, 2), os); p.dot(x - 1, y, osD);
    } else if (r < 0.26 && z !== "marbre") {
      p.ellipse(x, y, rng.range(4, 9), rng.range(2, 4), sang, 0.6);
    } else if (r < 0.5) {
      const c = hex("#5a5060");
      p.rect(x, y, 2, 2, c); p.dot(x + 2, y + 1, hex("#3a3442")); p.dot(x - 3, y + 2, c);
    }
  }
  // cercle runique dans l'arene du boss
  const t = Z.trone;
  const or = hex("#8a6a2a"), orC = hex("#c49a3a");
  p.reset();
  p.ring(t.x, t.y + 20, 120, 2, or); p.ring(t.x, t.y + 20, 100, 1, orC, 0.7);
  p.ring(t.x, t.y + 20, 60, 1, or);
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    p.line(t.x + Math.cos(a) * 60, t.y + 20 + Math.sin(a) * 60, t.x + Math.cos(a) * 100, t.y + 20 + Math.sin(a) * 100, or, 0.8);
  }
  // cour : grand blason
  const c = Z.cour;
  p.ring(c.x, c.y, 70, 1, hex("#5a5468"));
  p.ring(c.x, c.y, 90, 2, hex("#24202c"));
}

// ------- sprites hauts (tries par y)
function bake(w, h, draw) {
  const f = createFrame(w, h);
  const p = painterFor(f);
  draw(p, w, h);
  return { w, h, data: f.color };
}

const SPR = {};
function prepareSprites() {
  const ecorce = hex("#2a2024"), ecorceC = hex("#3e3236"), ecorceL = hex("#54464a"), noir = hex("#0e0a10");
  SPR.arbres = [0, 1, 2].map((s) =>
    bake(64, 80, (p) => {
      const r = new Rng(40 + s);
      const branche = (x, y, a, l, w, d) => {
        const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l;
        for (let k = -w; k <= w; k++) p.line(x + k, y, x2 + k * 0.5, y2, k < 0 ? ecorceL : k > 0 ? ecorce : ecorceC);
        if (d > 0) {
          branche(x2, y2, a - r.range(0.3, 0.7), l * r.range(0.6, 0.8), Math.max(0, w - 1), d - 1);
          if (r.chance(0.8)) branche(x2, y2, a + r.range(0.3, 0.7), l * r.range(0.55, 0.75), Math.max(0, w - 1), d - 1);
        }
      };
      p.ellipse(32, 78, 10, 2, noir);
      branche(32, 78, -Math.PI / 2 + r.range(-0.15, 0.15), 26, 2, 4);
      if (s === 1) {
        // un pendu
        p.line(44, 22, 44, 34, hex("#6a5a48"));
        p.rect(42, 34, 4, 4, hex("#8a7a6a")); p.rect(41, 38, 6, 9, hex("#3a3036")); p.rect(42, 47, 1, 6, hex("#3a3036")); p.rect(45, 47, 1, 6, hex("#3a3036"));
      }
    }),
  );
  const pierre = [hex("#24222c"), hex("#3a3746"), hex("#524e60"), hex("#6e6a7e"), hex("#8c88a0")];
  SPR.piliers = [0, 1].map((s) =>
    bake(24, 64, (p) => {
      const h = s ? 30 : 54, top = 62 - h;
      p.ellipse(12, 61, 10, 3, hex("#0e0a10"));
      p.rect(5, top, 14, h, pierre[2]);
      p.rect(5, top, 3, h, pierre[3]); p.rect(16, top, 3, h, pierre[1]);
      for (let k = 0; k < 3; k++) p.rect(9 + k * 3, top + 3, 1, h - 6, pierre[1]);
      p.rect(3, 58, 18, 4, pierre[1]); p.rect(3, 58, 18, 1, pierre[3]);
      if (s) {
        for (let k = 0; k < 14; k += 2) p.rect(5 + k, top - (k % 4 ? 2 : 0), 2, 3, pierre[3]);
      } else {
        p.rect(3, top - 4, 18, 5, pierre[3]); p.rect(3, top + 1, 18, 1, pierre[1]);
        p.line(8, top + 14, 11, top + 22, pierre[0]); p.line(11, top + 22, 9, top + 30, pierre[0]);
      }
    }),
  );
  SPR.tombe = bake(16, 22, (p) => {
    p.ellipse(8, 20, 7, 2, hex("#0e0a10"));
    p.rect(3, 5, 10, 15, pierre[2]); p.rect(4, 3, 8, 2, pierre[2]); p.rect(3, 5, 2, 15, pierre[3]); p.rect(11, 5, 2, 15, pierre[1]);
    p.rect(7, 7, 2, 7, pierre[0]); p.rect(5, 9, 6, 2, pierre[0]);
  });
  SPR.statue = bake(36, 72, (p) => {
    p.ellipse(18, 69, 14, 3, hex("#0e0a10"));
    p.rect(6, 56, 24, 13, pierre[1]); p.rect(6, 56, 24, 2, pierre[3]);
    p.rect(13, 20, 10, 36, pierre[2]); p.rect(13, 20, 3, 36, pierre[3]);
    p.rect(14, 10, 8, 10, pierre[3]); p.rect(15, 12, 2, 2, pierre[0]); p.rect(19, 12, 2, 2, pierre[0]);
    p.line(24, 8, 24, 56, pierre[4]); p.rect(21, 26, 7, 2, pierre[3]);
    p.rect(9, 22, 4, 18, pierre[2]); p.rect(23, 22, 4, 14, pierre[1]);
  });
  SPR.coffre = bake(20, 16, (p) => {
    const b = hex("#5a3820"), bc = hex("#8a5a32"), o = hex("#ffd84a"), oD = hex("#b8862a");
    p.ellipse(10, 14, 9, 2, hex("#0e0a10"));
    p.rect(2, 4, 16, 10, b); p.rect(2, 4, 16, 3, bc); p.rect(2, 7, 16, 1, oD);
    p.rect(2, 4, 1, 10, oD); p.rect(17, 4, 1, 10, oD); p.rect(9, 7, 2, 3, o);
  });
}

function ajouteDecor(type, x, y, r, spr) {
  decors.push({ type, x, y, spr, mort: false });
  if (r) obstacles.push({ x, y, r });
}

function prochesCouloir(x, y) {
  for (const g of [...graces, ...coffres]) if (Math.hypot(x - g.x, y - g.y) < 45) return true;
  for (const [a, b] of COULOIRS) {
    const A = Z[a], B = Z[b];
    if (distSeg(x, y, A.x, A.y, B.x, B.y) < 34) return true;
  }
  return false;
}

function placeDecors(rng) {
  const essais = { bois: ["arbre", 46], champ: ["tombe", 34], ruines: ["pilier", 18], crypte: ["pilier", 16], chapelle: ["pilier", 6], cour: ["pilier", 8], trone: ["pilier", 12], porte: ["pilier", 4] };
  for (const z of ZONES) {
    const [type, n] = essais[z.id];
    let placed = 0;
    for (let i = 0; i < n * 10 && placed < n; i++) {
      const a = rng.range(0, Math.PI * 2), d = Math.sqrt(rng.next()) * z.r * 0.95;
      const x = z.x + Math.cos(a) * d, y = z.y + Math.sin(a) * d;
      if (d < (z.id === "trone" || z.id === "cour" ? 130 : 55)) continue;
      if (!libre(x, y, 14) || prochesCouloir(x, y)) continue;
      if (type === "arbre") ajouteDecor("arbre", x, y, 6, SPR.arbres[rng.int(0, 2)]);
      else if (type === "tombe") ajouteDecor("tombe", x, y, 5, SPR.tombe);
      else ajouteDecor("pilier", x, y, 8, SPR.piliers[rng.chance(0.6) ? 1 : 0]);
      placed++;
    }
  }
  // arbres egares dans le champ
  for (let i = 0; i < 40; i++) {
    const z = Z.champ, a = rng.range(0, 6.28), d = rng.range(70, z.r);
    const x = z.x + Math.cos(a) * d, y = z.y + Math.sin(a) * d;
    if (libre(x, y, 14) && !prochesCouloir(x, y)) ajouteDecor("arbre", x, y, 6, SPR.arbres[rng.int(0, 2)]);
  }
  ajouteDecor("statue", Z.chapelle.x, Z.chapelle.y - 70, 10, SPR.statue);
  ajouteDecor("statue", Z.trone.x - 150, Z.trone.y - 110, 10, SPR.statue);
  ajouteDecor("statue", Z.trone.x + 150, Z.trone.y - 110, 10, SPR.statue);
}

function porteEntre(a, b, dist, type) {
  const A = Z[a], B = Z[b];
  const dx = B.x - A.x, dy = B.y - A.y, l = Math.hypot(dx, dy);
  const ux = dx / l, uy = dy / l;
  const cx = B.x - ux * dist, cy = B.y - uy * dist;
  const nx = -uy, ny = ux, w = 52;
  portes.push({ type, ax: cx - nx * w, ay: cy - ny * w, bx: cx + nx * w, by: cy + ny * w, x: cx, y: cy, ux, uy, fermee: true, vers: b });
}

export function genereMonde() {
  const rng = new Rng(1312);
  creuse();
  dessineSol();
  prepareSprites();
  peintDecorsSol(rng);
  porteEntre("bois", "cour", Z.cour.r + 8, "brume");
  porteEntre("cour", "porte", Z.porte.r + 20, "sceau");
  porteEntre("porte", "trone", Z.trone.r + 8, "brume");
  graces.push({ id: "chapelle", nom: "Chapelle de l'Aube Morte", x: Z.chapelle.x, y: Z.chapelle.y + 10 });
  graces.push({ id: "champ", nom: "Champ des Cendres", x: Z.champ.x - 60, y: Z.champ.y + 120 });
  graces.push({ id: "bois", nom: "Lisière des Pendus", x: Z.bois.x + 60, y: Z.bois.y + 40 });
  graces.push({ id: "porte", nom: "Porte de Cendre", x: Z.porte.x, y: Z.porte.y + 20 });

  coffres.push({ x: Z.ruines.x - 40, y: Z.ruines.y - 70, contenu: "graine", ouvert: false });
  coffres.push({ x: Z.crypte.x + 30, y: Z.crypte.y - 60, contenu: "larme", ouvert: false });
  coffres.push({ x: Z.bois.x - 90, y: Z.bois.y + 90, contenu: "graine", ouvert: false });
  coffres.push({ x: Z.champ.x + 140, y: Z.champ.y - 70, contenu: "runes", ouvert: false });
  placeDecors(rng);
  for (const c of coffres) obstacles.push({ x: c.x, y: c.y, r: 7 });

  // lumieres fixes : braseros, torches
  const br = [[Z.trone.x - 110, Z.trone.y + 110], [Z.trone.x + 110, Z.trone.y + 110], [Z.trone.x - 170, Z.trone.y - 20], [Z.trone.x + 170, Z.trone.y - 20],
    [Z.cour.x - 110, Z.cour.y], [Z.cour.x + 110, Z.cour.y], [Z.chapelle.x - 50, Z.chapelle.y - 40], [Z.chapelle.x + 50, Z.chapelle.y - 40],
    [Z.porte.x - 50, Z.porte.y - 30], [Z.porte.x + 50, Z.porte.y - 30], [Z.crypte.x - 70, Z.crypte.y + 40], [Z.ruines.x + 60, Z.ruines.y + 30]];
  for (const [x, y] of br) {
    if (!estSol(x, y)) continue;
    lumieres.push({ x, y: y - 20, r: 110, k: 0.9, type: "brasero", bx: x, by: y });
    obstacles.push({ x, y, r: 7 });
  }
  for (const g of graces) lumieres.push({ x: g.x, y: g.y, r: 90, k: 0.7, type: "grace", or: true });
  eclaire();
}

// eclairage cuit dans le fond, avec tramage pour garder un look pixel
function eclaire() {
  const S = 4, lw = LARG / S, lh = HAUT / S;
  const L = new Float32Array(lw * lh), T = new Float32Array(lw * lh);
  for (let j = 0; j < lh; j++)
    for (let i = 0; i < lw; i++) {
      const x = i * S, y = j * S;
      const z = zoneA(x, y);
      let l = z ? z.amb : 0.42, t = 0;
      l += fbm(x / 160, y / 160, 99, 2) * 0.08;
      for (const s of lumieres) {
        const d = Math.hypot(x - s.x, (y - s.y) * 1.3);
        if (d < s.r) {
          const f = (1 - d / s.r) ** 2 * s.k;
          l += f;
          t += f;
        }
      }
      L[j * lw + i] = l;
      T[j * lw + i] = t;
    }
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let y = 0; y < HAUT; y++)
    for (let x = 0; x < LARG; x++) {
      const i = Math.min(lw - 1, (x / S) | 0), j = Math.min(lh - 1, (y / S) | 0);
      const b = BAYER[(y & 3) * 4 + (x & 3)] / 16;
      const l = Math.floor((L[j * lw + i] * 6 + b)) / 6;
      const t = Math.min(1, T[j * lw + i]);
      bg[y * LARG + x] = mul(bg[y * LARG + x], Math.max(0.2, l), 1 + t * 0.35, 1 + t * 0.1, 1 - t * 0.2);
    }
}

export function blitSprite(frame, s, x, y) {
  const x0 = Math.round(x - s.w / 2) - frame.ox, y0 = Math.round(y - s.h + 2) - frame.oy;
  const W = frame.w, H = frame.h, C = frame.color;
  for (let j = 0; j < s.h; j++) {
    const py = y0 + j;
    if (py < 0 || py >= H) continue;
    for (let i = 0; i < s.w; i++) {
      const px = x0 + i;
      if (px < 0 || px >= W) continue;
      const c = s.data[j * s.w + i];
      if (c) C[py * W + px] = c;
    }
  }
}

export function spriteCoffre() {
  return SPR.coffre;
}

export function copieFond(dst, cx, cy, w, h) {
  for (let j = 0; j < h; j++) {
    const y = cy + j;
    if (y < 0 || y >= HAUT) { dst.fill(hex("#08060a"), j * w, j * w + w); continue; }
    const x0 = Math.max(0, cx), x1 = Math.min(LARG, cx + w);
    if (x0 > cx) dst.fill(hex("#08060a"), j * w, j * w + (x0 - cx));
    if (x1 < cx + w) dst.fill(hex("#08060a"), j * w + (x1 - cx), j * w + w);
    if (x1 > x0) dst.set(bg.subarray(y * LARG + x0, y * LARG + x1), j * w + (x0 - cx));
  }
}

export function zoneParId(id) {
  return Z[id];
}

// points d'apparition aleatoires dans une zone
export function pointDans(zid, rng, rmin = 40) {
  const z = Z[zid];
  for (let i = 0; i < 200; i++) {
    const a = rng.range(0, Math.PI * 2), d = rng.range(rmin, z.r * 0.85);
    const x = z.x + Math.cos(a) * d, y = z.y + Math.sin(a) * d;
    if (graces.some((g) => Math.hypot(x - g.x, y - g.y) < 90)) continue;
    if (libre(x, y, 10)) return [x, y];
  }
  return [z.x, z.y];
}
