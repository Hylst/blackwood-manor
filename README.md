# Le Manoir Blackwood

Enquête paranormale dans un manoir abandonné. Explorez huit salles, scrutez les phénomènes, écoutez les esprits et survivez à la nuit.

Jeu HTML5 autonome, jouable dans le navigateur, sans compte et sans serveur de jeu.

## Commandes

Souris ou doigt pour choisir une salle et explorer. Les boutons à l'écran règlent le son, la lampe et les fiches d'investigation.

## Technique

React 19, TypeScript, Vite et Tailwind CSS 4. Le build est mono-fichier grâce à `vite-plugin-singlefile`. Les polices Creepster, Special Elite et Inter sont servies localement. Les images et les sons sont locaux. Aucune ressource externe n'est chargée au runtime.

## Build

```bash
npm ci
npm run build
```

Le build est produit dans `dist/` et se publie sur https://games.hylst.fr/blackwood-manor/.

## Licence

AGPL-3.0-or-later. Voir `LICENSE`.

## Crédits

Geoffroy Streit (Hylst), avec l'aide d'une IA.
