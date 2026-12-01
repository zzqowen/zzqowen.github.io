import { describe, expect, it } from 'vitest'
import { generateUUIDs, randomUUID } from './uuid'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

describe('UUID 纯函数', () => {
  it('生成合法 v4 UUID 格式', () => {
    for (let i = 0; i < 20; i += 1) {
      expect(randomUUID()).toMatch(UUID_RE)
    }
  })

  it('生成结果互不相同', () => {
    const set = new Set(
      Array.from({ length: 50 }, () => randomUUID()),
    )
    expect(set.size).toBe(50)
  })

  it('按数量生成并应用前缀/后缀与格式选项', () => {
    const items = generateUUIDs({
      count: 3,
      uppercase: true,
      withoutHyphens: true,
      prefix: 'u_',
      suffix: '',
    })
    expect(items).toHaveLength(3)
    items.forEach((item) => {
      expect(item).toMatch(/^u_[0-9A-F]{32}$/)
    })
  })

  it('count 被限制在 1..1000', () => {
    expect(generateUUIDs({ count: 0, uppercase: false, withoutHyphens: false, prefix: '', suffix: '' })).toHaveLength(1)
    expect(generateUUIDs({ count: 99999, uppercase: false, withoutHyphens: false, prefix: '', suffix: '' })).toHaveLength(1000)
  })
})
