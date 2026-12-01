import { describe, expect, it } from 'vitest'
import { buildRegex, escapeHtml, testRegex } from './regexUtils'

describe('正则测试纯函数', () => {
  it('构造合法正则', () => {
    expect(buildRegex('\\d+', '')).not.toBeNull()
    expect(buildRegex('[a-z]', 'g')).not.toBeNull()
  })

  it('过滤非法 flag', () => {
    const regex = buildRegex('a', 'gXYZ')
    expect(regex?.flags).toBe('g')
  })

  it('非法模式返回 null', () => {
    expect(buildRegex('[', '')).toBeNull()
  })

  it('全局匹配返回所有结果', () => {
    const result = testRegex('o', 'g', 'foo boo')
    expect(result.valid).toBe(true)
    expect(result.count).toBe(4)
    expect(result.matches.map((m) => m.text)).toEqual(['o', 'o', 'o', 'o'])
  })

  it('捕获组提取', () => {
    const result = testRegex('(\\d+)\\.(\\d+)', 'g', '1.2 3.4')
    expect(result.count).toBe(2)
    expect(result.matches[0].groups).toEqual(['1', '2'])
    expect(result.matches[1].groups).toEqual(['3', '4'])
  })

  it('非法模式在 testRegex 中标记无效', () => {
    const result = testRegex('[', 'g', 'text')
    expect(result.valid).toBe(false)
    expect(result.count).toBe(0)
  })

  it('HTML 转义', () => {
    expect(escapeHtml('<a href="x">&</a>')).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;')
  })
})
