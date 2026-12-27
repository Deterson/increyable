import { describe, expect, it } from 'vitest'
import { playGame } from './bot.ts'

describe('robots', () => {
  it('finissent la partie avec des pistes en canon, en une vingtaine de minutes', () => {
    const r = playGame('canon', 1)
    expect(r.finished).toBe(true)
    expect(r.minutes).toBeGreaterThan(15)
    expect(r.minutes).toBeLessThan(25)
  })

  it('finissent aussi la partie avec des pistes au hasard', () => {
    expect(playGame('hasard', 1).finished).toBe(true)
  })

  it('rejouent la même partie avec la même graine', () => {
    expect(playGame('hasard', 4)).toEqual(playGame('hasard', 4))
  })
})
