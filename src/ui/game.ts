// Contrôleur : donne le temps au moteur, relaie les commandes, gère sauvegarde, son et clavier.
import { inject, reactive, ref, shallowRef, triggerRef } from 'vue'
import type { InjectionKey } from 'vue'
import {
  CFG,
  GIVE_BOOST,
  GIVE_KEYS,
  ORDER,
  buy,
  cap,
  check,
  clear,
  cycle,
  fix,
  fresh,
  giveNext,
  giveUp,
  lv,
  optimize,
  nextGame,
  jumpTo,
  jumpToEnd,
  press,
  silenceNext,
  spread,
  stepDur,
  tick,
} from '../engine/index.ts'
import type { Action, BuyKey, GameEvent, GameState, GiveKey, Result } from '../engine/index.ts'
import { loadGame, saveGame } from '../save/index.ts'
import { createSound, toneOf, voices } from './sound.ts'
import { startTicker } from './ticker.ts'
import { pct, times } from './format.ts'
import { t } from './i18n/index.ts'
import { ACTION_KEYS, hasKeyboard } from './keys.ts'

type Fire = Extract<GameEvent, { type: 'fire' }>

const MAX_TICK = 0.05
const MAX_CATCH_UP = 1800
const AUDIBLE_FIRES = 8
const SILENCE_DELAY = 900
/** Pas du jeu quand l’onglet est caché, en millisecondes. */
const HIDDEN_STEP = 50
const GESTURES = ['pointerdown', 'pointerup', 'keydown'] as const

const newSeed = (): number => (Date.now() ^ Math.floor(Math.random() * 2 ** 31)) | 0

