<script setup lang="ts">
import { computed } from 'vue'
import { err, gone, nextGoal, shown } from '../../engine/index.ts'
import { useGame } from '../game.ts'
import { pct } from '../format.ts'
import { goalText } from '../text.ts'
import { t } from '../i18n/index.ts'
import Amount from './Amount.vue'
import SettingsMenu from './SettingsMenu.vue'

const game = useGame()
const S = game.state

const hidden = computed(() => gone(S.value, 'num'))
const credits = computed(() => Math.floor(shown(S.value) * 10) / 10)
const approximate = computed(() => err(S.value) > 0)

const rate = computed(() => {
  const s = S.value
  return s.act < 2 ? s.rate : s.rate * (1 - s.nz * err(s))
})

const unit = computed(() => {
  const e = err(S.value)
  return e && !hidden.value ? t.credits.approximate(pct(e)) : t.credits.unit
})

const goal = computed(() => {
  const s = S.value
  const width = gone(s, 'num') ? 0 : Math.min(100, (shown(s) / nextGoal(s).cost) * 100)
  return { text: goalText(s), width }
})
</script>

<template>
  <aside class="side">
    <div class="vault">
      <span class="big credits">
        <template v-if="hidden">…</template>
        <template v-else><template v-if="approximate">≈ </template><Amount :value="credits" zero /></template>
      </span>
      <span v-if="!hidden" class="rate"><Amount :value="rate" /> {{ t.credits.perSecond }}</span>
    </div>
    <div class="unit">{{ unit }}</div>
    <div class="goal">
      <span>{{ goal.text }}</span>
      <i><b :style="{ width: goal.width + '%' }"></b></i>
    </div>
    <p class="msg" aria-live="polite">{{ game.message.value }}</p>
    <SettingsMenu />
  </aside>
</template>
