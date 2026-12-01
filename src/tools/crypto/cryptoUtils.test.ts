import { describe, expect, it } from 'vitest'
import { decodeBase64, encodeBase64 } from './cryptoUtils'

describe('base64 纯函数', () => {
  it('编码 ASCII 文本', () => {
    expect(encodeBase64('hello')).toBe('aGVsbG8=')
  })

  it('对中文（多字节 UTF-8）编码后可正确解码', () => {
    const text = '你好，Owen 工具箱'
    expect(decodeBase64(encodeBase64(text))).toBe(text)
  })

  it('解码时容忍空白字符', () => {
    expect(decodeBase64('aGVs bG8=\n')).toBe('hello')
  })

  it('空字符串往返', () => {
    expect(decodeBase64('')).toBe('')
  })
})
