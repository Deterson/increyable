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

/** De haut en bas : les étapes, les agents, la machine, puis les ressources. */
const GROUPS: { title: 'agents' | 'machine' | 'resources' | null; keys: UpgradeKey[] }[] = [
  { title: null, keys: ['deleg', 'renon'] },
  { title: 'agents', keys: ['agent', 'sonde', 'soin', 'charte'] },
  { title: 'machine', keys: ['head', 'power', 'piste', 'cell', 'tempo', 'erase', 'fordism', 'opti'] },
  { title: 'resources', keys: ['ext', 'fac', 'ven', 'qual', 'cool'] },
]

const groups = computed(() => {
  const s = S.value
  return GROUPS.map(({ title, keys }) => ({
    title,
    items: keys
      .filter((k) => s.seen[k] && avail(s, k))
      .map((k) => {
        const c = cost(s, k)
        const level = lv(s, k)
        return {
          k,
          // La Puissance annonce le rang qu'on achète, en chiffres romains.
          name: t.shop.names[k] + (k === 'power' ? ` ${'I'.repeat(level + 1)}` : level > 0 && k !== 'piste' ? ` ${level}` : ''),
          text: upgradeText(k, level),
          cost: fmt(c),
          pivot: !!UPGRADES[k].pivot,
          state: canAfford(s, c),
        }
      }),
  })).filter((g) => g.items.length)
})
/** Une liste vide après des achats : il ne reste rien à prendre. */
const bought = computed(() => Object.keys(S.value.ups).length > 0)
</script>

<template>
  <section class="shop wide">
    <h2>{{ t.shop.title }}</h2>
    <div v-for="g in groups" :key="g.items[0]!.k" class="group">
      <h3 v-if="g.title">{{ t.shop.groups[g.title] }}</h3>
      <div class="list">
        <button
          v-for="it in g.items"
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
    </div>
    <p v-if="!groups.length" class="facts">{{ bought ? t.shop.done : t.shop.empty }}</p>
  </section>
</template>
