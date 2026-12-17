<script setup lang="ts">
import { computed } from 'vue'
import { err, gone, nextGoal, shown } from '../../engine/index.ts'
import { useGame } from '../game.ts'
import { fmt, pct } from '../format.ts'
import { goalText } from '../text.ts'

const game = useGame()
const S = game.state

const credits = computed(() => {
  if (gone(S.value, 'num')) return '…'
  return (err(S.value) ? '≈ ' : '') + fmt(Math.floor(shown(S.value) * 10) / 10)
})

const rate = computed(() => {
  const s = S.value
  if (gone(s, 'num')) return 'crédits'
  const e = err(s)
  const r = s.act < 2 ? s.rate : s.rate * (1 - s.nz * e)
  return `crédits${e ? ' à ± ' + pct(e) : ''}, ${fmt(r)} par seconde`
})

const goal = computed(() => {
  const s = S.value
  const width = gone(s, 'num') ? 0 : Math.min(100, (shown(s) / nextGoal(s).cost) * 100)
  return { text: goalText(s), width }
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
        <span>{{ goal.text }}</span>
        <i><b :style="{ width: goal.width + '%' }"></b></i>
      </div>
    </div>
  </header>
</template>
