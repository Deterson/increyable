<script setup lang="ts">
import { computed } from 'vue'
import { CFG, GIVE_KEYS, canOptimize, gone } from '../../engine/index.ts'
import { useGame } from '../game.ts'
import { t } from '../i18n/index.ts'
import ActionPads from './ActionPads.vue'
import MetricsBar from './MetricsBar.vue'
import TrackGrid from './TrackGrid.vue'

const game = useGame()
const S = game.state

const finale = computed(() => S.value.gave.length === GIVE_KEYS.length)
const jam = computed(() => S.value.jam > 0 && !gone(S.value, 'heat'))
</script>

<template>
  <section v-if="!S.over" class="rack" :class="{ jam }">
    <div class="w">
      <MetricsBar v-if="!finale" />
      <button v-if="!S.tracks.length" class="buyrec" :class="{ ok: S.cr >= CFG.rec }" @click="game.buy('rec')">
        {{ (S.cr >= CFG.rec ? t.machine.install : t.machine.price)(CFG.rec) }}
      </button>
      <TrackGrid />
      <button v-if="canOptimize(S)" class="optimize" @click="game.optimize()">{{ t.machine.optimize }}</button>
      <ActionPads v-if="!gone(S, 'pads')" />
    </div>
  </section>
</template>
