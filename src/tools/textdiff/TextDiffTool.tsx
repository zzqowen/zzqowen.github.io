import { useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import {
  ArrowLeft,
  CheckCircle2,
  CircleAlert,
  Copy,
  Diff,
  Eraser,
  GitCompare,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { useI18n } from '../../i18n/context'
import type { TranslationKey } from '../../i18n/dictionary'
import type { DiffOp } from './diffUtils'
import { diffLines } from './diffUtils'
import './TextDiff.css'

const SAMPLE_LEFT = `function greet(name) {
  console.log("Hello," + name)
  return name.length
}

greet("Owen")`

const SAMPLE_RIGHT = `function greet(name) {
  console.log("Hi there, " + name)
  return name.length + 1
}

greet("Owen")
greet("World")`

type NoticeTone = 'neutral' | 'success' | 'error'

interface Notice {
  tone: NoticeTone
  key: TranslationKey
  vars?: Record<string, string | number>
}

export default function TextDiffTool() {
  const { t } = useI18n()
  const [left, setLeft] = useState('')
  const [right, setRight] = useState('')
  const [view, setView] = useState<'edit' | 'diff'>('edit')
  const [notice, setNotice] = useState<Notice>({ tone: 'neutral', key: 'tdiff.noticeInitial' })
  const [truncated, setTruncated] = useState(false)
  const opsRef = useRef<DiffOp[]>([])

  const hasAnyContent = left.trim().length > 0 || right.trim().length > 0
  const hasResult = view === 'diff'

  function compare() {
    const result = diffLines(left, right)
    opsRef.current = result.ops
    setTruncated(result.truncated)
    setView('diff')
    if (result.truncated) {
      setNotice({ tone: 'error', key: 'tdiff.noticeTruncated' })
    } else if (result.added === 0 && result.removed === 0) {
      setNotice({ tone: 'success', key: 'tdiff.noticeIdentical' })
    } else {
      setNotice({ tone: 'success', key: 'tdiff.noticeCompared', vars: { count: result.added + result.removed } })
    }
  }

  function handleLeftChange(value: string) {
    setLeft(value)
    if (hasResult) setView('edit')
  }

  function handleRightChange(value: string) {
    setRight(value)
    if (hasResult) setView('edit')
  }

  function handleSample() {
    setLeft(SAMPLE_LEFT)
    setRight(SAMPLE_RIGHT)
    const result = diffLines(SAMPLE_LEFT, SAMPLE_RIGHT)
    opsRef.current = result.ops
    setTruncated(result.truncated)
    setView('diff')
    setNotice({ tone: 'success', key: 'tdiff.noticeCompared', vars: { count: result.added + result.removed } })
  }

  function handleClear() {
    setLeft('')
    setRight('')
    setView('edit')
    opsRef.current = []
    setTruncated(false)
    setNotice({ tone: 'neutral', key: 'tdiff.noticeCleared' })
  }

  async function handleCopy() {
    if (!hasResult) return
    const lines: string[] = []
    opsRef.current.forEach((op) => {
      if (op.type === 'same') lines.push(' ' + op.text)
      else if (op.type === 'added') lines.push('+ ' + op.text)
      else lines.push('- ' + op.text)
    })
    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      setNotice({ tone: 'success', key: 'tdiff.noticeCopied' })
    } catch {
      setNotice({ tone: 'error', key: 'tdiff.noticeCopyFailed' })
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault()
      compare()
    }
  }

  const ops = opsRef.current

  return (
    <div className="tdiff-tool" onKeyDown={handleKeyDown}>
      <div className="tdiff-toolbar">
        <div className="tdiff-toolbar-info">
          <span className="tdiff-toolbar-count"><Diff size={16} />{t('tdiff.baseHint')}</span>
        </div>
        <div className="tdiff-toolbar-actions">
          <button className="button button-primary" type="button" onClick={compare}>
            <GitCompare size={15} />{t('tdiff.compare')}
          </button>
          <button className="button button-ghost" type="button" onClick={handleSample}>
            <Sparkles size={15} />{t('tdiff.sample')}
          </button>
          <button
            className="button button-ghost"
            type="button"
            onClick={handleClear}
            disabled={!hasAnyContent}
          >
            <Eraser size={15} />{t('tdiff.clear')}
          </button>
        </div>
      </div>

      <div className="tdiff-notice" data-tone={notice.tone} role="status" aria-live="polite" aria-atomic="true">
        {notice.tone === 'success'
          ? <CheckCircle2 size={16} />
          : notice.tone === 'error'
            ? <CircleAlert size={16} />
            : <Diff size={16} />}
        <span>{t(notice.key, notice.vars)}</span>
        <span className="tdiff-shortcut"><kbd>Ctrl / ⌘</kbd> + <kbd>Enter</kbd></span>
      </div>

      {view === 'edit' ? (
        <div className="tdiff-inputs">
          <section className="tdiff-input" aria-labelledby="tdiff-left-title">
            <div className="tdiff-input-head">
              <h2 id="tdiff-left-title">{t('tdiff.leftTitle')}</h2>
              <span className="tdiff-counter">{t('tdiff.lines', { count: left ? left.split('\n').length : 0 })}</span>
            </div>
            <textarea
              className="tdiff-editor"
              value={left}
              onChange={(event) => handleLeftChange(event.target.value)}
              placeholder={t('tdiff.leftPlaceholder')}
              aria-label={t('tdiff.leftAria')}
              spellCheck={false}
            />
          </section>
          <section className="tdiff-input" aria-labelledby="tdiff-right-title">
            <div className="tdiff-input-head">
              <h2 id="tdiff-right-title">{t('tdiff.rightTitle')}</h2>
              <span className="tdiff-counter">{t('tdiff.lines', { count: right ? right.split('\n').length : 0 })}</span>
            </div>
            <textarea
              className="tdiff-editor"
              value={right}
              onChange={(event) => handleRightChange(event.target.value)}
              placeholder={t('tdiff.rightPlaceholder')}
              aria-label={t('tdiff.rightAria')}
              spellCheck={false}
            />
          </section>
        </div>
      ) : (
        <section className="tdiff-result" aria-labelledby="tdiff-result-title">
          <div className="tdiff-result-bar">
            <h2 id="tdiff-result-title">{t('tdiff.resultTitle')}</h2>
            <div className="tdiff-result-actions">
              <div className="tdiff-legend" aria-label={t('tdiff.legendAria')}>
                <span data-kind="added">{t('tdiff.added')}</span>
                <span data-kind="removed">{t('tdiff.removed')}</span>
              </div>
              <button className="button button-ghost tdiff-result-button" type="button" onClick={() => setView('edit')}>
                <ArrowLeft size={14} />{t('tdiff.backToEdit')}
              </button>
              <button
                className="button button-ghost tdiff-result-button"
                type="button"
                onClick={() => { void handleCopy() }}
              >
                <Copy size={14} />{t('tdiff.copyReport')}
              </button>
            </div>
          </div>

          {truncated && <p className="tdiff-truncated"><CircleAlert size={14} />{t('tdiff.truncated')}</p>}

          <div className="tdiff-diffview">
            {ops.map((op, index) => (
              <div key={index} className={`tdiff-line tdiff-line-${op.type}`} data-kind={op.type}>
                <span className="tdiff-gutter tdiff-gutter-left">{op.leftLine > 0 ? op.leftLine : ''}</span>
                <span className="tdiff-gutter tdiff-gutter-right">{op.rightLine > 0 ? op.rightLine : ''}</span>
                <span className="tdiff-line-sign">{op.type === 'same' ? ' ' : op.type === 'added' ? '+' : '−'}</span>
                <code className="tdiff-line-text">{op.text || ' '}</code>
              </div>
            ))}
            {ops.length === 0 && <p className="tdiff-empty">{t('tdiff.identical')}</p>}
          </div>
        </section>
      )}

      <p className="tdiff-privacy"><ShieldCheck size={14} />{t('tdiff.privacy')}</p>
    </div>
  )
}
