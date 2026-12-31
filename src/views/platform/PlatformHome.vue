<template>
  <div class="platform-home">
    <section id="intro" class="welcome" aria-labelledby="welcome-title">
      <div class="welcome-inner">
        <div class="letter">
          <p class="byline">
            <img width="44" height="44" :src="imgUrl(siteProfile.avatar)" alt="">
            嗨，我是 {{ siteProfile.name }}
          </p>
          <h1 id="welcome-title">来坐<span>一会儿<svg viewBox="0 0 176 14" aria-hidden="true">
            <path d="M2 10 Q62 1 136 5 Q157 5 174 8 M54 12 Q94 7 145 10" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="3.5"/>
          </svg></span>吧。</h1>
          <p class="intro-text">我在这里写代码，收藏喜欢的画，<br>偶尔把一首原声听上几十遍。</p>
          <div class="actions">
            <router-link class="action" to="/app/pomo">
              进自习室
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18 18 6M6 6h12v12"/></svg>
            </router-link>
            <a href="#guestboard" @click.prevent="visitGuestbook">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 21h8M3 21l4.3-1.1L20 7.2a3 3 0 0 0-4.2-4.2L3.1 15.7 2 21zM14 5l4 4"/></svg>
              给我留言
            </a>
          </div>
        </div>
        <figure class="postcard">
          <img :src="desk" width="1280" height="720" fetchpriority="high" alt="傍晚的窗边，两个人并肩写字、敲代码">
          <figcaption>窗边还有个座位。<span aria-hidden="true">✳</span></figcaption>
        </figure>
      </div>
    </section>

    <PlatformHomeShelf />

    <div class="more">
      <section id="guestboard" ref="guestbook" tabindex="-1" aria-labelledby="guest-title">
        <h2 id="guest-title">留言板</h2>
        <p v-if="!qaBoard && !qaFailed">正在查看留言板…</p>
        <p v-else-if="qaBoard && !qaBoard.submit_enabled">留言板暂时关闭，稍后再来看看。</p>
        <p v-else-if="qaBoard?.require_login && !token">留言前请先 <router-link to="/app/login">登录 →</router-link></p>
        <form v-else-if="qaBoard" @submit.prevent="submitQa">
          <textarea ref="message" v-model="qaContent" :disabled="sending" maxlength="500" rows="3" required
            aria-label="留言内容" placeholder="想聊点什么？" />
          <div class="form-row">
            <input v-model="qaName" maxlength="50" placeholder="昵称（可选）" aria-label="昵称">
            <button class="action" :disabled="sending">{{ sending ? '发送中…' : '发送留言' }}</button>
          </div>
        </form>
        <p v-if="qaNotice" role="status">{{ qaNotice }}</p>
        <p v-if="qaFailed">留言暂时加载失败。<button type="button" @click="loadQa">重新加载</button></p>
        <ul v-else class="messages">
          <li v-for="m in visibleMessages" :key="m.id">
            <strong>{{ m.name || '访客' }}</strong><time>{{ formatDate(m.created_at) }}</time>
            <p>{{ m.content }}</p>
          </li>
        </ul>
        <button v-if="qaList.length > 3" type="button" class="expand" :aria-expanded="showAll" @click="showAll = !showAll">
          {{ showAll ? '收起留言 ↑' : '更多留言 ↓' }}
        </button>
      </section>
      <div class="notebook">
        <section id="posts">
          <h2>{{ showingNotes ? '最新笔记' : '最新文章' }}</h2>
          <p v-if="postsLoading">加载中…</p>
          <ul v-else-if="recentPosts.length">
            <li v-for="post in recentPosts" :key="post.id">
              <router-link :to="post.url">{{ post.title }}</router-link>
              <time>{{ formatDate(post.date) }}</time>
            </li>
          </ul>
          <p v-else>这里暂时没有新文章，<router-link to="/">去读技术笔记 →</router-link></p>
        </section>
        <section id="workbench">
          <h2>{{ profile?.nickname ? profile.nickname + ' 的工作台' : '工作台' }}</h2>
          <p v-if="stats">今天专注了 {{ stats.today_minutes }} 分钟，共 {{ stats.today_sessions }} 次。本周累计 {{ stats.week_minutes }} 分钟。</p>
          <div class="links">
            <router-link v-if="token" to="/app/me">个人中心</router-link>
            <router-link v-else to="/app/register">注册账号</router-link>
            <router-link :to="token ? '/app/posts/new' : '/app/login'">写文章</router-link>
            <router-link to="/app/pomo">自习室</router-link>
            <button type="button" @click="guide.open()">新手指引</button>
          </div>
        </section>
        <section id="links">
          <h2>关于小站</h2>
          <p>从 {{ platformLaunchDate.replaceAll('-', '.') }} 开始，小站已运行 {{ siteDays }} 天。</p>
          <div class="links">
            <router-link to="/about">关于我和贴纸墙 ↗</router-link>
            <router-link to="/changelog">更新日志 ↗</router-link>
          </div>
        </section>
      </div>
    </div>
    <PlatformOnboarding ref="guide" />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import PlatformHomeShelf from '../../components/PlatformHomeShelf.vue'
