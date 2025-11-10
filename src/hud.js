import { createFrame, clearFrame, createFx, composite } from "../lib/pixelfx/core/index.js";
import { jeu } from "./etat.js";
import { MODS, COULEURS } from "./fx.js";
import { SORTS, hpMax, fpMax, stamMax, niveau, coutNiveau } from "./joueur.js";
import { NOMS } from "./input.js";
import { sol, GW, GH, CASE, graces, portes } from "./monde.js";

const $ = (id) => document.getElementById(id);

const SLOTS = [
  { k: "Q", code: "KeyQ", fx: "fireball", t: 0.45, o: { palette: COULEURS.feu } },
  { k: "W", code: "KeyW", fx: "frostNova", t: 0.95, o: {} },
  { k: "E", code: "KeyE", fx: "blinkIn", t: 0.55, o: {} },
  { k: "R", code: "KeyR", fx: "meteor", t: 0.72, o: {} },
  { k: "D", code: "KeyD", fx: "heal", t: 0.7, o: { palette: COULEURS.soin }, nom: "Fiole de Larmes", desc: "Rend 45 % des PV. Rechargée aux sites de grâce." },
  { k: "␣", code: "Space", fx: "poof", t: 0.25, o: { palette: COULEURS.cendre }, nom: "Roulade", desc: "Esquive avec invincibilité. Coûte de l'endurance." },
];

// icone dessinee avec l'effet pixelfx lui-meme
function icone(nom, t, o) {
  const mod = MODS[nom];
  const [w, h] = mod.meta.size;
  const [ox, oy] = mod.meta.origin;
  const f = createFrame(w, h, -ox, -oy);
  const e = createFx(mod, { x: 0, y: 0, ...o });
  for (let s = 0; s < t; s += 1 / 30) e.update(1 / 30);
  clearFrame(f);
  e.draw(f);
  const img = new ImageData(w, h);
  composite(f, img.data, null);
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (img.data[(y * w + x) * 4 + 3] > 40) {
        x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
      }
  const tmp = document.createElement("canvas");
  tmp.width = w;
  tmp.height = h;
  tmp.getContext("2d").putImageData(img, 0, 0);
  const c = document.createElement("canvas");
  c.width = c.height = 48;
  const g = c.getContext("2d");
  g.imageSmoothingEnabled = false;
  g.fillStyle = "#0d0b12";
  g.fillRect(0, 0, 48, 48);
  if (x1 > x0) {
    const s = Math.max(x1 - x0, y1 - y0) + 4;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    g.drawImage(tmp, cx - s / 2, cy - s / 2, s, s, 0, 0, 48, 48);
  }
  return c;
}

export function initHud() {
  const box = $("sorts");
  box.innerHTML = "";
  for (const s of SLOTS) {
    const d = document.createElement("div");
    d.className = "slot";
    d.dataset.k = s.k;
    const info = SORTS[s.k] || s;
    d.title = info.nom + " — " + info.desc;
    d.appendChild(icone(s.fx, s.t, s.o));
    d.insertAdjacentHTML("beforeend", `<i class="cd"></i><span class="touche"></span><span class="temps"></span>${SORTS[s.k] ? `<span class="cout">${SORTS[s.k].cout}</span>` : '<span class="cout nb"></span>'}`);
    box.appendChild(d);
    s.el = d;
  }
  majNomsTouches();
  carteBase();
}

export function majNomsTouches() {
  for (const s of SLOTS) if (s.el) s.el.querySelector(".touche").textContent = NOMS[s.code] || s.k;
  document.querySelectorAll("[data-touche]").forEach((el) => (el.textContent = NOMS[el.dataset.touche] || el.textContent));
}

let dernier = {};
function set(el, cle, val, f) {
  if (dernier[cle] === val) return;
  dernier[cle] = val;
  f(el, val);
}

