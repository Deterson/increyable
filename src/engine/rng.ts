/**
 * Générateur mulberry32. L'état vit dans l'objet reçu, ce qui le rend
 * sérialisable avec la partie et reproductible à partir d'une graine.
 */
export function nextRandom(holder: { rng: number }): number {
  holder.rng = (holder.rng + 0x6d2b79f5) | 0
  let t = holder.rng
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
