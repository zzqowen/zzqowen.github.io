import { FFmpeg } from '@ffmpeg/ffmpeg'

// ffmpeg.wasm 引擎。核心文件（UMD 产物，约 32MB wasm）已随项目提交到 public/ffmpeg/，
// 构建时原样拷贝进 dist 根目录，运行时从本站点同源加载，不再依赖外部 CDN。
//
// 双核运行时选择：
//  - 当页面处于「跨源隔离」环境（window.crossOriginIsolated === true，即 COOP+COEP 已生效）时，
//    使用多线程核心 @ffmpeg/core-mt，需 SharedArrayBuffer，转码速度更快；
//    由项目内 Service Worker（public/sw-coi.js）注入 COOP/COEP 头实现跨源隔离（GitHub Pages
//    无法直接设置响应头，只能用 SW 补头）。
//  - 否则（Safari 不支持该 SW 方案 / SW 尚未生效 / 无 SharedArrayBuffer）回退单线程核心
//    @ffmpeg/core，无需跨源隔离，保证任何环境都能用。
// 两种核心都随项目部署，访问者按环境只下载其中一份，per-visitor 下载量不变。
// BASE_URL 为 './'（vite base），拼接后得到站点内的相对路径，兼容子目录托管。
const BASE_URL = import.meta.env.BASE_URL
const isMT = (() => {
  if (typeof window === 'undefined') return false
  const q = new URLSearchParams(window.location.search)
  // 手动覆盖：?mt=1 启用多线程（SharedArrayBuffer 提速）；?mt=0 强制单线程。
  if (q.has('mt')) return q.get('mt') !== '0'
  // 默认单线程：保证任何环境稳定可用。多线程核心虽能加载，但实测在部分浏览器下
  // 转码会挂起（pthread 编码线程死锁），故不默认启用；需要提速时可加 ?mt=1 手动开启。
  return false
})()
const CORE_URL = `${BASE_URL}ffmpeg/${isMT ? 'ffmpeg-core-mt.js' : 'ffmpeg-core.js'}`
const WASM_URL = `${BASE_URL}ffmpeg/${isMT ? 'ffmpeg-core-mt.wasm' : 'ffmpeg-core.wasm'}`
// 仅多线程核心需要 pthread worker 文件；它必须用「真实同源 URL」加载（blob 基底无法 new Worker），
// 因此不走 blob，直接引用 public/ffmpeg/ 下的文件。
const WORKER_URL = `${BASE_URL}ffmpeg/ffmpeg-core-mt.worker.js`
// 核心文件已随仓库提交，体积固定。当响应缺 Content-Length（或被压缩、头里给的是压缩后长度）
// 时，用它兜底做进度分母，保证下载进度条始终准确推进、不会卡死在 0% 或提前冲到 90%。
const EXPECTED_WASM_BYTES = isMT ? 32_718_323 : 32_232_419

export interface EngineStatus {
  state: 'idle' | 'loading' | 'ready'
  percent: number
  /** 引擎（wasm）下载阶段：已下载字节数，供 UI 显示「已下载 X MB」。 */
  downloadedBytes?: number
  /** 引擎（wasm）下载阶段：总字节数（用于计算进度；未知时为 0）。 */
  totalBytes?: number
}

type ProgressHandler = (percent: number) => void

let instance: FFmpeg | null = null
let loadPromise: Promise<FFmpeg> | null = null
let progressHandler: ProgressHandler = () => {}
let statusHandler: ((status: EngineStatus) => void) | null = null
// 记录最近一次 exec 的 ffmpeg stderr（type === 'err'），转码失败时把末尾几行带进错误信息，
// 让"处理失败"能说出真实原因（例如"未找到解码器""不支持该封装"等），而不是笼统提示。
let stderrTail: string[] = []

/** 组件可注册一个回调，实时接收转码进度（0~100） */
export function setProgressHandler(handler: ProgressHandler): void {
  progressHandler = handler
}

/** 组件可注册一个回调，跟踪引擎加载状态 */
export function setStatusHandler(handler: (status: EngineStatus) => void): void {
  statusHandler = handler
}

