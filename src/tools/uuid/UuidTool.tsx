import { useMemo, useState } from 'react'
import type { KeyboardEvent } from 'react'
import {
  CheckCircle2,
  CircleAlert,
  Copy,
  Eraser,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { useI18n } from '../../i18n/context'
import type { TranslationKey } from '../../i18n/dictionary'
import { generateUUIDs } from './uuid'
import './UuidTool.css'

type NoticeTone = 'neutral' | 'success' | 'error'

interface Notice {
  tone: NoticeTone
  key: TranslationKey
}

export default function UuidTool() {
  const { t } = useI18n()
  const [count, setCount] = useState(5)
  const [uppercase, setUppercase] = useState(false)
  const [withoutHyphens, setWithoutHyphens] = useState(false)
  const [prefix, setPrefix] = useState('')
  const [suffix, setSuffix] = useState('')
  const [seed, setSeed] = useState(0)
  const [notice, setNotice] = useState<Notice>({ tone: 'neutral', key: 'uuid.noticeInitial' })

  const hasCustom = prefix !== '' || suffix !== '' || uppercase || withoutHyphens || count !== 5
  const items = useMemo(
    () => {
      void seed // seed 递增用于触发重新生成
      return generateUUIDs({ count, uppercase, withoutHyphens, prefix, suffix })
    },
    [count, uppercase, withoutHyphens, prefix, suffix, seed],
  )

  function regenerate() {
    setSeed((value) => value + 1)
    setNotice({ tone: 'success', key: 'uuid.noticeGenerated' })
  }

  function handleSample() {
    setCount(3)
    setUppercase(false)
    setWithoutHyphens(false)
    setPrefix('')
    setSuffix('')
    setSeed((value) => value + 1)
    setNotice({ tone: 'neutral', key: 'uuid.noticeSample' })
  }

  function handleClear() {
    setCount(5)
    setUppercase(false)
    setWithoutHyphens(false)
    setPrefix('')
    setSuffix('')
    setSeed((value) => value + 1)
    setNotice({ tone: 'neutral', key: 'uuid.noticeCleared' })
  }

  async function handleCopy() {
    if (items.length === 0) return
    try {
      await navigator.clipboard.writeText(items.join('\n'))
      setNotice({ tone: 'success', key: 'uuid.noticeCopied' })
    } catch {
      setNotice({ tone: 'error', key: 'uuid.noticeCopyFailed' })
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault()
      regenerate()
    }
  }

  return (
    <div className="uuid-tool" onKeyDown={handleKeyDown}>
      <div className="uuid-toolbar">
        <div className="uuid-toolbar-info">
          <span className="uuid-toolbar-count"><KeyRound size={16} />{t('uuid.hint')}</span>
        </div>
        <div className="uuid-toolbar-actions">
          <button className="button button-primary" type="button" onClick={regenerate}>
            <RefreshCw size={15} />{t('uuid.generate')}
          </button>
          <button
            className="button button-ghost"
            type="button"
            onClick={() => { void handleCopy() }}
            disabled={items.length === 0}
          >
            <Copy size={15} />{t('uuid.copy')}
          </button>
          <button className="button button-ghost" type="button" onClick={handleSample}>
            <Sparkles size={15} />{t('uuid.sample')}
          </button>
          <button
            className="button button-ghost"
            type="button"
            onClick={handleClear}
            disabled={!hasCustom}
          >
            <Eraser size={15} />{t('uuid.clear')}
          </button>
        </div>
      </div>

      <div className="uuid-notice" data-tone={notice.tone} role="status" aria-live="polite" aria-atomic="true">
        {notice.tone === 'success'
          ? <CheckCircle2 size={16} />
          : notice.tone === 'error'
            ? <CircleAlert size={16} />
            : <KeyRound size={16} />}
        <span>{t(notice.key)}</span>
        <span className="uuid-shortcut"><kbd>Ctrl / ⌘</kbd> + <kbd>Enter</kbd></span>
      </div>

      <section className="uuid-options" aria-labelledby="uuid-options-title">
        <div className="uuid-options-head">
          <h2 id="uuid-options-title">{t('uuid.optionsTitle')}</h2>
        </div>
        <div className="uuid-options-grid">
          <label className="uuid-field">
            <span>{t('uuid.count')}</span>
            <input
              type="number"
              min={1}
              max={1000}
              value={count}
              onChange={(event) => setCount(Number(event.target.value))}
              aria-label={t('uuid.countAria')}
            />
          </label>
          <label className="uuid-field">
            <span>{t('uuid.prefix')}</span>
            <input
              type="text"
              value={prefix}
              onChange={(event) => setPrefix(event.target.value)}
              placeholder={t('uuid.prefixPlaceholder')}
              aria-label={t('uuid.prefixAria')}
            />
          </label>
          <label className="uuid-field">
            <span>{t('uuid.suffix')}</span>
            <input
              type="text"
              value={suffix}
              onChange={(event) => setSuffix(event.target.value)}
              placeholder={t('uuid.suffixPlaceholder')}
              aria-label={t('uuid.suffixAria')}
            />
          </label>
          <div className="uuid-checks">
            <label className="uuid-check">
              <input type="checkbox" checked={uppercase} onChange={(event) => setUppercase(event.target.checked)} />
              {t('uuid.uppercase')}
            </label>
            <label className="uuid-check">
              <input
                type="checkbox"
                checked={withoutHyphens}
                onChange={(event) => setWithoutHyphens(event.target.checked)}
              />
              {t('uuid.withoutHyphens')}
            </label>
          </div>
        </div>
      </section>

      <section className="uuid-results" aria-labelledby="uuid-results-title">
        <div className="uuid-results-head">
          <h2 id="uuid-results-title">{t('uuid.resultsTitle', { count: items.length })}</h2>
        </div>
        <div className="uuid-list">
          {items.map((item, index) => (
            <div key={index} className="uuid-item">
              <span className="uuid-item-index">{index + 1}</span>
              <code className="uuid-item-value">{item}</code>
              <button
                className="button button-ghost uuid-item-copy"
                type="button"
                onClick={() => { void navigator.clipboard.writeText(item) }}
                aria-label={t('uuid.copyOneAria', { index: index + 1 })}
              >
                <Copy size={13} />
              </button>
            </div>
          ))}
        </div>
      </section>

      <p className="uuid-privacy"><ShieldCheck size={14} />{t('uuid.privacy')}</p>
    </div>
  )
}
