import { describe, expect, it } from 'vitest'
import { formatBytes, formatDuration, isHttpUrl, isVideoType } from './videoUtils'

describe('isVideoType', () => {
  it('识别视频 MIME 类型', () => {
    expect(isVideoType('video/mp4')).toBe(true)
    expect(isVideoType('video/webm')).toBe(true)
    expect(isVideoType('video/quicktime')).toBe(true)
  })

  it('排除非视频类型', () => {
    expect(isVideoType('image/png')).toBe(false)
    expect(isVideoType('audio/mpeg')).toBe(false)
    expect(isVideoType('')).toBe(false)
  })
})

describe('isHttpUrl', () => {
  it('识别 http(s) 地址', () => {
    expect(isHttpUrl('https://x.cn/a.mp4')).toBe(true)
    expect(isHttpUrl('http://x.cn/a.webm')).toBe(true)
    expect(isHttpUrl('  https://x.cn  ')).toBe(true)
  })

  it('排除其它输入', () => {
    expect(isHttpUrl('ftp://x.cn/a')).toBe(false)
    expect(isHttpUrl('a.mp4')).toBe(false)
    expect(isHttpUrl('')).toBe(false)
  })
})

describe('formatBytes', () => {
  it('按单位格式化', () => {
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(2048)).toBe('2.0 KB')
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.0 MB')
    expect(formatBytes(3 * 1024 * 1024 * 1024)).toBe('3.00 GB')
  })

  it('处理非法输入', () => {
    expect(formatBytes(-1)).toBe('0 B')
    expect(formatBytes(Number.NaN)).toBe('0 B')
  })
})

describe('formatDuration', () => {
  it('短时长为 MM:SS', () => {
    expect(formatDuration(0)).toBe('0:00')
    expect(formatDuration(95)).toBe('1:35')
    expect(formatDuration(59.4)).toBe('0:59')
  })

  it('长时长为 H:MM:SS', () => {
    expect(formatDuration(3661)).toBe('1:01:01')
  })

  it('处理非法输入', () => {
    expect(formatDuration(-1)).toBe('0:00')
    expect(formatDuration(Number.NaN)).toBe('0:00')
  })
})
