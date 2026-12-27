// Règles du jeu. TypeScript pur : le temps et la graine sont donnés, les effets sont renvoyés.
import { CFG, GIVE_KEYS, UPGRADES } from './balance.ts'
import { nextRandom } from './rng.ts'
import {
  agentBase,
  bpNow,
  boost,
  cap,
  cost,
  drift,
  giveCost,
  gone,
  hotYield,
  lv,
  powerMult,
  price,
  shown,
  stepDur,
  waived,
} from './state.ts'
import { ORDER, analyse, emptyTrack } from './tracks.ts'
import type { CellInfo } from './tracks.ts'
import type { Action, BuyKey, Cell, GameEvent, GameState, GiveKey, Result, UpgradeKey } from './types.ts'

const NO: Result = { ok: false, events: [] }
const done = (events: GameEvent[]): Result => ({ ok: true, events })

const UPGRADE_KEYS = Object.keys(UPGRADES) as UpgradeKey[]

function gain(S: GameState, x: number): void {
  S.cr += x
  S.total += x
  S.inc += x
}

const heatOf = (S: GameState, k: Action): number => CFG.heat[k] * Math.pow(CFG.factor.cool, lv(S, 'cool'))

function overheat(S: GameState, ev: GameEvent[]): void {
  if (S.heat < CFG.heatMax || S.jam) return
  S.heat = CFG.heatMax
  S.jam = CFG.jam
  S.jams++
  ev.push({ type: 'jam' })
}

/**
 * `track` : la piste qui joue, absente pour un geste à la main.
 * `later` : la surchauffe sera jugée après, une fois toutes les actions simultanées faites.
 */
function fire(S: GameState, k: Action, mult: number, ev: GameEvent[], track?: number, later = false): void {
  const src = track === undefined ? 'hand' : 'track'
  const hm = hotYield(S)
  // La Puissance fait compter plusieurs fois les actions de la machine, sans chauffer davantage.
  const power = src === 'track' && k !== 'cool' ? powerMult(S) : 1
  const y = CFG.factor.yield
  let out = 0
  if (k === 'extract') {
    out = CFG.ext * Math.pow(y, lv(S, 'ext')) * mult * power * hm
    S.brut += out
  }
  if (k === 'shape') {
    out = Math.min(S.brut, CFG.fac * Math.pow(y, lv(S, 'fac')) * mult * power * hm)
    S.brut -= out
    S.pieces += out
  }
  if (k === 'sell') {
    const n = Math.min(S.pieces, CFG.ven * Math.pow(y, lv(S, 'ven')) * power)
    const q = CFG.sens / Math.pow(y, lv(S, 'ven'))
    // Une vente puissante écoule plus de pièces sans faire chuter le prix davantage.
    const g = (price(S) * mult * power * hm * S.dem * (1 - Math.exp((-q * n) / power))) / q
    S.pieces -= n
    S.dem *= Math.exp((-q * n) / power)
    if (src === 'track') S.own += g
    out = g * boost(S)
    gain(S, out)
  }
  if (k === 'cool') {
    out = Math.min(S.heat, CFG.cool * mult)
    S.heat -= out
  }
  S.heat += heatOf(S, k)
  if (!later) overheat(S, ev)
  ev.push({ type: 'fire', action: k, out, mult, src, track })
}

/** Les actions posées sur les temps `steps`, dans l'ordre où elles se résolvent. */
function actions(S: GameState, steps: number[]): [Action, CellInfo, number][] {
  const A = analyse(S.tracks, waived(S))
  const todo: [Action, CellInfo, number][] = []
  for (const s of steps) {
    S.tracks.forEach((t, i) => {
      const k = t[s]
      if (k) todo.push([k, A.cells[i]![s]!, i])
    })
  }
  return todo.sort((a, b) => ORDER.indexOf(a[0]) - ORDER.indexOf(b[0]))
}

const ALL_STEPS = Array.from({ length: CFG.steps }, (_, s) => s)

/** Sans Tête de lecture, la machine fait tout d'un coup à la fin de la boucle, quitte à surchauffer. */
function work(S: GameState, ev: GameEvent[]): void {
  if (S.jam) return
  for (const [k, c, i] of actions(S, ALL_STEPS)) fire(S, k, c.mono ? CFG.mono : 1, ev, i, true)
  ev.push({ type: 'work' })
  overheat(S, ev)
}

