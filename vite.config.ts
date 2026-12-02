import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  plugins: [react()],
  worker: {
    format: 'es',
  },
  // @ffmpeg/ffmpeg 的 load() 用 new Worker(new URL("./worker.js", import.meta.url)) 创建
  // Web Worker。若被 dep optimizer 预打包，worker 会被改写成 .vite/deps/worker.js?worker_file，
  // 但该文件并未生成 → 请求 404 → worker 起不来 → loadEngine() 永远等不到 LOAD 回应而挂起
  // （表现为"点击处理按钮没反应"）。排除预打包后，worker 走真实 node_modules 路径，dev 可正常 serve。
  // 仅影响 dev；生产 build 时 worker 会被正确打包进产物，不受影响。
  optimizeDeps: {
    exclude: ['@ffmpeg/ffmpeg'],
  },
  // 跨源隔离头：使本地 dev / preview 也满足 SharedArrayBuffer 前提
  // （crossOriginIsolated === true），从而可在本地跑多线程 ffmpeg.wasm。
  // 生产（GitHub Pages）无法直接设响应头，改由 public/sw-coi.js 的 Service Worker 补同样的头。
  server: {
    host: '0.0.0.0',
    port: 4390,
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    },
  },
  preview: {
    host: '0.0.0.0',
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    },
  },
})
