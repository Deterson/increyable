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

/** Durée à la dixième de seconde : 47,3 s, 12 min 05,3 s, 1 h 02 min 05,3 s. */
export function duration(seconds: number): string {
  const tenths = Math.max(0, Math.floor(seconds * 10))
  const s = ((tenths % 600) / 10).toFixed(1).replace('.', ',')
  const m = Math.floor(tenths / 600) % 60
  const h = Math.floor(tenths / 36000)
  if (h) return `${h} h ${String(m).padStart(2, '0')} min ${s.padStart(4, '0')} s`
  if (m) return `${m} min ${s.padStart(4, '0')} s`
  return `${s} s`
}

export const pct = (x: number): string => Math.round(x * 100) + ' %'

export const times = (x: number): string => '×' + x.toLocaleString('fr', { maximumFractionDigits: 1 })
