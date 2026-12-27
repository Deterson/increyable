import { ref } from 'vue'
import { GIVE_KEYS } from '../engine/index.ts'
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

/**
 * Le passe-bas de tout le son, en Hz. Il est grand ouvert, sauf à l'écran de fin : il se ferme alors en
 * une minute, comme sous l'océan, et se rouvre en une seconde.
 */
export const DEEP = { surface: 20000, floor: 180, sink: 60, rise: 1 }

/** La gamme de do majeur, en demi-tons depuis le do. */
const MAJOR = [0, 2, 4, 5, 7, 9, 11]

/** Note du degré `degree` de la gamme de do : 0 est le do4, 7 le do5. */
export const degreeFreq = (degree: number): number => hz('do', 4) * 2 ** ((12 * Math.floor(degree / 7) + MAJOR[degree % 7]!) / 12)

/** Degré (do6) à partir duquel un son d'achat ne monte plus seul : il glisse vers l'octave du dessous. */
export const SHEPARD_FROM = 14

/**
 * Les timbres des octaves successives au-delà de `SHEPARD_FROM`. Une voix garde le sien quand elle
 * passe au-dessus : le cycle recommence sans rupture, et le son continue d'évoluer.
 */
export const SHEPARD_VOICES: { wave: OscillatorType; volume: number; lowpass?: number }[] = [
  { wave: 'sine', volume: 1 },
  { wave: 'triangle', volume: 1 },
  // Carrée et dent de scie paraissent bien plus fortes.
  { wave: 'square', volume: 0.4, lowpass: 2500 },
  { wave: 'sawtooth', volume: 0.4, lowpass: 2500 },
]

export interface PurchaseNote {
  freq: number
  /** Volume par rapport à une note seule. */
  level: number
  /** Timbre : indice dans `SHEPARD_VOICES`. */
  voice: number
}

/**
 * Les notes du son d'un achat : la `degree`-ième après le do, `degree` étant le niveau déjà possédé.
 * Au-delà de `SHEPARD_FROM`, comme une gamme de Shepard, la note s'efface sur une octave au profit de
 * celle du dessous, puis l'illusion recommence avec le timbre suivant.
 */
export function purchaseNotes(degree: number): PurchaseNote[] {
  if (degree < SHEPARD_FROM) return [{ freq: degreeFreq(degree), level: 1, voice: 0 }]
  const step = (degree - SHEPARD_FROM) % MAJOR.length
  const fade = step / MAJOR.length
  const cycle = Math.floor((degree - SHEPARD_FROM) / MAJOR.length)
  const voice = (n: number): number => Math.min(n, SHEPARD_VOICES.length - 1)
  const top = { freq: degreeFreq(SHEPARD_FROM + step), level: 1 - fade, voice: voice(cycle) }
  const bottom = { freq: degreeFreq(SHEPARD_FROM + step - MAJOR.length), level: fade, voice: voice(cycle + 1) }
  return fade ? [top, bottom] : [top]
}

/** Degré du dernier niveau d'amélioration, où le vibrato atteint son maximum. */
export const LAST_DEGREE = 29

/** Vibrato d'un son d'achat, d'autant plus large que le niveau est élevé. */
export const purchaseVibrato = (degree: number): Tone['vibrato'] =>
  degree ? { rate: 6, depth: 45 * Math.min(1, degree / LAST_DEGREE) } : undefined

/** Volume d'un son d'achat, par rapport à une note. */
const PURCHASE_VOLUME = 1.25

/** Durée d'un son d'achat selon l'acte, en secondes. */
export const PURCHASE_LENGTH: Record<1 | 2 | 3, number> = { 1: 0.3, 2: 0.6, 3: 1 }

/** Les notes de l'accord en cours, de la plus grave à la plus aiguë, puis les mêmes à l'octave. */
export function strumNotes(act: 1 | 2 | 3, loop: number): number[] {
  const chord = (['extract', 'shape', 'sell', 'cool'] as const).map((k) => noteFreq(k, act, loop)).sort((a, b) => a - b)
  return [...chord, ...chord.map((f) => f * 2)]
}

/** Accord d'un renoncement : durée au premier et au dernier, en secondes, et volume d'une note. */
export const STRUM = { first: 0.4, last: 9, volume: 0.065 }

