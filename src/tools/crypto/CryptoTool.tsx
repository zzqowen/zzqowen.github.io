import { useState } from 'react'
import {
  CheckCircle2,
  CircleAlert,
  Copy,
  Eraser,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  Unlock,
} from 'lucide-react'
import { useI18n } from '../../i18n/context'
import type { TranslationKey } from '../../i18n/dictionary'
import { decryptAesGcm, decodeBase64, encodeBase64, encryptAesGcm } from './cryptoUtils'
import './CryptoTool.css'

type NoticeTone = 'neutral' | 'success' | 'error'

interface Notice {
  tone: NoticeTone
  key: TranslationKey
  vars?: Record<string, string | number>
}

type CryptoTab = 'b64' | 'aes'

export default function CryptoTool() {
  const { t } = useI18n()
  const [tab, setTab] = useState<CryptoTab>('b64')
  const [notice, setNotice] = useState<Notice>({ tone: 'neutral', key: 'crypto.noticeInitial' })

  // base64
  const [b64Text, setB64Text] = useState('Owen Toolbox')
  const b64Encoded = b64Text ? encodeBase64(b64Text) : ''

  // aes
  const [aesText, setAesText] = useState('')
  const [aesPassword, setAesPassword] = useState('')
  const [saltB64, setSaltB64] = useState('')
  const [cipherB64, setCipherB64] = useState('')

  async function handleB64Copy() {
    if (!b64Encoded) return
    try {
      await navigator.clipboard.writeText(b64Encoded)
      setNotice({ tone: 'success', key: 'crypto.noticeB64Copied' })
    } catch {
      setNotice({ tone: 'error', key: 'crypto.noticeCopyFailed' })
    }
  }

  async function handleB64Decode() {
    try {
      setB64Text(decodeBase64(b64Encoded))
      setNotice({ tone: 'success', key: 'crypto.noticeB64Decoded' })
    } catch {
      setNotice({ tone: 'error', key: 'crypto.noticeB64Invalid' })
    }
  }

  function handleB64Sample() {
    setB64Text('Owen Toolbox')
    setNotice({ tone: 'neutral', key: 'crypto.noticeSample' })
  }

  function handleB64Clear() {
    setB64Text('')
    setNotice({ tone: 'neutral', key: 'crypto.noticeCleared' })
  }

  async function handleAesEncrypt() {
    if (!aesText || !aesPassword) {
      setNotice({ tone: 'error', key: 'crypto.noticeAesMissing' })
      return
    }
    try {
      const result = await encryptAesGcm(aesText, aesPassword)
      setSaltB64(result.saltB64)
      setCipherB64(result.ciphertextB64)
      setNotice({ tone: 'success', key: 'crypto.noticeAesEncrypted' })
    } catch {
      setNotice({ tone: 'error', key: 'crypto.noticeAesFailed' })
    }
  }

  async function handleAesDecrypt() {
    if (!cipherB64 || !aesPassword || !saltB64) {
      setNotice({ tone: 'error', key: 'crypto.noticeAesMissing' })
      return
    }
    try {
      const text = await decryptAesGcm(cipherB64, aesPassword, saltB64)
      setAesText(text)
      setNotice({ tone: 'success', key: 'crypto.noticeAesDecrypted' })
    } catch {
      setNotice({ tone: 'error', key: 'crypto.noticeAesBadPassword' })
    }
  }

  async function handleAesCopy() {
    if (!cipherB64) return
    try {
      await navigator.clipboard.writeText(cipherB64)
      setNotice({ tone: 'success', key: 'crypto.noticeCopied' })
    } catch {
      setNotice({ tone: 'error', key: 'crypto.noticeCopyFailed' })
    }
  }

  return (
    <div className="crypto-tool">
      <div className="crypto-toolbar">
        <div className="crypto-tabs" role="tablist" aria-label={t('crypto.tabsAria')}>
          <button
            className={tab === 'b64' ? 'active' : ''}
            type="button"
            role="tab"
            aria-selected={tab === 'b64'}
            onClick={() => setTab('b64')}
          >
            <Lock size={14} />{t('crypto.tabB64')}
          </button>
          <button
            className={tab === 'aes' ? 'active' : ''}
            type="button"
            role="tab"
            aria-selected={tab === 'aes'}
            onClick={() => setTab('aes')}
          >
            <KeyRound size={14} />{t('crypto.tabAes')}
          </button>
        </div>
        <div className="crypto-actions">
          {tab === 'b64' ? (
            <>
              <button className="button button-ghost" type="button" onClick={handleB64Sample}>
                <Sparkles size={15} />{t('crypto.sample')}
              </button>
              <button
                className="button button-ghost"
                type="button"
                onClick={() => { void handleB64Copy() }}
                disabled={!b64Encoded}
              >
                <Copy size={15} />{t('crypto.copy')}
              </button>
              <button className="button button-ghost" type="button" onClick={handleB64Clear} disabled={!b64Text}>
                <Eraser size={15} />{t('crypto.clear')}
              </button>
            </>
          ) : (
            <button
              className="button button-ghost"
              type="button"
              onClick={() => {
                setAesText('')
                setAesPassword('')
                setSaltB64('')
                setCipherB64('')
                setNotice({ tone: 'neutral', key: 'crypto.noticeCleared' })
              }}
            >
              <Eraser size={15} />{t('crypto.clear')}
            </button>
          )}
        </div>
      </div>

      <div className="crypto-notice" data-tone={notice.tone} role="status" aria-live="polite" aria-atomic="true">
        {notice.tone === 'success'
          ? <CheckCircle2 size={16} />
          : notice.tone === 'error'
            ? <CircleAlert size={16} />
            : <Lock size={16} />}
        <span>{t(notice.key, notice.vars)}</span>
      </div>

      {tab === 'b64' ? (
        <div className="crypto-b64">
          <section className="crypto-panel" aria-labelledby="crypto-b64-in-title">
            <div className="crypto-panel-head">
              <span><Lock size={15} />{t('crypto.b64Input')}</span>
            </div>
            <textarea
              className="crypto-editor"
              value={b64Text}
              onChange={(event) => setB64Text(event.target.value)}
              placeholder={t('crypto.b64InputPlaceholder')}
              aria-label={t('crypto.b64InputAria')}
              spellCheck={false}
            />
          </section>
          <section className="crypto-panel" aria-labelledby="crypto-b64-out-title">
            <div className="crypto-panel-head">
              <span><Unlock size={15} />{t('crypto.b64Output')}</span>
              <div className="crypto-panel-actions">
                <button className="button button-ghost crypto-mini" type="button" onClick={() => { void handleB64Decode() }} disabled={!b64Encoded}>
                  {t('crypto.b64Decode')}
                </button>
                <button className="button button-ghost crypto-mini" type="button" onClick={() => { void handleB64Copy() }} disabled={!b64Encoded}>
                  <Copy size={13} />{t('crypto.copy')}
                </button>
              </div>
            </div>
            <textarea
              className="crypto-editor crypto-editor-readonly"
              readOnly
              value={b64Encoded}
              placeholder={t('crypto.b64OutputEmpty')}
              aria-label={t('crypto.b64OutputAria')}
              spellCheck={false}
            />
          </section>
        </div>
      ) : (
        <div className="crypto-aes">
          <section className="crypto-panel" aria-labelledby="crypto-aes-in-title">
            <div className="crypto-panel-head">
              <span><Lock size={15} />{t('crypto.aesInput')}</span>
            </div>
            <textarea
              className="crypto-editor"
              value={aesText}
              onChange={(event) => setAesText(event.target.value)}
              placeholder={t('crypto.aesInputPlaceholder')}
              aria-label={t('crypto.aesInputAria')}
              spellCheck={false}
            />
            <div className="crypto-aes-fields">
              <input
                className="crypto-password"
                type="password"
                value={aesPassword}
                onChange={(event) => setAesPassword(event.target.value)}
                placeholder={t('crypto.passwordPlaceholder')}
                aria-label={t('crypto.passwordAria')}
              />
              <button className="button button-primary" type="button" onClick={() => { void handleAesEncrypt() }}>
                <Lock size={15} />{t('crypto.encrypt')}
              </button>
            </div>
          </section>
          <section className="crypto-panel" aria-labelledby="crypto-aes-out-title">
            <div className="crypto-panel-head">
              <span><Unlock size={15} />{t('crypto.aesOutput')}</span>
              <div className="crypto-panel-actions">
                <button className="button button-ghost crypto-mini" type="button" onClick={() => { void handleAesDecrypt() }} disabled={!cipherB64}>
                  {t('crypto.decrypt')}
                </button>
                <button className="button button-ghost crypto-mini" type="button" onClick={() => { void handleAesCopy() }} disabled={!cipherB64}>
                  <Copy size={13} />{t('crypto.copy')}
                </button>
              </div>
            </div>
            <div className="crypto-aes-meta">
              <label>
                <span>{t('crypto.salt')}</span>
                <input
                  className="crypto-password"
                  value={saltB64}
                  onChange={(event) => setSaltB64(event.target.value)}
                  placeholder={t('crypto.saltPlaceholder')}
                  aria-label={t('crypto.saltAria')}
                  spellCheck={false}
                />
              </label>
            </div>
            <textarea
              className="crypto-editor crypto-editor-readonly"
              readOnly
              value={cipherB64}
              placeholder={t('crypto.aesOutputEmpty')}
              aria-label={t('crypto.aesOutputAria')}
              spellCheck={false}
            />
          </section>
        </div>
      )}

      <p className="crypto-privacy"><ShieldCheck size={14} />{t('crypto.privacy')}</p>
    </div>
  )
}
