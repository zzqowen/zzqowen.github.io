import JSZip from 'jszip'
import { parseApkMeta, ApkParseError } from 'apk-meta-parser'
import type { ApkMeta } from 'apk-meta-parser'
import type { AndroidAppInfo, AppIcon, ParsedApp } from './types'
import { parseAxml, findElements, getAttrString, parseManifestIconRefs } from './axmlReader'
import type { ManifestIconRefs } from './axmlReader'
import { parseVectorDrawable, renderVectorToCanvas, canvasToPngBytes } from './vectorRenderer'
import { parseResourceTable } from './arsc'
import type { ArscEntryRef, ArscTable } from './arsc'

// 位图扫描：APK 里任何位置的 PNG/WebP/JPG/GIF/BMP 都算候选
const BITMAP_RE = /\.(png|webp|jpg|jpeg|gif|bmp)$/i

// 文件名关键词权重
const KEYWORD_SCORE: Array<[RegExp, number]> = [
  [/ic_launcher_round/i, 260_000],
  [/ic_launcher_foreground/i, 180_000],
  [/ic_launcher$/i, 260_000],
  [/ic_launcher/i, 150_000],
  [/app[_-]?icon/i, 100_000],
  [/application[_-]?icon/i, 100_000],
  [/ic_app/i, 90_000],
  [/adaptive[_-]?foreground/i, 180_000],
  [/foreground/i, 50_000],
  [/background/i, -30_000],
  [/splash/i, -50_000],
  [/notification/i, -20_000],
]

const DENSITY_SCORE: Array<[RegExp, number]> = [
  [/xxxhdpi/i, 100_000],
  [/xxhdpi/i, 80_000],
  [/xhdpi/i, 60_000],
  [/hdpi/i, 40_000],
  [/nodpi/i, 20_000],
  [/mdpi/i, 0],
  [/ldpi/i, -20_000],
  [/dpi-?v26/i, 10_000],
]

function mimeFromName(name: string): string {
  const lower = name.toLowerCase()
  if (lower.endsWith('.png')) return 'image/png'
  if (lower.endsWith('.webp')) return 'image/webp'
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg'
  if (lower.endsWith('.gif')) return 'image/gif'
  if (lower.endsWith('.bmp')) return 'image/bmp'
  return 'application/octet-stream'
}

// 解码位图取真实宽高（用于按尺寸分组）；解码失败时返回空对象
async function imageDimensions(bytes: Uint8Array, mime: string): Promise<{ width?: number; height?: number }> {
  try {
    const bitmap = await createImageBitmap(new Blob([bytes], { type: mime }))
    const dims = { width: bitmap.width, height: bitmap.height }
    bitmap.close()
    return dims
  } catch {
    return {}
  }
}

