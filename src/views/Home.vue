<template>
  <div class="journal">
    <NavBar />
    <main>
      <section class="notes">
        <article v-if="feature" class="feature">
          <HeroInkReveal
            :image="HOME_INK_IMAGE"
            position="100% 47%"
            :mask-opacity="0.12"
            :max-stamps="44"
            eager
          />
          <div class="kicker"><span>建站手记</span><em>/</em>Vue · Canvas</div>
          <h1>鼠标划过，<br />线稿从纸面浮现</h1>
          <p class="intro">从 Canvas 遮罩到 Vue 组件，我把这个首页的墨染效果拆给你看。</p>
          <router-link :to="feature.url" class="read">
            读这篇笔记
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M2 12h19m-7-7 7 7-7 7" />
            </svg>
          </router-link>
        </article>
        <div ref="bar" class="section-bar">
          <component :is="feature ? 'h2' : 'h1'">{{
            filtered ? '搜索结果' : '最新笔记'
          }}</component>
          <div class="tools">
            <label class="search">
              <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="10.5" cy="10.5" r="7.3" />
                <path d="M16 16l5.5 5.5" />
              </svg>
              <input
                v-model="query"
                type="search"
                aria-label="搜索笔记"
                placeholder="搜索笔记"
                @focus="expanded = true"
              />
            </label>
            <button
              class="filter"
              aria-controls="filters"
              :aria-expanded="expanded"
              aria-label="筛选分类和标签"
              title="筛选分类和标签"
              @click="expanded = !expanded"
            >
              <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M2 7h5m4 0h11M2 17h11m4 0h5" />
                <circle cx="9" cy="7" r="2" />
                <circle cx="15" cy="17" r="2" />
              </svg>
            </button>
          </div>
        </div>
        <div v-show="expanded || filtered" id="filters">
          <template v-if="expanded">
            <select v-model="category" aria-label="选择分类">
              <option value="">全部分类</option>
              <option v-for="value in categories" :key="value">{{ value }}</option>
            </select>
            <select v-model="tag" aria-label="选择标签">
              <option value="">全部标签</option>
              <option v-for="value in tags" :key="value">{{ value }}</option>
            </select>
          </template>
          <span role="status">{{ results.length }} 篇</span>
          <button v-if="filtered" @click="reset">清除筛选</button>
        </div>
        <router-link v-for="post in pagePosts" :key="post.id" :to="post.url" class="entry">
          <time :datetime="post.date">{{ post.date }}</time>
          <div>
            <strong>{{ post.title }}</strong>
            <p v-if="post.excerpt">{{ post.excerpt }}</p>
          </div>
          <span>{{ post.category }}</span>
        </router-link>
        <p v-if="!results.length" class="note">
          {{ filtered ? '没有匹配的笔记，换个关键词或清除筛选试试。' : '暂时没有已发布的笔记。' }}
        </p>
        <nav v-if="pages > 1" class="pager" aria-label="笔记分页">
          <button :disabled="page === 1" @click="turn(page - 1)">← 上一页</button>
          <span>{{ page }} / {{ pages }}</span>
          <button :disabled="page === pages" @click="turn(page + 1)">下一页 →</button>
        </nav>
        <router-link to="/archive" class="rest"
          >查看全部 {{ notes.length }} 篇笔记 <span>→</span></router-link
        >
      </section>
      <aside>
        <section class="journal-panel">
          <h2>关于我</h2>
          <div class="profile">
            <div class="identity">
              <img :src="imgUrl(profile.avatar)" alt="" width="78" height="78" loading="lazy" />
              <div>
                <b>{{ profile.name }}</b
                ><small>前端 / Agent / ACG</small>
              </div>
            </div>
            <p>把自己的博客当作练习场。写下前端和 Agent 的学习笔记，也收藏喜欢的番剧原声。</p>
            <div class="author-links">
              <router-link to="/about">认识我 ↗</router-link>
              <router-link to="/app/music">去音乐室 ↗</router-link>
            </div>
          </div>
        </section>
        <section v-if="series.length" class="journal-panel">
          <h2>按系列读</h2>
          <details v-for="s in series" :key="s.slug">
            <summary class="series">
              <b>{{ s.title }}</b
              ><span>{{ s.count }} 篇　<span class="arrow">→</span></span>
            </summary>
            <ol>
              <li v-for="p in s.posts" :key="p.id">
                <router-link :to="p.url">{{ p.title }}</router-link>
              </li>
            </ol>
          </details>
          <router-link class="rest" to="/archive"
            >浏览全部 {{ notes.length }} 篇笔记 <span>→</span></router-link
          >
        </section>
        <section class="journal-panel">
          <h2>最近在听</h2>
          <router-link to="/app/music" class="note"
            ><span>OST　 /　 Disc 1</span>葬送のフリーレン</router-link
          >
        </section>
      </aside>
    </main>
    <SiteFooter />
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import NavBar from '../components/NavBar.vue'
import SiteFooter from '../components/SiteFooter.vue'
import HeroInkReveal from '../components/HeroInkReveal.vue'
import { usePageMeta } from '../composables/usePageMeta'
import { HOME_INK_IMAGE } from '../data/inkTheme'
import { profile, imgUrl } from '../data/profile'
import { getSeriesList } from '../data/series'
import {
  FEATURED_POST_ID,
  FAN_TAG_FILTERS,
  getTags,
  postsWithUrl,
  postMatchesFanTag,
} from '../data/posts'

