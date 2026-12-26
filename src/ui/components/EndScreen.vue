<script setup lang="ts">
import { computed } from 'vue'
import { endPhrase } from '../../engine/index.ts'
import { useGame } from '../game.ts'
import { count, duration } from '../format.ts'
import { t } from '../i18n/index.ts'

const game = useGame()
const S = game.state

const summary = computed(() => {
  const s = S.value
  return t.end.summary(count(s.loops), count(s.hands), s.jams)
})
</script>

<template>
  <section class="end">
    <template v-if="S.over">
      <div class="big over">{{ t.end.silence }}</div>
      <div class="big time">{{ duration(S.t) }}</div>
      <p>{{ summary }}</p>
      <button class="ghost" @click="game.restart()">{{ t.end.restart }}</button>
    </template>
    <template v-else>
      <p>{{ t.end.lastButtons[endPhrase(S, t.end.lastButtons.length)] }}</p>
      <button class="stop" :disabled="game.ending.value" @click="game.stopAll()">{{ t.end.stop }}</button>
    </template>
  </section>
</template>
