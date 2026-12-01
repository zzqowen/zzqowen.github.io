import { describe, expect, it } from 'vitest'
import { renderMarkdown } from './markdown'

describe('轻量 Markdown 渲染器', () => {
  it('渲染标题、段落与加粗/斜体/行内代码', () => {
    const html = renderMarkdown('# 标题\n\n这是 **加粗** *斜体* 和 `code`')
    expect(html).toContain('<h1>标题</h1>')
    expect(html).toContain('<strong>加粗</strong>')
    expect(html).toContain('<em>斜体</em>')
    expect(html).toContain('<code>code</code>')
  })

  it('渲染围栏代码块并转义内容', () => {
    const html = renderMarkdown('```js\nconst a = 1 < 2\n```')
    expect(html).toContain('<pre')
    expect(html).toContain('const a = 1 &lt; 2')
  })

  it('渲染无序与有序列表', () => {
    const html = renderMarkdown('- a\n- b\n\n1. x\n2. y')
    expect(html).toContain('<ul><li>a</li><li>b</li></ul>')
    expect(html).toContain('<ol><li>x</li><li>y</li></ol>')
  })

  it('渲染表格', () => {
    const html = renderMarkdown('| a | b |\n| --- | --- |\n| 1 | 2 |')
    expect(html).toContain('<table>')
    expect(html).toContain('<th>a</th>')
    expect(html).toContain('<td>1</td>')
  })

  it('渲染引用块', () => {
    const html = renderMarkdown('> 引用内容')
    expect(html).toContain('<blockquote><p>引用内容</p></blockquote>')
  })

  it('渲染链接并过滤危险协议', () => {
    const html = renderMarkdown('[点我](https://example.com)')
    expect(html).toContain('href="https://example.com"')
    expect(renderMarkdown('[点我](javascript:alert(1))')).toContain('href="#"')
  })

  it('转义原始 HTML 防止注入', () => {
    expect(renderMarkdown('<script>alert(1)</script>')).toContain('&lt;script&gt;')
  })
})
