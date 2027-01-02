import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { releaseVideo, takeVideo, videoSource } from '../utils/focusVideo'

export function useFocusBackground(index) {
  const host = ref(null)
  const retryLabel = ref('')
  const orientation = window.matchMedia('(orientation: landscape)')
  let active = null
  let loading = null
  let resume = null
  let rotationTimer

  function showVideo() {
    const src = videoSource(index.value)
    if (loading?.getAttribute('src') === src) return
    releaseVideo(loading)
    loading = null
    resume = null
    retryLabel.value = ''
    if (active?.getAttribute('src') === src) return

    const next = takeVideo(index.value, src)
    loading = next
    // 换景或旋转时先保留原画面，等新视频真的开始播放再替换。
    if (active) next.style.opacity = '0'
    host.value.append(next)

    function fallback(blocked = false) {
      if (next !== loading && next !== active) return
      if (next === active && loading) return
      host.value.style.setProperty('--scene-position', next.style.getPropertyValue('--scene-position'))
      host.value.style.backgroundImage = `url("${next.poster}")`
      retryLabel.value = blocked ? '播放动态背景' : '重试背景视频'
      // 权限限制时保留已缓冲的节点，用户点击后直接续播。
      resume = blocked ? play : null
      if (!blocked) {
        releaseVideo(loading)
        loading = null
      }
      releaseVideo(active)
      active = null
    }

    function reveal() {
      if (loading !== next) return
      const previous = active
      active = next
      loading = null
      next.style.opacity = ''
      host.value.style.backgroundImage = ''
      if (previous && next.animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        previous.pause()
        const fade = next.animate([{ opacity: 0 }, { opacity: 1 }], 300)
        fade.onfinish = fade.oncancel = () => releaseVideo(previous)
      } else {
        releaseVideo(previous)
      }
    }

    function play() {
      retryLabel.value = ''
      resume = null
      next.play().then(reveal, error => {
        if (loading === next) fallback(error.name === 'NotAllowedError')
      })
    }

    next.onerror = () => fallback()
    play()
  }

  function onRotate() {
    clearTimeout(rotationTimer)
    rotationTimer = setTimeout(showVideo, 300)
  }

  onMounted(() => {
    showVideo()
    orientation.addEventListener('change', onRotate)
  })
  watch(index, showVideo)
  onBeforeUnmount(() => {
    orientation.removeEventListener('change', onRotate)
    clearTimeout(rotationTimer)
    releaseVideo(loading)
    releaseVideo(active)
    loading = active = resume = null
  })

  return { host, retryLabel, retryVideo: () => (resume || showVideo)() }
}
