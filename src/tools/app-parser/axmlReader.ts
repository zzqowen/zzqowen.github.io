// 轻量 AXML（Android 二进制 XML）解析器
// 同时支持旧格式（RES_XML_START_DOC 0x0002 开头）与 resource2 新格式（0x0003 外层包裹）

export interface AxmlAttribute {
  name: string
  rawValue?: string
  typedValue?: string | number
  dataType: number
  data: number
}

export interface AxmlElement {
  name: string
  attributes: AxmlAttribute[]
}

export interface AxmlDocument {
  elements: AxmlElement[]
}

// ---- String Pool（0x0001，旧布局：偏移表在前，数据在后） ----

function readStringPool(view: DataView, chunkStart: number): string[] {
  const stringCount = view.getUint32(chunkStart + 8, true)
  const flags = view.getUint32(chunkStart + 16, true)
  const stringsStart = view.getUint32(chunkStart + 20, true)
  const isUtf8 = (flags & 0x100) !== 0

  const strings: string[] = new Array<string>(stringCount)
  const dataStart = chunkStart + stringsStart

  for (let i = 0; i < stringCount; i += 1) {
    const offset = view.getUint32(chunkStart + 28 + i * 4, true)
    const pos = dataStart + offset
    if (isUtf8) {
      strings[i] = readUtf8String(view, pos)
    } else {
      strings[i] = readUtf16String(view, pos)
    }
  }
  return strings
}

function readUtf8String(view: DataView, pos: number): string {
  // 跳过 UTF16 长度（变长 1-2 字节）
  let cursor = pos
  const u16first = view.getUint8(cursor)
  cursor += (u16first & 0x80) !== 0 ? 2 : 1
  // UTF8 长度（变长 1-2 字节）
  const u8first = view.getUint8(cursor)
  let utf8Len: number
  if ((u8first & 0x80) !== 0) {
    utf8Len = ((u8first & 0x7f) << 8) | view.getUint8(cursor + 1)
    cursor += 2
  } else {
    utf8Len = u8first
    cursor += 1
  }
  const bytes = new Uint8Array(view.buffer, view.byteOffset + cursor, utf8Len)
  return new TextDecoder('utf-8').decode(bytes)
}

function readUtf16String(view: DataView, pos: number): string {
  let cursor = pos
  const first = view.getUint16(cursor, true)
  let len: number
  if ((first & 0x8000) !== 0) {
    len = ((first & 0x7fff) << 16) | view.getUint16(cursor + 2, true)
    cursor += 4
  } else {
    len = first
    cursor += 2
  }
  const chars: number[] = []
  for (let i = 0; i < len; i += 1) {
    chars.push(view.getUint16(cursor + i * 2, true))
  }
  return String.fromCharCode(...chars)
}

// ---- Typed Value ----

function decodeTypedValue(dataType: number, data: number, strings: string[]): string | number | undefined {
  switch (dataType) {
    case 0x03: // TYPE_STRING
      return strings[data] ?? ''
    case 0x01: // TYPE_REFERENCE
      return `@0x${data.toString(16).padStart(8, '0')}`
    case 0x10: // TYPE_INT_DEC
      return data
    case 0x11: // TYPE_INT_HEX
      return `0x${data.toString(16)}`
    case 0x12: // TYPE_INT_BOOLEAN
      return data !== 0 ? 'true' : 'false'
    case 0x04: // TYPE_FLOAT
    {
      const buf = new ArrayBuffer(4)
      new DataView(buf).setUint32(0, data, true)
      return new DataView(buf).getFloat32(0, true)
    }
    case 0x1c: // TYPE_INT_COLOR_ARGB8
      return `#${data.toString(16).padStart(8, '0')}`
    case 0x1d: // TYPE_INT_COLOR_RGB8
      return `#${data.toString(16).padStart(6, '0')}`
    case 0x05: // TYPE_DIMENSION
    {
      const mantissa = (data >> 8) & 0xffffff
      const signed = mantissa >= 0x800000 ? mantissa - 0x1000000 : mantissa
      const radix = (data >> 4) & 0x3
      const multipliers = [1 / 256, 1 / 16, 1, 1]
      return signed * (multipliers[radix] ?? 1)
    }
    default:
      return data
  }
}

// ---- Main Parser ----

const RES_STRING_POOL = 0x0001
const RES_XML_START_ELEMENT = 0x0102

interface ElementLayout {
  nameOffset: number
  attrBase: number // 相对元素 chunk 起点
  attrNameOffset: number
  attrRawOffset: number
  attrTypeOffset: number
  attrDataOffset: number
}

// 旧格式：name @16，属性 @20 起，stride 20，Res_value @+12（type @+16, data @+17）
const OLD_LAYOUT: ElementLayout = {
  nameOffset: 16,
  attrBase: 20,
  attrNameOffset: 0,
  attrRawOffset: 4,
  attrTypeOffset: 16,
  attrDataOffset: 17,
}

// resource2：name @20，attrStart u16 @24（相对 cursor + headerSize），
// 属性 stride 20：name @+4, raw @+8, type(res1 槽位) @+15, data @+16
const R2_LAYOUT: ElementLayout = {
  nameOffset: 20,
  attrBase: 24,
  attrNameOffset: 4,
  attrRawOffset: 8,
  attrTypeOffset: 15,
  attrDataOffset: 16,
}

