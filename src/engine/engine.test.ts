import { describe, expect, it } from 'vitest'
import {
  CFG,
  ORDER,
  canOptimize,
  optimize,
  forecast,
  GIVE_BOOST,
  GIVE_KEYS,
  JUMP,
  analyse,
  avail,
  canAfford,
  nextGoal,
  boost,
  bpNow,
  buy,
  canon,
  cap,
  check,
  clear,
  cost,
  cycle,
  emptyTrack,
  endPhrase,
  err,
  fix,
  fresh,
  hotYield,
  giveNext,
  giveCost,
  giveUp,
  nextGame,
  jumpTo,
  jumpToEnd,
  nextRandom,
  powerMult,
  press,
  price,
  said,
  shown,
  silenceNext,
  spread,
  stepDur,
  tick,
  waived,
} from './index.ts'
import type { Action, GameEvent, GameState, Track } from './index.ts'

const track = (cells: Partial<Record<number, Action>>): Track => {
  const t = emptyTrack()
  for (const [s, k] of Object.entries(cells)) t[+s] = k as Action
  return t
}

/** Avance d'exactement un temps. */
const step = (S: GameState): GameEvent[] => tick(S, stepDur(S))
const steps = (S: GameState, n: number): GameEvent[] => Array.from({ length: n }, () => step(S)).flat()
const fires = (ev: GameEvent[]) => ev.flatMap((e) => (e.type === 'fire' ? [e] : []))

describe('outil de test : renoncement suivant', () => {
  it('renonce dans l’ordre de la liste, le clic en dernier, sans toucher aux crédits, à l’acte 3 seulement', () => {
    expect(giveNext(jumpTo(2, 1)).ok).toBe(false)
    const S = jumpTo(3, 1)
    const cr = S.cr
    for (const k of [...GIVE_KEYS.filter((g) => g !== 'pads'), 'pads' as const]) {
      expect(giveNext(S).events).toEqual([{ type: 'give', key: k }])
      expect(S.cr).toBe(cr)
    }
    expect(giveNext(S).ok).toBe(false)
    expect(S.lost).toBe(false)
  })
})

describe('renoncer au clic', () => {
  it('avant tout le reste, la partie est perdue : le temps s’arrête et plus rien ne répond', () => {
    const S = jumpTo(3, 1)
    S.cr = 1e12
    expect(giveUp(S, 'pads').ok).toBe(true)
    expect(S.lost).toBe(true)
    const t = S.t
    expect(tick(S, 5)).toEqual([])
    expect(S.t).toBe(t)
    S.tokens = 4
    const commands = [press(S, 'sell'), buy(S, 'ext'), giveUp(S, 'col'), cycle(S, 0, 0), clear(S, 0, 0), check(S, 0), fix(S, 0), spread(S), optimize(S)]
    expect(commands.map((r) => r.ok)).toEqual(commands.map(() => false))
  })

  it('en dernier, la partie va jusqu’à sa fin', () => {
    const S = jumpToEnd(1)
    expect(S.gave).toHaveLength(GIVE_KEYS.length)
    expect(S.lost).toBe(false)
    expect(silenceNext(S).ok).toBe(true)
  })
})

describe('rejouer', () => {
  const finished = (seed: number, replay = 0) => Object.assign(fresh(seed, replay), { gave: [...GIVE_KEYS] })

  it('garde la graine, et compte la partie seulement si elle était terminée', () => {
    expect(nextGame(fresh(42))).toMatchObject({ seed: 42, replay: 0 })
    expect(nextGame(finished(42))).toMatchObject({ seed: 42, replay: 1 })
    expect(nextGame(finished(42, 1))).toEqual(fresh(42, 2))
  })

  it('montre toutes les phrases à la suite, la graine choisissant la première', () => {
    let S = finished(-5)
    const seen: number[] = []
    for (let i = 0; i < 8; i++) {
      seen.push(endPhrase(S, 8))
      S = Object.assign(nextGame(S), { gave: [...GIVE_KEYS] })
    }
    expect(new Set(seen).size).toBe(8)
    expect(endPhrase(S, 8)).toBe(seen[0])
    expect(seen[1]).toBe((seen[0]! + 1) % 8)
  })

  it('tire un hasard différent à chaque partie', () => {
    expect(fresh(42, 1).rng).not.toBe(fresh(42).rng)
    expect(fresh(42).rng).toBe(42)
  })
})

describe('aléatoire', () => {
  it('une même graine donne la même suite', () => {
    const a = { rng: 42 }
    const b = { rng: 42 }
    expect(Array.from({ length: 5 }, () => nextRandom(a))).toEqual(Array.from({ length: 5 }, () => nextRandom(b)))
  })

  it('reste dans [0, 1[', () => {
    const h = { rng: 7 }
    for (let i = 0; i < 1000; i++) {
      const x = nextRandom(h)
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x).toBeLessThan(1)
    }
  })

  it('deux parties de même graine se déroulent à l’identique', () => {
    const run = (seed: number) => {
      const S = jumpTo(2, seed)
      S.cr = 1e6
      buy(S, 'agent')
      buy(S, 'agent')
      for (let i = 0; i < 400; i++) tick(S, 0.05)
      return JSON.stringify(S)
    }
    expect(run(3)).toBe(run(3))
    expect(run(3)).not.toBe(run(4))
  })
})

