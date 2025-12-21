# Terres Cendrées

A small pixel art action-RPG that runs in the browser. The idea was to mix a souls-like (roll, stamina, flasks, bosses, losing your runes when you die) with the camera and controls of League of Legends: right-click to move, spells on Q W E R with cooldowns, and boss attack areas shown on the ground.

The game itself is in French.

![combat](docs/img/combat.png)

*Frost Nova (W) freezing three soldiers in the Ash Field.*

## Play

There's nothing to install, but since the game uses ES modules you need a small local server (opening `index.html` directly doesn't work):

```bash
npx serve .
# or: python3 -m http.server
```

Then open `http://localhost:3000` (or port 8000 with python).

To get a single HTML file that works on its own:

```bash
npm install
npm run build   # -> dist/index.html
```

## Controls

| Key | Action |
|---|---|
| Right click (hold) | Move |
| Left click | Sword attack, 3 hits in a row = combo |
| Space | Roll (invincible for ~0.3 s) |
| Q | Lame de Braise (Ember Blade): fireball |
| W | Nova de Givre (Frost Nova): freezes everything around you |
| E | Pas du Vide (Void Step): short teleport |
| R | Chute d'Étoile (Starfall): meteor (has to be unlocked) |
| D | Flask of tears (heal) |
| F | Interact (grace, chest, fog) |
| Esc | Pause |

Keys are read by their physical position, so on an AZERTY keyboard the spells are on A Z E R, like in LoL. The arrow keys also work for moving.

## The game

You start at the Chapelle de l'Aube Morte (Chapel of the Dead Dawn) and have to go kill Malkhar, the Ashen Lord, all the way up north. In between:

- **Champ des Cendres** (Ash Field), **Ruines de Velmor** (Velmor Ruins), **Bois des Pendus** (Hanged Men's Wood) and **Crypte Engloutie** (Sunken Crypt), with 5 enemy types (soldier, spearman, reaper that teleports behind you, black knight with a hammer, flying skull that shoots fireballs)
- **Ser Varric** in the Cour du Serment (Oath Courtyard), the first boss. He guards the gate to the north, and beating him unlocks the R spell
- **Malkhar** on the Trône Cendré (Ashen Throne), with a 2nd phase at 50% health (meteor rain, hands that root you, an explosion around him)

Like in Elden Ring:
- **sites of grace** restore your health and flasks, but they also bring the enemies back. That's where you spend runes to level up (Vigor, Mind, Endurance, Strength, Intelligence) and where you can travel between the graces you've found
- when you die, you drop all your runes where you died. You have to go back and get them, and if you die before that they're gone
- there are hidden chests (golden seeds to get more flasks, etc.)

![boss](docs/img/boss.png)

*Malkhar in phase 2: the red circles on the ground show where the meteors are going to land.*

![grace](docs/img/grace.png)

*The menu when you rest at a grace.*

Progress is saved in the browser's `localStorage`.

## How it's made

Everything is JavaScript, no game engine, in a low-resolution canvas (about 420x240, scaled up by whole pixels).

- **The effects** (slashes, spells, explosions, brazier fire...) come from [pixelfx](https://github.com/patch-gg/pixelfx), a library of pixel art effects written in code (MIT license, copied into `lib/pixelfx`). Each effect is used with `createFx(effect, { x, y, flip, angle, palette })` then `update(dt)` / `draw(frame)`. I only change the palettes (Malkhar's spells use `fire`, the skulls use `arcane`...)
- **The characters** use the pixelfx skeleton (`posed(pose)`): you give it where the hands and feet are and it works out the whole body in pixels. The attack animations are taken from the pixelfx melee effects (`act.poses`), and I made the walk, roll, casting etc. Each enemy type has its own palette (the dummy's colors get replaced). The bosses are just drawn at x2
- **The spell icons** in the HUD are rendered with the effects themselves, at the moment they look best
- **The map** is generated on load: round zones + corridors, warped with noise (`fbm`). Walls have a visible face on the bottom side to give the 3/4 top-down look. Lighting (braziers, graces) is computed only once and "baked" into the background image with Bayer dithering to keep a pixel look
- **The ground seen at an angle**: ground distances squash the vertical axis (`dy * 1.6`), so attack circles are ellipses and collisions match what you see
- **The sounds** are generated with the Web Audio API (filtered noise + oscillators), there are no audio files

```
src/
  main.js     loop, camera, rendering, graces, death / respawn
  monde.js    map generation, collisions, decor, lighting
  joueur.js   movement, combo, roll, spells, flasks
  ennemis.js  AI for the enemies and the two bosses
  perso.js    character drawing with the pixelfx skeleton
  hud.js      bars, spells, minimap, rest menu
  fx.js       loading the pixelfx effects
  etat.js     game state, attack areas, saving
  son.js      sound effects
  input.js    keyboard / mouse
```

## Problems I ran into

- at first, effects given `palette: undefined` crashed (it overrides the effect's default palette), now `fx()` removes empty options
- the play zones are warped with noise, and a zone's edge could stick out past the boss gate: you could walk around the fog. I wrote a small test that does a breadth-first search over the map to check that the courtyard and the throne can't be reached without going through the fog
- the boss stayed frozen mid-swing when the player died (its action wasn't being updated anymore)
- generating the background pixel by pixel (2400x1760) was slow, so I cached the ground type per 8 px cell, it now takes ~0.4 s

## Ideas for later

- a parry / riposte like in the souls games
- more spells to find in chests
- gamepad support
