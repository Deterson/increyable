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

/** De haut en bas : les agents, les pistes, puis la machine de base. */
const GROUPS: UpgradeKey[][] = [
  ['deleg', 'renon'],
  ['agent', 'sonde', 'soin', 'charte'],
  ['piste', 'cell', 'tempo', 'edit', 'accord', 'fordism'],
  ['ext', 'fac', 'ven', 'qual', 'cool'],
]

const groups = computed(() => {
  const s = S.value
  return GROUPS.map((keys) =>
    keys
      .filter((k) => s.seen[k] && avail(s, k))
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
      }),
  ).filter((items) => items.length)
})
</script>

<template>
  <section class="shop wide">
    <h2>{{ t.shop.title }}</h2>
    <div v-for="items in groups" :key="items[0]!.k" class="list">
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
    </div>
    <p v-if="!groups.length" class="facts">{{ t.shop.empty }}</p>
  </section>
</template>
