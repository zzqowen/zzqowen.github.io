import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  Check,
  FileJson2,
  Image as ImageIcon,
  Search,
  SearchX,
  ShieldCheck,
  X,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useI18n } from '../i18n/context'
import { localize } from '../i18n/localize'
import { moduleRegistry } from '../modules/registry'
import { filterModules } from '../tools/filterModules'
import { getToolsByModule, toolRegistry } from '../tools/registry'

export default function ToolsLibraryPage() {
  const { language, t } = useI18n()
  const [query, setQuery] = useState('')
  const filteredModules = useMemo(
    () => filterModules(moduleRegistry, toolRegistry, query),
    [query],
  )

  const keyword = query.trim().toLocaleLowerCase()

  // 组内按工具级过滤：有搜索词时仅保留命中的工具，否则展示模块下全部工具
  const visibleTools = (moduleId: string) => {
    const tools = getToolsByModule(moduleId)
    if (!keyword) return tools
    return tools.filter((tool) =>
      [tool.name.zh, tool.name.en, tool.description.zh, tool.description.en, ...tool.keywords]
        .join(' ')
        .toLocaleLowerCase()
        .includes(keyword),
    )
  }

  useEffect(() => {
    document.title = t('home.pageTitle')
  }, [t])

  return (
    <div className="library-page">
      <section className="tools-section container" aria-labelledby="tools-heading">
        <div className="section-heading">
          <div>
            <span className="section-kicker">{t('home.modulesKicker')}</span>
            <h2 id="tools-heading">{t('home.modulesTitle')}</h2>
          </div>
          <p>{t('home.modulesHint')}</p>
        </div>

        <div className="tool-filters">
          <label className="search-box">
            <Search size={19} aria-hidden="true" />
            <span className="sr-only">{t('home.searchAria')}</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('home.search')}
            />
            {query && (
              <button type="button" onClick={() => setQuery('')} aria-label={t('home.clearSearch')}>
                <X size={16} />
              </button>
            )}
          </label>
        </div>

        <div className="results-meta" aria-live="polite">
          <span>{t('home.moduleCount', { count: filteredModules.length })}</span>
          <span>{t('home.toolTotal', { count: toolRegistry.length })}</span>
        </div>

        {filteredModules.length > 0 ? (
          <>
            <div className="tool-groups">
              {filteredModules.map((module) => {
                const tools = visibleTools(module.id)
                if (tools.length === 0) return null
                const ModuleIcon = module.icon

                return (
                  <section className="tool-group" data-accent={module.accent} key={module.id}>
                    <div className="tool-group-head">
                      <span className="tool-group-icon"><ModuleIcon size={20} strokeWidth={1.7} /></span>
                      <div className="tool-group-title">
                        <h3>{localize(module.name, language)}</h3>
                        <p>{localize(module.description, language)}</p>
                      </div>
                      <span className="tool-group-count">{t('home.toolCount', { count: tools.length })}</span>
                    </div>
                    <div className="tool-group-grid">
                      {tools.map((tool) => {
                        const ToolIcon = tool.icon
                        return (
                          <Link
                            className="tool-item"
                            data-accent={tool.accent}
                            to={`/modules/${module.id}/${tool.id}`}
                            key={tool.id}
                          >
                            <span className="tool-item-icon"><ToolIcon size={18} strokeWidth={1.7} /></span>
                            <div className="tool-item-body">
                              <h4>{localize(tool.name, language)}</h4>
                              <p>{localize(tool.description, language)}</p>
                            </div>
                            <span className="tool-item-arrow"><ArrowRight size={16} /></span>
                          </Link>
                        )
                      })}
                    </div>
                  </section>
                )
              })}
            </div>
            <div className="tool-card tool-card-coming" aria-label={t('home.modulesAria')}>
              <div className="coming-pattern" aria-hidden="true"><FileJson2 size={38} /><ImageIcon size={30} /></div>
              <div className="tool-card-body">
                <span className="tool-category">{t('home.comingKicker')}</span>
                <h3>{t('home.comingTitle')}</h3>
                <p>{t('home.comingDesc')}</p>
              </div>
              <span className="coming-label"><span />{t('home.comingLabel')}</span>
            </div>
          </>
        ) : (
          <div className="empty-state">
            <SearchX size={34} />
            <h3>{t('home.emptyTitle')}</h3>
            <p>{t('home.emptyDesc')}</p>
            <button className="button button-secondary" type="button" onClick={() => setQuery('')}>
              {t('home.emptyAction')}
            </button>
          </div>
        )}
      </section>

      <section className="privacy-section container" aria-labelledby="privacy-heading">
        <div className="privacy-icon"><ShieldCheck size={31} /></div>
        <div className="privacy-copy">
          <span className="section-kicker">{t('home.privacyKicker')}</span>
          <h2 id="privacy-heading">{t('home.privacyTitle')}</h2>
          <p>{t('home.privacyDesc')}</p>
        </div>
        <div className="privacy-points">
          <span><Check size={15} />{t('home.privacyNoSignup')}</span>
          <span><Check size={15} />{t('home.privacyNoUpload')}</span>
          <span><Check size={15} />{t('home.privacyFree')}</span>
        </div>
      </section>
    </div>
  )
}
