<script setup lang="ts">
import { computed } from 'vue'
import type { Action } from '../../engine/index.ts'
import { ORDER, gone } from '../../engine/index.ts'
import { useGame } from '../game.ts'
import { fmt, times } from '../format.ts'
import { ACTION_NAMES } from '../text.ts'
import { ACTION_KEYS } from '../keys.ts'
import ActionGlyph from './ActionGlyph.vue'

const game = useGame()
const S = game.state

const pads = computed(() => ORDER.filter((k) => k !== 'cool' || S.value.flags.cool))

function output(k: Action): string {
  const f = game.lastFire[k]
  if (!f) return ''
  if (f.out < 0.05) return 'à vide'
  const n = k === 'sell' && gone(S.value, 'num') ? '…' : fmt(f.out)
  return (k === 'cool' ? '−' : '+') + n + (f.mult > 1 ? ` (${times(f.mult)})` : '')
}

// La souris et le doigt jouent au contact ; le clavier passe par le clic (detail = 0).
const down = (e: PointerEvent, k: Action): void => {
  if (e.button === 0) game.play(k)
}
const click = (e: MouseEvent, k: Action): void => {
  if (e.detail === 0) game.play(k)
}
</script>

<template>
  <div class="pads" :style="{ gridTemplateColumns: `repeat(${pads.length}, minmax(0, 1fr))` }">
    <button
      v-for="k in pads"
      :key="k"
      class="pad"
      :class="{ hit: game.hit[k] }"
      :data-k="k"
      @pointerdown="down($event, k)"
      @click="click($event, k)"
    >
      <ActionGlyph :action="k" />
      <kbd v-if="game.keyboard">{{ ACTION_KEYS[k] }}</kbd>
      <span>{{ ACTION_NAMES[k] }}</span>
      <small>{{ output(k) }}</small>
    </button>
  </div>
</template>