describe('analyse des pistes', () => {
  it('marque la même action deux fois de suite, en boucle', () => {
    const A = analyse([track({ 2: 'extract', 8: 'extract' })])
    expect(A.cells[0]![2]!.mono).toBe(true)
    expect(A.cells[0]![8]!.mono).toBe(true)
    const B = analyse([track({ 2: 'extract', 8: 'shape' })])
    expect(B.cells[0]![2]!.mono).toBe(false)
    expect(B.cells[0]![8]!.mono).toBe(false)
  })

  it('une action seule sur sa piste n’est jamais répétée', () => {
    expect(analyse([track({ 3: 'extract' })]).cells[0]![3]!.mono).toBe(false)
  })

  it('le canon place des actions différentes à chaque temps', () => {
    const tracks = canon(4, 8)
    for (let s = 0; s < CFG.steps; s += 2) expect(new Set(tracks.map((t) => t[s])).size).toBe(4)
  })
})

describe('résolution d’un temps', () => {
  it('des actions sur un même temps ne se renforcent pas, ni sur les pistes ni à la main', () => {
    const S = fresh(1)
    S.tracks = [track({ 1: 'extract' }), track({ 1: 'shape' })]
    S.brut = 100
    expect(fires(step(S)).map((e) => e.mult)).toEqual([1, 1])
    expect(fires(press(S, 'shape').events)[0]!.mult).toBe(1)
  })

  it('chaque action dit de quelle piste elle vient, sauf à la main', () => {
    const S = fresh(1)
    S.tracks = [track({ 1: 'shape' }), emptyTrack(), track({ 1: 'extract' })]
    expect(fires(step(S)).map((e) => [e.action, e.track])).toEqual([['extract', 2], ['shape', 0]])
    expect(fires(press(S, 'extract').events)[0]!.track).toBeUndefined()
  })

  it('résout dans l’ordre Extraire, Façonner, Vendre, Refroidir', () => {
    const S = fresh(1)
    S.tracks = [track({ 1: 'cool' }), track({ 1: 'sell' }), track({ 1: 'shape' }), track({ 1: 'extract' })]
    expect(fires(step(S)).map((e) => e.action)).toEqual(['extract', 'shape', 'sell', 'cool'])
  })

  it('doublon : les deux actions comptent et chauffent', () => {
    const S = fresh(1)
    S.tracks = [track({ 1: 'extract' }), track({ 1: 'extract' })]
    const out = fires(step(S))
    expect(out.map((e) => e.mult)).toEqual([1, 1])
    expect(S.brut).toBeGreaterThan(2 * CFG.ext)
    expect(S.heat).toBeGreaterThan(CFG.heat.extract)
  })

  it('un doublon peut déclencher la surchauffe', () => {
    const S = fresh(1)
    S.tracks = [track({ 1: 'extract' }), track({ 1: 'extract' })]
    S.heat = CFG.heatMax - 1
    S.acc = stepDur(S)
    expect(tick(S, 0.001)).toContainEqual({ type: 'jam' })
  })

  it('répétition : moitié moins sur une piste qui répète la même action', () => {
    const S = fresh(1)
    S.tracks = [track({ 1: 'extract', 5: 'extract' })]
    const out = fires(step(S))
    expect(out[0]!.mult).toBe(CFG.mono)
    expect(S.brut).toBeCloseTo(CFG.ext * CFG.mono)
  })

  it('Fordisme : la répétition ne pénalise plus', () => {
    const S = fresh(1)
    S.ups.fordism = 1
    S.tracks = [track({ 1: 'extract', 5: 'extract' })]
    expect(fires(step(S))[0]!.mult).toBe(1)
    expect(analyse(S.tracks, waived(S)).cells[0]![5]!.mono).toBe(false)
  })

  it('le rendement à chaud multiplie les crédits d’une vente', () => {
    const sale = (heat: number): number => {
      const S = fresh(1)
      S.pieces = 100
      S.heat = heat
      return fires(press(S, 'sell').events)[0]!.out
    }
    expect(sale(CFG.heatMax / 2)).toBeCloseTo(sale(0) * 1.5)
  })

  it('Façonner ne dépasse pas le brut disponible', () => {
    const S = fresh(1)
    S.tracks = [track({ 1: 'shape' })]
    S.brut = 0.5
    step(S)
    expect(S.brut).toBe(0)
    expect(S.pieces).toBe(0.5)
  })

  it('compte les boucles et estime le gain sans les ventes à la main', () => {
    const S = fresh(1)
    S.pieces = 1000
    S.tracks = [track({ 1: 'sell' })]
    press(S, 'sell')
    expect(S.own).toBe(0)
    steps(S, CFG.steps)
    expect(S.loops).toBe(1)
    expect(S.hist).toHaveLength(1)
    expect(bpNow(S)).toBeGreaterThan(0)
    for (let i = 0; i < 5; i++) steps(S, CFG.steps)
    expect(S.hist).toHaveLength(CFG.histLen)
  })
})