export function createGame(storage: Storage) {
  const state = shallowRef<GameState>(loadGame(storage) ?? fresh(newSeed()))
  const speed = ref(1)
  const ending = ref(false)
  /** « Arrêter » a été pressé : le son remonte et l'écho double. */
  let surfaced = false
  const sound = createSound(storage)
  const keyboard = hasKeyboard()
  const keyLabel = (key: string): string | null => (keyboard ? key : null)
  const message = ref('')
  /** Efficacité d'un agent juste avant son dernier recadrage, affichée sous sa barre. */
  const fixedFrom = reactive<Record<number, number>>({})
  let recHinted = false
  // Acte en cours et nombre de boucles à ce moment, pour la suite d'accords.
  let chordAct = state.value.act
  let chordBase = state.value.loops
  const markAct = (): void => {
    chordAct = state.value.act
    chordBase = state.value.loops
  }
  const lastFire = reactive<Partial<Record<Action, { out: number; mult: number }>>>({})
  const hit = reactive<Record<Action, boolean>>({ extract: false, shape: false, sell: false, cool: false })
  let last = performance.now()
  let raf = 0
  const timers: number[] = []
  let stopTicker: (() => void) | null = null

  const publish = (): void => triggerRef(state)
  const save = (): void => saveGame(storage, state.value)

  function flash(k: Action, ms: number): void {
    hit[k] = true
    window.setTimeout(() => {
      hit[k] = false
    }, ms)
  }

  function consume(fires: Fire[]): void {
    const S = state.value
    // Les accords repartent du début à chaque changement d'acte.
    if (S.act !== chordAct) markAct()
    const audible = fires.length <= AUDIBLE_FIRES
    const echo = voices(S.act, S.gave.length, stepDur(S), surfaced ? 2 : 1)
    // Sans Tête de lecture, la machine tourne et rapporte en silence.
    const sequenced = lv(S, 'head') > 0
    for (const e of fires) {
      lastFire[e.action] = { out: e.out, mult: e.mult }
      if (e.src === 'track' && !sequenced) {
        flash(e.action, 110)
        continue
      }
      if (!audible) continue
      if (e.src === 'track') flash(e.action, 110)
      sound.blip(e.action, e.mult, S.act, S.loops - chordBase, echo, toneOf(S.act, e.track), stepDur(S))
    }
  }

  const firesOf = (events: GameEvent[]): Fire[] => events.filter((e): e is Fire => e.type === 'fire')

  const say = (text: string): void => {
    message.value = text
  }

  /** Premier message du jeu, ou rappel de la prochaine étape. */
  function hint(): void {
    const S = state.value
    const keys = [ACTION_KEYS.extract, ACTION_KEYS.shape, ACTION_KEYS.sell] as [string, string, string]
    if (!S.hands && !S.tracks.length) say(t.messages.start(keyboard ? keys : null))
    else if (S.tracks.length && !S.tracks.some((tr) => tr.some(Boolean))) say(t.messages.place(keyboard))
  }

  /** Transforme les événements du moteur en messages ; le dernier l'emporte. */
  function announce(events: GameEvent[]): void {
    const S = state.value
    for (const e of events) {
      switch (e.type) {
        case 'jam':
          sound.overheat(S.act, S.loops - chordBase)
          say(t.messages.jam)
          break
        case 'unlock':
          say(t.messages.coolUnlocked(keyLabel(ACTION_KEYS.cool)))
          break
        case 'full':
          say(t.messages.trackFull(cap(S)))
          break
        case 'noBase':
          say(t.messages.noBase)
          break
        case 'refused':
          say(t.messages.refused)
          break
        case 'check':
          delete fixedFrom[e.agent]
          say(t.messages.checked(t.agents.names[e.agent]!, pct(S.agents[e.agent]!.e)))
          break
        case 'fix':
          fixedFrom[e.agent] = e.was
          break
        case 'spread':
          say(t.messages.spread)
          break
        case 'give':
          sound.strum(S.act, S.loops - chordBase, S.gave.length)
          // Après le dernier renoncement, l'écran de fin se passe de message.
          // La partie perdue a son propre écran, lui aussi.
          say(S.gave.length < GIVE_KEYS.length && !S.lost ? t.messages.gaveUp(t.renounce.names[e.key], times(GIVE_BOOST[e.key])) : '')
          break
        case 'buy':
          if (e.key !== 'rec') sound.purchase(lv(S, e.key) - 1, S.act)
          if (e.key === 'rec') hint()
          else if (e.key === 'piste') say(t.messages.trackAdded(S.tracks.length))
          else if (e.key === 'deleg') say(t.messages.delegated)
          else if (e.key === 'renon') say(t.messages.renouncing)
          break
      }
    }
  }

  function advance(): void {
    const now = performance.now()
    let dt = Math.min(MAX_CATCH_UP, (now - last) / 1000) * speed.value
    last = now
    const fires: Fire[] = []
    const others: GameEvent[] = []
    while (dt > 0) {
      const d = Math.min(MAX_TICK, dt)
      for (const e of tick(state.value, d)) {
        if (e.type === 'fire') fires.push(e)
        else if (e.type !== 'step') others.push(e)
      }
      dt -= d
    }
    consume(fires)
    announce(others)
    sound.dive(state.value.gave.length === GIVE_KEYS.length && !surfaced)
    publish()
  }

  function command(r: Result): Result {
    consume(firesOf(r.events))
    announce(r.events)
    publish()
    return r
  }

  function frame(): void {
    advance()
    raf = requestAnimationFrame(frame)
  }

  function play(k: Action): Result {
    const r = command(press(state.value, k))
    const S = state.value
    if (r.ok && !recHinted && S.cr >= CFG.rec && !S.tracks.length) {
      recHinted = true
      say(t.messages.canAffordMachine)
    }
    return r
  }

  function onKey(e: KeyboardEvent): void {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || state.value.lost) return
    const key = e.key.toUpperCase()
    const action = ORDER.find((a) => ACTION_KEYS[a] === key)
    if (action) {
      play(action)
      flash(action, 90)
    }
  }

  const onVisibility = (): void => {
    if (document.hidden) save()
  }

  function start(): void {
    last = performance.now()
    if (!state.value.lost) {
      if (state.value.hands || state.value.act > 1) say(t.messages.resumed)
      hint()
    }
    raf = requestAnimationFrame(frame)
    // Onglet caché : le navigateur suspend l'animation, un Worker prend le relais pour garder le rythme.
    stopTicker = startTicker(() => document.hidden && advance(), HIDDEN_STEP)
    timers.push(window.setInterval(save, 5000))
    // En capture : le son est prêt avant que le geste ne joue sa note.
    for (const type of GESTURES) addEventListener(type, sound.unlock, true)
    addEventListener('keydown', onKey)
    document.addEventListener('visibilitychange', onVisibility)
  }

  function stop(): void {
    cancelAnimationFrame(raf)
    stopTicker?.()
    timers.splice(0).forEach((t) => clearInterval(t))
    for (const type of GESTURES) removeEventListener(type, sound.unlock, true)
    removeEventListener('keydown', onKey)
    document.removeEventListener('visibilitychange', onVisibility)
    save()
  }

  function replace(S: GameState, text?: string): void {
    state.value = S
    markAct()
    recHinted = false
    surfaced = false
    for (const k of Object.keys(fixedFrom)) delete fixedFrom[+k]
    save()
    if (text) say(text)
    else hint()
  }

  function stopAll(): void {
    if (ending.value) return
    ending.value = true
    surfaced = true
    sound.dive(false)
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
    keyboard,
    message,
    fixedFrom,
    speed,
    ending,
    sound,
    lastFire,
    hit,
    start,
    stop,
    play,
    flash,
    cycle: (i: number, s: number) => command(cycle(state.value, i, s)),
    clear: (i: number, s: number) => command(clear(state.value, i, s)),
    buy: (k: BuyKey) => command(buy(state.value, k)),
    optimize: () => command(optimize(state.value)),
    renounce: (k: GiveKey) => command(giveUp(state.value, k)),
    check: (i: number) => command(check(state.value, i)),
    fix: (i: number) => command(fix(state.value, i)),
    spread: () => command(spread(state.value)),
    setAuto(n: number): void {
      state.value.auto = n
      publish()
    },
    stopAll,
    restart: () => replace(nextGame(state.value)),
    giveNext: () => command(giveNext(state.value)),
    jump(to: 2 | 3 | 'end'): void {
      const { seed, replay } = state.value
      const S = to === 'end' ? jumpToEnd(newSeed()) : jumpTo(to, newSeed())
      replace({ ...S, seed, replay }, to === 'end' ? undefined : to === 2 ? t.messages.act2 : t.messages.act3)
      if (to === 'end') say('')
    },
  }
}

export type Game = ReturnType<typeof createGame>
export const GAME_KEY: InjectionKey<Game> = Symbol('game')

export function useGame(): Game {
  const g = inject(GAME_KEY)
  if (!g) throw new Error('Partie absente')
  return g
}
