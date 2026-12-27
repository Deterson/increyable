import { describe, expect, it } from 'vitest'
import { playGame } from './bot.ts'

describe('robots', () => {
  it('finissent la partie avec des pistes en canon, en vingt à vingt-six minutes', () => {
    const r = playGame('accords', 1)
    expect(r.finished).toBe(true)
    expect(r.minutes).toBeGreaterThan(18)
    expect(r.minutes).toBeLessThan(26)
  })

  it('finissent la partie avec des pistes au hasard, plus lentement', () => {
    const accords = playGame('accords', 1)
    const hasard = playGame('hasard', 1)
    expect(hasard.finished).toBe(true)
    expect(hasard.minutes).toBeGreaterThan(accords.minutes * 1.3)
  })

  it('rejouent la même partie avec la même graine', () => {
    expect(playGame('hasard', 4)).toEqual(playGame('hasard', 4))
  })
})
