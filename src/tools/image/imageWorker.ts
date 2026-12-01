import encodeJpeg, { init as initJpeg } from '@jsquash/jpeg/encode.js'
import encodePng, { init as initPng } from '@jsquash/png/encode.js'
import encodeWebp, { init as initWebp } from '@jsquash/webp/encode.js'
import encodeAvif, { init as initAvif } from '@jsquash/avif/encode.js'
import jpegWasmUrl from '@jsquash/jpeg/codec/enc/mozjpeg_enc.wasm?url'
import webpWasmUrl from '@jsquash/webp/codec/enc/webp_enc.wasm?url'
import webpSimdWasmUrl from '@jsquash/webp/codec/enc/webp_enc_simd.wasm?url'
import avifWasmUrl from '@jsquash/avif/codec/enc/avif_enc.wasm?url'
import avifMtWasmUrl from '@jsquash/avif/codec/enc/avif_enc_mt.wasm?url'
import pngWasmUrl from '@jsquash/png/codec/pkg/squoosh_png_bg.wasm?url'
import { calculateOutputDimensions } from './imageUtils'
import type { EncodeTarget, ImageMimeType, OutputMimeType } from './imageUtils'

export interface EncodeRequest {
  id: string
  buffer: ArrayBuffer
  sourceType: ImageMimeType
  target: EncodeTarget
  quality: number
  maxWidth?: number
  maxHeight?: number
  keepAspectRatio: boolean
}

export interface EncodeResponse {
  id: string
  ok: true
  buffer: ArrayBuffer
  mime: OutputMimeType
  width: number
  height: number
}

export interface EncodeErrorResponse {
  id: string
  ok: false
  error: string
}

export interface EncodeProgress {
  id: string
  type: 'progress'
  /** 编码阶段的完成度,0-100(逐个候选格式完成后递增) */
  percent: number
}

type WorkerResponse = EncodeResponse | EncodeErrorResponse

/**
 * 各编码器的 WASM 二进制由 Vite 以 ?url 形式产出到 dist/assets。
 * Emscripten 生成代码(JPEG/WebP/AVIF)通过 locateFile 按文件名取用,
 * 这里把文件名映射到产出的资源 URL;WebP/AVIF 会自动选用 SIMD / 单线程变体。
 */
const WASM_URLS: Record<string, string> = {
  'mozjpeg_enc.wasm': new URL(jpegWasmUrl, import.meta.url).href,
  'webp_enc.wasm': new URL(webpWasmUrl, import.meta.url).href,
  'webp_enc_simd.wasm': new URL(webpSimdWasmUrl, import.meta.url).href,
  'avif_enc.wasm': new URL(avifWasmUrl, import.meta.url).href,
  'avif_enc_mt.wasm': new URL(avifMtWasmUrl, import.meta.url).href,
}

function locateFile(path: string): string {
  const base = path.split('/').pop() ?? path
  return WASM_URLS[base] ?? new URL(base, import.meta.url).href
}

function initEncoders(): void {
  // PNG 是 wasm-bindgen 产物,init 直接接受 URL 字符串并 fetch
  void initPng(new URL(pngWasmUrl, import.meta.url).href)
  // Emscripten 系:传入 locateFile,首次 encode 时按文件名 fetch 对应 WASM
  void initJpeg({ locateFile })
  void initWebp({ locateFile })
  void initAvif({ locateFile })
}

let encodersReady: Promise<void> | undefined

async function ensureEncoders(): Promise<void> {
  if (!encodersReady) {
    initEncoders()
    encodersReady = Promise.resolve()
  }
  await encodersReady
}

interface Candidate {
  mime: OutputMimeType
  data: ImageData
}

function makeImageData(bitmap: ImageBitmap, width: number, height: number, fillWhite: boolean): ImageData {
  const canvas = new OffscreenCanvas(width, height)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('无法创建离屏画布上下文')
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'high'
  if (fillWhite) {
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, width, height)
  }
  context.drawImage(bitmap, 0, 0, width, height)
  return context.getImageData(0, 0, width, height)
}

