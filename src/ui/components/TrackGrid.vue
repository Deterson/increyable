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

const editable = computed(() => lv(S.value, 'edit') > 0 && !gone(S.value, 'rec'))
const colorless = computed(() => gone(S.value, 'col'))

const rows = computed(() => {
  const s = S.value
  const A = analyse(s.tracks, waived(s))
  return s.tracks.map((t, i) => {
    const rec = !!s.rec && s.rec.i === i
    const cells = (rec ? s.rec!.c : t).map((k, at) => {
      const info = rec ? null : A.cells[i]![at]!
      return { k, at, mono: !!info?.mono }
    })
    return { i, rec, cells }
  })
})

const rules = computed(() => rulesText(S.value))

const accord = computed(() => analyse(S.value.tracks).col.map((c) => c.length))
const HEIGHTS = [2, 2, 7, 12, 18]

function label(track: number, at: number, k: Cell): string {
  const content = !k ? t.tracks.empty : colorless.value ? t.tracks.hiddenAction : t.actions[k]
  return t.tracks.cell(track + 1, at + 1, content)
}
</script>

<template>
  <div>
    <div v-for="r in rows" :key="r.i" class="row" :class="{ mute: colorless }">
      <button
        class="recbtn"
        :class="{ arm: r.rec }"
        :style="gone(S, 'rec') ? { visibility: 'hidden' } : undefined"
        :aria-label="(r.rec ? t.tracks.cancel : t.tracks.record)(r.i + 1)"
        @click="game.arm(r.i)"
      >
        {{ r.i + 1 }}
      </button>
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
          @contextmenu.prevent="game.clear(r.i, c.at)"
        >
          <ActionGlyph v-if="c.k" :action="c.k" />
        </button>
      </div>
    </div>
    <div v-if="S.tracks.length > 1 && lv(S, 'accord')" class="row accord">
      <span>{{ t.tracks.accord }}</span>
      <div class="cells">
        <b v-for="(n, at) in accord" :key="at" :class="{ x: n > 1 }" :style="{ height: HEIGHTS[n] + 'px' }"></b>
      </div>
    </div>
    <p v-if="rules" class="rules">{{ rules }}</p>
  </div>
</template>
