import { onMounted, onUnmounted } from 'vue'
import { onCursorPreferenceChange, prefersNativeCursor } from '../utils/cursorPreference'

const POINTER_SELECTOR = [
  'a',
  'button',
  '[role="button"]',
  '.router-link-active',
  '.router-link-exact-active',
  '.topbar-nav a',
  '.filter-btn',
  '.search-btn',
  '.code-copy-link',
  '.tag-link',
  '.featured-read',
  '.post-card-read',
  '.archive-title',
  '.nav-prev',
  '.nav-next',
].join(', ')

const TEXT_SELECTOR = 'input, textarea, select, [contenteditable="true"]'
const DISABLED_SELECTOR = '[disabled], .not-allowed'
const CONTENT_FILL = 0.88

/** 与 scripts/generate-cursors.py 中 CURSOR_ANCHORS 对齐 */
function hotspotForAnchor(anchor, size, hx, hy, contentHeight) {
  switch (anchor) {
    case 'center-top':
      return { x: hx, y: hy + Math.round(contentHeight / 2) }
    case 'center':
      return { x: Math.round(size / 2), y: Math.round(size / 2) }
    default:
      return { x: hx, y: hy }
  }
}

function resolveAssetHotspot(info, manifest) {
  if (info.hotspotX != null && info.hotspotY != null) {
    return { x: info.hotspotX, y: info.hotspotY }
  }
  const size = manifest.size || 96
  const hx = manifest.hotspotX ?? 12
  const hy = manifest.hotspotY ?? 12
  const contentHeight = info.contentHeight ?? Math.round(size * CONTENT_FILL)
  return hotspotForAnchor(info.anchor, size, hx, hy, contentHeight)
}

function resolveCursorType(target) {
  if (document.documentElement.classList.contains('cursor-busy')) {
    return 'busy'
  }
  if (!target || target === document.documentElement || target === document.body) {
    return 'normal'
  }
  if (target.closest?.(DISABLED_SELECTOR)) {
    return 'disabled'
  }
  if (target.closest?.(TEXT_SELECTOR)) {
    return 'text'
  }
  if (target.closest?.(POINTER_SELECTOR)) {
    return 'pointer'
  }
  return 'normal'
}

/** 首次移动才下载当前指针的精灵图，静止、离开页面时不再请求动画帧。 */
export function useAnimatedCursor() {
  const enabled = window.matchMedia(
    '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)',
  )
  const root = document.documentElement
  const base = import.meta.env.BASE_URL + 'cursors/'
  const assets = new Map()
  let manifest
  let canvas, ctx, observer, unsubscribe
  let active = false
  let type = ''
  let x = 0,
    y = 0,
    frame = 0,
    raf = 0,
    lastFrame = 0,
    lastMove = 0

  function stop() {
    if (raf) cancelAnimationFrame(raf)
    raf = 0
    root.classList.remove('has-animated-cursor')
    if (canvas) canvas.hidden = true
  }

  function hide() {
    type = ''
    stop()
  }

  function position(asset) {
    canvas.style.transform = 'translate3d(' + (x - asset.x) + 'px,' + (y - asset.y) + 'px,0)'
  }

  function paint(now) {
    const asset = assets.get(type)
    raf = 0
    if (!asset?.sheet || !ctx) return
    if (frame === 0 || now - lastFrame >= asset.ms) {
      const { size, sheet } = asset
      ctx.clearRect(0, 0, size, size)
      ctx.drawImage(sheet, frame * size, 0, size, size, 0, 0, size, size)
      lastFrame = now
      frame = (frame + 1) % asset.frames
    }
    if (now - lastMove < 1000 && asset.frames > 1) raf = requestAnimationFrame(paint)
  }

  function show(asset) {
    if (!canvas) {
      canvas = document.createElement('canvas')
      canvas.className = 'animated-cursor'
      canvas.width = canvas.height = asset.size
      canvas.setAttribute('aria-hidden', 'true')
      ctx = canvas.getContext('2d')
      if (ctx) document.body.appendChild(canvas)
    }
    if (!ctx) return
    position(asset)
    if (!raf) paint(performance.now())
    canvas.hidden = false
    root.classList.add('has-animated-cursor')
  }

  async function load(id) {
    assets.set(id, null)
    try {
      manifest ??= fetch(base + 'manifest.json').then((res) => res.json())
      const config = await manifest
      const info = config.cursors[id]
      const sheet = new Image()
      sheet.decoding = 'async'
      sheet.src = base + info.sheet
      await sheet.decode()
      const asset = {
        sheet,
        size: config.size,
        ms: config.frameMs,
        frames: info.frames,
        ...resolveAssetHotspot(info, config),
      }
      assets.set(id, asset)
      if (id === type && active && !document.hidden) show(asset)
    } catch {
      /* 加载失败时保留系统指针 */
    }
  }

  function update(target) {
    const next = resolveCursorType(target)
    if (next === 'disabled') return hide()
    if (next !== type) {
      stop()
      type = next
      frame = 0
    }
    lastMove = performance.now()
    const asset = assets.get(type)
    if (asset && raf) position(asset)
    else if (asset) show(asset)
    else if (!assets.has(type)) void load(type)
  }

  function move(event) {
    if (document.hidden || event.pointerType !== 'mouse') return
    x = event.clientX
    y = event.clientY
    update(event.target)
  }

  function sync() {
    active = enabled.matches && !prefersNativeCursor()
    if (active) {
      document.addEventListener('pointermove', move, { passive: true })
    } else {
      document.removeEventListener('pointermove', move)
      hide()
    }
  }

  onMounted(() => {
    sync()
    let busy = root.classList.contains('cursor-busy')
    observer = new MutationObserver(() => {
      const next = root.classList.contains('cursor-busy')
      if (busy === next) return
      busy = next
      if (type && active) update(document.elementFromPoint(x, y))
    })
    observer.observe(root, { attributes: true, attributeFilter: ['class'] })
    unsubscribe = onCursorPreferenceChange(sync)
    enabled.addEventListener('change', sync)
    document.addEventListener('pointerleave', hide)
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('blur', hide)
  })

  onUnmounted(() => {
    active = false
    unsubscribe?.()
    observer?.disconnect()
    enabled.removeEventListener('change', sync)
    document.removeEventListener('pointermove', move)
    document.removeEventListener('pointerleave', hide)
    document.removeEventListener('visibilitychange', hide)
    window.removeEventListener('blur', hide)
    hide()
    canvas?.remove()
  })
}
