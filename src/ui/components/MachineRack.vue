<script setup lang="ts">
import { computed } from 'vue'
import { CFG, GIVE_KEYS, gone } from '../../engine/index.ts'
import { useGame } from '../game.ts'
import { REC_BUTTON } from '../text.ts'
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
      <p v-if="!finale" class="msg" aria-live="polite">{{ game.message.value }}</p>
      <MetricsBar v-if="!finale" />
      <button v-if="!S.tracks.length" class="buyrec" :class="{ ok: S.cr >= CFG.rec }" @click="game.buy('rec')">
        {{ REC_BUTTON(S.cr >= CFG.rec) }}
      </button>
      <TrackGrid />
      <ActionPads v-if="!gone(S, 'pads')" />
    </div>
  </section>
</template>
