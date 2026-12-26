<script setup lang="ts">
import { computed } from 'vue'
import { UPGRADES, avail, canAfford, cost, lv } from '../../engine/index.ts'
import type { UpgradeKey } from '../../engine/index.ts'
import { useGame } from '../game.ts'
import { fmt } from '../format.ts'
import { upgradeText } from '../text.ts'
import { t } from '../i18n/index.ts'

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
        name: t.shop.names[k] + (level > 0 && k !== 'piste' ? ` ${level}` : ''),
        text: upgradeText(k),
        cost: fmt(c),
        pivot: !!UPGRADES[k].pivot,
        state: canAfford(s, c),
      }
    })
})
</script>

<template>
  <section class="shop wide">
    <h2>{{ t.shop.title }}</h2>
    <div class="list">
      <button
        v-for="it in items"
        :key="it.k"
        class="buy"
        :class="{ pj: it.pivot, ok: it.state === 'yes', maybe: it.state === 'maybe' }"
        @click="game.buy(it.k)"
      >
        <strong>{{ it.name }}</strong>
        <small>{{ it.text }}</small>
        <em>{{ it.cost }}</em>
      </button>
      <p v-if="!items.length" class="facts">{{ t.shop.empty }}</p>
    </div>
  </section>
</template>
