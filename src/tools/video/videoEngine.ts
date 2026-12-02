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

export interface EngineStatus {
  state: 'idle' | 'loading' | 'ready'
  percent: number
}

type ProgressHandler = (percent: number) => void

let instance: FFmpeg | null = null
let loadPromise: Promise<FFmpeg> | null = null
let progressHandler: ProgressHandler = () => {}
let statusHandler: ((status: EngineStatus) => void) | null = null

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
      const percent = total ? Math.min(90, Math.round((received / total) * 90)) : 0
      progressHandler(percent)
      statusHandler?.({ state: 'loading', percent })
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
  const response = await fetch(url)
  if (!response.ok) throw new Error(`engine fetch ${response.status}: ${url}`)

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

  const bytes = new Uint8Array(await input.arrayBuffer())
  try {
    await ffmpeg.writeFile(inputName, bytes)
    const code = await ffmpeg.exec(['-i', inputName, ...args, outputName])
    if (code !== 0) throw new Error(`ffmpeg exited with code ${code}`)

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
