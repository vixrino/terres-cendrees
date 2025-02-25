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
