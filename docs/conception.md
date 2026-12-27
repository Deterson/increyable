# Conception du jeu

Les valeurs exactes sont dans `prototype/index.html`, objets `CFG`, `UP` et `GIVE`. Ce document explique les règles et pourquoi elles existent.

## L'idée

Chaque mécanique naît du problème créé par la précédente, et les ressources se gênent entre elles. Inspiration : Universal Paperclips. Le jeu a une vraie fin.

1. **Les boucles.** L'automatisation vaut ce que vaut le jeu du joueur.
2. **La délégation.** On produit plus, mais on ne sait plus exactement ce qui se passe.
3. **Le renoncement.** On progresse en abandonnant le contrôle, jusqu'à un dernier bouton.

## Ressources et actions

| Action | Touche | Effet |
| --- | --- | --- |
| Extraire | D | Produit du brut |
| Façonner | F | Transforme le brut en pièces, une pour une, par lot limité |
| Vendre | J | Vend un lot de pièces contre des crédits ; chaque vente fait baisser le prix, qui remonte avec le temps |
| Refroidir | K | Baisse la chaleur ; débloquée après la première surchauffe |

Touches Q, S, D, F pour les quatre actions (la rangée de repos en AZERTY), R pour enregistrer. Sur téléphone, aucune touche n’est mentionnée.

**Chaleur.** Extraire, Façonner et Vendre chauffent. La chaleur redescend seule, proportionnellement à son niveau. Elle multiplie le rendement d'Extraire et de Façonner, et les crédits d'une Vente, de ×1 à 0 jusqu'à presque ×2 à l'approche de 100. À 100, tout s'arrête cinq secondes. Le joueur veut donc rester chaud sans toucher la limite.

## Les pistes

- Une boucle fait 16 temps de 0,5 s au départ, la même pour toutes les pistes. Jusqu'à 4 pistes.
- Une piste contient au plus une action par temps, et 4 actions au départ (12 au maximum).
- L'enregistrement commence à la première action du joueur, se cale sur le temps le plus proche, et s'arrête après 16 temps ou quand la piste est pleine. Les gestes ont aussi leur effet normal. L'ancienne piste reste intacte si on annule.
- L'amélioration Retouche permet de modifier une case directement ; un clic droit la vide.

À chaque temps, les actions sont résolues dans l'ordre Extraire, Façonner, Vendre, Refroidir, avec deux règles :

- **Accord.** Seulement après l’amélioration Accord (400 crédits, acte 1). 2, 3 ou 4 actions différentes sur le même temps : ×2, ×3 ou ×4 pour chacune, sauf Refroidir, qui compte dans l’accord sans en profiter. Une action jouée à la main profite de l'accord avec les pistes et n'est jamais pénalisée.
- **Répétition.** Sur une piste, la même action deux fois de suite (en boucle) : moitié moins.

Des actions identiques sur le même temps comptent et chauffent toutes, sans accord entre elles. L’accord et la répétition poussent vers des pistes décalées, en canon. L’amélioration **Fordisme** (acte 1) supprime la pénalité de répétition.

## Acte 2 : les agents

- Déléguer demande 3 pistes et 20 000 crédits.
- Le montant des crédits devient une estimation (± 30 %, réduite par les Sondes). Les achats utilisent le vrai montant. Un achat refusé bloque les achats 4 secondes.
- Gain d'un agent = moyenne des 3 dernières boucles au moment de la délégation ou de la dernière diffusion, sans les ventes à la main × efficacité × (1 + autonomie) × bonus de l'acte 3.
- L'efficacité part de 100 % et baisse jusqu'à un plancher de 15 %. Chaque agent a sa vitesse de dérive. L'autonomie, choisie par le joueur, augmente les gains et accélère la dérive.
- Chaque agent annonce une efficacité plus ou moins fausse, selon un trait fixe : honnête, menteur, ou modeste.
- L'attention (4 au départ, +1 toutes les 9 s) paie Vérifier (1), Recadrer (2) et Diffuser (2).

## Acte 3 : les renoncements

- Accessible avec 3 agents et 40 millions de crédits.
- Sept renoncements définitifs, dans l'ordre choisi par le joueur : couleurs, jauge de chaleur, mains, enregistreur, chiffres, améliorations, agents. Chacun multiplie les gains, de ×1,5 à ×4. Chaque renoncement coûte 3,5 fois le précédent.
- Les gains croissent aussi tout seuls, plus vite à chaque renoncement. Cela évite qu'un mauvais ordre bloque la fin de partie.
- Au son, chaque note reçoit un écho en triolet (tous les trois quarts de case) à l’entrée dans l’acte 3, et un de plus à chaque renoncement (huit au dernier). Les gains n’en tiennent pas compte.
- Après le septième, il ne reste que le bouton Arrêter : les pistes se taisent une à une, puis vient l'écran de fin.
- La phrase au-dessus du bouton dépend de la graine du joueur, gardée d’une partie à l’autre : chaque partie terminée passe à la suivante.

## Rythme mesuré

Par les robots de `sim/`, pas par des joueurs : environ 21 minutes avec des pistes en canon, 30 avec des pistes au hasard. Cet écart est voulu : bien composer doit payer.
