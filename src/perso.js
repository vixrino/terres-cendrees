import { posed, poseAt, READY, hex } from "../lib/pixelfx/core/index.js";

const BASE = {
  k: "#0e0c14", A: "#e4e6ec", B: "#b6b9c3", C: "#868995", D: "#5c5e6a",
  E: "#6e707c", F: "#4b4d58", G: "#34353f", J: "#2a2b33", m: "#f53cd1",
};

function palette(p) {
  const m = new Map();
  for (const k in BASE) if (p[k]) m.set(hex(BASE[k]) >>> 0, hex(p[k]) >>> 0);
  return m;
}

export const PALS = {
  heros: palette({ A: "#d8c7a4", B: "#a8946e", C: "#76664e", D: "#4c4034", E: "#7a2a2e", F: "#561c22", G: "#3a1218", J: "#24161a", m: "#ffd84a", k: "#0c080c" }),
  soldat: palette({ A: "#a7ab92", B: "#7d8169", C: "#585b48", D: "#3b3d31", E: "#5f4c3a", F: "#44372b", G: "#2e251e", J: "#221c18", m: "#c94a32" }),
  lancier: palette({ A: "#c79a76", B: "#9a6f52", C: "#6c4a38", D: "#463024", E: "#3e4a5a", F: "#2c3542", G: "#1e242e", J: "#18161c", m: "#e8c060" }),
  faucheur: palette({ A: "#8c7cae", B: "#665888", C: "#463c62", D: "#2c2642", E: "#241e36", F: "#1a1628", G: "#100e1a", J: "#0c0a14", m: "#9ff4ff" }),
  chevalier: palette({ A: "#6c6c7a", B: "#4a4a58", C: "#32323e", D: "#22222a", E: "#521c1c", F: "#3a1414", G: "#260c0c", J: "#16121a", m: "#ff3a24" }),
  varric: palette({ A: "#f0d48a", B: "#c4a258", C: "#8e7038", D: "#5c4624", E: "#2e4a6a", F: "#203650", G: "#162438", J: "#14141c", m: "#ffffff" }),
  malkhar: palette({ A: "#8a7a72", B: "#5c504c", C: "#3c3434", D: "#262020", E: "#a8380e", F: "#70200a", G: "#481406", J: "#1a1212", m: "#ffb43a", k: "#060406" }),
  pierre: palette({ A: "#9a96a8", B: "#77738a", C: "#57536a", D: "#3c3a4c", E: "#4a4658", F: "#36344a", G: "#26243a", J: "#1c1a2a", m: "#ffd84a" }),
};

const BLANC = hex("#ffffff") >>> 0;

// dessine une pose du squelette pixelfx dans la frame, pieds en (x, y) monde
export function dessinePerso(frame, pose, x, y, o = {}) {
  const r = posed(pose);
  const k = o.echelle || 1;
  const flip = !!o.flip;
  const pal = o.pal;
  const W = frame.w, H = frame.h, C = frame.color;
  const rx = Math.round(pose.x || 0), ry = Math.round(pose.y || 0);
  const bx = Math.round(x) - frame.ox, by = Math.round(y) - frame.oy;
  const a = o.a ?? 1;
  for (let i = 0; i < r.n; i++) {
    let lx = r.xs[i] + rx;
    if (flip) lx = -lx - 1;
    const ly = r.ys[i] + ry;
    let c = r.color[i] >>> 0;
    if (o.teinte) c = o.teinte;
    else if (pal && pal.has(c)) c = pal.get(c);
    for (let j = 0; j < k; j++)
      for (let q = 0; q < k; q++) {
        const px = bx + lx * k + q, py = by + ly * k + j;
        if (px < 0 || py < 0 || px >= W || py >= H) continue;
        if (a < 1 && ((px * 3 + py * 5) % 8) / 8 >= a) continue;
        C[py * W + px] = c;
      }
  }
}

export function teinteBlanc() {
  return BLANC;
}

// ombre au sol : ecrit du noir transparent dans la frame
export function ombre(frame, x, y, rx, ry = rx * 0.4) {
  const W = frame.w, H = frame.h, C = frame.color;
  const cx = Math.round(x) - frame.ox, cy = Math.round(y) - frame.oy;
  for (let dy = -Math.ceil(ry); dy <= ry; dy++)
    for (let dx = -Math.ceil(rx); dx <= rx; dx++) {
      if ((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) > 1) continue;
      const px = cx + dx, py = cy + dy;
      if (px < 0 || py < 0 || px >= W || py >= H) continue;
      const i = py * W + px;
      if (C[i] === 0) C[i] = (120 << 24) >>> 0;
    }
}

export const ARMES = {
  epee: { ...READY, weapon: "sword", fx: 12, fy: -21, sa: -0.85 },
  lance: { ...READY, weapon: "spear", sa: -1.42, fx: 11, fy: -21, bx: 7, by: -16 },
  faux: { ...READY, weapon: "scythe", x: 2, sa: -1.5, fx: 11, fy: -22, bx: 7, by: -16 },
  marteau: { ...READY, weapon: "hammer", two: true, sa: 0.62, fx: 11, fy: -21, crouch: 3 },
  espadon: { ...READY, weapon: "greatsword", two: true, sa: -1, fx: 11, fy: -21 },
};

export function marche(base, ph, amp = 1) {
  const s = Math.sin(ph), c = Math.cos(ph);
  return {
    ...base,
    ffx: (base.ffx ?? 7) + 5 * s * amp,
    fbx: (base.fbx ?? -7) - 5 * s * amp,
    ffy: -4 - 3 * Math.max(0, c) * amp,
    fby: -4 - 3 * Math.max(0, -c) * amp,
    bx: (base.bx ?? 9) - 3 * s * amp,
    y: -Math.abs(s) * amp,
    lean: (base.lean ?? 0) + 2 * amp,
  };
}

export function respire(base, t) {
  return { ...base, crouch: (base.crouch ?? 3) + (Math.sin(t * 2.4) > 0.3 ? 1 : 0) };
}

export function roulade(base, u) {
  return { ...base, crouch: 11, lean: 12, fx: 8, fy: -13, bx: 5, by: -12, ffx: 5 + 4 * Math.sin(u * 9), fbx: -5, x: 0, y: 0 };
}

export function incante(base, u) {
  const v = Math.min(1, u * 3);
  return { ...base, lean: 3 * v, fx: 12 + 6 * v, fy: -21 - 9 * v, bx: 9 + 6 * v, by: -21 - 6 * v, sa: -0.85 - 0.6 * v };
}

export function bras_leves(base) {
  return { ...base, crouch: 2, fx: -7, fy: -42, bx: 8, by: -42, ffx: -5, fbx: 6 };
}

export function mort(base, u) {
  const v = Math.min(1, u * 2);
  return { ...base, crouch: 3 + 11 * v, lean: 14 * v, fx: 10, fy: -21 + 12 * v, bx: 7, by: -21 + 12 * v };
}

export function chancelle(base, t) {
  return { ...base, crouch: 6, lean: -6 + Math.sin(t * 14) * 2, fx: 6, fy: -17, bx: 3, by: -18, hx: 2 };
}

export function poseAttaque(mod, t, arme) {
  const p = poseAt(mod.act.poses, t);
  if (arme) return { ...p, weapon: arme.weapon, two: arme.two ?? p.two };
  return p;
}

// lacet (yaw) a partir d'une direction : 0 = profil, + = vers la camera
export function lacet(dx, dy) {
  const a = Math.atan2(dy, Math.abs(dx) + 0.0001);
  return Math.max(-1.25, Math.min(1.25, a * 0.85));
}
