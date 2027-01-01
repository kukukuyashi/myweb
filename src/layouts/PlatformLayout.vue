<template>
  <div class="platform-layout" :class="{ 'platform-interior': !isHome }" :style="paperStyle">
    <PlatformNav />
    <main class="platform-main">
      <router-view />
    </main>
    <footer class="platform-footer">
      <div class="platform-footer-inner">
        <span class="footer-coord">© {{ footerYear }} Cyinc</span>
        <p class="footer-line">
          <router-link to="/">技术博客</router-link> · <router-link to="/app">回到主页</router-link>
        </p>
        <p class="footer-beian">
          <a
            href="https://beian.miit.gov.cn/"
            target="_blank"
            rel="noopener noreferrer"
          >桂ICP备2026014828号-1</a>
        </p>
      </div>
    </footer>
  </div>
</template>

<script setup>
import '../styles/fonts/xiaolai/faces.css'
import '../styles/platform-rooms.css'
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import PlatformNav from '../components/PlatformNav.vue'
import { useForumBackdrop } from '../composables/useForumBackdrop.js'
import { PLATFORM_POST_INK_IMAGE } from '../data/inkTheme.js'
import { imgUrl } from '../data/profile.js'

const route = useRoute()
const footerYear = new Date().getFullYear()
const isHome = computed(() => route.name === 'PlatformHome')
const { blur, dark, cardOpacity, bgHidden, cardSolid } = useForumBackdrop()
const paperStyle = computed(() => isHome.value ? {} : {
  '--page-art': bgHidden.value ? 'none' : 'url("' + imgUrl(PLATFORM_POST_INK_IMAGE) + '")',
  '--page-blur': blur.value + 'px',
  '--page-shade': dark.value + '%',
  '--panel-opacity': cardSolid.value ? '100%' : cardOpacity.value + '%',
})
</script>

<style scoped>
.platform-layout {
  --paper: #f9f6ef;
  --ink: #211f1d;
  --muted-ink: #605d55;
  --rule: #d6d0c5;
  --photo: #fffefb;
  --accent: #b9470c;
  --on-accent: #fff;
  --home-width: min(89.6%, 1170px);
  background: var(--paper);
  color: var(--ink);
}
[data-theme="dark"] .platform-layout {
  --paper: #222224;
  --ink: #faf7f0;
  --muted-ink: #c6c1b9;
  --rule: #504f4b;
  --photo: #353436;
  --accent: #ff9d60;
  --on-accent: #231d1b;
}
.platform-layout {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100dvh;
}
.platform-main { flex: 1; isolation: isolate; }
.platform-footer { border-top: 1px solid var(--rule); color: var(--muted-ink); font-size: .92rem; }
.platform-footer-inner {
  margin: auto;
  width: var(--home-width);
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: .75rem 1.5rem;
  padding: 1.35rem 0 calc(1.35rem + var(--safe-bottom));
}
.platform-footer a { color: inherit; text-decoration: none; }
.platform-footer a:hover { color: var(--accent); }
.footer-beian { font-size: .8rem; }
@media (max-width: 650px) {
  .platform-footer-inner { justify-content: center; }
  .footer-beian { width: 100%; text-align: center; }
}
</style>