describe('chaleur', () => {
  it('multiplie le rendement jusqu’à presque ×2', () => {
    const S = fresh(1)
    S.heat = 50
    const [e] = fires(press(S, 'extract').events)
    expect(e!.out).toBeCloseTo(CFG.ext * 1.5)
  })

  it('l’Isolation relève de 0,1 le rendement à froid comme à la limite, jusqu’à dix niveaux', () => {
    const S = fresh(1)
    for (const n of [0, 1, 10]) {
      S.ups.cool = n
      S.heat = 0
      expect(hotYield(S)).toBeCloseTo(1 + 0.1 * n)
      S.heat = CFG.heatMax
      expect(hotYield(S)).toBeCloseTo(2 + 0.1 * n)
    }
    expect(avail(Object.assign(S, { tracks: [emptyTrack()] }), 'cool')).toBe(false)
    S.ups.cool = 9
    expect(avail(S, 'cool')).toBe(true)
  })

  it('redescend seule', () => {
    const S = fresh(1)
    S.heat = 50
    tick(S, 10)
    expect(S.heat).toBeCloseTo(50 * Math.exp(-CFG.passive * 10))
  })

  it('surchauffe à 100 : tout s’arrête pendant cinq secondes', () => {
    const S = fresh(1)
    S.tracks = [track({ 1: 'extract' })]
    S.heat = 97
    const r = press(S, 'extract')
    expect(r.events.some((e) => e.type === 'jam')).toBe(true)
    expect(S.jam).toBe(CFG.jam)
    expect(S.heat).toBe(CFG.heatMax)
    expect(S.jams).toBe(1)
    expect(press(S, 'extract').ok).toBe(false)
    const brut = S.brut
    const ev = tick(S, CFG.jam - 0.01)
    expect(fires(ev)).toHaveLength(0)
    expect(S.brut).toBe(brut)
    const end = tick(S, 0.02)
    expect(end.some((e) => e.type === 'unjam')).toBe(true)
    expect(S.heat).toBeLessThanOrEqual(CFG.jamFloor)
    expect(press(S, 'extract').ok).toBe(true)
  })

  it('Refroidir est verrouillée tant que le joueur ne l’a pas débloquée', () => {
    const S = fresh(1)
    S.heat = 30
    expect(press(S, 'cool').ok).toBe(false)
    S.flags.cool = true
    const [e] = fires(press(S, 'cool').events)
    expect(e!.out).toBe(CFG.cool)
    expect(S.heat).toBeCloseTo(30 - CFG.cool)
  })

  it('Refroidir se débloque à la fin de la première surchauffe', () => {
    const S = fresh(1)
    S.heat = 97
    press(S, 'extract')
    expect(S.flags.cool).toBe(false)
    tick(S, CFG.jam / 2)
    expect(S.flags.cool).toBe(false)
    const ev = tick(S, CFG.jam)
    expect(S.flags.cool).toBe(true)
    expect(ev).toContainEqual({ type: 'unlock', action: 'cool' })
  })

  it('n’annonce le déblocage de Refroidir qu’une fois', () => {
    const S = fresh(1)
    S.heat = 97
    press(S, 'extract')
    tick(S, CFG.jam + 1)
    S.heat = 97
    press(S, 'extract')
    expect(tick(S, CFG.jam + 1).some((e) => e.type === 'unlock')).toBe(false)
  })

  it('Isolation réduit la chaleur de chaque action', () => {
    const S = fresh(1)
    S.ups.cool = 2
    press(S, 'extract')
    expect(S.heat).toBeCloseTo(CFG.heat.extract * CFG.factor.cool ** 2)
  })
})

describe('vente', () => {
  it('chaque vente fait baisser le prix, qui remonte avec le temps', () => {
    const S = fresh(1)
    S.pieces = 1000
    const [e] = fires(press(S, 'sell').events)
    expect(e!.out).toBeGreaterThan(0)
    expect(S.pieces).toBe(1000 - CFG.ven)
    expect(S.dem).toBeLessThan(1)
    const low = S.dem
    tick(S, 30)
    expect(S.dem).toBeGreaterThan(low)
    expect(S.dem).toBeGreaterThan(0.95)
  })

  it('sans pièces, la vente ne rapporte rien', () => {
    const S = fresh(1)
    const [e] = fires(press(S, 'sell').events)
    expect(e!.out).toBe(0)
    expect(S.cr).toBe(0)
  })
})

describe('actions sur les cases', () => {
  const machine = () => {
    const S = fresh(1)
    S.tracks = [emptyTrack()]
    return S
  }

  it('dès le début, on pose une action et on la change, sans pouvoir la retirer', () => {
    const S = machine()
    const seen = []
    for (let i = 0; i < 4; i++) {
      expect(cycle(S, 0, 0).ok).toBe(true)
      seen.push(S.tracks[0]![0])
    }
    expect(seen).toEqual(['extract', 'shape', 'sell', 'extract'])
    S.flags.cool = true
    S.tracks[0]![0] = 'sell'
    cycle(S, 0, 0)
    expect(S.tracks[0]![0]).toBe('cool')
    expect(clear(S, 0, 0).ok).toBe(false)
  })

  it('la Suppression de case permet de vider, au clic droit comme en faisant défiler', () => {
    const S = machine()
    S.ups.erase = 1
    S.tracks[0]![0] = 'sell'
    cycle(S, 0, 0)
    expect(S.tracks[0]![0]).toBeNull()
    S.tracks[0]![0] = 'shape'
    expect(clear(S, 0, 0).events).toEqual([{ type: 'edit' }])
    expect(S.tracks[0]![0]).toBeNull()
    expect(clear(S, 0, 0).ok).toBe(false)
  })

  it('refuse d’ajouter une action sur une piste pleine', () => {
    const S = machine()
    for (let s = 0; s < CFG.baseCap; s++) cycle(S, 0, s)
    const r = cycle(S, 0, 8)
    expect(r.ok).toBe(false)
    expect(r.events).toEqual([{ type: 'full' }])
  })
})

