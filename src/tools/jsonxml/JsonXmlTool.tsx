import { useMemo, useState } from 'react'
import {
  ArrowLeftRight,
  CheckCircle2,
  CircleAlert,
  Copy,
  Download,
  Eraser,
  FileJson,
  FileCode,
  ShieldCheck,
  Sparkles,
  Type,
} from 'lucide-react'
import { useI18n } from '../../i18n/context'
import type { TranslationKey } from '../../i18n/dictionary'
import { jsonToXml, parseJson, xmlToJson } from './jsonXml'
import './JsonXmlTool.css'

type JxTab = 'toXml' | 'toJson'
type NoticeTone = 'neutral' | 'success' | 'error'

interface Notice {
  tone: NoticeTone
  key: TranslationKey
  vars?: Record<string, string | number>
}

const SAMPLE_JSON = `{
  "name": "Owen 工具箱",
  "version": "1.0.0",
  "local": true,
  "tags": ["json", "xml", "convert"],
  "author": { "role": "developer" }
}`

const SAMPLE_XML = `<?xml version="1.0" encoding="UTF-8"?>
<root>
  <name>Owen 工具箱</name>
  <version>1.0.0</version>
  <local>true</local>
  <tags>
    <item>json</item>
    <item>xml</item>
    <item>convert</item>
  </tags>
  <author>
    <role>developer</role>
  </author>
</root>`

