// 轻量 resources.arsc 解析器：资源 ID → 资源名 → 文件路径 / 颜色值
// 支持 resource2 格式（aapt2，Android 13+）与旧格式；小端。

export interface ArscEntryRef {
  typeId: number
  entryIndex: number
  name: string
}

export interface ArscTable {
  pkgId: number
  /** typeId N → typeNames[N - 1]（如 mipmap / string / color） */
  typeNames: string[]
  /** 全局字符串池（resource2 中存文件路径等字符串值） */
  globalStrings: string[]
  /** `${typeId}:${entryIndex}` → 资源名（如 ic_launcher） */
  entryNames: Map<string, string>
  /** `${typeId}:${entryIndex}` → 配置特定值（全局字符串索引列表，通常是文件路径） */
  entryFileRefs: Map<string, number[]>
  /** `${typeId}:${entryIndex}` → 内联 Res_value（type/data） */
  entryInline: Map<string, { type: number; data: number }>
  /** 资源名 → 所有 (typeId, entryIndex) 位置 */
  nameIndex: Map<string, Array<{ typeId: number; entryIndex: number }>>
  /** 按资源 ID 解析（要求 pkg 匹配） */
  resolveId(id: number): ArscEntryRef | null
  /** 资源 ID 或 `${type}/${name}` 引用 → 资源名 */
  resolveRef(ref: number | string): string | null
  /** 条目对应的候选文件路径（按字符串池解码） */
  entryPaths(typeId: number, entryIndex: number): string[]
  /** 按资源名查找（跨类型），返回所有匹配 */
  findByName(name: string): Array<{ typeId: number; entryIndex: number }>
  /** 颜色条目值 → ARGB 数值（支持内联 INT_COLOR / 字符串 hex / 字符串颜色名） */
  colorValue(typeId: number, entryIndex: number): number | null
}

// ---- 字符串池 ----

function readStringPool(view: DataView, chunkStart: number): { strings: string[]; chunkSize: number } {
  const stringCount = view.getUint32(chunkStart + 8, true)
  const flags = view.getUint32(chunkStart + 16, true)
  const stringsStart = view.getUint32(chunkStart + 20, true)
  const chunkSize = view.getUint32(chunkStart + 4, true)
  const isUtf8 = (flags & 0x100) !== 0
  const strings: string[] = new Array<string>(stringCount)
  const dataStart = chunkStart + stringsStart

  for (let i = 0; i < stringCount; i += 1) {
    const offset = view.getUint32(chunkStart + 28 + i * 4, true)
    let cursor = dataStart + offset
    if (isUtf8) {
      // UTF-8: [变长 utf16Len][变长 utf8Len][utf8 数据]
      const b1 = view.getUint8(cursor)
      cursor += (b1 & 0x80) !== 0 ? 2 : 1
      const b2 = view.getUint8(cursor)
      let len: number
      if ((b2 & 0x80) !== 0) {
        len = ((b2 & 0x7f) << 8) | view.getUint8(cursor + 1)
        cursor += 2
      } else {
        len = b2
        cursor += 1
      }
      strings[i] = new TextDecoder('utf-8').decode(new Uint8Array(view.buffer, view.byteOffset + cursor, len))
    } else {
      // UTF-16: [变长 charCount][charCount × u16][u16 null]
      const first = view.getUint16(cursor, true)
      let count: number
      if ((first & 0x8000) !== 0) {
        count = ((first & 0x7fff) << 16) | view.getUint16(cursor + 2, true)
        cursor += 4
      } else {
        count = first
        cursor += 2
      }
      let s = ''
      for (let k = 0; k < count; k += 1) s += String.fromCharCode(view.getUint16(cursor + k * 2, true))
      strings[i] = s
    }
  }
  return { strings, chunkSize }
}

// ---- 主解析 ----

const NO_ENTRY = 0xffffffff

