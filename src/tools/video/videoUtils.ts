// 纯函数与预设常量，供视频工具组件与单元测试共用（不依赖浏览器/DOM）。

/** 判断是否为视频 MIME 类型 */
export function isVideoType(type: string): boolean {
  return typeof type === 'string' && type.startsWith('video/')
}

/** HLS(M3U8) 常见的 MIME 类型（不同浏览器/来源可能给出其一） */
const HLS_MIME_TYPES = ['application/vnd.apple.mpegurl', 'application/x-mpegurl', 'application/mpegurl'] as const

/** 判断 MIME 是否为 HLS(M3U8) */
export function isHlsType(type: string): boolean {
  if (typeof type !== 'string') return false
  return (HLS_MIME_TYPES as readonly string[]).includes(type.toLowerCase())
}

/** 判断 MIME 是否为 FLV */
export function isFlvType(type: string): boolean {
  if (typeof type !== 'string') return false
  const t = type.toLowerCase()
  return t === 'video/x-flv' || t === 'video/flv'
}

/** 判断文件名/URL 是否为 M3U8 清单（兼容带查询串/片段的 URL） */
export function isM3u8Name(nameOrUrl: string): boolean {
  return typeof nameOrUrl === 'string' && /\.m3u8(?:$|[?#])/i.test(nameOrUrl)
}

/** 判断文件名/URL 是否为 FLV（兼容带查询串/片段的 URL） */
export function isFlvName(nameOrUrl: string): boolean {
  return typeof nameOrUrl === 'string' && /\.flv(?:$|[?#])/i.test(nameOrUrl)
}

/** 判断是否为 http(s) 流地址 */
export function isHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test((value || '').trim())
}

export type StreamFormat = 'hls' | 'flv' | 'video'

/**
 * 综合 MIME 与文件名/URL 判断可播放的流格式。
 * 识别顺序：HLS(M3U8) → FLV → 普通视频；均不匹配返回 null（调用方可按普通视频兜底）。
 */
export function detectStreamFormat(type: string, nameOrUrl: string): StreamFormat | null {
  const t = (typeof type === 'string' ? type : '').toLowerCase()
  if (isHlsType(t) || isM3u8Name(nameOrUrl)) return 'hls'
  if (isFlvType(t) || isFlvName(nameOrUrl)) return 'flv'
  if (isVideoType(t)) return 'video'
  return null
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
