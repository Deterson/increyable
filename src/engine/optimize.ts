// Machine optimale aléatoire : le dosage d'actions calculé sur le flux des ressources et la chaleur,
// puis réparti régulièrement dans la boucle, en une mélodie tirée au hasard.
import { CFG } from './balance.ts'
import { nextRandom } from './rng.ts'
import { cap, gone, heatOf, hotYield, lv, output, powerMult, sale, stepDur } from './state.ts'
import { ORDER, emptyTrack } from './tracks.ts'
import type { Action, GameState, Result, Track } from './types.ts'

/** Placements tirés pour trouver une mélodie qui tienne la chaleur. */
const DRAWS = 40

/** Débloquée par son amélioration, tant que la machine se modifie. Chaque usage coûte des tokens. */
export const canOptimize = (S: GameState): boolean =>
  lv(S, 'opti') > 0 && S.tracks.length > 0 && !gone(S, 'rec') && !S.over && !S.lost

/** Les actions de chaque temps de la boucle, toutes pistes confondues, dans l'ordre où elles jouent. */
type Beats = Action[][]

const beatsOf = (tracks: Track[]): Beats =>
  Array.from({ length: CFG.steps }, (_, s) =>
    ORDER.flatMap((k) => tracks.filter((t) => t[s] === k).map(() => k)),
  )

export interface Forecast {
  /** Chaleur la plus haute atteinte en une boucle établie. */
  peak: number
  /** Crédits d'une boucle établie, avant le bonus de l'acte 3. */
  money: number
  /** Pièces que la boucle façonne, et pièces que ses ventes demandent. */
  made: number
  asked: number
  /** Rendement à chaud moyen quand la machine extrait et façonne. */
  hm: number
}

/** Boucles calculées avant que la demande soit établie ; la dernière est mesurée. */
const LOOPS = 4

/** Ce que donne une machine qui tourne depuis longtemps, calculé sans jouer la partie. */
function predict(S: GameState, beats: Beats): Forecast {
  const dt = stepDur(S)
  const cooling = Math.exp(-CFG.passive * dt)
  const recovery = 1 - Math.exp(-dt / CFG.demandTau)
  const power = powerMult(S)
  const gives = { extract: output(S, 'extract') * power, shape: output(S, 'shape') * power }
  const add: Record<Action, number> = {
    extract: heatOf(S, 'extract'),
    shape: heatOf(S, 'shape'),
    sell: heatOf(S, 'sell'),
    cool: -CFG.cool,
  }

  // La chaleur d'une boucle est celle de la précédente, atténuée, plus un apport fixe : la boucle
  // établie se déduit d'une seule boucle partie de zéro.
  let net = 0
  for (const beat of beats) {
    net *= cooling
    for (const k of beat) net += add[k]
  }
  let heat = Math.max(0, net / (1 - Math.pow(cooling, CFG.steps)))

  const sales = beats.flat().filter((k) => k === 'sell').length
  const asked = sales * output(S, 'sell') * power
  let dem = 1
  let made = asked
  const f: Forecast = { peak: 0, money: 0, made: 0, asked, hm: 1 }
  for (let loop = 0; loop < LOOPS; loop++) {
    let extracted = 0
    let shaped = 0
    let money = 0
    let peak = 0
    let hms = 0
    let producing = 0
    const n = sales ? Math.min(asked, made) / sales : 0
    for (const beat of beats) {
      heat *= cooling
      dem += (1 - dem) * recovery
      for (const k of beat) {
        const hm = hotYield(S, heat)
        if (k === 'extract' || k === 'shape') {
          const out = gives[k] * hm
          if (k === 'extract') extracted += out
          else shaped += out
          hms += hm
          producing++
        } else if (k === 'sell') {
          const sold = sale(S, dem, n, power)
          money += sold.money * hm
          dem = sold.dem
        }
        if (k === 'cool') heat = Math.max(0, heat - CFG.cool)
        else heat += add[k]
        peak = Math.max(peak, heat)
      }
    }
    made = Math.min(extracted, shaped)
    Object.assign(f, { peak, money, made, hm: producing ? hms / producing : 1 })
  }
  return f
}

