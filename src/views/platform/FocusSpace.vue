<template>
  <section
    class="focus-room"
    :inert="settingsOpen"
    :class="[`focus-room--${currentMode}`, { 'focus-room--running': isRunning, 'focus-room--immersive': immersive, 'has-panel': chatWindowOpen || musicWindowOpen }]"
  >
    <Transition name="focus-background-fade">
      <video
        :key="backgroundVideo"
        class="focus-background"
        :src="backgroundVideo"
        :poster="backgroundPoster"
        autoplay
        muted
        loop
        playsinline
        preload="auto"
        aria-hidden="true"
      ></video>
    </Transition>
    <div class="focus-overlay" aria-hidden="true"></div>

    <header class="focus-topbar">
      <RouterLink class="focus-brand" to="/app" title="返回主站" aria-label="自习室，返回主站">
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path d="M19 5a11 11 0 1 0 8 15A11 11 0 0 1 19 5Z" />
          <path d="M25 4v7M21.5 7.5h7M14 22q-8-3-6-11" />
        </svg>
        自习室
      </RouterLink>
      <div class="focus-top-actions">
        <button
          type="button"
          class="focus-presence"
          :title="chatTitle"
          :aria-label="chatTitle"
          :aria-expanded="chatWindowOpen"
          @click="toggleChatWindow"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 18a9.5 8 0 1 1 5 1.7L4 21Z" />
            <path d="M8 11h.2m3.8 0h.2m3.8 0h.2" stroke-width="2.4" />
          </svg>
          <span>{{ onlineCount }} 人在线</span>
          <i v-if="adminOnline" class="focus-host" aria-hidden="true"></i>
        </button>
        <button
          type="button"
          class="focus-top-button"
          :class="{ playing: musicStore.isPlaying }"
          :aria-expanded="musicWindowOpen"
          :aria-label="musicWindowOpen ? '关闭音乐面板' : '打开音乐面板'"
          :title="musicWindowOpen ? '关闭音乐面板' : currentMusicTitle"
          @click="toggleMusicWindow"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 17V6l11-2v11M9 10l11-2" />
            <ellipse cx="6" cy="17.5" rx="3" ry="2.5" /><ellipse cx="17" cy="15.5" rx="3" ry="2.5" />
          </svg>
        </button>
        <button
          ref="settingsButton"
          type="button"
          class="focus-top-button"
          aria-label="数据与设置"
          aria-haspopup="dialog"
          title="数据与设置"
          @click="settingsOpen = true"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 7h4m6 0h8M3 17h10m6 0h2" />
            <circle cx="10" cy="7" r="2.7" /><circle cx="16" cy="17" r="2.7" />
          </svg>
        </button>
        <button
          v-if="canFullscreen"
          type="button"
          class="focus-top-button"
          :aria-label="isFullscreen ? '退出全屏' : '进入全屏'"
          :title="isFullscreen ? '退出全屏' : '进入全屏'"
          @click="toggleFullscreen"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path v-if="isFullscreen" d="M3 8h5V3m8 0v5h5m0 8h-5v5M8 21v-5H3" />
            <path v-else d="M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5" />
          </svg>
        </button>
      </div>
    </header>

    <div class="focus-phase-status" role="status">
      <span v-if="phaseNotice">{{ phaseNotice }}</span>
    </div>

    <main class="focus-shell">
      <section class="focus-primary" aria-label="专注计时器">
        <div class="focus-modes" role="group" aria-label="专注节奏">
          <button
            v-for="mode in modes"
            :key="mode.key"
            type="button"
            :aria-pressed="currentMode === mode.key"
            :title="mode.label + ' ' + settings[mode.key] + ' 分钟'"
            @click="selectMode(mode.key)"
          >{{ mode.label }}</button>
        </div>
        <div class="focus-time" role="timer" :aria-label="currentModeLabel + '剩余 ' + formattedTime">
          <strong>{{ formattedTime }}</strong>
        </div>
        <div
          class="focus-rail"
          role="progressbar"
          :aria-label="currentModeLabel + '进度'"
          :aria-valuenow="Math.round(progress * 100)"
        >
          <i v-for="n in 41" :key="n" :class="{ elapsed: n - 1 < progress * 40 }"></i>
          <b :style="{ left: progress * 100 + '%' }"></b>
        </div>
        <label class="focus-task" :class="{ empty: !taskLabel.trim() }">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m16 4 4 4M4 16l13-13q1.2-1.3 2.7.2l1 1q1.5 1.5.2 2.7l-13 13-5 1Z" />
          </svg>
          <span class="focus-task-field">
            <span aria-hidden="true">{{ taskLabel || '写下这轮目标' }}</span>
            <input
              v-model="taskLabel"
              maxlength="60"
              placeholder="写下这轮目标"
              aria-label="当前专注任务"
              :title="taskLabel || '写下这轮目标'"
              @focus="taskFocused = true"
              @blur="taskFocused = false"
              @keydown.enter="finishEditingTask"
            >
          </span>
        </label>
        <button type="button" class="focus-toggle" :aria-label="timerAction" @click="toggleTimer">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path v-if="isRunning" d="M5 4h5v16H5zM14 4h5v16h-5z" />
            <path v-else d="M5 4q0-3 3-1l13 8q2 1 0 2L8 21q-3 2-3-1Z" />
          </svg>
          {{ timerAction }}
        </button>
      </section>

      <div v-if="chatWindowOpen || musicWindowOpen" class="focus-dock">
        <FloatingWindow
          v-if="chatWindowOpen"
          class="focus-chat-window"
          eyebrow="CHAT"
          title="月读"
          :width="390"
          :height="480"
          :min-width="320"
          :min-height="320"
          @close="chatWindowOpen = false"
        >
          <StudyRoomChatPanel v-model:draft="chatDraft" />
        </FloatingWindow>

        <FloatingWindow
          v-if="musicWindowOpen"
          class="focus-music-window"
          eyebrow="MUSIC"
          title="背景音乐"
          :width="340"
          :height="430"
          :min-width="300"
          :min-height="340"
          @close="musicWindowOpen = false"
        >
          <div class="focus-music-panel">
            <div class="focus-music-panel__now">
              <span class="focus-music-panel__state" :class="{ playing: musicStore.isPlaying }">
                {{ musicStore.isPlaying ? '▶' : '❚❚' }}
              </span>
              <p :title="musicStore.currentSong?.title">
                {{ musicStore.currentSong?.title || '未选曲 · 从下方列表挑一首' }}
              </p>
            </div>

            <div class="focus-music-panel__seek">
              <span>{{ fmtMusicTime(musicStore.currentTime) }}</span>
              <input
                type="range"
                min="0"
                :max="musicStore.duration || 0"
                step="0.1"
                :value="musicStore.currentTime"
                :disabled="!musicStore.duration"
                aria-label="播放进度"
                @input="onMusicSeekInput"
                @change="onMusicSeekEnd"
              >
              <span>{{ fmtMusicTime(musicStore.duration) }}</span>
            </div>

            <div class="focus-music-panel__controls">
              <button
                type="button"
                :disabled="!musicStore.hasPrev()"
                aria-label="上一首"
                @click="playPrevTrack"
              >⏮</button>
              <button
                type="button"
                class="focus-music-panel__play"
                :aria-label="musicStore.isPlaying ? '暂停' : '播放'"
                @click="toggleMusic"
              >{{ musicStore.isPlaying ? '⏸' : '▶' }}</button>
              <button
                type="button"
                :disabled="!musicStore.hasNext()"
                aria-label="下一首"
                @click="playNextTrack"
              >⏭</button>
            </div>

            <label class="focus-music-panel__vol">
              <span>音量 {{ musicVolumePercent }}%</span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                :value="musicStore.volume"
                aria-label="音量"
                @input="setMusicVolume"
              >
            </label>

            <div class="focus-music-panel__import">
              <button
                type="button"
                class="focus-secondary-button"
                :disabled="musicLibraryBusy || !musicLibraryReady"
                @click="musicFileInput?.click()"
              >导入 MP3</button>
              <input
                ref="musicFileInput"
                type="file"
                accept=".mp3,audio/mpeg"
                multiple
                hidden
                @change="importMusic"
              >
              <p role="status">{{ musicImportStatus }}</p>
            </div>

            <div class="focus-music-panel__list">
              <template v-if="localTracks.length">
                <p class="focus-music-panel__album">本地歌曲</p>
                <div v-for="(track, index) in localTracks" :key="track.id" class="focus-music-panel__local-track">
                  <button
                    type="button"
                    class="focus-music-panel__track"
                    :class="{ active: track.url === musicStore.currentSong?.src }"
                    :title="track.name"
                    @click="playMusicTrack(builtInTracks.length + index)"
                  >
                    <span>{{ track.name }}</span>
                    <i v-if="track.url === musicStore.currentSong?.src && musicStore.isPlaying" aria-hidden="true">▶</i>
                  </button>
                  <button
                    type="button"
                    class="focus-secondary-button"
                    :aria-label="`移除 ${track.name}`"
                    :disabled="musicLibraryBusy"
                    @click="removeMusic(track)"
                  >移除</button>
                </div>
              </template>
              <template v-for="group in musicGroups" :key="group.source">
                <p class="focus-music-panel__album">{{ group.source }}</p>
                <button
                  v-for="track in group.tracks"
                  :key="track.index"
                  type="button"
                  class="focus-music-panel__track"
                  :class="{ active: track.index === musicStore.currentIndex }"
                  @click="playMusicTrack(track.index)"
                >
                  <span>{{ track.name }}</span>
                  <i v-if="track.index === musicStore.currentIndex && musicStore.isPlaying" aria-hidden="true">▶</i>
                </button>
              </template>
            </div>
          </div>
        </FloatingWindow>
      </div>
    </main>

    <footer class="focus-footer">
      <div class="focus-scenes" role="group" aria-label="切换自习室背景">
        <span aria-live="polite">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="2.5" y="4" width="19" height="16" rx="3" />
            <circle cx="8" cy="9" r="1.4" /><path d="m3 18 6-5 3 2 5-5 4 4" />
          </svg>
          {{ backgroundLabel }}
        </span>
        <button type="button" class="focus-bg-arrow focus-bg-arrow--prev" aria-label="上一张背景" title="上一张背景" @click="switchBackground(-1)">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 5-7 7 7 7" /></svg>
        </button>
        <button type="button" class="focus-bg-arrow focus-bg-arrow--next" aria-label="下一张背景" title="下一张背景" @click="switchBackground(1)">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 5 7 7-7 7" /></svg>
        </button>
      </div>
      <div class="focus-round" :title="'本轮第 ' + cycleStep + ' 个番茄，每 4 个番茄后长休息'">
        <span>第 {{ currentCycle }} 轮</span>
        <i v-for="n in 4" :key="n" aria-hidden="true" :class="{ filled: n <= cycleStep }"></i>
      </div>
    </footer>

    <Teleport to="body">
      <div v-if="settingsOpen" class="focus-modal-backdrop public-typography" @click.self="settingsOpen = false">
        <section class="focus-modal" role="dialog" aria-modal="true" aria-label="专注数据与设置">
          <header class="focus-modal__head">
            <div>
              <p>FOCUS DASHBOARD</p>
              <h2>数据与设置</h2>
            </div>
            <div class="focus-modal__actions">
              <button type="button" @click="resetTimer">重置计时</button>
              <button type="button" @click="skipPhase">跳过阶段</button>
              <button type="button" ref="settingsClose" aria-label="关闭" title="关闭" @click="settingsOpen = false">
                <span aria-hidden="true">✕</span>
              </button>
            </div>
          </header>
          <div class="focus-modal__body">
            <section class="focus-panel focus-panel--wide">
              <h3>今日数据</h3>
              <div class="focus-stats">
                <div><strong>{{ stats.todayMinutes }}</strong><span>分钟</span></div>
                <div><strong>{{ stats.todaySessions }}</strong><span>番茄</span></div>
                <div><strong>{{ stats.weekMinutes }}</strong><span>本周分钟</span></div>
              </div>
              <p class="focus-hint">{{ isLoggedIn ? '数据已同步到账号' : '登录后可同步专注记录' }}</p>
            </section>

            <section class="focus-panel focus-panel--wide">
              <h3>专注热力图</h3>
              <div class="focus-heatmap">
                <span
                  v-for="day in heatmapDays"
                  :key="day.date"
                  class="focus-heatmap__cell"
                  :class="`level-${day.level}`"
                  :title="`${day.date} · ${day.minutes} 分钟`"
                ></span>
              </div>
              <p class="focus-hint">最近 12 周专注分布</p>
            </section>

            <section class="focus-panel">
              <h3>今日任务与目标</h3>
              <div class="focus-goal">
                <span>番茄目标</span>
                <strong>{{ stats.todaySessions }} / {{ dailyGoal }}</strong>
              </div>
              <div class="focus-progress"><i :style="{ width: goalProgressWidth }"></i></div>
              <div class="focus-task-list">
                <label v-for="task in tasks" :key="task.id" class="focus-task-item">
                  <input v-model="task.done" type="checkbox">
                  <span :class="{ done: task.done }">{{ task.label }}</span>
                  <button type="button" aria-label="删除任务" title="删除任务" @click="removeTask(task.id)">
                    <span aria-hidden="true">✕</span>
                  </button>
                </label>
              </div>
              <form class="focus-task-form" @submit.prevent="addTask">
                <input v-model="newTask" maxlength="60" placeholder="添加今日任务">
                <button type="submit" aria-label="添加任务" title="添加任务">
                  <span aria-hidden="true">＋</span>
                </button>
              </form>
            </section>

            <section class="focus-panel">
              <h3>本周专注</h3>
              <div class="focus-week">
                <div v-for="day in weeklyFocusDays" :key="day.date">
                  <i :style="{ height: day.barHeight }"></i>
                  <span>{{ day.label }}</span>
                  <small>{{ day.minutes }}m</small>
                </div>
              </div>
            </section>

            <section class="focus-panel">
              <h3>节奏设置</h3>
              <label class="focus-setting">
                <span>专注 {{ settings.focus }} 分钟</span>
                <input v-model.number="settings.focus" type="range" min="5" max="90" step="5" @change="resetTimer">
              </label>
              <label class="focus-setting">
                <span>短休息 {{ settings.short }} 分钟</span>
                <input v-model.number="settings.short" type="range" min="1" max="30" step="1" @change="resetTimer">
              </label>
              <label class="focus-setting">
                <span>长休息 {{ settings.long }} 分钟</span>
                <input v-model.number="settings.long" type="range" min="5" max="60" step="5" @change="resetTimer">
              </label>
              <label class="focus-setting">
                <span>每日目标 {{ dailyGoal }} 番茄</span>
                <input v-model.number="dailyGoal" type="range" min="1" max="16" step="1">
              </label>
              <label class="focus-switch">
                <input v-model="autoStart" type="checkbox">
                <span>自动进入下一阶段</span>
              </label>
              <div class="focus-notification-setting">
                <button
                  v-if="notificationPermission === 'default'"
                  type="button"
                  class="focus-secondary-button"
                  :disabled="requestingNotifications"
                  @click="enableNotifications"
                >开启系统通知</button>
                <p class="focus-hint" role="status">{{ notificationStatus }}</p>
              </div>
              <label class="focus-switch">
                <input v-model="nativeCursor" type="checkbox" @change="onNativeCursorChange">
                <span>使用系统原生鼠标指针</span>
              </label>
            </section>

            <section class="focus-panel">
              <h3>正在播放</h3>
              <div class="focus-music">
                <div class="focus-music__row">
                  <span class="focus-music__state" :class="{ playing: musicStore.isPlaying }">
                    {{ musicStore.isPlaying ? '▶' : '❚❚' }}
                  </span>
                  <Transition name="focus-song-fade" mode="out-in">
                    <p :key="currentMusicTitle" class="focus-song" :title="currentMusicTitle">
                      {{ currentMusicTitle }}
                    </p>
                  </Transition>
                </div>
                <label class="focus-setting focus-setting--music">
                  <span>音量 {{ musicVolumePercent }}%</span>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    :value="musicStore.volume"
                    aria-label="音乐音量"
                    @input="setMusicVolume"
                  >
                </label>
              </div>
            </section>
          </div>
        </section>
      </div>
    </Teleport>
  </section>