function doStep(S: GameState, ev: GameEvent[]): void {
  const head = lv(S, 'head') > 0
  S.step = (S.step + 1) % CFG.steps
  if (S.step === 0 && S.tracks.length) {
    if (!head) work(S, ev)
    S.loops++
    S.hist.push(S.own / (CFG.steps * stepDur(S)))
    if (S.hist.length > CFG.histLen) S.hist.shift()
    S.own = 0
  }
  if (head && !S.jam) {
    for (const [k, c, i] of actions(S, [S.step])) {
      if (S.jam) break
      fire(S, k, c.mono ? CFG.mono : 1, ev, i)
    }
  }
  ev.push({ type: 'step' })
}

/** Améliorations déjà proposées au joueur, selon ce qu'il croit avoir. */
function reveal(S: GameState): void {
  const v = shown(S)
  for (const k of UPGRADE_KEYS) {
    if (!S.seen[k] && avail(S, k) && v >= cost(S, k) * (UPGRADES[k].pivot ? CFG.revealPivot : CFG.reveal)) S.seen[k] = true
  }
  if (S.tracks.length > 1 && S.act > 1) S.seen.agent = true
}

/** Fait avancer le jeu de dt secondes. */
export function tick(S: GameState, dt: number): GameEvent[] {
  if (S.over || dt <= 0) return []
  const ev: GameEvent[] = []
  S.t += dt
  S.heat *= Math.exp(-CFG.passive * dt)
  S.dem += (1 - S.dem) * (1 - Math.exp(-dt / CFG.demandTau))
  S.lock = Math.max(0, S.lock - dt)
  if (S.jam) {
    S.jam = Math.max(0, S.jam - dt)
    S.heat = Math.min(S.heat, CFG.jamFloor + ((CFG.heatMax - CFG.jamFloor) * S.jam) / CFG.jam)
    if (!S.jam) {
      // Refroidir se débloque à la fin de la première surchauffe.
      ev.push({ type: 'unjam' })
      if (!S.flags.cool) {
        S.flags.cool = true
        ev.push({ type: 'unlock', action: 'cool' })
      }
    }
  }
  S.acc += dt
  while (S.acc >= stepDur(S)) {
    S.acc -= stepDur(S)
    doStep(S, ev)
  }
  if (S.act >= 2) {
    S.att = Math.min(CFG.attMax + lv(S, 'soin'), S.att + dt / (CFG.attEvery * Math.pow(CFG.factor.soin, lv(S, 'soin'))))
    const dr = drift(S)
    const base = agentBase(S)
    for (const g of S.agents) {
      g.e = Math.max(CFG.effFloor, g.e - dr * g.sp * dt)
      g.low = Math.max(CFG.effFloor, g.low - dr * (CFG.agentSpeed.min + CFG.agentSpeed.span) * dt)
      g.kn = Math.max(0, g.kn - dt)
      gain(S, base * g.e * dt)
    }
    S.nzT -= dt
    if (S.nzT <= 0) {
      S.nzT = CFG.noisePeriod
      S.nzG = nextRandom(S) * 2 - 1
    }
    S.nz += (S.nzG - S.nz) * Math.min(1, dt / CFG.noiseSmooth)
  }
  if (S.act === 3) S.run *= Math.exp(CFG.run * S.gave.length * dt)
  S.rate += (S.inc / dt - S.rate) * Math.min(1, dt / CFG.rateSmooth)
  S.inc = 0
  reveal(S)
  return ev
}

/** Geste du joueur. */
export function press(S: GameState, k: Action): Result {
  if (S.jam || S.over || gone(S, 'pads') || (k === 'cool' && !S.flags.cool)) return NO
  const ev: GameEvent[] = []
  S.hands++
  fire(S, k, 1, ev)
  return done(ev)
}

/** Pose une action sur une case, ou passe à la suivante. Vider demande la Suppression de case. */
export function cycle(S: GameState, i: number, s: number): Result {
  const t = S.tracks[i]
  if (gone(S, 'rec') || !t) return NO
  const actions = ORDER.filter((k) => k !== 'cool' || S.flags.cool)
  const seq: Cell[] = lv(S, 'erase') ? [null, ...actions] : [...actions]
  const current = t[s] ?? null
  if (!current && t.filter(Boolean).length >= cap(S)) return { ok: false, events: [{ type: 'full' }] }
  t[s] = current ? seq[(seq.indexOf(current) + 1) % seq.length]! : actions[0]!
  return done([{ type: 'edit' }])
}

