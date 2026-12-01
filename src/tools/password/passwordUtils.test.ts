import { describe, expect, it } from 'vitest'
import { activeCharsets, estimateEntropy, generatePassword, PASSWORD_CHARSETS } from './passwordUtils'

const base = { length: 16, uppercase: true, lowercase: true, numbers: true, symbols: true }

function inAnySet(char: string): boolean {
  return Object.values(PASSWORD_CHARSETS).some((set) => set.includes(char))
}

describe('密码生成纯函数', () => {
  it('activeCharsets 尊重开关，全部关闭时回退小写', () => {
    expect(activeCharsets({ ...base, uppercase: false, lowercase: false, numbers: false, symbols: false }))
      .toEqual([PASSWORD_CHARSETS.lowercase])
    expect(activeCharsets(base)).toHaveLength(4)
  })

  it('生成的密码长度正确', () => {
    for (const len of [8, 32, 64]) {
      expect(generatePassword({ ...base, length: len }).length).toBe(len)
    }
  })

  it('生成的字符都来自启用的字符集', () => {
    const password = generatePassword(base)
    for (const char of password) {
      expect(inAnySet(char)).toBe(true)
    }
  })

  it('length 被限制在 1..128', () => {
    expect(generatePassword({ ...base, length: 0 }).length).toBe(1)
    expect(generatePassword({ ...base, length: 9999 }).length).toBe(128)
  })

  it('位熵随字符集与长度增长', () => {
    expect(estimateEntropy({ ...base, length: 16 })).toBeGreaterThan(
      estimateEntropy({ ...base, length: 16, symbols: false, numbers: false }),
    )
    expect(estimateEntropy({ ...base, length: 32 })).toBeGreaterThan(estimateEntropy(base))
  })

  it('多次生成结果不同', () => {
    const set = new Set(Array.from({ length: 20 }, () => generatePassword(base)))
    expect(set.size).toBeGreaterThan(15)
  })
})