usePageMeta({})
const route = useRoute()
const router = useRouter()
const bar = ref(null)
const query = ref('')
const category = ref('')
const tag = ref('')
const expanded = ref(false)
const page = ref(1)
const pageSize = 10

// 仅润色首页导读。作者改名后自动采用新的文章信息，搜索仍能命中原标题与分类。
const introductions = {
  49: [
    'ComfyUI SD1.5 AI 绘画笔记',
    'ComfyUI SD1.5 AI 绘画笔记',
    '从基础节点搭起第一条工作流，再试试 LoRA 和提示词。',
    'AI 绘画',
  ],
  48: ['个人实战文档', '前端实战 · 项目里用到的 API', '整理项目中用到的 API 和操作步骤。', '前端'],
  47: ['1 JS 进阶 函数', 'JS 进阶 · 函数与作用域', '从函数调用看作用域如何影响执行结果。', '前端'],
  46: [
    'Vue.js,Three.js和Node.js的区别',
    'Vue.js、Three.js 和 Node.js 各自解决什么问题？',
    '从界面到三维渲染和服务端，理清三者的用途。',
    '前端',
  ],
}
const notes = postsWithUrl()
  .sort((a, b) => b.date.localeCompare(a.date))
  .map((post) => {
    const intro = introductions[post.id]
    const card =
      intro && intro[0] === post.title.trim()
        ? { ...post, title: intro[1], excerpt: intro[2], category: intro[3] }
        : post
    return { ...card, original: post }
  })
const feature = notes.find((p) => p.id === FEATURED_POST_ID && p.title.includes('墨染'))
const series = getSeriesList()
  .filter((s) => s.count)
  .sort((a, b) => b.count - a.count)
const categories = [...new Set(notes.map((p) => p.category))]
const tags = [...new Set([...getTags(), ...Object.keys(FAN_TAG_FILTERS)])]
const filtered = computed(() => Boolean(query.value.trim() || tag.value || category.value))
const results = computed(() => {
  const q = query.value.trim().toLowerCase()
  return notes.filter((p) => {
    if (category.value && category.value !== p.category) return false
    if (tag.value && !postMatchesFanTag(p.original, tag.value)) return false
    return (
      !q ||
      [
        p.title,
        p.excerpt,
        p.category,
        p.original.title,
        p.original.category,
        p.original.excerpt,
        ...(p.tags || []),
      ].some((text) => text?.toLowerCase().includes(q))
    )
  })
})
const pages = computed(() => Math.max(1, Math.ceil(results.value.length / pageSize)))
const pagePosts = computed(() =>
  results.value.slice((page.value - 1) * pageSize, page.value * pageSize),
)

function reset() {
  query.value = category.value = tag.value = ''
  expanded.value = false
}
function turn(number) {
  page.value = number
  nextTick(() => bar.value?.scrollIntoView({ block: 'start' }))
}

