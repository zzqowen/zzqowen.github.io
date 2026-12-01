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
import { estimateEntropy, generatePassword } from './passwordUtils'
import './PasswordTool.css'

type NoticeTone = 'neutral' | 'success' | 'error'

interface Notice {
  tone: NoticeTone
  key: TranslationKey
}

interface Options {
  length: number
  uppercase: boolean
  lowercase: boolean
  numbers: boolean
  symbols: boolean
}

const DEFAULTS: Options = { length: 16, uppercase: true, lowercase: true, numbers: true, symbols: true }

export default function PasswordTool() {
  const { t } = useI18n()
  const [options, setOptions] = useState<Options>(DEFAULTS)
  const [seed, setSeed] = useState(0)
  const [notice, setNotice] = useState<Notice>({ tone: 'neutral', key: 'pass.noticeInitial' })

  const password = useMemo(() => {
    void seed // seed 递增用于触发重新生成
    return generatePassword(options)
  }, [options, seed])
  const entropy = estimateEntropy(options)
  const strength = Math.min(100, Math.round((entropy / 128) * 100))

  function regenerate() {
    setSeed((value) => value + 1)
    setNotice({ tone: 'success', key: 'pass.noticeGenerated' })
  }

  function handleSample() {
    setOptions(DEFAULTS)
    setSeed((value) => value + 1)
    setNotice({ tone: 'neutral', key: 'pass.noticeSample' })
  }

  function handleClear() {
    setOptions(DEFAULTS)
    setSeed((value) => value + 1)
    setNotice({ tone: 'neutral', key: 'pass.noticeCleared' })
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(password)
      setNotice({ tone: 'success', key: 'pass.noticeCopied' })
    } catch {
      setNotice({ tone: 'error', key: 'pass.noticeCopyFailed' })
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault()
      regenerate()
    }
  }

  function update<K extends keyof Options>(key: K, value: Options[K]) {
    setOptions((prev) => ({ ...prev, [key]: value }))
  }

  const hasCustom = JSON.stringify(options) !== JSON.stringify(DEFAULTS)

  return (
    <div className="pass-tool" onKeyDown={handleKeyDown}>
      <div className="pass-toolbar">
        <div className="pass-toolbar-info">
          <span className="pass-toolbar-count"><KeyRound size={16} />{t('pass.hint')}</span>
        </div>
        <div className="pass-toolbar-actions">
          <button className="button button-primary" type="button" onClick={regenerate}>
            <RefreshCw size={15} />{t('pass.generate')}
          </button>
          <button className="button button-ghost" type="button" onClick={() => { void handleCopy() }}>
            <Copy size={15} />{t('pass.copy')}
          </button>
          <button className="button button-ghost" type="button" onClick={handleSample}>
            <Sparkles size={15} />{t('pass.sample')}
          </button>
          <button className="button button-ghost" type="button" onClick={handleClear} disabled={!hasCustom}>
            <Eraser size={15} />{t('pass.clear')}
          </button>
        </div>
      </div>

      <div className="pass-notice" data-tone={notice.tone} role="status" aria-live="polite" aria-atomic="true">
        {notice.tone === 'success'
          ? <CheckCircle2 size={16} />
          : notice.tone === 'error'
            ? <CircleAlert size={16} />
            : <KeyRound size={16} />}
        <span>{t(notice.key)}</span>
        <span className="pass-shortcut"><kbd>Ctrl / ⌘</kbd> + <kbd>Enter</kbd></span>
      </div>

      <section className="pass-options" aria-labelledby="pass-options-title">
        <div className="pass-options-head">
          <h2 id="pass-options-title">{t('pass.optionsTitle')}</h2>
        </div>
        <div className="pass-options-grid">
          <label className="pass-field pass-field-length">
            <span>{t('pass.length', { count: options.length })}</span>
            <input
              type="range"
              min={8}
              max={64}
              value={options.length}
              onChange={(event) => update('length', Number(event.target.value))}
              aria-label={t('pass.lengthAria')}
            />
          </label>
          <div className="pass-checks">
            <label className="pass-check">
              <input
                type="checkbox"
                checked={options.uppercase}
                onChange={(event) => update('uppercase', event.target.checked)}
              />
              {t('pass.uppercase')}
            </label>
            <label className="pass-check">
              <input
                type="checkbox"
                checked={options.lowercase}
                onChange={(event) => update('lowercase', event.target.checked)}
              />
              {t('pass.lowercase')}
            </label>
            <label className="pass-check">
              <input
                type="checkbox"
                checked={options.numbers}
                onChange={(event) => update('numbers', event.target.checked)}
              />
              {t('pass.numbers')}
            </label>
            <label className="pass-check">
              <input
                type="checkbox"
                checked={options.symbols}
                onChange={(event) => update('symbols', event.target.checked)}
              />
              {t('pass.symbols')}
            </label>
          </div>
        </div>
      </section>

      <section className="pass-result" aria-labelledby="pass-result-title">
        <div className="pass-result-head">
          <h2 id="pass-result-title">{t('pass.resultTitle')}</h2>
          <span className={`pass-strength pass-strength-${strength < 50 ? 'low' : strength < 80 ? 'mid' : 'high'}`}>
            {t('pass.strength', { percent: strength })}
          </span>
        </div>
        <div className="pass-result-body">
          <code className="pass-value">{password}</code>
        </div>
      </section>

      <p className="pass-privacy"><ShieldCheck size={14} />{t('pass.privacy')}</p>
    </div>
  )
}
