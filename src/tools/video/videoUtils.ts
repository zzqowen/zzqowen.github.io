// 纯函数与预设常量，供视频工具组件与单元测试共用（不依赖浏览器/DOM）。

/** 判断是否为视频 MIME 类型 */
export function isVideoType(type: string): boolean {
  return typeof type === 'string' && type.startsWith('video/')
}

/** 把字节数格式化为人类可读的 B / KB / MB / GB */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B'
  if (bytes < 1024) return `${Math.round(bytes)} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toFixed(1)} KB`
  const mb = kb / 1024
  if (mb < 1024) return `${mb.toFixed(1)} MB`
  return `${(mb / 1024).toFixed(2)} GB`
}

/** 把秒数格式化为 MM:SS 或 H:MM:SS */
export function formatDuration(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return '0:00'
  const s = Math.round(totalSeconds)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
  return `${m}:${String(sec).padStart(2, '0')}`
}

/** 计算相对降幅百分比（0~100），输出更大或相等时返回 0 */
export function reductionPercent(original: number, next: number): number {
  if (!Number.isFinite(original) || original <= 0) return 0
  const ratio = (original - next) / original
  if (ratio <= 0) return 0
  return Math.round(ratio * 100)
}

/** 去掉扩展名，追加 -mp4.mp4 作为输出文件名 */
export function getOutputName(inputName: string): string {
  const base = (inputName || '').replace(/\.[^.]+$/, '') || 'video'
  return `${base}-mp4.mp4`
}

/** 默认 AAC 音频码率（kbps） */
export const AUDIO_BITRATE_K = 128

/** 统一质量档（CRF 越小质量越高、体积越大）：高质量 / 均衡 / 小体积 */
export const VIDEO_QUALITY = [
  { id: 'high', crf: 18 },
  { id: 'balanced', crf: 23 },
  { id: 'small', crf: 28 },
] as const

/** 分辨率预设：null 表示保持原始宽度（等同转换，不缩放），其余为降分辨率压缩（不放大） */
export const RESOLUTION_PRESETS = [
  { id: 'original', maxWidth: null },
  { id: '1080', maxWidth: 1920 },
  { id: '720', maxWidth: 1280 },
  { id: '480', maxWidth: 854 },
] as const

export type VideoQualityId = (typeof VIDEO_QUALITY)[number]['id']
export type ResolutionId = (typeof RESOLUTION_PRESETS)[number]['id']

export interface TranscodeOptions {
  crf: number
  keepAudio: boolean
  audioBitrateK?: number
  /** 最大输出宽度；null 表示不缩放（等同转换） */
  maxWidth: number | null
  /** 原始宽度，用于判断是否需要缩放（避免放大） */
  originalWidth: number
}

/** 构造「转 / 压为 MP4」的 ffmpeg 参数（H.264 + 可选 AAC），必要时按 maxWidth 缩放（不放大） */
export function buildTranscodeArgs(options: TranscodeOptions): string[] {
  const { crf, keepAudio, audioBitrateK = AUDIO_BITRATE_K, maxWidth, originalWidth } = options
  const args: string[] = [
    '-vcodec', 'libx264',
    '-pix_fmt', 'yuv420p',
    '-crf', String(crf),
    '-preset', 'veryfast',
  ]
  if (maxWidth != null && originalWidth > maxWidth) {
    args.push('-vf', `scale=min(iw\\,${maxWidth}):-2`)
  }
  if (keepAudio) args.push('-acodec', 'aac', '-b:a', `${audioBitrateK}k`)
  else args.push('-an')
  return args
}
