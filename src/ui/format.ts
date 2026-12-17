const SCALES: [number, string][] = [
  [1e12, ' B'],
  [1e9, ' Md'],
  [1e6, ' M'],
  [1e4, ' k'],
]

/** Nombre lisible : 1 234, 12 k, 3,4 M. */
export function fmt(x: number): string {
  x = Math.max(0, x)
  for (const [d, u] of SCALES) {
    if (x >= d) {
      const v = x / (u === ' k' ? 1e3 : d)
      return v.toLocaleString('fr', { maximumFractionDigits: v < 100 ? 1 : 0 }) + u
    }
  }
  return x.toLocaleString('fr', { maximumFractionDigits: x < 10 ? 1 : 0 })
}

export const pct = (x: number): string => Math.round(x * 100) + ' %'

export const times = (x: number): string => '×' + x.toLocaleString('fr', { maximumFractionDigits: 1 })