async function encodeOne(mime: OutputMimeType, image: ImageData, quality: number): Promise<ArrayBuffer> {
  const q = Math.min(100, Math.max(1, Math.round(quality)))
  switch (mime) {
    case 'image/jpeg':
      return encodeJpeg(image, { quality: q })
    case 'image/png':
      return encodePng(image)
    case 'image/webp':
      return encodeWebp(image, { quality: q, method: 6 })
    case 'image/avif':
      return encodeAvif(image, { quality: q, speed: 6 })
  }
}

async function run(req: EncodeRequest): Promise<WorkerResponse> {
  await ensureEncoders()

  const blob = new Blob([req.buffer], { type: req.sourceType })
  const bitmap = await createImageBitmap(blob)
  const target = calculateOutputDimensions(bitmap.width, bitmap.height, {
    maxWidth: req.maxWidth,
    maxHeight: req.maxHeight,
    keepAspectRatio: req.keepAspectRatio,
  })

  // 有透明通道的源图转 JPEG 时铺白底,避免透明区变黑
  const needsWhite = req.sourceType !== 'image/jpeg'
  const rgba = makeImageData(bitmap, target.width, target.height, false)
  const jpegSource = needsWhite ? makeImageData(bitmap, target.width, target.height, true) : rgba

  let candidates: Candidate[]
  if (req.target === 'image/png') {
    candidates = [{ mime: 'image/png', data: rgba }]
  } else if (req.target === 'image/jpeg') {
    candidates = [{ mime: 'image/jpeg', data: jpegSource }]
  } else if (req.target === 'image/webp') {
    candidates = [{ mime: 'image/webp', data: rgba }]
  } else if (req.target === 'image/avif') {
    candidates = [{ mime: 'image/avif', data: rgba }]
  } else {
    // auto:在 WebP / AVIF / JPEG 之间取体积最小者;快格式先编,AVIF 最慢放最后
    candidates = [
      { mime: 'image/jpeg', data: jpegSource },
      { mime: 'image/webp', data: rgba },
      { mime: 'image/avif', data: rgba },
    ]
  }

  workerScope.postMessage({ id: req.id, type: 'progress', percent: 0 }, [])
  let best: { mime: OutputMimeType; bytes: ArrayBuffer } | undefined
  let done = 0
  for (const candidate of candidates) {
    try {
      const bytes = await encodeOne(candidate.mime, candidate.data, req.quality)
      if (!best || bytes.byteLength < best.bytes.byteLength) {
        best = { mime: candidate.mime, bytes }
      }
    } catch {
      // 某个编码器失败(如 AVIF 环境受限)则跳过,继续尝试其它格式
    }
    done += 1
    workerScope.postMessage(
      { id: req.id, type: 'progress', percent: Math.round((done / candidates.length) * 100) },
      [],
    )
  }

  if (!best) {
    return { id: req.id, ok: false, error: '所有编码器均失败' }
  }

  return {
    id: req.id,
    ok: true,
    buffer: best.bytes,
    mime: best.mime,
    width: target.width,
    height: target.height,
  }
}

const workerScope = self as unknown as {
  addEventListener(type: 'message', listener: (event: MessageEvent<EncodeRequest>) => void): void
  postMessage(message: unknown, transfer: Transferable[]): void
}

workerScope.addEventListener('message', (event: MessageEvent<EncodeRequest>) => {
  const req = event.data
  void run(req).then(
    (response) => {
      workerScope.postMessage(response, response.ok ? [response.buffer] : [])
    },
    (error: unknown) => {
      const message = error instanceof Error ? error.message : String(error)
      workerScope.postMessage({ id: req.id, ok: false, error: message } satisfies EncodeErrorResponse, [])
    },
  )
})
