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

