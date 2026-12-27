import { describe, expect, it } from 'vitest'
import { CFG, jumpTo, tick } from '../engine/index.ts'
import { OLD_SAVE_KEY, SAVE_KEY, SAVE_VERSION, decode, encode, loadGame, saveGame } from './index.ts'

describe('sauvegarde', () => {
  it('relit exactement ce qu’elle a écrit', () => {
    const S = jumpTo(2, 5)
    tick(S, 3)
    expect(decode(encode(S))).toEqual(S)
  })

  it('une partie relue continue comme l’originale', () => {
    const S = jumpTo(2, 5)
    const copy = decode(encode(S))!
    for (let i = 0; i < 200; i++) {
      tick(S, 0.05)
      tick(copy, 0.05)
    }
    expect(copy).toEqual(S)
  })

  it('renvoie null sans sauvegarde ou avec du texte illisible', () => {
    expect(decode(null)).toBeNull()
    expect(decode('')).toBeNull()
    expect(decode('{pas du json')).toBeNull()
    expect(decode('{"version":1}')).toBeNull()
    expect(decode('{"version":1,"state":{"cr":"x","tracks":[]}}')).toBeNull()
  })

  it('v6 : l’attention devient les tokens, et la partie n’est pas perdue', () => {
    const { tokens: _tokens, lost: _lost, ...before } = jumpTo(2, 1)
    const S = decode(JSON.stringify({ version: 5, state: { ...before, att: 1.5, gave: ['pads'] } }))!
    expect(S.tokens).toBe(1.5)
    expect(S.lost).toBe(false)
    expect(S).not.toHaveProperty('att')
  })

  it('refuse une version plus récente que la sienne', () => {
    const raw = JSON.stringify({ version: SAVE_VERSION + 1, state: jumpTo(2, 1) })
    expect(decode(raw)).toBeNull()
  })

  it('applique les migrations dans l’ordre', () => {
    const old = JSON.stringify({ version: 1, state: { cr: 5, tracks: [], vieux: true } })
    const migrations = {
      1: (s: Record<string, unknown>) => ({ ...s, cr: (s.cr as number) * 10 }),
      2: (s: Record<string, unknown>) => ({ ...s, brut: 7 }),
    }
    const S = decode(old, migrations, 3)!
    expect(S.cr).toBe(50)
    expect(S.brut).toBe(7)
  })

  it('refuse une sauvegarde dont une migration manque', () => {
    const old = JSON.stringify({ version: 1, state: { cr: 5, tracks: [] } })
    expect(decode(old, {}, 2)).toBeNull()
  })

  it('complète les champs manquants avec ceux d’une partie neuve', () => {
    const S = decode(JSON.stringify({ version: 1, state: { cr: 5, tracks: [] } }))!
    expect(S.cr).toBe(5)
    expect(S.heat).toBe(0)
    expect(S.flags).toEqual({ cool: false })
  })

  it('donne une graine aux sauvegardes qui n’en avaient pas', () => {
    const S = decode(JSON.stringify({ version: 2, state: { cr: 5, tracks: [], rng: 1234 } }))!
    expect(S.seed).toBe(1234)
    expect(S.replay).toBe(0)
  })

  it('oublie l’Accord, et change la Retouche en Suppression de case', () => {
    const S = decode(JSON.stringify({ version: 3, state: { cr: 5, tracks: [], ups: { accord: 1, edit: 1, ext: 2 }, seen: { accord: true, edit: true } } }))!
    expect(S.ups).toEqual({ ext: 2, erase: 1 })
    expect(S.seen).toEqual({})
  })

  it('donne la Tête de lecture aux parties qui avaient déjà des pistes', () => {
    const S = decode(JSON.stringify({ version: 3, state: { cr: 5, tracks: [['sell']], ups: {} } }))!
    expect(S.ups).toEqual({ head: 1 })
  })

  it('ne sait rien de la dérive des agents d’une sauvegarde plus ancienne', () => {
    const S = decode(JSON.stringify({ version: 4, state: { cr: 5, tracks: [], agents: [{ e: 0.8, sp: 1, lie: 0, kn: 0 }] } }))!
    expect(S.agents[0]!.low).toBe(CFG.effFloor)
  })

  it('reprend une partie enregistrée sous l’ancien nom, sauf si une plus récente existe', () => {
    const old = encode(Object.assign(jumpTo(2, 1), { cr: 1 }))
    const recent = encode(Object.assign(jumpTo(2, 1), { cr: 2 }))
    const storage = (items: Record<string, string>) => ({ getItem: (k: string) => items[k] ?? null })
    expect(loadGame(storage({ [OLD_SAVE_KEY]: old }))!.cr).toBe(1)
    expect(loadGame(storage({ [OLD_SAVE_KEY]: old, [SAVE_KEY]: recent }))!.cr).toBe(2)
  })

  it('renomme les actions d’une sauvegarde de version 1', () => {
    const raw = JSON.stringify({
      version: 1,
      state: {
        cr: 5,
        tracks: [['D', 'F', 'J', 'K', null]],
        rec: { i: 0, left: 3, c: ['K', null, 'D'] },
        flags: { K: true, looped: true },
      },
    })
    const S = decode(raw)!
    expect(S.tracks).toEqual([['extract', 'shape', 'sell', 'cool', null]])
    expect(S.flags).toEqual({ cool: true })
    expect('rec' in S).toBe(false)
  })

  it('passe par un stockage, et survit à un stockage cassé', () => {
    const store = new Map<string, string>()
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) }
    const S = jumpTo(2, 2)
    saveGame(storage, S)
    expect(store.has(SAVE_KEY)).toBe(true)
    expect(loadGame(storage)).toEqual(S)
    const broken = {
      getItem: () => {
        throw new Error('refusé')
      },
      setItem: () => {
        throw new Error('plein')
      },
    }
    expect(() => saveGame(broken, S)).not.toThrow()
    expect(loadGame(broken)).toBeNull()
  })
})
