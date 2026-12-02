import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, QrCode, WandSparkles, Zap } from 'lucide-react'
import { useI18n } from '../../i18n/context'
import type { TranslationKey } from '../../i18n/dictionary'
import Select from '../../components/Select'
import type { SelectOption } from '../../components/Select'
import { renderBarcode } from './renderers'
import type { BarcodeFormat } from './renderers'
import { DEFAULT_BACKGROUND, DEFAULT_FOREGROUND, downloadCanvas } from './shared'
import './BarcodeTool.css'

interface Notice {
  tone: 'neutral' | 'success' | 'error'
  key: TranslationKey
  vars?: Record<string, string | number>
}

const FORMAT_OPTIONS: SelectOption<BarcodeFormat>[] = [
  { value: 'CODE128', label: 'CODE 128' },
  { value: 'CODE39', label: 'CODE 39' },
  { value: 'EAN13', label: 'EAN-13' },
  { value: 'EAN8', label: 'EAN-8' },
  { value: 'UPC', label: 'UPC-A' },
  { value: 'ITF14', label: 'ITF-14' },
  { value: 'MSI', label: 'MSI' },
  { value: 'pharmacode', label: 'Pharmacode' },
  { value: 'codabar', label: 'Codabar' },
]

export default function BarcodeTool() {
  const { t } = useI18n()
  // 生成计数器：递增即触发画布重渲染（点生成按钮时递增）
  const [gen, setGen] = useState(0)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const [text, setText] = useState('123456789012')
  const [format, setFormat] = useState<BarcodeFormat>('CODE128')
  const [foreground, setForeground] = useState(DEFAULT_FOREGROUND)
  const [background, setBackground] = useState(DEFAULT_BACKGROUND)
  const [width, setWidth] = useState(2)
  const [height, setHeight] = useState(100)
  const [margin, setMargin] = useState(10)
  const [displayValue, setDisplayValue] = useState(true)
  const [fontSize, setFontSize] = useState(16)

  // 用 ref 读取最新内容，使内容变化本身不触发重渲染（按需生成）
  const textRef = useRef(text)
  useEffect(() => { textRef.current = text }, [text])

  const [notice, setNotice] = useState<Notice | null>(null)
  const [errorKey, setErrorKey] = useState<TranslationKey | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const result = renderBarcode(canvas, {
      text: textRef.current,
      format,
      foreground,
      background,
      width,
      height,
      margin,
      displayValue,
      fontSize,
    })
    if (!result.ok) {
      setErrorKey(result.error === 'empty' ? 'barcode.errorEmpty' : 'barcode.errorBarcodeFailed')
      const ctx = canvas.getContext('2d')
      ctx?.clearRect(0, 0, canvas.width, canvas.height)
    } else {
      setErrorKey(null)
    }
  }, [gen, format, foreground, background, width, height, margin, displayValue, fontSize])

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
    const name = `barcode-${format.toLowerCase()}.png`
    downloadCanvas(canvas, name)
    setNotice({ tone: 'success', key: 'barcode.noticeDownloaded', vars: { name } })
  }

  return (
    <div className="barcode-tool">
      <div className="barcode-tool-row">
        <Link to="/modules/barcode/qrcode" className="barcode-switch">
          <QrCode size={14} /> {t('barcode.switchToQr')}
        </Link>
      </div>

      <div className="barcode-layout">
        <div className="barcode-panel">
          <label className="barcode-field">
            <span className="barcode-label">{t('barcode.content')}</span>
            <input
              className="barcode-input"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  handleGenerate()
                }
              }}
              placeholder={t('barcode.barcodePlaceholder')}
              aria-label={t('barcode.content')}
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
              <span className="barcode-label">{t('barcode.format')}</span>
              <Select value={format} options={FORMAT_OPTIONS} onChange={setFormat} ariaLabel={t('barcode.format')} variant="field" />
            </label>
            <label className="barcode-field">
              <span className="barcode-label">{t('barcode.barWidth')}</span>
              <input
                type="range" min={1} max={6} step={1}
                value={width}
                onChange={(e) => setWidth(Number(e.target.value))}
                aria-label={t('barcode.barWidth')}
              />
              <span className="barcode-value">{width}px</span>
            </label>
            <label className="barcode-field">
              <span className="barcode-label">{t('barcode.barHeight')}</span>
              <input
                type="range" min={40} max={240} step={10}
                value={height}
                onChange={(e) => setHeight(Number(e.target.value))}
                aria-label={t('barcode.barHeight')}
              />
              <span className="barcode-value">{height}px</span>
            </label>
            <label className="barcode-field">
              <span className="barcode-label">{t('barcode.margin')}</span>
              <input
                type="range" min={0} max={30} step={1}
                value={margin}
                onChange={(e) => setMargin(Number(e.target.value))}
                aria-label={t('barcode.margin')}
              />
              <span className="barcode-value">{margin}px</span>
            </label>
            <label className="barcode-field">
              <span className="barcode-label">{t('barcode.fontSize')}</span>
              <input
                type="range" min={10} max={28} step={1}
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
                aria-label={t('barcode.fontSize')}
                disabled={!displayValue}
              />
              <span className="barcode-value">{fontSize}px</span>
            </label>
            <label className="barcode-checkbox">
              <input
                type="checkbox"
                checked={displayValue}
                onChange={(e) => setDisplayValue(e.target.checked)}
              />
              {t('barcode.showText')}
            </label>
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
              <div className="barcode-error">
                {t(errorKey)}
                {errorKey === 'barcode.errorBarcodeFailed' && (
                  <span className="barcode-error-sub">{t('barcode.errorBarcodeHint')}</span>
                )}
              </div>
            )}
            <div className="barcode-canvas-wrap">
              <canvas ref={canvasRef} className="barcode-canvas barcode-canvas--barcode" />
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