describe('Tête de lecture', () => {
  const play = (head: number) => {
    const S = fresh(1)
    S.ups.head = head
    S.tracks = [track({ 1: 'extract', 5: 'shape', 9: 'sell' })]
    return { S, ev: steps(S, CFG.steps * 3) }
  }

  it('la machine tourne et rapporte dès le début, une action après l’autre', () => {
    const { S, ev } = play(0)
    expect(fires(ev).slice(0, 3).map((e) => e.action)).toEqual(['extract', 'shape', 'sell'])
    expect(S.cr).toBeGreaterThan(0)
  })

  it('ne change rien à ce que la machine rapporte', () => {
    expect(play(1).S.cr).toBe(play(0).S.cr)
    expect(play(1).ev).toEqual(play(0).ev)
  })

  it('apparaît une fois la machine installée', () => {
    const S = fresh(1)
    expect(avail(S, 'head')).toBe(false)
    S.cr = CFG.rec
    buy(S, 'rec')
    expect(avail(S, 'head')).toBe(true)
  })
})

describe('Qualité', () => {
  const sale = (qual: number, dem: number) => {
    const S = fresh(1)
    S.ups.qual = qual
    S.pieces = 1000
    S.dem = dem
    const out = fires(press(S, 'sell').events)[0]!.out
    return { out, sold: 1000 - S.pieces, dem: S.dem }
  }

  it('monte le prix de 15 % par niveau, et ce gain reste entier quand le prix baisse', () => {
    for (const dem of [1, 0.1]) {
      const base = sale(0, dem)
      const boosted = sale(3, dem)
      expect(boosted.out - base.out).toBeCloseTo((CFG.factor.qual ** 3 - 1) * CFG.price * base.sold)
      expect(boosted.dem).toBeCloseTo(base.dem)
    }
    const S = fresh(1)
    S.ups.qual = 3
    S.dem = 0.1
    expect(price(S)).toBeCloseTo((0.1 + 1.15 ** 3 - 1) * CFG.price)
    S.dem = 1
    expect(price(S)).toBeCloseTo(1.15 ** 3 * CFG.price)
  })
})

describe('Puissance', () => {
  const sale = (power: number, src: 'machine' | 'main') => {
    const S = fresh(1)
    S.ups.power = power
    S.pieces = 1000
    if (src === 'main') return { S, out: fires(press(S, 'sell').events)[0]!.out }
    S.tracks = [track({ 1: 'sell' })]
    return { S, out: fires(step(S))[0]!.out }
  }

  it('fait compter chaque action de la machine deux, trois puis quatre fois', () => {
    const base = sale(0, 'machine')
    for (const level of [1, 2, 3]) {
      const boosted = sale(level, 'machine')
      expect(boosted.out).toBeCloseTo(base.out * (level + 1))
      expect(1000 - boosted.S.pieces).toBeCloseTo((1000 - base.S.pieces) * (level + 1))
      expect(boosted.S.dem).toBeCloseTo(base.S.dem)
    }
    const S = fresh(1)
    S.ups.power = 3
    S.tracks = [track({ 1: 'extract' })]
    expect(fires(step(S))[0]!.out).toBeCloseTo(4 * CFG.ext)
  })

  it('ne change ni les gestes à la main ni Refroidir, et ne chauffe pas plus', () => {
    expect(sale(3, 'main').out).toBeCloseTo(sale(0, 'main').out)
    const S = fresh(1)
    S.ups.power = 3
    S.flags.cool = true
    S.heat = 90
    S.tracks = [track({ 1: 'cool' })]
    expect(fires(step(S))[0]!.out).toBeCloseTo(CFG.cool)
    S.heat = 0
    S.tracks = [emptyTrack(), track({ [(S.step + 1) % CFG.steps]: 'extract' })]
    step(S)
    expect(S.heat).toBeCloseTo(CFG.heat.extract)
  })

  it('s’arrête à la délégation, et les agents copient la machine sans elle', () => {
    const delegate = (power: number) => {
      const S = fresh(1)
      S.ups.power = power
      S.tracks = [track({ 1: 'sell' }), track({ 5: 'sell' }), track({ 9: 'sell' })]
      S.pieces = 1e4
      for (let i = 0; i < CFG.steps * 4; i++) tick(S, stepDur(S))
      S.cr = CFG.delegCost
      expect(buy(S, 'deleg').ok).toBe(true)
      return S
    }
    const plain = delegate(0)
    const boosted = delegate(3)
    expect(boosted.bp).toBeCloseTo(plain.bp)
    expect(powerMult(boosted)).toBe(1)
    expect(avail(Object.assign(boosted, { ups: {} }), 'power')).toBe(false)
  })

  it('a trois rangs, une fois la machine installée', () => {
    const S = fresh(1)
    expect(avail(S, 'power')).toBe(false)
    S.tracks = [emptyTrack()]
    S.cr = 1e6
    for (let i = 0; i < 3; i++) expect(buy(S, 'power').ok).toBe(true)
    expect(avail(S, 'power')).toBe(false)
  })
})

