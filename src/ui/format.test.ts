import { describe, expect, it } from 'vitest'
import { duration, fmt, split } from './format.ts'

describe('split', () => {
  it('garde la place de la décimale, qu’elle s’affiche ou non', () => {
    expect(split(75e6)).toMatchObject({ whole: '75', decimal: ',0', hidden: true })
    expect(split(75.1e6)).toMatchObject({ whole: '75', decimal: ',1', hidden: false })
    expect(split(75e6).unit).toBe(split(75.1e6).unit)
  })

  it('n’en réserve pas quand il n’y en a jamais', () => {
    expect(split(250e6).decimal).toBe('')
    expect(split(1234).decimal).toBe('')
  })

  it('n’en met plus quand l’arrondi atteint la limite', () => {
    expect(split(99.96e6)).toMatchObject({ whole: '100', decimal: '' })
    expect(split(9.96)).toMatchObject({ whole: '10', decimal: '' })
  })

  it('donne le même texte qu’avant', () => {
    expect([0, 9.96, 12, 99.96e6].map(fmt)).toEqual(['0', '10', '12', '100 M'])
  })
})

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
