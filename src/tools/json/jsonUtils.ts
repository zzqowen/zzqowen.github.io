import { parse as parseJsonWithErrors } from 'jsonc-parser'
import type { ParseError } from 'jsonc-parser'

export type JsonIndent = 2 | 4

export type JsonKeyOrder = 'asc' | 'desc'

export interface JsonError {
  kind: 'empty' | 'syntax'
  message: string
  position?: number
  line?: number
  column?: number
}

export type JsonProcessResult =
  | { success: true; output: string }
  | { success: false; error: JsonError }

export type JsonValidationResult =
  | { success: true }
  | { success: false; error: JsonError }

type JsonParseResult =
  | { success: true; value: unknown }
  | { success: false; error: JsonError }

function getFriendlyMessage(rawMessage: string) {
  if (/unterminated string/i.test(rawMessage)) {
    return '字符串未闭合，请检查双引号或字符串中的转义字符。'
  }

  if (/unexpected end of JSON input|unexpected end of data/i.test(rawMessage)) {
    return 'JSON 内容不完整，请检查是否存在未闭合的字符串、数组或对象。'
  }

  if (/property name|double-quoted property/i.test(rawMessage)) {
    return '对象属性名必须使用双引号，请检查属性名及末尾逗号。'
  }

  if (/expected\s+['"]?:/i.test(rawMessage)) {
    return '对象属性名后缺少冒号（:）。'
  }

  if (/unexpected non-whitespace character/i.test(rawMessage)) {
    return 'JSON 根节点后存在多余内容，请移除额外字符。'
  }

  if (/unexpected token|unexpected number|unexpected string/i.test(rawMessage)) {
    return '存在意外的字符或内容，请检查逗号、引号及括号是否正确。'
  }

  return 'JSON 语法有误，请检查引号、逗号、括号及数据格式。'
}

export function parseJsonError(input: string, error: unknown): JsonError {
  const rawMessage = error instanceof Error ? error.message : String(error)
  const message = getFriendlyMessage(rawMessage)
  const positionMatch = rawMessage.match(/\bposition\s+(\d+)\b/i)
  let position: number | undefined

  if (positionMatch) {
    position = Number(positionMatch[1])
  } else {
    // Chromium 的部分错误消息不包含 offset，使用语法扫描补齐行列定位。
    const errors: ParseError[] = []
    parseJsonWithErrors(input, errors, {
      allowEmptyContent: false,
      allowTrailingComma: false,
      disallowComments: true,
    })
    position = errors[0]?.offset
  }

  if (position === undefined || !Number.isSafeInteger(position) || position < 0 || position > input.length) {
    return { kind: 'syntax', message }
  }

  const lines = input.slice(0, position).split(/\r\n|\r|\n/)
  const line = lines.length
  const column = lines[lines.length - 1].length + 1

  return { kind: 'syntax', message, position, line, column }
}

export interface JsonParseOptions {
  // 宽容模式：允许解析被单引号包裹的 JSON 字符串（如从代码中复制的 '{"a":1}'）。
  tolerant?: boolean
}

// 将包裹整段内容（忽略首尾空白）的一对单引号替换为空格。
// 替换而非删除可保持字符串长度与字符位置不变，错误定位不受影响。
function blankOuterSingleQuotes(input: string): string | null {
  const first = input.search(/\S/)
  if (first < 0) return null

  let last = input.length - 1
  while (last > first && /\s/.test(input[last])) last -= 1

  if (last - first < 2) return null
  if (input[first] !== "'" || input[last] !== "'") return null

  return `${input.slice(0, first)} ${input.slice(first + 1, last)} ${input.slice(last + 1)}`
}

function parseJson(input: string, options?: JsonParseOptions): JsonParseResult {
  if (input.trim().length === 0) {
    return {
      success: false,
      error: { kind: 'empty', message: '请输入需要处理的 JSON 内容。' },
    }
  }

  try {
    return { success: true, value: JSON.parse(input) as unknown }
  } catch (error) {
    if (options?.tolerant) {
      const blanked = blankOuterSingleQuotes(input)
      if (blanked !== null) {
        try {
          return { success: true, value: JSON.parse(blanked) as unknown }
        } catch (innerError) {
          // blanked 与原始输入等长且位置一致，错误定位依然准确。
          return { success: false, error: parseJsonError(input, innerError) }
        }
      }
    }
    return { success: false, error: parseJsonError(input, error) }
  }
}

function stringifyJson(input: string, indent: number, options?: JsonParseOptions): JsonProcessResult {
  const parsed = parseJson(input, options)
  if (!parsed.success) return parsed

  return {
    success: true,
    output: JSON.stringify(parsed.value, null, indent)!,
  }
}

export function formatJson(input: string, indent: JsonIndent = 2, options?: JsonParseOptions): JsonProcessResult {
  return stringifyJson(input, indent, options)
}

export function minifyJson(input: string, options?: JsonParseOptions): JsonProcessResult {
  return stringifyJson(input, 0, options)
}

// 忽略大小写比较：先转大写再比；仅大小写不同的 Key 按原 Key 码位稳定排序。
// 只用于决定顺序，不改变 Key 本身的大小写。
function compareKeys(a: string, b: string) {
  const upperA = a.toUpperCase()
  const upperB = b.toUpperCase()
  if (upperA !== upperB) return upperA < upperB ? -1 : 1
  if (a === b) return 0
  return a < b ? -1 : 1
}

// 递归排序对象属性（数组顺序不变），返回新值，不修改入参。
export function sortJsonValue(value: unknown, order: JsonKeyOrder = 'asc'): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => sortJsonValue(item, order))
  }

  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
    entries.sort((a, b) => {
      const result = compareKeys(a[0], b[0])
      return order === 'desc' ? -result : result
    })

    const sorted: Record<string, unknown> = {}
    for (const [key, item] of entries) {
      sorted[key] = sortJsonValue(item, order)
    }
    return sorted
  }

  return value
}

export function sortJsonKeys(
  input: string,
  indent: JsonIndent = 2,
  order: JsonKeyOrder = 'asc',
  options?: JsonParseOptions,
): JsonProcessResult {
  const parsed = parseJson(input, options)
  if (!parsed.success) return parsed

  return {
    success: true,
    output: JSON.stringify(sortJsonValue(parsed.value, order), null, indent)!,
  }
}

export function validateJson(input: string): JsonValidationResult {
  const result = parseJson(input)
  return result.success ? { success: true } : result
}

const JSON_START_PATTERN = /^[[{"\-\d]|^(?:true|false|null)\b/

export function formatPastedJson(text: string): string | null {
  const trimmed = text.trim()
  if (!trimmed || !JSON_START_PATTERN.test(trimmed)) return null

  try {
    const formatted = JSON.stringify(JSON.parse(trimmed), null, 2)
    return formatted ?? null
  } catch {
    return null
  }
}
