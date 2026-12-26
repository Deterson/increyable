import { CFG } from './balance.ts'
import type { Action, Track } from './types.ts'

export const ORDER: readonly Action[] = ['extract', 'shape', 'sell', 'cool']

export interface CellInfo {
  /** Même action déjà présente sur ce temps dans une piste précédente. */
  dup: boolean
  /** Même action que la précédente de la piste, en boucle. */
  mono: boolean
}

export interface Analysis {
  /** Actions différentes présentes à chaque temps. */
  col: Action[][]
  cells: (CellInfo | null)[][]
}

/** Règles de piste levées par les améliorations. */
export interface Waived {
  dup?: boolean
  mono?: boolean
}

/** Accords par colonne, doublons et répétitions. */
export function analyse(tr: Track[], waived: Waived = {}): Analysis {
  const col: Action[][] = []
  const cells: (CellInfo | null)[][] = tr.map(() => Array<CellInfo | null>(CFG.steps).fill(null))
  for (let s = 0; s < CFG.steps; s++) {
    const set = new Set<Action>()
    tr.forEach((t, i) => {
      const k = t[s]
      if (!k) return
      cells[i]![s] = { dup: !waived.dup && set.has(k), mono: false }
      set.add(k)
    })
    col[s] = [...set]
  }
  tr.forEach((t, i) => {
    const p: number[] = []
    t.forEach((k, s) => {
      if (k) p.push(s)
    })
    if (p.length > 1) {
      p.forEach((s, j) => {
        const q = p[(j - 1 + p.length) % p.length]!
        cells[i]![s]!.mono = !waived.mono && t[q] === t[s]
      })
    }
  })
  return { col, cells }
}

/** Pistes en canon : les actions tournent d'une piste à l'autre. */
export function canon(n: number, c: number): Track[] {
  return Array.from({ length: n }, (_, i) => {
    const t: Track = Array(CFG.steps).fill(null)
    for (let j = 0; j < c; j++) t[Math.floor((j * CFG.steps) / c)] = ORDER[(j + i) % 4]!
    return t
  })
}

export const emptyTrack = (): Track => Array<Track[number]>(CFG.steps).fill(null)