</template>

<script setup>
import '../../styles/fonts/xiaolai/faces.css'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import FloatingWindow from '../../components/platform/FloatingWindow.vue'
import StudyRoomChatPanel from '../../components/platform/StudyRoomChatPanel.vue'
import { useMusicStore } from '../../store'
import { playTrackAtIndex, pausePlayback } from '../../composables/useMusicPlayback'
import { getGlobalAudio } from '../../utils/musicAudio'
import { addFocusTracks, readFocusTracks, removeFocusTrack } from '../../utils/focusMusicLibrary'
import { musicTracks } from '../../data/musicTracks'
import { buildTrackList, groupTracksByAlbum } from '../../utils/music'
import {
  createPomodoroSession,
  fetchPomodoroStats,
  fetchPomodoroTimeline,
  fetchStudyRoomOnline,
  getPlatformToken,
} from '../../api/platform'
import { imgUrl } from '../../data/profile'
import { prefersNativeCursor, setNativeCursor } from '../../utils/cursorPreference'
import { usePageMeta } from '../../composables/usePageMeta'

const modes = [
  { key: 'focus', label: '专注' },
  { key: 'short', label: '短休息' },
  { key: 'long', label: '长休息' },
]

const storageKey = 'cyinc-focus-state'
const musicStore = useMusicStore()
const currentMusicTitle = computed(() =>
  musicStore.currentSong?.title || '未选曲 · 点击顶部 ♪ 打开音乐面板'
)
const musicVolumePercent = computed(() => Math.round(musicStore.volume * 100))
const builtInTracks = buildTrackList(musicTracks)
const musicGroups = groupTracksByAlbum(builtInTracks)
const localTracks = ref([])
const musicFileInput = ref(null)
const musicLibraryBusy = ref(false)
const musicLibraryReady = ref(false)
const musicImportStatus = ref('保存在此浏览器')
const currentMode = ref('focus')
const isRunning = ref(false)
const remainingSeconds = ref(25 * 60)
const endsAt = ref(null)
const taskLabel = ref('')
const taskFocused = ref(false)
const completedFocusCount = ref(0)
const autoStart = ref(true)
const canFullscreen = document.fullscreenEnabled
const isFullscreen = ref(!!document.fullscreenElement)
const settingsButton = ref(null)
const settingsClose = ref(null)
const phaseNotice = ref('')
const notificationPermission = ref(getNotificationPermission())
const requestingNotifications = ref(false)
const notificationStatus = computed(() => ({
  default: '允许通知后，计时结束时会弹出系统提醒。',
  granted: '系统通知已开启。',
  denied: '系统通知已被拦截，可在浏览器的站点设置中允许。',
  unavailable: '此浏览器环境使用提示音和页面提醒。',
})[notificationPermission.value])
const stats = ref({ todayMinutes: 0, todaySessions: 0, weekMinutes: 0, weekSessions: 0 })
const settings = ref({ focus: 25, short: 5, long: 15 })
const settingsOpen = ref(false)
const nativeCursor = ref(prefersNativeCursor())

