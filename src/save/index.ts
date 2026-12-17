import { fresh } from '../engine/index.ts'
import type { GameState } from '../engine/index.ts'

export const SAVE_KEY = 'boucles-save'
export const SAVE_VERSION = 1

/** Une migration par changement de format : elle fait passer de la version n à n + 1. */
export type Migration = (state: Record<string, unknown>) => Record<string, unknown>
export const MIGRATIONS: Record<number, Migration> = {}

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
    return decode(storage.getItem(SAVE_KEY))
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