export default function JsonXmlTool() {
  const { t } = useI18n()
  const [tab, setTab] = useState<JxTab>('toXml')
  const [jsonInput, setJsonInput] = useState('')
  const [xmlInput, setXmlInput] = useState('')
  const [root, setRoot] = useState('root')
  const [parseScalars, setParseScalars] = useState(true)
  const [notice, setNotice] = useState<Notice>({ tone: 'neutral', key: 'jx.noticeInitial' })

  const source = tab === 'toXml' ? jsonInput : xmlInput

  interface Output {
    text: string
    valid: boolean
    error: boolean
    message?: string
  }

  const output: Output = useMemo(() => {
    if (!source.trim()) return { text: '', valid: true, error: false }
    if (tab === 'toXml') {
      const parsed = parseJson(jsonInput)
      if (!parsed.ok) return { text: '', valid: false, error: true, message: parsed.error }
      const safeRoot = (root.trim() || 'root').replace(/[^\w:.-]/g, '')
      return { text: jsonToXml(JSON.parse(jsonInput.trim()), { root: safeRoot, indent: 2, declaration: true }), valid: true, error: false }
    }
    const parsed = xmlToJson(xmlInput, { parseNumbers: parseScalars, parseBooleans: parseScalars })
    if (!parsed.ok) return { text: '', valid: false, error: true }
    return { text: JSON.stringify(parsed.json, null, 2), valid: true, error: false }
  }, [source, tab, jsonInput, xmlInput, root, parseScalars])

  function loadSample() {
    if (tab === 'toXml') setJsonInput(SAMPLE_JSON)
    else setXmlInput(SAMPLE_XML)
    setNotice({ tone: 'success', key: 'jx.noticeSample' })
  }

  function clear() {
    if (tab === 'toXml') setJsonInput('')
    else setXmlInput('')
    setNotice({ tone: 'neutral', key: 'jx.noticeCleared' })
  }

  async function handleCopy() {
    if (!output.text) return
    try {
      await navigator.clipboard.writeText(output.text)
      setNotice({ tone: 'success', key: 'jx.noticeCopied' })
    } catch {
      setNotice({ tone: 'error', key: 'jx.noticeCopyFailed' })
    }
  }

  function handleDownload() {
    if (!output.text) return
    const name = tab === 'toXml' ? 'converted.xml' : 'converted.json'
    const blob = new Blob([output.text], { type: tab === 'toXml' ? 'application/xml' : 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = name
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    setNotice({ tone: 'success', key: 'jx.noticeDownloaded' })
  }

  const isJson = tab === 'toXml'
  const inputTitle = isJson ? t('jx.inputTitleJson') : t('jx.inputTitleXml')
  const outputTitle = isJson ? t('jx.outputTitleXml') : t('jx.outputTitleJson')
  const outputAria = isJson ? t('jx.outputAriaXml') : t('jx.outputAriaJson')
  const inputPlaceholder = isJson ? t('jx.jsonPlaceholder') : t('jx.xmlPlaceholder')
  const inputAria = isJson ? t('jx.jsonAria') : t('jx.xmlAria')

  const errorNotice: Notice = isJson
    ? { tone: 'error', key: 'jx.noticeJsonInvalid', vars: { message: output.message ?? '' } }
    : { tone: 'error', key: 'jx.noticeXmlInvalid' }

  return (
    <div className="jx-tool">
      <div className="jx-toolbar">
        <div className="jx-tabs" role="tablist" aria-label={t('jx.tabsAria')}>
          <button
            className={tab === 'toXml' ? 'active' : ''}
            type="button"
            role="tab"
            aria-selected={tab === 'toXml'}
            onClick={() => setTab('toXml')}
          >
            <FileJson size={14} />{t('jx.tabToXml')}
          </button>
          <button
            className={tab === 'toJson' ? 'active' : ''}
            type="button"
            role="tab"
            aria-selected={tab === 'toJson'}
            onClick={() => setTab('toJson')}
          >
            <ArrowLeftRight size={14} />{t('jx.tabToJson')}
          </button>
        </div>
        {isJson ? (
          <label className="jx-root">
            <span>{t('jx.rootLabel')}</span>
            <input value={root} onChange={(e) => setRoot(e.target.value)} aria-label={t('jx.rootAria')} spellCheck={false} />
          </label>
        ) : (
          <label className="jx-option">
            <input
              type="checkbox"
              checked={parseScalars}
              onChange={(event) => setParseScalars(event.target.checked)}
            />
            {t('jx.parseScalars')}
          </label>
        )}
      </div>

      <div className="jx-notice" data-tone={output.error ? 'error' : notice.tone} role="status" aria-live="polite" aria-atomic="true">
        {output.error ? (
          <CircleAlert size={16} />
        ) : notice.tone === 'success' ? (
          <CheckCircle2 size={16} />
        ) : (
          <Type size={16} />
        )}
        <span>{output.error ? t(errorNotice.key, errorNotice.vars) : t(notice.key, notice.vars)}</span>
      </div>

      <div className="jx-flow">
        <section className="jx-panel" aria-label={inputTitle}>
          <div className="jx-panel-head">
            <span>{isJson ? <FileJson size={15} /> : <FileCode size={15} />}{inputTitle}</span>
            <div className="jx-panel-actions">
              <button className="button button-ghost jx-mini" type="button" onClick={loadSample}>
                <Sparkles size={13} />{t('jx.sample')}
              </button>
              <button className="button button-ghost jx-mini" type="button" onClick={clear} disabled={!source}>
                <Eraser size={13} />{t('jx.clear')}
              </button>
            </div>
          </div>
          <textarea
            className="jx-editor"
            value={source}
            onChange={(event) => {
              if (isJson) setJsonInput(event.target.value)
              else setXmlInput(event.target.value)
            }}
            placeholder={inputPlaceholder}
            aria-label={inputAria}
            spellCheck={false}
          />
        </section>

        <section className="jx-panel" aria-label={outputTitle}>
          <div className="jx-panel-head">
            <span>{isJson ? <FileCode size={15} /> : <FileJson size={15} />}{outputTitle}</span>
            <div className="jx-panel-actions">
              <button className="button button-ghost jx-mini" type="button" onClick={() => { void handleCopy() }} disabled={!output.text}>
                <Copy size={13} />{t('jx.copy')}
              </button>
              <button className="button button-ghost jx-mini" type="button" onClick={handleDownload} disabled={!output.text}>
                <Download size={13} />{t('jx.download')}
              </button>
            </div>
          </div>
          <textarea
            className="jx-editor"
            readOnly
            value={output.text}
            placeholder={t('jx.outputEmpty')}
            aria-label={outputAria}
            spellCheck={false}
          />
          {output.text && <div className="jx-meta">{t('jx.chars', { count: output.text.length })}</div>}
        </section>
      </div>

      <p className="jx-privacy"><ShieldCheck size={14} />{t('jx.privacy')}</p>
    </div>
  )
}