export function majHud() {
  const j = jeu.joueur;
  if (!j) return;
  const hm = hpMax(j), fm = fpMax(j), sm = stamMax(j);
  set($("hp"), "hp", Math.ceil(j.hp) + "/" + hm, (el) => {
    el.querySelector("i").style.width = (100 * j.hp) / hm + "%";
    el.querySelector("span").textContent = Math.ceil(j.hp) + " / " + hm;
  });
  $("hp").querySelector("b").style.width = (100 * (j.hpRetard ?? j.hp)) / hm + "%";
  set($("fp"), "fp", Math.floor(j.fp) + "/" + fm, (el) => {
    el.querySelector("i").style.width = (100 * j.fp) / fm + "%";
    el.querySelector("span").textContent = Math.floor(j.fp) + " / " + fm;
  });
  set($("stam"), "st", Math.floor(j.stam), (el) => {
    el.querySelector("i").style.width = (100 * Math.max(0, j.stam)) / sm + "%";
  });
  set($("niv"), "niv", niveau(j), (el, v) => (el.textContent = v));
  set($("runes"), "runes", j.runes, (el, v) => (el.textContent = v.toLocaleString("fr-FR")));
  for (const s of SLOTS) {
    const el = s.el;
    let frac = 0, txt = "", off = false;
    if (SORTS[s.k]) {
      const cd = j.cd[s.k];
      frac = cd / SORTS[s.k].cd;
      txt = cd > 0 ? (cd < 1 ? cd.toFixed(1) : Math.ceil(cd)) : "";
      off = j.fp < SORTS[s.k].cout || (s.k === "R" && !jeu.sauve.ultime);
    } else if (s.k === "D") {
      txt = "";
      off = j.fioles <= 0;
      el.querySelector(".cout").textContent = j.fioles;
    } else {
      off = j.stam <= 0;
    }
    set(el, "cd" + s.k, Math.round(frac * 100) + txt + off, () => {
      el.style.setProperty("--cd", frac);
      el.querySelector(".temps").textContent = txt;
      el.classList.toggle("off", off);
      el.classList.toggle("verrou", s.k === "R" && !jeu.sauve.ultime);
    });
  }
  // boss
  const b = jeu.boss;
  $("boss").hidden = !b;
  if (b) {
    set($("boss"), "bossnom", b.T.nom, (el, v) => (el.querySelector(".nom").textContent = v));
    $("boss").querySelector("i").style.width = (100 * Math.max(0, b.hp)) / b.hpMax + "%";
    b.hpRetard = Math.max(b.hp, (b.hpRetard ?? b.hp) - b.hpMax * 0.25 * (1 / 60));
    $("boss").querySelector("b").style.width = (100 * Math.max(0, b.hpRetard)) / b.hpMax + "%";
  }
  j.hpRetard = Math.max(j.hp, (j.hpRetard ?? j.hp) - hm * 0.4 * (1 / 60));
  dessineCarte();
}

let messageTimer = 0;
export function message(titre, sous = "", classe = "") {
  const m = $("message");
  m.className = "message " + classe;
  m.innerHTML = `<h2></h2><p></p>`;
  m.querySelector("h2").textContent = titre;
  m.querySelector("p").textContent = sous;
  m.classList.add("vu");
  clearTimeout(messageTimer);
  messageTimer = setTimeout(() => m.classList.remove("vu"), classe === "mort" ? 3200 : 3000);
}

export function bandeau(nom) {
  const b = $("zoneNom");
  b.textContent = nom;
  b.classList.remove("vu");
  void b.offsetWidth;
  b.classList.add("vu");
}

export function invite(txt) {
  const el = $("invite");
  if (!txt) {
    el.hidden = true;
    return;
  }
  el.hidden = false;
  if (el.dataset.t !== txt) {
    el.dataset.t = txt;
    el.innerHTML = `<kbd>${NOMS.KeyF}</kbd> `;
    el.append(txt);
  }
}

