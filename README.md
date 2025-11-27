# Terres Cendrées

Un petit action-RPG en pixel art dans le navigateur. L'idée c'était de mélanger un souls-like (roulade, endurance, fioles, boss, on perd ses runes quand on meurt) avec la vue et les contrôles de League of Legends : clic droit pour se déplacer, des sorts sur Q W E R avec des cooldowns, et les zones d'attaque des boss affichées au sol.

![combat](docs/img/combat.png)

*La Nova de Givre (W) qui gèle trois soldats dans le Champ des Cendres.*

## Jouer

Il n'y a rien à installer, mais comme le jeu utilise des modules ES il faut un petit serveur local (ouvrir `index.html` directement ne marche pas) :

```bash
npx serve .
# ou : python3 -m http.server
```

Puis ouvrir `http://localhost:3000` (ou 8000 avec python).

Pour avoir un seul fichier HTML qui marche tout seul :

```bash
npm install
npm run build   # -> dist/index.html
```

## Contrôles

| Touche | Action |
|---|---|
| Clic droit (maintenu) | Se déplacer |
| Clic gauche | Attaque à l'épée, 3 coups de suite = combo |
| Espace | Roulade (invincible pendant ~0,3 s) |
| Q | Lame de Braise : boule de feu |
| W | Nova de Givre : gèle autour de soi |
| E | Pas du Vide : téléportation courte |
| R | Chute d'Étoile : météore (à débloquer) |
| D | Fiole de larmes (soin) |
| F | Interagir (grâce, coffre, brume) |
| Échap | Pause |

Les touches sont lues par leur position physique, donc sur un clavier AZERTY les sorts sont sur A Z E R comme dans LoL. Les flèches marchent aussi pour se déplacer.

## Le jeu

On commence à la Chapelle de l'Aube Morte et il faut aller tuer Malkhar, le Seigneur Cendré, tout au nord. Entre les deux :

- **Champ des Cendres**, **Ruines de Velmor**, **Bois des Pendus** et **Crypte Engloutie**, avec 5 types d'ennemis (soldat, lancier, faucheur qui se téléporte dans le dos, chevalier noir avec un marteau, crâne volant qui tire des boules de feu)
- **Ser Varric** dans la Cour du Serment, le premier boss. Il garde la porte vers le nord et quand on le bat on débloque le sort R
- **Malkhar** sur le Trône Cendré, avec une 2e phase à 50 % de vie (pluie de météores, mains qui immobilisent, explosion autour de lui)

Comme dans Elden Ring :
- les **sites de grâce** remettent la vie et les fioles, mais font aussi revenir les ennemis. C'est là qu'on dépense les runes pour monter de niveau (Vigueur, Esprit, Endurance, Force, Intelligence) et qu'on peut voyager entre les grâces découvertes
- si on meurt, on lâche toutes ses runes là où on est mort. Il faut aller les rechercher, et si on meurt avant elles sont perdues
- il y a des coffres cachés (graines dorées pour avoir plus de fioles, etc.)

![boss](docs/img/boss.png)

*Malkhar en phase 2 : les cercles rouges au sol montrent où les météores vont tomber.*

![grace](docs/img/grace.png)

*Le menu quand on se repose à une grâce.*

La progression est sauvegardée dans le `localStorage` du navigateur.

## Comment c'est fait

Tout est en JavaScript, sans moteur de jeu, dans un canvas en basse résolution (environ 420x240, agrandi en pixels entiers).

