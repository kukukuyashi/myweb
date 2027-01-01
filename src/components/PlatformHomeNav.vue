<template>
  <header ref="header" class="home-bar" @keydown.esc="dismiss" @focusout="onFocusOut">
    <div class="bar-inner">
      <router-link to="/app" class="wordmark" aria-label="CYINC 主页">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <rect x="1" y="1" width="18" height="18"/><path d="M5 10h10M10 5v10"/>
        </svg>CYINC
      </router-link>
      <nav id="home-nav" aria-label="主站导航" :class="{ expanded: panel === 'menu' }" @click="panel = ''">
        <router-link v-for="link in links" :key="link.to" :to="link.to"
          :class="{ selected: link.to === '/app/arcade' && route.path.startsWith('/app/arcade/') }">{{ link.label }}</router-link>
        <router-link v-if="signedIn" to="/app/chat">聊天室</router-link>
        <router-link v-else class="mobile-only" to="/app/register">注册</router-link>
        <router-link class="mobile-only" :to="signedIn ? '/app/me' : '/app/login'">
          {{ signedIn ? '个人中心' : '登录' }} <span v-if="unread" class="badge">{{ badge }}</span>
        </router-link>
        <button class="mobile-only" type="button" @click.stop="toggle('appearance', $event)">外观设置</button>
      </nav>
      <div class="utilities">
        <button v-if="showPlayer" type="button" aria-label="播放控制" :aria-expanded="panel === 'player'"
          @click="toggle('player', $event)">♫</button>
        <router-link to="/" class="blog">技术博客 ↗</router-link>
        <router-link class="desktop-only" :to="signedIn ? '/app/me' : '/app/login'">
          {{ signedIn ? '个人中心' : '登录' }} <span v-if="unread" class="badge">{{ badge }}</span>
        </router-link>
        <button type="button" class="desktop-only" aria-label="外观设置" aria-controls="home-settings"
          :aria-expanded="panel === 'appearance'" @click="toggle('appearance', $event)">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 6h4m4 0h12M2 12h13m4 0h3M2 18h6m4 0h10"/><circle cx="8" cy="6" r="2"/><circle cx="17" cy="12" r="2"/><circle cx="10" cy="18" r="2"/></svg>
        </button>
        <button ref="menuToggle" type="button" class="mobile-only" aria-controls="home-nav"
          :aria-label="panel ? '关闭菜单' : '展开菜单'" :aria-expanded="!!panel"
          @click="panel ? dismiss() : toggle('menu', $event)">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="panel ? 'M5 5l14 14M5 19L19 5' : 'M3 6h18M3 12h18M3 18h18'"/></svg>
        </button>
      </div>
      <div v-if="panel === 'player'" class="settings player">
        <SidebarMusicPanel @navigate="dismiss" />
      </div>
      <section v-if="panel === 'appearance'" id="home-settings" class="settings" aria-label="外观设置">
        <div class="themes">
          <button v-for="item in themes" :key="item.key" type="button" :aria-pressed="mode === item.key" @click="setMode(item.key)">
            {{ item.label }}
          </button>
        </div>
        <p>音乐室、游戏厅等内页背景</p>
        <PlatformBackdropControls />
      </section>
    </div>
  </header>
</template>

