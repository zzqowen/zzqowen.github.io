/**
 * 跨源隔离（COI）启用器。
 *
 * 多线程 ffmpeg.wasm 需要 SharedArrayBuffer，前提是页面处于跨源隔离环境
 * （COOP=same-origin 且 COEP=require-corp）。GitHub Pages 无法直接设响应头，故用
 * Service Worker（public/sw-coi.js）拦截顶层文档补上这两头。
 *
 * 本模块在应用启动时（render 之前）调用一次：
 *   - 若已 crossOriginIsolated（SW 已生效，或 dev server 直接下发了头）→ 什么都不做；
 *   - 否则注册 sw-coi.js 并 reload 一次，让 SW 接管顶层文档；
 *   - 用 sessionStorage 标记确保同一 tab 最多 reload 一次，避免死循环；
 *   - 注册失败（如 Safari 不支持）静默忽略，videoEngine 会回退单线程核心。
 *
 * 注意：dev/preview 环境由 vite server.headers 直接下发 COOP/COEP（见 vite.config.ts），
 * 无需 SW，因此生产构建才调用本函数。
 */

const RELOAD_FLAG_KEY = 'sw-coi-reloaded'

export function enableCOIServiceWorker(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return

  // 已处于跨源隔离环境（SW 已补头 / dev 直接下发）——无需处理。
  if (window.crossOriginIsolated) return

  const swURL = `${import.meta.env.BASE_URL}sw-coi.js`

  navigator.serviceWorker
    .register(swURL)
    .then(() => {
      // 注册成功后，若本 tab 尚未因 COI 重载过，则 reload 一次让 SW 给顶层文档补头。
      // sessionStorage 在同一 tab 内跨 reload 保留，确保最多重载一次。
      if (!sessionStorage.getItem(RELOAD_FLAG_KEY)) {
        sessionStorage.setItem(RELOAD_FLAG_KEY, '1')
        window.location.reload()
      }
    })
    .catch(() => {
      // 注册失败（Safari / 不支持 SW / 非安全上下文）：静默回退单线程。
    })
}
