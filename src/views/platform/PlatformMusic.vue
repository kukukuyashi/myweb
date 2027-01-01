<template>
  <PlatformPageShell title="音乐室" lead="写代码时常听的几张原声，挑一首陪你坐会儿。">
    <template #actions>
      <router-link class="study" to="/app/pomo">带着音乐去自习 ↗</router-link>
    </template>

    <div v-if="album" class="collection">
      <div class="turntable">
        <section class="player" aria-labelledby="record-title">
          <button class="record" type="button" :aria-label="running ? '暂停' : '播放选中曲目'" @click="play(chosen.index)">
            <img v-if="album.coverUrl && !missing.has(album.source)" :key="album.source"
              :src="album.coverUrl" alt="" @error="missing.add(album.source)">
            <img v-else :src="fallback" alt="">
          </button>
          <div class="record-info">
            <p>{{ running ? '正在播放' : '选自' }} · {{ album.source }}</p>
            <h2 id="record-title">{{ chosen.name }}</h2>
            <div class="controls">
              <button type="button" aria-label="上一首" :disabled="chosen.index === 0" @click="play(chosen.index - 1)">
                <svg viewBox="0 0 24 24"><path d="M5 5h2v14H5zM20 5 9 12l11 7z"/></svg>
              </button>
              <button type="button" class="play" :aria-label="running ? '暂停' : '播放'" @click="play(chosen.index)">
                <svg viewBox="0 0 24 24"><path :d="running ? 'M6 5h4v14H6zm8 0h4v14h-4z' : 'M7 4v16l13-8z'"/></svg>
              </button>
              <button type="button" aria-label="下一首" :disabled="chosen.index >= tracks.length - 1" @click="play(chosen.index + 1)">
                <svg viewBox="0 0 24 24"><path d="M17 5h2v14h-2zM4 5l11 7-11 7z"/></svg>
              </button>
              <button type="button" :disabled="!music.currentSong" aria-label="停止" @click="stop">
                <svg viewBox="0 0 24 24"><path d="M5 5h14v14H5z"/></svg>
              </button>
            </div>
            <p v-if="failed" role="status">这首歌暂时无法播放，请稍后重试。</p>
          </div>
          <div v-if="music.currentSong" class="sliders">
            <label>
              <span>{{ time(music.currentTime) }}</span>
              <input type="range" min="0" :max="duration" step="0.1" :value="music.currentTime"
                :disabled="!duration" aria-label="播放进度" @input="seek">
              <span>{{ time(duration) }}</span>
            </label>
            <label>
              音量
              <input type="range" min="0" max="1" step="0.01" :value="music.volume" aria-label="音量" @input="setVolume">
              <span>{{ Math.round(music.volume * 100) }}%</span>
            </label>
          </div>
        </section>
        <div class="albums" aria-label="选择专辑">
          <button v-for="(group, i) in albums" :key="group.tracks[0].index" type="button"
            :aria-pressed="selection === i" @click="selection = i">
            {{ group.source }} <span>{{ group.tracks.length }} 首</span>
          </button>
        </div>
      </div>
      <section class="tracks" aria-label="曲目列表">
        <h2>{{ album.source }} <small>{{ album.tracks.length }} 首</small></h2>
        <ol>
          <li v-for="(track, i) in album.tracks" :key="track.index">
            <button :class="{ selected: music.currentIndex === track.index }" type="button" @click="play(track.index)">
              <span>{{ String(i + 1).padStart(2, '0') }}</span>
              <span>{{ track.name }}</span>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path :d="music.currentIndex === track.index && music.isPlaying ? 'M6 5h4v14H6zm8 0h4v14h-4z' : 'M7 4v16l13-8z'"/>
              </svg>
            </button>
          </li>
        </ol>
      </section>
    </div>
    <p v-else>暂时没有曲目。</p>
  </PlatformPageShell>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import PlatformPageShell from '../../components/platform/PlatformPageShell.vue'
import { usePageMeta } from '../../composables/usePageMeta'
import { musicTracks } from '../../data/musicTracks'
import { imgUrl } from '../../data/profile'
import { PLATFORM_POST_INK_IMAGE } from '../../data/inkTheme'
import { buildTrackList, groupTracksByAlbum } from '../../utils/music'
import { getGlobalAudio } from '../../utils/musicAudio'
import { useMusicStore } from '../../store'
import { playCurrentTrack, playTrackAtIndex, pausePlayback } from '../../composables/useMusicPlayback'

usePageMeta({ title: '音乐室', description: 'Cyinc 喜欢的原声专辑和歌单。' })

const music = useMusicStore()
const tracks = buildTrackList(musicTracks)
const albums = groupTracksByAlbum(tracks)
const fallback = imgUrl(PLATFORM_POST_INK_IMAGE)
const missing = ref(new Set())
const selection = ref(0)
const failed = ref(false)
const album = computed(() => albums[selection.value])
const chosen = computed(() => album.value.tracks.find(t => t.index === music.currentIndex) || album.value.tracks[0])
const duration = computed(() => Number.isFinite(music.duration) ? music.duration : 0)
const running = computed(() => music.isPlaying && chosen.value.index === music.currentIndex)
let request = 0

function time(seconds) {
  const n = Math.max(0, Math.floor(seconds || 0))
  return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0')
}

function seek(event) {
  const audio = getGlobalAudio()
  if (!audio || !duration.value) return
  audio.currentTime = Number(event.target.value)
  music.setCurrentTime(audio.currentTime)
  music.saveState()
}

