// Lancer : npm run sim [-- <nombre de graines>] [--detail]
import { jumpTo } from '../src/engine/index.ts'
import { fmt, playGame } from './bot.ts'
import type { Layout } from './bot.ts'

const args = process.argv.slice(2)
const detail = args.includes('--detail')
const count = Number(args.find((a) => /^\d+$/.test(a)) ?? 5)

const median = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b)
  return s[Math.floor(s.length / 2)]!
}

for (const layout of ['accords', 'hasard'] as Layout[]) {
  const minutes: number[] = []
  let unfinished = 0
  for (let seed = 1; seed <= count; seed++) {
    const r = playGame(layout, seed)
    minutes.push(r.minutes)
    if (!r.finished) unfinished++
    console.log(
      `${layout} graine ${seed} : ${r.finished ? 'fin' : 'non terminée'} à ${r.minutes.toFixed(1)} min, surchauffes ${r.jams}, taux ${fmt(r.rate)}`,
    )
    if (detail) console.log('  ' + r.marks.join(' | '))
  }
  console.log(
    `=> ${layout} : min ${Math.min(...minutes).toFixed(1)}, médiane ${median(minutes).toFixed(1)}, max ${Math.max(...minutes).toFixed(1)}` +
      (unfinished ? `, ${unfinished} non terminée(s)` : ''),
  )
}

for (const act of [2, 3] as const) {
  const S = jumpTo(act, 1)
  console.log(`acte ${act} : taux ${fmt(S.rate)}, base ${fmt(S.bp)}, agents ${S.agents.length}, surchauffes ${S.jams}`)
}