export function parseAxml(bytes: Uint8Array): AxmlDocument {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const elements: AxmlElement[] = []
  let strings: string[] = []

  const firstType = bytes.length >= 2 ? view.getUint16(0, true) : 0
  // 0x0003 外层文件的嵌套 chunk 从 +8 开始；其他布局从文件头顺序遍历。
  const isResource2 = firstType === 0x0003
  const layout: ElementLayout = isResource2 ? R2_LAYOUT : OLD_LAYOUT
  // 无外层时从 0 顺序遍历，兼容直接以 string pool 开头的 XML。
  let cursor = isResource2 ? 8 : 0

  while (cursor + 8 <= bytes.length) {
    const type = view.getUint16(cursor, true)
    const headerSize = view.getUint16(cursor + 2, true)
    const chunkSize = view.getUint32(cursor + 4, true)
    if (chunkSize <= 0 || cursor + chunkSize > bytes.length) break

    if (type === RES_STRING_POOL) {
      strings = readStringPool(view, cursor)
    } else if (type === RES_XML_START_ELEMENT && strings.length > 0 && headerSize >= 16) {
      const nameIdx = view.getUint32(cursor + layout.nameOffset, true)
      const name = strings[nameIdx] ?? ''
      const attributes: AxmlAttribute[] = []

      let attrCursor: number
      let attrCount: number
      if (isResource2) {
        const attrStart = view.getUint16(cursor + 24, true)
        const attrSize = view.getUint16(cursor + 26, true) || 20
        attrCount = view.getUint16(cursor + 28, true)
        attrCursor = cursor + headerSize + attrStart
        for (let i = 0; i < attrCount; i += 1) {
          const a = attrCursor + i * attrSize
          if (a + 20 > bytes.length) break
          readAttribute(view, a, layout, strings, attributes)
        }
      } else {
        attrCursor = cursor + layout.attrBase
        // 旧格式属性内联：从 +20 起 stride 20，直到 chunk 边界
        while (attrCursor + 20 <= cursor + chunkSize && attrCursor + 20 <= bytes.length) {
          // 以 size 字段（u16 @+12）判断属性有效性
          const size = view.getUint16(attrCursor + 12, true)
          if (size !== 20) break
          readAttribute(view, attrCursor, layout, strings, attributes)
          attrCursor += 20
          if (attributes.length >= 256) break
        }
      }

      elements.push({ name, attributes })
    }

    cursor += chunkSize
  }

  return { elements }
}

function readAttribute(
  view: DataView,
  a: number,
  layout: ElementLayout,
  strings: string[],
  attributes: AxmlAttribute[],
): void {
  const aNameIdx = view.getUint32(a + layout.attrNameOffset, true)
  const rawIdx = view.getInt32(a + layout.attrRawOffset, true)
  const dataType = view.getUint8(a + layout.attrTypeOffset)
  const data = view.getUint32(a + layout.attrDataOffset, true)
  const aName = strings[aNameIdx] ?? ''
  const rawValue = rawIdx >= 0 ? (strings[rawIdx] ?? '') : undefined
  const typedValue = decodeTypedValue(dataType, data, strings)
  attributes.push({ name: aName, rawValue, typedValue, dataType, data })
}

// ---- 便捷查询 ----

export function findElements(doc: AxmlDocument, name: string): AxmlElement[] {
  return doc.elements.filter((e) => e.name === name)
}

export function getAttr(el: AxmlElement, name: string): AxmlAttribute | undefined {
  return el.attributes.find((a) => a.name === name)
}

export function getAttrString(el: AxmlElement, name: string): string | undefined {
  const a = getAttr(el, name)
  if (!a) return undefined
  if (a.rawValue) return a.rawValue
  if (a.typedValue !== undefined) return String(a.typedValue)
  return undefined
}

export function getAttrFloat(el: AxmlElement, name: string): number | undefined {
  const a = getAttr(el, name)
  if (!a) return undefined
  if (typeof a.typedValue === 'number') return a.typedValue
  if (a.rawValue) {
    const n = parseFloat(a.rawValue)
    return Number.isFinite(n) ? n : undefined
  }
  return undefined
}

// ---- Manifest 图标引用 ----

export interface ManifestIconRefs {
  /** 资源 ID 形式的 icon（如 0x7f0e0000） */
  iconRef?: number
  /** 字符串形式的 icon（如 '@mipmap/ic_launcher'） */
  iconRaw?: string
  roundIconRef?: number
  roundIconRaw?: string
}

/** 解析（编译后的）AndroidManifest.xml，提取 application 的 icon / roundIcon 引用 */
export function parseManifestIconRefs(bytes: Uint8Array): ManifestIconRefs {
  const doc = parseAxml(bytes)
  const app = findElements(doc, 'application')[0]
  if (!app) return {}

  const result: ManifestIconRefs = {}
  for (const attr of app.attributes) {
    if (attr.name !== 'icon' && attr.name !== 'roundIcon') continue
    const isRound = attr.name === 'roundIcon'
    if (attr.rawValue) {
      // '@mipmap/ic_launcher' 或 '@0x7f0e0000'
      const m = attr.rawValue.match(/^@0x([0-9a-f]{6,8})$/i)
      if (m) {
        const id = parseInt(m[1], 16)
        if (isRound) result.roundIconRef = id
        else result.iconRef = id
      } else {
        if (isRound) result.roundIconRaw = attr.rawValue
        else result.iconRaw = attr.rawValue
      }
    } else if (attr.data !== 0 && ((attr.data & 0xff000000) >>> 24) !== 0) {
      // 资源引用（高字节为包 ID，如 0x7f / 0x01）
      if (isRound) result.roundIconRef = attr.data
      else result.iconRef = attr.data
    }
  }
  return result
}
