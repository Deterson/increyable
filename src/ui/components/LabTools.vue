<script setup lang="ts">
import { ref } from 'vue'
import { useGame } from '../game.ts'
import { t } from '../i18n/index.ts'
import { LAST_DEGREE } from '../sound.ts'

// Outils de développement : accélérer, sauter à un acte, repartir de zéro.
const game = useGame()
const SPEEDS = [1, 4, 10]
const confirming = ref(false)
let timer = 0

// Chaque clic joue le son d'achat d'un niveau, puis passe au suivant.
const level = ref(1)

function testPurchase(): void {
  game.sound.unlock()
  game.sound.purchase(level.value - 1, game.state.value.act)
  level.value = level.value > LAST_DEGREE ? 1 : level.value + 1
}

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
      <summary>{{ t.lab.title }}</summary>
      <p>{{ t.lab.help }}</p>
      <div class="tools">
        <button
          v-for="s in SPEEDS"
          :key="s"
          class="ghost"
          :aria-pressed="game.speed.value === s"
          @click="game.speed.value = s"
        >
          {{ s === 1 ? t.lab.normalSpeed : '×' + s }}
        </button>
        <button class="ghost" @click="game.jump(2)">{{ t.lab.goToAct(2) }}</button>
        <button class="ghost" @click="game.jump(3)">{{ t.lab.goToAct(3) }}</button>
        <button class="ghost" :disabled="game.state.value.act < 3" @click="game.giveNext()">{{ t.lab.giveNext }}</button>
        <button class="ghost" @click="game.jump('end')">{{ t.lab.goToEnd }}</button>
        <button class="ghost" @click="testPurchase">{{ t.lab.testPurchase(level) }}</button>
        <button class="ghost" @click="erase">{{ confirming ? t.lab.confirmErase : t.lab.erase }}</button>
      </div>
    </details>
  </footer>
</template>