function onNativeCursorChange() {
  setNativeCursor(nativeCursor.value)
}
const chatWindowOpen = ref(false)
const chatDraft = ref('')
const musicWindowOpen = ref(false)
const compactWindows = window.matchMedia('(max-width: 1319px)')

function toggleChatWindow() {
  chatWindowOpen.value = !chatWindowOpen.value
  if (chatWindowOpen.value && compactWindows.matches) musicWindowOpen.value = false
}

function toggleMusicWindow() {
  musicWindowOpen.value = !musicWindowOpen.value
  if (musicWindowOpen.value && compactWindows.matches) chatWindowOpen.value = false
}

function fitWindows() {
  if (compactWindows.matches && chatWindowOpen.value) musicWindowOpen.value = false
}

const newTask = ref('')
const dailyGoal = ref(8)
const tasks = ref([])
const historyRows = ref([])
const backgroundIndex = ref(1)
let tickTimer = null
let audioContext = null
let notificationWorker = null
let phaseNoticeTimer = null
let disposed = false
const immersive = ref(false)
let immersiveIdleTimer = null
const onlineCount = ref(0)
const adminOnline = ref(false)
const chatTitle = computed(() =>
  (chatWindowOpen.value ? '关闭月读聊天窗口' : '打开月读聊天窗口') +
  '，' + onlineCount.value + ' 人在线' + (adminOnline.value ? '，站长也在' : '')
)
let onlinePollTimer = null

const backgrounds = [
  {
    label: '灯下自习',
    src: imgUrl('img/pomo-focus-background-2k.mp4'),
    poster: imgUrl('img/pomo-focus-poster.webp'),
  },
  {
    label: '窗边夜读',
    src: imgUrl('img/pomo-anime-background-2k.mp4'),
    poster: imgUrl('img/pomo-anime-poster.webp'),
  },
  {
    label: '书房',
    src: imgUrl('img/pomo-programming-background-2k.mp4'),
    poster: imgUrl('img/pomo-programming-poster.webp'),
  },
]

const backgroundVideo = computed(() => backgrounds[backgroundIndex.value % backgrounds.length].src)
const backgroundPoster = computed(() => backgrounds[backgroundIndex.value % backgrounds.length].poster)
const backgroundLabel = computed(() => backgrounds[backgroundIndex.value % backgrounds.length].label)

const currentModeLabel = computed(() => modes.find(mode => mode.key === currentMode.value)?.label || '')
const focusNumber = computed(() => Math.max(1, completedFocusCount.value + (currentMode.value === 'focus' ? 1 : 0)))
const currentCycle = computed(() => Math.ceil(focusNumber.value / 4))
const cycleStep = computed(() => (focusNumber.value - 1) % 4 + 1)
const totalSeconds = computed(() => settings.value[currentMode.value] * 60)
const progress = computed(() => Math.max(0, Math.min(1, 1 - remainingSeconds.value / totalSeconds.value)))
const timerAction = computed(() => {
  if (isRunning.value) return '暂停'
  if (remainingSeconds.value < totalSeconds.value) return '继续'
  return currentMode.value === 'focus' ? '开始专注' : '开始休息'
})
const formattedTime = computed(() => {
  const total = Math.max(0, Math.ceil(remainingSeconds.value))
  const minutes = Math.floor(total / 60).toString().padStart(2, '0')
  const seconds = Math.floor(total % 60).toString().padStart(2, '0')
  return `${minutes}:${seconds}`
})
const isLoggedIn = computed(() => !!getPlatformToken())
const goalProgressWidth = computed(() => `${Math.min(100, Math.round(stats.value.todaySessions / Math.max(1, dailyGoal.value) * 100))}%`)
const heatmapDays = computed(() => {
  const byDate = new Map()
  for (const row of historyRows.value) {
    byDate.set(row.date, (byDate.get(row.date) || 0) + Math.round(row.duration / 60))
  }
  return Array.from({ length: 84 }, (_, index) => {
    const date = new Date(Date.now() - (83 - index) * 86400000)
    const key = localDateKey(date)
    const minutes = byDate.get(key) || 0
    const level = minutes === 0 ? 0 : minutes < 25 ? 1 : minutes < 50 ? 2 : minutes < 90 ? 3 : minutes < 150 ? 4 : 5
    return { date: key, minutes, level }
  })
})
const weeklyFocusDays = computed(() => {
  const rows = heatmapDays.value.slice(-7)
  const max = Math.max(1, ...rows.map(row => row.minutes))
  return rows.map(row => ({
    ...row,
    label: new Date(`${row.date}T00:00:00`).toLocaleDateString('zh-CN', { weekday: 'narrow' }),
    barHeight: `${Math.max(4, Math.round(row.minutes / max * 100))}%`,
  }))
})

function readStoredState() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '{}')
    if (saved.settings) settings.value = { ...settings.value, ...saved.settings }
    if (typeof saved.taskLabel === 'string') taskLabel.value = saved.taskLabel
    if (typeof saved.autoStart === 'boolean') autoStart.value = saved.autoStart
    if (Number.isInteger(saved.completedFocusCount)) completedFocusCount.value = saved.completedFocusCount
    if (saved.stats) stats.value = { ...stats.value, ...saved.stats }
    if (Array.isArray(saved.tasks)) tasks.value = saved.tasks
    if (saved.dailyGoal) dailyGoal.value = saved.dailyGoal
    if (Number.isInteger(saved.backgroundIndex) && backgrounds[saved.backgroundIndex]) {
      backgroundIndex.value = saved.backgroundIndex
    }
  } catch {}
}

function persistState() {
  const payload = {
    settings: settings.value,
    taskLabel: taskLabel.value,
    autoStart: autoStart.value,
    completedFocusCount: completedFocusCount.value,
    stats: stats.value,
    tasks: tasks.value,
    dailyGoal: dailyGoal.value,
    backgroundIndex: backgroundIndex.value,
  }
  try {
    localStorage.setItem(storageKey, JSON.stringify(payload))
  } catch {}
}

function tick() {
  if (!isRunning.value || !endsAt.value) return
  remainingSeconds.value = Math.max(0, (endsAt.value - Date.now()) / 1000)
  if (remainingSeconds.value <= 0) finishPhase()
}

