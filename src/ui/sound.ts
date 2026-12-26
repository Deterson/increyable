import { ref } from 'vue'
import type { Action } from '../engine/index.ts'

const SEMITONES = { do: 0, re: 2, mi: 4, fa: 5, sol: 7, la: 9, si: 11 } as const
type Note = keyof typeof SEMITONES

/** Fréquence d'une note, la 440 Hz étant le la de l'octave 4. */
const hz = (note: Note, octave: number): number => 440 * 2 ** ((12 * (octave + 1) + SEMITONES[note] - 69) / 12)

/** Les notes d'Extraire, Façonner, Vendre et Refroidir. */
type Chord = Record<Action, number>
const chord = (d: [Note, number], f: [Note, number], j: [Note, number], k: [Note, number]): Chord => ({
  extract: hz(...d),
  shape: hz(...f),
  sell: hz(...j),
  cool: hz(...k),
})

const DO_MI_SOL_SI = chord(['do', 3], ['mi', 3], ['sol', 3], ['si', 3])
const DO_MI_SOL_RE = chord(['mi', 3], ['sol', 3], ['do', 4], ['re', 4])
const FA_LA_DO_MI = chord(['fa', 3], ['la', 3], ['do', 4], ['mi', 4])
const RE_FA_LA_DO = chord(['re', 3], ['fa', 3], ['la', 3], ['do', 4])
const LA_DO_MI_SOL = chord(['la', 3], ['do', 4], ['mi', 4], ['sol', 4])

/** Boucles pendant lesquelles chaque accord reste en place. */
export const LOOPS_PER_CHORD = 2

/** Suite d'accords de chaque acte, répétée en boucle. */
const CHORDS: Record<1 | 2 | 3, Chord[]> = {
  1: [DO_MI_SOL_SI],
  2: [DO_MI_SOL_SI, FA_LA_DO_MI],
  3: [DO_MI_SOL_RE, FA_LA_DO_MI, RE_FA_LA_DO, LA_DO_MI_SOL],
}

/** Note d'une touche, `loop` étant le nombre de boucles écoulées depuis le début de l'acte. */
export function noteFreq(k: Action, act: 1 | 2 | 3, loop: number): number {
  const chords = CHORDS[act]
  return chords[Math.floor(Math.max(0, loop) / LOOPS_PER_CHORD) % chords.length]![k]
}

/** Volume d'un écho par rapport au précédent. */
export const ECHO_FADE = 0.75

export interface Voice {
  /** Retard après la note, en secondes. */
  delay: number
  /** Volume par rapport à la note. */
  level: number
}

/**
 * La note et ses échos, en triolet : trois par temps de durée `beat`.
 * Aucun écho avant l'acte 3, un à son début, un de plus par renoncement.
 */
export function voices(act: 1 | 2 | 3, renounced: number, beat: number): Voice[] {
  const echoes = act === 3 ? 1 + renounced : 0
  return Array.from({ length: 1 + echoes }, (_, i) => ({ delay: (i * beat) / 3, level: ECHO_FADE ** i }))
}

/** Ce qui distingue le son d'une piste. */
export interface Tone {
  /** Désaccord, en centièmes de demi-ton. */
  detune: number
  /** Montée du son, en secondes. */
  attack: number
  /** Durée du son, 1 = normale. */
  length: number
  /** Volume d'une harmonique à l'octave, 0 = aucune. */
  shine: number
}

/** Une entrée par piste, dans l'ordre. Une note jouée à la main sonne comme la première. */
export const TRACK_TONES: Tone[] = [
  { detune: 0, attack: 0.008, length: 1, shine: 0 },
  { detune: 6, attack: 0.014, length: 1.15, shine: 0.06 },
  { detune: -6, attack: 0.004, length: 0.85, shine: 0.1 },
  { detune: 3, attack: 0.025, length: 1.3, shine: 0.03 },
]

export const toneOf = (track?: number): Tone => TRACK_TONES[track ?? 0] ?? TRACK_TONES[0]!

const PREF_KEY = 'boucles-son'

export function createSound(storage?: Pick<Storage, 'getItem' | 'setItem'>) {
  // Actif, sauf si le joueur l'a coupé.
  const enabled = ref(storage?.getItem(PREF_KEY) !== 'off')
  let ac: AudioContext | null = null

  /** Le navigateur n'autorise le son qu'après un geste du joueur : à appeler pendant ce geste. */
  function unlock(): void {
    if (!enabled.value) return
    ac ??= new AudioContext()
    if (ac.state === 'suspended') void ac.resume()
  }

  function toggle(): void {
    enabled.value = !enabled.value
    storage?.setItem(PREF_KEY, enabled.value ? 'on' : 'off')
    unlock()
  }

  /** Un oscillateur et son enveloppe. */
  function note(ctx: AudioContext, shape: OscillatorType, freq: number, peak: number, at: number, length: number, tone: Tone): void {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = shape
    o.frequency.value = freq
    o.detune.value = tone.detune
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(peak, at + tone.attack)
    g.gain.exponentialRampToValueAtTime(0.0001, at + length)
    o.connect(g).connect(ctx.destination)
    o.start(at)
    o.stop(at + length + 0.05)
  }

  function blip(k: Action, mult: number, act: 1 | 2 | 3, loop: number, echo: Voice[], tone: Tone): void {
    if (!enabled.value || !ac) return
    const freq = noteFreq(k, act, loop)
    const shape = k === 'extract' ? 'triangle' : 'sine'
    const length = (0.22 + 0.08 * mult) * tone.length
    for (const { delay, level } of echo) {
      const at = ac.currentTime + delay
      note(ac, shape, freq, 0.09 * level, at, length, tone)
      if (tone.shine) note(ac, 'sine', freq * 2, 0.09 * level * tone.shine, at, length, tone)
    }
  }

  return { enabled, toggle, unlock, blip }
}
