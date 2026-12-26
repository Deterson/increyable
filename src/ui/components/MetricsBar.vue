<script setup lang="ts">
import { computed } from 'vue'
import { CFG, gone, price } from '../../engine/index.ts'
import { useGame } from '../game.ts'
import { fixed, fmt } from '../format.ts'
import { t } from '../i18n/index.ts'

const S = useGame().state

const priceNow = computed(() => fixed(price(S.value) * S.value.dem, 2))
const heat = computed(() => (S.value.jam ? t.metrics.overheat : '×' + fixed(1 + S.value.heat / CFG.heatMax, 1)))
</script>

<template>
  <div class="metrics">
    <div>
      {{ t.metrics.raw }}<strong>{{ fmt(S.brut) }}</strong>
    </div>
    <div>
      {{ t.metrics.pieces }}<strong>{{ fmt(S.pieces) }}</strong>
    </div>
    <div>
      {{ t.metrics.price }}<strong>{{ priceNow }}</strong>
      <i><b :style="{ width: S.dem * 100 + '%', background: 'var(--sell)' }"></b></i>
    </div>
    <div v-if="!gone(S, 'heat')" :class="{ hot: S.heat > 80 }">
      {{ t.metrics.hotYield }}<strong>{{ heat }}</strong>
      <i><b :style="{ width: S.heat + '%', background: 'var(--extract)' }"></b></i>
    </div>
  </div>
</template>
