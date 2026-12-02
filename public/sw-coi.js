/* sw-coi.js — 跨源隔离（COI）Service Worker
 *
 * GitHub Pages 无法为页面设置自定义响应头（不像 Cloudflare Pages / Netlify 支持 _headers），
 * 而多线程 ffmpeg.wasm 需要 SharedArrayBuffer，其前提是页面处于「跨源隔离」环境：
 *   Cross-Origin-Opener-Policy: same-origin
 *   Cross-Origin-Embedder-Policy: require-corp
 * 这两头只能由浏览器同源下发。本 SW 拦截「顶层文档 / 导航」请求，给响应补上上述两头，
 * 使 window.crossOriginIsolated === true，从而可跑多线程核心（@ffmpeg/core-mt）。
 *
 * 工作流：
 *   1. 首次访问：SW 尚未接管该次加载 → 响应缺头 → crossOriginIsolated=false（回退单线程）。
 *      页面注册本 SW 并 reload 一次。
 *   2. 再次加载：SW 已激活，拦截导航并补头 → crossOriginIsolated=true → 启用多线程。
 *   3. 之后每次加载 SW 均接管，无需再 reload。
 *
 * 跨源资源（如 Google Fonts 的 woff2）已自带 Cross-Origin-Resource-Policy: cross-origin
 * 与 Access-Control-Allow-Origin: *，在 require-corp 下可正常加载，故本 SW 对非导航请求
 * 直接透传、不做改动。
 *
 * 兼容性：Safari 不支持该 SW 补头机制（SharedArrayBuffer 亦长期未启用），
 * videoEngine 会依据 crossOriginIsolated 自动回退单线程核心，保证可用。
 */
const COI_HEADERS = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
}

self.addEventListener('install', () => {
  // 安装后立即接管，不必等待旧 SW 关闭。
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  // 立刻 claim 所有已开 tab，使当前页面在下次加载即被本 SW 控制。
  event.waitUntil(self.clients.claim())
})

self.addEventListener('fetch', (event) => {
  const { request } = event

  // 仅拦截顶层文档 / 导航请求；其余（静态资源、跨源字体等）保持浏览器默认行为。
  if (request.mode !== 'navigate' && request.destination !== 'document') return

  event.respondWith(
    fetch(request)
      .then((res) => {
        const headers = new Headers(res.headers)
        for (const [name, value] of Object.entries(COI_HEADERS)) headers.set(name, value)
        return new Response(res.body, {
          status: res.status,
          statusText: res.statusText,
          headers,
        })
      })
      .catch(() => {
        // 网络失败时回退到离线缓存页（若存在），否则返回 503，避免白屏。
        return caches.match(request).then((cached) => cached || new Response('offline', { status: 503 }))
      }),
  )
})
