<script setup lang="ts">
import { computed } from 'vue'
import { split } from '../format.ts'

// Un nombre dont la largeur ne change pas selon qu'il a ou non une décimale.
const props = defineProps<{ value: number }>()
const parts = computed(() => split(props.value))
</script>

<template>{{ parts.whole }}<span :class="{ blank: parts.hidden }">{{ parts.decimal }}</span>{{ parts.unit }}</template>
