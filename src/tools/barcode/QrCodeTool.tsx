import { useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { Link } from 'react-router-dom'
import { Download, ImagePlus, ScanLine, Trash2, WandSparkles, Zap } from 'lucide-react'
import { useI18n } from '../../i18n/context'
import type { TranslationKey } from '../../i18n/dictionary'
import Select from '../../components/Select'
import type { SelectOption } from '../../components/Select'
import { renderQr } from './renderers'
import type { QrDotStyle } from './renderers'
import { DEFAULT_BACKGROUND, DEFAULT_FOREGROUND, downloadCanvas } from './shared'
import type { QRCodeErrorCorrectionLevel } from 'qrcode'
import './BarcodeTool.css'

interface Notice {
  tone: 'neutral' | 'success' | 'error'
  key: TranslationKey
  vars?: Record<string, string | number>
}

interface IconState {
  url: string
  image: HTMLImageElement
  name: string
}

const ECL_OPTIONS: SelectOption<QRCodeErrorCorrectionLevel>[] = [
  { value: 'L', label: 'L (7%)' },
  { value: 'M', label: 'M (15%)' },
  { value: 'Q', label: 'Q (25%)' },
  { value: 'H', label: 'H (30%)' },
]

export default function QrCodeTool() {
  const { t } = useI18n()
  const dotOptions: SelectOption<QrDotStyle>[] = useMemo(
    () => [
      { value: 'square', label: t('barcode.dot.square') },
      { value: 'rounded', label: t('barcode.dot.rounded') },
      { value: 'dots', label: t('barcode.dot.dots') },
    ],
    [t],
  )
  const [gen, setGen] = useState(0)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const iconUrlRef = useRef<string | null>(null)

  const [text, setText] = useState('https://zzqowen.github.io/')
  const [foreground, setForeground] = useState(DEFAULT_FOREGROUND)
  const [background, setBackground] = useState(DEFAULT_BACKGROUND)
  const [size, setSize] = useState(320)
  const [margin, setMargin] = useState(2)
  const [ecl, setEcl] = useState<QRCodeErrorCorrectionLevel>('M')
  const [dotStyle, setDotStyle] = useState<QrDotStyle>('square')
  const [icon, setIcon] = useState<IconState | null>(null)
  const [iconRatio, setIconRatio] = useState(22)
  const [iconWithBg, setIconWithBg] = useState(true)

  // 用 ref 读取最新内容，使内容变化本身不触发重渲染（按需生成）
  const textRef = useRef(text)
  useEffect(() => { textRef.current = text }, [text])

  const [notice, setNotice] = useState<Notice | null>(null)
  const [errorKey, setErrorKey] = useState<TranslationKey | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const result = renderQr(canvas, {
      text: textRef.current,
      foreground,
      background,
      size,
      margin,
      ecl,
      dotStyle,
      icon: icon
        ? { image: icon.image, ratio: iconRatio / 100, withBg: iconWithBg }
        : undefined,
    })
    if (!result.ok) {
      setErrorKey(result.error === 'empty' ? 'barcode.errorEmpty' : 'barcode.errorQrFailed')
      const ctx = canvas.getContext('2d')
      ctx?.clearRect(0, 0, canvas.width, canvas.height)
    } else {
      setErrorKey(null)
    }
  }, [gen, foreground, background, size, margin, ecl, dotStyle, icon, iconRatio, iconWithBg])

  // 卸载时清理图标 URL
  useEffect(() => {
    return () => {
      if (iconUrlRef.current) URL.revokeObjectURL(iconUrlRef.current)
    }
  }, [])

  const handleIconUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setNotice({ tone: 'error', key: 'barcode.errorNotImage' })
      return
    }
    if (iconUrlRef.current) {
      URL.revokeObjectURL(iconUrlRef.current)
      iconUrlRef.current = null
    }
    const url = URL.createObjectURL(file)
    iconUrlRef.current = url
    const img = new Image()
    img.onload = () => {
      setIcon({ url, image: img, name: file.name })
      setNotice({ tone: 'success', key: 'barcode.noticeIconAdded', vars: { name: file.name } })
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      iconUrlRef.current = null
      setNotice({ tone: 'error', key: 'barcode.errorIconLoad' })
    }
    img.src = url
    event.target.value = ''
  }

  const removeIcon = () => {
    if (iconUrlRef.current) {
      URL.revokeObjectURL(iconUrlRef.current)
      iconUrlRef.current = null
    }
    setIcon(null)
  }

  const handleGenerate = () => {
    setGen((n) => n + 1)
    setNotice({ tone: 'success', key: 'barcode.noticeGenerated' })
  }

  const resetColors = () => {
    setForeground(DEFAULT_FOREGROUND)
    setBackground(DEFAULT_BACKGROUND)
  }

  const handleDownload = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    downloadCanvas(canvas, 'qrcode.png')
    setNotice({ tone: 'success', key: 'barcode.noticeDownloaded', vars: { name: 'qrcode.png' } })
  }

  return (
    <div className="barcode-tool">
      <div className="barcode-tool-row">
        <Link to="/modules/barcode/barcode" className="barcode-switch">
          <ScanLine size={14} /> {t('barcode.switchToBarcode')}
        </Link>
      </div>

      <div className="barcode-layout">
        <div className="barcode-panel">
          <label className="barcode-field">
            <span className="barcode-label">{t('barcode.content')}</span>
            <textarea
              className="barcode-input barcode-textarea"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                  e.preventDefault()
                  handleGenerate()
                }
              }}
              placeholder={t('barcode.qrPlaceholder')}
              aria-label={t('barcode.content')}
              rows={3}
            />
          </label>

          <div className="barcode-colors">
            <label className="barcode-color">
              <span className="barcode-label">{t('barcode.foreground')}</span>
              <span className="barcode-color-row">
                <input
                  type="color"
                  value={foreground}
                  onChange={(e) => setForeground(e.target.value)}
                  aria-label={t('barcode.foreground')}
                />
                <input
                  type="text"
                  className="barcode-color-text"
                  value={foreground}
                  onChange={(e) => setForeground(e.target.value)}
                  aria-label={t('barcode.foregroundHex')}
                />
              </span>
            </label>
            <label className="barcode-color">
              <span className="barcode-label">{t('barcode.background')}</span>
              <span className="barcode-color-row">
                <input
                  type="color"
                  value={background}
                  onChange={(e) => setBackground(e.target.value)}
                  aria-label={t('barcode.background')}
                />
                <input
                  type="text"
                  className="barcode-color-text"
                  value={background}
                  onChange={(e) => setBackground(e.target.value)}
                  aria-label={t('barcode.backgroundHex')}
                />
              </span>
            </label>
            <button type="button" className="button button-ghost barcode-reset" onClick={resetColors}>
              <WandSparkles size={14} /> {t('barcode.resetColors')}
            </button>
          </div>

          <div className="barcode-settings">
            <label className="barcode-field">
              <span className="barcode-label">{t('barcode.size')}</span>
              <input
                type="range" min={120} max={640} step={8}
                value={size}
                onChange={(e) => setSize(Number(e.target.value))}
                aria-label={t('barcode.size')}
              />
              <span className="barcode-value">{size}px</span>
            </label>
            <label className="barcode-field">
              <span className="barcode-label">{t('barcode.margin')}</span>
              <input
                type="range" min={0} max={8} step={1}
                value={margin}
                onChange={(e) => setMargin(Number(e.target.value))}
                aria-label={t('barcode.margin')}
              />
              <span className="barcode-value">{margin}</span>
            </label>
            <label className="barcode-field">
              <span className="barcode-label">{t('barcode.ecl')}</span>
              <Select value={ecl} options={ECL_OPTIONS} onChange={setEcl} ariaLabel={t('barcode.ecl')} variant="field" />
            </label>
            <label className="barcode-field">
              <span className="barcode-label">{t('barcode.dotStyle')}</span>
              <Select value={dotStyle} options={dotOptions} onChange={setDotStyle} ariaLabel={t('barcode.dotStyle')} variant="field" />
            </label>

            <div className="barcode-icon-section">
              <span className="barcode-label">{t('barcode.icon')}</span>
              {icon ? (
                <div className="barcode-icon-chosen">
                  <img src={icon.url} alt={icon.name} />
                  <div className="barcode-icon-info">
                    <span className="barcode-icon-name">{icon.name}</span>
                    <button type="button" className="button button-ghost" onClick={removeIcon}>
                      <Trash2 size={13} /> {t('barcode.removeIcon')}
                    </button>
                  </div>
                </div>
              ) : (
                <button type="button" className="button button-secondary" onClick={() => fileInputRef.current?.click()}>
                  <ImagePlus size={15} /> {t('barcode.uploadIcon')}
                </button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleIconUpload}
                style={{ display: 'none' }}
              />
              {icon && (
                <>
                  <label className="barcode-field">
                    <span className="barcode-label">{t('barcode.iconSize')}</span>
                    <input
                      type="range" min={10} max={32} step={1}
                      value={iconRatio}
                      onChange={(e) => setIconRatio(Number(e.target.value))}
                      aria-label={t('barcode.iconSize')}
                    />
                    <span className="barcode-value">{iconRatio}%</span>
                  </label>
                  <label className="barcode-checkbox">
                    <input
                      type="checkbox"
                      checked={iconWithBg}
                      onChange={(e) => setIconWithBg(e.target.checked)}
                    />
                    {t('barcode.iconBg')}
                  </label>
                </>
              )}
              {icon && (ecl === 'L' || ecl === 'M') && (
                <p className="barcode-hint">{t('barcode.iconEclHint')}</p>
              )}
            </div>
          </div>

          <button
            type="button"
            className="button button-primary barcode-generate"
            onClick={handleGenerate}
          >
            <Zap size={16} /> {t('barcode.generate')}
          </button>
        </div>

        <div className="barcode-preview">
          <div className="barcode-preview-card">
            {errorKey && (
              <div className="barcode-error">{t(errorKey)}</div>
            )}
            <div className="barcode-canvas-wrap">
              <canvas ref={canvasRef} className="barcode-canvas" />
            </div>
          </div>
          <div className="barcode-actions">
            <button type="button" className="button button-primary" onClick={handleDownload} disabled={!!errorKey}>
              <Download size={16} /> {t('barcode.download')}
            </button>
          </div>
          {notice && (
            <p className={`barcode-notice barcode-notice--${notice.tone}`}>
              {notice.vars ? t(notice.key, notice.vars) : t(notice.key)}
            </p>
          )}
          <p className="barcode-privacy">{t('barcode.privacy')}</p>
        </div>
      </div>
    </div>
  )
}