/** Suppression de case : vide une case d'un coup. */
export function clear(S: GameState, i: number, s: number): Result {
  const t = S.tracks[i]
  if (!lv(S, 'erase') || gone(S, 'rec') || !t?.[s]) return NO
  t[s] = null
  return done([{ type: 'edit' }])
}

export function avail(S: GameState, k: BuyKey): boolean {
  if (k === 'rec') return !S.tracks.length
  const u = UPGRADES[k]
  if (lv(S, k) >= u.max || S.act < (u.act ?? 1)) return false
  if (k !== 'ext' && k !== 'fac' && k !== 'ven' && !S.tracks.length) return false
  if (k === 'power' && S.act > 1) return false
  if (k === 'deleg' && S.tracks.length < CFG.delegTracks) return false
  if (k === 'renon' && S.agents.length < CFG.renonAgents) return false
  return true
}

export function buy(S: GameState, k: BuyKey): Result {
  if (!avail(S, k) || S.lock > 0) return NO
  const ev: GameEvent[] = []
  const c = cost(S, k)
  if (k === 'agent' && !(S.bp > 0)) {
    S.bp = bpNow(S)
    if (!(S.bp > 0)) return { ok: false, events: [{ type: 'noBase' }] }
  }
  if (S.cr < c) {
    if (S.act > 1) {
      S.lock = CFG.lock
      ev.push({ type: 'refused' })
    }
    return { ok: false, events: ev }
  }
  S.cr -= c
  if (k === 'rec') {
    S.tracks.push(emptyTrack())
    // La première boucle de la machine commence à son installation.
    S.step = 0
    S.acc = 0
  } else {
    S.ups[k] = lv(S, k) + 1
    if (k === 'piste') S.tracks.push(emptyTrack())
    if (k === 'deleg') {
      // Les agents copient la machine sans sa Puissance, qui s'arrête ici.
      const power = powerMult(S)
      S.hist = S.hist.map((h) => h / power)
      S.own /= power
      S.act = 2
      S.bp = bpNow(S)
    }
    if (k === 'renon') S.act = 3
    if (k === 'agent') {
      S.agents.push({
        e: 1,
        low: 1,
        sp: CFG.agentSpeed.min + nextRandom(S) * CFG.agentSpeed.span,
        lie: CFG.agentLies[S.agents.length] ?? 0,
        kn: 0,
      })
    }
  }
  ev.push({ type: 'buy', key: k })
  return done(ev)
}

export function giveUp(S: GameState, k: GiveKey): Result {
  if (S.act < 3 || gone(S, k) || S.lock > 0) return NO
  const c = giveCost(S)
  if (S.cr < c) {
    S.lock = CFG.lock
    return { ok: false, events: [{ type: 'refused' }] }
  }
  S.cr -= c
  S.gave.push(k)
  return done([{ type: 'give', key: k }])
}

/** Vérifier : révèle un moment la vraie efficacité d'un agent. */
export function check(S: GameState, i: number): Result {
  const g = S.agents[i]
  if (!g || S.att < CFG.attCost.check) return NO
  S.att -= CFG.attCost.check
  g.kn = CFG.known.check
  g.low = g.e
  return done([{ type: 'check', agent: i }])
}

/** Recadrer : remet l'agent à 100 %. */
export function fix(S: GameState, i: number): Result {
  const g = S.agents[i]
  if (!g || S.att < CFG.attCost.fix) return NO
  S.att -= CFG.attCost.fix
  const was = g.e
  g.e = 1
  g.low = 1
  g.kn = CFG.known.fix
  return done([{ type: 'fix', agent: i, was }])
}

/** Diffuser : les agents copient la machine actuelle. */
export function spread(S: GameState): Result {
  if (S.att < CFG.attCost.spread || S.act < 2) return NO
  S.att -= CFG.attCost.spread
  S.bp = bpNow(S)
  return done([{ type: 'spread' }])
}

/** Fin de partie : fait taire la dernière piste active, puis termine la partie. */
export function silenceNext(S: GameState): Result {
  if (S.over || S.gave.length < GIVE_KEYS.length) return NO
  const i = S.tracks.findLastIndex((t) => t.some(Boolean))
  if (i < 0) {
    S.over = true
    return done([{ type: 'over' }])
  }
  S.tracks[i] = emptyTrack()
  return done([{ type: 'silence', track: i }])
}