describe('machine optimale aléatoire', () => {
  const ready = (ups: GameState['ups'] = {}) => {
    const S = fresh(5)
    S.ups = { piste: 2, cell: 4, ext: 6, fac: 6, ven: 6, qual: 4, cool: 3, fordism: 1, opti: 1, head: 1, ...ups }
    S.flags.cool = true
    S.tracks = [emptyTrack(), emptyTrack(), emptyTrack()]
    return S
  }
  const count = (S: GameState, k: Action) => S.tracks.flat().filter((c) => c === k).length
  /** Fait tourner la machine `loops` boucles et compte les surchauffes. */
  const run = (S: GameState, loops: number) => {
    let jams = 0
    for (let i = 0; i < loops * CFG.steps; i++) jams += tick(S, stepDur(S)).filter((e) => e.type === 'jam').length
    return jams
  }
  /** Une fin d'acte 2 : quatre pistes pleines, Vente très en avance sur le reste. */
  const late4 = () => {
    const S = ready({ piste: 3, cell: 8, ext: 15, fac: 15, ven: 17, qual: 12, cool: 10, tempo: 4 })
    S.act = 2
    S.tracks = Array.from({ length: 4 }, emptyTrack)
    return S
  }

  it('demande son amélioration et une machine qu’on peut encore modifier', () => {
    const S = ready({ opti: 0 })
    expect(canOptimize(S)).toBe(false)
    expect(optimize(S).ok).toBe(false)
    S.ups.opti = 1
    expect(canOptimize(S)).toBe(true)
    S.gave = ['rec']
    expect(optimize(S).ok).toBe(false)
  })

  it('pose des actions qui rapportent sans jamais surchauffer, dans la limite des pistes', () => {
    const S = ready()
    expect(optimize(S).events).toEqual([{ type: 'edit' }])
    for (const t of S.tracks) expect(t.filter(Boolean).length).toBeLessThanOrEqual(cap(S))
    for (const k of ['extract', 'shape', 'sell'] as const) expect(count(S, k)).toBeGreaterThan(0)
    const canonical = canon(3, cap(S))
    expect(forecast(S, S.tracks).money).toBeGreaterThan(forecast(S, canonical).money)
  })

  it('ne surchauffe pas, même lancée à chaud, et le stock de pièces ne baisse pas', () => {
    for (const make of [ready, late4, () => ready({ cool: 0, tempo: 6, cell: 8 })]) {
      for (const heat of [0, 60, 95]) {
        const S = make()
        S.heat = heat
        S.pieces = 1000
        S.brut = 1000
        optimize(S)
        expect(run(S, 10)).toBe(0)
        const stock = S.pieces
        expect(run(S, 30)).toBe(0)
        expect(S.pieces).toBeGreaterThanOrEqual(stock - 1e-6)
      }
    }
  })

  it('prévoit ce que le moteur rapporte vraiment', () => {
    const S = late4()
    optimize(S)
    run(S, 30)
    const before = S.total
    run(S, 10)
    expect((S.total - before) / 10 / forecast(S, S.tracks).money).toBeCloseTo(1, 2)
  })

  it('coûte 2 tokens, et ne fait rien sans eux', () => {
    const S = ready()
    S.tokens = 3
    expect(optimize(S).ok).toBe(true)
    expect(S.tokens).toBe(1)
    const tracks = JSON.stringify(S.tracks)
    expect(optimize(S).ok).toBe(false)
    expect(JSON.stringify(S.tracks)).toBe(tracks)
  })

  it('son amélioration s’obtient après le Fordisme et le premier agent', () => {
    const S = jumpTo(2, 1)
    S.ups.fordism = 1
    expect(avail(S, 'opti')).toBe(false)
    S.bp = 100
    S.cr = 1e6
    expect(buy(S, 'agent').ok).toBe(true)
    expect(avail(S, 'opti')).toBe(true)
    S.ups.fordism = 0
    expect(avail(S, 'opti')).toBe(false)
  })

  it('change de mélodie à chaque fois, avec le même dosage', () => {
    const S = ready()
    optimize(S)
    const first = JSON.stringify(S.tracks)
    const mix = ORDER.map((k) => count(S, k))
    optimize(S)
    expect(JSON.stringify(S.tracks)).not.toBe(first)
    expect(ORDER.map((k) => count(S, k))).toEqual(mix)
  })

  it('vend davantage quand Vente a du retard, et ne pose pas Refroidir verrouillée', () => {
    const late = ready({ ext: 10, fac: 10 })
    optimize(late)
    expect(count(late, 'sell')).toBeGreaterThan(2 * count(late, 'extract'))
    const locked = ready()
    locked.flags.cool = false
    optimize(locked)
    expect(count(locked, 'cool')).toBe(0)
  })
})

