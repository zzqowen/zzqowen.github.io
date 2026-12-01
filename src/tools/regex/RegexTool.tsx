import { useMemo, useState } from 'react'
import {
  CheckCircle2,
  CircleAlert,
  Copy,
  Eraser,
  ShieldCheck,
  Sparkles,
  Type,
} from 'lucide-react'
import { useI18n } from '../../i18n/context'
import type { TranslationKey } from '../../i18n/dictionary'
import { testRegex } from './regexUtils'
import './RegexTool.css'

const SAMPLE_PATTERN = '\\b\\d+\\b'
const SAMPLE_TEXT = 'Owen 工具箱：工号 1024 与版本号 2.3.1'

type NoticeTone = 'neutral' | 'success' | 'error'

interface Notice {
  tone: NoticeTone
  key: TranslationKey
  vars?: Record<string, string | number>
}

const FLAG_OPTIONS = ['g', 'i', 'm', 's', 'u', 'y']

export default function RegexTool() {
  const { t } = useI18n()
  const [pattern, setPattern] = useState(SAMPLE_PATTERN)
  const [flags, setFlags] = useState('g')
  const [text, setText] = useState(SAMPLE_TEXT)
  const [notice, setNotice] = useState<Notice>({ tone: 'neutral', key: 'regex.noticeInitial' })

  const result = useMemo(() => testRegex(pattern, flags, text), [pattern, flags, text])

  function toggleFlag(flag: string) {
    setFlags((current) => (current.includes(flag) ? current.replace(flag, '') : current + flag))
  }

  function handleSample() {
    setPattern(SAMPLE_PATTERN)
    setFlags('g')
    setText(SAMPLE_TEXT)
    setNotice({ tone: 'neutral', key: 'regex.noticeSample' })
  }

  function handleClear() {
    setPattern('')
    setText('')
    setNotice({ tone: 'neutral', key: 'regex.noticeCleared' })
  }

  async function handleCopy() {
    if (result.count === 0) return
    try {
      await navigator.clipboard.writeText(result.matches.map((match) => match.text).join('\n'))
      setNotice({ tone: 'success', key: 'regex.noticeCopied' })
    } catch {
      setNotice({ tone: 'error', key: 'regex.noticeCopyFailed' })
    }
  }

  return (
    <div className="regex-tool">
      <div className="regex-toolbar">
        <div className="regex-toolbar-info">
          <span className="regex-toolbar-count"><Type size={16} />{t('regex.hint')}</span>
        </div>
        <div className="regex-toolbar-actions">
          <button className="button button-ghost" type="button" onClick={handleSample}>
            <Sparkles size={15} />{t('regex.sample')}
          </button>
          <button
            className="button button-ghost"
            type="button"
            onClick={() => { void handleCopy() }}
            disabled={result.count === 0}
          >
            <Copy size={15} />{t('regex.copyMatches')}
          </button>
          <button
            className="button button-ghost"
            type="button"
            onClick={handleClear}
            disabled={!pattern && !text}
          >
            <Eraser size={15} />{t('regex.clear')}
          </button>
        </div>
      </div>

      <div className="regex-notice" data-tone={notice.tone} role="status" aria-live="polite" aria-atomic="true">
        {notice.tone === 'success'
          ? <CheckCircle2 size={16} />
          : notice.tone === 'error'
            ? <CircleAlert size={16} />
            : <Type size={16} />}
        <span>{t(notice.key, notice.vars)}</span>
      </div>

      <section className="regex-input" aria-labelledby="regex-pattern-title">
        <div className="regex-input-head">
          <h2 id="regex-pattern-title">{t('regex.patternTitle')}</h2>
        </div>
        <div className="regex-pattern-row">
          <code className="regex-slash">/</code>
          <input
            className="regex-pattern"
            value={pattern}
            onChange={(event) => setPattern(event.target.value)}
            placeholder={t('regex.patternPlaceholder')}
            aria-label={t('regex.patternAria')}
            spellCheck={false}
          />
          <code className="regex-slash">/</code>
          <div className="regex-flags" role="group" aria-label={t('regex.flagsAria')}>
            {FLAG_OPTIONS.map((flag) => (
              <button
                key={flag}
                type="button"
                className={flags.includes(flag) ? 'active' : ''}
                onClick={() => toggleFlag(flag)}
                aria-pressed={flags.includes(flag)}
              >
                {flag}
              </button>
            ))}
          </div>
        </div>
        <p className="regex-text-label" id="regex-text-title">{t('regex.textTitle')}</p>
        <textarea
          className="regex-text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={t('regex.textPlaceholder')}
          aria-label={t('regex.textAria')}
          spellCheck={false}
        />
      </section>

      <section className="regex-result" aria-labelledby="regex-result-title">
        <div className="regex-result-head">
          <h2 id="regex-result-title">
            {result.valid
              ? t('regex.resultTitle', { count: result.count })
              : t('regex.invalidTitle')}
          </h2>
        </div>
        {result.valid ? (
          <div className="regex-matches">
            {result.matches.map((match, index) => (
              <div key={index} className="regex-match">
                <span className="regex-match-index">{match.index}</span>
                <code className="regex-match-text">{match.text}</code>
                {match.groups.length > 0 && (
                  <span className="regex-match-groups">
                    {match.groups.map((group, groupIndex) => (
                      <em key={groupIndex}>{group || '∅'}</em>
                    ))}
                  </span>
                )}
              </div>
            ))}
            {result.matches.length === 0 && <p className="regex-empty">{t('regex.noMatches')}</p>}
          </div>
        ) : (
          <p className="regex-invalid"><CircleAlert size={14} />{t('regex.invalid')}</p>
        )}
      </section>

      <p className="regex-privacy"><ShieldCheck size={14} />{t('regex.privacy')}</p>
    </div>
  )
}
