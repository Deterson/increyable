<script setup lang="ts">
import { computed } from 'vue'
import { useGame } from '../game.ts'

const game = useGame()
const S = game.state

const stats = computed(() => [
  ['Boucles', S.value.loops.toLocaleString('fr')],
  ['Gestes', S.value.hands.toLocaleString('fr')],
  ['Surchauffes', S.value.jams.toLocaleString('fr')],
  ['Minutes', Math.max(1, Math.round(S.value.t / 60)).toLocaleString('fr')],
])
</script>

<template>
  <section class="end">
    <template v-if="S.over">
      <div class="big over">Silence.</div>
      <dl>
        <div v-for="[name, value] in stats" :key="name">
          <dt>{{ name }}</dt>
          <dd>{{ value }}</dd>
        </div>
      </dl>
      <button class="ghost" @click="game.restart()">Recommencer</button>
    </template>
    <button v-else class="stop" :disabled="game.ending.value" @click="game.stopAll()">Arrêter</button>
  </section>
</template>
