<script setup lang="ts">
import { computed } from 'vue'
import { analyse, gone, lv, waived } from '../../engine/index.ts'
import type { Cell } from '../../engine/index.ts'
import { useGame } from '../game.ts'
import { rulesText } from '../text.ts'
import { t } from '../i18n/index.ts'
import ActionGlyph from './ActionGlyph.vue'

const game = useGame()
const S = game.state

const editable = computed(() => !gone(S.value, 'rec'))
/** Le temps joué ; aucun sans Tête de lecture. */
const playing = computed(() => (lv(S.value, 'head') ? S.value.step : -1))
const colorless = computed(() => gone(S.value, 'col'))

const rows = computed(() => {
  const s = S.value
  const A = analyse(s.tracks, waived(s))
  return s.tracks.map((t, i) => ({
    i,
    cells: t.map((k, at) => ({ k, at, mono: !!A.cells[i]![at]?.mono })),
  }))
})

const rules = computed(() => rulesText(S.value))

function label(track: number, at: number, k: Cell): string {
  const content = !k ? t.tracks.empty : colorless.value ? t.tracks.hiddenAction : t.actions[k]
  return t.tracks.cell(track + 1, at + 1, content)
}
</script>

<template>
  <div>
    <div v-for="r in rows" :key="r.i" class="row" :class="{ mute: colorless }">
      <div class="cells">
        <button
          v-for="c in r.cells"
          :key="c.at"
          class="cell"
          :class="{ mono: c.mono, on: c.at === playing }"
          :data-k="c.k ?? undefined"
          :disabled="!editable"
          :aria-label="label(r.i, c.at, c.k)"
          @click="game.cycle(r.i, c.at)"
          @contextmenu.prevent="game.clear(r.i, c.at)"
        >
          <ActionGlyph v-if="c.k" :action="c.k" />
        </button>
      </div>
    </div>
    <p v-if="rules" class="rules">{{ rules }}</p>
  </div>
</template>
