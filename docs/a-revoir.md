# À revoir

Points repérés sur le prototype. Aucun n'est tranché.

## Mécaniques

1. **Vérifier ne sert presque à rien.** Recadrer révèle aussi la vraie efficacité et corrige l'agent, pour un point de plus. Piste proposée : Recadrer ne révèle plus rien, et recadrer un agent qui allait bien le fait dériver plus vite.
2. **Des renoncements trop faciles.** Perdre les couleurs ou ses mains ne coûte presque rien à ce stade. Les sept devraient faire hésiter.
3. **La chaleur s'efface.** Avec des pistes en canon où Refroidir revient aussi souvent que les autres, elle reste près de 0 et la tension disparaît. À vérifier avec de vrais joueurs : retirer des Refroidir devrait être récompensé.
4. **Réenregistrer en vaut-il la peine ?** Question centrale de l'acte 1. Si les joueurs laissent tourner leur première piste, c'est là qu'il faut travailler d'abord.

## Clarté

5. Les agents copient une machine figée jusqu'à la prochaine diffusion, et le jeu ne le dit pas assez.
6. La différence entre ce qu'un agent annonce et la réalité n'est pas expliquée au premier agent.
7. « Coffre » et « crédits » désignent la même chose. Garder un seul mot.

## Manques

8. Rien n'avance quand la page est fermée. Décider si c'est voulu.
9. Pas d'export ni d'import de sauvegarde.
10. Le moteur du prototype utilise `Math.random` et une file d'événements globale : à remplacer par une graine et un retour explicite.
11. Nom définitif, nom de domaine et hébergement.
