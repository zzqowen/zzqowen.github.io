/** 生成一个 v4 格式 UUID；使用 crypto，缺省回退到 getRandomValues 或随机数 */
export function randomUUID(): string {
  const c = globalThis.crypto
  if (c && typeof c.randomUUID === 'function') {
    return c.randomUUID()
  }

  const bytes = new Array<number>(16)
  if (c && typeof c.getRandomValues === 'function') {
    const arr = c.getRandomValues(new Uint8Array(16))
    for (let i = 0; i < 16; i += 1) bytes[i] = arr[i]
  } else {
    for (let i = 0; i < 16; i += 1) bytes[i] = Math.floor(Math.random() * 256)
  }

  // v4: version = 4, variant 位
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  return toHex(bytes)
}

function toHex(bytes: ArrayLike<number>): string {
  const hex: string[] = []
  for (let i = 0; i < bytes.length; i += 1) {
    hex.push((bytes[i] as number).toString(16).padStart(2, '0'))
  }
  const h = hex.join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

export interface UUIDOptions {
  count: number
  uppercase: boolean
  withoutHyphens: boolean
  prefix: string
  suffix: string
}

/** 生成一组带前缀/后缀、可控大小写与连字符的 UUID */
export function generateUUIDs(options: UUIDOptions): string[] {
  const count = Math.max(1, Math.min(1000, Math.floor(options.count) || 1))
  const items: string[] = []
  for (let i = 0; i < count; i += 1) {
    let value = randomUUID()
    if (options.withoutHyphens) value = value.replace(/-/g, '')
    if (options.uppercase) value = value.toUpperCase()
    items.push(`${options.prefix}${value}${options.suffix}`)
  }
  return items
}
