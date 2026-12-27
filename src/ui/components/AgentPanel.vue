<script setup lang="ts">
import { computed } from 'vue'
import { CFG, agentBase, bpNow, err, lv, said } from '../../engine/index.ts'
import { useGame } from '../game.ts'
import { fmt, pct, times } from '../format.ts'
import { t } from '../i18n/index.ts'

const game = useGame()
const S = game.state

const facts = computed(() => {
  const s = S.value
  const u = agentBase(s)
  const a = s.auto / 100
  const driftTimes = (CFG.driftBase + CFG.driftAuto * a * a) / CFG.driftBase
  return {
    attention: t.agents.attentionLeft(Math.floor(s.att), CFG.attMax + lv(s, 'soin')),
    said: fmt(s.agents.reduce((x, g) => x + said(g), 0) * u),
    seen: fmt(s.agents.reduce((x, g) => x + g.e, 0) * u * (1 + s.nz * err(s))),
    now: fmt(bpNow(s)),
    base: fmt(s.bp),
    auto: t.agents.autonomy(pct(s.auto / 100), times(1 + a), times(driftTimes)),
  }
})

const agents = computed(() =>
  S.value.agents.map((g, i) => {
    const known = g.kn > 0
    const was = game.fixedFrom[i]
    const fixed = known && was !== undefined
    const x = known ? g.e : said(g)
    const label = fixed ? `${pct(was)} → 100 %` : (known ? t.agents.verified : t.agents.claims)(pct(x))
    // Après un recadrage, le remplissage couvre toute la barre et l'efficacité le rogne : les hachures, calées
    // sur la barre, ne glissent pas pendant que l'agent dérive de nouveau.
    const fill = fixed
      ? { width: '100%', clipPath: `inset(0 ${100 - x * 100}% 0 0)`, '--before': was * 100 + '%' }
      : // Plein jusqu'au pire cas possible, atténué au-delà : la part qui a pu être perdue par dérive.
        { width: x * 100 + '%', '--sure': (known ? 100 : Math.min(100, (g.low / x) * 100)) + '%' }
    return { i, name: t.agents.names[i], known, fixed, fill, label }
  }),
)

const onAuto = (e: Event): void => game.setAuto(+(e.target as HTMLInputElement).value)
</script>

<template>
  <section :class="{ wide: S.act < 3 }">
    <h2>{{ t.agents.title }}</h2>
    <div class="facts">
      <span>{{ t.agents.attention }} <b>{{ facts.attention }}</b></span>
      <span>{{ t.agents.claimed }} <b>{{ t.agents.perSecond(facts.said) }}</b></span>
      <span>{{ t.agents.measured }} <b>≈ {{ t.agents.perSecond(facts.seen) }}</b></span>
    </div>
    <label class="facts" for="auto">{{ facts.auto }}</label>
    <input id="auto" class="auto" type="range" min="0" max="100" step="5" :value="S.auto" @input="onAuto" />
    <div class="list agl">
      <div v-for="a in agents" :key="a.i" class="ag">
        <span>{{ a.name }}</span>
        <!-- La fin d'un recadrage se fond dans l'affichage habituel ; son début est immédiat. -->
        <div class="gauge">
          <Transition :name="a.fixed ? '' : 'fade'">
            <div :key="a.fixed ? 'fixed' : 'now'">
              <i :class="{ v: a.known, fixed: a.fixed }"><b :style="a.fill"></b></i>
              <small :class="{ fixed: a.fixed }">{{ a.label }}</small>
            </div>
          </Transition>
        </div>
        <button :disabled="S.att < CFG.attCost.check" @click="game.check(a.i)">{{ t.agents.check(CFG.attCost.check) }}</button>
        <button :disabled="S.att < CFG.attCost.fix" @click="game.fix(a.i)">{{ t.agents.fix(CFG.attCost.fix) }}</button>
      </div>
    </div>
    <button class="ghost dif" :disabled="S.att < CFG.attCost.spread" @click="game.spread()">
      {{ t.agents.spread(CFG.attCost.spread, facts.base, facts.now) }}
    </button>
  </section>
</template>
