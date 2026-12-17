<script setup lang="ts">
import { computed } from 'vue'
import { GIVE_KEYS, canAfford, giveCost, gone } from '../../engine/index.ts'
import { useGame } from '../game.ts'
import { fmt } from '../format.ts'
import { GIVE_INTRO, GIVE_NAMES, giveText } from '../text.ts'

const game = useGame()
const S = game.state

const items = computed(() => {
  const s = S.value
  const c = giveCost(s)
  const state = canAfford(s, c)
  return GIVE_KEYS.filter((k) => !gone(s, k)).map((k) => ({
    k,
    name: GIVE_NAMES[k],
    text: giveText(k),
    cost: fmt(c),
    state,
  }))
})
</script>

<template>
  <section>
    <h2>Renoncer</h2>
    <p class="facts">{{ GIVE_INTRO }}</p>
    <div class="list">
      <button
        v-for="it in items"
        :key="it.k"
        class="buy pj"
        :class="{ ok: it.state === 'yes', maybe: it.state === 'maybe' }"
        @click="game.renounce(it.k)"
      >
        <strong>{{ it.name }}</strong>
        <small>{{ it.text }}</small>
        <em>{{ it.cost }}</em>
      </button>
    </div>
  </section>
</template>
