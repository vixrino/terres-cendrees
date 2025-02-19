export const touches = new Set();
export const appuis = new Set();
export const souris = { x: 0, y: 0, gauche: false, droit: false, clicG: false, clicD: false };

let canvas = null;

export function initInput(c) {
  canvas = c;
  addEventListener("keydown", (e) => {
    if (e.repeat) return;
    if (["Space", "Tab", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
    touches.add(e.code);
    appuis.add(e.code);
  });
  addEventListener("keyup", (e) => touches.delete(e.code));
  addEventListener("blur", () => {
    touches.clear();
    souris.gauche = souris.droit = false;
  });
  c.addEventListener("contextmenu", (e) => e.preventDefault());
  c.addEventListener("pointerdown", (e) => {
    majSouris(e);
    if (e.button === 0) { souris.gauche = true; souris.clicG = true; }
    if (e.button === 2) { souris.droit = true; souris.clicD = true; }
  });
  addEventListener("pointerup", (e) => {
    if (e.button === 0) souris.gauche = false;
    if (e.button === 2) souris.droit = false;
  });
  addEventListener("pointermove", majSouris);
}

function majSouris(e) {
  const r = canvas.getBoundingClientRect();
  souris.x = ((e.clientX - r.left) / r.width) * canvas.width;
  souris.y = ((e.clientY - r.top) / r.height) * canvas.height;
}

export function appuye(code) {
  return appuis.has(code);
}

export function finFrame() {
  appuis.clear();
  souris.clicG = false;
  souris.clicD = false;
}

// noms des touches selon le clavier (azerty / qwerty)
export const NOMS = { KeyQ: "Q", KeyW: "W", KeyE: "E", KeyR: "R", KeyD: "D", KeyF: "F", Space: "␣" };

export async function chargeNoms() {
  try {
    const m = await navigator.keyboard.getLayoutMap();
    for (const k of Object.keys(NOMS)) {
      const v = m.get(k);
      if (v && k !== "Space") NOMS[k] = v.toUpperCase();
    }
  } catch (e) {
    // pas grave
  }
}
