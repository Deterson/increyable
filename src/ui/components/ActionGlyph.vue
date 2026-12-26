<script setup lang="ts">
import type { Action } from '../../engine/index.ts'

defineProps<{ action: Action }>()
</script>

<template>
  <svg class="g" viewBox="0 0 24 24" stroke-width="0" aria-hidden="true">
    <path v-if="action === 'extract'" d="M2 9h20a10 10 0 0 1-20 0z" />
    <path v-else-if="action === 'shape'" d="M12 1l11 11-11 11L1 12z" />
    <circle v-else-if="action === 'sell'" cx="12" cy="12" r="8" fill="none" stroke-width="5" />
    <path v-else d="M2 5h20v5H2zM2 14h20v5H2z" />
  </svg>
</template>
