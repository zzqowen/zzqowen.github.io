import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './app/App'
import LanguageProvider from './i18n/LanguageProvider'
import { enableCOIServiceWorker } from './coi'
import './styles/global.css'

// 生产环境（GitHub Pages）无法直接设响应头，注册跨源隔离 SW 以启用多线程 ffmpeg.wasm；
// dev/preview 由 vite server.headers 直接下发 COOP/COEP，无需 SW，故仅生产构建调用。
if (import.meta.env.PROD) enableCOIServiceWorker()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LanguageProvider>
      <HashRouter>
        <App />
      </HashRouter>
    </LanguageProvider>
  </StrictMode>,
)
