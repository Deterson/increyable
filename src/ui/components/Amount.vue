<script setup lang="ts">
import { computed } from 'vue'
import { split } from '../format.ts'

// Un nombre dont la largeur ne change pas selon qu'il a ou non une décimale.
// `zero` : la décimale s'affiche même nulle ; sinon sa place reste vide.
const props = defineProps<{ value: number; zero?: boolean }>()
const parts = computed(() => split(props.value))
</script>

<template>{{ parts.whole }}<span :class="{ blank: parts.hidden && !zero }">{{ parts.decimal }}</span>{{ parts.unit }}</template>
