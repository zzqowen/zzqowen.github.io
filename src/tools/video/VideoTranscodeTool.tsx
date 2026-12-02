import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { CheckCircle2, CircleAlert, Download, Eraser, Film, Gauge, ShieldCheck } from 'lucide-react'
import { useI18n } from '../../i18n/context'
import type { TranslationKey } from '../../i18n/dictionary'
import { probeVideo } from './probeVideo'
import { loadEngine, runFfmpeg, setStatusHandler, setProgressHandler } from './videoEngine'
import type { EngineStatus } from './videoEngine'
import {
  buildTranscodeArgs,
  VIDEO_QUALITY,
  formatBytes,
  getOutputName,
  isVideoType,
  RESOLUTION_PRESETS,
  type ResolutionId,
  type VideoQualityId,
} from './videoUtils'
import './videoShared.css'

type NoticeTone = 'neutral' | 'success' | 'error'
interface Notice {
  tone: NoticeTone
  key: TranslationKey
  vars?: Record<string, string | number>
}
type Phase = 'idle' | 'loading' | 'transcoding'

/** 合并了「视频转换」与「视频压缩」：分辨率选"原始"即同尺寸转码转换，选更低分辨率则缩小体积。 */
export default function VideoTranscodeTool() {
  const { t } = useI18n()
  const [notice, setNotice] = useState<Notice>({ tone: 'neutral', key: 'vcomp.noticeInitial' })
  const [file, setFile] = useState<File | null>(null)
  const [originalWidth, setOriginalWidth] = useState(0)
  const [inputUrl, setInputUrl] = useState('')
  const [resolution, setResolution] = useState<ResolutionId>('original')
  const [quality, setQuality] = useState<VideoQualityId>('balanced')
  const [keepAudio, setKeepAudio] = useState(true)
  const [phase, setPhase] = useState<Phase>('idle')
  const [loadProgress, setLoadProgress] = useState(0)
  const [progress, setProgress] = useState(0)
  // 引擎（wasm）下载进度：已下载/总字节数。下载大头是 32MB wasm，用它告诉用户「正在下载、下了多少」，
  // 避免 32MB 下载期间进度条看起来像卡住。
  const [downloadedBytes, setDownloadedBytes] = useState(0)
  const [totalBytes, setTotalBytes] = useState(0)
  // 失败时的真实原因（引擎下载/加载失败 或 ffmpeg 转码报错），显示在错误提示下方，便于定位。
  const [errorDetail, setErrorDetail] = useState('')
  const [resultUrl, setResultUrl] = useState('')
  const [resultSize, setResultSize] = useState(0)
  const [outputName, setOutputName] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)
  // 供「模块级」进度回调按阶段分流：引擎进度回调不依赖 React 渲染时机，用 ref 同步当前阶段。
  const phaseRef = useRef<Phase>('idle')

  useEffect(() => {
    return () => {
      if (inputUrl) URL.revokeObjectURL(inputUrl)
      if (resultUrl) URL.revokeObjectURL(resultUrl)
    }
  }, [inputUrl, resultUrl])

  // 打开视频工具即后台预热引擎（下载 + 编译 wasm），与用户选文件/配参数重叠；
  // 点"处理为 MP4"时引擎通常已就绪，可显著缩短等待。预热失败不提示——
  // 点"处理"时 loadEngine 会复位重试并给出错误提示。
  useEffect(() => {
    void loadEngine().catch(() => {
      /* 预热失败静默，交给点击"处理"时重试 */
    })
  }, [])

  // 引擎模块只有一个进度回调，这里按「当前阶段」把它分流到两个独立状态：
  // 加载阶段写 loadProgress、转码阶段写 progress，进度条据此分前后两半（各 0-100）
  // 合成一条单调递增的整体进度，避免"引擎加载到 100% 后转码又从 0% 重来"的观感。
  useEffect(() => {
    setProgressHandler((p) => {
      if (phaseRef.current === 'transcoding') setProgress(p)
      else if (phaseRef.current === 'loading') setLoadProgress(p)
      // idle（后台预热）阶段进度条未显示，忽略即可
    })
    // 同步记录引擎下载字节数，供「正在下载 X MB / Y MB」文案使用；下载完成后状态翻到
    // ready/idle，进度区已不显示，无需清理。
    setStatusHandler((status: EngineStatus) => {
      if (status.state === 'loading' && status.downloadedBytes != null) {
        setDownloadedBytes(status.downloadedBytes)
        setTotalBytes(status.totalBytes ?? 0)
      }
    })
    return () => {
      setProgressHandler(() => {})
      setStatusHandler(() => {})
    }
  }, [])

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const nextFile = event.target.files?.[0]
    if (!nextFile) return
    if (!isVideoType(nextFile.type)) {
      setNotice({ tone: 'error', key: 'video.errorNotVideo' })
      return
    }
    if (inputUrl) URL.revokeObjectURL(inputUrl)
    if (resultUrl) URL.revokeObjectURL(resultUrl)
    setFile(nextFile)
    setInputUrl(URL.createObjectURL(nextFile))
    setResultUrl('')
    setResultSize(0)
    setOutputName('')
    setOriginalWidth(0)
    setNotice({ tone: 'success', key: 'vcomp.noticeLoaded', vars: { name: nextFile.name } })
    try {
      const meta = await probeVideo(nextFile)
      setOriginalWidth(meta.width)
    } catch {
      setOriginalWidth(0)
    }
  }

  async function handleTranscode() {
    if (!file || phase !== 'idle') return
    setNotice({ tone: 'neutral', key: 'vcomp.working' })
    setPhase('loading')
    phaseRef.current = 'loading'
    setLoadProgress(0)
    setProgress(0)
    // 保留 downloadedBytes/totalBytes 的实时值：后台预热可能已下载一部分，
    // 若此刻仍卡在下载，直接把真实进度显示出来，而不是清零再跳回。
    setResultUrl('')

    const preset = RESOLUTION_PRESETS.find((item) => item.id === resolution) ?? RESOLUTION_PRESETS[0]
    const qualityPreset = VIDEO_QUALITY.find((item) => item.id === quality) ?? VIDEO_QUALITY[1]
    const args = buildTranscodeArgs({
      crf: qualityPreset.crf,
      keepAudio,
      maxWidth: preset.maxWidth,
      originalWidth: originalWidth || 0,
    })

    try {
      await loadEngine()
      setPhase('transcoding')
      phaseRef.current = 'transcoding'
      setProgress(0)
      const name = getOutputName(file.name)
      const { blob } = await runFfmpeg(file, `input${extOf(file)}`, args, name, 'video/mp4')
      if (resultUrl) URL.revokeObjectURL(resultUrl)
      setResultUrl(URL.createObjectURL(blob))
      setResultSize(blob.size)
      setOutputName(name)
      setErrorDetail('')
      setNotice({ tone: 'success', key: 'vcomp.done' })
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error)
      // 区分「引擎下载/加载失败」（网络/初始化）与「ffmpeg 转码失败」（格式/解码），提示不同。
      const isEngineError = /engine|download|import|worker|sharedarraybuffer|wasm|fetch/i.test(detail)
      setErrorDetail(detail)
      setNotice({ tone: 'error', key: isEngineError ? 'video.errorEngine' : 'video.errorProcess' })
    } finally {
      setPhase('idle')
      phaseRef.current = 'idle'
    }
  }

  function reset() {
    if (fileInputRef.current) fileInputRef.current.value = ''
    if (inputUrl) URL.revokeObjectURL(inputUrl)
    if (resultUrl) URL.revokeObjectURL(resultUrl)
    setFile(null)
    setInputUrl('')
    setResultUrl('')
    setResultSize(0)
    setOutputName('')
    setOriginalWidth(0)
    setLoadProgress(0)
    setProgress(0)
    setErrorDetail('')
    setNotice({ tone: 'neutral', key: 'vcomp.noticeCleared' })
  }

  const busy = phase !== 'idle'
  // 体积变化（正=更小、0=相当、负=更大）：仅在已有输出时计算，否则视为无变化。
  const sizeDelta = file && resultSize > 0 ? Math.round(((file.size - resultSize) / file.size) * 100) : 0
  const sizeReduced = sizeDelta > 0
  const sizeIncreased = sizeDelta < 0
  // 引擎加载占进度条前半段（0-50%），转码占后半段（50-100%）：整条进度单调递增，
  // 加载完成落在 50%、转码从 50% 续到 100%，不再出现"先 100% 再回 0%"的回落观感。
  const unifiedPercent = phase === 'transcoding'
    ? 50 + progress / 2
    : phase === 'loading'
      ? loadProgress / 2
      : 0
  // 「正在下载」态：引擎 wasm（约 32MB）还在传输中（已下载 < 总量）时展示，避免误以为卡住。
  const downloading = phase === 'loading' && totalBytes > 0 && downloadedBytes < totalBytes

  return (
    <div className="vid-tool">
      <div className="vid-notice" data-tone={notice.tone} role="status" aria-live="polite" aria-atomic="true">
        {notice.tone === 'success'
          ? <CheckCircle2 size={16} />
          : notice.tone === 'error'
            ? <CircleAlert size={16} />
            : <Gauge size={16} />}
        <span>
          {t(notice.key, notice.vars)}
          {notice.tone === 'error' && errorDetail && (
            <span className="vid-notice-detail">
              {' '}（{t('video.errorRetry')}
              <span className="vid-notice-detail-code">{errorDetail}</span>）
            </span>
          )}
        </span>
      </div>

      <label className="vid-drop" data-loaded={!!file} htmlFor="vtrans-file">
        <input
          ref={fileInputRef}
          id="vtrans-file"
          type="file"
          accept="video/*"
          onChange={handleFile}
          aria-label={t('video.selectAria')}
          disabled={busy}
        />
        <span className="vid-drop-title"><Film size={16} />{t('video.dropTitle')}</span>
        <p className="vid-drop-hint">{t('video.dropHint')}</p>
        {file && (
          <p className="vid-filemeta">
            <span className="vid-filemeta-name">{file.name}</span>
            <span className="vid-filemeta-sub">{formatBytes(file.size)}</span>
          </p>
        )}
      </label>

      <section className="vid-options" aria-label={t('vcomp.optionsTitle')}>
        <div className="vid-option">
          <span className="vid-option-label">{t('vcomp.resolutionLabel')}</span>
          <div className="vid-seg" role="tablist" aria-label={t('vcomp.resolutionLabel')}>
            {RESOLUTION_PRESETS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={resolution === item.id}
                className={resolution === item.id ? 'active' : ''}
                onClick={() => setResolution(item.id)}
                disabled={busy}
              >
                {t(`vcomp.resolution.${item.id}` as TranslationKey)}
              </button>
            ))}
          </div>
        </div>
        <div className="vid-option">
          <span className="vid-option-label">{t('vcomp.qualityLabel')}</span>
          <div className="vid-seg" role="tablist" aria-label={t('vcomp.qualityLabel')}>
            {VIDEO_QUALITY.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={quality === item.id}
                className={quality === item.id ? 'active' : ''}
                onClick={() => setQuality(item.id)}
                disabled={busy}
              >
                {t(`vcomp.quality.${item.id}` as TranslationKey)}
              </button>
            ))}
          </div>
        </div>
        <label className="vid-check">
          <input type="checkbox" checked={keepAudio} onChange={(e) => setKeepAudio(e.target.checked)} disabled={busy} />
          {t('vcomp.keepAudio')}
        </label>
      </section>

      <div className="vid-actions">
        <button className="button button-primary" type="button" onClick={() => { void handleTranscode() }} disabled={!file || busy}>
          <Gauge size={14} />{t('vcomp.process')}
        </button>
        <button className="button button-ghost" type="button" onClick={reset} disabled={busy}>
          <Eraser size={14} />{t('video.clear')}
        </button>
      </div>

      {busy && (
        <div className="vid-progress" aria-busy="true">
          <div className="vid-progress-track">
            <div className="vid-progress-fill" style={{ width: `${Math.round(unifiedPercent)}%` }} />
          </div>
          <span>
            {phase === 'loading'
              ? downloading
                ? t('video.engineDownloading', {
                    size: toMb(downloadedBytes),
                    total: toMb(totalBytes),
                    percent: Math.round(unifiedPercent),
                  })
                : t('video.engineLoading', { percent: Math.round(unifiedPercent) })
              : t('video.transcoding', { progress: Math.round(unifiedPercent) })}
          </span>
        </div>
      )}

      {resultUrl && (
        <div className="vid-result">
          <p className="vid-section-title"><Film size={15} />{t('vcomp.outputTitle')}</p>
          <video className="vid-video" src={resultUrl} controls />
          <div className="vid-compare">
            <div className="vid-compare-cell">
              <span className="vid-compare-label">{t('vcomp.originalLabel')}</span>
              <span className="vid-compare-value">{file ? formatBytes(file.size) : '—'}</span>
            </div>
            <div className="vid-compare-cell">
              <span className="vid-compare-label">{t('vcomp.outputLabel')}</span>
              <span className="vid-compare-value vid-good">{formatBytes(resultSize)}</span>
            </div>
            <div className="vid-compare-cell">
              <span className="vid-compare-label">{t('vcomp.reducedLabel')}</span>
              {sizeReduced
                ? <span className="vid-compare-value vid-good">{t('vcomp.reduced', { percent: sizeDelta })}</span>
                : sizeIncreased
                  ? <span className="vid-compare-value">{t('vcomp.increased', { percent: Math.abs(sizeDelta) })}</span>
                  : <span className="vid-compare-value">{t('vcomp.sameSize')}</span>}
            </div>
          </div>
          <button className="button button-primary vid-mini" type="button" onClick={() => download(resultUrl, outputName)}>
            <Download size={13} />{t('video.download')}
          </button>
        </div>
      )}

      <p className="vid-privacy"><ShieldCheck size={14} />{t('video.privacy')}</p>
    </div>
  )
}

function download(url: string, name: string) {
  const link = document.createElement('a')
  link.href = url
  link.download = name || 'video-mp4.mp4'
  document.body.appendChild(link)
  link.click()
  link.remove()
}

function extOf(file: File): string {
  const match = file.name.match(/\.[^.]+$/)
  return match ? match[0] : '.mp4'
}

function toMb(bytes: number): string {
  return (bytes / 1048576).toFixed(1)
}