function localDateKey(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function finishEditingTask(event) {
  if (!event.isComposing) event.target.blur()
}

function startTimer() {
  if (remainingSeconds.value <= 0) remainingSeconds.value = totalSeconds.value
  prepareChime()
  phaseNotice.value = ''
  endsAt.value = Date.now() + remainingSeconds.value * 1000
  isRunning.value = true
}

function pauseTimer() {
  if (Date.now() >= endsAt.value) {
    tick()
    return
  }
  remainingSeconds.value = (endsAt.value - Date.now()) / 1000
  isRunning.value = false
  endsAt.value = null
}

function toggleTimer() {
  if (isRunning.value) pauseTimer()
  else startTimer()
}

function resetTimer() {
  isRunning.value = false
  endsAt.value = null
  remainingSeconds.value = totalSeconds.value
  phaseNotice.value = ''
}

function selectMode(mode) {
  if (currentMode.value === mode) return
  currentMode.value = mode
  resetTimer()
}

function nextMode(shouldCount = true) {
  if (currentMode.value === 'focus') {
    if (shouldCount) completedFocusCount.value += 1
    return (completedFocusCount.value % 4 === 0) ? 'long' : 'short'
  }
  return 'focus'
}

function showNotice(text) {
  phaseNotice.value = text
  window.clearTimeout(phaseNoticeTimer)
  phaseNoticeTimer = window.setTimeout(() => { phaseNotice.value = '' }, 8000)
}

function finishPhase() {
  const finishedMode = currentMode.value
  currentMode.value = nextMode()
  remainingSeconds.value = totalSeconds.value
  isRunning.value = autoStart.value
  endsAt.value = isRunning.value ? Date.now() + remainingSeconds.value * 1000 : null

  const completedLabel = finishedMode === 'focus' ? '专注结束' : '休息结束'
  const nextLabel = isRunning.value
    ? `已开始${currentModeLabel.value}。`
    : `下一阶段是${currentModeLabel.value}。`
  const notice = `${completedLabel}，${nextLabel}`
  showNotice(notice)
  playChime()
  void sendSystemNotification(completedLabel, nextLabel)

  if (finishedMode === 'focus') {
    const duration = settings.value.focus * 60
    const entry = { date: localDateKey(), duration }
    historyRows.value.push(entry)
    try {
      const history = readLocalHistory()
      history.push(entry)
      localStorage.setItem('cyinc-focus-history', JSON.stringify(history.slice(-500)))
    } catch {}
    stats.value.todayMinutes += Math.round(duration / 60)
    stats.value.todaySessions += 1
    stats.value.weekMinutes += Math.round(duration / 60)
    stats.value.weekSessions += 1
    if (isLoggedIn.value) {
      void createPomodoroSession({
        duration_sec: duration,
        task_label: taskLabel.value.trim() || null,
        session_type: 'focus',
      }).catch(() => {
        if (!disposed) showNotice('计时完成，云端记录保存失败。')
      })
    }
  }
}

function skipPhase() {
  if (!window.confirm('确定跳过当前阶段吗？')) return
  currentMode.value = nextMode(false)
  resetTimer()
}

function addTask() {
  const label = newTask.value.trim()
  if (!label) return
  tasks.value.push({ id: Date.now(), label, done: false })
  newTask.value = ''
}

function removeTask(id) {
  tasks.value = tasks.value.filter(task => task.id !== id)
}

function syncMusicPlaylist() {
  musicStore.setPlaylist([...builtInTracks, ...localTracks.value])
}

function appendLocalTracks(entries) {
  localTracks.value.push(...entries.map(({ id, file }) => ({
    id,
    name: file.name.replace(/\.mp3$/i, '') || file.name,
    url: URL.createObjectURL(file),
  })))
  syncMusicPlaylist()
}

async function loadLocalMusic() {
  try {
    const entries = await readFocusTracks()
    if (disposed) return
    appendLocalTracks(entries)
    musicLibraryReady.value = true
  } catch {
    musicImportStatus.value = '无法读取本地歌曲，请检查浏览器的站点存储设置。'
  }
}

async function importMusic(event) {
  const files = Array.from(event.target.files)
  event.target.value = ''
  if (!files.length || musicLibraryBusy.value) return
  const validFiles = files.filter(file => /\.mp3$/i.test(file.name) && file.size > 0)
  if (!validFiles.length) {
    musicImportStatus.value = '请选择有效的 MP3 文件。'
    return
  }

  musicLibraryBusy.value = true
  musicImportStatus.value = '正在导入…'
  try {
    const entries = await addFocusTracks(validFiles)
    if (disposed) return
    appendLocalTracks(entries)
    const skipped = files.length - validFiles.length
    musicImportStatus.value = skipped
      ? `已导入 ${entries.length} 首，跳过 ${skipped} 个无效文件。`
      : `已导入 ${entries.length} 首，保存在此浏览器。`
  } catch {
    musicImportStatus.value = '导入失败，请检查浏览器的可用存储空间。'
  } finally {
    musicLibraryBusy.value = false
  }
}

async function removeMusic(track) {
  if (musicLibraryBusy.value) return
  musicLibraryBusy.value = true
  try {
    await removeFocusTrack(track.id)
    if (disposed) return
    if (musicStore.currentSong?.src === track.url) {
      pausePlayback()
      musicStore.resetPlayback()
    }
    localTracks.value = localTracks.value.filter(item => item.id !== track.id)
    syncMusicPlaylist()
    URL.revokeObjectURL(track.url)
    musicImportStatus.value = '已移除歌曲。'
  } catch {
    musicImportStatus.value = '移除失败，请重试。'
  } finally {
    musicLibraryBusy.value = false
  }
}

function toggleMusic() {
  if (musicStore.isPlaying) {
    pausePlayback()
    return
  }
  const index = musicStore.currentIndex >= 0
    ? musicStore.currentIndex
    : Math.floor(Math.random() * musicStore.playlist.length)
  void playMusicTrack(index)
}

function setMusicVolume(event) {
  const volume = Number(event.target.value)
  if (!Number.isFinite(volume)) return
  musicStore.setVolume(volume)
  const audio = getGlobalAudio()
  if (audio) audio.volume = musicStore.volume
}

async function playMusicTrack(index) {
  const song = musicStore.playlist[index]
  if (!song) return
  const played = await playTrackAtIndex(index)
  if (!played && !disposed && song.src.startsWith('blob:') && musicStore.currentSong?.src === song.src
      && getGlobalAudio()?.error) {
    musicImportStatus.value = `无法播放「${song.title}」，请检查 MP3 文件。`
  }
}

function playPrevTrack() {
  if (musicStore.hasPrev()) void playMusicTrack(musicStore.currentIndex - 1)
}

function playNextTrack() {
  if (musicStore.hasNext()) void playMusicTrack(musicStore.currentIndex + 1)
}

function onMusicSeekInput(event) {
  const t = Number(event.target.value)
  if (Number.isFinite(t)) musicStore.setCurrentTime(t)
}

function onMusicSeekEnd(event) {
  const t = Number(event.target.value)
  const audio = getGlobalAudio()
  if (!Number.isFinite(t) || !audio) return
  audio.currentTime = t
  musicStore.setCurrentTime(t)
  musicStore.saveState()
}

function fmtMusicTime(sec) {
  if (!sec || !Number.isFinite(sec)) return '0:00'
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    showNotice('暂时无法切换全屏，请检查浏览器权限。')
  }
}

function switchBackground(step) {
  backgroundIndex.value = (backgroundIndex.value + step + backgrounds.length) % backgrounds.length
}

// 保留倒计时、进度和本轮目标，正在编辑或操作面板时不收起控件。
function scheduleImmersive() {
  window.clearTimeout(immersiveIdleTimer)
  if (!isRunning.value || taskFocused.value || settingsOpen.value || musicWindowOpen.value || chatWindowOpen.value) return
  immersiveIdleTimer = window.setTimeout(() => { immersive.value = true }, 3200)
}

function wakeImmersive() {
  if (immersive.value) immersive.value = false
  scheduleImmersive()
}

function onFullscreenChange() {
  isFullscreen.value = !!document.fullscreenElement
}

async function refreshOnlinePresence() {
  try {
    const response = await fetchStudyRoomOnline()
    onlineCount.value = Number(response?.data?.count) || 0
    adminOnline.value = !!response?.data?.admin_online
  } catch {}
}

function prepareChime() {
  try {
    const Context = window.AudioContext || window.webkitAudioContext
    if (!Context) return
    audioContext ||= new Context()
    if (audioContext.state !== 'running') void audioContext.resume().catch(() => {})
  } catch {}
}

