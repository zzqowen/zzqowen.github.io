import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import {
  CheckCircle2,
  CircleAlert,
  Copy,
  Download,
  Eraser,
  ImageUp,
  ShieldCheck,
  Type,
} from 'lucide-react'
import { useI18n } from '../../i18n/context'
import type { TranslationKey } from '../../i18n/dictionary'
import './ImgBase64Tool.css'

type NoticeTone = 'neutral' | 'success' | 'error'

interface Notice {
  tone: NoticeTone
  key: TranslationKey
  vars?: Record<string, string | number>
}

type ImgTab = 'toBase64' | 'toImage'

export default function ImgBase64Tool() {
  const { t } = useI18n()
  const [tab, setTab] = useState<ImgTab>('toBase64')
  const [notice, setNotice] = useState<Notice>({ tone: 'neutral', key: 'imgb64.noticeInitial' })

  // image -> base64
  const [fileName, setFileName] = useState('')
  const [previewUrl, setPreviewUrl] = useState('')
  const [base64, setBase64] = useState('')
  const [withPrefix, setWithPrefix] = useState(true)
  const [imageSize, setImageSize] = useState(0)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // base64 -> image
  const [inputB64, setInputB64] = useState('')
  const b64Preview = toPreview(inputB64)

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setNotice({ tone: 'error', key: 'imgb64.errorNotImage' })
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '')
      setBase64(dataUrl)
      setPreviewUrl(dataUrl)
      setFileName(file.name)
      setImageSize(file.size)
      setNotice({ tone: 'success', key: 'imgb64.noticeLoaded', vars: { name: file.name } })
    }
    reader.onerror = () => setNotice({ tone: 'error', key: 'imgb64.errorRead' })
    reader.readAsDataURL(file)
  }

  function resetImage() {
    setFileName('')
    setPreviewUrl('')
    setBase64('')
    setImageSize(0)
    if (fileInputRef.current) fileInputRef.current.value = ''
    setNotice({ tone: 'neutral', key: 'imgb64.noticeCleared' })
  }

  async function handleCopy() {
    const value = withPrefix ? base64 : base64.replace(/^data:[^;]+;base64,/, '')
    if (!value) return
    try {
      await navigator.clipboard.writeText(value)
      setNotice({ tone: 'success', key: 'imgb64.noticeCopied' })
    } catch {
      setNotice({ tone: 'error', key: 'imgb64.noticeCopyFailed' })
    }
  }

  function handleDownload() {
    if (!base64) return
    const link = document.createElement('a')
    link.href = base64
    link.download = fileName ? fileName.replace(/\.[^.]+$/, '.txt') : 'image-base64.txt'
    document.body.appendChild(link)
    link.click()
    link.remove()
    setNotice({ tone: 'success', key: 'imgb64.noticeDownloaded' })
  }

  async function handleB64Copy() {
    if (!b64Preview) return
    try {
      await navigator.clipboard.writeText(toPreview(inputB64))
      setNotice({ tone: 'success', key: 'imgb64.noticeCopied' })
    } catch {
      setNotice({ tone: 'error', key: 'imgb64.noticeCopyFailed' })
    }
  }

  function handleB64Download() {
    if (!b64Preview) return
    const link = document.createElement('a')
    link.href = b64Preview
    link.download = 'image-from-base64'
    document.body.appendChild(link)
    link.click()
    link.remove()
    setNotice({ tone: 'success', key: 'imgb64.noticeDownloaded' })
  }

  return (
    <div className="imgb64-tool">
      <div className="imgb64-toolbar">
        <div className="imgb64-tabs" role="tablist" aria-label={t('imgb64.tabsAria')}>
          <button
            className={tab === 'toBase64' ? 'active' : ''}
            type="button"
            role="tab"
            aria-selected={tab === 'toBase64'}
            onClick={() => setTab('toBase64')}
          >
            <ImageUp size={14} />{t('imgb64.tabToBase64')}
          </button>
          <button
            className={tab === 'toImage' ? 'active' : ''}
            type="button"
            role="tab"
            aria-selected={tab === 'toImage'}
            onClick={() => setTab('toImage')}
          >
            <Type size={14} />{t('imgb64.tabToImage')}
          </button>
        </div>
      </div>

      <div className="imgb64-notice" data-tone={notice.tone} role="status" aria-live="polite" aria-atomic="true">
        {notice.tone === 'success'
          ? <CheckCircle2 size={16} />
          : notice.tone === 'error'
            ? <CircleAlert size={16} />
            : <ImageUp size={16} />}
        <span>{t(notice.key, notice.vars)}</span>
      </div>

      {tab === 'toBase64' ? (
        <div className="imgb64-flow">
          <section className="imgb64-panel" aria-labelledby="imgb64-file-title">
            <div className="imgb64-panel-head">
              <span><ImageUp size={15} />{t('imgb64.fileTitle')}</span>
              <button className="button button-ghost imgb64-mini" type="button" onClick={resetImage} disabled={!base64}>
                <Eraser size={13} />{t('imgb64.clear')}
              </button>
            </div>
            <label className="imgb64-drop" htmlFor="imgb64-file">
              <input
                ref={fileInputRef}
                id="imgb64-file"
                type="file"
                accept="image/*"
                onChange={handleFile}
                aria-label={t('imgb64.fileAria')}
              />
              {previewUrl ? (
                <img className="imgb64-preview" src={previewUrl} alt={t('imgb64.previewAlt')} />
              ) : (
                <span className="imgb64-drop-hint">{t('imgb64.dropHint')}</span>
              )}
            </label>
            {fileName && (
              <p className="imgb64-meta">
                <span>{fileName}</span>
                <span>{t('imgb64.size', { size: formatBytes(imageSize) })}</span>
              </p>
            )}
          </section>

          <section className="imgb64-panel" aria-labelledby="imgb64-out-title">
            <div className="imgb64-panel-head">
              <span><Type size={15} />{t('imgb64.base64Title')}</span>
              <div className="imgb64-panel-actions">
                <label className="imgb64-toggle">
                  <input
                    type="checkbox"
                    checked={withPrefix}
                    onChange={(event) => setWithPrefix(event.target.checked)}
                  />
                  {t('imgb64.includePrefix')}
                </label>
                <button
                  className="button button-ghost imgb64-mini"
                  type="button"
                  onClick={() => { void handleCopy() }}
                  disabled={!base64}
                >
                  <Copy size={13} />{t('imgb64.copy')}
                </button>
                <button
                  className="button button-ghost imgb64-mini"
                  type="button"
                  onClick={handleDownload}
                  disabled={!base64}
                >
                  <Download size={13} />{t('imgb64.download')}
                </button>
              </div>
            </div>
            <textarea
              className="imgb64-editor"
              readOnly
              value={withPrefix ? base64 : base64.replace(/^data:[^;]+;base64,/, '')}
              placeholder={t('imgb64.outputEmpty')}
              aria-label={t('imgb64.base64Aria')}
              spellCheck={false}
            />
          </section>
        </div>
      ) : (
        <div className="imgb64-flow">
          <section className="imgb64-panel" aria-labelledby="imgb64-in-title">
            <div className="imgb64-panel-head">
              <span><Type size={15} />{t('imgb64.inputB64Title')}</span>
              <button
                className="button button-ghost imgb64-mini"
                type="button"
                onClick={() => {
                  setInputB64('')
                  setNotice({ tone: 'neutral', key: 'imgb64.noticeCleared' })
                }}
                disabled={!inputB64}
              >
                <Eraser size={13} />{t('imgb64.clear')}
              </button>
            </div>
            <textarea
              className="imgb64-editor"
              value={inputB64}
              onChange={(event) => setInputB64(event.target.value)}
              placeholder={t('imgb64.inputB64Placeholder')}
              aria-label={t('imgb64.inputB64Aria')}
              spellCheck={false}
            />
          </section>

          <section className="imgb64-panel" aria-labelledby="imgb64-b64out-title">
            <div className="imgb64-panel-head">
              <span><ImageUp size={15} />{t('imgb64.previewTitle')}</span>
              <button
                className="button button-ghost imgb64-mini"
                type="button"
                onClick={() => { void handleB64Copy() }}
                disabled={!b64Preview}
              >
                <Copy size={13} />{t('imgb64.copy')}
              </button>
              <button
                className="button button-ghost imgb64-mini"
                type="button"
                onClick={handleB64Download}
                disabled={!b64Preview}
              >
                <Download size={13} />{t('imgb64.download')}
              </button>
            </div>
            {b64Preview ? (
              <img className="imgb64-preview imgb64-preview-center" src={b64Preview} alt={t('imgb64.previewAlt')} />
            ) : (
              <p className="imgb64-empty">{t('imgb64.outputEmpty')}</p>
            )}
          </section>
        </div>
      )}

      <p className="imgb64-privacy"><ShieldCheck size={14} />{t('imgb64.privacy')}</p>
    </div>
  )
}

function toPreview(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  if (trimmed.startsWith('data:')) return trimmed
  if (/^[A-Za-z0-9+/=\s]+$/.test(trimmed)) {
    const b64 = trimmed.replace(/\s+/g, '')
    const mime = guessMime(b64)
    return `data:${mime};base64,${b64}`
  }
  return ''
}

function guessMime(b64: string): string {
  const head = b64.slice(0, 12)
  if (head.startsWith('/9j/')) return 'image/jpeg'
  if (head.startsWith('iVBORw0KGgo')) return 'image/png'
  if (head.startsWith('R0lGOD')) return 'image/gif'
  if (head.startsWith('UklGR')) return 'image/webp'
  return 'image/png'
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toFixed(1)} KB`
  return `${(kb / 1024).toFixed(1)} MB`
}
