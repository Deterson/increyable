<script setup lang="ts">
import { computed } from 'vue'
import { UPGRADES, avail, canAfford, cost, lv } from '../../engine/index.ts'
import type { UpgradeKey } from '../../engine/index.ts'
import { useGame } from '../game.ts'
import { fmt } from '../format.ts'
import { UPGRADE_NAMES } from '../text.ts'

const game = useGame()
const S = game.state

const KEYS = Object.keys(UPGRADES) as UpgradeKey[]

const items = computed(() => {
  const s = S.value
  return KEYS.filter((k) => s.seen[k] && avail(s, k))
    .sort((a, b) => Number(!!UPGRADES[b].pivot) - Number(!!UPGRADES[a].pivot))
    .map((k) => {
      const c = cost(s, k)
      const level = lv(s, k)
      return {
        k,
        name: UPGRADE_NAMES[k] + (level > 0 && k !== 'piste' ? ` ${level}` : ''),
        cost: fmt(c),
        pivot: !!UPGRADES[k].pivot,
        state: canAfford(s, c),
      }
    })
})
</script>

<template>
  <section v-if="items.length" class="shop wide">
    <h2>Améliorations</h2>
    <div class="list">
      <button
        v-for="it in items"
        :key="it.k"
        class="buy"
        :class="{ pj: it.pivot, ok: it.state === 'yes', maybe: it.state === 'maybe' }"
        @click="game.buy(it.k)"
      >
        <strong>{{ it.name }}</strong>
        <em>{{ it.cost }}</em>
      </button>
    </div>
  </section>
</template>
