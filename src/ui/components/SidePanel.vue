<script setup lang="ts">
import { computed } from 'vue'
import { CFG, canOptimize, err, gone, lv, nextGoal, shown } from '../../engine/index.ts'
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

/** Les tokens en réserve, tant qu'il reste de quoi les dépenser. */
const tokens = computed(() => {
  const s = S.value
  if (s.act < 2 || (gone(s, 'rep') && !canOptimize(s))) return null
  const left = Math.floor(s.tokens)
  const max = CFG.tokenMax + lv(s, 'soin')
  // La pastille en cours de recharge se remplit peu à peu.
  return { left, max, pips: Array.from({ length: max }, (_, i) => Math.max(0, Math.min(1, s.tokens - i)) * 100) }
})

const goal = computed(() => {
  const s = S.value
  const width = gone(s, 'num') ? 0 : Math.min(100, (shown(s) / nextGoal(s).cost) * 100)
  return { text: goalText(s), width }
})
</script>

<template>
  <aside class="side" :class="{ lost: S.lost }">
    <div class="vault">
      <span class="big credits">
        <template v-if="hidden">…</template>
        <template v-else><template v-if="approximate">≈ </template><Amount :value="credits" zero /></template>
      </span>
      <span v-if="!hidden" class="rate"><Amount :value="rate" /> {{ t.credits.perSecond }}</span>
    </div>
    <div class="unit">{{ unit }}</div>
    <div v-if="tokens" class="tokens">
      <b class="big">{{ tokens.left }}</b>
      <span>{{ t.tokens }}</span>
      <div class="pips" aria-hidden="true">
        <i v-for="(fill, i) in tokens.pips" :key="i" :class="{ full: fill === 100 }" :style="{ '--fill': fill + '%' }"></i>
      </div>
    </div>
    <div class="goal">
      <span>{{ goal.text }}</span>
      <i><b :style="{ width: goal.width + '%' }"></b></i>
    </div>
    <p class="msg" aria-live="polite">{{ game.message.value }}</p>
    <SettingsMenu />
  </aside>
</template>
