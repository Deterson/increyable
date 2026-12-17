import { describe, expect, it } from 'vitest'
import { noteFreq } from './sound.ts'

// do3 = 130,81 Hz ; chaque demi-ton multiplie par 2^(1/12).
const semitones = (from: number, to: number): number => Math.round(12 * Math.log2(to / from))

describe('notes des touches', () => {
  it('acte 1 : do, mi, sol, si', () => {
    const f = (['D', 'F', 'J', 'K'] as const).map((k) => noteFreq(k, 1))
    expect(f[0]).toBeCloseTo(130.81, 1)
    expect([semitones(f[0]!, f[1]!), semitones(f[0]!, f[2]!), semitones(f[0]!, f[3]!)]).toEqual([4, 7, 11])
  })

  it('acte 2 : fa, la, do, mi', () => {
    const f = (['D', 'F', 'J', 'K'] as const).map((k) => noteFreq(k, 2))
    expect(f[0]).toBeCloseTo(174.61, 1)
    expect([semitones(f[0]!, f[1]!), semitones(f[0]!, f[2]!), semitones(f[0]!, f[3]!)]).toEqual([4, 7, 11])
    expect(f[2]).toBeCloseTo(261.63, 1)
    expect(f[3]).toBeCloseTo(329.63, 1)
  })

  it('acte 3 : la, do, mi, sol', () => {
    const f = (['D', 'F', 'J', 'K'] as const).map((k) => noteFreq(k, 3))
    expect(f[0]).toBeCloseTo(220, 1)
    expect(f[1]).toBeCloseTo(261.63, 1)
    expect(f[2]).toBeCloseTo(329.63, 1)
    expect(f[3]).toBeCloseTo(392, 1)
    expect([semitones(f[0]!, f[1]!), semitones(f[0]!, f[2]!), semitones(f[0]!, f[3]!)]).toEqual([3, 7, 10])
  })
})
