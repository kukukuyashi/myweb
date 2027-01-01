<template>
  <PlatformPageShell title="奇怪的游戏厅" lead="来玩一局。四个小游戏，成绩只保存在这台设备上。">
    <section class="games" aria-label="选择游戏">
      <router-link v-for="game in games" :key="game.id" :to="'/app/arcade/' + game.id" class="game">
        <div class="print" :class="game.id" aria-hidden="true">
          <div v-if="game.id === 'schulte'" class="squares">
            <span v-for="n in [3, 7, 6, 2, 9, 1, 5, 4, 8]" :key="n">{{ n }}</span>
          </div>
          <div v-else-if="game.id === 'stroop'" class="letters"><b>红</b><b>黄</b><b>蓝</b></div>
          <div v-else-if="game.id === 'dots'" class="squares">
            <span v-for="n in 9" :key="n" :class="{ lit: [2, 4, 9].includes(n) }"></span>
          </div>
          <div v-else class="numbers"><b>3</b><b>8</b></div>
        </div>
        <div><h2>{{ game.name }} <span>↗</span></h2><p>{{ game.description }}</p></div>
      </router-link>
    </section>
  </PlatformPageShell>
</template>

<script setup>
import PlatformPageShell from '../../components/platform/PlatformPageShell.vue'
import { usePageMeta } from '../../composables/usePageMeta'

usePageMeta({ title: '游戏厅', description: '四个注意力、反应力和记忆力小游戏。' })
const games = [
  { id: 'schulte', name: '舒尔特方格', description: '从 1 开始，看看你能多快点完所有数字。' },
  { id: 'stroop', name: '斯特鲁普测试', description: '选出字的颜色。比如，蓝色的「红」该选什么？' },
  { id: 'dots', name: '点位序列记忆', description: '记住每个格子亮起的顺序，试试能记到第几轮。' },
  { id: 'size', name: '数值与字号', description: '大大的 3 和小小的 8，哪个数更大？' },
]
</script>

<style scoped>
.games { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: clamp(1.25rem,3vw,2.6rem); }
.game { display: grid; grid-template-columns: 35% minmax(0,1fr); align-items: center; gap: 6%; padding: 1rem 1.5rem 1rem 1rem; color: inherit; text-decoration: none; background: var(--panel); border: 1px solid var(--rule); border-radius: 6px; }
.game h2 { font-size: clamp(1.2rem,1.75vw,1.5rem); line-height: 1.4; }
.game h2 span { color: var(--accent); font-size: .82em; }
.game p { line-height: 1.75; margin-top: .65em; color: var(--muted-ink); }
.print { position: relative; display: grid; place-items: center; aspect-ratio: 1.14; border: 5px solid var(--photo); box-shadow: 0 1px 5px #201c1233; color: #343032; transform: rotate(-3deg); container-type: inline-size; }
.print::before { content: ''; position: absolute; width: 35%; height: 13%; left: 32%; top: -8%; background: repeating-linear-gradient(99deg,#dcba762c 0 2px, transparent 2px 5px),#e6c68cac; transform: rotate(6deg); }
.schulte { background: #f3e3c9; }
.stroop { background: #dcebe4; }
.dots { background: #d4e2ef; }
.size { background: #f3ded8; }
.squares { display: grid; grid-template-columns: repeat(3,1fr); width: 65%; aspect-ratio: 1; transform: rotate(-4deg); gap: 1.6cqw; }
.squares span { display: grid; place-items: center; border: 1.5px solid #554d40; border-radius: 3px; line-height: 1; font-size: 14cqw; }
.schulte span:nth-child(6) { background: #c05119; color: white; border-color: transparent; }
.dots span { background: #faf9f385; border: none; border-radius: 50%; }
.dots .lit { background: #315d86; }
.letters { display: flex; gap: 2cqw; font-size: 23cqw; transform: rotate(-8deg); }
.letters b:first-child { color: #235894; transform: translateY(4cqw); }
.letters b:nth-child(2) { color: #b53325; transform: translateY(-7cqw); }
.letters b:last-child { color: #39725b; }
.numbers { display: flex; gap: 11cqw; font-size: 58cqw; line-height: 1; align-items: center; transform: rotate(-8deg); }
.numbers b + b { color: #af4518; font-size: 28cqw; }
.game:hover { border-color: var(--accent); }
.game:hover h2 { color: var(--accent); }
@media (prefers-reduced-motion:no-preference) {
  .print { transition: transform .2s ease; }
  .game:hover .print { transform: rotate(0deg); }
}
@media (max-width: 910px) {
  .game { grid-template-columns: minmax(0,1fr); gap: 1rem; align-content: start; padding: 1.2rem; }
  .print { width: 82%; justify-self: center; aspect-ratio: 1.35; }
}
@media (max-width: 610px) {
  .games { grid-template-columns: 1fr; gap: 1rem; }
  .game { grid-template-columns: 31% 1fr; gap: 1rem; padding: 1rem; }
  .print { width: 100%; aspect-ratio: 1; }
  .game p { font-size: .95rem; margin-top: .35em; line-height: 1.55; }
}
</style>