export function parseResourceTable(bytes: Uint8Array): ArscTable | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  if (bytes.length < 12 || view.getUint16(0, true) !== 0x0002) return null

  const table: ArscTable = {
    pkgId: 0,
    typeNames: [],
    globalStrings: [],
    entryNames: new Map(),
    entryFileRefs: new Map(),
    entryInline: new Map(),
    nameIndex: new Map(),
    resolveId: (id) => resolveIdIn(table, id),
    resolveRef: (ref) => resolveRefIn(table, ref),
    entryPaths: (typeId, entryIndex) => entryPathsIn(table, typeId, entryIndex),
    findByName: (name) => table.nameIndex.get(name) ?? [],
    colorValue: (typeId, entryIndex) => colorValueIn(table, typeId, entryIndex),
  }

  let cursor = 12
  let packagesFound = 0
  while (cursor + 8 <= bytes.length) {
    const chunkType = view.getUint16(cursor, true)
    const chunkSize = view.getUint32(cursor + 4, true)
    if (chunkSize <= 0 || cursor + chunkSize > bytes.length) break

    if (chunkType === 0x0001 && table.globalStrings.length === 0) {
      table.globalStrings = readStringPool(view, cursor).strings
    } else if (chunkType === 0x0200) {
      parsePackage(view, cursor, chunkSize, table)
      packagesFound += 1
    }
    cursor += chunkSize
  }
  if (packagesFound === 0) return null
  return table
}

function parsePackage(view: DataView, pkgStart: number, pkgSize: number, table: ArscTable): void {
  const headerSize = view.getUint16(pkgStart + 2, true)
  // package 头: id 在 +8
  const pkgId = view.getUint32(pkgStart + 8, true)
  // 主 app 包（0x7f）优先
  if (pkgId === 0x7f || table.pkgId === 0) table.pkgId = pkgId

  let typeNames: string[] = []
  let entryPoolStrings: string[] = []
  let inner = pkgStart + headerSize
  const innerEnd = pkgStart + pkgSize
  let poolIndex = 0
  const isAppPkg = pkgId === 0x7f

  while (inner + 8 <= innerEnd) {
    const chunkType = view.getUint16(inner, true)
    const chunkSize = view.getUint32(inner + 4, true)
    if (chunkSize <= 0 || inner + chunkSize > innerEnd) break
    if (chunkType === 0x0001) {
      const pool = readStringPool(view, inner).strings
      if (poolIndex === 0) typeNames = pool
      else if (poolIndex === 1) entryPoolStrings = pool
      poolIndex += 1
    } else if (chunkType === 0x0201) {
      parseTypeChunk(view, inner, chunkSize, table, entryPoolStrings)
    }
    inner += chunkSize
  }
  if (typeNames.length > 0 && (isAppPkg || table.typeNames.length === 0)) table.typeNames = typeNames
}

function parseTypeChunk(view: DataView, chunkStart: number, chunkSize: number, table: ArscTable, entryPool: string[]): void {
  const typeId = view.getUint8(chunkStart + 8)
  const headerSize = view.getUint16(chunkStart + 2, true)
  const entryCount = view.getUint32(chunkStart + 12, true)
  const start = view.getUint32(chunkStart + 16, true)
  const entriesBase = chunkStart + start
  const chunkEnd = chunkStart + chunkSize

  for (let i = 0; i < entryCount; i += 1) {
    // entry offset 表紧跟 TYPE 头；entriesStart 指向实际条目区。
    const offPos = chunkStart + headerSize + i * 4
    if (offPos + 4 > chunkEnd) break
    const off = view.getUint32(offPos, true)
    if (off === NO_ENTRY) continue
    const eAbs = entriesBase + off
    if (eAbs + 8 > chunkEnd) continue

    // ResTable_entry: size u16 @0, flags u16 @2, key u32 @4；Res_value 紧跟 entry。
    const entrySize = view.getUint16(eAbs, true)
    const flags = view.getUint16(eAbs + 2, true)
    const keyIdx = view.getUint32(eAbs + 4, true)
    if (entrySize < 8 || eAbs + entrySize + 8 > chunkEnd) continue

    const mapKey = key(typeId, i)
    const k = keyIdx === NO_ENTRY ? null : (entryPool[keyIdx] ?? null)
    if (k && !table.entryNames.has(mapKey)) {
      table.entryNames.set(mapKey, k)
      const arr = table.nameIndex.get(k) ?? []
      if (!arr.some((hit) => hit.typeId === typeId && hit.entryIndex === i)) {
        arr.push({ typeId, entryIndex: i })
        table.nameIndex.set(k, arr)
      }
    }

    // complex/bag 条目没有单个 Res_value，不用于图标文件或颜色提取。
    if ((flags & 0x0001) !== 0) continue
    const valueAbs = eAbs + entrySize
    const valueSize = view.getUint16(valueAbs, true)
    if (valueSize < 8) continue
    const valType = view.getUint8(valueAbs + 3)
    const valData = view.getUint32(valueAbs + 4, true)
    if (!table.entryInline.has(mapKey)) table.entryInline.set(mapKey, { type: valType, data: valData })

    // 同一资源可有多个 density/config 对应的 TYPE chunk，全部保留供优先级筛选。
    if (valType === 0x03) {
      const refs = table.entryFileRefs.get(mapKey) ?? []
      if (!refs.includes(valData)) refs.push(valData)
      table.entryFileRefs.set(mapKey, refs)
    }
  }
}