/** Durée de l'accord du `count`-ième renoncement : très court au début, de plus en plus long. */
export const strumLength = (count: number): number =>
  STRUM.first * (STRUM.last / STRUM.first) ** ((count - 1) / (GIVE_KEYS.length - 1))

/** Son de la surchauffe : durée, montée et extinction en secondes, et filtre. */
export const OVERHEAT = { length: 1.5, attack: 0.15, release: 0.8, lowpass: 500, volume: 0.06 }

/** La note de Refroidir dans l'accord en cours, descendue dans le grave. */
export function overheatFreq(act: 1 | 2 | 3, loop: number): number {
  let f = noteFreq('cool', act, loop)
  while (f > 130) f /= 2
  return f
}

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
 * Aucun écho avant l'acte 3, un à son début, un de plus par renoncement. `times` les multiplie.
 */
export function voices(act: 1 | 2 | 3, renounced: number, beat: number, times = 1): Voice[] {
  const echoes = act === 3 ? (1 + renounced) * times : 0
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
  /** Écart, en centièmes de demi-ton, de deux voix à l'unisson qui remplacent la note. À l'acte 3 seulement. */
  unison?: number
  /** Place entre les oreilles, de -1 (gauche) à 1 (droite). */
  pan?: number
  /** Durée en secondes, pour les sons hors des pistes. */
  length?: number
  /** Tenue puis extinction, en cases. Sans elles, le son s'éteint tout de suite. */
  hold?: { sustain: number; release: number }
}

/** Une entrée par piste, dans l'ordre, à partir de l'acte 2. Une note jouée à la main sonne comme la première. */
export const TRACK_TONES: Tone[] = [
  { detune: 3, wave: 'triangle', volume: 0.35, hold: { sustain: 1, release: 1 } },
  { detune: 6, wave: 'triangle', volume: 1, vibrato: { rate: 7, depth: 25 }, octave: 0.75 },
  // Une onde carrée paraît bien plus forte qu'un sinus.
  { detune: -6, wave: 'square', volume: 0.4, lowpass: 900 },
  { detune: 0, wave: 'sine', volume: 1.25, unison: 12 },
]

/** Place de chaque piste à partir de l'acte 2. */
export const TRACK_PANS = [-0.5, -0.25, 0.25, 0.5]

/** Montée de toutes les notes, en secondes. */
export const ATTACK = 0.008

/**
 * Instants d'une note depuis son départ : `fall`, où elle commence à s'éteindre, et `end`, le silence.
 * `beat` est la durée d'une case.
 */
export function envelope(tone: Tone, mult: number, beat: number): { fall: number; end: number } {
  if (!tone.hold) return { fall: ATTACK, end: tone.length ?? 0.22 + 0.08 * mult }
  return { fall: tone.hold.sustain * beat, end: (tone.hold.sustain + tone.hold.release) * beat }
}

/** Le son d'une piste, ou d'un geste à la main. À l'acte 1, toutes sonnent comme la première, au centre. */
export function toneOf(act: 1 | 2 | 3, track?: number): Tone {
  const { unison, ...tone } = TRACK_TONES[act > 1 ? (track ?? 0) : 0] ?? TRACK_TONES[0]!
  const pan = act > 1 && track !== undefined ? (TRACK_PANS[track] ?? 0) : 0
  return { ...tone, pan, ...(act === 3 && unison ? { unison } : {}) }
}

const PREF_KEY = 'increyable-son'
const OLD_PREF_KEY = 'boucles-son'