export const forecast = (S: GameState, tracks: Track[]): Forecast => predict(S, beatsOf(tracks))

/** La chaleur la plus haute si ces pistes prennent la suite maintenant, avec la chaleur du moment. */
function surge(S: GameState, beats: Beats): number {
  const dt = stepDur(S)
  const cooling = Math.exp(-CFG.passive * dt)
  let heat = S.heat
  let peak = heat
  for (let i = 1; i <= 3 * CFG.steps; i++) {
    heat *= cooling
    for (const k of beats[(S.step + i) % CFG.steps]!) {
      if (k === 'cool') heat = Math.max(0, heat - CFG.cool)
      else heat += heatOf(S, k)
      peak = Math.max(peak, heat)
    }
  }
  return peak
}

/** Combien de chaque action, dans l'ordre de `ORDER`. */
type Mix = [number, number, number, number]

/**
 * Pose un dosage sur les pistes. Chaque sorte est répartie à intervalles réguliers dans la boucle,
 * Refroidir d'abord ; avec `rng`, le départ de chaque sorte et un léger décalage sont tirés au hasard.
 */
function lay(mix: Mix, n: number, rng?: () => number): Track[] {
  const random = rng ?? (() => 0.5)
  const total = mix.reduce((a, b) => a + b, 0)
  const load: number[] = Array(CFG.steps).fill(0)
  /** Le temps libre le plus proche de la position voulue, sans dépasser la charge des autres. */
  const place = (at: number, room: number): number => {
    for (let d = 0; d < CFG.steps; d++) {
      for (const s of [at + d, at - d]) {
        const i = ((s % CFG.steps) + CFG.steps) % CFG.steps
        if (load[i]! < room) return i
      }
    }
    return load.indexOf(Math.min(...load))
  }
  const beats: Beats = Array.from({ length: CFG.steps }, () => [])
  const put = (k: Action, position: number, room: number) => {
    const s = place(Math.floor(position * CFG.steps), room)
    load[s]!++
    beats[s]!.push(k)
  }

  const cools = mix[3]
  const phase = random()
  for (let j = 0; j < cools; j++) put('cool', (j + phase) / cools, Math.ceil(cools / CFG.steps))

  // Les autres sortes s'entremêlent, chacune gardant son intervalle régulier.
  const others = ORDER.slice(0, 3)
    .flatMap((k, i) => {
      const start = random()
      return Array.from({ length: mix[i]! }, (_, j) => ({ k, at: (j + start + (random() - 0.5) / 2) / mix[i]! }))
    })
    .sort((a, b) => a.at - b.at)
  const shift = random() / CFG.steps
  others.forEach((o, j) => put(o.k, (j + 0.5) / others.length + shift, Math.min(n, Math.ceil(total / CFG.steps))))

  // Chaque temps va sur les pistes les moins remplies.
  const tracks = Array.from({ length: n }, emptyTrack)
  const filled: number[] = Array(n).fill(0)
  beats.forEach((beat, s) => {
    const free = tracks
      .map((_, i) => ({ i, tie: random() }))
      .sort((a, b) => filled[a.i]! - filled[b.i]! || a.tie - b.tie)
    beat.forEach((k, j) => {
      const { i } = free[j]!
      tracks[i]![s] = k
      filled[i]!++
    })
  })
  return tracks
}

/**
 * Le dosage qui rapporte le plus par boucle sans dépasser la chaleur permise. Pour chaque nombre de Ventes
 * et de Refroidir, Extraire et Façonner sont juste ce qu'il faut pour fournir les ventes : le stock de
 * pièces ne baisse pas. Seule exception, une unique Vente trop grosse pour être fournie.
 */
