<template>
  <div class="shelf">
    <section id="archive" aria-labelledby="gallery-title">
      <div class="heading">
        <h2 id="gallery-title">喜欢的画</h2>
        <button v-if="gallery.length > 3" type="button" @click="nextGroup">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m18 3 4 4-4 4M2 18h2C11 18 11 7 18 7h4M2 6h2q3 0 5 3m5 6q2 3 5 3h3m-4-4 4 4-4 4"/></svg>
          换一组
        </button>
      </div>
      <div class="strip" aria-live="polite">
        <button v-for="{ item, index } in visible" :key="index + item.path" type="button"
          :aria-label="'查看' + (item.label || '插画 ' + (index + 1))" @click="showArtwork(index)">
          <img :src="thumbUrl(item.path)" alt="" :style="{ objectPosition: item.position }" @error="onThumbError($event, item.path)">
        </button>
      </div>
      <dialog ref="viewer" aria-label="插画预览" @click.self="viewer.close()"
        @keydown.left.prevent="stepArt(-1)" @keydown.right.prevent="stepArt(1)">
        <button type="button" class="close" aria-label="关闭预览" autofocus @click="viewer.close()">✕</button>
        <button type="button" class="previous" aria-label="上一张" @click="stepArt(-1)">←</button>
        <figure v-if="active">
          <img :key="active.path" :src="imgUrl(active.path)" :alt="active.label || '收藏插画'">
          <figcaption aria-live="polite">{{ active.label }}　{{ current + 1 }} / {{ gallery.length }}</figcaption>
        </figure>
        <button type="button" class="next" aria-label="下一张" @click="stepArt(1)">→</button>
      </dialog>
    </section>
    <section aria-labelledby="listening-title">
      <div class="heading">
        <h2 id="listening-title">{{ music.isPlaying ? '正在播放' : '最近在听' }}</h2>
        <router-link to="/app/music">音乐室 ↗</router-link>
      </div>
      <div class="track">
        <button type="button" class="vinyl" :aria-label="music.isPlaying ? '暂停播放' : '播放 ' + title" @click="togglePlayback">
          <img :key="cover.path" :src="thumbUrl(cover.path)" alt="" @error="onThumbError($event, cover.path)">
          <svg v-if="music.isPlaying" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6v12M16 6v12"/></svg>
          <svg v-else viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>
        </button>
        <div class="song">
          <div aria-live="polite">
            <strong>{{ title }}</strong>
            <p>{{ source }}</p>
          </div>
          <div class="skip">
            <button type="button" aria-label="上一首" @click="choose(-1)">←</button>
            <span>{{ position }}</span>
            <button type="button" aria-label="下一首" @click="choose(1)">→</button>
          </div>
          <p v-if="failed" role="status">暂时无法播放，请稍后再试。</p>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { fetchSitePage } from '../api/sitePages'
import { platformBaStrip, platformHeroInk } from '../data/platformBaGallery'
import { imgUrl } from '../data/profile'
import { thumbUrl, onThumbError } from '../utils/thumbs'
import { useMusicStore } from '../store'
import { musicTracks } from '../data/musicTracks'
import { pausePlayback, playCurrentTrack, playTrackAtIndex } from '../composables/useMusicPlayback'

// 默认首组按画面构图选取。管理台配置了图集时，沿用站长设置的顺序。
const covers = [
  platformBaStrip.find(item => item.label === '爱莉'),
  { path: platformHeroInk, label: '妃咲', position: '71% 50%' },
  { ...platformBaStrip.find(item => item.label === '伊蕾娜'), position: '50% 14%' },
].filter(item => item?.path)
const gallery = ref([...covers, ...platformBaStrip.filter(item => !covers.some(cover => cover.path === item.path))])
const start = ref(0)
const viewer = ref(null)
const current = ref(-1)
const active = computed(() => gallery.value[current.value])
const visible = computed(() => Array.from({ length: Math.min(3, gallery.value.length) }, (_, offset) => {
  const index = (start.value + offset) % gallery.value.length
  return { index, item: gallery.value[index] }
}))

function nextGroup() {
  start.value = (start.value + 3) % gallery.value.length
}
function showArtwork(index) {
  current.value = index
  viewer.value.showModal()
}
function stepArt(delta) {
  const count = gallery.value.length
  current.value = (current.value + delta + count) % count
}

onMounted(async () => {
  try {
    const items = (await fetchSitePage('platform_home'))?.content?.baStrip
    if (!Array.isArray(items)) return
    const clean = items.filter(item => item?.path).map(item => ({
      path: String(item.path), label: String(item.label || ''),
    }))
    if (clean.length && !viewer.value?.open) {
      gallery.value = clean
      start.value = 0
    }
  } catch {
    // 配置不可用时保留内置插画。
  }
})

const music = useMusicStore()
const picks = [0, 1, 3].filter(index => musicTracks[index])
const selected = ref(0)
const failed = ref(false)
let requestId = 0
const playingIndex = computed(() => music.currentSong ? music.currentIndex : -1)
const following = ref(Boolean(music.currentSong))
const index = computed(() => following.value ? playingIndex.value : picks[selected.value])
const title = computed(() => (following.value ? music.currentSong?.title : musicTracks[index.value]?.name)?.split(' ~ ')[0] || '音乐室')
const source = computed(() => musicTracks[index.value]?.source || '本地音乐')
const cover = computed(() => covers[selected.value % covers.length])
const position = computed(() => following.value && !picks.includes(index.value)
  ? (index.value >= 0 ? (index.value + 1) + ' / ' + music.playlist.length : '本地')
  : (selected.value + 1) + ' / ' + picks.length)

