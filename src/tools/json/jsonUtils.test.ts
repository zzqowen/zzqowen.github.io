import { describe, expect, it } from 'vitest'
import { formatPastedJson, formatJson, minifyJson, parseJsonError, sortJsonKeys, sortJsonValue, validateJson } from './jsonUtils'

describe('JSON 纯函数', () => {
  it('接受对象、数组及标量等有效 JSON', () => {
    const inputs = ['{"name":"Owen"}', '[1,2,3]', 'null', 'true', '42', '"文本"']

    for (const input of inputs) {
      expect(validateJson(input)).toEqual({ success: true })
    }
  })

  it('使用 2 个空格格式化 JSON', () => {
    expect(formatJson('{"name":"Owen","features":["格式化","校验"]}', 2)).toEqual({
      success: true,
      output: '{\n  "name": "Owen",\n  "features": [\n    "格式化",\n    "校验"\n  ]\n}',
    })
  })

  it('使用 4 个空格格式化 JSON', () => {
    expect(formatJson('{"user":{"active":true}}', 4)).toEqual({
      success: true,
      output: '{\n    "user": {\n        "active": true\n    }\n}',
    })
  })

  it('压缩 JSON 并保留字符串内部的空格', () => {
    expect(minifyJson('{\n  "message": "hello world",\n  "count": 2\n}')).toEqual({
      success: true,
      output: '{"message":"hello world","count":2}',
    })
  })

  it('按 Key 升序递归排序嵌套对象', () => {
    expect(sortJsonKeys('{"b":1,"a":{"d":2,"c":3}}', 2, 'asc')).toEqual({
      success: true,
      output: '{\n  "a": {\n    "c": 3,\n    "d": 2\n  },\n  "b": 1\n}',
    })
  })

  it('按 Key 降序排序并保留数组顺序', () => {
    expect(sortJsonKeys('[{"a":1,"b":2},{"x":1,"m":2}]', 2, 'desc')).toEqual({
      success: true,
      output: '[\n  {\n    "b": 2,\n    "a": 1\n  },\n  {\n    "x": 1,\n    "m": 2\n  }\n]',
    })
  })

  it('排序标量或数组根节点时原样输出', () => {
    expect(sortJsonKeys('"文本"')).toEqual({ success: true, output: '"文本"' })
    expect(sortJsonKeys('[3,1,2]')).toEqual({ success: true, output: '[\n  3,\n  1,\n  2\n]' })
  })

  it('忽略大小写排序且保留 Key 原有大小写', () => {
    expect(sortJsonKeys('{"B":1,"a":2,"C":3,"abd":4}', 2, 'asc')).toEqual({
      success: true,
      output: '{\n  "a": 2,\n  "abd": 4,\n  "B": 1,\n  "C": 3\n}',
    })
    expect(sortJsonKeys('{"B":1,"a":2,"C":3,"abd":4}', 2, 'desc')).toEqual({
      success: true,
      output: '{\n  "C": 3,\n  "B": 1,\n  "abd": 4,\n  "a": 2\n}',
    })
  })

  it('仅大小写不同的 Key 按原 Key 码位稳定排序', () => {
    expect(sortJsonKeys('{"key":1,"Key":2}', 2)).toEqual({
      success: true,
      output: '{\n  "Key": 2,\n  "key": 1\n}',
    })
  })

  it('sortJsonValue 返回排序后的新值且不修改入参', () => {
    const source = { b: { d: 1, c: 2 }, a: 1 }
    const sorted = sortJsonValue(source) as Record<string, unknown>

    expect(Object.keys(sorted)).toEqual(['a', 'b'])
    expect(Object.keys(sorted.b as Record<string, unknown>)).toEqual(['c', 'd'])
    expect(Object.keys(source)).toEqual(['b', 'a'])
  })

  it('排序保留字符串内部的空格和转义', () => {
    expect(sortJsonKeys('{"b":"hello world","a":"say \\"hi\\""}', 2)).toEqual({
      success: true,
      output: '{\n  "a": "say \\"hi\\"",\n  "b": "hello world"\n}',
    })
  })

  it('宽容模式支持被单引号包裹的 JSON', () => {
    const wrapped = `'{"name":"Owen","local":true}'`

    expect(formatJson(wrapped, 2, { tolerant: true })).toEqual({
      success: true,
      output: '{\n  "name": "Owen",\n  "local": true\n}',
    })
    expect(minifyJson(wrapped, { tolerant: true })).toEqual({
      success: true,
      output: '{"name":"Owen","local":true}',
    })
    expect(sortJsonKeys(wrapped, 2, 'asc', { tolerant: true })).toEqual({
      success: true,
      output: '{\n  "local": true,\n  "name": "Owen"\n}',
    })
  })

  it('宽容模式支持多行及首尾带空白的单引号包裹 JSON', () => {
    expect(formatJson(`  '{\n  "a": 1,\n  "b": 2\n}'  `, 2, { tolerant: true })).toEqual({
      success: true,
      output: '{\n  "a": 1,\n  "b": 2\n}',
    })
  })

  it('默认严格模式下单引号包裹的 JSON 报错', () => {
    expect(formatJson(`'{"a":1}'`).success).toBe(false)
    expect(minifyJson(`'{"a":1}'`).success).toBe(false)
  })

  it('宽容模式下校验仍保持严格', () => {
    expect(validateJson(`'{"a":1}'`).success).toBe(false)
  })

  it('宽容模式下内部语法错误定位准确（与原始输入位置一致）', () => {
    const result = formatJson(`'{"a":1,}'`, 2, { tolerant: true })

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toMatchObject({ kind: 'syntax', position: 8, line: 1, column: 9 })
    }
  })

  it('宽容模式解开双重编码的 JSON 字符串（外层双引号 + \\" 转义）', () => {
    const wrapped = '"{\\"scanNo\\":\\"9841813414894\\"}"'
    const expected = '{\n  "scanNo": "9841813414894"\n}'

    expect(formatJson(wrapped, 2, { tolerant: true })).toEqual({ success: true, output: expected })
    expect(minifyJson(wrapped, { tolerant: true })).toEqual({
      success: true,
      output: '{"scanNo":"9841813414894"}',
    })
    expect(sortJsonKeys(wrapped, 2, 'asc', { tolerant: true })).toEqual({ success: true, output: expected })
  })

  it('宽容模式还原 \\" 转义引号（无外层引号）', () => {
    const escaped = '{\\"scanNo\\":\\"9841813414894\\"}'

    expect(formatJson(escaped, 2, { tolerant: true })).toEqual({
      success: true,
      output: '{\n  "scanNo": "9841813414894"\n}',
    })
    expect(sortJsonKeys(escaped, 2, 'asc', { tolerant: true }).success).toBe(true)
  })

  it('宽容模式支持单引号包裹且内部转义的 JSON', () => {
    const input = '\'' + '{\\"a\\":2,\\"b\\":1}' + '\''

    expect(formatJson(input, 2, { tolerant: true })).toEqual({
      success: true,
      output: '{\n  "a": 2,\n  "b": 1\n}',
    })
  })

  it('宽容模式还原 \\\\ 转义但不破坏字符串内的合法转义', () => {
    // 正常 JSON 中的 \n 是合法转义，宽容模式不应二次处理。
    expect(formatJson('{"msg":"a\\nb"}', 2, { tolerant: true })).toEqual({
      success: true,
      output: '{\n  "msg": "a\\nb"\n}',
    })
    // 外层转义的 \\ 还原为单个反斜杠后再解析。
    expect(formatJson('{\\"path\\":\\"C:\\\\\\\\dir\\"}', 2, { tolerant: true })).toEqual({
      success: true,
      output: '{\n  "path": "C:\\\\dir"\n}',
    })
  })

  it('宽容模式下普通字符串根节点保持为字符串', () => {
    expect(formatJson('"文本"', 2, { tolerant: true })).toEqual({ success: true, output: '"文本"' })
  })

  it('严格模式下带 \\" 转义残留的 JSON 报错', () => {
    expect(formatJson('{\\"scanNo\\":\\"123\\"}').success).toBe(false)
  })

  it('宽容模式修复失败时仍按原始输入报语法错误', () => {
    const result = formatJson('{\\"scanNo\\":}', 2, { tolerant: true })

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.kind).toBe('syntax')
    }
  })

  it.each([
    ['格式化', () => formatJson(' \n\t ')],
    ['压缩', () => minifyJson(' \n\t ')],
    ['排序', () => sortJsonKeys(' \n\t ')],
    ['校验', () => validateJson(' \n\t ')],
  ])('%s时空白输入会返回明确提示', (_name, run) => {
    expect(run()).toEqual({
      success: false,
      error: { kind: 'empty', message: '请输入需要处理的 JSON 内容。' },
    })
  })

  it('从实际 V8 解析错误中提取 position 并计算行列', () => {
    const result = formatJson('{"a":1,}')

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error).toMatchObject({
        kind: 'syntax',
        position: 7,
        line: 1,
        column: 8,
      })
      expect(result.error.message).not.toContain('Unexpected')
    }
  })

  it('按 CRLF 换行准确计算多行错误的行列', () => {
    const input = '{\r\n  "name": "Owen",\r\n  "active": true,\r\n}'
    const position = input.indexOf('}')
    const error = new SyntaxError(`Unexpected token } in JSON at position ${position}`)

    expect(parseJsonError(input, error)).toMatchObject({
      kind: 'syntax',
      position,
      line: 4,
      column: 1,
    })
  })

  it('将文件末尾的 position 换算为最后一行的列', () => {
    const input = '{\n  "a": 1,\n'
    const error = new SyntaxError(`Unexpected end of JSON input at position ${input.length}`)

    expect(parseJsonError(input, error)).toMatchObject({
      line: 3,
      column: 1,
      position: input.length,
    })
  })

  it('无法提取 position 时使用语法扫描定位行列', () => {
    const input = '{\n  "broken": ,\n  "ok": true\n}'
    const result = parseJsonError(input, new SyntaxError("Unexpected token ',', input is not valid JSON"))

    expect(result.kind).toBe('syntax')
    expect(result.message).toContain('请检查')
    expect(result.position).toBe(input.indexOf(','))
    expect(result.line).toBe(2)
    expect(result.column).toBe(13)
  })

  it('粘贴有效 JSON 时返回两空格格式化的内容', () => {
    expect(formatPastedJson('{"a":1,"b":[1,2]}')).toBe('{\n  "a": 1,\n  "b": [\n    1,\n    2\n  ]\n}')
    expect(formatPastedJson('  [1,2]  ')).toBe('[\n  1,\n  2\n]')
  })

  it('粘贴时自动修复转义残留与双重编码的 JSON', () => {
    expect(formatPastedJson('{\\"scanNo\\":\\"123\\"}')).toBe('{\n  "scanNo": "123"\n}')
    expect(formatPastedJson('"{\\"a\\":1}"')).toBe('{\n  "a": 1\n}')
  })

  it('粘贴非 JSON 或无效 JSON 时不处理', () => {
    expect(formatPastedJson('hello')).toBeNull()
    expect(formatPastedJson('{broken')).toBeNull()
    expect(formatPastedJson('   ')).toBeNull()
  })
})
