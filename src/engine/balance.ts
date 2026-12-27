// Tous les nombres d'équilibrage, et seulement ici.
import type { Action, GiveKey, UpgradeKey } from './types.ts'

export const CFG = {
  /** Durée d'un temps, en secondes. */
  step: 0.5,
  /** Temps par boucle. */
  steps: 16,
  /** À l'acte 1, ce que fait chaque action de la machine selon le niveau de Puissance. Les gestes à la main ne changent pas. */
  power: [1, 2, 3, 4],
  /** Multiplicateur d'une action répétée deux fois de suite sur une piste. */
  mono: 0.5,
  /** Chaleur ajoutée par action. */
  heat: { extract: 4, shape: 5, sell: 3, cool: 0 } satisfies Record<Action, number>,
  heatMax: 100,
  /** Chaleur retirée par Refroidir. */
  cool: 16,
  /** Part de chaleur perdue par seconde. */
  passive: 0.08,
  /** Chaleur que la machine optimale aléatoire ne dépasse pas, pour laisser de la marge. */
  optimizeHeat: 98,
  /** Durée de la surchauffe, en secondes. */
  jam: 5,
  /** Rendement à chaud gagné par niveau d'Isolation. */
  coolYield: 0.1,
  /** Pendant la surchauffe, la chaleur redescend de heatMax à ce plancher. */
  jamFloor: 35,
  ext: 2,
  fac: 2,
  ven: 4,
  price: 1,
  /** Sensibilité du prix à la quantité vendue. */
  sens: 0.04,
  /** Constante de temps de remontée de la demande, en secondes. */
  demandTau: 9,
  /** Coût de la machine. */
  rec: 10,
  /** Actions par piste au départ. */
  baseCap: 4,
  delegCost: 20000,
  /** Pistes nécessaires pour déléguer. */
  delegTracks: 3,
  /** Agents nécessaires pour renoncer. */
  renonAgents: 3,
  /** Part du coût que les crédits doivent atteindre pour qu'une amélioration soit proposée. */
  reveal: 0.5,
  revealPivot: 0.25,
  giveCost: 400e6,
  /** Premier renoncement : multiple du coût de base. */
  giveFirst: 1.6,
  giveGrow: 3.5,
  /** Croissance propre de l'acte 3, par renoncement et par seconde. */
  run: 0.0018,
  tokenMax: 4,
  tokenEvery: 9,
  tokenCost: { check: 1, fix: 2, spread: 2, optimize: 2 },
  /** Secondes pendant lesquelles la vraie efficacité reste affichée. */
  known: { check: 12, fix: 3 },
  /** Dérive de base, par seconde. */
  drift: 0.0035,
  driftBase: 0.4,
  driftAuto: 2.6,
  effFloor: 0.15,
  autoStart: 30,
  /** Plage de la vitesse de dérive propre à chaque agent. */
  agentSpeed: { min: 0.6, span: 0.9 },
  /** Trait de chaque agent, dans l'ordre d'arrivée. */
  agentLies: [0.9, 0, 0.6, -0.4, 1, 0.3, 0.8, 0.1],
  /** Erreur sur les crédits selon le niveau de Sonde. */
  noise: [0.3, 0.18, 0.09, 0.04],
  noisePeriod: 6,
  noiseSmooth: 4,
  /** Secondes de blocage après un achat refusé. */
  lock: 4,
  /** Boucles gardées pour estimer le gain. */
  histLen: 3,
  rateSmooth: 8,
  /** Facteurs par niveau d'amélioration. */
  factor: {
    yield: 1.4,
    tempo: 0.9,
    /** Prix d'une pièce par niveau de Qualité, à pleine demande. */
    qual: 1.15,
    cool: 0.88,
    soin: 0.85,
    charte: 0.8,
  },
}

export interface UpgradeDef {
  base: number
  growth: number
  max: number
  /** Acte à partir duquel elle est disponible. */
  act?: 2
  /** Étape de bascule entre deux actes. */
  pivot?: true
}

// L'ordre des clés est l'ordre de départage des robots.
export const UPGRADES: Record<UpgradeKey, UpgradeDef> = {
  piste: { base: 40, growth: 7, max: 3 },
  cell: { base: 14, growth: 1.75, max: 8 },
  ext: { base: 10, growth: 2, max: 30 },
  fac: { base: 12, growth: 2, max: 30 },
  ven: { base: 15, growth: 2, max: 30 },
  qual: { base: 50, growth: 2.5, max: 30 },
  cool: { base: 60, growth: 2.3, max: 10 },
  tempo: { base: 200, growth: 3, max: 6 },
  erase: { base: 250, growth: 1, max: 1 },
  head: { base: 100, growth: 1, max: 1 },
  power: { base: 150, growth: 6, max: 3 },
  fordism: { base: 500, growth: 1, max: 1 },
  opti: { base: 5000, growth: 1, max: 1, act: 2 },
  deleg: { base: CFG.delegCost, growth: 1, max: 1, pivot: true },
  agent: { base: 3000, growth: 2.2, max: 8, act: 2 },
  sonde: { base: 6000, growth: 4, max: 3, act: 2 },
  soin: { base: 5000, growth: 2.6, max: 6, act: 2 },
  charte: { base: 8000, growth: 2.8, max: 5, act: 2 },
  renon: { base: CFG.giveCost, growth: 1, max: 1, act: 2, pivot: true },
}

/** Multiplicateur de gains de chaque renoncement. */
export const GIVE_BOOST: Record<GiveKey, number> = {
  col: 1.5,
  heat: 2,
  pads: 2,
  rec: 2.5,
  num: 2.5,
  shop: 3,
  rep: 4,
}

export const GIVE_KEYS = Object.keys(GIVE_BOOST) as GiveKey[]

/** Situations de départ des outils de test, pour sauter à un acte. */
export const JUMP = {
  /** Secondes simulées pour mesurer le gain de la machine. */
  settle: 60,
  act2: {
    ups: { piste: 3, cell: 4, ext: 6, fac: 6, ven: 6, qual: 4, cool: 3, tempo: 2, erase: 1, head: 1, deleg: 1 } as Partial<Record<UpgradeKey, number>>,
    cr: 6000,
    total: 20000,
    tracks: 4,
    actionsPerTrack: 8,
  },
  act3: {
    ups: { ext: 13, fac: 13, ven: 13, qual: 8, tempo: 4, cool: 5, sonde: 1, soin: 2, charte: 2, renon: 1 } as Partial<Record<UpgradeKey, number>>,
    agents: 6,
    cr: 470e6,
  },
}
