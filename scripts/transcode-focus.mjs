// node scripts/transcode-focus.mjs [输出目录]
// 由原片离线生成发布文件，避免在构建或浏览器中转码。更换素材时同步更新 videoName 的版本。
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { join, resolve } from 'node:path'
import { mkdirSync } from 'node:fs'
import ffmpeg from 'ffmpeg-static'
import { scenes, videoName } from '../src/utils/focusVideo.js'

const sourceDir = fileURLToPath(new URL('../img/', import.meta.url))
const targetDir = resolve(process.argv[2] || sourceDir)
mkdirSync(targetDir, { recursive: true })

for (const scene of scenes) {
  // 与 object-position 相同的百分比，使封面和竖版视频的主体对齐。
  const x = Math.round((2560 - 960) * scene.position / 100)
  const variants = [
    ['1080', 'scale=1920:1080:flags=lanczos,setsar=1', 23, 1500, 1350],
    ['portrait', `crop=960:1440:${x}:0,setsar=1`, 23, 1050, 950],
    ['2k', null, 20, scene.id === 'programming' ? 1650 : 2400, 1800],
  ]
  for (const [variant, filter, crf, rate, buffer] of variants) {
    const name = videoName(scene, variant)
    console.log(name)
    execFileSync(process.env.FFMPEG_PATH || ffmpeg || 'ffmpeg', [
      '-nostdin', '-hide_banner', '-loglevel', 'error', '-n',
      '-i', join(sourceDir, `pomo-${scene.id}-background-2k.mp4`),
      '-an', '-map_metadata', '-1', ...(filter ? ['-vf', filter] : []),
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'slow',
      '-crf', String(crf), '-threads', '8', '-maxrate', rate + 'k',
      '-bufsize', buffer + 'k', '-movflags', '+faststart', join(targetDir, name),
    ], { stdio: 'inherit' })
  }
}