function setVolume(event) {
  music.setVolume(Number(event.target.value))
  const audio = getGlobalAudio()
  if (audio) audio.volume = music.volume
}

function revealTrack(index) {
  const i = albums.findIndex(group => group.tracks.some(track => track.index === index))
  if (i >= 0) selection.value = i
}
watch(() => music.currentIndex, revealTrack, { immediate: true })
onMounted(() => music.setPlaylist(tracks))

async function play(index) {
  const id = ++request
  failed.value = false
  revealTrack(index)
  const same = index === music.currentIndex
  if (same && music.isPlaying) return pausePlayback()
  const ok = same ? await playCurrentTrack() : await playTrackAtIndex(index)
  if (id === request && !ok && !music.isPlaying) failed.value = true
}

function stop() {
  request++
  failed.value = false
  music.resetPlayback()
}
</script>

<style scoped>
.study { color: var(--accent); text-decoration: none; }
.study:hover { text-decoration: underline; }
.collection { display: grid; grid-template-columns: minmax(0, 36%) minmax(0, 1fr); align-items: start; gap: clamp(2rem, 5vw, 5rem); }
.collection button { border: 0; color: inherit; background: none; font: inherit; }
.collection button:hover:not(:disabled) { color: var(--accent); }
.player { padding: 1.5em 1em; text-align: center; background: var(--panel); border: 1px solid var(--rule); border-radius: 6px; }
.player .record {
  display: grid; place-items: center; position: relative; width: min(72%, 213px); margin: auto; aspect-ratio: 1;
  background: conic-gradient(#fff0,#fff3 13%,#fff0 22% 54%,#fff3 66%,#fff0 74%), repeating-radial-gradient(#252427 0 2px,#151416 2px 3px);
  border-radius: 50%; box-shadow: 1px 5px 9px #14141535;
}
.record img { position: absolute; width: 55%; height: 55%; border: 2px solid #dfc6a7; border-radius: 50%; object-fit: cover; object-position: center 12%; }
.record::after { content: ''; z-index: 1; width: 5%; aspect-ratio: 1; border-radius: 50%; background: var(--paper); }
.player p { color: var(--muted-ink); font-size: .88em; margin: 1.4em 0 .5em; }
.player h2 { font-size: 1.24em; line-height: 1.35; overflow-wrap: anywhere; }
.controls { display: flex; align-items: center; justify-content: center; margin-top: 1rem; gap: .35em; }
.controls button { display: grid; place-items: center; width: 44px; height: 44px; }
.controls button:disabled { opacity: .35; }
.controls .play { background: var(--accent); color: var(--on-accent); border-radius: 50%; }
.controls .play:hover:not(:disabled) { color: var(--paper); background: var(--ink); }
.collection svg { width: 1.15em; height: 1.15em; fill: currentColor; }
.sliders { grid-column: 1 / -1; width: 100%; max-width: 22rem; margin: .85rem auto 0; }
.sliders label { display: flex; gap: .7em; align-items: center; color: var(--muted-ink); font: .88rem var(--mono); }
.sliders span { min-width: 3em; }
.sliders input { flex: 1; min-width: 0; accent-color: var(--accent); height: 1.85rem; }
@media (min-width: 761px) and (min-height: 760px) {
  .turntable { position: sticky; top: 1rem; }
}
.albums { display: grid; margin-top: 1.25rem; gap: .25rem; }
.albums button, .tracks h2 { display: flex; justify-content: space-between; align-items: baseline; gap: 1em; }
.albums button { padding: .68em .85em; border-radius: 4px; text-align: left; }
.albums button[aria-pressed=true] { background: var(--orange-light); color: var(--accent); }
.tracks h2 { padding: .1em 0 .65em; font-size: 1.42em; border-bottom: 2px solid var(--ink); }
.albums span, .tracks small, .tracks button span:first-child { font: .88rem var(--mono); color: var(--muted-ink); white-space: nowrap; }
.tracks ol { list-style: none; }
.tracks button { display: grid; width: 100%; grid-template-columns: 2em 1fr 1.25em; gap: .7em; align-items: center; padding: .97em .45em; text-align: left; border-bottom: 1px solid var(--rule); line-height: 1.45; overflow-wrap: anywhere; }
.tracks svg { width: .94em; color: var(--muted-ink); }
.tracks button.selected { color: var(--accent); background: var(--orange-light); }
@media (max-width: 760px) {
  .collection { grid-template-columns: 1fr; gap: 1.5rem; }
  .turntable { display: contents; }
  .player { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 0 4vw; align-items: center; padding: 1.1rem .85rem; text-align: left; }
  .player:has(.sliders) { position: sticky; top: 0; z-index: 2; background: var(--photo); }
  .sliders { margin-top: .35rem; }
  .player .record { margin: 0; width: min(27vw, 120px); flex: none; }
  .player p { margin: 0 0 .3em; }
  .player h2 { font-size: 1.08rem; }
  .controls { gap: 0; margin: .75rem 0 0 -.65rem; justify-content: flex-start; }
  .controls button { width: min(11vw,44px); height: min(11vw,44px); }
  .albums { margin: 0; grid-template-columns: repeat(auto-fit, minmax(min(148px, 100%), 1fr)); gap: .35em; }
  .albums button { font-size: .94rem; padding: .64em .5em; gap: .4em; align-items: center; justify-content: center; border: 1px solid var(--rule); }
  .albums span { display: none; }
}
</style>
