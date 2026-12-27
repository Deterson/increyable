<script setup lang="ts">
import { computed } from 'vue'
import { analyse, gone, waived } from '../../engine/index.ts'
import type { Cell } from '../../engine/index.ts'
import { useGame } from '../game.ts'
import { rulesText } from '../text.ts'
import { t } from '../i18n/index.ts'
import ActionGlyph from './ActionGlyph.vue'

const game = useGame()
const S = game.state

const editable = computed(() => !gone(S.value, 'rec'))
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

/** Clic droit maintenu : chaque case touchée ou survolée est vidée. */
function erase(e: PointerEvent, track: number, at: number): void {
  if (e.buttons & 2) game.clear(track, at)
}

function label(track: number, at: number, k: Cell): string {
  const content = !k ? t.tracks.empty : colorless.value ? t.tracks.hiddenAction : t.actions[k]
  return t.tracks.cell(track + 1, at + 1, content)
}
</script>

<template>
  <div @contextmenu.prevent>
    <div v-for="r in rows" :key="r.i" class="row" :class="{ mute: colorless }">
      <div class="cells">
        <button
          v-for="c in r.cells"
          :key="c.at"
          class="cell"
          :class="{ mono: c.mono, on: c.at === S.step }"
          :data-k="c.k ?? undefined"
          :disabled="!editable"
          :aria-label="label(r.i, c.at, c.k)"
          @click="game.cycle(r.i, c.at)"
          @pointerdown="erase($event, r.i, c.at)"
          @pointerenter="erase($event, r.i, c.at)"
          @contextmenu.prevent="game.clear(r.i, c.at)"
        >
          <ActionGlyph v-if="c.k" :action="c.k" />
        </button>
      </div>
    </div>
    <p v-if="rules" class="rules">{{ rules }}</p>
  </div>
</template>