watch(() => music.currentSong, song => {
  following.value = !!song
  const pick = picks.indexOf(playingIndex.value)
  if (pick >= 0) selected.value = pick
}, { immediate: true })

async function play(indexToPlay) {
  const id = ++requestId
  failed.value = false
  const ok = indexToPlay === playingIndex.value ? await playCurrentTrack() : await playTrackAtIndex(indexToPlay)
  if (requestId === id && !music.isPlaying && index.value === indexToPlay && !ok) failed.value = true
}
function togglePlayback() {
  if (music.isPlaying) {
    requestId++
    pausePlayback()
    return
  }
  following.value = !!music.currentSong && index.value === playingIndex.value
  play(index.value)
}
function choose(delta) {
  failed.value = false
  if (following.value && !picks.includes(index.value) && music.playlist.length) {
    const target = (Math.max(0, index.value) + delta + music.playlist.length) % music.playlist.length
    play(target)
    return
  }
  selected.value = (selected.value + delta + picks.length) % picks.length
  following.value = false
  if (music.isPlaying) play(index.value)
}
</script>

<style scoped>
.shelf {
  width: var(--home-width);
  display: grid;
  grid-template-columns: minmax(0, 1.28fr) minmax(0, 1fr);
  gap: min(3.7vw, 50px);
  margin: 0 auto;
  padding: min(2.25vw, 32px) 0 min(3.2vw, 44px);
  border-top: 1px solid var(--rule);
}
.shelf button, .shelf a { background: transparent; color: inherit; font: inherit; border: 0; text-decoration: none; }
.heading, .heading button, .track, .skip { display: flex; align-items: center; }
.heading { justify-content: space-between; margin-bottom: min(1.45vw, 21px); }
.heading h2 { font-size: 1.42em; line-height: 1.4; }
.heading button, .heading a { font-size: .9em; color: var(--muted-ink); gap: .48em; min-height: 36px; display: inline-flex; align-items: center; }
.heading svg { height: 1.08em; width: 1.08em; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.heading a:hover, .heading button:hover, .skip button:hover { color: var(--accent); }
.strip { display: grid; grid-template-columns: repeat(3, 1fr); gap: min(1.1vw, 16px); }
.strip button { overflow: hidden; height: clamp(105px, 12.3vw, 165px); border-radius: 5px; }
.strip img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 24%; display: block; }
.strip button:hover { outline: 2px solid var(--accent); outline-offset: 2px; }
.track { gap: min(1.9vw, 26px); min-height: clamp(105px, 12.3vw, 165px); }
.shelf .vinyl {
  display: grid; place-items: center; position: relative; width: clamp(85px, 11.6vw, 150px);
  flex-shrink: 0; aspect-ratio: 1; border-radius: 50%;
  background: conic-gradient(#fff0,#fff3 13%,#fff0 22% 54%,#fff3 66%,#fff0 74%), repeating-radial-gradient(#252427 0 2px,#151416 2px 3px);
  box-shadow: 1px 3px 4px #14141535;
}
.vinyl img { position: absolute; width: 52%; height: 52%; object-fit: cover; object-position: center 12%; border-radius: 50%; border: 2px solid #dfc6a7; }
.vinyl svg { position: relative; width: 26%; background: #181516bb; border-radius: 50%; padding: 4%; fill: #fff; stroke: #fff; stroke-width: 3; }
.vinyl:hover svg { background: #b9470c; }
.song { min-width: 0; overflow-wrap: anywhere; }
.song strong { display: block; font-size: 1.1em; line-height: 1.28; }
.song p { color: var(--muted-ink); font-size: .85em; margin-top: .35em; }
.skip { margin-left: -.7em; gap: .35em; }
.skip button { width: 44px; height: 44px; font-size: 1.12em; }
.skip span { font: .78em var(--mono); color: var(--muted-ink); }
dialog { position: fixed; margin: auto; inset: 0; padding: 0; border: 0; background: transparent; color: white; width: 100%; max-width: 100%; height: 100%; max-height: 100%; }
dialog::backdrop { background: #101013ea; }
dialog[open] { display: grid; place-items: center; }
dialog figure { text-align: center; }
dialog img { display: block; max-width: 95vw; max-height: 82dvh; margin: auto; object-fit: contain; }
dialog figcaption { margin-top: .7em; }
.shelf dialog button { position: absolute; width: 46px; height: 46px; color: #fff; background: #161719aa; border-radius: 50%; font-size: 1.35em; }
.close { top: 1rem; right: 1rem; }
.previous { left: 1rem; }
.next { right: 1rem; }

@media (max-width: 700px) {
  .shelf { grid-template-columns: minmax(0, 1fr); gap: 4vw; padding: 3.6vw 0 5.7vw; }
  .heading { margin-bottom: 1.6vw; }
  .heading h2 { font-size: 1.32rem; }
  .heading button, .heading a { min-height: 44px; }
  .strip { gap: 2.4vw; }
  .strip button { height: 25vw; }
  .track { gap: 5.8vw; min-height: 0; }
  .shelf .vinyl { width: min(23vw, 108px); }
  .skip { gap: .55em; }
}
</style>
