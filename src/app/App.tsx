import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'
import HomePage from '../pages/HomePage'
import ModulePage from '../pages/ModulePage'
import NotFoundPage from '../pages/NotFoundPage'
import ToolsLibraryPage from '../pages/ToolsLibraryPage'
import { getToolById } from '../tools/registry'
import BackToTopButton from './BackToTopButton'
import SiteHeader from './SiteHeader'
import SiteFooter from './SiteFooter'

function ScrollManager() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])

  return null
}

function LegacyToolRedirect() {
  const { toolId } = useParams()
  const tool = getToolById(toolId)

  return <Navigate to={tool ? `/modules/${tool.moduleId}/${tool.id}` : '/'} replace />
}

export default function App() {
  const { pathname } = useLocation()
  const isHome = pathname === '/'
  const isModulePage = pathname.startsWith('/modules/')

  return (
    <div className={`app-shell${isModulePage ? ' app-shell-locked' : ''}`}>
      <ScrollManager />
      {!isModulePage && <SiteHeader />}
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/library" element={<ToolsLibraryPage />} />
          <Route path="/modules/:moduleId" element={<ModulePage />} />
          <Route path="/modules/:moduleId/:toolId" element={<ModulePage />} />
          <Route path="/tools/:toolId" element={<LegacyToolRedirect />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      {!isModulePage && isHome && <SiteFooter />}
      <BackToTopButton />
    </div>
  )
}
