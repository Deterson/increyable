// Tous les textes français du jeu, repris du prototype.
import { CFG, GIVE_BOOST, GIVE_KEYS, cap, nextGoal } from '../engine/index.ts'
import type { Action, GameState, GiveKey, UpgradeKey } from '../engine/index.ts'
import { fmt, pct, times } from './format.ts'

export const ACTION_NAMES: Record<Action, string> = {
  extract: 'Extraire',
  shape: 'Façonner',
  sell: 'Vendre',
  cool: 'Refroidir',
}

export const UPGRADE_NAMES: Record<UpgradeKey, string> = {
  piste: 'Piste de plus',
  cell: 'Case de plus',
  ext: 'Extraction',
  fac: 'Façonnage',
  ven: 'Vente',
  qual: 'Qualité',
  cool: 'Isolation',
  tempo: 'Tempo',
  edit: 'Retouche',
  deleg: 'Déléguer',
  agent: 'Agent',
  sonde: 'Sonde',
  soin: 'Attention',
  charte: 'Charte',
  renon: 'Renoncer',
}

const less = (factor: number): string => Math.round((1 - factor) * 100) + ' %'

export const UPGRADE_DESCRIPTIONS: Record<UpgradeKey, string> = {
  piste: 'Une boucle de plus, qui partage les mêmes ressources.',
  cell: 'Une action de plus par piste.',
  ext: `Extraire rapporte ${times(CFG.factor.yield)}.`,
  fac: `Façonner traite ${times(CFG.factor.yield)}.`,
  ven: `Vendre écoule ${times(CFG.factor.yield)}, et le prix baisse moins vite.`,
  qual: `Prix de base +${Math.round((CFG.factor.qual - 1) * 100)} %.`,
  cool: `Chaque action chauffe ${less(CFG.factor.cool)} de moins.`,
  tempo: `Les boucles tournent ${less(CFG.factor.tempo)} plus vite.`,
  edit: 'Touche une case pour la changer sans réenregistrer.',
  deleg: 'Des agents copient ta machine. Tu ne verras plus les vrais chiffres.',
  agent: 'Reproduit ta machine ailleurs, tant qu’il reste appliqué.',
  sonde: 'Réduit l’erreur sur le coffre et sur les gains constatés.',
  soin: `+1 en réserve, et elle revient ${less(CFG.factor.soin)} plus vite.`,
  charte: `Les agents dérivent ${less(CFG.factor.charte)} moins vite.`,
  renon: 'La machine n’a plus vraiment besoin de toi.',
}

export const GIVE_NAMES: Record<GiveKey, string> = {
  col: 'Les couleurs',
  heat: 'La jauge de chaleur',
  pads: 'Tes mains',
  rec: 'L’enregistreur',
  num: 'Les chiffres',
  shop: 'Les améliorations',
  rep: 'Les agents',
}

export const GIVE_DESCRIPTIONS: Record<GiveKey, string> = {
  col: 'Les cases enregistrées deviennent toutes pareilles.',
  heat: 'La surchauffe existe toujours. Tu ne la vois plus venir.',
  pads: 'Plus aucune action manuelle.',
  rec: 'Les pistes restent telles quelles, pour toujours.',
  num: 'Le coffre n’affiche plus rien.',
  shop: 'La liste disparaît.',
  rep: 'Ils continuent sans toi, et dérivent sans toi.',
}

export const giveText = (k: GiveKey): string => `${GIVE_DESCRIPTIONS[k]} Gains ${times(GIVE_BOOST[k])}.`

export const AGENT_NAMES = ['Nora', 'Ilias', 'Maud', 'Sacha', 'Inès', 'Basile', 'Lou', 'Anton']

export const GIVE_INTRO =
  'Chaque renoncement est définitif et multiplie tous tes gains. Moins tu contrôles, plus la machine s’emballe.'

export const SHOP_EMPTY = 'Les améliorations apparaîtront ici avec tes premiers crédits.'

