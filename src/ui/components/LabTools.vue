<script setup lang="ts">
import { ref } from 'vue'
import { useGame } from '../game.ts'

// Outils de développement : sauter à un acte, accélérer, repartir de zéro.
const game = useGame()
const SPEEDS = [1, 4, 10]
const confirming = ref(false)
let timer = 0

function erase(): void {
  if (confirming.value) {
    clearTimeout(timer)
    confirming.value = false
    game.restart()
    return
  }
  confirming.value = true
  timer = window.setTimeout(() => (confirming.value = false), 4000)
}
</script>

<template>
  <footer class="w">
    <details class="lab">
      <summary>Outils</summary>
      <div class="tools">
        <button
          v-for="s in SPEEDS"
          :key="s"
          class="ghost"
          :aria-pressed="game.speed.value === s"
          @click="game.speed.value = s"
        >
          ×{{ s }}
        </button>
        <button class="ghost" @click="game.jump(2)">Acte 2</button>
        <button class="ghost" @click="game.jump(3)">Acte 3</button>
        <button class="ghost" @click="erase">{{ confirming ? 'Confirmer' : 'Tout effacer' }}</button>
      </div>
    </details>
  </footer>
</template>
