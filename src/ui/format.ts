import { t } from './i18n/index.ts'

const SCALES: [number, number, string][] = [
  [1e12, 1e12, t.units.trillion],
  [1e9, 1e9, t.units.billion],
  [1e6, 1e6, t.units.million],
  [1e4, 1e3, t.units.thousand],
]

const num = (x: number, options?: Intl.NumberFormatOptions): string => x.toLocaleString(t.locale, options)

/**
 * Un nombre découpé pour l'affichage. `decimal` vaut « ,4 » ; « ,0 » avec `hidden` quand la place doit
 * rester libre ; rien quand aucune décimale n'est possible à cette grandeur.
 */
export function split(x: number): { whole: string; decimal: string; hidden: boolean; unit: string } {
  x = Math.max(0, x)
  const scale = SCALES.find(([from]) => x >= from)
  const v = scale ? x / scale[1] : x
  const unit = scale?.[2] ?? ''
  // L’arrondi peut faire passer la limite : 99,96 M s’écrit « 100 M », sans décimale.
  if (Math.round(v * 10) / 10 >= (scale ? 100 : 10)) return { whole: num(v, { maximumFractionDigits: 0 }), decimal: '', hidden: false, unit }
  const s = num(v, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  return { whole: s.slice(0, -2), decimal: s.slice(-2), hidden: s.endsWith('0'), unit }
}

/** Nombre lisible : 1 234, 12 k, 3,4 M. */
export function fmt(x: number): string {
  const { whole, decimal, hidden, unit } = split(x)
  return whole + (hidden ? '' : decimal) + unit
}

/** Nombre entier avec séparateurs de milliers. */
export const count = (x: number): string => num(x)

/** Nombre avec un nombre fixe de décimales. */
export const fixed = (x: number, decimals: number): string =>
  num(x, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })

/** Durée à la dixième de seconde : 47,3 s, 12 min 05,3 s, 1 h 02 min 05,3 s. */
export function duration(seconds: number): string {
  const tenths = Math.max(0, Math.floor(seconds * 10))
  const m = Math.floor(tenths / 600) % 60
  const h = Math.floor(tenths / 36000)
  const s = num((tenths % 600) / 10, {
    minimumIntegerDigits: h || m ? 2 : 1,
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
  const u = t.units
  if (h) return `${h} ${u.hour} ${String(m).padStart(2, '0')} ${u.minute} ${s} ${u.second}`
  if (m) return `${m} ${u.minute} ${s} ${u.second}`
  return `${s} ${u.second}`
}

export const pct = (x: number): string => t.percent(String(Math.round(x * 100)))

export const times = (x: number): string => '×' + num(x, { maximumFractionDigits: 1 })
