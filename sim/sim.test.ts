import { describe, expect, it } from 'vitest'
import { playGame } from './bot.ts'

describe('robots', () => {
  it('finissent la partie avec des pistes en canon, en moins de trois quarts d’heure', () => {
    const r = playGame('canon', 1)
    expect(r.finished).toBe(true)
    expect(r.minutes).toBeGreaterThan(25)
    expect(r.minutes).toBeLessThan(45)
  })

  it('finissent aussi la partie avec des pistes au hasard', () => {
    expect(playGame('hasard', 1).finished).toBe(true)
  })

  it('rejouent la même partie avec la même graine', () => {
    expect(playGame('hasard', 4)).toEqual(playGame('hasard', 4))
  })
})
