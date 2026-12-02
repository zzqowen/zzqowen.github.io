import { describe, expect, it } from 'vitest'
import {
  AUDIO_BITRATE_K,
  buildTranscodeArgs,
  formatBytes,
  formatDuration,
  getOutputName,
  isVideoType,
  reductionPercent,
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

describe('reductionPercent', () => {
  it('计算降幅', () => {
    expect(reductionPercent(1000, 500)).toBe(50)
    expect(reductionPercent(1000, 900)).toBe(10)
  })

  it('未变小时返回 0', () => {
    expect(reductionPercent(1000, 1000)).toBe(0)
    expect(reductionPercent(1000, 1200)).toBe(0)
    expect(reductionPercent(0, 100)).toBe(0)
  })
})

describe('getOutputName', () => {
  it('替换扩展名为 mp4', () => {
    expect(getOutputName('movie.mkv')).toBe('movie-mp4.mp4')
    expect(getOutputName('clip.MOV')).toBe('clip-mp4.mp4')
    expect(getOutputName('noext')).toBe('noext-mp4.mp4')
  })
})

describe('buildTranscodeArgs', () => {
  it('保留音频且 maxWidth 为 null（转换）时输出 AAC、不缩放', () => {
    expect(buildTranscodeArgs({ crf: 23, keepAudio: true, maxWidth: null, originalWidth: 1920 })).toEqual([
      '-vcodec', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-crf', '23',
      '-preset', 'veryfast',
      '-acodec', 'aac',
      '-b:a', `${AUDIO_BITRATE_K}k`,
    ])
  })

  it('去除音频时追加 -an', () => {
    const args = buildTranscodeArgs({ crf: 28, keepAudio: false, maxWidth: null, originalWidth: 1920 })
    expect(args).toContain('-an')
    expect(args).not.toContain('-acodec')
  })

  it('支持自定义音频码率', () => {
    const args = buildTranscodeArgs({ crf: 18, keepAudio: true, audioBitrateK: 96, maxWidth: null, originalWidth: 1920 })
    expect(args).toContain('-b:a')
    expect(args).toContain('96k')
  })

  it('原始宽度不超过预设时不缩放', () => {
    const args = buildTranscodeArgs({ crf: 26, keepAudio: false, maxWidth: 1280, originalWidth: 960 })
    expect(args).not.toContain('-vf')
    expect(args).toContain('-an')
  })

  it('原始宽度超过预设时按 maxWidth 缩放', () => {
    const args = buildTranscodeArgs({ crf: 28, keepAudio: true, maxWidth: 854, originalWidth: 1920 })
    expect(args).toContain('-vf')
    const vfIndex = args.indexOf('-vf')
    expect(args[vfIndex + 1]).toBe('scale=min(iw\\,854):-2')
  })
})