export function goalText(S: GameState): string {
  const g = nextGoal(S)
  const c = fmt(g.cost)
  switch (g.kind) {
    case 'rec':
      return 'Prochaine étape : l’enregistreur'
    case 'deleg':
      return `Objectif : déléguer, ${c} crédits` + (S.tracks.length < CFG.delegTracks ? ` et ${CFG.delegTracks} pistes` : '')
    case 'renon':
      return `Objectif : renoncer, ${c} crédits` + (S.agents.length < CFG.renonAgents ? ` et ${CFG.renonAgents} agents` : '')
    case 'give': {
      const left = GIVE_KEYS.length - S.gave.length
      return `Encore ${left} renoncement${left > 1 ? 's' : ''}, le prochain à ${c}`
    }
  }
}

export function rulesText(S: GameState): string {
  if (S.tracks.length < 1 || S.gave.includes('rec')) return ''
  return (
    (S.tracks.length > 1
      ? `Différentes sur le même temps : accord, ${times(CFG.accord[2]!)} à ${times(CFG.accord[4]!)}. Identiques sur le même temps (hachuré) : une seule compte. `
      : '') + 'La même deux fois de suite sur une piste (pâle) : moitié moins.'
  )
}

export const REC_BUTTON = (affordable: boolean): string =>
  affordable ? `Installer l’enregistreur, ${CFG.rec} crédits` : `Enregistreur, ${CFG.rec} crédits`

/** Messages affichés au joueur. Ils reçoivent l'état au moment de l'événement. */
export const MSG = {
  start: (keys: string[] | null): string =>
    'Extrais du brut, façonne-le en pièces, puis vends-les. ' +
    (keys ? `Clique sur les touches ci-dessous ou utilise ${keys[0]}, ${keys[1]} et ${keys[2]}.` : 'Touche les boutons ci-dessous.'),
  record: (key: string | null): string =>
    `Appuie sur le bouton ● de la piste${key ? ` (ou ${key})` : ''}, puis joue. Tes 16 prochains temps se répéteront tout seuls.`,
  resumed: 'Partie reprise.',
  affordRec: 'Tu as de quoi installer l’enregistreur.',
  jam: 'Surchauffe : tout s’arrête cinq secondes. La chaleur augmente le rendement, mais il ne faut pas toucher 100.',
  unlockCool: (key: string | null): string =>
    `Nouvelle action : Refroidir${key ? ` (${key})` : ''}. Elle fait baisser la chaleur, et elle s’enregistre comme les autres.`,
  arm: (S: GameState, track: number): string =>
    `Piste ${track + 1} prête. L’enregistrement part à ta première action. Maximum : ${cap(S)} actions.`,
  cancel: 'Enregistrement annulé, la piste n’a pas changé.',
  recorded: (track: number): string =>
    `Piste ${track + 1} enregistrée. Elle tourne sans toi. Tu peux toujours jouer par-dessus, ou la refaire.`,
  full: (S: GameState): string => `Cette piste est pleine (${cap(S)} actions). Vide une case ou achète « Case de plus ».`,
  noBase: 'Les agents copient ta machine, et elle ne gagne rien pour l’instant. Laisse tourner une boucle qui vend.',
  refused: 'Paiement refusé : il y avait moins que ce que tu croyais. La caisse ferme quelques secondes.',
  check: (S: GameState, agent: number): string => `${AGENT_NAMES[agent]} tourne en réalité à ${pct(S.agents[agent]!.e)}.`,
  spread: 'Tous les agents copient maintenant ta machine actuelle.',
  twoTracks: 'Deux pistes. Essaie de placer des actions différentes sur le même temps : c’est un accord, et il multiplie.',
  trackAdded: (n: number): string => `Piste ${n} ajoutée.`,
  edit: 'Touche une case d’une piste pour faire défiler les actions.',
  deleg:
    'Tu délègues. À partir d’ici, le coffre est une estimation et les agents racontent ce qu’ils veulent. Engage le premier.',
  renon: 'Il ne te reste qu’à lâcher prise. L’ordre compte : choisis ce dont tu peux te passer en premier.',
  give: (S: GameState, k: GiveKey): string =>
    S.gave.length < GIVE_KEYS.length ? `${GIVE_NAMES[k]} : c’est fini. Gains ${times(GIVE_BOOST[k])}.` : '',
  jump2: 'Acte 2 : engage des agents, surveille ceux qui enjolivent.',
  jump3: 'Acte 3 : choisis ce que tu abandonnes en premier.',
}
