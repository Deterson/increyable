import type { Action } from '../engine/index.ts'

export const ACTION_KEYS: Record<Action, string> = {
  extract: 'Q',
  shape: 'S',
  sell: 'D',
  cool: 'F',
}

export const RECORD_KEY = 'R'

/** Faux sur un téléphone ou une tablette : on n'y montre aucune touche. */
export const hasKeyboard = (): boolean => !window.matchMedia('(hover: none) and (pointer: coarse)').matches