function playChime() {
  if (!audioContext) return
  try {
    const now = audioContext.currentTime
    const gain = audioContext.createGain()
    gain.gain.setValueAtTime(0.001, now)
    gain.gain.exponentialRampToValueAtTime(0.12, now + 0.05)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2)
    gain.connect(audioContext.destination)
    ;[523.25, 659.25, 783.99].forEach((frequency, index) => {
      const oscillator = audioContext.createOscillator()
      oscillator.type = 'sine'
      oscillator.frequency.value = frequency
      oscillator.connect(gain)
      oscillator.start(now + index * 0.12)
      oscillator.stop(now + 1.2)
      if (index === 2) oscillator.onended = () => gain.disconnect()
    })
  } catch {}
}

function getNotificationPermission() {
  return window.isSecureContext && typeof Notification !== 'undefined'
    && typeof Notification.requestPermission === 'function'
    ? Notification.permission
    : 'unavailable'
}

function prepareNotifications() {
  if (!notificationWorker && navigator.serviceWorker) {
    notificationWorker = navigator.serviceWorker.register(`${import.meta.env.BASE_URL}focus-notifications-worker.js`)
      .then(registration => registration.active ? registration : navigator.serviceWorker.ready)
      .catch(() => null)
  }
  return notificationWorker
}

async function enableNotifications() {
  requestingNotifications.value = true
  try {
    await Notification.requestPermission()
  } catch {
    notificationPermission.value = 'unavailable'
    return
  } finally {
    requestingNotifications.value = false
  }
  refreshNotificationPermission()
}

function refreshNotificationPermission() {
  notificationPermission.value = getNotificationPermission()
  if (notificationPermission.value === 'granted') prepareNotifications()
}

async function sendSystemNotification(title, body) {
  if (getNotificationPermission() !== 'granted') return
  const options = { body, tag: 'cyinc-focus-phase' }
  try {
    const registration = await prepareNotifications()
    if (registration) {
      await registration.showNotification(title, options)
      return
    }
  } catch {}
  try {
    const notification = new Notification(title, options)
    notification.onclick = () => {
      window.focus()
      notification.close()
    }
  } catch {}
}

function onFocusRoomReturn() {
  if (document.hidden) return
  refreshNotificationPermission()
  tick()
}

function readLocalHistory() {
  try {
    const history = JSON.parse(localStorage.getItem('cyinc-focus-history') || '[]')
    if (Array.isArray(history)) return history
  } catch {}
  return []
}

function calculateLocalStats() {
  const history = readLocalHistory()
  historyRows.value = history
  const today = localDateKey()
  const weekStart = localDateKey(new Date(Date.now() - 6 * 86400000))
  const todayRows = history.filter(row => row.date === today)
  const weekRows = history.filter(row => row.date >= weekStart)
  stats.value.todayMinutes = todayRows.reduce((sum, row) => sum + Math.round(row.duration / 60), 0)
  stats.value.todaySessions = todayRows.length
  stats.value.weekMinutes = weekRows.reduce((sum, row) => sum + Math.round(row.duration / 60), 0)
  stats.value.weekSessions = weekRows.length
}

async function loadStats() {
  if (!isLoggedIn.value) return calculateLocalStats()
  try {
    const json = await fetchPomodoroStats()
    stats.value = { ...stats.value, ...json.data }
    const timeline = await fetchPomodoroTimeline(90)
    historyRows.value = (timeline.data?.days || []).flatMap(day =>
      day.sessions.map(session => ({ date: day.date, duration: session.duration_sec }))
    )
  } catch {
    calculateLocalStats()
  }
}

function handleKeydown(event) {
  wakeImmersive()
  if (event.code === 'Escape') {
    if (settingsOpen.value) settingsOpen.value = false
    else if (chatWindowOpen.value) chatWindowOpen.value = false
    else if (musicWindowOpen.value) musicWindowOpen.value = false
    return
  }
  if (settingsOpen.value) return
  if (taskFocused.value || event.defaultPrevented || event.repeat || event.code !== 'Space') return
  if (event.target.closest?.('input, textarea, select, button, a, [contenteditable], [tabindex]')) return
  event.preventDefault()
  toggleTimer()
}

watch(
  [settings, taskLabel, autoStart, completedFocusCount, stats, tasks, dailyGoal, backgroundIndex],
  persistState,
  { deep: true }
)
watch(settingsOpen, async (open) => {
  document.body.classList.toggle('focus-modal-open', open)
  await nextTick()
  if (open) settingsClose.value?.focus()
  else settingsButton.value?.focus()
})
watch([isRunning, taskFocused, settingsOpen, chatWindowOpen, musicWindowOpen, currentMode], wakeImmersive)

onMounted(() => {
  compactWindows.addEventListener('change', fitWindows)
  readStoredState()
  remainingSeconds.value = totalSeconds.value
  syncMusicPlaylist()
  void loadLocalMusic()
  refreshNotificationPermission()
  document.addEventListener('fullscreenchange', onFullscreenChange)
  document.addEventListener('visibilitychange', onFocusRoomReturn)
  window.addEventListener('focus', onFocusRoomReturn)
  window.addEventListener('keydown', handleKeydown)
  window.addEventListener('pointermove', wakeImmersive, { passive: true })
  window.addEventListener('pointerdown', wakeImmersive, { passive: true })
  window.addEventListener('wheel', wakeImmersive, { passive: true })
  window.addEventListener('touchstart', wakeImmersive, { passive: true })
  tickTimer = window.setInterval(tick, 250)
  void refreshOnlinePresence()
  onlinePollTimer = window.setInterval(refreshOnlinePresence, 30000)
  void loadStats()
})

onBeforeUnmount(() => {
  compactWindows.removeEventListener('change', fitWindows)
  disposed = true
  if (localTracks.value.length) {
    if (localTracks.value.some(track => track.url === musicStore.currentSong?.src)) {
      pausePlayback()
      musicStore.resetPlayback()
    }
    musicStore.setPlaylist(builtInTracks)
    localTracks.value.forEach(track => URL.revokeObjectURL(track.url))
  }
  if (audioContext) void audioContext.close().catch(() => {})
  document.body.classList.remove('focus-modal-open')
  window.clearInterval(tickTimer)
  window.clearTimeout(phaseNoticeTimer)
  if (onlinePollTimer) window.clearInterval(onlinePollTimer)
  if (immersiveIdleTimer) window.clearTimeout(immersiveIdleTimer)
  window.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('pointermove', wakeImmersive)
  window.removeEventListener('pointerdown', wakeImmersive)
  window.removeEventListener('wheel', wakeImmersive)
  window.removeEventListener('touchstart', wakeImmersive)
  window.removeEventListener('focus', onFocusRoomReturn)
  document.removeEventListener('visibilitychange', onFocusRoomReturn)
  document.removeEventListener('fullscreenchange', onFullscreenChange)
})

usePageMeta({
  title: '专注自习室',
  description: '沉浸式番茄钟专注空间，支持专注计时、休息节奏、全屏模式和背景音乐。',
})
</script>

