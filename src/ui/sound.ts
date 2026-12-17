import { ref } from 'vue'
import type { Action } from '../engine/index.ts'

const SEMITONES = { do: 0, re: 2, mi: 4, fa: 5, sol: 7, la: 9, si: 11 } as const
type Note = keyof typeof SEMITONES

/** Fréquence d'une note, la 440 Hz étant le la de l'octave 4. */
const hz = (note: Note, octave: number): number => 440 * 2 ** ((12 * (octave + 1) + SEMITONES[note] - 69) / 12)

/** Les quatre touches jouent do, mi, sol, si à l'acte 1 ; fa, la, do, mi à l'acte 2 ; la, do, mi, sol à l'acte 3. */
const NOTES: Record<1 | 2 | 3, Record<Action, number>> = {
  1: { D: hz('do', 3), F: hz('mi', 3), J: hz('sol', 3), K: hz('si', 3) },
  2: { D: hz('fa', 3), F: hz('la', 3), J: hz('do', 4), K: hz('mi', 4) },
  3: { D: hz('la', 3), F: hz('do', 4), J: hz('mi', 4), K: hz('sol', 4) },
}

export const noteFreq = (k: Action, act: 1 | 2 | 3): number => NOTES[act][k]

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

  function blip(k: Action, mult: number, act: 1 | 2 | 3): void {
    if (!enabled.value || !ac) return
    const o = ac.createOscillator()
    const g = ac.createGain()
    const t = ac.currentTime
    o.type = k === 'D' ? 'triangle' : 'sine'
    o.frequency.value = noteFreq(k, act)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.09, t + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22 + 0.08 * mult)
    o.connect(g).connect(ac.destination)
    o.start(t)
    o.stop(t + 0.6)
  }

  return { enabled, toggle, blip }
}
