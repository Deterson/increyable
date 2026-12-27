<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, provide, watchEffect } from 'vue'
import { GIVE_KEYS, gone } from '../engine/index.ts'
import AgentPanel from './components/AgentPanel.vue'
import EndScreen from './components/EndScreen.vue'
import HeaderBar from './components/HeaderBar.vue'
import LabTools from './components/LabTools.vue'
import MachineRack from './components/MachineRack.vue'
import RenounceList from './components/RenounceList.vue'
import ShopList from './components/ShopList.vue'
import SidePanel from './components/SidePanel.vue'
import { GAME_KEY, createGame } from './game.ts'
import { t } from './i18n/index.ts'

const game = createGame(localStorage)
provide(GAME_KEY, game)

const S = game.state
const finale = computed(() => S.value.gave.length === GIVE_KEYS.length)
const dev = import.meta.env.DEV
const lost = computed(() => S.value.lost)
// À l'écran de fin, le fond bleu s'enfonce lentement dans le noir.
watchEffect(() => document.documentElement.classList.toggle('abyss', finale.value))

// Les couleurs s'éteignent à mesure que le joueur renonce.
watchEffect(() => {
  document.documentElement.style.setProperty('--f', Math.round((S.value.gave.length / GIVE_KEYS.length) * 100) + '%')
})

onMounted(game.start)
onBeforeUnmount(game.stop)
</script>

<template>
  <!-- Partie perdue : tout est gris et hors d'atteinte, sauf les paramètres. -->
  <HeaderBar v-if="!finale" :class="{ dead: lost }" :inert="lost" />
  <div class="layout" :class="{ solo: finale }">
    <SidePanel v-if="!finale" />
    <main :class="{ dead: lost }" :inert="lost">
      <MachineRack />
      <div v-if="!finale" class="w low" :class="{ shut: S.lock > 0 }">
        <RenounceList v-if="S.act === 3" />
        <AgentPanel v-if="S.act >= 2 && !gone(S, 'rep')" />
        <ShopList v-if="!gone(S, 'shop')" />
      </div>
      <EndScreen v-else />
    </main>
  </div>
  <div v-if="lost" class="lost" role="alert">
    <p class="big">{{ t.lost.title }}</p>
    <p>{{ t.lost.subtitle }}</p>
  </div>
  <LabTools v-if="dev && !finale" />
</template>