<style scoped>
.focus-room,
.focus-modal-backdrop {
  --focus-accent: #ffda80;
  --focus-glass-strong: rgba(15, 21, 32, .97);
  --focus-border: rgba(255, 255, 255, .15);
  --focus-soft: rgba(255, 253, 245, .84);
  color: #fffbf1;
  color-scheme: dark;
}
.focus-room {
  --gutter: clamp(1.25rem, 3.6vw, 4.5rem);
  --clock: clamp(5rem, min(10vw, 16dvh), 9rem);
  position: relative;
  isolation: isolate;
  min-height: 100vh;
  min-height: 100dvh;
  display: grid;
  grid-template-rows: auto 1fr auto;
  background: #101923;
  overflow: clip;
}
.focus-room--short,
.focus-room--long { --focus-accent: #b5defe; }
.focus-background, .focus-overlay {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: -2;
  object-fit: cover;
  pointer-events: none;
}
.focus-background-fade-enter-active,
.focus-background-fade-leave-active { transition: opacity .5s ease; }
.focus-background-fade-enter-from, .focus-background-fade-leave-to { opacity: 0; }
.focus-overlay {
  z-index: -1;
  background:
    linear-gradient(180deg, rgba(5, 12, 25, .64), transparent 23%, transparent 72%, rgba(7, 13, 22, .72)),
    linear-gradient(90deg, rgba(6, 14, 28, .38), rgba(5, 15, 32, .58) 25%, rgba(8, 15, 30, .36) 43%, rgba(3, 6, 15, .04) 60%, rgba(2, 9, 23, .08));
}
.focus-room svg {
  display: block;
  width: 1.25em;
  height: 1.25em;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.7;
  stroke-linejoin: round;
  stroke-linecap: round;
  flex: none;
}
.focus-room :is(button, a, input):focus-visible,
.focus-modal button:focus-visible {
  outline: 2px solid var(--focus-accent);
  outline-offset: 3px;
}
.focus-topbar, .focus-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-inline: var(--gutter);
  z-index: 20;
}
.focus-topbar {
  padding-top: max(clamp(1rem, 3dvh, 2.5rem), env(safe-area-inset-top));
  font-size: clamp(1rem, 1.35vw, 1.25rem);
}
.focus-top-actions, .focus-brand, .focus-scenes, .focus-scenes span,
.focus-round, .focus-topbar button, .focus-bg-arrow {
  display: inline-flex;
  align-items: center;
}
.focus-brand {
  text-decoration: none;
  gap: .52em;
  font-size: 1.14em;
  line-height: 1.3;
  min-height: 44px;
  color: inherit;
}
.focus-brand svg {
  color: var(--focus-accent);
  width: 1.65em;
  height: 1.65em;
}
.focus-top-actions { gap: clamp(.25rem, 1vw, 1.25rem); }
.focus-topbar button, .focus-bg-arrow, .focus-modes button {
  color: inherit;
  font-size: inherit;
  border: 0;
  background: transparent;
  min-height: 44px;
  justify-content: center;
  transition: color .18s ease;
}
.focus-top-button, .focus-bg-arrow { width: 44px; }
.focus-top-actions .focus-presence {
  font-size: .88em;
  gap: .48em;
  white-space: nowrap;
}
.focus-presence::after {
  content: '';
  width: 1px;
  height: 1.1em;
  background: rgba(255, 255, 255, .33);
  margin-left: .85em;
}
.focus-host {
  width: .38em;
  height: .38em;
  border-radius: 50%;
  background: #a3deb4;
}
.focus-brand:hover, .focus-topbar button:hover, .focus-bg-arrow:hover,
.focus-topbar button[aria-expanded=true], .focus-topbar .playing { color: var(--focus-accent); }

