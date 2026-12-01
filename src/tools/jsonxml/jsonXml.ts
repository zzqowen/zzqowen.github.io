export interface JsonXmlOptions {
  /** JSON → XML 时的根节点名称 */
  root?: string
  /** 缩进空格数 */
  indent?: number
  /** 是否输出 XML 声明头 */
  declaration?: boolean
}

export interface XmlJsonOptions {
  /** 是否把纯数字文本解析为 number（默认 true） */
  parseNumbers?: boolean
  /** 是否把 "true"/"false" 解析为布尔（默认 true） */
  parseBooleans?: boolean
}

export interface XmlConvertResult {
  ok: boolean
  xml: string
  error?: string
}

export interface JsonConvertResult {
  ok: boolean
  json: unknown
  error?: string
}

/** 转义 XML 文本/属性中的特殊字符 */
export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function decodeXmlEntities(value: string): string {
  return value
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, code) => String.fromCodePoint(parseInt(code, 16)))
}

function scalarFromText(text: string, parseNumbers = true, parseBooleans = true): string | number | boolean {
  if (text === 'true' && parseBooleans) return true
  if (text === 'false' && parseBooleans) return false
  if (text !== '' && parseNumbers && /^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(text)) {
    return Number(text)
  }
  return text
}

/** 将 JSON 值序列化为缩进的 XML 文本 */
export function jsonToXml(value: unknown, options: JsonXmlOptions = {}): string {
  const root = options.root ?? 'root'
  const indent = options.indent ?? 2
  const declaration = options.declaration !== false

  const pad = (depth: number): string => ' '.repeat(depth * indent)

  function serialize(val: unknown, key: string, depth: number): string {
    const openPad = pad(depth)
    const closePad = pad(depth)

    if (val === null || val === undefined) {
      return `${openPad}<${key} null="true"/>`
    }

    if (Array.isArray(val)) {
      if (val.length === 0) return `${openPad}<${key}></${key}>`
      const items = val.map((item) => serialize(item, 'item', depth + 1)).join('\n')
      return `${openPad}<${key}>\n${items}\n${closePad}</${key}>`
    }

    if (typeof val === 'object') {
      const entries = Object.entries(val as Record<string, unknown>)
      if (entries.length === 0) return `${openPad}<${key}></${key}>`
      const kids = entries.map(([k, v]) => serialize(v, k, depth + 1)).join('\n')
      return `${openPad}<${key}>\n${kids}\n${closePad}</${key}>`
    }

    return `${openPad}<${key}>${escapeXml(String(val))}</${key}>`
  }

  const header = declaration ? '<?xml version="1.0" encoding="UTF-8"?>\n' : ''

  if (value === null || value === undefined) {
    return `${header}<${root} null="true"/>`
  }

  if (Array.isArray(value)) {
    const items = value.map((item) => serialize(item, 'item', 1)).join('\n')
    const body = items ? `\n${items}\n` : ''
    return `${header}<${root}>${body}</${root}>`
  }

  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
    const kids = entries.map(([k, v]) => serialize(v, k, 1)).join('\n')
    const body = kids ? `\n${kids}\n` : ''
    return `${header}<${root}>${body}</${root}>`
  }

  return `${header}<${root}>${escapeXml(String(value))}</${root}>`
}

interface XmlNode {
  tag: string
  attrs: Record<string, string>
  children: XmlNode[]
  text: string
}

const ATTR_RE = /([\w:._-]+)\s*=\s*("[^"]*"|'[^']*'|[^\s"'=<>`]+)|([\w:._-]+)/g