export function createSound(storage?: Pick<Storage, 'getItem' | 'setItem'>) {
  // Actif, sauf si le joueur l'a coupé.
  const enabled = ref((storage?.getItem(PREF_KEY) ?? storage?.getItem(OLD_PREF_KEY)) !== 'off')
  let ac: AudioContext | null = null
  /** Tout le son passe par ce passe-bas. */
  let master: BiquadFilterNode | null = null
  const panners = new Map<number, AudioNode>()
  let deep = false

  /** Amène le passe-bas vers sa position, à partir de là où il est. */
  function glide(): void {
    if (!ac || !master) return
    const f = master.frequency
    const now = ac.currentTime
    const from = f.value
    f.cancelScheduledValues(now)
    f.setValueAtTime(from, now)
    f.exponentialRampToValueAtTime(deep ? DEEP.floor : DEEP.surface, now + (deep ? DEEP.sink : DEEP.rise))
  }

  /** Plonge sous l'océan, ou remonte. */
  function dive(on: boolean): void {
    if (on === deep) return
    deep = on
    glide()
  }

  /** Où brancher un son placé à `pan`. */
  function outlet(ctx: AudioContext, pan = 0): AudioNode {
    if (!pan) return master!
    let p = panners.get(pan)
    if (!p) {
      const panner = ctx.createStereoPanner()
      panner.pan.value = pan
      panner.connect(master!)
      panners.set(pan, (p = panner))
    }
    return p
  }

  /** Le navigateur n'autorise le son qu'après un geste du joueur : à appeler pendant ce geste. */
  function unlock(): void {
    if (!enabled.value) return
    if (!ac) {
      ac = new AudioContext()
      master = ac.createBiquadFilter()
      master.type = 'lowpass'
      master.frequency.value = DEEP.surface
      master.connect(ac.destination)
      if (deep) glide()
    }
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
    out.connect(g).connect(outlet(ctx, tone.pan))
    o.start(at)
    o.stop(at + end + 0.05)
  }

  function blip(k: Action, mult: number, act: 1 | 2 | 3, loop: number, echo: Voice[], tone: Tone, beat: number): void {
    if (!enabled.value || !ac) return
    const freq = noteFreq(k, act, loop)
    for (const { delay, level, lowpass } of echo) {
      const at = ac.currentTime + delay
      const peak = 0.09 * level * tone.volume
      // À l'unisson, deux voix un peu désaccordées, chacune moins forte.
      const spread = tone.unison ? [-tone.unison, tone.unison] : [0]
      for (const d of spread) note(ac, tone.wave, freq, tone.unison ? peak * 0.6 : peak, at, mult, beat, { ...tone, detune: tone.detune + d }, lowpass)
      if (tone.octave) note(ac, 'sine', freq * 2, peak * tone.octave, at, mult, beat, tone, lowpass)
    }
  }

  /** Son d'un achat d'amélioration. À l'acte 1, une sinusoïde ; ensuite, une clochette. */
  function purchase(degree: number, act: 1 | 2 | 3): void {
    if (!enabled.value || !ac) return
    const length = PURCHASE_LENGTH[act]
    const vibrato = purchaseVibrato(degree)
    for (const { freq, level, voice } of purchaseNotes(degree)) {
      const { wave, volume, lowpass } = SHEPARD_VOICES[voice]!
      const peak = 0.09 * PURCHASE_VOLUME * level * volume
      note(ac, wave, freq, peak, ac.currentTime, 1, 0, { detune: 0, wave, volume: 1, lowpass, vibrato, length })
      // La clochette tient à cette seconde sinusoïde, à trois fois la note pour rester juste.
      if (act > 1) note(ac, 'sine', freq * 3, peak * 0.3, ac.currentTime, 1, 0, { detune: 0, wave: 'sine', volume: 1, vibrato, length: length / 2 })
    }
  }

  /** Accord gratté lentement, qui résonne, pour un renoncement. */
  function strum(act: 1 | 2 | 3, loop: number, count: number): void {
    if (!enabled.value || !ac) return
    const tone: Tone = { detune: 0, wave: 'triangle', volume: 1, lowpass: 2400, length: strumLength(count) }
    const start = ac.currentTime
    strumNotes(act, loop).forEach((freq, i) => note(ac!, tone.wave, freq, STRUM.volume, start + i * 0.07, 1, 0, tone))
  }

  /** Note grave qui enfle puis s'éteint, au début d'une surchauffe. */
  function overheat(act: 1 | 2 | 3, loop: number): void {
    if (!enabled.value || !ac) return
    const { length, attack, release, lowpass, volume } = OVERHEAT
    const at = ac.currentTime
    const o = ac.createOscillator()
    const filter = ac.createBiquadFilter()
    const g = ac.createGain()
    o.type = 'square'
    o.frequency.value = overheatFreq(act, loop)
    filter.type = 'lowpass'
    filter.frequency.value = lowpass
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(volume, at + attack)
    g.gain.setValueAtTime(volume, at + length - release)
    g.gain.linearRampToValueAtTime(0, at + length)
    o.connect(filter).connect(g).connect(master!)
    o.start(at)
    o.stop(at + length)
  }

  return { enabled, toggle, unlock, blip, purchase, strum, overheat, dive }
}
