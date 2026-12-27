import { CFG, fresh } from '../engine/index.ts'
import type { GameState } from '../engine/index.ts'

export const SAVE_KEY = 'increyable-save'
/** Nom de la clé quand le jeu s'appelait autrement : lue tant que la nouvelle est absente. */
export const OLD_SAVE_KEY = 'boucles-save'
export const SAVE_VERSION = 6

/** Une migration par changement de format : elle fait passer de la version n à n + 1. */
export type Migration = (state: Record<string, unknown>) => Record<string, unknown>
/** v1 nommait les actions d'après les touches du clavier. */
const V1_ACTIONS: Record<string, string> = { D: 'extract', F: 'shape', J: 'sell', K: 'cool' }

const renameCells = (track: unknown): unknown =>
  Array.isArray(track) ? track.map((c) => (typeof c === 'string' ? (V1_ACTIONS[c] ?? c) : c)) : track

export const MIGRATIONS: Record<number, Migration> = {
  1: (s) => {
    const state = { ...s }
    if (Array.isArray(s.tracks)) state.tracks = s.tracks.map(renameCells)
    const rec = s.rec as { c?: unknown } | null | undefined
    if (rec) state.rec = { ...rec, c: renameCells(rec.c) }
    const flags = s.flags as { K?: boolean; looped?: boolean } | undefined
    if (flags) state.flags = { cool: !!flags.K, looped: !!flags.looped }
    return state
  },
  // v2 n'avait pas de graine : l'état du générateur en tient lieu.
  2: (s) => ({ ...s, seed: typeof s.rng === 'number' ? s.rng : 0, replay: 0 }),
  // v4 : ni Accord ni enregistrement ; « Retouche » devient « Suppression de case ».
  3: (s) => {
    const { accord: _ups, edit, ...ups } = (s.ups ?? {}) as Record<string, unknown>
    const { accord: _seen, edit: _edit, ...seen } = (s.seen ?? {}) as Record<string, unknown>
    const flags = s.flags as { cool?: boolean } | undefined
    const { rec: _rec, ...state } = s
    // Les pistes d'avant jouaient déjà : ces parties ont la Tête de lecture.
    const head = Array.isArray(s.tracks) && s.tracks.length ? { head: 1 } : {}
    return { ...state, ups: { ...ups, ...(edit ? { erase: edit } : {}), ...head }, seen, flags: { cool: !!flags?.cool } }
  },
  // v5 : chaque agent retient sa plus basse efficacité possible, inconnue jusqu'à la prochaine vérification.
  4: (s) => ({ ...s, agents: Array.isArray(s.agents) ? s.agents.map((g) => ({ ...g, low: CFG.effFloor })) : [] }),
  // v6 : l'attention devient les tokens. Une partie d'avant n'est pas perdue, même sans ses mains.
  5: (s) => {
    const { att, ...state } = s
    return { ...state, ...(att === undefined ? {} : { tokens: att }), lost: false }
  },
}

interface Envelope {
  version: number
  state: Record<string, unknown>
}

export const encode = (S: GameState): string => JSON.stringify({ version: SAVE_VERSION, state: S } satisfies { version: number; state: GameState })

/** Relit une sauvegarde. Renvoie null si elle est absente, illisible ou d'une version inconnue. */
export function decode(
  raw: string | null,
  migrations: Record<number, Migration> = MIGRATIONS,
  version: number = SAVE_VERSION,
): GameState | null {
  if (!raw) return null
  try {
    const env = JSON.parse(raw) as Partial<Envelope> | null
    if (!env || typeof env.version !== 'number' || typeof env.state !== 'object' || env.state === null) return null
    if (env.version > version || env.version < 1) return null
    let state = env.state
    for (let v = env.version; v < version; v++) {
      const migrate = migrations[v]
      if (!migrate) return null
      state = migrate(state)
    }
    if (!Array.isArray(state.tracks) || typeof state.cr !== 'number') return null
    return { ...fresh(0), ...state } as GameState
  } catch {
    return null
  }
}

export const loadGame = (storage: Pick<Storage, 'getItem'>): GameState | null => {
  try {
    return decode(storage.getItem(SAVE_KEY) ?? storage.getItem(OLD_SAVE_KEY))
  } catch {
    return null
  }
}

export const saveGame = (storage: Pick<Storage, 'setItem'>, S: GameState): void => {
  try {
    storage.setItem(SAVE_KEY, encode(S))
  } catch {
    // Stockage plein ou refusé : la partie continue sans sauvegarde.
  }
}