<script setup>
import { computed, ref, onMounted, onUnmounted, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { useMusicStore } from '../store'
import SidebarMusicPanel from './SidebarMusicPanel.vue'
import PlatformBackdropControls from './PlatformBackdropControls.vue'
import { applyTheme, initTheme } from '../utils/theme'

const props = defineProps({ signedIn: Boolean, unread: { type: Number, default: 0 } })
const route = useRoute()
const music = useMusicStore()
const showPlayer = computed(() => music.currentSong && !['PlatformHome', 'PlatformMusic'].includes(route.name))
const badge = computed(() => props.unread > 99 ? '99+' : props.unread)
const links = [
  { to: '/app', label: '主页' },
  { to: '/app/pomo', label: '自习室' },
  { to: '/app/music', label: '音乐室' },
  { to: '/app/arcade', label: '游戏厅' },
  { to: '/app/links', label: '友链' },
]
const themes = [
  { key: 'auto', label: '跟随系统' },
  { key: 'light', label: '浅色' },
  { key: 'dark', label: '深色' },
]
const mode = ref(localStorage.getItem('theme') || 'auto')
const panel = ref('')
const header = ref(null)
const menuToggle = ref(null)
const preference = window.matchMedia('(prefers-color-scheme: dark)')
let opener

function setMode(key) {
  mode.value = key
  if (key === 'auto') {
    localStorage.removeItem('theme')
    initTheme()
  } else applyTheme(key === 'dark')
}

function syncMode() {
  if (mode.value === 'auto') initTheme()
}

async function toggle(name, event) {
  if (panel.value === name) return dismiss()
  opener = panel.value === 'menu' ? menuToggle.value : event.currentTarget
  panel.value = name
  await nextTick()
  const first = { menu: 'nav a', appearance: '.themes button[aria-pressed="true"]', player: '.player a' }
  header.value?.querySelector(first[name])?.focus({ preventScroll: true })
}

function dismiss() {
  if (!panel.value) return
  panel.value = ''
  opener?.focus({ preventScroll: true })
}
function onFocusOut(event) {
  if (event.relatedTarget && !header.value?.contains(event.relatedTarget)) panel.value = ''
}
function outside(event) {
  if (!header.value?.contains(event.target)) panel.value = ''
}
onMounted(() => {
  document.addEventListener('pointerdown', outside)
  preference.addEventListener('change', syncMode)
})
onUnmounted(() => {
  document.removeEventListener('pointerdown', outside)
  preference.removeEventListener('change', syncMode)
})
</script>

<style scoped>
.home-bar { position: relative; z-index: 5; background: #1d1c1c; color: #fffaf2; }
.bar-inner, nav, .utilities, .home-bar a, .home-bar button { display: flex; align-items: center; }
.bar-inner { position: relative; width: var(--home-width); height: clamp(56px, 5.6vw, 68px); margin: auto; gap: clamp(1.8rem, 5.7vw, 5rem); font-size: clamp(1rem, 1.56vw, 1.15rem); }
.home-bar a, .home-bar button { font: inherit; color: inherit; text-decoration: none; background: none; border: 0; white-space: nowrap; min-height: 44px; }
.home-bar .wordmark { gap: .5em; font: bold 1.32em/1 var(--mono); }
.wordmark svg { color: #f27222; }
.home-bar button svg { width: 1.16em; height: 1.16em; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; fill: none; }
nav, .utilities { gap: clamp(1rem, 2.65vw, 2.25rem); height: 100%; }
nav a { height: 100%; position: relative; }
.utilities { margin-left: auto; gap: clamp(1rem, 2.25vw, 2rem); }
.blog::after { content: ''; margin-left: 2vw; border-right: 1px solid #77706a; height: 1em; }
.home-bar a:hover, .home-bar button:hover, .home-bar nav :is([aria-current], .selected), .utilities [aria-current] { color: #ffac70; }
nav :is([aria-current], .selected)::after { content: ''; position: absolute; inset: auto 0 0; height: 3px; background: #f27222; }
.badge { background: #c04407; color: #fff; margin-left: .25em; border-radius: 10px; padding: .1em .3em; font-size: .8em; }
.settings { position: absolute; top: 100%; right: 0; width: min(19rem, 100%); max-height: calc(100dvh - 70px); overflow: auto; padding: 1.2rem; z-index: 3; background: var(--photo); color: var(--ink); border: 1px solid var(--rule); box-shadow: 0 9px 24px #10101220; }
.themes { display: flex; gap: .5em; font-size: 1rem; }
.themes button { flex: 1; padding: 0 .5em; justify-content: center; }
.themes button[aria-pressed=true], .themes button:hover { background: var(--ink); color: var(--paper); }
.settings p { margin: 1em 0; font-size: .96rem; color: var(--muted-ink); }
.settings :deep(.sidebar-switch), .settings :deep(.sidebar-slider-label) { font: 1rem var(--sans); color: var(--ink); }
.settings :deep(.sidebar-slider) { gap: .6rem; padding-bottom: .7rem; }
.home-bar .mobile-only { display: none; }
.player :deep(.sidebar-music) { border: 0; padding: 0; background: transparent; }
@media (max-width: 1040px) {
  .bar-inner { gap: .6rem; height: 54px; }
  nav, .home-bar .desktop-only, .blog::after, nav :is([aria-current], .selected)::after { display: none; }
  .home-bar .mobile-only { display: flex; }
  .utilities { gap: 1rem; }
  .utilities .mobile-only { width: 44px; justify-content: center; }
  nav.expanded { max-height: calc(100dvh - 54px); overflow-y: auto; position: absolute; inset: 100% 0 auto; display: grid; grid-template-columns: 1fr 1fr; height: auto; background: #1d1c1c; padding: .6rem 1rem 1rem; gap: .2rem 1rem; box-shadow: 0 9px 24px #10101233; }
  nav.expanded a, nav.expanded button { justify-content: center; }
}
</style>
