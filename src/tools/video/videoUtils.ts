// 纯函数与预设常量，供视频工具组件与单元测试共用（不依赖浏览器/DOM）。

/** 判断是否为视频 MIME 类型 */
export function isVideoType(type: string): boolean {
  return typeof type === 'string' && type.startsWith('video/')
}

/** 判断是否为 http(s) 直链地址（用于直链视频地址输入校验） */
export function isHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test((value || '').trim())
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