export function bestMix(S: GameState): Mix | null {
  const n = S.tracks.length
  const max = n * cap(S)
  const power = powerMult(S)
  const extract = output(S, 'extract') * power
  const shape = output(S, 'shape') * power
  const sell = output(S, 'sell') * power

  let best: { mix: Mix; money: number; size: number } | null = null
  // Après plusieurs nombres de Ventes intenables de suite, les suivants le sont aussi.
  for (let v = 1, misses = 0; v < max && misses < 4; v++) {
    // Au-delà des premiers qui tiennent, refroidir davantage ne fait que baisser le rendement.
    let held = 0
    cooling: for (let c = 0; c <= (S.flags.cool ? max - v : 0) && held < 3; c++) {
      let hm = hotYield(S, CFG.optimizeHeat)
      for (let tries = 0; tries < 8; tries++) {
        let e = Math.max(1, Math.ceil((v * sell) / (extract * hm)))
        let f = Math.max(1, Math.ceil((v * sell) / (shape * hm)))
        const room = max - v - c
        const short = e + f > room
        if (short) {
          if (room < 2) break cooling
          // Plus assez de places : Extraire et Façonner se partagent celles qui restent.
          f = Math.max(1, Math.min(room - 1, Math.round((room * extract) / (extract + shape))))
          e = room - f
        }
        let r = predict(S, beatsOf(lay([e, f, v, c], n)))
        if (r.peak > CFG.optimizeHeat) break
        // Une Vente unique trop en avance pour être fournie reste la meilleure machine possible.
        if (r.made >= r.asked || (short && v === 1)) {
          held++
          // Les places libres peuvent encore chauffer : Extraire ou Façonner en plus, tant que ça rapporte.
          for (const step of [8, 4, 2, 1]) {
            while (e + f + v + c + step <= max) {
              let [e2, f2] = [e, f]
              for (let i = 0; i < step; i++) e2 * extract <= f2 * shape ? e2++ : f2++
              const next = predict(S, beatsOf(lay([e2, f2, v, c], n)))
              if (next.peak > CFG.optimizeHeat || next.money <= r.money * (1 + 0.001 * step)) break
              ;[e, f, r] = [e2, f2, next]
            }
          }
          const size = e + f + v + c
          if (!best || r.money > best.money * 1.001 || (r.money > best.money * 0.999 && size < best.size)) {
            best = { mix: [e, f, v, c], money: r.money, size }
          }
          break
        }
        // Refroidir davantage ne laisserait que moins de places.
        if (short) break cooling
        // La chaleur réelle donne moins que prévu : viser un rendement plus bas, donc plus d'actions.
        hm = Math.min(r.hm, hm * 0.95)
      }
    }
    misses = held ? 0 : misses + 1
  }
  return best?.mix ?? null
}

/**
 * Remplace les actions par le meilleur dosage, placé au hasard : une mélodie différente à chaque fois.
 * Les tirages qui surchaufferaient sont écartés.
 */
export function optimize(S: GameState): Result {
  if (!canOptimize(S) || S.tokens < CFG.tokenCost.optimize) return { ok: false, events: [] }
  const mix = bestMix(S)
  if (!mix) return { ok: false, events: [] }
  const n = S.tracks.length
  const rng = () => nextRandom(S)

  let chosen = lay(mix, n)
  const supply = forecast(S, chosen).made
  let worst = Infinity
  for (let draw = 0; draw < DRAWS && worst > CFG.optimizeHeat; draw++) {
    const tracks = lay(mix, n, rng)
    const beats = beatsOf(tracks)
    const r = predict(S, beats)
    if (r.made < Math.min(r.asked, supply)) continue
    const heat = Math.max(r.peak, surge(S, beats))
    if (heat < worst) {
      worst = heat
      chosen = tracks
    }
  }
  S.tracks = chosen
  S.tokens -= CFG.tokenCost.optimize
  return { ok: true, events: [{ type: 'edit' }] }
}
