import { describe, expect, it } from 'vitest'
import { countChanged, diffLines } from './diffUtils'

describe('行级 diff 纯函数', () => {
  it('完全相同的内容没有差异', () => {
    const result = diffLines('a\nb\nc', 'a\nb\nc')
    expect(result.ops).toEqual([
      { type: 'same', leftLine: 1, rightLine: 1, text: 'a' },
      { type: 'same', leftLine: 2, rightLine: 2, text: 'b' },
      { type: 'same', leftLine: 3, rightLine: 3, text: 'c' },
    ])
    expect(countChanged(result)).toBe(0)
  })

  it('空文本视为全部新增或删除', () => {
    expect(diffLines('', 'x\ny')).toEqual({
      ops: [
        { type: 'added', leftLine: -1, rightLine: 1, text: 'x' },
        { type: 'added', leftLine: -1, rightLine: 2, text: 'y' },
      ],
      added: 2,
      removed: 0,
      truncated: false,
    })
    expect(diffLines('x\ny', '').added).toBe(0)
    expect(diffLines('x\ny', '').removed).toBe(2)
  })

  it('能识别新增、删除与保持的行', () => {
    const result = diffLines('a\nb\nc', 'a\nc\nd')
    expect(result.added).toBe(1)
    expect(result.removed).toBe(1)
    const types = result.ops.map((op) => op.type)
    expect(types).toEqual(['same', 'removed', 'same', 'added'])
  })

  it('统计差异数量', () => {
    expect(countChanged(diffLines('a\nb', 'c\nd'))).toBe(4)
    expect(countChanged(diffLines('same', 'same'))).toBe(0)
  })

  it('处理空字符串输入', () => {
    expect(diffLines('', '').ops).toEqual([])
  })
})