watch(
  [query, category, tag],
  () => {
    page.value = 1
  },
  { flush: 'sync' },
)
watch(
  () => route.query,
  (params) => {
    if (route.name !== 'Home') return
    query.value = String(params.q || '')
    tag.value = String(params.tag || '')
    category.value = String(params.category || '')
    page.value = Math.min(pages.value, Math.max(1, parseInt(params.page, 10) || 1))
    if (filtered.value) expanded.value = true
  },
  { immediate: true },
)
watch([query, category, tag, page], ([q, category, tag, page]) => {
  if (route.name !== 'Home') return
  router.replace({
    query: {
      ...route.query,
      q: q || undefined,
      category: category || undefined,
      tag: tag || undefined,
      page: page > 1 ? page : undefined,
    },
  })
})
</script>

<style scoped>
.journal {
  --ink: #21201e;
  --edge: #cbc6bd;
  --accent: #d84c00;
  --paper: #f7f4ee;
  --muted: #68625b;
  --blue: #305b74;
  --font: var(--mono);
  --wash: 242, 238, 229;
  --link: #a33d00;
  --panel: #21201e;
  --intro: #4d4a44;
  --secondary: #625e58;
  font:
    16px/1.65 'IBM Plex Sans',
    'Microsoft YaHei',
    sans-serif;
  color: var(--ink);
  background: var(--paper);
  min-height: 100vh;
}
[data-theme='dark'] .journal {
  --ink: #f8f1e6;
  --edge: #534d46;
  --paper: #1d1c1b;
  --muted: #c1b9af;
  --blue: #a8d0ee;
  --wash: 42, 39, 35;
  --link: #ff9d60;
  --panel: #393631;
  --intro: #e1d7c9;
  --secondary: #ccc4bc;
}
a {
  color: inherit;
  text-decoration: none;
}
button,
input,
select {
  background: transparent;
  border: 0;
  font: inherit;
  color: inherit;
  min-width: 0;
}
a:hover,
button:enabled:hover,
summary:hover,
.entry:hover strong {
  color: var(--link);
}
button,
summary {
  cursor: pointer;
}
button:disabled {
  opacity: 0.58;
}
.icon {
  width: 20px;
  height: 20px;
  stroke: currentColor;
  fill: none;
  stroke-width: 1.65;
  display: block;
  flex: none;
}
main {
  width: min(1220px, calc(100% - 116px));
  margin: 45px auto;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  gap: 42px;
}
.notes {
  min-width: 0;
  overflow-wrap: anywhere;
}
.feature :deep(.ink-reveal-layers) {
  z-index: -1;
}
.feature :deep(.ink-reveal__bg) {
  background-size: 58% auto;
  filter: none;
  opacity: 1;
}
[data-theme='dark'] .feature :deep(.ink-reveal__bg) {
  opacity: 0.67;
}
.feature {
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  min-height: 374px;
  padding: 36px 40px 38px;
  background: rgb(var(--wash));
  border: 1px solid var(--edge);
  overflow: hidden;
}
.feature :deep(.ink-reveal__fade) {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    92deg,
    rgb(var(--wash)) 3%,
    rgb(var(--wash)) 44%,
    rgba(var(--wash), 0.91) 48%,
    rgba(var(--wash), 0.2) 70%,
    rgba(var(--wash), 0.04)
  );
}
.feature:after {
  position: absolute;
  right: 0;
  bottom: 0;
  content: '';
  border: 14px solid transparent;
  border-bottom-color: #e85d04;
  border-right-color: #e85d04;
}
.kicker {
  font: 500 14px var(--font);
  display: flex;
  align-items: center;
  gap: 14px;
  color: var(--muted);
}
.kicker span {
  color: var(--link);
  font:
    600 15px 'IBM Plex Sans',
    'Microsoft YaHei',
    sans-serif;
  display: flex;
  align-items: center;
  gap: 9px;
}
.kicker span:before {
  content: '';
  width: 7px;
  height: 7px;
  background: var(--accent);
}
.kicker em {
  font-style: normal;
  color: var(--muted);
}
.feature h1 {
  font-size: 46px;
  line-height: 1.21;
  letter-spacing: -1.7px;
  font-weight: 750;
  margin: 21px 0 16px;
}
.intro {
  max-width: 25em;
  font-size: 16px;
  line-height: 1.77;
  color: var(--intro);
}
.read {
  display: inline-flex;
  align-items: center;
  gap: 17px;
  margin-top: 24px;
  font-weight: 600;
  font-size: 15px;
  color: var(--link);
  border-bottom: 1px solid #c34c0c;
  line-height: 2;
}
.read .icon {
  width: 18px;
}
.section-bar {
  display: flex;
  gap: 16px;
  align-items: center;
  justify-content: space-between;
  margin: 37px 0 6px;
  border-bottom: 2px solid var(--ink);
  padding: 0 0 15px;
}
h2 {
  font-size: 23px;
  line-height: 1.4;
  letter-spacing: -0.55px;
}
.search {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: var(--muted);
  padding: 7px 11px;
}
.search .icon {
  width: 17px;
  height: 17px;
}
.entry {
  display: grid;
  grid-template-columns: 104px minmax(0, 1fr) 66px;
  gap: 20px;
  padding: 22px 0 23px;
  border-bottom: 1px solid var(--edge);
  align-items: baseline;
}
time,
.count {
  font: 13px var(--font);
  color: var(--muted);
}
.entry strong {
  font-size: 20px;
  line-height: 1.4;
  font-weight: 650;
}
.entry p {
  margin-top: 5px;
  font-size: 15px;
  color: var(--secondary);
}
.entry > span {
  text-align: right;
  color: var(--blue);
  font-size: 14px;
}
.journal-panel {
  margin: 0 0 32px;
}
.journal-panel h2 {
  background: var(--panel);
  color: #faf7f2;
  font-size: 15px;
  padding: 9px 16px;
  font-weight: 550;
  letter-spacing: 0.6px;
}
.profile {
  border: 1px solid var(--edge);
  padding: 24px 22px;
}
.identity {
  display: flex;
  gap: 17px;
  align-items: center;
}
.identity img {
  width: 78px;
  height: 78px;
  object-fit: cover;
  clip-path: polygon(0 0, 100% 0, 100% 85%, 85% 100%, 0 100%);
}
.identity b {
  font-size: 22px;
  display: block;
}
.identity small {
  color: var(--muted);
  font: 13px var(--font);
}
.profile p {
  font-size: 15px;
  line-height: 1.8;
  margin: 16px 0;
}
.author-links {
  display: flex;
  gap: 1.4em;
  padding-top: 14px;
  border-top: 1px dashed var(--edge);
  font-size: 14px;
  color: var(--blue);
}
.series {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--edge);
  padding: 15px 4px;
  gap: 15px;
}
.series b {
  font-weight: 600;
  font-size: 16px;
}
.series span {
  font-size: 13px;
  color: var(--muted);
}
.rest {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--blue);
  padding: 16px 4px;
  font-size: 15px;
  font-weight: 500;
}
.note {
  font-size: 14px;
  color: var(--secondary);
  line-height: 1.85;
  padding: 18px 14px 14px 4px;
}
.note span {
  display: block;
  font: 13px var(--font);
  color: var(--blue);
  margin-bottom: 8px;
}
@media (max-width: 900px) {
  main {
    width: calc(100% - 36px);
  }
  header > div {
    height: 52px;
    gap: 23px;
  }
  header b {
    font-size: 16px;
    gap: 10px;
  }
  .mark {
    font-size: 15px;
    width: 16px;
    height: 16px;
  }
  nav,
  aside {
    display: none;
  }
  .menu {
    display: block;
  }
  main {
    display: block;
    margin-top: 20px;
  }
  .feature {
    min-height: 293px;
    padding: 22px 18px 21px;
  }
  .feature :deep(.ink-reveal__fade) {
    background:
      linear-gradient(
        95deg,
        rgb(var(--wash)) 0%,
        rgb(var(--wash)) 23%,
        rgba(var(--wash), 0.85) 47%,
        rgba(var(--wash), 0.14) 83%
      ),
      linear-gradient(0deg, rgb(var(--wash)) 3%, rgba(var(--wash), 0.94) 38%, transparent 60%);
  }
  .feature:after {
    border-width: 10px;
  }
  .kicker,
  .kicker span {
    font-size: 12px;
  }
  .kicker {
    gap: 10px;
  }
  .kicker span:before {
    width: 6px;
    height: 6px;
  }
  .feature h1 {
    font-size: 29px;
    letter-spacing: -1px;
    margin: 22px 0 19px;
    line-height: 1.31;
  }
  .intro {
    font-size: 14px;
    line-height: 1.75;
    max-width: 20em;
  }
  .read {
    font-size: 14px;
    margin-top: 15px;
    gap: 13px;
  }
  .section-bar {
    margin-top: 26px;
    padding-bottom: 10px;
    margin-bottom: 0;
  }
  .section-bar h2 {
    font-size: 20px;
  }
  .search {
    border: 0;
    width: auto;
    font-size: 14px;
    padding: 6px 0;
  }
  .entry {
    grid-template-columns: 1fr auto;
    gap: 5px 16px;
    padding: 16px 0 17px;
  }
  .entry time {
    font-size: 12px;
  }
  .entry > span {
    grid-column: 2;
    grid-row: 1;
    font-size: 13px;
  }
  .entry > div {
    grid-column: 1/-1;
    grid-row: 2;
  }
  .entry strong {
    font-size: 18px;
  }
  .entry p {
    font-size: 14px;
    line-height: 1.55;
    margin-top: 4px;
  }
  .rest {
    font-size: 14px;
    padding-top: 16px;
  }
}

