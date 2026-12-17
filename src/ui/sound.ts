import { ref } from 'vue'
import type { Action } from '../engine/index.ts'

const FREQ: Record<Action, number> = { D: 130.8, F: 196, J: 311.1, K: 466.2 }

export function createSound() {
  const enabled = ref(false)
  let ac: AudioContext | null = null

  function toggle(): void {
    enabled.value = !enabled.value
    if (enabled.value) {
      ac ??= new AudioContext()
      void ac.resume()
    }
  }

  function blip(k: Action, mult: number): void {
    if (!enabled.value || !ac) return
    const o = ac.createOscillator()
    const g = ac.createGain()
    const t = ac.currentTime
    o.type = k === 'D' ? 'triangle' : 'sine'
    o.frequency.value = FREQ[k]
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.09, t + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22 + 0.08 * mult)
    o.connect(g).connect(ac.destination)
    o.start(t)
    o.stop(t + 0.6)
  }

  return { enabled, toggle, blip }
}
