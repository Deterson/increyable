# Conception du jeu

Les valeurs exactes sont dans `prototype/index.html`, objets `CFG`, `UP` et `GIVE`. Ce document explique les règles et pourquoi elles existent.

## L'idée

Chaque mécanique naît du problème créé par la précédente, et les ressources se gênent entre elles. Inspiration : Universal Paperclips. Le jeu a une vraie fin.

1. **Les boucles.** L'automatisation vaut ce que vaut la machine que le joueur compose.
2. **La délégation.** On produit plus, mais on ne sait plus exactement ce qui se passe.
3. **Le renoncement.** On progresse en abandonnant le contrôle, jusqu'à un dernier bouton.

## Ressources et actions

| Action | Touche | Effet |
| --- | --- | --- |
| Extraire | D | Produit du brut |
| Façonner | F | Transforme le brut en pièces, une pour une, par lot limité |
| Vendre | J | Vend un lot de pièces contre des crédits ; chaque vente fait baisser le prix, qui remonte avec le temps. Chaque niveau de Qualité monte le prix de 15 % ; ce gain s’ajoute après la baisse, qui ne l’entame pas |
| Refroidir | K | Baisse la chaleur ; débloquée après la première surchauffe |

Touches Q, S, D, F pour les quatre actions (la rangée de repos en AZERTY). Sur téléphone, aucune touche n’est mentionnée.

**Chaleur.** Extraire, Façonner et Vendre chauffent. La chaleur redescend seule, proportionnellement à son niveau. Elle multiplie le rendement d'Extraire et de Façonner, et les crédits d'une Vente, de ×1 à 0 jusqu'à presque ×2 à l'approche de 100. Chaque niveau d'Isolation (dix au plus) ajoute 0,1 à ce rendement, à froid comme à chaud. À 100, tout s'arrête cinq secondes. Le joueur veut donc rester chaud sans toucher la limite.

## Les pistes

- Une boucle fait 16 temps de 0,5 s au départ, la même pour toutes les pistes. Jusqu'à 4 pistes.
- Une piste contient au plus une action par temps, et 4 actions au départ (12 au maximum).
- La machine tourne et rapporte dès son installation, en silence. L’amélioration **Tête de lecture** (100 crédits) fait entendre ses actions, sans rien changer aux gains.
- **Machine optimale aléatoire** (débloquée par l’amélioration **Optimisation**, 5 000 crédits, proposée après le Fordisme et le premier agent ; 2 tokens par usage) : pose le dosage d’actions qui rapporte le plus avec les améliorations du moment. Le dosage est calculé sur le flux d’une boucle établie : Extraire et Façonner fournissent ce que les Ventes écoulent, pour que le stock de pièces ne baisse pas (sauf si une seule Vente dépasse ce que toute la machine peut fabriquer), et la chaleur reste sous 98. Chaque sorte d’action est répartie à intervalles réguliers, les Refroidir d’abord, avec un départ tiré au hasard à chaque clic. La machine n’est plus optimale après un achat qui change la cadence ou les quantités : il faut recliquer.
- **Puissance I, II, III** (acte 1 seulement, les agents copient la machine sans elle) : chaque action de la machine compte 2, 3 puis 4 fois (sauf Refroidir), sans chauffer davantage. Une vente puissante écoule plus de pièces sans faire chuter le prix davantage. Les gestes à la main ne changent pas.
- La **machine** (10 crédits) donne la première piste. On pose une action sur une case d’un clic, et on la change en recliquant. La vider demande l’amélioration **Suppression de case** : clic droit, ou clics successifs jusqu’à la case vide.

À chaque temps, les actions sont résolues dans l'ordre Extraire, Façonner, Vendre, Refroidir, avec une règle :

- **Répétition.** Sur une piste, la même action deux fois de suite (en boucle) : moitié moins.

Des actions sur un même temps ne se gênent pas et ne se renforcent pas. L’amélioration **Fordisme** (acte 1) supprime la pénalité de répétition.

## Acte 2 : les agents

- Déléguer demande 3 pistes et 20 000 crédits.
- Le montant des crédits devient une estimation (± 30 %, réduite par les Sondes). Les achats utilisent le vrai montant. Un achat refusé bloque les achats 4 secondes.
- Gain d'un agent = moyenne des 3 dernières boucles au moment de la délégation ou de la dernière diffusion, sans les ventes à la main × efficacité × (1 + autonomie) × bonus de l'acte 3.
- L'efficacité part de 100 % et baisse jusqu'à un plancher de 15 %. Chaque agent a sa vitesse de dérive. L'autonomie, choisie par le joueur, augmente les gains et accélère la dérive.
- La barre d’un agent montre aussi la dérive possible : de la valeur affichée jusqu’au pire cas depuis la dernière vérification.
- Chaque agent annonce une efficacité plus ou moins fausse, selon un trait fixe : honnête, menteur, ou modeste.
- Les **tokens** (4 au départ, +1 toutes les 9 s) paient Vérifier (1), Recadrer (2), Diffuser (2) et la machine optimale (2).

## Acte 3 : les renoncements

- Accessible avec 3 agents et 400 millions de crédits.
- Sept renoncements définitifs, dans l'ordre choisi par le joueur : couleurs, jauge de chaleur, aucune action au clic de souris, machine, chiffres, améliorations, agents. Chacun multiplie les gains, de ×1,5 à ×4. Chaque renoncement coûte 3,5 fois le précédent.
- Les gains croissent aussi tout seuls, plus vite à chaque renoncement. Cela évite qu'un mauvais ordre bloque la fin de partie.
- Renoncer au clic avant tout le reste perd la partie (« Signal perdu ») : tout se grise et s'arrête, et seuls les paramètres permettent de recommencer. Il ne se prend donc qu'en dernier.
- Au son, chaque note reçoit un écho en triolet (tous les trois quarts de case) à l’entrée dans l’acte 3, et un de plus à chaque renoncement (huit au dernier). Les gains n’en tiennent pas compte.
- Après le septième, il ne reste que le bouton Arrêter : le fond bleu s'enfonce dans le noir et un passe-bas se ferme sur tout le son en une minute. Arrêter le rouvre en une seconde et double les échos ; les pistes se taisent une à une, puis vient l'écran de fin.
- La phrase au-dessus du bouton dépend de la graine du joueur, gardée d’une partie à l’autre : chaque partie terminée passe à la suivante.

## Rythme mesuré

Par les robots de `sim/`, pas par des joueurs : environ 35 minutes avec des pistes en canon, 45 avec des pistes au hasard.
