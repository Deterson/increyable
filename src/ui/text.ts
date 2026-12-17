import type { Action, GiveKey, UpgradeKey } from '../engine/index.ts'

export const ACTION_NAMES: Record<Action, string> = {
  D: 'Extraire',
  F: 'Façonner',
  J: 'Vendre',
  K: 'Refroidir',
}

export const UPGRADE_NAMES: Record<UpgradeKey, string> = {
  piste: 'Piste',
  cell: 'Case',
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

export const GIVE_NAMES: Record<GiveKey, string> = {
  col: 'Les couleurs',
  heat: 'La jauge',
  pads: 'Tes mains',
  rec: 'L’enregistreur',
  num: 'Les chiffres',
  shop: 'Les améliorations',
  rep: 'Les agents',
}

export const AGENT_NAMES = ['Nora', 'Ilias', 'Maud', 'Sacha', 'Inès', 'Basile', 'Lou', 'Anton']

export const GOAL_NAMES = {
  rec: 'Enregistreur',
  deleg: 'Déléguer',
  renon: 'Renoncer',
} as const
