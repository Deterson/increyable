// Robot qui joue une partie entière sans interface.
import {
  CFG,
  GIVE_KEYS,
  UPGRADES,
  avail,
  bpNow,
  buy,
  canon,
  cap,
  cost,
  emptyTrack,
  fix,
  fresh,
  giveCost,
  giveUp,
  gone,
  nextRandom,
  press,
  spread,
  tick,
} from '../src/engine/index.ts'
import type { Action, BuyKey, GameState, GiveKey, UpgradeKey } from '../src/engine/index.ts'

/** Pistes bien agencées (canon) ou posées au hasard. */
export type Layout = 'accords' | 'hasard'

export interface Report {
  layout: Layout
  seed: number
  finished: boolean
  minutes: number
  jams: number
  gave: number
  act: number
  rate: number
  ups: GameState['ups']
  marks: string[]
}

const DT = 0.05
const LIMIT = 5400
const POOL: Action[] = ['extract', 'shape', 'sell', 'extract', 'shape', 'cool']
/** Ordre dans lequel le robot renonce. */
const GIVE_ORDER: GiveKey[] = ['col', 'num', 'heat', 'pads', 'rec', 'shop', 'rep']
const UPGRADE_KEYS = Object.keys(UPGRADES) as UpgradeKey[]

export const fmt = (x: number): string => (x > 1e4 ? (x / 1e3).toFixed(0) + 'k' : x.toFixed(1))

export function playGame(layout: Layout, seed: number): Report {
  const S = fresh(seed)
  const bot = { rng: seed + 1 }
  const marks: string[] = []
  const mark = (t: string) => marks.push(`${(S.t / 60).toFixed(1)} ${t}`)
  let n = 0
  let redo = 0
  let spreadAt = 0

  const arrange = () => {
    const nt = S.tracks.length
    const c = cap(S)
    S.tracks =
      layout === 'accords'
        ? canon(nt, c)
        : Array.from({ length: nt }, (_, i) => {
            const t = emptyTrack()
            for (let j = 0; j < c; j++) {
              const at = (i * 3 + Math.floor((j * CFG.steps) / c) + Math.floor(nextRandom(bot) * 3)) % CFG.steps
              t[at] = POOL[Math.floor(nextRandom(bot) * (nt > 2 ? 6 : 5))]!
            }
            return t
          })
    S.flags.looped = true
  }

  while (S.t < LIMIT && S.gave.length < GIVE_KEYS.length) {
    tick(S, DT)
    n++
    // Au début, le robot joue à la main.
    if (!gone(S, 'pads') && S.act === 1 && S.tracks.length < 2 && n % 10 === 0 && S.heat < 75) {
      press(S, S.pieces >= 4 ? 'sell' : S.brut >= 2 ? 'shape' : 'extract')
    }
    // Il réenregistre ses pistes toutes les 25 secondes tant qu'elles ne sont pas pleines.
    if (
      S.tracks.length &&
      S.tracks.some((t) => !t.some(Boolean) || t.filter(Boolean).length < cap(S)) &&
      S.t > redo &&
      !gone(S, 'rec')
    ) {
      redo = S.t + 25
      arrange()
    }
    if (n % 40 !== 0 || S.lock > 0) continue

    if (!S.tracks.length) {
      if (buy(S, 'rec').ok) {
        S.flags.cool = true
        mark('rec')
      }
    } else {
      const want: BuyKey[] =
        S.act === 1 && S.tracks.length >= CFG.delegTracks && S.cr > CFG.delegCost
          ? ['deleg']
          : // Comme un joueur, il met de côté pour l'Accord dès qu'il est proposé.
            avail(S, 'accord')
            ? ['accord']
          : S.act === 2 && S.agents.length >= CFG.renonAgents && S.cr > CFG.giveCost
            ? ['renon']
            : UPGRADE_KEYS.filter((k) => avail(S, k) && !UPGRADES[k].pivot).sort((a, b) => cost(S, a) - cost(S, b))
      if (!gone(S, 'shop') || want[0] === 'renon') {
        const k = want[0]
        const save = S.act === 1 ? CFG.delegCost : S.act === 2 ? CFG.giveCost : giveCost(S)
        if (
          k &&
          S.cr >= cost(S, k) &&
          (k !== 'rec' && UPGRADES[k].pivot ? true : cost(S, k) < save * 0.35) &&
          buy(S, k).ok &&
          ['piste', 'deleg', 'agent', 'renon'].includes(k)
        ) {
          mark(`${k} r=${fmt(S.rate)}`)
        }
      }
      if (S.act === 3 && S.cr >= giveCost(S)) {
        const next = GIVE_ORDER.find((k) => !gone(S, k))
        if (next && giveUp(S, next).ok) mark(`-${next} r=${fmt(S.rate)}`)
      }
    }

    // Il surveille ses agents tant qu'il en a.
    if (S.act > 1 && !gone(S, 'rep')) {
      if (S.t - spreadAt > 60 && S.att >= 2 && bpNow(S) > S.bp * 1.15) {
        spread(S)
        spreadAt = S.t
      } else if (S.att >= 2) {
        const i = S.agents.map((g) => g.e).reduce((m, e, j, a) => (e < a[m]! ? j : m), 0)
        if (S.agents[i] && S.agents[i]!.e < 0.8) fix(S, i)
      }
    }
  }

  return {
    layout,
    seed,
    finished: S.gave.length === GIVE_KEYS.length,
    minutes: S.t / 60,
    jams: S.jams,
    gave: S.gave.length,
    act: S.act,
    rate: S.rate,
    ups: S.ups,
    marks,
  }
}