/** 单例加载引擎；重复调用复用同一 Promise */
export async function loadEngine(): Promise<FFmpeg> {
  if (instance) return Promise.resolve(instance)
  if (loadPromise) return loadPromise

  loadPromise = (async () => {
    const ffmpeg = new FFmpeg()
    instance = ffmpeg

    ffmpeg.on('progress', ({ progress }) => {
      progressHandler(Math.round(Math.min(1, Math.max(0, progress)) * 100))
    })
    // 收集 ffmpeg stderr，供转码失败时定位真实原因（保留最后 5 行，避免无界增长）。
    ffmpeg.on('log', ({ type, message }) => {
      if (type === 'err' || type === 'out') {
        stderrTail.push(message)
        if (stderrTail.length > 5) stderrTail.shift()
      }
    })

    statusHandler?.({ state: 'loading', percent: 0 })
    progressHandler(0)

    // 引擎文件来自本站点 public/ffmpeg/，同源加载；core/wasm 仍走 blob URL 得到绝对 URL，
    // 以便在 core 的 Web Worker 上下文中引用（worker 内相对路径解析不可靠）。
    // core.js 很小直接拉；wasm（约 30MB）是大头，用它的下载进度驱动进度条（0~90），
    // 编译段留 90~100，加载完成才置 100。
    // 多线程核心的 pthread worker 文件必须走真实同源 URL（WORKER_URL），随 load 一并传入；
    // 单线程核心没有 pthread worker，不传该字段。
    const coreBlob = await toBlobURL(CORE_URL, 'text/javascript')
    const wasmBlob = await toBlobURL(WASM_URL, 'application/wasm', (received, total) => {
      // 分母优先用真实 Content-Length；若缺（total 为 null）或它是压缩后长度（小于已收到的
      // 解压字节数），退回已知的核心文件体积，确保进度单调、可见，不会卡在 0%。
      const denom = total && total >= received ? total : EXPECTED_WASM_BYTES
      const percent = Math.min(90, Math.round((received / denom) * 90))
      progressHandler(percent)
      statusHandler?.({ state: 'loading', percent, downloadedBytes: received, totalBytes: denom })
    })

    await ffmpeg.load(
      isMT ? { coreURL: coreBlob, wasmURL: wasmBlob, workerURL: WORKER_URL } : { coreURL: coreBlob, wasmURL: wasmBlob },
    )

    progressHandler(100)
    statusHandler?.({ state: 'ready', percent: 100 })
    return ffmpeg
  })()

  try {
    return await loadPromise
  } catch (error) {
    // 加载失败时复位，允许重试
    instance = null
    loadPromise = null
    statusHandler?.({ state: 'idle', percent: 0 })
    throw error
  }
}

/**
 * 拉取文件并返回 blob URL。传入 `onProgress` 时按下载字节流式回传进度，
 * 避免 32MB wasm 下载期间进度条停在 0%；无流式体时退回一次性读取。
 */
async function toBlobURL(
  url: string,
  type: string,
  onProgress?: (received: number, total: number | null) => void,
): Promise<string> {
  let response: Response
  try {
    response = await fetch(url)
  } catch (e) {
    // 网络中断 / 跨域 / 离线等：给出可定位的原因，避免只抛一个不透明的 fetch 错误。
    throw new Error(`engine download failed: ${e instanceof Error ? e.message : String(e)}`)
  }
  if (!response.ok) throw new Error(`engine download failed: HTTP ${response.status}`)

  const reader = response.body?.getReader()
  if (!reader) {
    const buffer = await response.arrayBuffer()
    onProgress?.(buffer.byteLength, buffer.byteLength)
    return URL.createObjectURL(new Blob([buffer], { type }))
  }

  const total = Number(response.headers.get('Content-Length')) || null
  const chunks: Uint8Array[] = []
  let received = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    if (value) {
      chunks.push(value)
      received += value.byteLength
      onProgress?.(received, total)
    }
  }
  return URL.createObjectURL(new Blob(chunks as BlobPart[], { type }))
}

export interface RunResult {
  blob: Blob
}

/**
 * 执行一次转码：写入输入 → exec(args) → 读出输出 MP4。
 * `inputName` 建议带原始扩展名以便 ffmpeg 正确识别输入格式。
 */
export async function runFfmpeg(
  input: File,
  inputName: string,
  args: string[],
  outputName: string,
  mime: string,
): Promise<RunResult> {
  const ffmpeg = await loadEngine()
  progressHandler(0)
  stderrTail = []

  const bytes = new Uint8Array(await input.arrayBuffer())
  try {
    await ffmpeg.writeFile(inputName, bytes)
    const code = await ffmpeg.exec(['-i', inputName, ...args, outputName])
    if (code !== 0) {
      // stderr 日志经 worker postMessage 回传，可能略晚于 exec() 返回；给它一小段时间刷出，
      // 把真实的 ffmpeg 报错（如"未找到解码器""无效数据"）带进错误信息，便于定位。
      const deadline = Date.now() + 300
      while (Date.now() < deadline && stderrTail.length === 0) {
        await new Promise((r) => setTimeout(r, 20))
      }
      const detail = stderrTail.length ? `：${stderrTail.slice(-2).join(' ').trim()}` : ''
      throw new Error(`ffmpeg exited with code ${code}${detail}`)
    }

    const out = await ffmpeg.readFile(outputName)
    const data: BlobPart = out as BlobPart
    return { blob: new Blob([data], { type: mime }) }
  } finally {
    // 清理 wasm 内存 FS，避免大文件驻留
    try {
      await ffmpeg.deleteFile(inputName)
      await ffmpeg.deleteFile(outputName)
    } catch {
      // 清理失败不影响结果返回
    }
  }
}