function parseAttrs(raw: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const match of raw.matchAll(ATTR_RE)) {
    const name = match[1] ?? match[3]
    if (name) out[name] = match[2] ? match[2].replace(/^["']|["']$/g, '') : ''
  }
  return out
}

/** 解析 XML 文本为一棵树（自研轻量解析，兼容 Node 与浏览器） */
export function parseXml(text: string): XmlNode {
  const s = text
    .replace(/<\?xml[\s\S]*?\?>/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<!DOCTYPE[\s\S]*?>/g, '')
  let i = 0

  function parseNode(): XmlNode | null {
    while (i < s.length && !s.startsWith('<', i)) i += 1
    if (i >= s.length) return null

    const openEnd = s.indexOf('>', i)
    if (openEnd === -1) return null
    let raw = s.slice(i + 1, openEnd)
    const selfClosing = raw.endsWith('/')
    if (selfClosing) raw = raw.slice(0, -1)
    const nameMatch = raw.match(/^[\w:._-]+/)
    if (!nameMatch) return null
    const tag = nameMatch[0]
    const attrs = parseAttrs(raw.slice(nameMatch[0].length))
    i = openEnd + 1

    const node: XmlNode = { tag, attrs, children: [], text: '' }
    if (selfClosing) return node

    while (i < s.length) {
      if (s.startsWith('</', i)) {
        const closeEnd = s.indexOf('>', i)
        i = closeEnd === -1 ? s.length : closeEnd + 1
        break
      }
      if (s.startsWith('<!--', i)) {
        const close = s.indexOf('-->', i)
        i = close === -1 ? s.length : close + 3
        continue
      }
      if (s.startsWith('<', i)) {
        const child = parseNode()
        if (child) node.children.push(child)
      } else {
        const nextLt = s.indexOf('<', i)
        const chunk = nextLt === -1 ? s.slice(i) : s.slice(i, nextLt)
        node.text += decodeXmlEntities(chunk)
        i = nextLt === -1 ? s.length : nextLt
      }
    }
    return node
  }

  const root = parseNode()
  return root ?? { tag: '', attrs: {}, children: [], text: '' }
}

function nodeToJson(node: XmlNode, opts: Required<XmlJsonOptions>): string | number | boolean | null | Record<string, unknown> | unknown[] {
  const text = node.text.trim()
  const hasAttrs = Object.keys(node.attrs).length > 0

  if (node.children.length === 0) {
    if (node.attrs.null === 'true' && text === '') return null
    if (!hasAttrs) return text === '' ? '' : scalarFromText(text, opts.parseNumbers, opts.parseBooleans)
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(node.attrs)) out[`@${k}`] = v
    if (text !== '') out['#text'] = text
    return out
  }

  const byName = new Map<string, unknown[]>()
  for (const child of node.children) {
    const value = nodeToJson(child, opts)
    if (!byName.has(child.tag)) byName.set(child.tag, [])
    byName.get(child.tag)!.push(value)
  }

  // JSON 数组经 jsonToXml 后表现为重复的 <item> 子节点，这里还原为数组
  const names = [...byName.keys()]
  if (!hasAttrs && names.length === 1 && names[0] === 'item') {
    return byName.get('item')!
  }

  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(node.attrs)) out[`@${k}`] = v
  for (const [name, values] of byName) out[name] = values.length === 1 ? values[0] : values
  if (text !== '') out['#text'] = text
  return out
}

/** 把 XML 文本解析为 JSON 值（根节点本身被展开，不作为外层键） */
export function xmlToJson(text: string, options: XmlJsonOptions = {}): JsonConvertResult {
  const opts: Required<XmlJsonOptions> = {
    parseNumbers: options.parseNumbers ?? true,
    parseBooleans: options.parseBooleans ?? true,
  }
  const trimmed = text.trim()
  if (!trimmed) return { ok: false, json: null, error: 'empty' }
  try {
    const root = parseXml(trimmed)
    if (!root.tag) return { ok: false, json: null, error: 'invalid' }
    return { ok: true, json: nodeToJson(root, opts) }
  } catch {
    return { ok: false, json: null, error: 'invalid' }
  }
}

/** 校验 JSON 文本，成功返回解析值 */
export function parseJson(text: string): XmlConvertResult {
  const trimmed = text.trim()
  if (!trimmed) return { ok: false, xml: '', error: 'empty' }
  try {
    return { ok: true, xml: JSON.stringify(JSON.parse(trimmed)) }
  } catch (err) {
    return { ok: false, xml: '', error: err instanceof Error ? err.message : 'invalid' }
  }
}
