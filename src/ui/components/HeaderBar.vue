<script setup lang="ts">
import { useGame } from '../game.ts'
import { t } from '../i18n/index.ts'

const game = useGame()
import { VERSION } from '../version.ts'
</script>

<template>
  <header class="top">
    <div class="w">
      <h1>
        <span>{{ t.title }} <small class="version">{{ VERSION }}</small></span>
        <button
          class="ghost icon"
          :aria-pressed="game.sound.enabled.value"
          :aria-label="game.sound.enabled.value ? t.sound.on : t.sound.off"
          @click="game.sound.toggle()"
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
            <template v-if="game.sound.enabled.value">
              <path d="M16.5 8.5a5 5 0 0 1 0 7" />
              <path d="M19 6a8.5 8.5 0 0 1 0 12" />
            </template>
            <path v-else d="M17 9l5 6M22 9l-5 6" />
          </svg>
        </button>
      </h1>
    </div>
  </header>
</template>