describe('achats', () => {
  it('le coût croît avec le niveau', () => {
    const S = fresh(1)
    expect(cost(S, 'ext')).toBe(10)
    S.ups.ext = 3
    expect(cost(S, 'ext')).toBe(80)
    expect(cost(S, 'rec')).toBe(CFG.rec)
  })

  it('les améliorations demandent une piste, sauf celles de la machine de base', () => {
    const S = fresh(1)
    expect(avail(S, 'ext')).toBe(true)
    expect(avail(S, 'piste')).toBe(false)
    expect(avail(S, 'rec')).toBe(true)
    S.tracks = [emptyTrack()]
    expect(avail(S, 'piste')).toBe(true)
    expect(avail(S, 'rec')).toBe(false)
  })

  it('Fordisme demande une piste, dès l’acte 1', () => {
    const S = fresh(1)
    expect(avail(S, 'fordism')).toBe(false)
    S.tracks = [emptyTrack()]
    expect(avail(S, 'fordism')).toBe(true)
  })

  it('déléguer demande trois pistes ; l’acte 2 débloque les agents', () => {
    const S = fresh(1)
    S.tracks = [emptyTrack(), emptyTrack()]
    expect(avail(S, 'deleg')).toBe(false)
    expect(avail(S, 'agent')).toBe(false)
    S.tracks.push(emptyTrack())
    expect(avail(S, 'deleg')).toBe(true)
    S.cr = CFG.delegCost
    expect(buy(S, 'deleg').ok).toBe(true)
    expect(S.act).toBe(2)
    expect(avail(S, 'agent')).toBe(true)
    expect(avail(S, 'deleg')).toBe(false)
  })

  it('un achat refusé ne bloque rien à l’acte 1', () => {
    const S = fresh(1)
    const r = buy(S, 'ext')
    expect(r).toEqual({ ok: false, events: [] })
    expect(S.lock).toBe(0)
  })

  it('un achat refusé à l’acte 2 bloque les achats pendant quatre secondes', () => {
    const S = jumpTo(2, 1)
    S.cr = 0
    const r = buy(S, 'ext')
    expect(r.ok).toBe(false)
    expect(r.events).toEqual([{ type: 'refused' }])
    expect(S.lock).toBe(CFG.lock)
    S.cr = 1e9
    expect(buy(S, 'ext').ok).toBe(false)
    tick(S, CFG.lock + 0.1)
    expect(buy(S, 'ext').ok).toBe(true)
  })

  it('l’acheter augmente le niveau et débite les crédits', () => {
    const S = fresh(1)
    S.cr = 25
    const r = buy(S, 'ext')
    expect(r.ok).toBe(true)
    expect(r.events).toEqual([{ type: 'buy', key: 'ext' }])
    expect(S.cr).toBe(15)
    expect(S.ups.ext).toBe(1)
  })

  it('Extraction rapporte ×1,4 par niveau', () => {
    const S = fresh(1)
    S.ups.ext = 2
    const [e] = fires(press(S, 'extract').events)
    expect(e!.out).toBeCloseTo(CFG.ext * CFG.factor.yield ** 2)
  })

  it('Tempo accélère les boucles', () => {
    const S = fresh(1)
    S.ups.tempo = 2
    expect(stepDur(S)).toBeCloseTo(CFG.step * CFG.factor.tempo ** 2)
  })

  it('Case de plus agrandit les pistes', () => {
    const S = fresh(1)
    expect(cap(S)).toBe(CFG.baseCap)
    S.ups.cell = 3
    expect(cap(S)).toBe(CFG.baseCap + 3)
  })

  it('les améliorations apparaissent quand les crédits approchent leur coût', () => {
    const S = fresh(1)
    tick(S, 0.1)
    expect(S.seen.ext).toBeUndefined()
    S.cr = cost(S, 'ext') * CFG.reveal
    tick(S, 0.1)
    expect(S.seen.ext).toBe(true)
  })
})