.focus-shell {
  display: flex;
  align-items: center;
  padding: 1rem 0;
  min-width: 0;
}
.focus-primary {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 42%;
  margin-left: 7.5%;
  text-align: center;
}
.focus-modes {
  display: flex;
  align-items: center;
  gap: clamp(1.2rem, 2.8vw, 3rem);
  font-size: clamp(1rem, 1.5vw, 1.35rem);
  color: var(--focus-soft);
}
.focus-modes button { position: relative; min-width: 2.4em; }
.focus-modes button[aria-pressed=true],
.focus-modes button:hover { color: var(--focus-accent); }
.focus-modes button[aria-pressed=true]::after {
  content: '';
  position: absolute;
  inset: auto -3% 0;
  height: .29em;
  background: currentColor;
  clip-path: polygon(0 52%, 36% 9%, 75% 4%, 100% 36%, 80% 49%, 90% 74%, 54% 60%, 2% 98%);
}
.focus-time {
  margin: clamp(.75rem, 3.2dvh, 2.2rem) 0 .12em;
  font: 500 var(--clock)/1.13 var(--mono);
  letter-spacing: -.045em;
  font-variant-numeric: tabular-nums;
}
.focus-time strong { font: inherit; display: block; }
.focus-rail {
  position: relative;
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: calc(var(--clock) * 2.76);
  height: 14px;
}
.focus-rail i { width: 1px; height: 4px; background: rgba(255, 251, 239, .32); }
.focus-rail i:nth-child(5n + 1) { height: 10px; background: var(--focus-soft); }
.focus-rail i.elapsed, .focus-rail b { background: var(--focus-accent); }
.focus-rail b {
  position: absolute;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  transform: translateX(-50%);
  box-shadow: 0 0 10px var(--focus-accent);
  transition: left .25s linear;
}
.focus-task {
  display: inline-flex;
  align-items: center;
  max-width: 94%;
  gap: .55em;
  margin-top: clamp(.75rem, 3.3dvh, 2.25rem);
  min-height: 42px;
  font-size: clamp(1rem, 1.5vw, 1.35rem);
  cursor: text;
}
.focus-task svg { width: .98em; height: .98em; color: var(--focus-soft); }
.focus-task-field {
  position: relative;
  display: grid;
  min-width: 0;
  max-width: 100%;
  border-bottom: 1px solid transparent;
}
.focus-task-field:focus-within { border-color: var(--focus-accent); }
.focus-task-field span, .focus-task-field input {
  grid-area: 1 / 1;
  min-width: 0;
  font: inherit;
  line-height: 1.6;
  padding: .1em .15em;
  white-space: pre;
}
.focus-task-field span { visibility: hidden; overflow: hidden; }
.focus-task-field input {
  position: absolute;
  inset: 0;
  width: 100%;
  text-align: center;
  text-overflow: ellipsis;
  color: inherit;
  background: transparent;
  border: 0;
  border-radius: 0;
}
.focus-task-field input::placeholder { color: var(--focus-soft); }
.focus-task-field input:focus { text-overflow: clip; }
.focus-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: .64em;
  min-height: clamp(3rem, 6.6dvh, 4rem);
  min-width: 9.5em;
  margin-top: clamp(.9rem, 4.2dvh, 2.6rem);
  padding: 0 1.9em;
  font-size: clamp(1rem, 1.45vw, 1.3rem);
  font-weight: 600;
  background: var(--focus-accent);
  color: #2b2115;
  border: none;
  border-radius: 99px;
  transition: color .25s, background .25s, transform .2s;
}
.focus-toggle svg { width: .85em; fill: currentColor; stroke: none; }
.focus-room--running .focus-toggle {
  background: rgba(11, 17, 30, .56);
  color: var(--focus-soft);
  font-weight: 400;
}
.focus-toggle:hover { transform: translateY(-2px); filter: brightness(1.07); }
.focus-footer {
  color: var(--focus-soft);
  font-size: clamp(.875rem, 1.2vw, 1.05rem);
  padding-bottom: max(clamp(1rem, 3dvh, 2.5rem), env(safe-area-inset-bottom));
}
.focus-scenes span { gap: .55em; margin-right: .6em; }
.focus-round { gap: .48em; }
.focus-round span { margin-right: .36em; }
.focus-round i { width: 7px; height: 7px; border: 1px solid; border-radius: 50%; }
.focus-round .filled { background: var(--focus-accent); border-color: var(--focus-accent); }
.focus-topbar, .focus-modes, .focus-footer, .focus-task {
  transition: opacity .5s ease, transform .5s ease;
}
.focus-room--immersive :is(.focus-topbar, .focus-modes, .focus-footer, .focus-task.empty) {
  opacity: 0;
  pointer-events: none;
}
.focus-room--immersive .focus-task svg { visibility: hidden; }
.focus-room--immersive .focus-task { transform: translateX(-.765em); }
.focus-room--immersive, .focus-room--immersive * { cursor: none; }
:global(body:has(.focus-room--immersive) .animated-cursor) { visibility: hidden; }
.focus-phase-status {
  position: fixed;
  inset: clamp(4.5rem, 10dvh, 6.5rem) 1rem auto;
  z-index: 21;
  text-align: center;
  pointer-events: none;
}
.focus-phase-status span {
  display: inline-block;
  max-width: 100%;
  padding: .55rem .95rem;
  border-radius: 12px;
  background: #151c28;
  color: #fff;
  font-size: .9375rem;
}
.focus-dock {
  position: fixed;
  right: var(--gutter);
  top: max(5rem, 12dvh);
  z-index: 16;
  display: flex;
  align-items: flex-start;
  gap: 1rem;
}
.focus-dock .floating-window {
  position: relative;
  max-height: min(100dvh - 10rem, 75dvh);
  max-width: calc(100vw - 2 * var(--gutter));
}
.focus-dock .floating-window:focus-within { z-index: 1201; }
.focus-dock .focus-music-window { order: -1; }
@media (min-width: 1320px) and (max-width: 1520px) {
  .focus-dock:has(.focus-music-window):has(.focus-chat-window) .floating-window { max-width: 24vw; }
}
.focus-modal__head button, .focus-task-form button {
  border: 1px solid var(--focus-border);
  background: rgba(255, 255, 255, .07);
  color: #fff;
}
.focus-modal__head button:hover, .focus-task-form button:hover {
  background: rgba(255, 255, 255, .14);
}
.focus-music-panel {
  display: flex;
  flex-direction: column;
  min-height: 0;
  height: 100%;
}
.focus-music-panel__now {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  padding: 0.8rem 0.9rem 0.6rem;
}
.focus-music-panel__state {
  width: 1.55rem;
  height: 1.55rem;
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 50%;
  color: rgba(255, 255, 255, 0.62);
  background: rgba(255, 255, 255, 0.05);
  font-size: 0.58rem;
}
.focus-music-panel__state.playing {
  border-color: rgba(255, 209, 102, 0.42);
  color: var(--focus-accent);
  background: rgba(255, 209, 102, 0.12);
}
.focus-music-panel__now p {
  margin: 0;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.78rem;
  color: #fff;
}
.focus-music-panel__seek {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 0.45rem;
  padding: 0 0.9rem 0.6rem;
}
.focus-music-panel__seek span {
  font-family: var(--mono);
  font-size: 0.62rem;
  color: rgba(255, 255, 255, 0.58);
  min-width: 2rem;
  font-variant-numeric: tabular-nums;
}
.focus-music-panel input[type='range'] {
  width: 100%;
  height: 4px;
  appearance: none;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.16);
  outline: none;
  cursor: pointer;
}
.focus-music-panel input[type='range']::-webkit-slider-thumb {
  appearance: none;
  width: 13px;
  height: 13px;
  border: 2px solid #0b0e13;
  border-radius: 50%;
  background: var(--focus-accent);
  cursor: pointer;
}
.focus-music-panel__controls {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0 0.9rem 0.6rem;
}
.focus-music-panel__controls button {
  width: 2.15rem;
  height: 2.15rem;
  display: grid;
  place-items: center;
  padding: 0;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.07);
  color: rgba(255, 255, 255, 0.8);
  font-size: 0.78rem;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease;
}
.focus-music-panel__controls button:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.16);
  border-color: rgba(255, 255, 255, 0.3);
}
.focus-music-panel__controls button:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}
.focus-music-panel__controls .focus-music-panel__play {
  width: 2.6rem;
  height: 2.6rem;
  background: var(--focus-accent);
  border-color: var(--focus-accent);
  color: #171207;
  font-size: 0.9rem;
}
.focus-music-panel__vol {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  gap: 0.5rem;
  padding: 0 0.9rem 0.75rem;
  font-size: 0.68rem;
  color: rgba(255, 255, 255, 0.62);
}
.focus-music-panel__import {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  padding: 0 0.9rem 0.5rem;
}
.focus-music-panel__import p {
  margin: 0;
  min-width: 0;
  color: #ddd;
  font-size: 0.76rem;
  overflow-wrap: anywhere;
}
.focus-secondary-button {
  flex: none;
  min-height: 2.75rem;
  padding: 0.3rem 0.65rem;
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.09);
  color: #fff;
  font: inherit;
  font-size: 0.76rem;
  cursor: pointer;
}
.focus-secondary-button:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.18);
}
.focus-secondary-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.focus-secondary-button:focus-visible,
.focus-music-panel__track:focus-visible {
  outline: 2px solid var(--focus-accent, #ffd166);
  outline-offset: 2px;
}
.focus-music-panel__list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 0.4rem 0.55rem 0.7rem;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}
.focus-music-panel__local-track {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 0.2rem;
}
.focus-music-panel__local-track .focus-music-panel__track {
  min-width: 0;
  min-height: 2.75rem;
}
.focus-music-panel__album {
  margin: 0.55rem 0.35rem 0.3rem;
  font-family: var(--mono);
  font-size: 0.6rem;
  letter-spacing: 0.14em;
  color: rgba(255, 255, 255, 0.45);
  text-transform: uppercase;
}
.focus-music-panel__track {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  width: 100%;
  padding: 0.42rem 0.55rem;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: rgba(255, 255, 255, 0.78);
  font-size: 0.76rem;
  text-align: left;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;
}
.focus-music-panel__track span {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.focus-music-panel__track:hover {
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
}
.focus-music-panel__track.active {
  color: var(--focus-accent);
  background: rgba(255, 209, 102, 0.1);
}
.focus-music-panel__track i {
  font-style: normal;
  font-size: 0.6rem;
  flex: 0 0 auto;
}
@media (max-height: 560px) {
  .focus-music-panel {
    height: auto;
  }
  .focus-music-panel__list {
    flex: none;
    overflow: visible;
  }
}
.focus-panel {
  padding: 1.15rem;
  border: 1px solid var(--focus-border);
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.055);
  backdrop-filter: blur(18px);
}
.focus-panel--wide { grid-column: span 2; }
.focus-panel h3 {
  margin: 0 0 0.95rem;
  font-size: 0.92rem;
  font-weight: 500;
}
.focus-panel h3::after {
  content: '';
  display: block;
  width: 1.6rem;
  height: 2px;
  margin-top: 0.55rem;
  border-radius: 999px;
  background: var(--focus-accent);
}
.focus-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.5rem;
}
.focus-stats div {
  display: grid;
  gap: 0.25rem;
  padding: 0.75rem;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.05);
}
.focus-stats strong {
  font-family: var(--mono);
  font-size: 1.2rem;
}
.focus-stats span,
.focus-hint,
.focus-song {
  color: rgba(255, 255, 255, 0.62);
  font-size: 0.74rem;
}
.focus-hint,
.focus-song {
  margin: 0.85rem 0 0;
  line-height: 1.5;
}
.focus-music {
  display: grid;
  gap: 0.75rem;
}
.focus-music__row {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  min-width: 0;
}
.focus-music__row .focus-song {
  flex: 1;
  min-width: 0;
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.focus-music__state {
  width: 1.55rem;
  height: 1.55rem;
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 50%;
  color: rgba(255, 255, 255, 0.62);
  background: rgba(255, 255, 255, 0.05);
  font-size: 0.58rem;
}
.focus-music__state.playing {
  border-color: rgba(255, 209, 102, 0.42);
  color: var(--focus-accent);
  background: rgba(255, 209, 102, 0.12);
}
.focus-setting--music {
  margin-bottom: 0;
}
.focus-song-fade-enter-active,
.focus-song-fade-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.focus-song-fade-enter-from,
.focus-song-fade-leave-to {
  opacity: 0;
  transform: translateY(4px);
}
.focus-setting,
.focus-switch {
  display: grid;
  gap: 0.55rem;
  margin-bottom: 0.95rem;
  color: rgba(255, 255, 255, 0.74);
  font-size: 0.78rem;
}
.focus-setting input[type='range'] {
  width: 100%;
  height: 4px;
  appearance: none;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.16);
  outline: none;
}
.focus-setting input[type='range']::-webkit-slider-thumb {
  width: 15px;
  height: 15px;
  border: 2px solid #0b0e13;
  border-radius: 50%;
  background: var(--focus-accent);
  appearance: none;
  cursor: pointer;
}
.focus-switch {
  grid-template-columns: auto 1fr;
  align-items: center;
  margin-bottom: 0;
}
.focus-switch input {
  width: 1rem;
  height: 1rem;
  accent-color: var(--focus-accent);
}
.focus-notification-setting {
  margin: 0.7rem 0;
}
.focus-notification-setting .focus-hint {
  margin: 0.35rem 0 0;
}
.focus-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: grid;
  place-items: center;
  padding: clamp(0.7rem, 2vw, 1.2rem);
  background: rgba(7, 9, 12, 0.70);
  backdrop-filter: blur(8px);
}
.focus-modal {
  width: min(1060px, 100%);
  min-width: 0;
  max-height: min(90dvh, 900px);
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 20px;
  background: var(--focus-glass-strong);
  box-shadow: 0 28px 90px rgba(0, 0, 0, 0.46);
}
.focus-modal__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1.1rem 1.25rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.10);
}
.focus-modal__head p {
  margin: 0 0 0.2rem;
  font-family: var(--mono);
  font-size: 0.64rem;
  letter-spacing: 0.22em;
  color: rgba(255, 255, 255, 0.55);
}
.focus-modal__head h2 {
  margin: 0;
  font-size: 1.2rem;
}
.focus-modal__head button {
  width: 2.4rem;
  height: 2.4rem;
  display: grid;
  place-items: center;
  padding: 0;
  border-radius: 50%;
}
.focus-modal__actions {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  flex-wrap: wrap;
  justify-content: flex-end;
}
.focus-modal__actions button {
  height: 2.4rem;
  width: auto;
  min-width: 2.4rem;
  padding: 0 0.85rem;
  border-radius: 999px;
  font-size: 0.78rem;
  white-space: nowrap;
}
.focus-modal__actions button:last-child {
  width: 2.4rem;
  padding: 0;
  border-radius: 50%;
}
.focus-modal__body {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.9rem;
  padding: 1.1rem;
  overflow: auto;
}
.focus-heatmap {
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  gap: 4px;
}
.focus-heatmap__cell {
  aspect-ratio: 1;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.08);
}
.focus-heatmap__cell.level-1 { background: rgba(255, 209, 102, 0.24); }
.focus-heatmap__cell.level-2 { background: rgba(255, 209, 102, 0.44); }
.focus-heatmap__cell.level-3 { background: rgba(255, 209, 102, 0.64); }
.focus-heatmap__cell.level-4 { background: rgba(255, 209, 102, 0.82); }
.focus-heatmap__cell.level-5 { background: #ffd166; }
.focus-goal {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: rgba(255, 255, 255, 0.74);
  font-size: 0.79rem;
}
.focus-goal strong {
  font-family: var(--mono);
  color: var(--focus-accent);
}
.focus-progress {
  height: 7px;
  margin: 0.55rem 0 0.95rem;
  overflow: hidden;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.10);
}
.focus-progress i {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--focus-accent);
  transition: width 0.3s ease;
}
.focus-task-list {
  display: grid;
  gap: 0.45rem 0.6rem;
  max-height: 190px;
  overflow: auto;
}
.focus-task-item {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 0.6rem;
  padding: 0.55rem;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.06);
  font-size: 0.78rem;
}
.focus-task-item input {
  width: 0.95rem;
  height: 0.95rem;
  accent-color: var(--focus-accent);
}
.focus-task-item span.done {
  color: rgba(255, 255, 255, 0.42);
  text-decoration: line-through;
}
.focus-task-item button,
.focus-task-form button {
  border: 0;
  color: rgba(255, 255, 255, 0.55);
}
.focus-task-item button {
  background: transparent;
  cursor: pointer;
  font-size: 0.7rem;
}
.focus-task-item button:hover { color: #fff; }
.focus-task-form {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 0.5rem;
  margin-top: 0.75rem;
}
.focus-task-form input {
  height: 2.35rem;
  min-width: 0;
  padding: 0 0.7rem;
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.07);
  color: #fff;
  outline: none;
  transition: border-color 0.2s ease;
}
.focus-task-form input:focus { border-color: var(--focus-accent); }
.focus-task-form button {
  width: 2.35rem;
  height: 2.35rem;
  display: grid;
  place-items: center;
  padding: 0;
  border-radius: 10px;
  color: #fff;
}
.focus-week {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 0.45rem;
  height: 150px;
  align-items: end;
  padding-bottom: 2.2rem;
}
.focus-week div {
  position: relative;
  height: calc(100% - 2.2rem);
  display: grid;
  align-items: end;
}
.focus-week i {
  display: block;
  min-height: 4px;
  border-radius: 5px 5px 0 0;
  background: linear-gradient(180deg, var(--focus-accent), rgba(255, 209, 102, 0.28));
}
.focus-week span,
.focus-week small {
  position: absolute;
  top: calc(100% + 0.35rem);
  left: 50%;
  transform: translateX(-50%);
  color: rgba(255, 255, 255, 0.58);
  font-size: 0.63rem;
}
.focus-week small { top: calc(100% + 1rem); }
/* 竖屏把数字放在背景人物下方。打开面板时给列表和输入框留出独立空间。 */
@media (max-width: 980px) {
  .focus-room { --gutter: clamp(.9rem, 4vw, 2rem); }
  .focus-room.has-panel .focus-shell {
    flex-direction: column;
    justify-content: center;
    gap: 1rem;
  }
  .focus-dock {
    position: relative;
    inset: auto;
    width: min(440px, calc(100% - var(--gutter) * 2));
  }
  .focus-dock .floating-window {
    min-width: 100%;
    max-width: 100%;
    max-height: max(320px, calc(100dvh - 27rem));
  }
  .focus-room.has-panel .focus-primary {
    --clock: clamp(3rem, 8dvh, 4.6rem);
    width: min(90%, 460px);
    margin: 0;
  }
  .has-panel .focus-time, .has-panel .focus-task, .has-panel .focus-toggle { margin-top: .45rem; }
  .has-panel .focus-toggle { min-height: 2.75rem; }
}
@media (max-width: 760px), (max-aspect-ratio: 4/5) {
  .focus-room { --clock: clamp(4.75rem, min(19vw, 11dvh), 7rem); }
  .focus-background { object-position: 61% center; }
  .focus-overlay {
    background: linear-gradient(0deg, rgba(6, 14, 29, .95), rgba(6, 16, 30, .66) 50%, rgba(6, 16, 30, .46) 58%, rgba(8, 16, 28, .05) 71%, rgba(6, 10, 19, .70));
  }
  .focus-top-actions { gap: 0; }
  .focus-topbar, .focus-footer { font-size: .94rem; }
  .focus-primary { width: 100%; margin: 0; }
  .focus-room:not(.has-panel) .focus-shell {
    justify-content: center;
    padding-top: clamp(1rem, 29dvh, 23rem);
    padding-inline: var(--gutter);
  }
  .focus-room.has-panel .focus-overlay { background: rgba(5, 14, 28, .53); }
  .focus-modal__body { grid-template-columns: minmax(0, 1fr); }
  .focus-panel--wide { grid-column: auto; }
  .focus-week { height: 130px; }
}
@media (max-width: 540px) {
  .focus-topbar { padding-top: max(10px, env(safe-area-inset-top)); }
  .focus-footer { padding-bottom: max(10px, env(safe-area-inset-bottom)); }
  .focus-brand { gap: .3em; font-size: 1.06em; }
  .focus-brand svg { width: 1.35em; height: 1.35em; }
  .focus-presence::after { margin-left: .35em; }
  .focus-footer { font-size: .82rem; }
  .focus-round { gap: 5px; }
  .focus-round i { width: 6px; height: 6px; }
  .focus-scenes span { margin-right: .2em; }
  .focus-modal__head {
    flex-direction: column;
    align-items: stretch;
    gap: .55rem;
    padding: .9rem;
  }
  .focus-modal__actions { justify-content: flex-start; }
  .focus-modal__actions button:last-child { margin-left: auto; }
  .focus-modal__body { padding: .75rem; }
  .focus-panel { min-width: 0; padding: .85rem; }
}
@media (max-width: 365px) {
  .focus-room { --gutter: .65rem; }
  .focus-top-actions .focus-presence { gap: .25em; }
  .focus-presence::after { display: none; }
  .focus-round span { margin: 0; }
}
@media (max-width: 980px) and (max-height: 760px) {
  .focus-room.has-panel .focus-shell { padding: .45rem 0; gap: .65rem; }
  .has-panel .focus-modes { display: none; }
  .has-panel .focus-task { min-height: 34px; }
  .has-panel .focus-time { margin-top: 0; }
  .has-panel .focus-dock .floating-window { max-height: max(280px, calc(100dvh - 20rem)); }
  .has-panel .focus-dock :deep(.floating-window__header) { padding-block: .45rem; }
}
@media (min-width: 981px) and (max-height: 610px) {
  .focus-dock { top: 4rem; }
}
@media (max-height: 610px) {
  .focus-room { --clock: clamp(3.75rem, 14dvh, 5rem); }
  .focus-shell { padding-block: .5rem; }
  .focus-time, .focus-task, .focus-toggle { margin-top: .5rem; }
  .focus-topbar { padding-top: .45rem; }
  .focus-footer { padding-bottom: .45rem; }
  .focus-dock .floating-window { max-height: calc(100dvh - 8rem); }
}
@media (max-height: 500px) and (orientation: landscape) {
  .focus-room:not(.has-panel) .focus-shell { padding-top: 0; justify-content: flex-start; }
  .focus-room:not(.has-panel) .focus-primary { width: 48%; margin-left: 3%; }
  .focus-topbar, .focus-footer { padding-block: 0; }
  .focus-modes { gap: .95rem; font-size: .9rem; }
  .focus-task { min-height: 32px; }
  .focus-toggle { min-height: 40px; }
  .focus-overlay { background: linear-gradient(90deg, rgba(6, 14, 29, .68), rgba(6, 14, 29, .2)); }
}
@media (prefers-reduced-motion: reduce) {
  .focus-room *, .focus-room *::after { transition: none; }
}
</style>
