import { CFG, GIVE_BOOST, GIVE_KEYS, UPGRADES } from './balance.ts'
import type { Waived } from './tracks.ts'
import type { Action, BuyKey, GameState, GiveKey, UpgradeKey } from './types.ts'

export function fresh(seed: number, replay = 0): GameState {
  return {
    seed: seed | 0,
    replay,
    // Chaque partie a son propre hasard ; la première suit la graine elle-même.
    rng: (seed + Math.imul(replay, 0x9e3779b9)) | 0,
    t: 0,
    step: 0,
    acc: 0,
    brut: 0,
    pieces: 0,
    cr: 0,
    total: 0,
    heat: 0,
    jam: 0,
    dem: 1,
    tracks: [],
    ups: {},
    seen: {},
    act: 1,
    agents: [],
    tokens: CFG.tokenMax,
    auto: CFG.autoStart,
    bp: 0,
    nz: 0,
    nzT: 0,
    nzG: 0,
    gave: [],
    loops: 0,
    own: 0,
    hist: [],
    rate: 0,
    flags: { cool: false },
    lock: 0,
    over: false,
    lost: false,
    jams: 0,
    hands: 0,
    inc: 0,
    run: 1,
  }
}

/**
 * La partie qui suit `S`, avec la même graine. Elle ne compte comme une nouvelle partie que si le joueur
 * avait atteint la fin : il a alors lu sa phrase.
 */
export const nextGame = (S: GameState): GameState => fresh(S.seed, S.replay + (S.gave.length === GIVE_KEYS.length ? 1 : 0))

/** Laquelle de `count` phrases montrer à la fin : la graine choisit la première, puis elles se suivent. */
export const endPhrase = (S: GameState, count: number): number => ((S.seed >>> 0) + S.replay) % count

export const lv = (S: GameState, k: UpgradeKey): number => S.ups[k] ?? 0

export const waived = (S: GameState): Waived => ({ mono: lv(S, 'fordism') > 0 })

export const cost = (S: GameState, k: BuyKey): number =>
  k === 'rec' ? CFG.rec : Math.round(UPGRADES[k].base * Math.pow(UPGRADES[k].growth, lv(S, k)))

/** Actions maximum par piste. */
export const cap = (S: GameState): number => CFG.baseCap + lv(S, 'cell')

/** Rendement à chaud : ×1 à froid, près de ×2 à la limite, le tout relevé par l'Isolation. */
export const hotYield = (S: GameState, heat = S.heat): number =>
  1 + CFG.coolYield * lv(S, 'cool') + Math.min(heat, CFG.heatMax) / CFG.heatMax

/** Ce qu'une action produit, traite ou écoule selon ses améliorations, avant tout multiplicateur. */
export const output = (S: GameState, k: 'extract' | 'shape' | 'sell'): number => {
  const [base, up] = ({ extract: [CFG.ext, 'ext'], shape: [CFG.fac, 'fac'], sell: [CFG.ven, 'ven'] } as const)[k]
  return base * Math.pow(CFG.factor.yield, lv(S, up))
}

/** Chaleur ajoutée par une action. */
export const heatOf = (S: GameState, k: Action): number => CFG.heat[k] * Math.pow(CFG.factor.cool, lv(S, 'cool'))

/**
 * Vente de `n` pièces à la demande `dem` : les crédits avant rendement, et la demande qui reste.
 * Le prix est érodé par la demande, puis le bonus de Qualité s'ajoute sur chaque pièce.
 * Une vente puissante écoule plus de pièces sans faire chuter le prix davantage.
 */
export function sale(S: GameState, dem: number, n: number, power: number): { money: number; dem: number } {
  const q = CFG.sens / Math.pow(CFG.factor.yield, lv(S, 'ven'))
  const left = Math.exp((-q * n) / power)
  return { money: (CFG.price * power * dem * (1 - left)) / q + priceBonus(S) * n, dem: dem * left }
}

/** Nombre de fois que compte une action de la machine. La Puissance ne vaut qu'à l'acte 1. */
export const powerMult = (S: GameState): number => (S.act === 1 ? CFG.power[lv(S, 'power')]! : 1)

export const stepDur = (S: GameState): number => CFG.step * Math.pow(CFG.factor.tempo, lv(S, 'tempo'))

/** Multiplicateur de gains issu de l'acte 3. */
export const boost = (S: GameState): number => S.gave.reduce((a, k) => a * GIVE_BOOST[k], S.run)

export const priceBonus = (S: GameState): number => CFG.price * (Math.pow(CFG.factor.qual, lv(S, 'qual')) - 1)

/** Prix d'une pièce à vendre maintenant : la demande l'érode, pas le bonus de Qualité. */
export const price = (S: GameState): number => CFG.price * S.dem + priceBonus(S)

/** Erreur relative sur les crédits affichés. */
export const err = (S: GameState): number => (S.act < 2 ? 0 : (CFG.noise[lv(S, 'sonde')] ?? 0))

/** Crédits tels que le joueur les voit. */
export const shown = (S: GameState): number => S.cr * (1 + S.nz * err(S))

export const giveCost = (S: GameState): number =>
  CFG.giveCost * CFG.giveFirst * Math.pow(CFG.giveGrow, S.gave.length)

export const gone = (S: GameState, k: GiveKey): boolean => S.gave.includes(k)

/** Gain par seconde d'une machine, moyenne des dernières boucles. */
export const bpNow = (S: GameState): number =>
  S.hist.length ? S.hist.reduce((a, b) => a + b, 0) / S.hist.length : 0

/** Efficacité annoncée par un agent. */
export const said = (g: { e: number; lie: number }): number =>
  Math.max(0.05, Math.min(1, g.e + (1 - g.e) * g.lie))

export type Affordability = 'yes' | 'maybe' | 'no'

/** Le joueur peut-il payer, d'après ce qu'il voit ? « maybe » : seulement si l'estimation est trop basse. */
export function canAfford(S: GameState, c: number): Affordability {
  if (gone(S, 'num')) return 'maybe'
  const e = err(S)
  const v = shown(S)
  if (v / (1 + e) >= c) return 'yes'
  if (e && v / (1 - e) >= c) return 'maybe'
  return 'no'
}

export interface Goal {
  kind: 'rec' | 'deleg' | 'renon' | 'give'
  cost: number
}

/** Prochaine étape visée par le joueur. */
export function nextGoal(S: GameState): Goal {
  if (!S.tracks.length) return { kind: 'rec', cost: CFG.rec }
  if (S.act === 1) return { kind: 'deleg', cost: CFG.delegCost }
  if (S.act === 2) return { kind: 'renon', cost: CFG.giveCost }
  return { kind: 'give', cost: giveCost(S) }
}

/** Perte d'efficacité par seconde et par unité de vitesse d'agent. */
export const drift = (S: GameState): number => {
  const a = S.auto / 100
  return CFG.drift * (CFG.driftBase + CFG.driftAuto * a * a) * Math.pow(CFG.factor.charte, lv(S, 'charte'))
}

/** Gain par seconde d'un agent à pleine efficacité. */
export const agentBase = (S: GameState): number => S.bp * (1 + S.auto / 100) * boost(S)