.section-bar {
  scroll-margin-top: 80px;
}
.entry p {
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
}
.note {
  display: block;
}
.arrow {
  display: inline-block;
}
details[open] .arrow {
  transform: rotate(90deg);
}
summary::-webkit-details-marker {
  display: none;
}
ol {
  padding: 12px 0 12px 24px;
  font-size: 14px;
  line-height: 2;
  color: var(--blue);
}
.pager,
#filters,
.tools {
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--blue);
  font-size: 14px;
}
.pager {
  justify-content: space-between;
  padding: 16px 0;
  border-bottom: 1px solid var(--edge);
}
.pager button,
#filters button {
  min-height: 36px;
}
#filters {
  flex-wrap: wrap;
  padding: 12px 0;
  border-bottom: 1px solid var(--edge);
}
select {
  border: 1px solid var(--edge);
  padding: 6px;
  background: var(--paper);
  max-width: 42%;
}
.tools {
  gap: 0;
  border: 1px solid var(--edge);
  width: min(225px, 63%);
}
.tools:focus-within {
  outline: 2px solid var(--link);
}
.search {
  border: 0;
  min-width: 0;
  flex: 1;
}
.search input {
  width: 100%;
  outline: none;
}
.search input::placeholder {
  color: var(--muted);
  opacity: 1;
}
.filter {
  padding: 9px;
  color: var(--muted);
}
.filter .icon {
  width: 17px;
  height: 17px;
}
@media (min-width: 901px) and (max-width: 1190px) {
  main {
    width: calc(100% - 64px);
    gap: 28px;
    grid-template-columns: minmax(0, 1fr) 268px;
  }
  .feature h1 {
    font-size: 3.7vw;
  }
  .feature {
    padding: 30px;
  }
  .intro {
    max-width: 60%;
  }
  .feature :deep(.ink-reveal__bg) {
    background-size: 68% auto;
  }
  .profile {
    padding: 19px 15px;
  }
  .entry {
    grid-template-columns: 87px minmax(0, 1fr) 55px;
    gap: 12px;
  }
}
@media (max-width: 900px) {
  main {
    width: calc(100% - 36px);
  }
  .feature :deep(.ink-reveal__bg) {
    background-size: 72% auto;
    background-position: 111% -2% !important;
  }
  .search input:focus {
    font-size: 16px;
  }
  .tools:focus-within {
    width: min(188px, 62%);
  }
  .tools {
    border: none;
    width: 124px;
  }
  .filter {
    padding: 10px 0 10px 10px;
  }
  .entry p {
    -webkit-line-clamp: 2;
  }
  aside {
    margin-top: 28px;
  }
}
@media (max-width: 360px) {
  .feature h1 {
    font-size: 25px;
  }
  .feature {
    padding: 20px 15px;
  }
  .section-bar {
    gap: 4px;
  }
}
</style>
