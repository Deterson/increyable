<script setup lang="ts">
import { ref } from 'vue'
import { useGame } from '../game.ts'

// Outils de développement : accélérer, sauter à un acte, repartir de zéro.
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
      <summary>Outils de prototype</summary>
      <p>
        Pour tester le rythme sans tout rejouer. La partie est gardée dans ce navigateur et s'arrête quand la page est
        fermée.
      </p>
      <div class="tools">
        <button
          v-for="s in SPEEDS"
          :key="s"
          class="ghost"
          :aria-pressed="game.speed.value === s"
          @click="game.speed.value = s"
        >
          {{ s === 1 ? 'Vitesse ×1' : '×' + s }}
        </button>
        <button class="ghost" @click="game.jump(2)">Aller à l'acte 2</button>
        <button class="ghost" @click="game.jump(3)">Aller à l'acte 3</button>
        <button class="ghost" @click="erase">{{ confirming ? 'Confirmer l’effacement' : 'Tout effacer' }}</button>
      </div>
    </details>
  </footer>
</template>
