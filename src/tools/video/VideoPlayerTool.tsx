import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { CheckCircle2, CircleAlert, Eraser, Film, Maximize, Minimize, Pause, Play, Radio, ShieldCheck, Volume2, VolumeX } from 'lucide-react'
import Hls from 'hls.js'
import flvjs from 'flv.js'
import { useI18n } from '../../i18n/context'
import type { TranslationKey } from '../../i18n/dictionary'
import { probeVideo } from './probeVideo'
import { detectStreamFormat, formatBytes, formatDuration, isHttpUrl } from './videoUtils'
import type { StreamFormat } from './videoUtils'
import './videoShared.css'

type NoticeTone = 'neutral' | 'success' | 'error'

interface Notice {
  tone: NoticeTone
  key: TranslationKey
  vars?: Record<string, string | number>
}

/** 媒体来源类型：普通视频走原生 <video>，m3u8/flv 走 MSE 库 */
type MediaKind = StreamFormat | 'native'

export default function VideoPlayerTool() {
  const { t } = useI18n()
  const [notice, setNotice] = useState<Notice>({ tone: 'neutral', key: 'vplayer.noticeInitial' })
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState(0)
  const [url, setUrl] = useState('')
  const [mediaKind, setMediaKind] = useState<MediaKind | null>(null)
  const [meta, setMeta] = useState<{ width: number; height: number; duration: number } | null>(null)
  const [live, setLive] = useState(false)
  const [urlInput, setUrlInput] = useState('')
  const [controlsVisible, setControlsVisible] = useState(true)
  const [playing, setPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [seekValue, setSeekValue] = useState(0)
  const [seeking, setSeeking] = useState(false)
  const [muted, setMuted] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const hideTimerRef = useRef<number | null>(null)
  const hlsRef = useRef<Hls | null>(null)
  const flvRef = useRef<ReturnType<typeof flvjs.createPlayer> | null>(null)

  useEffect(() => {
    return () => {
      if (url) URL.revokeObjectURL(url)
    }
  }, [url])

  useEffect(() => {
    return () => {
      if (hideTimerRef.current !== null) window.clearTimeout(hideTimerRef.current)
    }
  }, [])

  // 按媒体格式把 url 接到 <video>：原生 / hls.js / flv.js。切换或卸载时销毁旧实例。
  useEffect(() => {
    const v = videoRef.current
    if (!v || !url) return
    if (mediaKind === 'hls') {
      if (Hls.isSupported()) {
        const hls = new Hls()
        hlsRef.current = hls
        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (data.fatal) setNotice({ tone: 'error', key: 'vplayer.errorMedia', vars: { detail: data.details } })
        })
        hls.loadSource(url)
        hls.attachMedia(v)
      } else if (v.canPlayType('application/vnd.apple.mpegurl')) {
        // Safari 原生支持 HLS
        v.srcObject = null
        v.src = url
        v.load()
      } else {
        setNotice({ tone: 'error', key: 'vplayer.errorHls' })
      }
    } else if (mediaKind === 'flv') {
      if (flvjs.isSupported()) {
        const player = flvjs.createPlayer(
          { type: 'flv', url, isLive: false },
          { enableWorker: false, accurateSeek: true, fixAudioTimestampGap: true },
        )
        flvRef.current = player
        player.on(flvjs.Events.ERROR, (_type, detail) => {
          setNotice({ tone: 'error', key: 'vplayer.errorMedia', vars: { detail: String(detail) } })
        })
        player.attachMediaElement(v)
        player.load()
      } else {
        setNotice({ tone: 'error', key: 'vplayer.errorMedia', vars: { detail: 'flv' } })
      }
    } else {
      v.srcObject = null
      v.src = url
      v.load()
    }
    return () => {
      teardownMedia()
    }
  }, [url, mediaKind])

  // 销毁 hls/flv 实例并复位 <video>，避免切换来源时残留 MediaSource。
  function teardownMedia() {
    if (hlsRef.current) {
      try { hlsRef.current.destroy() } catch { /* 忽略销毁异常 */ }
      hlsRef.current = null
    }
    if (flvRef.current) {
      try { flvRef.current.destroy() } catch { /* 忽略销毁异常 */ }
      flvRef.current = null
    }
    const v = videoRef.current
    if (v) {
      v.pause()
      v.removeAttribute('src')
      v.srcObject = null
      v.load()
    }
  }

  // 自建控制条与左上角 HUD 共用 controlsVisible，二者严格同步显隐。
  // 显隐逻辑：暂停时常显；播放中无鼠标操作 ~3s 后自动隐藏；鼠标移入/移动即显示并重置计时；
  // 鼠标离开且仍在播放则隐藏。
  function scheduleHide() {
    if (hideTimerRef.current !== null) window.clearTimeout(hideTimerRef.current)
    hideTimerRef.current = window.setTimeout(() => {
      hideTimerRef.current = null
      const v = videoRef.current
      if (v && !v.paused) setControlsVisible(false)
    }, 3000)
  }

  function showControls() {
    setControlsVisible(true)
    scheduleHide()
  }

  function hideControlsIfPlaying() {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current)
      hideTimerRef.current = null
    }
    const v = videoRef.current
    if (v && !v.paused) setControlsVisible(false)
  }

  function handleMouseLeave() {
    hideControlsIfPlaying()
  }

  function togglePlay() {
    const v = videoRef.current
    if (!v) return
    if (v.paused) void v.play()
    else v.pause()
  }

  function handlePlay() {
    setPlaying(true)
    showControls()
  }

  function handlePause() {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current)
      hideTimerRef.current = null
    }
    setPlaying(false)
    setControlsVisible(true)
  }

  function handleTimeUpdate() {
    const v = videoRef.current
    if (!v) return
    setCurrentTime(v.currentTime)
    if (!seeking && v.duration) setSeekValue((v.currentTime / v.duration) * 100)
  }

  // 同步时长与直播态：直播流 duration 为 Infinity（非有限值）。
  function syncDuration() {
    const v = videoRef.current
    if (!v) return
    const d = v.duration
    const finite = Number.isFinite(d)
    setLive(!finite && d > 0)
    setDuration(finite ? d : 0)
  }

  function handleSeek(e: ChangeEvent<HTMLInputElement>) {
    const v = videoRef.current
    if (!v || !duration) return
    const pct = Number(e.target.value)
    setSeeking(true)
    setSeekValue(pct)
    v.currentTime = (pct / 100) * duration
  }

  function handleSeeked() {
    setSeeking(false)
  }

  function toggleMute() {
    const v = videoRef.current
    if (!v) return
    v.muted = !v.muted
    setMuted(v.muted)
  }

  function toggleFullscreen() {
    const el = frameRef.current
    if (!el) return
    if (document.fullscreenElement) void document.exitFullscreen()
    else void el.requestFullscreen()
  }

  useEffect(() => {
    const onFullscreen = () => setFullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', onFullscreen)
    return () => document.removeEventListener('fullscreenchange', onFullscreen)
  }, [])

  // 统一复位播放态（载入新来源时调用）
  function resetPlaybackState() {
    setMeta(null)
    setLive(false)
    setControlsVisible(true)
    setPlaying(false)
    setCurrentTime(0)
    setDuration(0)
    setSeekValue(0)
    setSeeking(false)
    setMuted(false)
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    const fmt = detectStreamFormat(file.type, file.name)
    if (!fmt) {
      setNotice({ tone: 'error', key: 'video.errorNotVideo' })
      return
    }
    const nextUrl = URL.createObjectURL(file)
    setFileName(file.name)
    setFileSize(file.size)
    setMediaKind(fmt)
    setUrl(nextUrl)
    resetPlaybackState()
    setNotice({ tone: 'success', key: 'vplayer.noticeLoaded', vars: { name: file.name } })
    // 只有普通视频能用原生 <video> 读元数据；m3u8/flv 的时长/分辨率由播放器在播放时给出。
    if (fmt === 'video') {
      try {
        setMeta(await probeVideo(file))
      } catch {
        setMeta(null)
      }
    }
  }

  function handleStreamUrl(e: FormEvent) {
    e.preventDefault()
    const raw = urlInput.trim()
    if (!isHttpUrl(raw)) {
      setNotice({ tone: 'error', key: 'vplayer.errorUrl' })
      return
    }
    let normalized: string
    try {
      normalized = new URL(raw).href
    } catch {
      setNotice({ tone: 'error', key: 'vplayer.errorUrl' })
      return
    }
    // 按 URL 识别格式（无扩展名时兜底为普通视频）
    setFileName(raw)
    setFileSize(0)
    setMediaKind(detectStreamFormat('', raw) ?? 'video')
    setUrl(normalized)
    resetPlaybackState()
    setNotice({ tone: 'success', key: 'vplayer.noticeLoaded', vars: { name: raw } })
  }

  function reset() {
    if (fileInputRef.current) fileInputRef.current.value = ''
    setUrl('')
    setMediaKind(null)
    setFileName('')
    setFileSize(0)
    setUrlInput('')
    resetPlaybackState()
    setNotice({ tone: 'neutral', key: 'vplayer.noticeCleared' })
  }

  return (
    <div className="vid-tool">
      <div className="vid-notice" data-tone={notice.tone} role="status" aria-live="polite" aria-atomic="true">
        {notice.tone === 'success'
          ? <CheckCircle2 size={16} />
          : notice.tone === 'error'
            ? <CircleAlert size={16} />
            : <Film size={16} />}
        <span>
          {t(notice.key, notice.vars)}
          {notice.vars?.detail != null && (
            <span className="vid-notice-detail">
              {t('vplayer.errorDetail')}：<span className="vid-notice-detail-code">{String(notice.vars.detail)}</span>
            </span>
          )}
        </span>
      </div>

      <label className="vid-drop" data-loaded={!!url} htmlFor="vplayer-file">
        <input
          ref={fileInputRef}
          id="vplayer-file"
          type="file"
          accept="video/*,.flv,.m3u8,application/vnd.apple.mpegurl,video/x-flv"
          onChange={handleFile}
          aria-label={t('video.selectAria')}
        />
        <span className="vid-drop-title"><Film size={16} />{t('video.dropTitle')}</span>
        <p className="vid-drop-hint">{t('video.dropHint')}</p>
        {fileName && (
          <p className="vid-filemeta">
            <span className="vid-filemeta-name">{fileName}</span>
            {fileSize > 0 && <span className="vid-filemeta-sub">{formatBytes(fileSize)}</span>}
          </p>
        )}
      </label>

      <form className="vid-url" onSubmit={handleStreamUrl}>
        <p className="vid-section-title"><Radio size={14} />{t('vplayer.urlTitle')}</p>
        <div className="vid-url-row">
          <input
            className="vid-url-input"
            type="text"
            inputMode="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder={t('vplayer.urlPlaceholder')}
            aria-label={t('vplayer.urlTitle')}
          />
          <button className="button button-ghost" type="submit">
            <Play size={14} />{t('vplayer.loadUrl')}
          </button>
        </div>
      </form>

      <div
        className="vid-video-wrap"
        onMouseEnter={() => {
          if (url) showControls()
        }}
        onMouseMove={() => {
          if (url) showControls()
        }}
        onMouseLeave={handleMouseLeave}
      >
        {url ? (
          <div className="vid-video-frame" ref={frameRef}>
            <video
              ref={videoRef}
              className="vid-video"
              onPlay={handlePlay}
              onPause={handlePause}
              onTimeUpdate={handleTimeUpdate}
              onLoadedMetadata={syncDuration}
              onDurationChange={syncDuration}
              onSeeked={handleSeeked}
              onEnded={handlePause}
              onClick={togglePlay}
              aria-label={t('vplayer.videoAria')}
            />
            <div className="vid-hud" data-visible={controlsVisible} aria-hidden={!controlsVisible}>
              <span className="vid-hud-title">{fileName}</span>
              {meta && <span className="vid-hud-res">{meta.width}×{meta.height}</span>}
              {live && (
                <span className="vid-hud-live">
                  <span className="vid-live-dot" />{t('vplayer.live')}
                </span>
              )}
            </div>
            <div className="vid-controls" data-visible={controlsVisible} aria-hidden={!controlsVisible}>
              <input
                className="vid-seek"
                type="range"
                min={0}
                max={100}
                step={0.1}
                value={seekValue}
                onChange={handleSeek}
                disabled={live || !duration}
                aria-label={t('vplayer.seekAria')}
              />
              <div className="vid-controls-row">
                <button
                  className="vid-ctrl-btn"
                  type="button"
                  onClick={togglePlay}
                  aria-label={playing ? t('vplayer.pause') : t('vplayer.play')}
                  title={playing ? t('vplayer.pause') : t('vplayer.play')}
                >
                  {playing ? <Pause size={16} /> : <Play size={16} />}
                </button>
                <span className="vid-ctrl-time">
                  {formatDuration(currentTime)} / {live ? t('vplayer.live') : formatDuration(duration)}
                </span>
                <span className="vid-ctrl-spacer" />
                <button
                  className="vid-ctrl-btn"
                  type="button"
                  onClick={toggleMute}
                  aria-label={muted ? t('vplayer.unmute') : t('vplayer.mute')}
                  title={muted ? t('vplayer.unmute') : t('vplayer.mute')}
                >
                  {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                </button>
                <button
                  className="vid-ctrl-btn"
                  type="button"
                  onClick={toggleFullscreen}
                  aria-label={fullscreen ? t('vplayer.exitFullscreen') : t('vplayer.fullscreen')}
                  title={fullscreen ? t('vplayer.exitFullscreen') : t('vplayer.fullscreen')}
                >
                  {fullscreen ? <Minimize size={16} /> : <Maximize size={16} />}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="vid-video-empty">{t('vplayer.emptyHint')}</div>
        )}
      </div>

      {meta && (
        <p className="vid-filemeta">
          <span>{t('video.metaDuration')} {formatDuration(meta.duration)}</span>
          <span>{meta.width}×{meta.height}</span>
        </p>
      )}

      <div className="vid-actions">
        <button className="button button-ghost" type="button" onClick={reset} disabled={!url}>
          <Eraser size={14} />{t('video.clear')}
        </button>
      </div>

      <p className="vid-privacy"><ShieldCheck size={14} />{t('video.privacy')}</p>
    </div>
  )
}
