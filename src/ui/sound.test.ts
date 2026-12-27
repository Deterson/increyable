import { describe, expect, it } from 'vitest'
import { ECHO_FADE, ECHO_LOWPASS, ECHO_SPACING, LOOPS_PER_CHORD, PURCHASE_LENGTH, SHEPARD_FROM, SHEPARD_VOICES, TRACK_TONES, createSound, degreeFreq, envelope, noteFreq, overheatFreq, purchaseNotes, purchaseVibrato, strumLength, strumNotes, toneOf, voices } from './sound.ts'

// Fréquences des notes utilisées, en Hz.
const HZ = {
  re3: 146.83,
  do3: 130.81,
  mi3: 164.81,
  fa3: 174.61,
  sol3: 196.0,
  la3: 220.0,
  si3: 246.94,
  do4: 261.63,
  re4: 293.66,
  mi4: 329.63,
  sol4: 392.0,
}

/** Les notes des quatre actions à une boucle donnée. */
const notes = (act: 1 | 2 | 3, loop: number): number[] => (['extract', 'shape', 'sell', 'cool'] as const).map((k) => noteFreq(k, act, loop))

const expectChord = (actual: number[], expected: number[]): void => {
  expect(actual).toHaveLength(4)
  actual.forEach((f, i) => expect(f).toBeCloseTo(expected[i]!, 1))
}

const DO_MI_SOL_SI = [HZ.do3, HZ.mi3, HZ.sol3, HZ.si3]
const FA_LA_DO_MI = [HZ.fa3, HZ.la3, HZ.do4, HZ.mi4]

describe('son des pistes', () => {
  it('quatre pistes, quatre sons différents', () => {
    expect(new Set(TRACK_TONES.map((t) => JSON.stringify(t))).size).toBe(4)
  })

  it('piste 1 : tenue d’une case, puis extinction d’une case, qui recouvre la note suivante', () => {
    expect(envelope(TRACK_TONES[0]!, 1, 0.5)).toEqual({ fall: 0.5, end: 1 })
    expect(envelope(TRACK_TONES[0]!, 4, 0.3)).toEqual({ fall: 0.3, end: 0.6 })
  })

  it('pistes 2 à 4 : la même enveloppe, sans tenue', () => {
    const short = envelope(TRACK_TONES[1]!, 1, 0.5)
    expect(short.end).toBeCloseTo(0.3)
    for (const tone of TRACK_TONES.slice(1)) expect(envelope(tone, 1, 0.5)).toEqual(short)
  })

  it('à l’acte 1, toutes les pistes sonnent pareil, au centre', () => {
    for (let track = 0; track < 4; track++) expect(toneOf(1, track)).toEqual({ ...TRACK_TONES[0], pan: 0 })
  })

  it('dès l’acte 2, chacune a son son et sa place, et un geste à la main sonne comme la première, au centre', () => {
    for (const act of [2, 3] as const) {
      expect(toneOf(act)).toEqual({ ...TRACK_TONES[0], pan: 0 })
      expect([0, 1, 2, 3].map((i) => toneOf(act, i).pan)).toEqual([-0.5, -0.25, 0.25, 0.5])
      expect(toneOf(act, 2).wave).toBe('square')
    }
  })

  it('la piste 4 passe à l’unisson à l’acte 3', () => {
    expect(toneOf(2, 3).unison).toBeUndefined()
    expect(toneOf(3, 3).unison).toBe(12)
    expect([0, 1, 2].map((i) => toneOf(3, i).unison)).toEqual([undefined, undefined, undefined])
  })
})

describe('filtre des échos', () => {
  it('la note reste nette, ses échos sont filtrés', () => {
    const [note, ...echoes] = voices(3, 2, 0.5)
    expect(note!.lowpass).toBeUndefined()
    expect(echoes.map((e) => e.lowpass)).toEqual([ECHO_LOWPASS, ECHO_LOWPASS, ECHO_LOWPASS])
  })
})

describe('son d’un achat', () => {
  it('monte la gamme de do, un degré par niveau', () => {
    const scale = [0, 1, 2, 3, 4, 7, 13].map((d) => purchaseNotes(d)[0]!.freq)
    const expected = [261.63, 293.66, 329.63, 349.23, 392, 523.25, 987.77]
    scale.forEach((f, i) => expect(f).toBeCloseTo(expected[i]!, 1))
  })

  it('au-delà de do6, la note s’efface au profit de celle du dessous', () => {
    for (let d = 0; d < SHEPARD_FROM; d++) expect(purchaseNotes(d)).toHaveLength(1)
    let top = 1
    for (let step = 1; step < 7; step++) {
      const [high, low] = purchaseNotes(SHEPARD_FROM + step)
      expect(low!.freq).toBeCloseTo(high!.freq / 2)
      expect([high!.voice, low!.voice]).toEqual([0, 1])
      expect(high!.level).toBeLessThan(top)
      expect(high!.level + low!.level).toBeCloseTo(1)
      top = high!.level
    }
    // Une octave plus loin, la note repart du même endroit.
    expect(purchaseNotes(SHEPARD_FROM + 7)[0]!.freq).toBe(purchaseNotes(SHEPARD_FROM)[0]!.freq)
    expect(purchaseNotes(29)[0]!.freq).toBeLessThan(degreeFreq(21))
  })

  it('une voix garde son timbre quand elle passe au-dessus, et une nouvelle arrive chaque octave', () => {
    for (const wrap of [SHEPARD_FROM + 7, SHEPARD_FROM + 14]) {
      const rising = purchaseNotes(wrap - 1)[1]!
      expect(purchaseNotes(wrap)[0]!.voice).toBe(rising.voice)
    }
    expect([14, 21, 28].map((d) => SHEPARD_VOICES[purchaseNotes(d)[0]!.voice]!.wave)).toEqual(['sine', 'triangle', 'square'])
    expect(SHEPARD_VOICES[purchaseNotes(29)[1]!.voice]!.wave).toBe('sawtooth')
  })

  it('vibre de plus en plus, et dure plus longtemps à chaque acte', () => {
    expect(purchaseVibrato(0)).toBeUndefined()
    for (let d = 2; d <= 29; d++) expect(purchaseVibrato(d)!.depth).toBeGreaterThan(purchaseVibrato(d - 1)!.depth)
    expect(purchaseVibrato(29)!.depth).toBe(45)
    expect(PURCHASE_LENGTH).toEqual({ 1: 0.3, 2: 0.6, 3: 1 })
  })
})

