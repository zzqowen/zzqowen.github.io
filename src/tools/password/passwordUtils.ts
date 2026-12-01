export interface PasswordOptions {
  length: number
  uppercase: boolean
  lowercase: boolean
  numbers: boolean
  symbols: boolean
}

export const PASSWORD_CHARSETS = {
  uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  lowercase: 'abcdefghijklmnopqrstuvwxyz',
  numbers: '0123456789',
  symbols: '!@#$%^&*()-_=+[]{};:,.<>?/',
} as const

/** 收集启用的字符集；全部关闭时至少使用小写字母 */
export function activeCharsets(options: PasswordOptions): string[] {
  const sets: string[] = []
  if (options.uppercase) sets.push(PASSWORD_CHARSETS.uppercase)
  if (options.lowercase) sets.push(PASSWORD_CHARSETS.lowercase)
  if (options.numbers) sets.push(PASSWORD_CHARSETS.numbers)
  if (options.symbols) sets.push(PASSWORD_CHARSETS.symbols)
  if (sets.length === 0) sets.push(PASSWORD_CHARSETS.lowercase)
  return sets
}

/** 估算随机密码的位熵（字符集大小决定熵） */
export function estimateEntropy(options: PasswordOptions): number {
  const pool = activeCharsets(options).reduce((sum, charset) => sum + charset.length, 0)
  if (pool <= 0) return 0
  return Math.round(Math.max(1, options.length) * Math.log2(pool))
}

function randomBytes(count: number): number[] {
  const array = new Uint8Array(count)
  if (globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(array)
  } else {
    for (let i = 0; i < count; i += 1) array[i] = Math.floor(Math.random() * 256)
  }
  return Array.from(array)
}

function pickChar(charset: string, rand: number): string {
  return charset.charAt(rand % charset.length)
}

/** 使用密码学随机源生成一个密码，保证每个启用的字符集至少出现一次 */
export function generatePassword(options: PasswordOptions): string {
  const sets = activeCharsets(options)
  const length = Math.max(1, Math.min(128, Math.floor(options.length) || 1))
  const all = sets.join('')

  // 每个启用的字符集至少取一个字符
  const chars: string[] = []
  for (const set of sets) {
    if (chars.length >= length) break
    chars.push(pickChar(set, randomBytes(1)[0] as number))
  }
  // 其余用全部字符集随机填充
  for (let i = chars.length; i < length; i += 1) {
    chars.push(pickChar(all, randomBytes(1)[0] as number))
  }
  // Fisher-Yates 洗牌，避免"保证字符"总出现在开头
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = randomBytes(1)[0] as number % (i + 1)
    const tmp = chars[i] as string
    chars[i] = chars[j] as string
    chars[j] = tmp
  }

  return chars.join('')
}