describe('acte 2 : les agents', () => {
  it('refuse un agent tant que la machine ne gagne rien', () => {
    const S = fresh(1)
    S.act = 2
    S.tracks = [emptyTrack()]
    S.cr = 1e6
    const r = buy(S, 'agent')
    expect(r.ok).toBe(false)
    expect(r.events).toEqual([{ type: 'noBase' }])
    expect(S.agents).toHaveLength(0)
  })

  it('copie le gain mesuré de la machine', () => {
    const S = jumpTo(2, 1)
    expect(S.bp).toBeGreaterThan(0)
    S.cr = 1e6
    expect(buy(S, 'agent').ok).toBe(true)
    expect(S.agents).toHaveLength(1)
    expect(S.agents[0]!.e).toBe(1)
    const before = S.cr
    tick(S, 1)
    expect(S.cr - before).toBeGreaterThan(S.bp * (1 + S.auto / 100) * 0.9)
  })

  it('chaque agent a son trait, dans l’ordre', () => {
    const S = jumpTo(2, 1)
    S.cr = 1e9
    for (let i = 0; i < 3; i++) buy(S, 'agent')
    expect(S.agents.map((g) => g.lie)).toEqual(CFG.agentLies.slice(0, 3))
  })

  it('la dérive possible suit la vitesse maximale, et se resserre quand on vérifie ou recadre', () => {
    const S = jumpTo(2, 1)
    S.cr = 1e6
    buy(S, 'agent')
    const g = S.agents[0]!
    expect(g.low).toBe(1)
    for (let i = 0; i < 400; i++) tick(S, 0.05)
    expect(g.low).toBeLessThan(g.e)
    S.tokens = 10
    check(S, 0)
    expect(g.low).toBe(g.e)
    tick(S, 1)
    expect(g.low).toBeLessThan(g.e)
    fix(S, 0)
    expect(g.low).toBe(1)
  })

  it('l’efficacité baisse jusqu’à un plancher', () => {
    const S = jumpTo(2, 1)
    S.cr = 1e6
    buy(S, 'agent')
    for (let i = 0; i < 4000; i++) tick(S, 1)
    expect(S.agents[0]!.e).toBe(CFG.effFloor)
  })

  it('l’autonomie accélère la dérive', () => {
    const run = (auto: number) => {
      const S = jumpTo(2, 1)
      S.cr = 1e6
      buy(S, 'agent')
      S.auto = auto
      for (let i = 0; i < 100; i++) tick(S, 1)
      return S.agents[0]!.e
    }
    expect(run(80)).toBeLessThan(run(10))
  })

  it('l’efficacité annoncée dépend du trait', () => {
    expect(said({ e: 0.5, lie: 0.9 })).toBeCloseTo(0.95)
    expect(said({ e: 0.5, lie: 0 })).toBe(0.5)
    expect(said({ e: 0.5, lie: -0.4 })).toBeCloseTo(0.3)
    expect(said({ e: 0.1, lie: -1 })).toBe(0.05)
  })

  it('l’attention revient peu à peu et plafonne', () => {
    const S = jumpTo(2, 1)
    S.tokens = 0
    tick(S, CFG.tokenEvery)
    expect(S.tokens).toBeCloseTo(1)
    tick(S, 1000)
    expect(S.tokens).toBe(CFG.tokenMax)
    S.ups.soin = 2
    tick(S, 1000)
    expect(S.tokens).toBe(CFG.tokenMax + 2)
  })

  it('Vérifier révèle la vraie efficacité et coûte 1', () => {
    const S = jumpTo(2, 1)
    S.cr = 1e6
    buy(S, 'agent')
    const att = S.tokens
    const r = check(S, 0)
    expect(r.events).toEqual([{ type: 'check', agent: 0 }])
    expect(S.tokens).toBe(att - 1)
    expect(S.agents[0]!.kn).toBe(CFG.known.check)
    tick(S, CFG.known.check + 1)
    expect(S.agents[0]!.kn).toBe(0)
  })

  it('Recadrer remet l’agent à 100 % et coûte 2', () => {
    const S = jumpTo(2, 1)
    S.cr = 1e6
    buy(S, 'agent')
    S.agents[0]!.e = 0.4
    const att = S.tokens
    const r = fix(S, 0)
    expect(r.events).toEqual([{ type: 'fix', agent: 0, was: 0.4 }])
    expect(S.agents[0]!.e).toBe(1)
    expect(S.tokens).toBe(att - 2)
  })

  it('sans attention, rien ne se passe', () => {
    const S = jumpTo(2, 1)
    S.cr = 1e6
    buy(S, 'agent')
    S.tokens = 0.5
    expect(check(S, 0).ok).toBe(false)
    expect(fix(S, 0).ok).toBe(false)
    expect(spread(S).ok).toBe(false)
    S.tokens = 5
    expect(check(S, 9).ok).toBe(false)
  })

  it('Diffuser met à jour le gain copié par les agents', () => {
    const S = jumpTo(2, 1)
    S.bp = 1
    S.tokens = 5
    const r = spread(S)
    expect(r.ok).toBe(true)
    expect(S.bp).toBeCloseTo(bpNow(S))
    expect(S.tokens).toBe(5 - CFG.tokenCost.spread)
  })

  it('le montant des crédits devient une estimation, réduite par les Sondes', () => {
    const S = fresh(1)
    S.cr = 1000
    S.nz = 1
    expect(err(S)).toBe(0)
    expect(shown(S)).toBe(1000)
    S.act = 2
    expect(err(S)).toBe(CFG.noise[0])
    expect(shown(S)).toBeCloseTo(1000 * (1 + CFG.noise[0]!))
    S.ups.sonde = 3
    expect(err(S)).toBe(CFG.noise[3])
  })

  it('l’erreur sur les montants varie dans le temps et reste bornée', () => {
    const S = jumpTo(2, 9)
    const seen = new Set<number>()
    for (let i = 0; i < 600; i++) {
      tick(S, 0.5)
      expect(Math.abs(S.nz)).toBeLessThanOrEqual(1)
      seen.add(Math.round(S.nz * 100))
    }
    expect(seen.size).toBeGreaterThan(10)
  })
})

