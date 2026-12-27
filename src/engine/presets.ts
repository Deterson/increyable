import { GIVE_KEYS, JUMP } from './balance.ts'
import { buy, giveUp, tick } from './engine.ts'
import { bpNow, fresh, giveCost, gone } from './state.ts'
import { canon } from './tracks.ts'
import type { GameState, Result } from './types.ts'

const DT = 0.05

function settle(S: GameState): void {
  for (let i = 0; i < JUMP.settle / DT; i++) tick(S, DT)
}

/** Outil de test : fait le prochain renoncement de la liste, sans le payer. Le clic attend la fin. */
export function giveNext(S: GameState): Result {
  const k = GIVE_KEYS.find((g) => g !== 'pads' && !gone(S, g)) ?? GIVE_KEYS.find((g) => !gone(S, g))
  if (S.act < 3 || !k) return { ok: false, events: [] }
  const cr = S.cr
  S.cr = giveCost(S)
  S.lock = 0
  const r = giveUp(S, k)
  S.cr = cr
  return r
}

/** Outil de test : la partie au moment de l'écran de fin, tous les renoncements faits. */
export function jumpToEnd(seed: number): GameState {
  const S = jumpTo(3, seed)
  // Le clic en dernier : c'est le seul ordre qui mène jusque-là.
  S.gave = [...GIVE_KEYS.filter((k) => k !== 'pads'), 'pads']
  return S
}

/** Partie déjà avancée à l'acte 2 ou 3, pour tester sans tout rejouer. */
export function jumpTo(act: 2 | 3, seed: number): GameState {
  const S = fresh(seed)
  const a2 = JUMP.act2
  Object.assign(S.ups, a2.ups)
  S.flags = { cool: true }
  S.tracks = canon(a2.tracks, a2.actionsPerTrack)
  S.act = 2
  S.cr = a2.cr
  S.total = a2.total
  settle(S)
  S.bp = bpNow(S)
  if (act === 3) {
    Object.assign(S.ups, JUMP.act3.ups)
    S.hist = []
    settle(S)
    S.bp = bpNow(S)
    S.cr = 1e9
    for (let i = 0; i < JUMP.act3.agents; i++) buy(S, 'agent')
    S.act = 3
    S.cr = JUMP.act3.cr
  }
  return S
}
