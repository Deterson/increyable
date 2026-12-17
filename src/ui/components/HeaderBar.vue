<script setup lang="ts">
import { computed } from 'vue'
import { GIVE_KEYS, err, gone, nextGoal, shown } from '../../engine/index.ts'
import { useGame } from '../game.ts'
import { fmt, pct } from '../format.ts'
import { GOAL_NAMES } from '../text.ts'

const game = useGame()
const S = game.state

const credits = computed(() => {
  if (gone(S.value, 'num')) return '…'
  return (err(S.value) ? '≈ ' : '') + fmt(Math.floor(shown(S.value) * 10) / 10)
})

const rate = computed(() => {
  const s = S.value
  if (gone(s, 'num')) return ''
  const e = err(s)
  const r = s.act < 2 ? s.rate : s.rate * (1 - s.nz * e)
  return (e ? `± ${pct(e)} · ` : '') + fmt(r) + ' /s'
})

const goal = computed(() => {
  const s = S.value
  const g = nextGoal(s)
  const label = g.kind === 'give' ? `Renoncement ${s.gave.length + 1}/${GIVE_KEYS.length}` : GOAL_NAMES[g.kind]
  const width = gone(s, 'num') ? 0 : Math.min(100, (shown(s) / g.cost) * 100)
  return { label, cost: fmt(g.cost), width }
})
</script>

<template>
  <header class="top">
    <div class="w">
      <h1>
        <span>Boucles</span>
        <button class="ghost" :aria-pressed="game.sound.enabled.value" @click="game.sound.toggle()">
          {{ game.sound.enabled.value ? 'Son actif' : 'Son coupé' }}
        </button>
      </h1>
      <div>
        <div class="big credits">{{ credits }}</div>
        <div class="unit">{{ rate }}</div>
      </div>
      <div class="goal">
        <span>{{ goal.label }} · {{ goal.cost }}</span>
        <i><b :style="{ width: goal.width + '%' }"></b></i>
      </div>
    </div>
  </header>
</template>