import PlatformOnboarding from '../../components/PlatformOnboarding.vue'
import { usePageMeta } from '../../composables/usePageMeta'
import { ensurePostsCatalogLoaded, getPostsSorted, postUrl } from '../../data/posts'
import { platformLaunchDate } from '../../data/platformBaGallery.js'
import { imgUrl, profile as siteProfile } from '../../data/profile.js'
import {
  createQaMessage, fetchPomodoroStats, fetchPosts, fetchProfile,
  fetchQaBoardStatus, fetchQaMessages, getPlatformToken,
} from '../../api/platform.js'

const desk = imgUrl('img/pomo-programming-poster.webp')
usePageMeta({
  title: '主站',
  description: '来 Cyinc 的小站坐一会儿。一起自习，听原声，看插画，给我留句话。',
  image: desk,
})

const route = useRoute()
const guide = ref(null)
const token = getPlatformToken()
const profile = ref(null)
const stats = ref(null)
const siteDays = Math.max(0, Math.floor((Date.now() - Date.parse(platformLaunchDate)) / 86400000))
const guestbook = ref(null)
const message = ref(null)
const qaName = ref('')
const qaContent = ref('')
const qaList = ref([])
const qaBoard = ref(null)
const qaNotice = ref('')
const qaFailed = ref(false)
const sending = ref(false)
const showAll = ref(false)
const visibleMessages = computed(() => showAll.value ? qaList.value : qaList.value.slice(0, 3))
const recentPosts = ref([])
const showingNotes = ref(false)
const postsLoading = ref(true)

function formatDate(iso) {
  return iso ? new Date(iso).toLocaleDateString('zh-CN') : ''
}

function visitGuestbook() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  guestbook.value.scrollIntoView({ behavior: reduce ? 'instant' : 'smooth', block: 'start' })
  const target = message.value || guestbook.value
  target.focus({ preventScroll: true })
}

async function loadQa() {
  qaFailed.value = false
  try {
    const [status, messages] = await Promise.all([fetchQaBoardStatus(), fetchQaMessages(20)])
    qaBoard.value = status.data
    qaList.value = Array.isArray(messages.data) ? messages.data : []
  } catch {
    qaFailed.value = true
  }
}

async function submitQa() {
  if (sending.value) return
  const content = qaContent.value.trim()
  if (!content) {
    qaNotice.value = '写点什么再发送吧。'
    return
  }
  sending.value = true
  qaNotice.value = ''
  try {
    await createQaMessage({ name: qaName.value.trim() || null, content })
    qaContent.value = ''
    qaNotice.value = '留言已发送，谢谢你！'
    await loadQa()
  } catch (e) {
    qaNotice.value = e.message || '发送失败，稍后再试。'
  } finally {
    sending.value = false
  }
}

async function loadPosts() {
  const result = await fetchPosts(1, 3).catch(() => null)
  const items = result?.data?.items
  if (items?.length) {
    recentPosts.value = items.map(post => ({
      id: post.id, title: post.title, date: post.published_at || post.created_at,
      url: '/app/posts/' + post.id,
    }))
  } else {
    await ensurePostsCatalogLoaded()
    recentPosts.value = getPostsSorted().slice(0, 3).map(post => ({
      id: post.id, title: post.title, date: post.date, url: postUrl(post.id),
    }))
    showingNotes.value = true
  }
  postsLoading.value = false
}

onMounted(() => {
  if (route.hash === '#guestboard') visitGuestbook()
  else if (route.hash) document.getElementById(route.hash.slice(1))?.scrollIntoView()
  loadQa()
  loadPosts()
  if (token) {
    fetchProfile().then(json => { profile.value = json.data }).catch(() => {})
    fetchPomodoroStats().then(json => { stats.value = json.data }).catch(() => {})
  }
})
</script>

