import { Suspense, useEffect } from 'react'
import { ArrowLeft, Home, LoaderCircle } from 'lucide-react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useI18n } from '../i18n/context'
import { localize } from '../i18n/localize'
import { getModuleById } from '../modules/registry'
import { getToolsByModule } from '../tools/registry'
import NotFoundPage from './NotFoundPage'

export default function ModulePage() {
  const { moduleId, toolId } = useParams()
  const navigate = useNavigate()
  const { language, t } = useI18n()
  const module = getModuleById(moduleId)
  const tools = module ? getToolsByModule(module.id) : []
  const activeTool = tools.find((tool) => tool.id === toolId) ?? tools[0]

  useEffect(() => {
    if (module && activeTool) {
      document.title = `${localize(activeTool.name, language)}｜${localize(module.name, language)}`
    }
  }, [module, activeTool, language])

  if (!module || !activeTool) return <NotFoundPage />
  if (!toolId) return <Navigate to={`/modules/${module.id}/${activeTool.id}`} replace />

  const ToolComponent = activeTool.component

  const goBack = () => {
    if (window.history.length > 1) navigate(-1)
    else navigate('/')
  }

  return (
    <div className="tool-page">
      <div className="container tool-page-topbar">
        <button className="back-btn" type="button" onClick={goBack} aria-label={t('module.back')}>
          <ArrowLeft size={18} />
        </button>
        <h1 className="tool-page-title">{localize(activeTool.name, language)}</h1>
        <div className="tool-topbar-spacer" />
        <button
          className="home-btn"
          type="button"
          onClick={() => navigate('/')}
          aria-label={t('module.home')}
        >
          <Home size={16} />
          <span>{t('module.home')}</span>
        </button>
      </div>

      <div className="container tool-workspace">
        <Suspense fallback={<div className="tool-loading"><LoaderCircle className="spin" size={24} />{t('module.loading')}</div>}>
          <ToolComponent />
        </Suspense>
      </div>
    </div>
  )
}