// ---- 查询 ----

function key(typeId: number, entryIndex: number): string {
  return `${typeId}:${entryIndex}`
}

function resolveIdIn(table: ArscTable, id: number): ArscEntryRef | null {
  const pkgId = (id >>> 24) & 0xff
  if (pkgId !== table.pkgId) return null
  const typeId = (id >>> 16) & 0xff
  const entryIndex = id & 0xffff
  const name = table.entryNames.get(key(typeId, entryIndex))
  return name ? { typeId, entryIndex, name } : null
}

function resolveRefIn(table: ArscTable, ref: number | string): string | null {
  if (typeof ref === 'number') {
    return table.resolveId(ref)?.name ?? null
  }
  // 形如 '@mipmap/ic_launcher' 或 '0x7f0e0000'
  const m = ref.match(/^@0x([0-9a-f]+)$/i)
  if (m) return table.resolveId(parseInt(m[1], 16))?.name ?? null
  const refM = ref.match(/^@(?:mipmap|drawable|raw)\/(.+)$/)
  if (refM) {
    const name = refM[1]
    const hits = table.nameIndex.get(name)
    // 优先 mipmap 类型
    const mipmapType = table.typeNames.indexOf('mipmap') + 1
    const hit = hits?.find((h) => h.typeId === mipmapType) ?? hits?.[0]
    return hit ? name : null
  }
  return null
}

function entryPathsIn(table: ArscTable, typeId: number, entryIndex: number): string[] {
  const refs = table.entryFileRefs.get(key(typeId, entryIndex))
  if (!refs) return []
  return refs
    .map((idx) => table.globalStrings[idx])
    .filter((s): s is string => typeof s === 'string')
}

function colorValueIn(table: ArscTable, typeId: number, entryIndex: number): number | null {
  const mapKey = key(typeId, entryIndex)
  // 1) 内联颜色值
  const inline = table.entryInline.get(mapKey)
  if (inline) {
    if (inline.type >= 0x1c && inline.type <= 0x1f) {
      return inline.data >>> 0
    }
    if (inline.type === 0x03) {
      // 字符串值（全局池或包内池）：可能是 hex 或颜色名
      const str = table.globalStrings[inline.data]
      if (str) return parseColorString(table, str)
    }
  }
  // 2) 配置特定值表里第一个字符串
  const refs = table.entryFileRefs.get(mapKey)
  if (refs && refs.length > 0) {
    const str = table.globalStrings[refs[0]]
    if (str) return parseColorString(table, str)
  }
  return null
}

function parseColorString(table: ArscTable, str: string): number | null {
  const hex = str.match(/^#?([0-9a-f]{8}|[0-9a-f]{6})$/i)
  if (hex) {
    const v = parseInt(hex[1], 16)
    return hex[1].length === 8 ? v : (0xff000000 | v) >>> 0
  }
  // 颜色名 → 查 color 类型
  const colorType = table.typeNames.indexOf('color') + 1
  if (colorType > 0) {
    const hit = table.nameIndex.get(str)?.find((h) => h.typeId === colorType)
    if (hit) return table.colorValue(hit.typeId, hit.entryIndex)
  }
  return null
}