<style scoped>
:global(body:has(.platform-home dialog[open])) { overflow: hidden; }
.platform-home {
  --body-size: clamp(1rem, 1.65vw, 1.25rem);
  font-size: var(--body-size);
  line-height: 1.45;
  color: var(--ink);
}
.platform-home :where(a, button) { font: inherit; border: 0; background: none; color: inherit; text-decoration: none; }
.platform-home :where(a, button):hover { color: var(--accent); }
.welcome { background: radial-gradient(color-mix(in srgb, var(--muted-ink) 14%, transparent) .7px, transparent .8px) 0 0 / 13px 13px; }
.welcome-inner, .more {
  width: var(--home-width);
  margin: 0 auto;
  display: grid;
}
.welcome-inner { grid-template-columns: 46% 54%; align-items: center; padding: clamp(38px, 3.7vw, 52px) min(1.4vw, 19px) clamp(38px, 3.6vw, 52px) min(1vw, 14px); }
.byline, .actions, .actions a, figcaption, .links, .form-row { display: flex; align-items: center; }
.byline { gap: .7em; }
.byline img { width: 2.3em; height: 2.3em; border-radius: 50%; object-fit: cover; }
.letter h1 { font-size: min(5vw, 4.1rem); line-height: 1.23; margin: .24em 0 .35em; letter-spacing: .012em; white-space: nowrap; }
.letter h1 span { position: relative; }
.letter h1 svg { position: absolute; left: 0; bottom: -.15em; width: 101%; color: #f27222; }
.intro-text { color: var(--muted-ink); font-size: 1.03em; line-height: 1.8; }
.actions { margin-top: min(2.2vw, 30px); gap: min(2.3vw, 33px); }
.actions a { gap: .48em; min-height: 44px; }
.actions svg { width: 1.08em; height: 1.08em; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.platform-home .action {
  font-weight: 600; color: var(--on-accent); background: var(--accent);
  padding: .67em 1.22em; gap: .85em; border-radius: 5px; line-height: 1.25;
}
.platform-home .action:hover { background: var(--ink); color: var(--paper); }
.postcard {
  position: relative; padding: min(.85vw, 12px) min(.85vw, 12px) 0;
  transform: rotate(-2.4deg); background: var(--photo); border: 1px solid var(--rule);
  box-shadow: 0 2px 2px #37251618, 1px 8px 12px #37251612;
}
.postcard::before {
  content: ''; position: absolute; top: -7%; left: 37%; width: 26%; height: 9%;
  transform: rotate(6deg);
  background: repeating-linear-gradient(100deg, #dcba764a 0 2px, transparent 2px 5px), #e6c68cbd;
  clip-path: polygon(0 0,100% 0,99% 15%,100% 43%,99% 70%,100% 100%,0 100%,1% 75%,0 50%,1% 20%);
}
.postcard img { display: block; width: 100%; height: auto; aspect-ratio: 1.91; object-fit: cover; object-position: center 45%; }
figcaption { justify-content: space-between; padding: 0 .65em; height: clamp(32px, 3.6vw, 48px); color: var(--muted-ink); font-size: .94em; }
figcaption span { color: #f27222; font-size: 1.6em; }
.more { grid-template-columns: minmax(0, 1.28fr) minmax(0, 1fr); gap: min(3.7vw, 50px); padding: 2em 0 3.5em; border-top: 1px solid var(--rule); font-size: clamp(1rem, 1.4vw, 1.1rem); }
.more section { scroll-margin-top: 2rem; overflow-wrap: anywhere; }
.more h2 { font-size: calc(var(--body-size) * 1.42); margin-bottom: .8em; }
.more a, .more button:not(.action) { color: var(--accent); }
.more a:hover, .more button:not(.action):hover { text-decoration: underline; }
.more ul { list-style: none; }
.more li { display: flex; flex-wrap: wrap; gap: .35em; justify-content: space-between; align-items: baseline; padding: 1em 0; border-bottom: 1px solid var(--rule); }
.more li:first-child { padding-top: 0; }
.more time { color: var(--muted-ink); font: .8em var(--mono); }
.more p { color: var(--muted-ink); line-height: 1.8; }
.messages, .expand, .links { margin-top: 1em; }
.messages li p { width: 100%; white-space: pre-wrap; }
.notebook section + section { margin-top: 2em; }
.links { flex-wrap: wrap; gap: .6em 1.5em; }
.form-row { gap: .75em; margin: .5em 0; }
.more input, .more textarea { padding: .72em 1em; border: 1px solid var(--rule); background: var(--photo); color: var(--ink); border-radius: 5px; font: inherit; }
.more input { flex: 1; min-width: 0; }
.more textarea { display: block; width: 100%; resize: vertical; }
@media (max-width: 700px) {
  .welcome-inner, .more { grid-template-columns: minmax(0, 1fr); }
  .welcome-inner { padding: 6.2vw 1vw 6.6vw; gap: 5.7vw; }
  .byline img { width: 31px; height: 31px; }
  .letter h1 { font-size: min(9.55vw, 3rem); margin: 2.45vw 0 3.4vw; }
  .intro-text { font-size: 1rem; line-height: 1.62; }
  .actions { gap: 5.5vw; margin-top: 4vw; }
  .postcard { margin: 0 1.1vw; padding: 1.65vw 1.65vw 0; transform: rotate(-1.8deg); }
  .postcard img { aspect-ratio: 2.26; object-position: center 36%; }
  .postcard figcaption { font-size: 14px; }
  .more { gap: 2.25em; }
  .more h2 { font-size: 1.32rem; }
}
</style>
