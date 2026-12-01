export type DiffOpType = 'same' | 'added' | 'removed'

export interface DiffOp {
  type: DiffOpType
  leftLine: number
  rightLine: number
  text: string
}

export interface DiffResult {
  ops: DiffOp[]
  added: number
  removed: number
  truncated: boolean
}

/** 单次比较允许处理的最大行数，超出则截断以避免卡死页面 */
export const MAX_DIFF_LINES = 2000

function splitLines(text: string): string[] {
  if (text.length === 0) return []
  return text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n')
}

/**
 * 基于最长公共子序列（LCS）的行级 diff。
 * 采用带截断的 DP：当任一侧超过 MAX_DIFF_LINES 时仅取前 MAX_DIFF_LINES 行，
 * 并标记 truncated，避免大文本导致 O(n·m) 卡死。
 */
export function diffLines(leftText: string, rightText: string): DiffResult {
  let left = splitLines(leftText)
  let right = splitLines(rightText)
  let truncated = false

  if (left.length > MAX_DIFF_LINES || right.length > MAX_DIFF_LINES) {
    if (left.length > MAX_DIFF_LINES) left = left.slice(0, MAX_DIFF_LINES)
    if (right.length > MAX_DIFF_LINES) right = right.slice(0, MAX_DIFF_LINES)
    truncated = true
  }

  const n = left.length
  const m = right.length

  // 快速路径：完全相同
  if (n === 0 && m === 0) return { ops: [], added: 0, removed: 0, truncated }
  if (n === 0) {
    return {
      ops: right.map((text, index) => ({ type: 'added', leftLine: -1, rightLine: index + 1, text })),
      added: m,
      removed: 0,
      truncated,
    }
  }
  if (m === 0) {
    return {
      ops: left.map((text, index) => ({ type: 'removed', leftLine: index + 1, rightLine: -1, text })),
      added: 0,
      removed: n,
      truncated,
    }
  }

  // 构建 DP 表：dp[i][j] = left[i-1..] 与 right[j-1..] 的 LCS 长度
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      dp[i][j] = left[i] === right[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
    }
  }

  // 回溯生成操作序列
  const ops: DiffOp[] = []
  let i = 0
  let j = 0
  let added = 0
  let removed = 0

  while (i < n && j < m) {
    if (left[i] === right[j]) {
      ops.push({ type: 'same', leftLine: i + 1, rightLine: j + 1, text: left[i] })
      i += 1
      j += 1
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      ops.push({ type: 'removed', leftLine: i + 1, rightLine: -1, text: left[i] })
      i += 1
      removed += 1
    } else {
      ops.push({ type: 'added', leftLine: -1, rightLine: j + 1, text: right[j] })
      j += 1
      added += 1
    }
  }

  while (i < n) {
    ops.push({ type: 'removed', leftLine: i + 1, rightLine: -1, text: left[i] })
    i += 1
    removed += 1
  }

  while (j < m) {
    ops.push({ type: 'added', leftLine: -1, rightLine: j + 1, text: right[j] })
    j += 1
    added += 1
  }

  return { ops, added, removed, truncated }
}

export function countChanged(result: DiffResult): number {
  return result.added + result.removed
}
