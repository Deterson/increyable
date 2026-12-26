# Idées à trancher

Rien ici n'est implémenté.

## 1. Composer librement

**But :** qu'on place les actions où ça sonne bien, sans chercher le canon optimal.

Retirer l'Accord et la répétition ne suffit pas. La place d'une case compte encore un peu : le prix remonte entre deux ventes, la chaleur redescend entre deux cases, et l'ordre des temps décide s'il y a du brut à façonner.

### Ma recommandation : compter par boucle

On continue de jouer les cases une à une (son, animation), mais les gains se calculent sur la boucle entière, à partir du seul **nombre** de cases de chaque action.

- **Chaîne :** la production est limitée par le maillon le plus faible entre Extraire, Façonner et Vendre. Une amélioration déplace ce maillon, donc on recompose de temps en temps.
- **Chaleur :** plus il y a de cases chaudes, plus la machine tourne chaud et rapporte. Refroidir sert à rester sous 100.
- **Choix qui reste :** les cases sont comptées (4 à 12 par piste). Combien pour chaque action ? Leur place est libre.

### Variante : rendement par piste

| Version | La 1re, 2e, 3e case d'une même action sur une piste vaut | Effet |
| --- | --- | --- |
| Linéaire | 100 %, 100 %, 100 % | Le plus lisible, chacun fait ce qu'il veut |
| Décroissant | 100 %, 85 %, 70 % | Pousse à mélanger sur chaque piste |
| Croissant | 100 %, 115 %, 130 % | Pousse à spécialiser : une basse, une mélodie |

Je prendrais **linéaire** : les deux autres redonnent une « bonne » façon de composer.

### Ce que ça change

- **Accord et Fordisme** n'ont plus de sens. On les retire, ou l'Accord devient une récompense seulement sonore (les notes s'harmonisent), ou un simple « tout ×2 ».
- **Durée :** l'écart canon / hasard disparaît, et il faut rééquilibrer les prix.
- **Recomposer** reste utile quand le maillon faible change.

## 2. Rejouer

| Idée | En jeu | Effort |
| --- | --- | --- |
| **La piste fantôme** | Ta dernière boucle avant « Arrêter » revient à la partie suivante : une 5e piste pâle, intouchable, qui joue et rapporte un peu. Les fantômes s'empilent. | Moyen |
| **Un souvenir** | À la fin, tu choisis une seule chose à garder : commencer avec l'enregistreur, une piste de plus, un agent honnête, la Retouche… | Moyen |
| **Nouvelle gamme** | Chaque partie finie débloque une gamme (mineure, pentatonique, orientale) ou des instruments. | Faible |
| **Bonus simple** | +25 % de gains par partie finie. | Faible |
| **Défis** | Finir sans Recadrer, sans améliorations de base, en moins de 15 minutes. | Moyen |
| **L'ordre compte** | L'ordre des renoncements change le son de la fin et la partie suivante. | Élevé |

Je combinerais **la piste fantôme** et **un souvenir** : la première raconte quelque chose et donne envie de soigner sa musique avant de partir, le second rend la partie suivante différente.

## 3. Autres phrases de fin

- « Tout continue sans toi. Il reste un bouton. »
- « On n'a plus besoin de tes mains. Il reste un bouton. »
- « La musique se passe très bien de toi. Il reste un bouton. »
- « Plus personne ne regarde. Il reste un bouton. »
- « Tu as tout donné. Il reste un bouton. »
- « C'était bien, non ? Il reste un bouton. »
- « Tu peux dormir. Il reste un bouton. »
- « Qui jouait, déjà ? Il reste un bouton. »
- « Ça tourne. Ça tournera. Il reste un bouton. »
- « Merci pour tout. Il reste un bouton. »
