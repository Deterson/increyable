import { describe, expect, it } from 'vitest'
import {
  CFG,
  GIVE_BOOST,
  GIVE_KEYS,
  JUMP,
  analyse,
  arm,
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
  giveNext,
  giveCost,
  giveUp,
  nextGame,
  jumpTo,
  nextRandom,
  press,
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
  it('renonce dans l’ordre de la liste, sans toucher aux crédits, à l’acte 3 seulement', () => {
    expect(giveNext(jumpTo(2, 1)).ok).toBe(false)
    const S = jumpTo(3, 1)
    const cr = S.cr
    for (const k of GIVE_KEYS) {
      expect(giveNext(S).events).toEqual([{ type: 'give', key: k }])
      expect(S.cr).toBe(cr)
    }
    expect(giveNext(S).ok).toBe(false)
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
  it('compte les actions différentes sur un même temps', () => {
    const A = analyse([track({ 1: 'extract' }), track({ 1: 'shape' }), track({ 1: 'shape' })])
    expect(A.col[1]).toEqual(['extract', 'shape'])
  })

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
    const A = analyse(canon(4, 8))
    expect(A.col.filter((c) => c.length === 4)).toHaveLength(8)
  })
})

describe('résolution d’un temps', () => {
  it('accord : ×2 pour deux actions, ×3 pour trois, ×4 pour quatre', () => {
    for (const [n, m] of [[2, 2], [3, 3], [4, 4]] as const) {
      const S = fresh(1)
      S.ups.accord = 1
      S.tracks = (['extract', 'shape', 'sell', 'cool'] as const).slice(0, n).map((k) => track({ 1: k }))
      S.brut = 100
      S.pieces = 100
      const out = fires(step(S))
      expect(out).toHaveLength(n)
      expect(out.every((e) => e.mult === (e.action === 'cool' ? 1 : m))).toBe(true)
    }
  })

  it('pas d’accord sans l’amélioration, ni sur les pistes ni à la main', () => {
    const S = fresh(1)
    S.tracks = [track({ 1: 'extract' }), track({ 1: 'shape' })]
    S.brut = 100
    expect(fires(step(S)).map((e) => e.mult)).toEqual([1, 1])
    S.tracks = [track({ [S.step]: 'extract' })]
    expect(fires(press(S, 'shape').events)[0]!.mult).toBe(1)
    S.ups.accord = 1
    expect(fires(press(S, 'shape').events)[0]!.mult).toBe(CFG.accord[2])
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

  it('l’accord ne renforce pas Refroidir, mais Refroidir compte dans l’accord', () => {
    const S = fresh(1)
    S.ups.accord = 1
    S.flags.cool = true
    S.heat = 90
    S.tracks = [track({ 1: 'extract' }), track({ 1: 'cool' })]
    const [extract, cool] = fires(step(S))
    expect(extract!.mult).toBe(CFG.accord[2])
    expect(cool!.mult).toBe(1)
    expect(cool!.out).toBeCloseTo(CFG.cool)
    S.heat = 90
    expect(fires(press(S, 'cool').events)[0]!.mult).toBe(1)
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

  it('la répétition et l’accord se combinent', () => {
    const S = fresh(1)
    S.ups.accord = 1
    S.tracks = [track({ 1: 'extract', 5: 'extract' }), track({ 1: 'shape' })]
    S.brut = 100
    const d = fires(step(S)).find((e) => e.action === 'extract')!
    expect(d.mult).toBeCloseTo(CFG.accord[2]! * CFG.mono)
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

describe('enregistrement', () => {
  const withRecorder = () => {
    const S = fresh(1)
    S.cr = CFG.rec
    expect(buy(S, 'rec').ok).toBe(true)
    return S
  }

  it('enregistre à partir du premier geste et s’arrête après 16 temps', () => {
    const S = withRecorder()
    expect(arm(S, 0).ok).toBe(true)
    press(S, 'extract')
    expect(S.rec!.left).toBe(CFG.steps)
    const ev = steps(S, CFG.steps)
    expect(ev.some((e) => e.type === 'recorded')).toBe(true)
    expect(S.rec).toBeNull()
    expect(S.tracks[0]![0]).toBe('extract')
    expect(S.flags.looped).toBe(true)
  })

  it('s’arrête dès que la piste est pleine', () => {
    const S = withRecorder()
    arm(S, 0)
    const ev: GameEvent[] = []
    for (let i = 0; i < cap(S); i++) {
      ev.push(...press(S, 'extract').events)
      step(S)
    }
    expect(ev.some((e) => e.type === 'recorded')).toBe(true)
    expect(S.tracks[0]!.filter(Boolean)).toHaveLength(cap(S))
  })

  it('annuler garde l’ancienne piste', () => {
    const S = withRecorder()
    S.tracks[0] = track({ 3: 'shape' })
    arm(S, 0)
    press(S, 'extract')
    const r = arm(S, 0)
    expect(r.events).toEqual([{ type: 'cancel' }])
    expect(S.rec).toBeNull()
    expect(S.tracks[0]).toEqual(track({ 3: 'shape' }))
  })

  it('l’ancienne piste se tait pendant qu’on la refait', () => {
    const S = withRecorder()
    S.tracks[0] = track({ 1: 'extract' })
    arm(S, 0)
    expect(fires(step(S))).toHaveLength(0)
  })

  it('un enregistrement vide ne remplace rien', () => {
    const S = withRecorder()
    S.tracks[0] = track({ 3: 'shape' })
    arm(S, 0)
    S.rec!.left = 1
    step(S)
    expect(S.tracks[0]).toEqual(track({ 3: 'shape' }))
  })

  it('arme une piste qui existe, pas une autre', () => {
    const S = withRecorder()
    expect(arm(S, 5).ok).toBe(false)
  })
})

describe('Retouche', () => {
  it('demande l’amélioration, puis fait défiler les actions', () => {
    const S = fresh(1)
    S.tracks = [emptyTrack()]
    expect(cycle(S, 0, 0).ok).toBe(false)
    S.ups.edit = 1
    cycle(S, 0, 0)
    expect(S.tracks[0]![0]).toBe('extract')
    cycle(S, 0, 0)
    cycle(S, 0, 0)
    expect(S.tracks[0]![0]).toBe('sell')
    cycle(S, 0, 0)
    expect(S.tracks[0]![0]).toBeNull()
    S.flags.cool = true
    for (let i = 0; i < 4; i++) cycle(S, 0, 0)
    expect(S.tracks[0]![0]).toBe('cool')
  })

  it('vide une case d’un coup, avec l’amélioration seulement', () => {
    const S = fresh(1)
    S.tracks = [track({ 0: 'sell' })]
    expect(clear(S, 0, 0).ok).toBe(false)
    S.ups.edit = 1
    expect(clear(S, 0, 0).events).toEqual([{ type: 'edit' }])
    expect(S.tracks[0]![0]).toBeNull()
    expect(clear(S, 0, 0).ok).toBe(false)
  })

  it('refuse d’ajouter une action sur une piste pleine', () => {
    const S = fresh(1)
    S.ups.edit = 1
    S.tracks = [track({ 0: 'extract', 1: 'extract', 2: 'extract', 3: 'extract' })]
    const r = cycle(S, 0, 8)
    expect(r.ok).toBe(false)
    expect(r.events).toEqual([{ type: 'full' }])
    expect(S.tracks[0]![8]).toBeNull()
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

  it('Accord demande deux pistes, Fordisme une seule, dès l’acte 1', () => {
    const S = fresh(1)
    S.tracks = [emptyTrack()]
    expect(avail(S, 'accord')).toBe(false)
    expect(avail(S, 'fordism')).toBe(true)
    S.tracks.push(emptyTrack())
    expect(avail(S, 'accord')).toBe(true)
    S.cr = cost(S, 'accord')
    expect(buy(S, 'accord').ok).toBe(true)
    expect(avail(S, 'accord')).toBe(false)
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
    S.att = 0
    tick(S, CFG.attEvery)
    expect(S.att).toBeCloseTo(1)
    tick(S, 1000)
    expect(S.att).toBe(CFG.attMax)
    S.ups.soin = 2
    tick(S, 1000)
    expect(S.att).toBe(CFG.attMax + 2)
  })

  it('Vérifier révèle la vraie efficacité et coûte 1', () => {
    const S = jumpTo(2, 1)
    S.cr = 1e6
    buy(S, 'agent')
    const att = S.att
    const r = check(S, 0)
    expect(r.events).toEqual([{ type: 'check', agent: 0 }])
    expect(S.att).toBe(att - 1)
    expect(S.agents[0]!.kn).toBe(CFG.known.check)
    tick(S, CFG.known.check + 1)
    expect(S.agents[0]!.kn).toBe(0)
  })

  it('Recadrer remet l’agent à 100 % et coûte 2', () => {
    const S = jumpTo(2, 1)
    S.cr = 1e6
    buy(S, 'agent')
    S.agents[0]!.e = 0.4
    const att = S.att
    const r = fix(S, 0)
    expect(r.events).toEqual([{ type: 'fix', agent: 0, was: 0.4 }])
    expect(S.agents[0]!.e).toBe(1)
    expect(S.att).toBe(att - 2)
  })

  it('sans attention, rien ne se passe', () => {
    const S = jumpTo(2, 1)
    S.cr = 1e6
    buy(S, 'agent')
    S.att = 0.5
    expect(check(S, 0).ok).toBe(false)
    expect(fix(S, 0).ok).toBe(false)
    expect(spread(S).ok).toBe(false)
    S.att = 5
    expect(check(S, 9).ok).toBe(false)
  })

  it('Diffuser met à jour le gain copié par les agents', () => {
    const S = jumpTo(2, 1)
    S.bp = 1
    S.att = 5
    const r = spread(S)
    expect(r.ok).toBe(true)
    expect(S.bp).toBeCloseTo(bpNow(S))
    expect(S.att).toBe(5 - CFG.attCost.spread)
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

  it('renoncer à l’enregistreur annule l’enregistrement en cours et le verrouille', () => {
    const S = act3()
    S.cr = 1e12
    arm(S, 0)
    expect(S.rec).not.toBeNull()
    giveUp(S, 'rec')
    expect(S.rec).toBeNull()
    expect(arm(S, 0).ok).toBe(false)
    S.ups.edit = 1
    expect(cycle(S, 0, 0).ok).toBe(false)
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
    // Accord à ×4, et la chaleur compte aussi à la vente.
    expect(bpNow(S)).toBeCloseTo(162.1, 0)
    expect(S.heat).toBeLessThan(5)
    expect(S.jams).toBe(0)
  })
})
