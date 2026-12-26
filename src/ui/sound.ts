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
/** Écart entre deux échos, en cases. */
export const ECHO_SPACING = 3 / 4
/** Coupure du passe-bas des échos, en Hz : plus c'est bas, plus ils sont sourds. */
export const ECHO_LOWPASS = 1200

export interface Voice {
  /** Retard après la note, en secondes. */
  delay: number
  /** Volume par rapport à la note. */
  level: number
  /** Passe-bas propre à l'écho ; absent pour la note elle-même. */
  lowpass?: number
}

/**
 * La note et ses échos en triolet, `beat` étant la durée d’une case.
 * Aucun écho avant l'acte 3, un à son début, un de plus par renoncement.
 */
export function voices(act: 1 | 2 | 3, renounced: number, beat: number): Voice[] {
  const echoes = act === 3 ? 1 + renounced : 0
  return Array.from({ length: 1 + echoes }, (_, i) => ({
    delay: i * beat * ECHO_SPACING,
    level: ECHO_FADE ** i,
    lowpass: i ? ECHO_LOWPASS : undefined,
  }))
}

/** Ce qui distingue le son d'une piste. */
export interface Tone {
  /** Désaccord, en centièmes de demi-ton. */
  detune: number
  /** Forme d'onde. */
  wave: OscillatorType
  /** Volume, 1 = normal. */
  volume: number
  /** Coupure du filtre passe-bas, en Hz : plus c'est bas, plus c'est sourd. */
  lowpass?: number
  /** Vitesse en Hz, ampleur en centièmes de demi-ton. */
  vibrato?: { rate: number; depth: number }
  /** Volume d'une octave au-dessus. */
  octave?: number
  /** Tenue puis extinction, en cases. Sans elles, le son s'éteint tout de suite. */
  hold?: { sustain: number; release: number }
}

/** Une entrée par piste, dans l'ordre, à partir de l'acte 2. Une note jouée à la main sonne comme la première. */
export const TRACK_TONES: Tone[] = [
  { detune: 0, wave: 'sine', volume: 1.25 },
  { detune: 6, wave: 'triangle', volume: 1, vibrato: { rate: 7, depth: 25 }, octave: 0.75 },
  // Une onde carrée paraît bien plus forte qu'un sinus.
  { detune: -6, wave: 'square', volume: 0.4, lowpass: 900 },
  { detune: 3, wave: 'triangle', volume: 0.5, hold: { sustain: 1, release: 1 } },
]

/** Montée de toutes les notes, en secondes. */
export const ATTACK = 0.008

/**
 * Instants d'une note depuis son départ : `fall`, où elle commence à s'éteindre, et `end`, le silence.
 * `beat` est la durée d'une case.
 */
export function envelope(tone: Tone, mult: number, beat: number): { fall: number; end: number } {
  if (!tone.hold) return { fall: ATTACK, end: 0.22 + 0.08 * mult }
  return { fall: tone.hold.sustain * beat, end: (tone.hold.sustain + tone.hold.release) * beat }
}

/** À l'acte 1, toutes les pistes sonnent comme la première. */
export const toneOf = (act: 1 | 2 | 3, track?: number): Tone => TRACK_TONES[act > 1 ? (track ?? 0) : 0] ?? TRACK_TONES[0]!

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

  /** Un oscillateur, son enveloppe et les effets de sa piste. */
  function note(ctx: AudioContext, wave: OscillatorType, freq: number, peak: number, at: number, mult: number, beat: number, tone: Tone, muffle?: number): void {
    const { fall, end } = envelope(tone, mult, beat)
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = wave
    o.frequency.value = freq
    o.detune.value = tone.detune
    if (tone.vibrato) {
      const lfo = ctx.createOscillator()
      const depth = ctx.createGain()
      lfo.frequency.value = tone.vibrato.rate
      depth.gain.value = tone.vibrato.depth
      lfo.connect(depth).connect(o.detune)
      lfo.start(at)
      lfo.stop(at + end)
    }
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(peak, at + ATTACK)
    if (tone.hold) {
      g.gain.setValueAtTime(peak, at + fall)
      // Linéaire : l'extinction reste audible sur toute la case, et se fond dans la note suivante.
      g.gain.linearRampToValueAtTime(0.0001, at + end)
    } else g.gain.exponentialRampToValueAtTime(0.0001, at + end)
    let out: AudioNode = o
    for (const cutoff of [tone.lowpass, muffle]) {
      if (!cutoff) continue
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = cutoff
      out = out.connect(filter)
    }
    out.connect(g).connect(ctx.destination)
    o.start(at)
    o.stop(at + end + 0.05)
  }

  function blip(k: Action, mult: number, act: 1 | 2 | 3, loop: number, echo: Voice[], tone: Tone, beat: number): void {
    if (!enabled.value || !ac) return
    const freq = noteFreq(k, act, loop)
    for (const { delay, level, lowpass } of echo) {
      const at = ac.currentTime + delay
      const peak = 0.09 * level * tone.volume
      note(ac, tone.wave, freq, peak, at, mult, beat, tone, lowpass)
      if (tone.octave) note(ac, 'sine', freq * 2, peak * tone.octave, at, mult, beat, tone, lowpass)
    }
  }

  return { enabled, toggle, unlock, blip }
}
