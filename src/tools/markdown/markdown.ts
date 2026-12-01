/**
 * 轻量 Markdown 渲染器：纯 TS 实现，无第三方依赖。
 * 支持标题、加粗/斜体/删除线、行内代码、链接、图片、引用、
 * 有序/无序列表、围栏代码块、表格、水平线与段落。
 * 所有用户内容先转义 HTML，避免原始 HTML 注入。
 */

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function safeUrl(url: string): string {
  const trimmed = url.trim()
  if (/^(javascript|vbscript|data):/i.test(trimmed)) return '#'
  return trimmed
}

/** 渲染行内 Markdown（先转义，再处理语法） */
function renderInline(text: string): string {
  let out = escapeHtml(text)

  // 行内代码
  out = out.replace(/`([^`]+)`/g, (_m, code: string) => `<code>${code}</code>`)
  // 图片
  out = out.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_m, alt: string, url: string) =>
    `<img src="${safeUrl(url)}" alt="${alt}" />`)
  // 链接
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label: string, url: string) =>
    `<a href="${safeUrl(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`)
  // 加粗
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  out = out.replace(/__([^_]+)__/g, '<strong>$1</strong>')
  // 斜体
  out = out.replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)/g, '$1<em>$2</em>')
  out = out.replace(/(^|[^_\w])_([^_\s][^_]*?)_(?!\w)/g, '$1<em>$2</em>')
  // 删除线
  out = out.replace(/~~([^~]+)~~/g, '<del>$1</del>')

  return out
}

function isTableDivider(line: string): boolean {
  return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/.test(line)
}

function splitTableRow(line: string): string[] {
  let row = line.trim()
  if (row.startsWith('|')) row = row.slice(1)
  if (row.endsWith('|')) row = row.slice(0, -1)
  return row.split('|').map((cell) => cell.trim())
}

/** 解析表格，返回闭合的 HTML；不是表格时返回 null */
function parseTable(lines: string[], start: number): { html: string; next: number } | null {
  const header = splitTableRow(lines[start])
  if (start + 1 >= lines.length || !isTableDivider(lines[start + 1])) return null

  let html = '<table><thead><tr>'
  header.forEach((cell) => { html += `<th>${renderInline(cell)}</th>` })
  html += '</tr></thead><tbody>'

  let index = start + 2
  while (index < lines.length && lines[index].includes('|') && lines[index].trim() !== '') {
    const cells = splitTableRow(lines[index])
    html += '<tr>'
    for (let i = 0; i < header.length; i += 1) {
      html += `<td>${renderInline(cells[i] ?? '')}</td>`
    }
    html += '</tr>'
    index += 1
  }

  html += '</tbody></table>'
  return { html, next: index }
}

export interface MarkdownRenderOptions {
  /** 行内 code / 代码块的 class，便于外部样式化 */
  codeClassName?: string
}

export function renderMarkdown(markdown: string, options: MarkdownRenderOptions = {}): string {
  const codeClass = options.codeClassName ? ` class="${options.codeClassName}"` : ''
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const html: string[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]

    // 空行
    if (line.trim() === '') {
      i += 1
      continue
    }

    // 围栏代码块
    const fence = line.match(/^(\s*)(`{3,}|~{3,})\s*(\S+)?\s*$/)
    if (fence) {
      const marker = fence[2]
      const language = fence[3] ?? ''
      const code: string[] = []
      i += 1
      while (i < lines.length && !lines[i].startsWith(marker)) {
        code.push(lines[i])
        i += 1
      }
      i += 1
      const langAttr = language ? ` data-lang="${language}"` : ''
      html.push(
        `<pre${codeClass}><code${langAttr}>${escapeHtml(code.join('\n'))}</code></pre>`,
      )
      continue
    }

    // 标题
    const heading = line.match(/^(#{1,6})\s+(.*)$/)
    if (heading) {
      const level = heading[1].length
      html.push(`<h${level}>${renderInline(heading[2].trim())}</h${level}>`)
      i += 1
      continue
    }

    // 水平线
    if (/^\s*(---+|\*\*\*+|___+)\s*$/.test(line)) {
      html.push('<hr />')
      i += 1
      continue
    }

    // 引用块
    if (/^\s*>/.test(line)) {
      const quote: string[] = []
      while (i < lines.length && /^\s*>/.test(lines[i])) {
        quote.push(lines[i].replace(/^\s*>\s?/, ''))
        i += 1
      }
      html.push(`<blockquote>${renderMarkdown(quote.join('\n'), options)}</blockquote>`)
      continue
    }

    // 表格
    const table = parseTable(lines, i)
    if (table) {
      html.push(table.html)
      i = table.next
      continue
    }

    // 无序列表
    if (/^\s*[-*+]\s+/.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(`<li>${renderInline(lines[i].replace(/^\s*[-*+]\s+/, ''))}</li>`)
        i += 1
      }
      html.push(`<ul>${items.join('')}</ul>`)
      continue
    }

    // 有序列表
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(`<li>${renderInline(lines[i].replace(/^\s*\d+\.\s+/, ''))}</li>`)
        i += 1
      }
      html.push(`<ol>${items.join('')}</ol>`)
      continue
    }

    // 段落：合并连续非空、非块级行
    const paragraph: string[] = [line]
    i += 1
    while (
      i < lines.length
      && lines[i].trim() !== ''
      && !/^(#{1,6})\s/.test(lines[i])
      && !/^\s*([-*+]\s+|\d+\.\s+|>|`{3}|~{3})/.test(lines[i])
      && !/^\s*(---+|\*\*\*+|___+)\s*$/.test(lines[i])
    ) {
      paragraph.push(lines[i])
      i += 1
    }
    html.push(`<p>${renderInline(paragraph.join('\n'))}</p>`)
  }

  return html.join('\n')
}
