<script setup lang="ts">
import { computed } from 'vue'
import { GIVE_KEYS, canAfford, giveCost, gone } from '../../engine/index.ts'
import { useGame } from '../game.ts'
import { fmt } from '../format.ts'
import { giveText } from '../text.ts'
import { t } from '../i18n/index.ts'

const game = useGame()
const S = game.state

const items = computed(() => {
  const s = S.value
  const c = giveCost(s)
  const state = canAfford(s, c)
  return GIVE_KEYS.filter((k) => !gone(s, k)).map((k) => ({
    k,
    name: t.renounce.names[k],
    text: giveText(k),
    cost: fmt(c),
    state,
  }))
})
</script>

<template>
  <section>
    <h2>{{ t.renounce.title }}</h2>
    <p class="facts">{{ t.renounce.intro }}</p>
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
