import { describe, expect, it } from 'vitest'
import { jsonToXml, parseJson, xmlToJson } from './jsonXml'

describe('jsonToXml', () => {
  it('对象序列化为缩进 XML（默认 2 空格）', () => {
    expect(jsonToXml({ a: 1 }, { declaration: false })).toBe('<root>\n  <a>1</a>\n</root>')
  })

  it('标量包进根节点', () => {
    expect(jsonToXml('hi', { declaration: false })).toBe('<root>hi</root>')
  })

  it('null 用 null 属性表示', () => {
    expect(jsonToXml(null, { declaration: false })).toBe('<root null="true"/>')
  })

  it('数组用 item 包裹', () => {
    expect(jsonToXml([1, 2], { declaration: false })).toBe('<root>\n  <item>1</item>\n  <item>2</item>\n</root>')
  })

  it('转义特殊字符', () => {
    expect(jsonToXml({ msg: 'a < b & "c"' }, { declaration: false })).toBe(
      '<root>\n  <msg>a &lt; b &amp; &quot;c&quot;</msg>\n</root>',
    )
  })

  it('可指定根节点名与自定义缩进', () => {
    expect(jsonToXml({ a: 1 }, { root: 'data', indent: 1, declaration: false })).toBe('<data>\n <a>1</a>\n</data>')
  })
})

describe('xmlToJson', () => {
  it('对象还原为 JSON（根节点被展开）', () => {
    const xml = '<root>\n  <a>1</a>\n</root>'
    expect(xmlToJson(xml).json).toEqual({ a: 1 })
  })

  it('还原布尔与数字', () => {
    expect(xmlToJson('<r><t>true</t><n>1.5</n></r>').json).toEqual({ t: true, n: 1.5 })
  })

  it('同名子节点还原为数组', () => {
    expect(xmlToJson('<r><tags><item>x</item><item>y</item></tags></r>').json).toEqual({ tags: ['x', 'y'] })
  })

  it('null 属性还原为 null', () => {
    expect(xmlToJson('<root null="true"/>').json).toBeNull()
  })

  it('属性以 @ 前缀表示', () => {
    expect(xmlToJson('<r color="red"></r>').json).toEqual({ '@color': 'red' })
  })

  it('空内容返回失败', () => {
    expect(xmlToJson('   ').ok).toBe(false)
  })

  it('往返：对象经 XML 再回到原对象', () => {
    const original = { name: 'Owen', ok: true, n: 42 }
    const xml = jsonToXml(original, { declaration: false })
    expect(xmlToJson(xml).json).toEqual(original)
  })
})

describe('parseJson', () => {
  it('合法 JSON 通过', () => {
    expect(parseJson('{"a":1}').ok).toBe(true)
  })

  it('非法 JSON 失败', () => {
    expect(parseJson('{oops}').ok).toBe(false)
  })
})
