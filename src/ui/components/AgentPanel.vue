<script setup lang="ts">
import { computed } from 'vue'
import { CFG, agentBase, bpNow, err, lv, said } from '../../engine/index.ts'
import { useGame } from '../game.ts'
import { fmt, pct } from '../format.ts'
import { AGENT_NAMES } from '../text.ts'

const game = useGame()
const S = game.state

const facts = computed(() => {
  const s = S.value
  const u = agentBase(s)
  return {
    attention: `${Math.floor(s.att)} / ${CFG.attMax + lv(s, 'soin')}`,
    said: fmt(s.agents.reduce((x, g) => x + said(g), 0) * u),
    seen: fmt(s.agents.reduce((x, g) => x + g.e, 0) * u * (1 + s.nz * err(s))),
    now: fmt(bpNow(s)),
    base: fmt(s.bp),
  }
})

const agents = computed(() =>
  S.value.agents.map((g, i) => {
    const known = g.kn > 0
    const x = known ? g.e : said(g)
    return { i, name: AGENT_NAMES[i], known, width: x * 100, label: (known ? 'Vérifié ' : 'Annonce ') + pct(x) }
  }),
)

const onAuto = (e: Event): void => game.setAuto(+(e.target as HTMLInputElement).value)
</script>

<template>
  <section :class="{ wide: S.act < 3 }">
    <h2>Agents</h2>
    <div class="facts">
      <span>Attention <b>{{ facts.attention }}</b></span>
      <span>Annoncé <b>{{ facts.said }} /s</b></span>
      <span>Constaté <b>≈ {{ facts.seen }} /s</b></span>
    </div>
    <label class="facts" for="auto">Autonomie {{ S.auto }} %</label>
    <input id="auto" class="auto" type="range" min="0" max="100" step="5" :value="S.auto" @input="onAuto" />
    <div class="list agl">
      <div v-for="a in agents" :key="a.i" class="ag">
        <span>{{ a.name }}</span>
        <div>
          <i :class="{ v: a.known }"><b :style="{ width: a.width + '%' }"></b></i>
          <small>{{ a.label }}</small>
        </div>
        <button :disabled="S.att < CFG.attCost.check" @click="game.check(a.i)">Vérifier {{ CFG.attCost.check }}</button>
        <button :disabled="S.att < CFG.attCost.fix" @click="game.fix(a.i)">Recadrer {{ CFG.attCost.fix }}</button>
      </div>
    </div>
    <button class="ghost dif" :disabled="S.att < CFG.attCost.spread" @click="game.spread()">
      Diffuser {{ CFG.attCost.spread }} · {{ facts.base }} → {{ facts.now }} /s
    </button>
  </section>
</template>