function scorePath(path: string, size: number): number {
  let score = size
  for (const [re, w] of KEYWORD_SCORE) if (re.test(path)) score += w
  for (const [re, w] of DENSITY_SCORE) if (re.test(path)) score += w
  const slashCount = (path.match(/\//g) || []).length
  score += slashCount * 1000
  return score
}

const ERROR_MAP: Record<string, { zh: string; code: string }> = {
  NOT_A_ZIP: { zh: '文件不是有效的 APK 压缩包', code: 'app.errorBadManifest' },
  MANIFEST_NOT_FOUND: { zh: 'APK 中找不到 AndroidManifest.xml', code: 'app.errorNoManifest' },
  INVALID_AXML: { zh: 'AndroidManifest.xml 格式损坏', code: 'app.errorBadManifest' },
  INCOMPLETE_MANIFEST: { zh: 'AndroidManifest.xml 缺少必需字段', code: 'app.errorBadManifest' },
}

// ---- Manifest / Adaptive Icon 图标提取 ----

function extractResourceName(ref: string): string | null {
  const m = ref.match(/^@(?:drawable|mipmap|raw)\/(.+)$/)
  return m ? m[1] : null
}

/** 资源表缺失时的旧式文件名回退。 */
function findByResourceName(zip: JSZip, name: string): string[] {
  const results: string[] = []
  const lower = name.toLowerCase()
  zip.forEach((path, entry) => {
    if (entry.dir) return
    const base = path.split('/').pop()?.toLowerCase() ?? ''
    if (base === `${lower}.xml` || base === `${lower}.png` || base === `${lower}.webp`) {
      results.push(path)
    }
  })
  return results.sort((a, b) => scorePath(b, 0) - scorePath(a, 0))
}

function resolveEntry(table: ArscTable | null, id?: number, raw?: string): ArscEntryRef | null {
  if (!table) return null
  const idMatch = raw?.match(/^@?0x([0-9a-f]{1,8})$/i)
  const numericId = id ?? (idMatch ? parseInt(idMatch[1], 16) : undefined)
  if (numericId !== undefined) return table.resolveId(numericId)

  const refMatch = raw?.match(/^@([^/]+)\/(.+)$/)
  if (!refMatch) return null
  const typeId = table.typeNames.indexOf(refMatch[1]) + 1
  const hits = table.findByName(refMatch[2])
  const hit = hits.find((item) => item.typeId === typeId) ?? hits[0]
  return hit ? { ...hit, name: refMatch[2] } : null
}

function resourcePaths(
  zip: JSZip,
  table: ArscTable | null,
  entry: ArscEntryRef | null,
  raw?: string,
): string[] {
  let paths = table && entry ? table.entryPaths(entry.typeId, entry.entryIndex) : []
  if (paths.length === 0 && raw) {
    const name = extractResourceName(raw)
    if (name) paths = findByResourceName(zip, name)
  }
  return [...new Set(paths)].sort((a, b) => scorePath(b, 0) - scorePath(a, 0))
}

async function readAxmlFromZip(zip: JSZip, path: string) {
  const entry = zip.file(path)
  if (!entry) return null
  const bytes = new Uint8Array(await entry.async('arraybuffer'))
  if (bytes.length >= 4 && (bytes[0] === 0x02 || bytes[0] === 0x03) && bytes[1] === 0x00) {
    return parseAxml(bytes)
  }
  return null
}

async function renderVectorFile(zip: JSZip, path: string, size = 512): Promise<Uint8Array | null> {
  const doc = await readAxmlFromZip(zip, path)
  if (!doc) return null
  const vector = parseVectorDrawable(doc)
  if (!vector) return null
  const canvas = document.createElement('canvas')
  renderVectorToCanvas(vector, canvas, size)
  return canvasToPngBytes(canvas)
}

function colorToCss(value: number): string {
  const a = (value >>> 24) & 0xff
  const r = (value >>> 16) & 0xff
  const g = (value >>> 8) & 0xff
  const b = value & 0xff
  return a === 255 ? `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}` : `rgba(${r},${g},${b},${a / 255})`
}

function resolveColor(table: ArscTable | null, ref: string): string | null {
  if (ref.startsWith('#')) {
    if (/^#[0-9a-f]{8}$/i.test(ref)) return colorToCss(parseInt(ref.slice(1), 16))
    return ref
  }
  const entry = resolveEntry(table, undefined, ref)
  if (!table || !entry || table.typeNames[entry.typeId - 1] !== 'color') return null
  const value = table.colorValue(entry.typeId, entry.entryIndex)
  return value === null ? null : colorToCss(value)
}

async function drawImageBytes(
  ctx: CanvasRenderingContext2D,
  bytes: Uint8Array,
  mime: string,
  size: number,
): Promise<void> {
  const image = await createImageBitmap(new Blob([bytes], { type: mime }))
  ctx.drawImage(image, 0, 0, size, size)
  image.close()
}

async function drawResource(
  ctx: CanvasRenderingContext2D,
  zip: JSZip,
  table: ArscTable | null,
  ref: string,
  size: number,
): Promise<boolean> {
  const color = resolveColor(table, ref)
  if (color) {
    ctx.fillStyle = color
    ctx.fillRect(0, 0, size, size)
    return true
  }

  const entry = resolveEntry(table, undefined, ref)
  const paths = resourcePaths(zip, table, entry, ref)
  for (const path of paths) {
    try {
      if (path.endsWith('.xml')) {
        const bytes = await renderVectorFile(zip, path, size)
        if (bytes) {
          await drawImageBytes(ctx, bytes, 'image/png', size)
          return true
        }
      } else if (BITMAP_RE.test(path)) {
        const file = zip.file(path)
        if (!file) continue
        const bytes = new Uint8Array(await file.async('arraybuffer'))
        await drawImageBytes(ctx, bytes, mimeFromName(path), size)
        return true
      }
    } catch {
      // 尝试下一配置或下一种 drawable 格式
    }
  }
  return false
}

async function renderAdaptiveIcon(
  zip: JSZip,
  xmlPath: string,
  table: ArscTable | null,
): Promise<Uint8Array | null> {
  const doc = await readAxmlFromZip(zip, xmlPath)
  if (!doc) return null
  const bgEl = findElements(doc, 'background')[0]
  const fgEl = findElements(doc, 'foreground')[0]
  if (!bgEl && !fgEl) return null

  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  const bgRef = bgEl ? getAttrString(bgEl, 'drawable') : undefined
  const fgRef = fgEl ? getAttrString(fgEl, 'drawable') : undefined
  const bgDrawn = bgRef ? await drawResource(ctx, zip, table, bgRef, size) : false
  const fgDrawn = fgRef ? await drawResource(ctx, zip, table, fgRef, size) : false
  if (!bgDrawn && !fgDrawn) return null
  return canvasToPngBytes(canvas)
}

async function extractManifestIcons(
  zip: JSZip,
  table: ArscTable | null,
  refs: ManifestIconRefs,
): Promise<AppIcon[]> {
  const icons: AppIcon[] = []
  const requests = [
    { id: refs.iconRef, raw: refs.iconRaw },
    { id: refs.roundIconRef, raw: refs.roundIconRaw },
  ]

  for (const request of requests) {
    const entry = resolveEntry(table, request.id, request.raw)
    const paths = resourcePaths(zip, table, entry, request.raw)
    let resolved = false

    // 有位图时选最高密度；否则依次尝试 adaptive-icon / vector XML。
    for (const path of paths.filter((p) => BITMAP_RE.test(p))) {
      try {
        const file = zip.file(path)
        if (!file) continue
        const bytes = new Uint8Array(await file.async('arraybuffer'))
        icons.push({ path, bytes, mime: mimeFromName(path), size: bytes.length, ...(await imageDimensions(bytes, mimeFromName(path))) })
        resolved = true
        break
      } catch {
        // 尝试下一密度
      }
    }
    if (resolved) continue

    for (const path of paths.filter((p) => p.endsWith('.xml'))) {
      try {
        const bytes = (await renderAdaptiveIcon(zip, path, table)) ?? (await renderVectorFile(zip, path))
        if (bytes && bytes.length > 100) {
          icons.push({ path: `${path} (rendered)`, bytes, mime: 'image/png', size: bytes.length, width: 512, height: 512 })
          break
        }
      } catch {
        // layer-list 等暂不支持的 XML 会落到下一配置或旧启发式
      }
    }
  }
  return icons
}

// 按路径去重（同一图片的不同密度/目录副本都保留展示），避免逐字节 O(n²) 比较
function dedupeIcons(icons: AppIcon[]): AppIcon[] {
  const seen = new Set<string>()
  const result: AppIcon[] = []
  for (const icon of icons) {
    if (seen.has(icon.path)) continue
    seen.add(icon.path)
    result.push(icon)
  }
  return result
}

// ---- 主函数 ----

export async function parseApk(file: File): Promise<ParsedApp> {
  let meta: ApkMeta
  try {
    meta = await parseApkMeta(file, { skipMd5: true, locale: 'zh', partial: true })
  } catch (error) {
    if (error instanceof ApkParseError) {
      const detail = ERROR_MAP[error.code]
      if (detail) {
        const e = new Error(detail.zh)
        e.name = 'LocalizedError'
        throw e
      }
    }
    throw error
  }

  const info: AndroidAppInfo = {
    platform: 'android',
    packageName: meta.packageName || '',
    label: meta.label,
    versionName: meta.versionName,
    versionCode: typeof meta.versionCode === 'number' ? String(meta.versionCode) : meta.versionCode,
    minSdkVersion: meta.minSdkVersion !== undefined ? String(meta.minSdkVersion) : undefined,
    targetSdkVersion: meta.targetSdkVersion !== undefined ? String(meta.targetSdkVersion) : undefined,
    permissions: meta.permissions ?? [],
    mainActivity: meta.mainActivity,
    features: [],
    usesFeatures: [],
    activities: meta.mainActivity ? [meta.mainActivity] : [],
  }

  const warnings: string[] = []
  if (meta.labelIsResourceId) {
    warnings.push(`应用名称未解析到文字（label 是资源 ID），已回退为包名 ${meta.packageName}`)
  }
  if (!meta.packageName) warnings.push('未找到包名')

  // 从 APK ZIP 里提取图标
  const arrayBuffer = await file.arrayBuffer()
  const zip = await JSZip.loadAsync(arrayBuffer)

  let resourceTable: ArscTable | null = null
  let manifestRefs: ManifestIconRefs = {}
  try {
    const manifest = zip.file('AndroidManifest.xml')
    if (manifest) manifestRefs = parseManifestIconRefs(new Uint8Array(await manifest.async('arraybuffer')))
  } catch {
    // Manifest 引用解析失败时保留旧启发式
  }
  try {
    const arsc = zip.file('resources.arsc')
    if (arsc) resourceTable = parseResourceTable(new Uint8Array(await arsc.async('arraybuffer')))
  } catch {
    // resources.arsc 损坏时保留旧启发式
  }
  const manifestIcons = await extractManifestIcons(zip, resourceTable, manifestRefs)

  // 1) 扫描 APK 内所有位图文件（含 assets/ 等非 res/ 位置，覆盖 app 内全部图片）
  const bitmapPaths: string[] = []
  zip.forEach((relativePath, zipEntry) => {
    if (zipEntry.dir) return
    if (!BITMAP_RE.test(relativePath)) return
    bitmapPaths.push(relativePath)
  })

  const withSize = await Promise.all(bitmapPaths.map(async (path) => {
    const entry = zip.file(path)
    if (!entry) return null
    const bytes = new Uint8Array(await entry.async('arraybuffer'))
    return { path, bytes, size: bytes.length, score: scorePath(path, bytes.length), ...(await imageDimensions(bytes, mimeFromName(path))) }
  }))

  const valid = withSize.filter((c): c is NonNullable<typeof c> => c !== null)
  valid.sort((a, b) => b.score - a.score)

  const legacyIcons: AppIcon[] = valid.map((item) => ({
    path: item.path,
    bytes: item.bytes,
    mime: mimeFromName(item.path),
    size: item.bytes.length,
    width: item.width,
    height: item.height,
  }))

  // 2) 如果没有位图图标，尝试 adaptive icon 渲染
  if (legacyIcons.length === 0) {
    const adaptiveXmlPaths: string[] = []
    zip.forEach((path, entry) => {
      if (entry.dir) return
      if (/res\/mipmap-anydpi[^/]*\/ic_launcher[^/]*\.xml$/i.test(path)) {
        adaptiveXmlPaths.push(path)
      }
    })

    // 优先 ic_launcher_round，然后 ic_launcher
    adaptiveXmlPaths.sort((a, b) => {
      const aRound = /round/i.test(a) ? 0 : 1
      const bRound = /round/i.test(b) ? 0 : 1
      return aRound - bRound
    })

    let rendered = false
    for (const xmlPath of adaptiveXmlPaths) {
      try {
        const pngBytes = await renderAdaptiveIcon(zip, xmlPath, resourceTable)
        if (pngBytes && pngBytes.length > 100) {
          legacyIcons.push({
            path: `${xmlPath} (rendered)`,
            bytes: pngBytes,
            mime: 'image/png',
            size: pngBytes.length,
            width: 512,
            height: 512,
          })
          rendered = true
          break
        }
      } catch {
        // 渲染失败尝试下一个
      }
    }

    if (!rendered) {
      // 最后尝试：直接找 vector XML 渲染（不经过 adaptive icon）
      const vectorPaths: string[] = []
      zip.forEach((path, entry) => {
        if (entry.dir) return
        if (/ic_launcher/i.test(path) && path.endsWith('.xml')) {
          vectorPaths.push(path)
        }
      })
      for (const vp of vectorPaths.slice(0, 3)) {
        try {
          const pngBytes = await renderVectorFile(zip, vp)
          if (pngBytes && pngBytes.length > 100) {
            legacyIcons.push({
              path: `${vp} (rendered)`,
              bytes: pngBytes,
              mime: 'image/png',
              size: pngBytes.length,
              width: 512,
              height: 512,
            })
            break
          }
        } catch {
          // 跳过
        }
      }
    }

  }

  const allIcons = dedupeIcons([...manifestIcons, ...legacyIcons])
  if (allIcons.length === 0) {
    warnings.push('APK 中没有可提取的图标（无位图且 vector 渲染失败）')
  }

  // 主图标：manifest 图标优先；没有时取 res/ 下评分最高的图片，避免 assets/ 里的大图被选为主图标
  const icon = manifestIcons.length > 0
    ? manifestIcons[0]
    : allIcons.find((i) => i.path.startsWith('res/')) ?? allIcons[0]

  return {
    fileName: file.name,
    platform: 'android',
    info,
    icon,
    allIcons,
    warnings,
  }
}