// ------------------------------------------------ minicarte
let base = null, brume = null;
function carteBase() {
  base = document.createElement("canvas");
  base.width = GW;
  base.height = GH;
  const g = base.getContext("2d");
  const img = g.createImageData(GW, GH);
  for (let i = 0; i < GW * GH; i++) {
    if (!sol[i]) continue;
    const bord = !sol[i - 1] || !sol[i + 1] || !sol[i - GW] || !sol[i + GW];
    img.data[i * 4] = bord ? 120 : 62;
    img.data[i * 4 + 1] = bord ? 104 : 54;
    img.data[i * 4 + 2] = bord ? 92 : 66;
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  brume = document.createElement("canvas");
  brume.width = GW;
  brume.height = GH;
  resetBrume();
}

export function resetBrume() {
  const g = brume.getContext("2d");
  g.globalCompositeOperation = "source-over";
  g.fillStyle = "#08070b";
  g.fillRect(0, 0, GW, GH);
}

function dessineCarte() {
  const c = $("minicarte");
  const g = c.getContext("2d");
  const j = jeu.joueur;
  const bg = brume.getContext("2d");
  bg.globalCompositeOperation = "destination-out";
  bg.beginPath();
  bg.arc(j.x / CASE, j.y / CASE, 22, 0, Math.PI * 2);
  bg.fill();
  g.clearRect(0, 0, c.width, c.height);
  g.imageSmoothingEnabled = false;
  g.drawImage(base, 0, 0);
  for (const p of portes) {
    if (!p.fermee) continue;
    g.strokeStyle = p.type === "sceau" ? "#e0503a" : "#f0e0b0";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(p.ax / CASE, p.ay / CASE);
    g.lineTo(p.bx / CASE, p.by / CASE);
    g.stroke();
  }
  for (const gr of graces) {
    if (!jeu.sauve.graces.includes(gr.id)) continue;
    g.fillStyle = "#ffd84a";
    g.fillRect(gr.x / CASE - 2, gr.y / CASE - 2, 4, 4);
  }
  for (const e of jeu.ennemis) {
    if (e.mort || Math.hypot(e.x - j.x, e.y - j.y) > 260) continue;
    g.fillStyle = e.boss ? "#ff3a3a" : "#c84040";
    const s = e.boss ? 5 : 3;
    g.fillRect(e.x / CASE - s / 2, e.y / CASE - s / 2, s, s);
  }
  g.drawImage(brume, 0, 0);
  if (jeu.tache) {
    g.fillStyle = "#ff4a4a";
    g.fillRect(jeu.tache.x / CASE - 2, jeu.tache.y / CASE - 2, 4, 4);
  }
  g.fillStyle = "#4ad8ff";
  g.beginPath();
  g.arc(j.x / CASE, j.y / CASE, 3, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = "#ffffff";
  g.lineWidth = 1;
  g.stroke();
}

// ------------------------------------------------ menu de repos

const STATS = [
  { k: "vig", nom: "Vigueur", effet: "+18 PV max" },
  { k: "esp", nom: "Esprit", effet: "+6 PC max" },
  { k: "end", nom: "Endurance", effet: "+3 endurance" },
  { k: "for", nom: "Force", effet: "+7 % dégâts à l'épée" },
  { k: "int", nom: "Intelligence", effet: "+8 % dégâts des sorts" },
];

export function menuRepos(grace, onVoyage, onQuitter, onMonte) {
  const j = jeu.joueur;
  const m = $("repos");
  m.hidden = false;
  m.querySelector(".lieu").textContent = grace.nom;
  const rendu = () => {
    const cout = coutNiveau(niveau(j));
    m.querySelector(".niveau").textContent = niveau(j);
    m.querySelector(".cout").textContent = cout.toLocaleString("fr-FR");
    m.querySelector(".possede").textContent = j.runes.toLocaleString("fr-FR");
    m.querySelector(".stats").innerHTML = STATS.map(
      (s) => `<div class="stat"><span class="n">${s.nom}</span><span class="v">${j.stats[s.k]}</span><span class="e">${s.effet}</span><button data-s="${s.k}" ${j.runes < cout ? "disabled" : ""} aria-label="Augmenter ${s.nom}">+</button></div>`,
    ).join("");
    m.querySelector(".derives").innerHTML = `PV ${hpMax(j)} · PC ${fpMax(j)} · Endurance ${stamMax(j)} · Fioles ${jeu.sauve.fiolesMax}`;
    m.querySelectorAll(".stat button").forEach((b) =>
      b.addEventListener("click", () => {
        const c = coutNiveau(niveau(j));
        if (j.runes < c) return;
        j.runes -= c;
        j.stats[b.dataset.s]++;
        onMonte();
        rendu();
      }),
    );
    const v = m.querySelector(".voyage");
    v.innerHTML = "";
    for (const g of graces) {
      if (!jeu.sauve.graces.includes(g.id) || g.id === grace.id) continue;
      const b = document.createElement("button");
      b.textContent = g.nom;
      b.addEventListener("click", () => onVoyage(g));
      v.appendChild(b);
    }
    if (!v.children.length) v.innerHTML = '<p class="vide">Découvrez d\'autres sites de grâce pour voyager.</p>';
  };
  rendu();
  const q = m.querySelector(".partir");
  q.onclick = onQuitter;
  q.focus();
}

export function fermeRepos() {
  $("repos").hidden = true;
}
