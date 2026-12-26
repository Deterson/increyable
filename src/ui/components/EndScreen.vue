<script setup lang="ts">
import { computed } from 'vue'
import { useGame } from '../game.ts'
import { duration } from '../format.ts'

const game = useGame()
const S = game.state

const summary = computed(() => {
  const s = S.value
  const n = (x: number): string => x.toLocaleString('fr')
  return `${n(s.loops)} boucles, ${n(s.hands)} gestes à la main, ${s.jams} surchauffe${s.jams > 1 ? 's' : ''}.`
})
</script>

<template>
  <section class="end">
    <template v-if="S.over">
      <div class="big over">Silence.</div>
      <div class="big time">{{ duration(S.t) }}</div>
      <p>{{ summary }}</p>
      <button class="ghost" @click="game.restart()">Recommencer</button>
    </template>
    <template v-else>
      <p>Tout tourne. Il reste un bouton.</p>
      <button class="stop" :disabled="game.ending.value" @click="game.stopAll()">Arrêter</button>
    </template>
  </section>
</template>
