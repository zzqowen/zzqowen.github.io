import type { EncodeResponse, EncodeErrorResponse, EncodeProgress } from './imageWorker'

/**
 * 单例 module-worker 封装:所有图片编码请求复用同一个 worker(WASM 编码器只初始化一次),
 * 用 id 关联请求与响应。主线程不阻塞。
 */
export interface EncodeImageOptions {
  sourceType: 'image/jpeg' | 'image/png' | 'image/webp'
  target: 'auto' | 'image/jpeg' | 'image/png' | 'image/webp' | 'image/avif'
  quality: number
  buffer: ArrayBuffer
  maxWidth?: number
  maxHeight?: number
  keepAspectRatio: boolean
}

interface PendingEntry {
  resolve: (response: EncodeResponse) => void
  reject: (error: Error) => void
  onProgress?: (percent: number) => void
}

let worker: Worker | undefined
let workerBroken = false
const pending = new Map<string, PendingEntry>()

function createWorker(): Worker {
  return new Worker(new URL('./imageWorker.ts', import.meta.url), { type: 'module' })
}

function ensureWorker(): Worker | undefined {
  if (workerBroken) return undefined
  if (!worker) {
    try {
      worker = createWorker()
    } catch {
      worker = undefined
      workerBroken = true
      return undefined
    }
    worker.onmessage = (event: MessageEvent<EncodeResponse | EncodeErrorResponse | EncodeProgress>) => {
      const message = event.data
      const entry = pending.get(message.id)
      if (!entry) return
      if ('type' in message) {
        entry.onProgress?.(message.percent)
        return
      }
      pending.delete(message.id)
      if (message.ok) entry.resolve(message)
      else entry.reject(new Error(message.error || 'image-codec-encode-failed'))
    }
    worker.onerror = () => {
      workerBroken = true
      const entries = [...pending.values()]
      pending.clear()
      entries.forEach((entry) => entry.reject(new Error('image-codec-worker-crashed')))
    }
  }
  return worker
}

function createId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export function encodeImage(
  options: EncodeImageOptions,
  onProgress?: (percent: number) => void,
): Promise<EncodeResponse> {
  const target = ensureWorker()
  const id = createId()
  return new Promise((resolve, reject) => {
    if (!target) {
      reject(new Error('image-codec-worker-unavailable'))
      return
    }
    pending.set(id, { resolve, reject, onProgress })
    target.postMessage(
      {
        id,
        buffer: options.buffer,
        sourceType: options.sourceType,
        target: options.target,
        quality: options.quality,
        maxWidth: options.maxWidth,
        maxHeight: options.maxHeight,
        keepAspectRatio: options.keepAspectRatio,
      },
      [options.buffer],
    )
  })
}

export function disposeImageCodec(): void {
  pending.clear()
  worker?.terminate()
  worker = undefined
  workerBroken = false
}
