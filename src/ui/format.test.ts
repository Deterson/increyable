import { describe, expect, it } from 'vitest'
import { duration } from './format.ts'

describe('duration', () => {
  it('affiche les dixièmes de seconde', () => {
    expect(duration(0)).toBe('0,0 s')
    expect(duration(47.34)).toBe('47,3 s')
    expect(duration(59.99)).toBe('59,9 s')
  })

  it('ajoute les minutes puis les heures', () => {
    expect(duration(60)).toBe('1 min 00,0 s')
    expect(duration(725.38)).toBe('12 min 05,3 s')
    expect(duration(3725.38)).toBe('1 h 02 min 05,3 s')
  })
})
