import { useMemo, useState } from 'react'
import {
  Code2,
  Copy,
  Download,
  Eraser,
  FileText,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { useI18n } from '../../i18n/context'
import type { TranslationKey } from '../../i18n/dictionary'
import { renderMarkdown } from './markdown'
import './MarkdownTool.css'

const SAMPLE = `# Markdown 预览

支持 **加粗**、*斜体*、~~删除线~~ 与 \`行内代码\`。

## 列表
- 无序项 A
- 无序项 B

## 有序
1. 第一步
2. 第二步

## 代码
\`\`\`js
function hello() {
  console.log("Hi")
}
\`\`\`

## 表格
| 名称 | 版本 |
| --- | --- |
| Owen | 1.0 |

> 引用：简单的小事，简单地做。

[访问示例](https://example.com)`

type NoticeTone = 'neutral' | 'success' | 'error'

interface Notice {
  tone: NoticeTone
  key: TranslationKey
}

export default function MarkdownTool() {
  const { t } = useI18n()
  const [markdown, setMarkdown] = useState(SAMPLE)
  const [tab, setTab] = useState<'split' | 'edit' | 'preview'>('split')
  const [notice, setNotice] = useState<Notice>({ tone: 'neutral', key: 'md.noticeInitial' })

  const html = useMemo(() => renderMarkdown(markdown), [markdown])
  const hasContent = markdown.trim().length > 0

  function handleSample() {
    setMarkdown(SAMPLE)
    setNotice({ tone: 'neutral', key: 'md.noticeSample' })
  }

  function handleClear() {
    setMarkdown('')
    setNotice({ tone: 'neutral', key: 'md.noticeCleared' })
  }

  async function handleCopy() {
    if (!hasContent) return
    try {
      await navigator.clipboard.writeText(markdown)
      setNotice({ tone: 'success', key: 'md.noticeCopied' })
    } catch {
      setNotice({ tone: 'error', key: 'md.noticeCopyFailed' })
    }
  }

  function handleDownload() {
    if (!hasContent) return
    const doc = `<!doctype html><html lang="zh"><head><meta charset="utf-8"><title>markdown</title><style>body{max-width:760px;margin:40px auto;padding:0 20px;font-family:Inter,system-ui,sans-serif;line-height:1.7}pre{background:#f4f4f4;padding:14px;border-radius:8px;overflow:auto}code{font-family:monospace}table{border-collapse:collapse}th,td{border:1px solid #ddd;padding:6px 12px}</style></head><body>${html}</body></html>`
    const blob = new Blob([doc], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'markdown-preview.html'
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    setNotice({ tone: 'success', key: 'md.noticeDownloaded' })
  }

  return (
    <div className="md-tool">
      <div className="md-toolbar">
        <div className="md-tabs" role="tablist" aria-label={t('md.tabsAria')}>
          <button
            className={tab === 'split' ? 'active' : ''}
            type="button"
            role="tab"
            aria-selected={tab === 'split'}
            onClick={() => setTab('split')}
          >
            {t('md.tabSplit')}
          </button>
          <button
            className={tab === 'edit' ? 'active' : ''}
            type="button"
            role="tab"
            aria-selected={tab === 'edit'}
            onClick={() => setTab('edit')}
          >
            {t('md.tabEdit')}
          </button>
          <button
            className={tab === 'preview' ? 'active' : ''}
            type="button"
            role="tab"
            aria-selected={tab === 'preview'}
            onClick={() => setTab('preview')}
          >
            {t('md.tabPreview')}
          </button>
        </div>
        <div className="md-actions">
          <button className="button button-ghost" type="button" onClick={handleSample}>
            <Sparkles size={15} />{t('md.sample')}
          </button>
          <button
            className="button button-ghost"
            type="button"
            onClick={() => { void handleCopy() }}
            disabled={!hasContent}
          >
            <Copy size={15} />{t('md.copy')}
          </button>
          <button
            className="button button-ghost"
            type="button"
            onClick={handleDownload}
            disabled={!hasContent}
          >
            <Download size={15} />{t('md.download')}
          </button>
          <button
            className="button button-ghost"
            type="button"
            onClick={handleClear}
            disabled={!hasContent}
          >
            <Eraser size={15} />{t('md.clear')}
          </button>
        </div>
      </div>

      <div className="md-notice" data-tone={notice.tone} role="status" aria-live="polite" aria-atomic="true">
        <FileText size={16} />
        <span>{t(notice.key)}</span>
      </div>

      <div className={`md-workspace md-workspace-${tab}`}>
        <section className="md-panel" aria-label={t('md.editorLabel')}>
          <div className="md-panel-head">
            <span><Code2 size={15} />{t('md.editorTitle')}</span>
            <span className="md-counter">{t('md.lines', { count: markdown ? markdown.split('\n').length : 0 })}</span>
          </div>
          <textarea
            className="md-editor"
            value={markdown}
            onChange={(event) => setMarkdown(event.target.value)}
            aria-label={t('md.editorAria')}
            spellCheck={false}
          />
        </section>

        <section className="md-panel" aria-label={t('md.previewLabel')}>
          <div className="md-panel-head">
            <span><FileText size={15} />{t('md.previewTitle')}</span>
          </div>
          {hasContent ? (
            <div className="md-preview markdown-body" dangerouslySetInnerHTML={{ __html: html }} />
          ) : (
            <p className="md-empty">{t('md.previewEmpty')}</p>
          )}
        </section>
      </div>

      <p className="md-privacy"><ShieldCheck size={14} />{t('md.privacy')}</p>
    </div>
  )
}
