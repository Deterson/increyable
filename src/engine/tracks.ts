import { CFG } from './balance.ts'
import type { Action, Track } from './types.ts'

export const ORDER: readonly Action[] = ['extract', 'shape', 'sell', 'cool']

export interface CellInfo {
  /** Même action que la précédente de la piste, en boucle. */
  mono: boolean
}

export interface Analysis {
  cells: (CellInfo | null)[][]
}

/** Règles de piste levées par les améliorations. */
export interface Waived {
  mono?: boolean
}

/** Repère les répétitions. */
export function analyse(tr: Track[], waived: Waived = {}): Analysis {
  const cells: (CellInfo | null)[][] = tr.map((t) =>
    Array.from({ length: CFG.steps }, (_, s) => (t[s] ? { mono: false } : null)),
  )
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
  return { cells }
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
