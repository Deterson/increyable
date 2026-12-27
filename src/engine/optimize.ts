// Machine optimale aléatoire : le meilleur dosage d'actions, essayé avec le moteur lui-même, posé en mélodie.
import { CFG } from './balance.ts'
import { tick } from './engine.ts'
import { nextRandom } from './rng.ts'
import { cap, fresh, gone, lv, stepDur } from './state.ts'
import { ORDER, emptyTrack } from './tracks.ts'
import type { Action, GameState, Result, Track } from './types.ts'

/** Boucles laissées à la chaleur et au prix pour se stabiliser, puis boucles mesurées. */
const WARMUP = 5
const MEASURED = 4
/** Mélodies tirées au plus. */
const DRAWS = 60
/** Une mélodie est retenue d'office à partir de cette part du rendement attendu. */
const GOOD = 0.95

/** Débloquée par le Fordisme, qui rend la place des actions indifférente, tant que la machine se modifie. */
export const canOptimize = (S: GameState): boolean =>
  lv(S, 'fordism') > 0 && S.tracks.length > 0 && !gone(S, 'rec') && !S.over

/** Ce que rapporterait par boucle la machine de `S` avec ces pistes ; négatif si elle surchauffe. */
export function trial(S: GameState, tracks: Track[]): number {
  const T = fresh(S.seed)
  T.ups = { ...S.ups }
  T.act = S.act
  T.flags = { ...S.flags }
  T.tracks = tracks
  const d = stepDur(T)
  let jams = 0
  let before = 0
  for (let i = 0; i < (WARMUP + MEASURED) * CFG.steps; i++) {
    if (i === WARMUP * CFG.steps) before = T.total
    for (const e of tick(T, d)) if (e.type === 'jam') jams++
  }
  return jams ? -jams : (T.total - before) / MEASURED
}

/** Actions à poser, en alternant les sortes. `mix` compte chacune, dans l'ordre de `ORDER`. */
function bag(mix: number[]): Action[] {
  const out: Action[] = []
  for (let j = 0; j < Math.max(...mix); j++) mix.forEach((n, i) => j < n && out.push(ORDER[i]!))
  return out
}

/** Répartit les actions entre les pistes, à intervalles réguliers à partir du décalage de chacune. */
function lay(actions: Action[], n: number, offset: (track: number) => number): Track[] {
  return Array.from({ length: n }, (_, i) => {
    const mine = actions.filter((_, j) => j % n === i)
    const track = emptyTrack()
    mine.forEach((k, j) => {
      track[(offset(i) + Math.floor((j * CFG.steps) / mine.length)) % CFG.steps] = k
    })
    return track
  })
}

/** Variations d'un dosage : une ou deux actions de plus ou de moins, ou un échange. */
function moves(kinds: number): number[][] {
  const out: number[][] = []
  const move = (changes: [number, number][]) => {
    const m = [0, 0, 0, 0]
    for (const [i, x] of changes) m[i]! += x
    out.push(m)
  }
  for (let i = 0; i < kinds; i++) {
    move([[i, 1]])
    move([[i, -1]])
    for (let j = 0; j < kinds; j++) {
      if (i === j) continue
      move([[i, -1], [j, 1]])
      move([[i, -3], [j, 3]])
      if (i < j) {
        move([[i, 1], [j, 1]])
        move([[i, -1], [j, -1]])
      }
    }
  }
  return out
}

/** Cherche de proche en proche le dosage qui rapporte le plus, depuis quelques dosages de départ. */
function search(S: GameState): { mix: number[]; value: number } {
  const n = S.tracks.length
  const max = n * cap(S)
  const known = new Map<string, number>()
  const value = (mix: number[]): number => {
    const key = mix.join()
    let v = known.get(key)
    if (v === undefined) known.set(key, (v = trial(S, lay(bag(mix), n, (i) => i))))
    return v
  }
  const steps = moves(S.flags.cool ? 4 : 3)
  const share = (...parts: number[]) => [...parts.map((p) => Math.floor(max * p)), 0]

  let best = { mix: [0, 0, 0, 0], value: 0 }
  // Autant de chaque, ou surtout des ventes quand Vente a pris du retard.
  for (const start of [share(1 / 3, 1 / 3, 1 / 3), share(1 / 6, 1 / 6, 2 / 3), share(1 / 8, 1 / 8, 1 / 2)]) {
    let here = start
    let better = true
    while (better) {
      better = false
      for (const m of steps) {
        const next = here.map((x, i) => x + m[i]!)
        if (next.some((x) => x < 0) || next.reduce((a, b) => a + b) > max) continue
        if (value(next) > value(here)) {
          here = next
          better = true
        }
      }
    }
    if (value(here) > best.value) best = { mix: here, value: value(here) }
  }
  return best
}

/**
 * Remplace les actions par le meilleur dosage trouvé, placé au hasard : une mélodie différente à chaque
 * fois. Les tirages qui surchauffent sont écartés.
 */
export function optimize(S: GameState): Result {
  if (!canOptimize(S)) return { ok: false, events: [] }
  const n = S.tracks.length
  const { mix, value } = search(S)
  let chosen = lay(bag(mix), n, (i) => i)
  let reached = 0
  for (let draw = 0; draw < DRAWS && reached < GOOD * value; draw++) {
    const actions = bag(mix)
    for (let i = actions.length - 1; i > 0; i--) {
      const j = Math.floor(nextRandom(S) * (i + 1))
      ;[actions[i], actions[j]] = [actions[j]!, actions[i]!]
    }
    const offsets = Array.from({ length: n }, () => Math.floor(nextRandom(S) * CFG.steps))
    const tracks = lay(actions, n, (i) => offsets[i]!)
    const v = trial(S, tracks)
    if (v > reached) {
      reached = v
      chosen = tracks
    }
  }
  S.tracks = chosen
  return { ok: true, events: [{ type: 'edit' }] }
}
