export const SUPPORTED_BASES = [2, 8, 10, 16] as const

export type Base = (typeof SUPPORTED_BASES)[number]

export interface BaseConversion {
  value: string
  base: Base
}

export interface ConversionResult {
  /** 各进制下的表示；输入不合法时全部为 null */
  values: Record<Base, string>
  decimal: number | null
  valid: boolean
  error?: string
}

/** 校验某个进制的字符串是否为合法表示，并转成十进制数值 */
export function toDecimal(text: string, base: Base): number | null {
  const cleaned = text.trim().replace(/^0[xXbBoO]_?/, '')
  if (cleaned === '' || cleaned === '-' || cleaned === '+') return null

  const negative = cleaned.startsWith('-')
  const digits = negative ? cleaned.slice(1) : cleaned
  if (digits === '') return null

  for (const ch of digits) {
    const code = Number.parseInt(ch, base)
    if (Number.isNaN(code) || code >= base) {
      return null
    }
  }

  const value = Number.parseInt(digits, base)
  if (!Number.isFinite(value)) return null
  return negative ? -value : value
}

/** 将十进制数值转成目标进制的字符串表示 */
export function fromDecimal(value: number, base: Base): string {
  if (Number.isNaN(value) || !Number.isFinite(value)) return ''
  if (base === 10) return String(value)

  const negative = value < 0
  const abs = Math.abs(value)
  let result = ''
  const remaining = Math.trunc(abs)
  const fraction = abs - remaining

  result = remaining === 0 ? '0' : remaining.toString(base)

  // 处理小数部分（仅对 2/8/16 有意义，保留有限位）
  if (fraction !== 0) {
    let frac = fraction
    let fracText = ''
    for (let i = 0; i < 32; i += 1) {
      frac *= base
      const digit = Math.floor(frac)
      fracText += digit.toString(base)
      frac -= digit
      if (frac === 0) break
    }
    result = `${result}.${fracText}`
  }

  const text = (negative ? '-' : '') + result
  return base === 16 ? text.toUpperCase() : text
}

/** 根据输入进制与值，计算所有支持进制的表示 */
export function convertAll(input: string, inputBase: Base): ConversionResult {
  const decimal = toDecimal(input, inputBase)
  const values = {} as Record<Base, string>

  if (decimal === null) {
    SUPPORTED_BASES.forEach((base) => { values[base] = '' })
    return {
      values,
      decimal: null,
      valid: false,
      error: 'invalid',
    }
  }

  SUPPORTED_BASES.forEach((base) => {
    values[base] = fromDecimal(decimal, base)
  })

  return { values, decimal, valid: true }
}
