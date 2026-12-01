/** UTF-8 安全的 base64 编码 */
export function encodeBase64(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i] as number)
  }
  return btoa(binary)
}

/** UTF-8 安全的 base64 解码 */
export function decodeBase64(b64: string): string {
  const cleaned = b64.trim().replace(/\s+/g, '')
  if (cleaned === '') return ''
  const binary = atob(cleaned)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new TextDecoder().decode(bytes)
}

export interface AesGcmResult {
  saltB64: string
  ciphertextB64: string
}

const enc = new TextEncoder()
const dec = new TextDecoder()

async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const keyMaterial = await globalThis.crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey', 'deriveBits'])
  return globalThis.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

/** 使用 AES-GCM + PBKDF2 加密文本，返回 base64 密文与盐 */
export async function encryptAesGcm(text: string, password: string, saltB64?: string): Promise<AesGcmResult> {
  const salt = saltB64 ? new Uint8Array(fromB64(saltB64)) : new Uint8Array(randomB64Bytes(16))
  const iv = new Uint8Array(12)
  globalThis.crypto.getRandomValues(iv)
  const key = await deriveKey(password, salt)

  const ciphertext = await globalThis.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    enc.encode(text),
  )

  const combined = new Uint8Array(iv.length + ciphertext.byteLength)
  combined.set(iv, 0)
  combined.set(new Uint8Array(ciphertext), iv.length)

  return {
    saltB64: encodeBase64(bytesToChars(salt)),
    ciphertextB64: encodeBase64(bytesToChars(combined)),
  }
}

/** 使用 AES-GCM + PBKDF2 解密由 encryptAesGcm 生成的密文 */
export async function decryptAesGcm(ciphertextB64: string, password: string, saltB64: string): Promise<string> {
  const salt = new Uint8Array(fromB64(saltB64))
  const combined = new Uint8Array(fromB64(ciphertextB64))
  const iv = combined.slice(0, 12)
  const data = combined.slice(12)
  const key = await deriveKey(password, salt)

  const plaintext = await globalThis.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    data,
  )

  return dec.decode(plaintext)
}

function fromB64(b64: string): Uint8Array {
  const binary = atob(b64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return bytes
}

function bytesToChars(bytes: Uint8Array): string {
  let out = ''
  for (let i = 0; i < bytes.length; i += 1) out += String.fromCharCode(bytes[i] as number)
  return out
}

function randomB64Bytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length)
  globalThis.crypto.getRandomValues(bytes)
  return bytes
}