describe('accord d’un renoncement', () => {
  it('s’allonge à chaque renoncement, jusqu’à neuf secondes', () => {
    const lengths = [1, 2, 3, 4, 5, 6, 7].map(strumLength)
    expect(lengths[0]).toBeCloseTo(0.4)
    expect(lengths[6]).toBeCloseTo(9)
    for (let i = 1; i < 7; i++) expect(lengths[i]).toBeGreaterThan(lengths[i - 1]!)
  })

  it('gratte l’accord en cours, du grave à l’aigu, sur deux octaves', () => {
    const notes = strumNotes(3, 2)
    expect(notes).toHaveLength(8)
    expect([...notes].sort((a, b) => a - b)).toEqual(notes)
    expect(notes).toContain(noteFreq('sell', 3, 2))
  })
})

describe('son de la surchauffe', () => {
  it('joue la note de Refroidir dans le grave', () => {
    for (const [act, loop] of [[1, 0], [2, 2], [3, 6]] as const) {
      const f = overheatFreq(act, loop)
      expect(f).toBeLessThanOrEqual(130)
      expect(Math.log2(noteFreq('cool', act, loop) / f) % 1).toBeCloseTo(0)
    }
  })
})

describe('réglage du son', () => {
  it('actif par défaut, et le choix de le couper est retenu', () => {
    const store = new Map<string, string>()
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) }
    const sound = createSound(storage)
    expect(sound.enabled.value).toBe(true)
    sound.toggle()
    expect(createSound(storage).enabled.value).toBe(false)
  })
})

describe('échos en triolet', () => {
  it('aucun avant l’acte 3', () => {
    expect(voices(1, 0, 0.5)).toEqual([{ delay: 0, level: 1 }])
    expect(voices(2, 0, 0.5)).toHaveLength(1)
  })

  it('un écho au début de l’acte 3, un de plus à chaque renoncement', () => {
    for (let renounced = 0; renounced <= 7; renounced++) expect(voices(3, renounced, 0.5)).toHaveLength(2 + renounced)
  })

  it('deux fois plus nombreux après « Arrêter »', () => {
    expect(voices(3, 7, 0.5, 2)).toHaveLength(1 + 16)
    expect(voices(2, 7, 0.5, 2)).toHaveLength(1)
  })

  it('espacés de trois quarts de case, de plus en plus faibles', () => {
    const v = voices(3, 2, 0.6)
    v.forEach((voice, i) => {
      expect(voice.delay).toBeCloseTo(0.45 * i)
      expect(ECHO_SPACING).toBe(0.75)
      expect(voice.level).toBeCloseTo(ECHO_FADE ** i)
    })
  })
})

describe('notes des touches', () => {
  it('chaque accord reste deux boucles', () => {
    expect(LOOPS_PER_CHORD).toBe(2)
  })

  it('acte 1 : toujours do, mi, sol, si', () => {
    for (const loop of [0, 1, 2, 3, 10, 99]) expectChord(notes(1, loop), DO_MI_SOL_SI)
  })

  it('acte 2 : do, mi, sol, si, puis fa, la, do, mi, toutes les deux boucles', () => {
    expectChord(notes(2, 0), DO_MI_SOL_SI)
    expectChord(notes(2, 1), DO_MI_SOL_SI)
    expectChord(notes(2, 2), FA_LA_DO_MI)
    expectChord(notes(2, 3), FA_LA_DO_MI)
    expectChord(notes(2, 4), DO_MI_SOL_SI)
    expectChord(notes(2, 6), FA_LA_DO_MI)
  })

  it('acte 3 : quatre accords de deux boucles, puis on recommence', () => {
    const suite = [
      [HZ.mi3, HZ.sol3, HZ.do4, HZ.re4],
      FA_LA_DO_MI,
      [HZ.re3, HZ.fa3, HZ.la3, HZ.do4],
      [HZ.la3, HZ.do4, HZ.mi4, HZ.sol4],
    ]
    suite.forEach((chord, i) => {
      expectChord(notes(3, 2 * i), chord)
      expectChord(notes(3, 2 * i + 1), chord)
    })
    expectChord(notes(3, 8), suite[0]!)
    expectChord(notes(3, 14), suite[3]!)
  })

  it('le ré du premier accord de l’acte 3 est sa note la plus haute', () => {
    const first = notes(3, 0)
    expect(Math.max(...first)).toBe(first[3])
  })

  it('un nombre de boucles négatif reste sur le premier accord', () => {
    expectChord(notes(3, -5), notes(3, 0))
  })
})
