<template>
  <header class="topbar" @keydown.esc="closeMenu">
    <div class="inner">
      <router-link to="/" class="brand" @click="menuOpen = false">
        <span class="mark" aria-hidden="true">+</span>CYINC.LOG
      </router-link>
      <nav id="journal-nav" aria-label="博客导航" :class="{ open: menuOpen }">
        <router-link
          v-for="link in links"
          :key="link.name"
          :to="{ name: link.name }"
          @mouseenter="onNavHover(link.name)"
          @click="menuOpen = false"
          >{{ link.text }}</router-link
        >
        <router-link class="mobile" to="/app" @click="menuOpen = false">主站</router-link>
      </nav>
      <button
        :aria-label="isDarkMode ? '切换至浅色模式' : '切换至深色模式'"
        @click="isDarkMode = toggleTheme()"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <g v-if="isDarkMode">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 1v4m0 14v4M1 12h4m14 0h4M4 4l3 3m10 10 3 3M4 20l3-3M17 7l3-3" />
          </g>
          <path v-else d="M21.6 14A9.7 9.7 0 1 1 10 2.4 8 8 0 0 0 21.6 14Z" />
        </svg>
      </button>
      <button
        ref="toggle"
        class="mobile"
        aria-label="菜单"
        aria-controls="journal-nav"
        :aria-expanded="menuOpen"
        @click="menuOpen = !menuOpen"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path :d="menuOpen ? 'M4 4l16 16M4 20 20 4' : 'M2 5H22M2 12H22M2 19H22'" />
        </svg>
      </button>
    </div>
    <div v-if="menuOpen" class="overlay mobile" @click="closeMenu"></div>
  </header>
</template>

<script setup>
import { ref } from 'vue'
import { onNavHover } from '../composables/useLinkPrefetch'
import { getInitialDarkState, toggleTheme } from '../utils/theme'

const links = [
  { name: 'Home', text: '笔记' },
  { name: 'Archive', text: '归档' },
  { name: 'Projects', text: '项目' },
  { name: 'FocusSpace', text: '自习室' },
  { name: 'About', text: '关于' },
]
const menuOpen = ref(false)
const toggle = ref(null)
const isDarkMode = ref(getInitialDarkState())
function closeMenu() {
  menuOpen.value = false
  toggle.value?.focus()
}
</script>

<!-- 所有博客页面共享此导航，字体样式随博客路由加载。 -->
<style src="../styles/fonts/xiaolai/faces.css"></style>

<style scoped>
.topbar {
  position: sticky;
  top: 0;
  z-index: 1001;
  background: #1a1a1a;
  color: white;
  padding-top: var(--safe-top);
}
.inner {
  width: min(1220px, calc(100% - 116px));
  margin: auto;
  height: var(--topbar-height);
  display: flex;
  align-items: center;
  gap: 26px;
}
a {
  color: inherit;
  text-decoration: none;
}
.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  font: 600 19px var(--mono);
  margin-right: auto;
  letter-spacing: 0.2px;
}
.mark {
  display: grid;
  place-items: center;
  border: 2px solid #f26a23;
  width: 18px;
  height: 18px;
  color: #f26a23;
  font: 18px/12px var(--mono);
}
nav {
  display: flex;
  align-items: stretch;
  height: 100%;
  gap: 37px;
  font-size: 15px;
}
nav a {
  display: grid;
  align-items: center;
  color: #d8d5d0;
}
nav a:hover,
nav a.router-link-active {
  color: #fff;
  box-shadow: inset 0 -3px #ea5b0a;
}
button {
  display: grid;
  place-items: center;
  cursor: pointer;
  color: inherit;
  background: none;
  border: none;
  width: 42px;
  height: 44px;
  margin-right: -11px;
}
button:hover {
  color: #ff9956;
}
svg {
  width: 20px;
  height: 20px;
  stroke: currentColor;
  fill: none;
  stroke-width: 1.65;
}
.mobile {
  display: none;
}
@media (max-width: 900px) {
  .inner {
    width: calc(100% - 36px);
    gap: 12px;
  }
  .brand {
    font-size: 16px;
    gap: 10px;
  }
  .mark {
    font-size: 15px;
    width: 16px;
    height: 16px;
  }
  nav {
    display: none;
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    height: auto;
    max-height: 70dvh;
    overflow-y: auto;
    background: #1a1a1a;
    z-index: 2;
  }
  nav a {
    min-height: 48px;
    padding: 0 18px;
  }
  .mobile,
  nav.open {
    display: grid;
    gap: 0;
  }
  .overlay {
    position: fixed;
    inset: calc(var(--topbar-height) + var(--safe-top)) 0 0;
    background: #0006;
  }
}
</style>
