import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Chemins relatifs : le site fonctionne sous /increyable/ sur GitHub Pages comme à la racine.
  base: './',
  plugins: [vue()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'sim/**/*.test.ts'],
  },
})
