import { useEffect } from 'react'
import {
  ArrowRight,
  Braces,
  Check,
  Image as ImageIcon,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useI18n } from '../i18n/context'
import { toolRegistry } from '../tools/registry'

export default function HomePage() {
  const { t } = useI18n()

  useEffect(() => {
    document.title = t('home.pageTitle')
  }, [t])

  return (
    <section className="hero">
      <div className="container hero-grid">
        <div className="hero-copy">
          <div className="eyebrow"><Sparkles size={14} /> {t('home.eyebrow')}</div>
          <h1>{t('home.titleLine1')}<br /><span>{t('home.titleLine2')}</span></h1>
          <p className="hero-description">
            {t('home.description1')}<br className="desktop-break" />
            {t('home.description2')}
          </p>
          <div className="hero-actions">
            <Link className="button button-primary button-large" to="/library">
              {t('home.explore')}<ArrowRight size={18} />
            </Link>
            <span className="hero-assurance"><ShieldCheck size={17} />{t('home.assurance')}</span>
          </div>
          <dl className="hero-stats">
            <div><dt>{String(toolRegistry.length).padStart(2, '0')}</dt><dd>{t('home.statTools')}</dd></div>
            <div><dt>0</dt><dd>{t('home.statUploads')}</dd></div>
            <div><dt>100<span>%</span></dt><dd>{t('home.statFree')}</dd></div>
          </dl>
        </div>

        <div className="hero-visual" aria-label={t('home.heroAria')}>
          <div className="visual-orbit visual-orbit-one" />
          <div className="visual-orbit visual-orbit-two" />
          <div className="code-window">
            <div className="window-bar">
              <div className="window-dots"><i /><i /><i /></div>
              <span>example.json</span>
              <span className="window-status"><Check size={12} />{t('home.valid')}</span>
            </div>
            <div className="code-content" aria-hidden="true">
              <div><span className="code-line">1</span><span>{'{'}</span></div>
              <div><span className="code-line">2</span><span className="code-key">"idea"</span><span>: </span><span className="code-string">"make it simple"</span><span>,</span></div>
              <div><span className="code-line">3</span><span className="code-key">"local"</span><span>: </span><span className="code-boolean">true</span><span>,</span></div>
              <div><span className="code-line">4</span><span className="code-key">"tools"</span><span>: [</span></div>
              <div><span className="code-line">5</span><span className="code-string">"json"</span><span>, </span><span className="code-string">"image"</span></div>
              <div><span className="code-line">6</span><span>]</span></div>
              <div><span className="code-line">7</span><span>{'}'}</span></div>
            </div>
            <div className="code-footer"><Braces size={15} /><span>{t('home.formatted')}</span><span className="code-footer-meta">2 spaces</span></div>
          </div>
          <div className="floating-card floating-image">
            <span className="floating-icon"><ImageIcon size={21} /></span>
            <span><strong>{t('home.imageOptimized')}</strong><small>WebP · −68%</small></span>
            <span className="floating-check"><Check size={14} /></span>
          </div>
          <div className="floating-card floating-privacy">
            <ShieldCheck size={18} /><span>{t('home.localOnly')}</span>
          </div>
          <div className="visual-sticker" aria-hidden="true">LESS<br />FRICTION<span>✳</span></div>
        </div>
      </div>
    </section>
  )
}
