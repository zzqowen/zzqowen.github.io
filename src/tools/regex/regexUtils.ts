export interface RegexMatch {
  index: number
  text: string
  groups: string[]
}

export interface RegexTestResult {
  valid: boolean
  error?: string
  matches: RegexMatch[]
  count: number
}

const ALLOWED_FLAGS = new Set(['g', 'i', 'm', 's', 'u', 'y'])

/** 校验并构造正则；flags 仅允许合法集合 */
export function buildRegex(pattern: string, rawFlags: string): RegExp | null {
  const flags = rawFlags.split('').filter((flag) => ALLOWED_FLAGS.has(flag)).join('')
  try {
    return new RegExp(pattern, flags)
  } catch {
    return null
  }
}

/** 在文本中查找所有匹配；非法正则时返回 valid=false */
export function testRegex(pattern: string, flags: string, text: string): RegexTestResult {
  const regex = buildRegex(pattern, flags)
  if (!regex) {
    return { valid: false, error: 'invalid', matches: [], count: 0 }
  }

  const effectiveFlags = regex.flags.includes('g') ? regex.flags : `${regex.flags}g`
  const global = new RegExp(regex.source, effectiveFlags)
  const matches: RegexMatch[] = []
  const cap = 1000

  for (let i = 0; i < cap; i += 1) {
    const match = global.exec(text)
    if (!match) break
    matches.push({
      index: match.index,
      text: match[0],
      groups: match.slice(1).map((group) => group ?? ''),
    })
    if (match[0] === '') {
      global.lastIndex += 1
      if (global.lastIndex >= text.length) break
    }
  }

  return { valid: true, matches, count: matches.length }
}

/** HTML 转义，用于安全渲染 */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
