import { imgUrl } from '../data/profile.js'

export const focusStorageKey = 'cyinc-focus-state'
export const scenes = [
  { id: 'focus', label: '灯下自习', position: 61 },
  { id: 'anime', label: '窗边夜读', position: 61 },
  { id: 'programming', label: '书房', position: 78 },
]

export function readFocusState() {
  try {
    return JSON.parse(localStorage.getItem(focusStorageKey)) || {}
  } catch {
    return {}
  }
}

export function sceneIndex(saved) {
  const index = saved.backgroundIndex
  return Number.isInteger(index) && scenes[index] ? index : 1
}

export function videoVariant(width, height, density) {
  if (width / height <= 2 / 3) return 'portrait'
  const large = width >= 1200 && width * density >= 2304
  return large ? '2k' : '1080'
}

export function videoName(scene, variant) {
  return `pomo-${scene.id}-${variant}-v1.mp4`
}

export function videoSource(index) {
  const variant = videoVariant(window.innerWidth, window.innerHeight, window.devicePixelRatio)
  return imgUrl('img/' + videoName(scenes[index], variant))
}

export function releaseVideo(video) {
  if (!video) return
  video.onerror = null
  video.pause()
  video.remove()
  video.removeAttribute('src')
  video.load()
}

let prepared = null
let scheduled = 0

export function takeVideo(index, src) {
  cancelAnimationFrame(scheduled)
  const video = prepared
  prepared = null
  if (video?.getAttribute('src') === src) return video
  releaseVideo(video)

  const next = document.createElement('video')
  next.muted = true
  next.defaultMuted = true
  next.loop = true
  next.playsInline = true
  // 裁剪坐标与手机封面共用焦点，避免开始播放时主体左右跳动。
  next.style.setProperty('--scene-position', scenes[index].position + '%')
  next.preload = 'auto'
  next.poster = imgUrl(`img/pomo-${scenes[index].id}-poster.webp`)
  next.src = src
  return next
}

// 仅在进入自习室时和路由组件并行加载。挂载时接管同一节点，避免重新请求 MP4。
export function prepareFocusVideo() {
  cancelFocusVideo()
  // 先让本轮导航的 JS、CSS 进入请求队列，避免视频挤占计时器的连接。
  scheduled = requestAnimationFrame(() => {
    const index = sceneIndex(readFocusState())
    prepared = takeVideo(index, videoSource(index))
  })
}

export function cancelFocusVideo() {
  cancelAnimationFrame(scheduled)
  releaseVideo(prepared)
  prepared = null
}
