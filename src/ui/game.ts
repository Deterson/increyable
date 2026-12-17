// Contrôleur : donne le temps au moteur, relaie les commandes, gère sauvegarde, son et clavier.
import { inject, reactive, ref, shallowRef, triggerRef } from 'vue'
import type { InjectionKey } from 'vue'
import {
  arm,
  buy,
  check,
  cycle,
  fix,
  fresh,
  giveUp,
  jumpTo,
  press,
  silenceNext,
  spread,
  tick,
} from '../engine/index.ts'
import type { Action, BuyKey, GameEvent, GameState, GiveKey, Result } from '../engine/index.ts'
import { loadGame, saveGame } from '../save/index.ts'
import { createSound } from './sound.ts'

type Fire = Extract<GameEvent, { type: 'fire' }>

const MAX_TICK = 0.05
const MAX_CATCH_UP = 1800
const AUDIBLE_FIRES = 8
const SILENCE_DELAY = 900
const ACTIONS: Action[] = ['D', 'F', 'J', 'K']

const newSeed = (): number => (Date.now() ^ Math.floor(Math.random() * 2 ** 31)) | 0

export function createGame(storage: Storage) {
  const state = shallowRef<GameState>(loadGame(storage) ?? fresh(newSeed()))
  const speed = ref(1)
  const ending = ref(false)
  const sound = createSound()
  const lastFire = reactive<Partial<Record<Action, { out: number; mult: number }>>>({})
  const hit = reactive<Record<Action, boolean>>({ D: false, F: false, J: false, K: false })
  let last = performance.now()
  let raf = 0
  const timers: number[] = []

  const publish = (): void => triggerRef(state)
  const save = (): void => saveGame(storage, state.value)

  function flash(k: Action, ms: number): void {
    hit[k] = true
    window.setTimeout(() => {
      hit[k] = false
    }, ms)
  }

  function consume(fires: Fire[]): void {
    const audible = fires.length <= AUDIBLE_FIRES
    for (const e of fires) {
      lastFire[e.action] = { out: e.out, mult: e.mult }
      if (!audible) continue
      if (e.src === 'track') flash(e.action, 110)
      sound.blip(e.action, e.mult)
    }
  }

  const firesOf = (events: GameEvent[]): Fire[] => events.filter((e): e is Fire => e.type === 'fire')

  function advance(): void {
    const now = performance.now()
    let dt = Math.min(MAX_CATCH_UP, (now - last) / 1000) * speed.value
    last = now
    const fires: Fire[] = []
    while (dt > 0) {
      const d = Math.min(MAX_TICK, dt)
      fires.push(...firesOf(tick(state.value, d)))
      dt -= d
    }
    consume(fires)
    publish()
  }

  function command(r: Result): Result {
    consume(firesOf(r.events))
    publish()
    return r
  }

  function frame(): void {
    advance()
    raf = requestAnimationFrame(frame)
  }

  function armNext(): void {
    const S = state.value
    if (!S.tracks.length) return
    const i = S.rec ? S.rec.i : Math.max(0, S.tracks.findIndex((t) => !t.some(Boolean)))
    command(arm(S, i))
  }

  const play = (k: Action): Result => command(press(state.value, k))

  function onKey(e: KeyboardEvent): void {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
    const k = e.key.toUpperCase()
    if ((ACTIONS as string[]).includes(k)) {
      play(k as Action)
      flash(k as Action, 90)
    } else if (k === 'R') armNext()
  }

  const onVisibility = (): void => {
    if (document.hidden) save()
  }

  function start(): void {
    last = performance.now()
    raf = requestAnimationFrame(frame)
    // Onglet caché : le navigateur suspend l'animation, on avance à la seconde.
    timers.push(window.setInterval(() => document.hidden && advance(), 1000))
    timers.push(window.setInterval(save, 5000))
    addEventListener('keydown', onKey)
    document.addEventListener('visibilitychange', onVisibility)
  }

  function stop(): void {
    cancelAnimationFrame(raf)
    timers.splice(0).forEach((t) => clearInterval(t))
    removeEventListener('keydown', onKey)
    document.removeEventListener('visibilitychange', onVisibility)
    save()
  }

  function replace(S: GameState): void {
    state.value = S
    save()
  }

  function stopAll(): void {
    if (ending.value) return
    ending.value = true
    const next = (): void => {
      silenceNext(state.value)
      publish()
      if (state.value.over) {
        ending.value = false
        save()
      } else timers.push(window.setTimeout(next, SILENCE_DELAY))
    }
    next()
  }

  return {
    state,
    speed,
    ending,
    sound,
    lastFire,
    hit,
    start,
    stop,
    play,
    flash,
    armNext,
    arm: (i: number) => command(arm(state.value, i)),
    cycle: (i: number, s: number) => command(cycle(state.value, i, s)),
    buy: (k: BuyKey) => command(buy(state.value, k)),
    renounce: (k: GiveKey) => command(giveUp(state.value, k)),
    check: (i: number) => command(check(state.value, i)),
    fix: (i: number) => command(fix(state.value, i)),
    spread: () => command(spread(state.value)),
    setAuto(n: number): void {
      state.value.auto = n
      publish()
    },
    stopAll,
    restart: () => replace(fresh(newSeed())),
    jump: (act: 2 | 3) => replace(jumpTo(act, newSeed())),
  }
}

export type Game = ReturnType<typeof createGame>
export const GAME_KEY: InjectionKey<Game> = Symbol('game')

export function useGame(): Game {
  const g = inject(GAME_KEY)
  if (!g) throw new Error('Partie absente')
  return g
}
