import { describe, expect, it } from 'vitest'
import {
  detectStreamFormat,
  formatBytes,
  formatDuration,
  isFlvName,
  isFlvType,
  isHttpUrl,
  isHlsType,
  isM3u8Name,
  isVideoType,
} from './videoUtils'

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

describe('isHlsType', () => {
  it('识别 HLS MIME', () => {
    expect(isHlsType('application/vnd.apple.mpegurl')).toBe(true)
    expect(isHlsType('application/x-mpegurl')).toBe(true)
    expect(isHlsType('application/mpegurl')).toBe(true)
    expect(isHlsType('application/vnd.apple.MPEGURL')).toBe(true)
  })

  it('排除其它类型', () => {
    expect(isHlsType('video/mp4')).toBe(false)
    expect(isHlsType('')).toBe(false)
  })
})

describe('isFlvType', () => {
  it('识别 FLV MIME', () => {
    expect(isFlvType('video/x-flv')).toBe(true)
    expect(isFlvType('video/flv')).toBe(true)
    expect(isFlvType('video/X-FLV')).toBe(true)
  })

  it('排除其它类型', () => {
    expect(isFlvType('video/mp4')).toBe(false)
    expect(isFlvType('application/octet-stream')).toBe(false)
  })
})

describe('isM3u8Name', () => {
  it('识别 M3U8 文件与 URL', () => {
    expect(isM3u8Name('live.m3u8')).toBe(true)
    expect(isM3u8Name('index.M3U8')).toBe(true)
    expect(isM3u8Name('https://x.cn/hls/index.m3u8')).toBe(true)
    expect(isM3u8Name('https://x.cn/live.m3u8?token=1')).toBe(true)
    expect(isM3u8Name('https://x.cn/live.m3u8#frag')).toBe(true)
  })

  it('排除非 M3U8', () => {
    expect(isM3u8Name('a.mp4')).toBe(false)
    expect(isM3u8Name('movie.m3u8x')).toBe(false)
    expect(isM3u8Name('')).toBe(false)
  })
})

describe('isFlvName', () => {
  it('识别 FLV 文件与 URL', () => {
    expect(isFlvName('rec.flv')).toBe(true)
    expect(isFlvName('https://x.cn/v/rec.flv?x=1')).toBe(true)
  })

  it('排除非 FLV', () => {
    expect(isFlvName('a.mp4')).toBe(false)
    expect(isFlvName('')).toBe(false)
  })
})

describe('isHttpUrl', () => {
  it('识别 http(s) 地址', () => {
    expect(isHttpUrl('https://x.cn/a.m3u8')).toBe(true)
    expect(isHttpUrl('http://x.cn/a.flv')).toBe(true)
    expect(isHttpUrl('  https://x.cn  ')).toBe(true)
  })

  it('排除其它输入', () => {
    expect(isHttpUrl('ftp://x.cn/a')).toBe(false)
    expect(isHttpUrl('a.mp4')).toBe(false)
    expect(isHttpUrl('')).toBe(false)
  })
})

describe('detectStreamFormat', () => {
  it('按 MIME 识别格式', () => {
    expect(detectStreamFormat('application/vnd.apple.mpegurl', 'x')).toBe('hls')
    expect(detectStreamFormat('video/x-flv', 'x')).toBe('flv')
    expect(detectStreamFormat('video/mp4', 'x.mp4')).toBe('video')
  })

  it('按文件名/URL 兜底识别（MIME 未知时）', () => {
    expect(detectStreamFormat('', 'live.m3u8')).toBe('hls')
    expect(detectStreamFormat('', 'https://x.cn/a.m3u8?k=1')).toBe('hls')
    expect(detectStreamFormat('application/octet-stream', 'rec.flv')).toBe('flv')
  })

  it('无法识别时返回 null', () => {
    expect(detectStreamFormat('', 'notes.txt')).toBe(null)
    expect(detectStreamFormat('image/png', 'a.png')).toBe(null)
  })
})
