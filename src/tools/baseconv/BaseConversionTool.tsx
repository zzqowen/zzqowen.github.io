import { useState } from 'react'
import type { KeyboardEvent } from 'react'
import {
  Binary,
  CheckCircle2,
  CircleAlert,
  Copy,
  Eraser,
  Hash,
  Sparkles,
} from 'lucide-react'
import { useI18n } from '../../i18n/context'
import type { TranslationKey } from '../../i18n/dictionary'
import { convertAll, SUPPORTED_BASES } from './baseConv'
import type { Base } from './baseConv'
import './BaseConversionTool.css'

const SAMPLE = '255'

type NoticeTone = 'neutral' | 'success' | 'error'

interface Notice {
  tone: NoticeTone
  key: TranslationKey
}

const BASE_NAMES: Record<Base, TranslationKey> = {
  2: 'base.bin',
  8: 'base.oct',
  10: 'base.dec',
  16: 'base.hex',
}

export default function BaseConversionTool() {
  const { t } = useI18n()
  const [input, setInput] = useState(SAMPLE)
  const [inputBase, setInputBase] = useState<Base>(10)
  const [notice, setNotice] = useState<Notice>({ tone: 'neutral', key: 'base.noticeInitial' })

  const result = convertAll(input, inputBase)

  async function handleCopy(value: string) {
    try {
      await navigator.clipboard.writeText(value)
      setNotice({ tone: 'success', key: 'base.noticeCopied' })
    } catch {
      setNotice({ tone: 'error', key: 'base.noticeCopyFailed' })
    }
  }

  function handleSample() {
    setInput(SAMPLE)
    setInputBase(10)
    setNotice({ tone: 'neutral', key: 'base.noticeSample' })
  }

  function handleClear() {
    setInput('')
    setNotice({ tone: 'neutral', key: 'base.noticeCleared' })
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault()
      if (result.valid) setNotice({ tone: 'success', key: 'base.noticeValid' })
      else setNotice({ tone: 'error', key: 'base.noticeInvalid' })
    }
  }

  return (
    <div className="baseconv-tool" onKeyDown={handleKeyDown}>
      <div className="baseconv-toolbar">
        <div className="baseconv-toolbar-info">
          <span className="baseconv-toolbar-count"><Hash size={16} />{t('base.hint')}</span>
        </div>
        <div className="baseconv-toolbar-actions">
          <button className="button button-ghost" type="button" onClick={handleSample}>
            <Sparkles size={15} />{t('base.sample')}
          </button>
          <button className="button button-ghost" type="button" onClick={handleClear} disabled={!input}>
            <Eraser size={15} />{t('base.clear')}
          </button>
        </div>
      </div>

      <div className="baseconv-notice" data-tone={notice.tone} role="status" aria-live="polite" aria-atomic="true">
        {notice.tone === 'success'
          ? <CheckCircle2 size={16} />
          : notice.tone === 'error'
            ? <CircleAlert size={16} />
            : <Hash size={16} />}
        <span>{t(notice.key)}</span>
        <span className="baseconv-shortcut"><kbd>Ctrl / ⌘</kbd> + <kbd>Enter</kbd></span>
      </div>

      <section className="baseconv-input" aria-labelledby="baseconv-input-title">
        <div className="baseconv-input-head">
          <h2 id="baseconv-input-title">{t('base.inputTitle')}</h2>
        </div>
        <div className="baseconv-input-row">
          <div className="baseconv-base-select">
            <label htmlFor="baseconv-base">{t('base.inputBase')}</label>
            <select
              id="baseconv-base"
              value={inputBase}
              onChange={(event) => setInputBase(Number(event.target.value) as Base)}
              aria-label={t('base.inputBaseAria')}
            >
              {SUPPORTED_BASES.map((base) => (
                <option key={base} value={base}>{t(BASE_NAMES[base])}</option>
              ))}
            </select>
          </div>
          <input
            className="baseconv-value"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={t('base.inputPlaceholder')}
            aria-label={t('base.inputAria')}
            inputMode="text"
            spellCheck={false}
          />
        </div>
      </section>

      <section className="baseconv-results" aria-labelledby="baseconv-results-title">
        <div className="baseconv-results-head">
          <h2 id="baseconv-results-title">{t('base.resultsTitle')}</h2>
          {result.valid && <span className="baseconv-decimal">{t('base.decimal', { value: result.decimal ?? '' })}</span>}
        </div>
        <div className="baseconv-rows">
          {SUPPORTED_BASES.map((base) => {
            const value = result.valid ? result.values[base] : ''
            return (
              <div key={base} className="baseconv-row">
                <span className="baseconv-row-label">{t(BASE_NAMES[base])}</span>
                <code className="baseconv-row-value">{value || t('base.empty')}</code>
                <button
                  className="button button-ghost baseconv-row-copy"
                  type="button"
                  onClick={() => { void handleCopy(value) }}
                  disabled={!value}
                  aria-label={t('base.copyAria', { base: base })}
                >
                  <Copy size={14} />
                </button>
              </div>
            )
          })}
        </div>
        {!result.valid && <p className="baseconv-invalid"><CircleAlert size={14} />{t('base.invalid')}</p>}
      </section>

      <p className="baseconv-privacy"><Binary size={14} />{t('base.privacy')}</p>
    </div>
  )
}
