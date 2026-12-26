// Textes qui dépendent de l'état ou de l'équilibrage. Les phrases sont dans i18n/.
import { CFG, GIVE_BOOST, GIVE_KEYS, accordMult, lv, nextGoal, waived } from '../engine/index.ts'
import type { GameState, GiveKey, UpgradeKey } from '../engine/index.ts'
import { fmt, pct, times } from './format.ts'
import { t } from './i18n/index.ts'

export function goalText(S: GameState): string {
  const g = nextGoal(S)
  const c = fmt(g.cost)
  switch (g.kind) {
    case 'rec':
      return t.goals.recorder
    case 'deleg':
      return t.goals.delegate(c, S.tracks.length < CFG.delegTracks ? CFG.delegTracks : null)
    case 'renon':
      return t.goals.renounce(c, S.agents.length < CFG.renonAgents ? CFG.renonAgents : null)
    case 'give':
      return t.goals.nextGiveUp(GIVE_KEYS.length - S.gave.length, c)
  }
}

export function rulesText(S: GameState): string {
  if (!S.tracks.length || S.gave.includes('rec')) return ''
  return [
    lv(S, 'accord') > 0 && t.tracks.accordRule(times(accordMult(S, 2)), times(accordMult(S, 4))),
    !waived(S).mono && t.tracks.repeatRule,
  ]
    .filter(Boolean)
    .join(' ')
}

export function upgradeText(k: UpgradeKey): string {
  const d = t.shop.descriptions
  const f = CFG.factor
  switch (k) {
    case 'accord':
      return d.accord(times(CFG.accord[2]!), times(CFG.accord[4]!))
    case 'ext':
    case 'fac':
    case 'ven':
      return d[k](times(f.yield))
    case 'qual':
      return d.qual(pct(f.qual - 1))
    case 'cool':
    case 'tempo':
    case 'soin':
    case 'charte':
      return d[k](pct(1 - f[k]))
    default:
      return d[k]
  }
}

export const giveText = (k: GiveKey): string => t.renounce.gain(t.renounce.descriptions[k], times(GIVE_BOOST[k]))
