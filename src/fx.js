import { createFx, PAL } from "../lib/pixelfx/core/index.js";

import * as swordSlash from "../lib/pixelfx/fx/melee/sword-slash.js";
import * as doubleSlash from "../lib/pixelfx/fx/melee/double-slash.js";
import * as spinSlash from "../lib/pixelfx/fx/melee/spin-slash.js";
import * as thrust from "../lib/pixelfx/fx/melee/thrust.js";
import * as heavyCleave from "../lib/pixelfx/fx/melee/heavy-cleave.js";
import * as hammerSmash from "../lib/pixelfx/fx/melee/hammer-smash.js";
import * as scytheReap from "../lib/pixelfx/fx/melee/scythe-reap.js";
import * as spearSweep from "../lib/pixelfx/fx/melee/spear-sweep.js";
import * as fireball from "../lib/pixelfx/fx/fire/fireball.js";
import * as flamePillar from "../lib/pixelfx/fx/fire/flame-pillar.js";
import * as meteor from "../lib/pixelfx/fx/fire/meteor.js";
import * as torch from "../lib/pixelfx/fx/fire/torch.js";
import * as brazier from "../lib/pixelfx/fx/fire/brazier.js";
import * as frostNova from "../lib/pixelfx/fx/ice/frost-nova.js";
import * as frozen from "../lib/pixelfx/fx/status/frozen.js";
import * as stunned from "../lib/pixelfx/fx/status/stunned.js";
import * as burning from "../lib/pixelfx/fx/status/burning.js";
import * as blinkIn from "../lib/pixelfx/fx/arcane/blink-in.js";
import * as blinkOut from "../lib/pixelfx/fx/arcane/blink-out.js";
import * as runeCircle from "../lib/pixelfx/fx/arcane/rune-circle.js";
import * as hitSpark from "../lib/pixelfx/fx/impacts/hit-spark.js";
import * as critHit from "../lib/pixelfx/fx/impacts/crit-hit.js";
import * as groundSlam from "../lib/pixelfx/fx/impacts/ground-slam.js";
import * as bluntHit from "../lib/pixelfx/fx/impacts/blunt-hit.js";
import * as plasmaExplosion from "../lib/pixelfx/fx/explosions/plasma-explosion.js";
import * as implosion from "../lib/pixelfx/fx/explosions/implosion.js";
import * as darkExplosion from "../lib/pixelfx/fx/shadow/dark-explosion.js";
import * as graspingHands from "../lib/pixelfx/fx/shadow/grasping-hands.js";
import * as shadowFlames from "../lib/pixelfx/fx/shadow/shadow-flames.js";
import * as heal from "../lib/pixelfx/fx/holy/heal.js";
import * as sunburst from "../lib/pixelfx/fx/holy/sunburst.js";
import * as holyPillar from "../lib/pixelfx/fx/holy/holy-pillar.js";
import * as earthSpike from "../lib/pixelfx/fx/nature/earth-spike.js";
import * as soulRise from "../lib/pixelfx/fx/spawn/soul-rise.js";
import * as poof from "../lib/pixelfx/fx/spawn/poof.js";
import * as lootBeam from "../lib/pixelfx/fx/pickups/loot-beam.js";
import * as collectBurst from "../lib/pixelfx/fx/pickups/collect-burst.js";
import * as chestOpen from "../lib/pixelfx/fx/pickups/chest-open.js";
import * as flyingSkull from "../lib/pixelfx/fx/critters/flying-skull.js";
import * as wisp from "../lib/pixelfx/fx/critters/wisp.js";
import * as bat from "../lib/pixelfx/fx/critters/bat.js";
import * as snow from "../lib/pixelfx/fx/weather/snow.js";
import * as levelUp from "../lib/pixelfx/fx/ui/level-up.js";

export const MODS = {
  swordSlash, doubleSlash, spinSlash, thrust, heavyCleave, hammerSmash, scytheReap, spearSweep,
  fireball, flamePillar, meteor, torch, brazier, frostNova, frozen, stunned, burning,
  blinkIn, blinkOut, runeCircle, hitSpark, critHit, groundSlam, bluntHit, plasmaExplosion, implosion,
  darkExplosion, graspingHands, shadowFlames, heal, sunburst, holyPillar, earthSpike, soulRise, poof,
  lootBeam, collectBurst, chestOpen, flyingSkull, wisp, bat, snow, levelUp,
};

export { PAL };

export const COULEURS = {
  feu: PAL.fire,
  ombre: PAL.shadow,
  sang: PAL.blood,
  or: PAL.gold,
  soin: PAL.heal,
  glace: PAL.ice,
  arcane: PAL.arcane,
  cendre: ["#1a1418", "#2c2428", "#463a3c", "#655652", "#8a7a70", "#b4a294", "#d8c8b8"],
  braise: PAL.ember,
};

// liste des effets en cours
export const effets = [];

export function fx(nom, o = {}) {
  for (const k in o) if (o[k] === undefined) delete o[k];
  const e = createFx(MODS[nom], o);
  e.nom = nom;
  e.suit = o.suit || null;
  effets.push(e);
  return e;
}

export function majEffets(dt) {
  for (let i = effets.length - 1; i >= 0; i--) {
    const e = effets[i];
    if (e.suit) {
      e.options.x = e.suit.x + (e.dx || 0);
      e.options.y = e.suit.y + (e.dy || 0);
      if (e.suit.mort && !e.meta.loop) e.suit = null;
    }
    e.update(dt);
    if (e.done()) effets.splice(i, 1);
  }
}

export function dessineEffets(frame, couche) {
  for (const e of effets) e.draw(frame, couche);
}

export function viderEffets() {
  effets.length = 0;
}
