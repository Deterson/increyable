# Increyable

Jeu incrémental en français, jouable dans le navigateur. On pose des actions sur des pistes qui se répètent, puis on délègue, puis on renonce à l'interface.

- Règles du jeu et intentions : `docs/conception.md`. À lire avant de toucher au moteur.
- Défauts connus et décisions en attente : `docs/a-revoir.md`.
- Prochaines étapes : `TODO.md`.
- Domaine, hébergement ou lien avec la vitrine : lire `../gerzud.fr/ARCHITECTURE.md` (https://github.com/Deterson/gerzud.fr/blob/main/ARCHITECTURE.md).
- `prototype/` est la référence jouable. On s'y compare, on ne le modifie pas et on ne copie pas sa structure.

## Pile

Vue 3, TypeScript strict, Vite. Vitest pour le moteur, Playwright pour quelques parcours. Site statique, sans backend ni compte.

## Architecture

- `src/engine/` : le moteur. TypeScript pur : aucun import de Vue, aucun accès au DOM, à `Date`, à `localStorage` ni à `Math.random`. Le temps et la graine aléatoire lui sont donnés.
- `src/engine/balance.ts` : tous les nombres d'équilibrage, et seulement là.
- `src/ui/` : composants Vue. Ils affichent l'état et envoient des commandes ; aucune règle du jeu.
- `src/save/` : sauvegarde versionnée, avec une migration par changement de format.
- `sim/` : robots qui jouent une partie entière sans interface.

Le moteur ne renvoie que des noms et des événements ; les textes français vivent côté interface.

Usage du moteur : `fresh(graine)` crée la partie, `nextGame(S)` la suivante avec la même graine, `tick(S, dt)` la fait avancer, les commandes (`press`, `buy`, `optimize`, `giveUp`, `check`, `fix`, `spread`, `cycle`, `clear`, `silenceNext`) renvoient `{ ok, events }`. L'état est modifié en place. Le générateur aléatoire est dans l'état (`S.rng`).

## Règles de travail

- Une règle du jeu modifiée = un test du moteur modifié.
- Un nombre d'équilibrage modifié = relancer la simulation et donner les durées avant et après.
- Ne pas trancher seul un point de `docs/a-revoir.md` : proposer, puis attendre la réponse.
- Noms dans le code en anglais, textes du jeu en français, tutoiement.
- Jouable au clavier, à la souris et au doigt, dès 360 px de large, en thème clair et sombre.
- Pas de nouvelle dépendance sans la justifier.

La version du jeu (affichée à côté du nom) est le champ `version` de `package.json`, repris par `src/ui/version.ts`.

## Commandes

```
npm install
npm run dev          # serveur de développement
npm test             # Vitest : moteur et robots
npm run typecheck    # vue-tsc
npm run sim          # robots, 5 graines par agencement ; ajouter -- 10 --detail pour plus de détail
npm run build        # typecheck puis site statique dans dist/
```

Playwright n'est pas encore installé : à ajouter avec les premiers parcours.

## Interface

- `src/ui/game.ts` : contrôleur. Il donne le temps au moteur (animation, et un Worker dans `ticker.ts` quand l'onglet est caché), relaie les commandes, sauvegarde toutes les 5 s, joue le son et lit le clavier (lettres dans `src/ui/keys.ts`). L'état du moteur est dans un `shallowRef` republié à chaque image.
- `src/ui/components/` : un composant par zone (en-tête, machine, pistes, pads, agents, renoncements, améliorations, paramètres, fin). `LabTools.vue` (vitesse, saut à un acte, effacement) n'existe qu'en développement.
- `src/ui/i18n/fr.ts` : tous les textes du jeu, repris du prototype (messages de découverte, descriptions des améliorations et des renoncements, règles sous les pistes). Aucun texte visible ailleurs. `src/ui/text.ts` les compose avec l’état et `balance.ts`, d’où viennent les nombres cités. Le contrôleur transforme les événements du moteur en messages (`announce` dans `game.ts`). Le jeu assume ces textes d'aide, malgré la règle générale « pas de texte explicatif ».
- `src/ui/style.css` : thème clair et sombre, couleurs qui se désaturent avec les renoncements (`--f`).
- `src/save/` : sauvegarde versionnée dans `localStorage` (`increyable-save`). Un changement du format de `GameState` demande une entrée dans `MIGRATIONS` et un test.
