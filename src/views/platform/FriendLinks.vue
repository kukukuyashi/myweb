<template>
  <PlatformPageShell title="友链" lead="朋友的博客、收藏的视频，还有一些值得绕路去逛的地方。">
    <div v-if="categories.length > 1" class="links-filter">
      <button
        type="button"
        class="links-chip"
        :class="{ active: activeCat === '' }"
        @click="activeCat = ''"
      >全部</button>
      <button
        v-for="c in categories"
        :key="c"
        type="button"
        class="links-chip"
        :class="{ active: activeCat === c }"
        @click="activeCat = c"
      >{{ c }}</button>
    </div>

    <p v-if="loading" class="links-state">加载中…</p>
    <p v-else-if="failed" class="links-state">暂时没能加载友链。<button class="platform-btn-ghost" @click="load">重试</button></p>
    <p v-else-if="!filtered.length" class="links-state">还没有友链，敬请期待。</p>

    <section v-else class="links-gallery">
      <a
        v-for="x in filtered"
        :key="x.id"
        :href="x.url"
        target="_blank"
        rel="noopener"
        class="links-card"
      >
        <div class="links-card-media">
          <img v-if="x.image_url && !missing.has(x.id)" @error="missing.add(x.id)" :src="x.image_url" :alt="x.name" loading="lazy" />
          <span v-else class="links-card-fallback" aria-hidden="true">{{ initial(x.name) }}</span>
        </div>
        <div class="links-card-main">
          <div class="links-card-top">
            <h2 class="links-card-name">{{ x.name }}</h2>
            <span v-if="x.category" class="links-card-tag">{{ x.category }}</span>
          </div>
          <p v-if="x.description" class="links-card-desc">{{ x.description }}</p>
          <span class="links-card-go">打开链接 ↗</span>
        </div>
      </a>
    </section>
  </PlatformPageShell>
</template>

<script setup>
import PlatformPageShell from '../../components/platform/PlatformPageShell.vue'
import { usePageMeta } from '../../composables/usePageMeta'
import { ref, computed, onMounted } from 'vue'
import { fetchFriendLinksPublic } from '../../api/friendLinks'

usePageMeta({ title: '友链', description: '朋友的博客和有趣的视频。' })
const links = ref([])
const failed = ref(false)
const missing = ref(new Set())
const loading = ref(true)
const activeCat = ref('')

const categories = computed(() => {
  const set = new Set()
  for (const x of links.value) if (x.category) set.add(x.category)
  return [...set]
})

const filtered = computed(() => {
  if (!activeCat.value) return links.value
  return links.value.filter((x) => x.category === activeCat.value)
})

function initial(name) {
  return (name || '?').trim().charAt(0).toUpperCase()
}

async function load() {
  failed.value = false
  loading.value = true
  try {
    const data = await fetchFriendLinksPublic()
    links.value = data.links || []
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}
onMounted(load)
</script>

<style scoped>
.links-filter { display: flex; flex-wrap: wrap; gap: .5rem; margin-bottom: 1.8rem; }
.links-chip { padding: .55em 1em; font: 1rem var(--sans); border-radius: 4px; background: var(--photo); color: inherit; border: 1px solid var(--rule); }
.links-chip.active { background: var(--ink); color: var(--paper); }
.links-gallery { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 310px), 1fr)); gap: clamp(1.5rem, 3.5vw, 3rem); }
.links-card { min-width: 0; background: var(--panel); padding: .75em; border: 1px solid var(--rule); text-decoration: none; color: inherit; display: flex; flex-direction: column; border-radius: 4px; }
.links-card-media { position: relative; display: grid; place-items: center; background: var(--orange-light); aspect-ratio: 16/9; }
.links-card-media::before { content: ''; position: absolute; width: 28%; height: 1.65em; top: -1.35em; left: 35%; transform: rotate(-5deg); background: repeating-linear-gradient(100deg,#dcba764a 0 2px,transparent 2px 5px),#e6c68cbd; }
.links-card-media img { width: 100%; height: 100%; object-fit: cover; }
.links-card-fallback { font-size: 4rem; color: var(--accent); }
.links-card-main { padding: 1em .65em .5em; display: flex; flex: 1; flex-direction: column; gap: .65em; overflow-wrap: anywhere; }
.links-card-top { display: flex; align-items: baseline; gap: 1rem; justify-content: space-between; }
.links-card-name { font-size: 1.24em; line-height: 1.5; }
.links-card-tag { font-size: .86em; color: var(--muted-ink); flex: none; max-width: 30%; }
.links-card-desc { color: var(--muted-ink); line-height: 1.8; }
.links-card-go { color: var(--accent); margin-top: auto; }
.links-card:hover { border-color: var(--accent); }
.links-card:hover .links-card-name { color: var(--accent); }
</style>
