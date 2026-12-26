<script setup lang="ts">
import { computed } from 'vue'
import { CFG, gone, price } from '../../engine/index.ts'
import { useGame } from '../game.ts'
import { fmt } from '../format.ts'

const S = useGame().state

const priceNow = computed(() =>
  (price(S.value) * S.value.dem).toLocaleString('fr', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
)
const heat = computed(() =>
  S.value.jam
    ? 'Surchauffe'
    : '×' + (1 + S.value.heat / CFG.heatMax).toLocaleString('fr', { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
)
</script>

<template>
  <div class="metrics">
    <div>
      Brut<strong>{{ fmt(S.brut) }}</strong>
    </div>
    <div>
      Pièces<strong>{{ fmt(S.pieces) }}</strong>
    </div>
    <div>
      Prix<strong>{{ priceNow }}</strong>
      <i><b :style="{ width: S.dem * 100 + '%', background: 'var(--sell)' }"></b></i>
    </div>
    <div v-if="!gone(S, 'heat')" :class="{ hot: S.heat > 80 }">
      Rendement à chaud<strong>{{ heat }}</strong>
      <i><b :style="{ width: S.heat + '%', background: 'var(--extract)' }"></b></i>
    </div>
  </div>
</template>