describe('acte 3 : les renoncements', () => {
  const act3 = () => {
    const S = jumpTo(3, 1)
    S.lock = 0
    return S
  }

  it('reproduit la situation de départ de l’acte 3', () => {
    const S = act3()
    expect(S.act).toBe(3)
    expect(S.agents).toHaveLength(6)
    expect(S.cr).toBe(JUMP.act3.cr)
  })

  it('chaque renoncement coûte 3,5 fois le précédent', () => {
    const S = act3()
    expect(giveCost(S)).toBeCloseTo(CFG.giveCost * CFG.giveFirst)
    S.cr = 1e12
    giveUp(S, 'col')
    expect(giveCost(S)).toBeCloseTo(CFG.giveCost * CFG.giveFirst * CFG.giveGrow)
  })

  it('multiplie les gains, et seulement une fois par renoncement', () => {
    const S = act3()
    S.cr = 1e12
    const b = boost(S)
    giveUp(S, 'col')
    expect(boost(S) / b).toBeCloseTo(GIVE_BOOST.col)
    expect(giveUp(S, 'col').ok).toBe(false)
    giveUp(S, 'heat')
    expect(boost(S) / b).toBeCloseTo(GIVE_BOOST.col * GIVE_BOOST.heat)
  })

  it('demande l’acte 3', () => {
    const S = jumpTo(2, 1)
    S.cr = 1e12
    expect(giveUp(S, 'col').ok).toBe(false)
  })

  it('un renoncement refusé bloque les achats', () => {
    const S = act3()
    S.cr = 1
    const r = giveUp(S, 'col')
    expect(r.events).toEqual([{ type: 'refused' }])
    expect(S.lock).toBe(CFG.lock)
    expect(S.gave).toEqual([])
  })

  it('renoncer aux mains empêche tout geste', () => {
    const S = act3()
    S.cr = 1e12
    expect(press(S, 'extract').ok).toBe(true)
    giveUp(S, 'pads')
    expect(press(S, 'extract').ok).toBe(false)
  })

  it('renoncer à la machine fige les actions', () => {
    const S = act3()
    S.ups.erase = 1
    S.tracks[0]![0] = 'sell'
    S.cr = 1e12
    giveUp(S, 'rec')
    expect(cycle(S, 0, 0).ok).toBe(false)
    expect(clear(S, 0, 0).ok).toBe(false)
  })

  it('les gains croissent aussi tout seuls, plus vite à chaque renoncement', () => {
    const grow = (n: number) => {
      const S = act3()
      S.gave = GIVE_KEYS.slice(0, n)
      tick(S, 60)
      return S.run
    }
    expect(grow(0)).toBe(1)
    expect(grow(1)).toBeGreaterThan(1)
    expect(grow(4)).toBeGreaterThan(grow(1))
  })
})

describe('ce que voit le joueur', () => {
  it('à l’acte 1, il sait exactement s’il peut payer', () => {
    const S = fresh(1)
    S.cr = 100
    expect(canAfford(S, 100)).toBe('yes')
    expect(canAfford(S, 101)).toBe('no')
  })

  it('à l’acte 2, une estimation trop basse laisse un doute', () => {
    const S = jumpTo(2, 1)
    S.cr = 1000
    S.nz = 0
    const e = err(S)
    expect(canAfford(S, 1000 / (1 + e))).toBe('yes')
    expect(canAfford(S, 1000)).toBe('maybe')
    expect(canAfford(S, 1000 / (1 - e) + 1)).toBe('no')
  })

  it('sans les chiffres, tout est incertain', () => {
    const S = jumpTo(3, 1)
    S.gave = ['num']
    expect(canAfford(S, 1e15)).toBe('maybe')
  })

  it('la prochaine étape suit la progression', () => {
    const S = fresh(1)
    expect(nextGoal(S)).toEqual({ kind: 'rec', cost: CFG.rec })
    S.tracks = [emptyTrack()]
    expect(nextGoal(S)).toEqual({ kind: 'deleg', cost: CFG.delegCost })
    S.act = 2
    expect(nextGoal(S)).toEqual({ kind: 'renon', cost: CFG.giveCost })
    S.act = 3
    expect(nextGoal(S)).toEqual({ kind: 'give', cost: giveCost(S) })
    S.gave = ['col']
    expect(nextGoal(S).cost).toBeCloseTo(giveCost(S))
  })
})

describe('fin de partie', () => {
  const ready = () => {
    const S = jumpTo(3, 1)
    S.gave = [...GIVE_KEYS]
    return S
  }

  it('ne commence qu’après le septième renoncement', () => {
    const S = jumpTo(3, 1)
    S.gave = GIVE_KEYS.slice(0, 6)
    expect(silenceNext(S).ok).toBe(false)
    expect(S.over).toBe(false)
  })

  it('fait taire les pistes une à une, de la dernière à la première, puis termine', () => {
    const S = ready()
    const order: number[] = []
    let last: GameEvent[] = []
    for (let i = 0; i < 20 && !S.over; i++) {
      last = silenceNext(S).events
      for (const e of last) if (e.type === 'silence') order.push(e.track)
    }
    expect(order).toEqual([3, 2, 1, 0])
    expect(last).toEqual([{ type: 'over' }])
    expect(S.over).toBe(true)
    expect(S.tracks.every((t) => !t.some(Boolean))).toBe(true)
  })

  it('le jeu s’arrête une fois la partie terminée', () => {
    const S = ready()
    S.over = true
    const t = S.t
    expect(tick(S, 10)).toEqual([])
    expect(S.t).toBe(t)
    expect(silenceNext(S).ok).toBe(false)
  })
})

describe('moteur', () => {
  it('ne dépend ni de Vue, ni du DOM, ni de l’heure, ni du hasard natif', () => {
    const files = import.meta.glob('./*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
    const forbidden =
      /Math\.random|\bDate\b|performance\.|localStorage|sessionStorage|\bdocument\b|\bwindow\b|from 'vue'|setTimeout|setInterval|requestAnimationFrame/
    const sources = Object.entries(files).filter(([name]) => !name.endsWith('.test.ts'))
    expect(sources.length).toBeGreaterThan(5)
    for (const [name, src] of sources) {
      const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
      expect({ name, hit: forbidden.exec(code)?.[0] ?? null }).toEqual({ name, hit: null })
    }
  })

  it('l’acte 2 de départ a le gain attendu d’un canon à quatre pistes', () => {
    const S = jumpTo(2, 1)
    // Mesuré par le moteur : un témoin, à mettre à jour avec l'équilibrage.
    expect(bpNow(S)).toBeCloseTo(39.9, 0)
    expect(S.heat).toBeLessThan(5)
    expect(S.jams).toBe(0)
  })
})
