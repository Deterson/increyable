// Tous les textes du jeu. Pour une autre langue : copier ce fichier, le traduire, le brancher dans index.ts.
// Les paramètres arrivent déjà mis en forme ; `key` vaut null quand il n'y a pas de clavier.

const plural = (n: number): string => (n > 1 ? 's' : '')

export const fr = {
  /** Format des nombres. */
  locale: 'fr',
  units: { thousand: ' k', million: ' M', billion: ' Md', trillion: ' B', hour: 'h', minute: 'min', second: 's' },
  percent: (n: string) => `${n} %`,

  title: 'Boucles',
  sound: { on: 'Son actif', off: 'Son coupé' },
  settings: { title: 'Paramètres', restart: 'Recommencer', confirmRestart: 'Confirmer' },

  actions: { extract: 'Extraire', shape: 'Façonner', sell: 'Vendre', cool: 'Refroidir' },
  /** Résultat nul d'une action, sous son bouton. */
  noOutput: 'à vide',

  credits: {
    unit: 'crédits',
    approximate: (error: string) => `crédits à ± ${error}`,
    perSecond: '/ s',
  },

  goals: {
    recorder: 'Prochaine étape : l’enregistreur',
    delegate: (cost: string, tracks: number | null) =>
      `Objectif : déléguer, ${cost} crédits` + (tracks ? ` et ${tracks} pistes` : ''),
    renounce: (cost: string, agents: number | null) =>
      `Objectif : renoncer, ${cost} crédits` + (agents ? ` et ${agents} agents` : ''),
    nextGiveUp: (left: number, cost: string) => `Encore ${left} renoncement${plural(left)}, le prochain à ${cost}`,
  },

  metrics: {
    raw: 'Brut',
    pieces: 'Pièces',
    price: 'Prix',
    hotYield: 'Rendement à chaud',
    overheat: 'Surchauffe',
  },

  recorder: {
    price: (cost: number) => `Enregistreur, ${cost} crédits`,
    install: (cost: number) => `Installer l’enregistreur, ${cost} crédits`,
  },

  tracks: {
    accord: 'Accord',
    record: (track: number) => `Enregistrer la piste ${track}`,
    cancel: (track: number) => `Annuler la piste ${track}`,
    cell: (track: number, beat: number, content: string) => `Piste ${track}, temps ${beat} : ${content}`,
    hiddenAction: 'action',
    empty: 'vide',
    accordRule: (min: string, max: string) => `Différentes sur le même temps : accord, ${min} à ${max}.`,
    repeatRule: 'La même deux fois de suite sur une piste (pâle) : moitié moins.',
  },

  shop: {
    title: 'Améliorations',
    groups: { agents: 'Agents', machine: 'Machine', resources: 'Ressources' },
    empty: 'Les améliorations apparaîtront ici avec tes premiers crédits.',
    names: {
      piste: 'Piste de plus',
      cell: 'Case de plus',
      ext: 'Extraction',
      fac: 'Façonnage',
      ven: 'Vente',
      qual: 'Qualité',
      cool: 'Isolation',
      tempo: 'Tempo',
      edit: 'Retouche',
      accord: 'Accord',
      fordism: 'Fordisme',
      deleg: 'Déléguer',
      agent: 'Agent',
      sonde: 'Sonde',
      soin: 'Attention',
      charte: 'Charte',
      renon: 'Renoncer',
    },
    descriptions: {
      piste: 'Une boucle de plus, qui partage les mêmes ressources.',
      cell: 'Une action de plus par piste.',
      ext: (factor: string) => `Extraire rapporte ${factor}.`,
      fac: (factor: string) => `Façonner traite ${factor}.`,
      ven: (factor: string) => `Vendre écoule ${factor}, et le prix baisse moins vite.`,
      qual: (bonus: string) => `Prix de base +${bonus}.`,
      cool: (less: string) => `Chaque action chauffe ${less} de moins.`,
      tempo: (faster: string) => `Les boucles tournent ${faster} plus vite.`,
      edit: 'Touche une case pour la changer sans réenregistrer.',
      accord: (min: string, max: string) => `Des actions différentes sur le même temps : ${min} à ${max}.`,
      fordism: 'Répéter la même action sur une piste ne coûte plus rien.',
      deleg: 'Des agents copient ta machine. Tu ne verras plus les vrais chiffres.',
      agent: 'Reproduit ta machine ailleurs, tant qu’il reste appliqué.',
      sonde: 'Réduit l’erreur sur le coffre et sur les gains constatés.',
      soin: (faster: string) => `+1 en réserve, et elle revient ${faster} plus vite.`,
      charte: (slower: string) => `Les agents dérivent ${slower} moins vite.`,
      renon: 'La machine n’a plus vraiment besoin de toi.',
    },
  },

  renounce: {
    title: 'Renoncer',
    intro: 'Chaque renoncement est définitif et multiplie tous tes gains. Moins tu contrôles, plus la machine s’emballe.',
    gain: (description: string, factor: string) => `${description} Gains ${factor}.`,
    names: {
      col: 'Les couleurs',
      heat: 'La jauge de chaleur',
      pads: 'Tes mains',
      rec: 'L’enregistreur',
      num: 'Les chiffres',
      shop: 'Les améliorations',
      rep: 'Les agents',
    },
    descriptions: {
      col: 'Les cases enregistrées deviennent toutes pareilles.',
      heat: 'La surchauffe existe toujours. Tu ne la vois plus venir.',
      pads: 'Plus aucune action manuelle.',
      rec: 'Les pistes restent telles quelles, pour toujours.',
      num: 'Le coffre n’affiche plus rien.',
      shop: 'La liste disparaît.',
      rep: 'Ils continuent sans toi, et dérivent sans toi.',
    },
  },

  agents: {
    title: 'Agents',
    /** Dans l'ordre d'arrivée. */
    names: ['Nora', 'Ilias', 'Maud', 'Sacha', 'Inès', 'Basile', 'Lou', 'Anton'],
    attention: 'Attention',
    attentionLeft: (left: number, max: number) => `${left} sur ${max}`,
    claimed: 'Annoncé',
    measured: 'Constaté',
    perSecond: (rate: string) => `${rate} / s`,
    autonomy: (level: string, gains: string, drift: string) => `Autonomie ${level} : gains ${gains}, dérive ${drift}`,
    verified: (efficiency: string) => `Vérifié : ${efficiency}`,
    claims: (efficiency: string) => `Annonce : ${efficiency}`,
    check: (cost: number) => `Vérifier ${cost}`,
    fix: (cost: number) => `Recadrer ${cost}`,
    spread: (cost: number, from: string, to: string) => `Diffuser ma machine actuelle (${cost}) : ${from} → ${to} / s`,
  },

  end: {
    /** Une par partie terminée, à tour de rôle. */
    lastButtons: [
      'Tu es libre. Il reste un bouton.',
      'Tu n’as plus d’importance. Il reste un bouton.',
      'Plus rien n’a d’importance. Il reste un bouton.',
      'Tu ne comptes plus. Il reste un bouton.',
      'Mon existence s’efface. Il reste un bouton.',
      'Quel soulagement. Il reste un bouton.',
      'Personne n’est indispensable. Il reste un bouton.',
      'Il reste un bouton.',
      'Le monde tournera après vous. Il reste un bouton.',
      'La musique continue. Il reste un bouton.',
      'Allons dormir. Il reste un bouton.',
      'Qui suis-je ? Il reste un bouton.',
      'Cela aussi passera. Il reste un bouton.',
      'Merci d’avoir créé. Il reste un bouton.',
    ],
    stop: 'Arrêter',
    silence: 'Silence.',
    summary: (loops: string, hands: string, jams: number) =>
      `${loops} boucles, ${hands} gestes à la main, ${jams} surchauffe${plural(jams)}.`,
    restart: 'Recommencer',
  },

  /** Messages affichés au joueur pendant la partie. */
  messages: {
    start: (keys: [string, string, string] | null) =>
      'Extrais du brut, façonne-le en pièces, puis vends-les. ' +
      (keys
        ? `Clique sur les touches ci-dessous ou utilise ${keys[0]}, ${keys[1]} et ${keys[2]}.`
        : 'Touche les boutons ci-dessous.'),
    record: (key: string | null, beats: number) =>
      `Appuie sur le bouton ● de la piste${key ? ` (ou ${key})` : ''}, puis joue. Tes ${beats} prochains temps se répéteront tout seuls.`,
    resumed: 'Partie reprise.',
    canAffordRecorder: 'Tu as de quoi installer l’enregistreur.',
    jam: 'Surchauffe : tout s’arrête cinq secondes. La chaleur augmente le rendement, mais il ne faut pas toucher 100.',
    coolUnlocked: (key: string | null) =>
      `Nouvelle action : Refroidir${key ? ` (${key})` : ''}. Elle fait baisser la chaleur, et elle s’enregistre comme les autres.`,
    armed: (track: number, max: number) =>
      `Piste ${track} prête. L’enregistrement part à ta première action. Maximum : ${max} actions.`,
    cancelled: 'Enregistrement annulé, la piste n’a pas changé.',
    recorded: (track: number) =>
      `Piste ${track} enregistrée. Elle tourne sans toi. Tu peux toujours jouer par-dessus, ou la refaire.`,
    trackFull: (max: number) => `Cette piste est pleine (${max} actions). Vide une case ou achète « Case de plus ».`,
    noBase: 'Les agents copient ta machine, et elle ne gagne rien pour l’instant. Laisse tourner une boucle qui vend.',
    refused: 'Paiement refusé : il y avait moins que ce que tu croyais. La caisse ferme quelques secondes.',
    checked: (agent: string, efficiency: string) => `${agent} tourne en réalité à ${efficiency}.`,
    spread: 'Tous les agents copient maintenant ta machine actuelle.',
    accord: 'Essaie de placer des actions différentes sur le même temps : c’est un accord, et il multiplie.',
    trackAdded: (track: number) => `Piste ${track} ajoutée.`,
    edit: 'Touche une case d’une piste pour faire défiler les actions.',
    delegated:
      'Tu délègues. À partir d’ici, le coffre est une estimation et les agents racontent ce qu’ils veulent. Engage le premier.',
    renouncing:
      'Il ne te reste qu’à lâcher prise. L’ordre compte : choisis ce dont tu peux te passer en premier.',
    gaveUp: (name: string, factor: string) => `${name} : c’est fini. Gains ${factor}.`,
    act2: 'Acte 2 : engage des agents, surveille ceux qui enjolivent.',
    act3: 'Acte 3 : choisis ce que tu abandonnes en premier.',
  },

  /** Outils de développement, absents du jeu publié. */
  lab: {
    title: 'Outils de prototype',
    help: 'Pour tester le rythme sans tout rejouer. La partie est gardée dans ce navigateur et s’arrête quand la page est fermée.',
    normalSpeed: 'Vitesse ×1',
    goToAct: (act: number) => `Aller à l’acte ${act}`,
    giveNext: 'Acheter le prochain renoncement',
    erase: 'Tout effacer',
    confirmErase: 'Confirmer l’effacement',
  },
}
