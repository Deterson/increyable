<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import { useGame } from '../game.ts'
import { t } from '../i18n/index.ts'

const game = useGame()
const open = ref(false)
const confirming = ref(false)
let timer = 0

/** Partie perdue : au bout de cinq secondes, la roue puis « Recommencer » montrent la sortie. */
const alert = ref(false)
let alertTimer = 0
watch(
  () => game.state.value.lost,
  (lost) => {
    clearTimeout(alertTimer)
    alert.value = false
    if (lost) alertTimer = window.setTimeout(() => (alert.value = true), 5000)
  },
  { immediate: true },
)

function close(): void {
  clearTimeout(timer)
  confirming.value = false
  open.value = false
}

function toggle(): void {
  if (open.value) close()
  else open.value = true
}

// Recommencer efface la partie : il faut appuyer deux fois.
function restart(): void {
  if (confirming.value) {
    close()
    game.restart()
    return
  }
  confirming.value = true
  timer = window.setTimeout(() => (confirming.value = false), 4000)
}

onBeforeUnmount(() => {
  clearTimeout(timer)
  clearTimeout(alertTimer)
})
</script>

<template>
  <div class="settings" @keydown.esc="close">
    <button class="ghost icon" :class="{ alert: alert && !open }" :aria-expanded="open" :aria-label="t.settings.title" :title="t.settings.title" @click="toggle">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    </button>
    <button v-if="open" class="ghost" :class="{ alert }" @click="restart">
      {{ confirming ? t.settings.confirmRestart : t.settings.restart }}
    </button>
  </div>
</template>
