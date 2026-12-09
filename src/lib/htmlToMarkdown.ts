export type HtmlToMarkdownErrorCode =
  | 'EMPTY_INPUT'
  | 'EMPTY_TAG'
  | 'EMPTY_CONTENT'
  | 'INVALID_TAG_NAME'
  | 'UNCLOSED_TAG_BRACKET'
  | 'UNCLOSED_ATTRIBUTE_QUOTE'
  | 'UNCLOSED_COMMENT'
  | 'UNCLOSED_TAG'
  | 'MISMATCHED_TAG'
  | 'UNEXPECTED_CLOSING_TAG'

export interface HtmlToMarkdownErrorInfo {
  code: HtmlToMarkdownErrorCode
  message: string
  line: number
  column: number
  tag?: string
  expectedTag?: string
  snippet?: string
}

export interface HtmlToMarkdownStats {
  headings: number
  links: number
  images: number
  tables: number
  codeBlocks: number
  listItems: number
}

export interface HtmlToMarkdownOptions {
  bulletMarker?: '-' | '*'
  codeFence?: '```' | '~~~'
  headingStyle?: 'atx'
}

export interface HtmlToMarkdownResult {
  markdown: string
  error: HtmlToMarkdownErrorInfo | null
  stats: HtmlToMarkdownStats | null
}

export interface HtmlSample {
  id: string
  html: string
}

export const HTML_SAMPLES: HtmlSample[] = [
  {
    id: 'article',
    html: `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <title>Ignored Head Title</title>
  <style>
    body { font-family: sans-serif; color: #222; }
  </style>
  <script>console.log('ignored script');</script>
</head>
<body>
  <h1 style="color: #2563eb;">DevToolBox 开发者指南</h1>
  <p style="line-height: 1.6;">
    这是一个纯前端 <strong>HTML 转 Markdown</strong> 示例，支持 <em>斜体</em>、<s>删除线</s> 与
    <code>inlineCode()</code> 行内代码。
  </p>

  <h2>核心特性</h2>
  <ul>
    <li>零后端依赖，全部在浏览器本地完成</li>
    <li>支持嵌套列表：
      <ol>
        <li>有序子项 A：自动缩进对齐</li>
        <li>有序子项 B：支持 <a href="https://zapbits.xyz/tools/" title="DevToolBox">外部链接</a></li>
      </ol>
    </li>
    <li>自动忽略 <code>&lt;script&gt;</code>、<code>&lt;style&gt;</code> 与行内样式</li>
  </ul>

  <blockquote>
    <p>好的工具应当简洁、快速且保护隐私。</p>
  </blockquote>

  <h3>代码示例</h3>
  <pre><code class="language-typescript">interface ToolResult {
  markdown: string;
  ok: boolean;
}

export function greet(name: string): string {
  return \`Hello, \${name}!\`;
}</code></pre>
  <hr />
  <p>更多内容请访问 <a href="https://github.com">GitHub</a>。</p>
</body>
</html>`,
  },
  {
    id: 'table',
    html: `<article>
  <h1>版本发布与组件对比</h1>
  <p>下表总结了各模块的功能支持情况与配图预览：</p>
  <table>
    <thead>
      <tr>
        <th align="left">模块名称</th>
        <th align="center">状态</th>
        <th align="right">覆盖率</th>
        <th>说明</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>HTML 解析器</strong></td>
        <td align="center">已上线</td>
        <td align="right">100%</td>
        <td>支持 <code>h1-h6</code>、表格与嵌套列表</td>
      </tr>
      <tr>
        <td><strong>样式过滤</strong></td>
        <td align="center">已上线</td>
        <td align="right">98%</td>
        <td>自动剔除 <code>script</code> / <code>style</code> / <code>style=""</code></td>
      </tr>
      <tr>
        <td><strong>错误定位</strong></td>
        <td align="center">已上线</td>
        <td align="right">100%</td>
        <td>精准提示未闭合或错配标签行号</td>
      </tr>
    </tbody>
  </table>

  <h2>架构示意图</h2>
  <p>
    <img src="https://zapbits.xyz/assets/architecture.png" alt="HTML to Markdown 转换流程" title="转换架构图" />
  </p>
  <hr>
  <p><em>提示：可直接拖拽或导入本地 <code>.html</code> 文件进行转换。</em></p>
</article>`,
  },
]

const VOID_TAGS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
])

const IGNORED_TAGS = new Set([
  'script',
  'style',
  'noscript',
  'template',
  'head',
  'svg',
])

const BLOCK_TAGS = new Set([
  'address',
  'article',
  'aside',
  'blockquote',
  'body',
  'caption',
  'dd',
  'details',
  'dialog',
  'div',
  'dl',
  'dt',
  'fieldset',
  'figcaption',
  'figure',
  'footer',
  'form',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'header',
  'hgroup',
  'hr',
  'html',
  'li',
  'main',
  'nav',
  'ol',
  'p',
  'pre',
  'section',
  'summary',
  'table',
  'tbody',
  'td',
  'tfoot',
  'th',
  'thead',
  'tr',
  'ul',
])

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  mdash: '—',
  ndash: '–',
  hellip: '…',
  copy: '©',
  reg: '®',
  trade: '™',
  laquo: '«',
  raquo: '»',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  times: '×',
  divide: '÷',
  plusmn: '±',
  bull: '•',
  middot: '·',
}

interface TextNode {
  type: 'text'
  text: string
}

interface ElementNode {
  type: 'element'
  tag: string
  attrs: Record<string, string>
  children: HtmlNode[]
  line: number
  column: number
}

type HtmlNode = TextNode | ElementNode

export function decodeHtmlEntities(str: string): string {
  return str.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z][a-zA-Z0-9]+);/g, (full, entity: string) => {
    if (entity.startsWith('#x') || entity.startsWith('#X')) {
      const cp = Number.parseInt(entity.slice(2), 16)
      if (Number.isFinite(cp) && cp >= 0 && cp <= 0x10ffff) {
        try {
          return String.fromCodePoint(cp)
        } catch {
          return full
        }
      }
      return full
    }
    if (entity.startsWith('#')) {
      const cp = Number.parseInt(entity.slice(1), 10)
      if (Number.isFinite(cp) && cp >= 0 && cp <= 0x10ffff) {
        try {
          return String.fromCodePoint(cp)
        } catch {
          return full
        }
      }
      return full
    }
    const named = NAMED_ENTITIES[entity]
    if (named !== undefined) return named
    const lowerNamed = NAMED_ENTITIES[entity.toLowerCase()]
    return lowerNamed !== undefined ? lowerNamed : full
  })
}

function buildLineStarts(text: string): number[] {
  const starts = [0]
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '\n') starts.push(i + 1)
  }
  return starts
}

function getLineCol(lineStarts: number[], index: number): { line: number; column: number } {
  let lo = 0
  let hi = lineStarts.length - 1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    if (lineStarts[mid] <= index) {
      lo = mid + 1
    } else {
      hi = mid - 1
    }
  }
  const lineIdx = Math.max(0, hi)
  return {
    line: lineIdx + 1,
    column: index - lineStarts[lineIdx] + 1,
  }
}

function buildSnippet(lines: string[], line: number, column: number): string {
  const raw = lines[line - 1] ?? ''
  const maxLen = 120
  const start = Math.max(0, column - 40)
  const slice = raw.slice(start, start + maxLen)
  const caretOffset = Math.max(0, column - 1 - start)
  const prefix = start > 0 ? '...' : ''
  const suffix = start + maxLen < raw.length ? '...' : ''
  return `${prefix}${slice}${suffix}\n${' '.repeat(prefix.length + caretOffset)}^`
}

function makeError(
  lines: string[],
  code: HtmlToMarkdownErrorCode,
  message: string,
  line: number,
  column: number,
  extra?: { tag?: string; expectedTag?: string }
): HtmlToMarkdownErrorInfo {
  return {
    code,
    message,
    line,
    column,
    ...extra,
    snippet: buildSnippet(lines, line, column),
  }
}

function parseHtml(source: string): { root: ElementNode | null; error: HtmlToMarkdownErrorInfo | null } {
  const normalized = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const lines = normalized.split('\n')
  const lineStarts = buildLineStarts(normalized)

  const root: ElementNode = {
    type: 'element',
    tag: '__root__',
    attrs: {},
    children: [],
    line: 1,
    column: 1,
  }
  const stack: ElementNode[] = [root]
  const len = normalized.length
  let i = 0

  while (i < len) {
    const lt = normalized.indexOf('<', i)
    if (lt === -1) {
      const text = normalized.slice(i)
      if (text) {
        stack[stack.length - 1].children.push({ type: 'text', text })
      }
      break
    }

    if (lt > i) {
      stack[stack.length - 1].children.push({
        type: 'text',
        text: normalized.slice(i, lt),
      })
    }

    const pos = getLineCol(lineStarts, lt)

    // Comment <!-- ... -->
    if (normalized.startsWith('<!--', lt)) {
      const endComment = normalized.indexOf('-->', lt + 4)
      if (endComment === -1) {
        return {
          root: null,
          error: makeError(
            lines,
            'UNCLOSED_COMMENT',
            `第 ${pos.line} 行、第 ${pos.column} 列的 HTML 注释 <!-- 未闭合`,
            pos.line,
            pos.column
          ),
        }
      }
      i = endComment + 3
      continue
    }

    // DOCTYPE or processing instruction <? ... >
    if (normalized[lt + 1] === '!' || normalized[lt + 1] === '?') {
      const gt = normalized.indexOf('>', lt + 2)
      if (gt === -1) {
        return {
          root: null,
          error: makeError(
            lines,
            'UNCLOSED_TAG_BRACKET',
            `第 ${pos.line} 行、第 ${pos.column} 列的声明标签缺少闭合符号 >`,
            pos.line,
            pos.column
          ),
        }
      }
      i = gt + 1
      continue
    }

    // Closing tag </...>
    if (normalized[lt + 1] === '/') {
      let j = lt + 2
      while (j < len && /\s/.test(normalized[j])) j++
      const nameStart = j
      while (j < len && !/[\s>]/.test(normalized[j])) j++
      const rawName = normalized.slice(nameStart, j)

      if (!rawName) {
        return {
          root: null,
          error: makeError(
            lines,
            'EMPTY_TAG',
            `第 ${pos.line} 行、第 ${pos.column} 列存在空闭合标签 </>`,
            pos.line,
            pos.column
          ),
        }
      }

      if (!/^[a-zA-Z][a-zA-Z0-9:-]*$/.test(rawName)) {
        return {
          root: null,
          error: makeError(
            lines,
            'INVALID_TAG_NAME',
            `第 ${pos.line} 行、第 ${pos.column} 列的闭合标签名 "${rawName}" 不合法`,
            pos.line,
            pos.column,
            { tag: rawName }
          ),
        }
      }

      while (j < len && /\s/.test(normalized[j])) j++
      if (j >= len || normalized[j] !== '>') {
        return {
          root: null,
          error: makeError(
            lines,
            'UNCLOSED_TAG_BRACKET',
            `第 ${pos.line} 行、第 ${pos.column} 列的闭合标签 </${rawName}> 缺少 >`,
            pos.line,
            pos.column,
            { tag: rawName.toLowerCase() }
          ),
        }
      }

      const tagLower = rawName.toLowerCase()
      if (stack.length <= 1) {
        return {
          root: null,
          error: makeError(
            lines,
            'UNEXPECTED_CLOSING_TAG',
            `第 ${pos.line} 行、第 ${pos.column} 列出现多余的闭合标签 </${tagLower}>，没有对应的开始标签`,
            pos.line,
            pos.column,
            { tag: tagLower }
          ),
        }
      }

      const top = stack[stack.length - 1]
      if (top.tag !== tagLower) {
        return {
          root: null,
          error: makeError(
            lines,
            'MISMATCHED_TAG',
            `第 ${pos.line} 行、第 ${pos.column} 列标签不匹配：预期 </${top.tag}>（开启于第 ${top.line} 行），实际遇到 </${tagLower}>`,
            pos.line,
            pos.column,
            { tag: tagLower, expectedTag: top.tag }
          ),
        }
      }

      stack.pop()
      i = j + 1
      continue
    }

    // Opening tag <...>
    let j = lt + 1
    while (j < len && /\s/.test(normalized[j])) j++
    if (j >= len) {
      return {
        root: null,
        error: makeError(
          lines,
          'UNCLOSED_TAG_BRACKET',
          `第 ${pos.line} 行、第 ${pos.column} 列的 < 标签未闭合`,
          pos.line,
          pos.column
        ),
      }
    }

    if (normalized[j] === '>' || normalized.startsWith('/>', j)) {
      return {
        root: null,
        error: makeError(
          lines,
          'EMPTY_TAG',
          `第 ${pos.line} 行、第 ${pos.column} 列存在空标签 <>，缺少标签名`,
          pos.line,
          pos.column
        ),
      }
    }

    const nameStart = j
    while (j < len && !/[\s/>]/.test(normalized[j])) j++
    const rawName = normalized.slice(nameStart, j)
    if (!/^[a-zA-Z][a-zA-Z0-9:-]*$/.test(rawName)) {
      return {
        root: null,
        error: makeError(
          lines,
          'INVALID_TAG_NAME',
          `第 ${pos.line} 行、第 ${pos.column} 列的标签名 "${rawName}" 不合法`,
          pos.line,
          pos.column,
          { tag: rawName }
        ),
      }
    }

    const tagLower = rawName.toLowerCase()
    const attrs: Record<string, string> = {}
    let selfClosing = false

    while (j < len) {
      while (j < len && /\s/.test(normalized[j])) j++
      if (j >= len) {
        return {
          root: null,
          error: makeError(
            lines,
            'UNCLOSED_TAG_BRACKET',
            `第 ${pos.line} 行、第 ${pos.column} 列的标签 <${tagLower}> 缺少闭合符号 >`,
            pos.line,
            pos.column,
            { tag: tagLower }
          ),
        }
      }

      if (normalized[j] === '>') {
        j++
        break
      }

      if (normalized.startsWith('/>', j)) {
        selfClosing = true
        j += 2
        break
      }

      const attrStart = j
      while (j < len && !/[\s=/>"']/.test(normalized[j])) j++
      const attrName = normalized.slice(attrStart, j).toLowerCase()

      if (!attrName) {
        const badPos = getLineCol(lineStarts, j)
        return {
          root: null,
          error: makeError(
            lines,
            'UNCLOSED_TAG_BRACKET',
            `第 ${badPos.line} 行、第 ${badPos.column} 列的标签 <${tagLower}> 属性语法错误`,
            badPos.line,
            badPos.column,
            { tag: tagLower }
          ),
        }
      }

      while (j < len && /\s/.test(normalized[j])) j++
      let attrValue = ''
      if (j < len && normalized[j] === '=') {
        j++
        while (j < len && /\s/.test(normalized[j])) j++
        if (j >= len) {
          return {
            root: null,
            error: makeError(
              lines,
              'UNCLOSED_TAG_BRACKET',
              `第 ${pos.line} 行、第 ${pos.column} 列的标签 <${tagLower}> 属性缺少值`,
              pos.line,
              pos.column,
              { tag: tagLower }
            ),
          }
        }
        const quote = normalized[j]
        if (quote === '"' || quote === "'") {
          const quotePos = getLineCol(lineStarts, j)
          j++
          const valStart = j
          const closeQuote = normalized.indexOf(quote, j)
          if (closeQuote === -1) {
            return {
              root: null,
              error: makeError(
                lines,
                'UNCLOSED_ATTRIBUTE_QUOTE',
                `第 ${quotePos.line} 行、第 ${quotePos.column} 列的属性 ${attrName} 引号未闭合`,
                quotePos.line,
                quotePos.column,
                { tag: tagLower }
              ),
            }
          }
          attrValue = normalized.slice(valStart, closeQuote)
          j = closeQuote + 1
        } else {
          const valStart = j
          while (j < len && !/[\s>]/.test(normalized[j])) {
            if (normalized.startsWith('/>', j)) break
            j++
          }
          attrValue = normalized.slice(valStart, j)
        }
      }
      attrs[attrName] = decodeHtmlEntities(attrValue)
    }

    // Raw text elements: script / style
    if ((tagLower === 'script' || tagLower === 'style') && !selfClosing) {
      const rest = normalized.slice(j)
      const closeRe = new RegExp(`</${tagLower}\\s*>`, 'i')
      const match = closeRe.exec(rest)
      if (!match) {
        return {
          root: null,
          error: makeError(
            lines,
            'UNCLOSED_TAG',
            `第 ${pos.line} 行、第 ${pos.column} 列的 <${tagLower}> 标签未闭合`,
            pos.line,
            pos.column,
            { tag: tagLower }
          ),
        }
      }
      const el: ElementNode = {
        type: 'element',
        tag: tagLower,
        attrs,
        children: [],
        line: pos.line,
        column: pos.column,
      }
      stack[stack.length - 1].children.push(el)
      i = j + match.index + match[0].length
      continue
    }

    const node: ElementNode = {
      type: 'element',
      tag: tagLower,
      attrs,
      children: [],
      line: pos.line,
      column: pos.column,
    }
    stack[stack.length - 1].children.push(node)

    if (!selfClosing && !VOID_TAGS.has(tagLower)) {
      stack.push(node)
    }
    i = j
  }

  if (stack.length > 1) {
    const unclosed = stack[stack.length - 1]
    return {
      root: null,
      error: makeError(
        lines,
        'UNCLOSED_TAG',
        `第 ${unclosed.line} 行、第 ${unclosed.column} 列的 <${unclosed.tag}> 标签未闭合`,
        unclosed.line,
        unclosed.column,
        { tag: unclosed.tag }
      ),
    }
  }

  return { root, error: null }
}

function createEmptyStats(): HtmlToMarkdownStats {
  return {
    headings: 0,
    links: 0,
    images: 0,
    tables: 0,
    codeBlocks: 0,
    listItems: 0,
  }
}

function collapseInlineWhitespace(text: string): string {
  return decodeHtmlEntities(text).replace(/[ \t\n]+/g, ' ')
}

function extractPreText(nodes: HtmlNode[]): string {
  let out = ''
  for (const node of nodes) {
    if (node.type === 'text') {
      out += decodeHtmlEntities(node.text)
    } else if (!IGNORED_TAGS.has(node.tag)) {
      if (node.tag === 'br') {
        out += '\n'
      } else {
        out += extractPreText(node.children)
      }
    }
  }
  return out
}

function detectCodeLanguage(preNode: ElementNode, codeNode: ElementNode | null): string {
  const candidates = [
    codeNode?.attrs['data-lang'],
    codeNode?.attrs['data-language'],
    codeNode?.attrs['class'],
    preNode.attrs['data-lang'],
    preNode.attrs['data-language'],
    preNode.attrs['class'],
  ]
  for (const cand of candidates) {
    if (!cand) continue
    const match = cand.match(/(?:^|\s)(?:language-|lang-)([a-zA-Z0-9_+#.-]+)/i)
    if (match) return match[1]
    if (!cand.includes(' ') && /^[a-zA-Z0-9_+#.-]+$/.test(cand) && (cand === codeNode?.attrs['data-lang'] || cand === codeNode?.attrs['data-language'] || cand === preNode.attrs['data-lang'] || cand === preNode.attrs['data-language'])) {
      return cand
    }
  }
  return ''
}

function findSingleCodeChild(preNode: ElementNode): ElementNode | null {
  const meaningful = preNode.children.filter(
    c => !(c.type === 'text' && c.text.trim() === '')
  )
  if (meaningful.length === 1 && meaningful[0].type === 'element' && meaningful[0].tag === 'code') {
    return meaningful[0]
  }
  return null
}

function wrapInlineCode(text: string): string {
  const clean = decodeHtmlEntities(text).replace(/\n+/g, ' ')
  if (!clean) return ''
  let maxTicks = 0
  const matches = clean.match(/`+/g)
  if (matches) {
    for (const m of matches) {
      if (m.length > maxTicks) maxTicks = m.length
    }
  }
  const fence = '`'.repeat(maxTicks + 1)
  const needsPad = clean.startsWith('`') || clean.endsWith('`')
  return needsPad ? `${fence} ${clean} ${fence}` : `${fence}${clean}${fence}`
}

function wrapEmphasis(inner: string, marker: string): string {
  if (!inner.trim()) return ''
  const leading = inner.match(/^\s+/)?.[0] ?? ''
  const trailing = inner.match(/\s+$/)?.[0] ?? ''
  const core = inner.trim()
  return `${leading}${marker}${core}${marker}${trailing}`
}

function trimInlineEdges(text: string): string {
  return text
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/^[ \t]+|[ \t]+$/g, '')
    .replace(/ {2,}(?!\n)/g, ' ')
}

function renderInlineNodes(
  nodes: HtmlNode[],
  stats: HtmlToMarkdownStats,
  options: Required<HtmlToMarkdownOptions>
): string {
  let out = ''
  for (const node of nodes) {
    if (node.type === 'text') {
      out += collapseInlineWhitespace(node.text)
      continue
    }

    const { tag, attrs, children } = node
    if (IGNORED_TAGS.has(tag)) continue

    switch (tag) {
      case 'br':
        out = out.replace(/[ \t]+$/, '') + '  \n'
        break
      case 'strong':
      case 'b': {
        const inner = renderInlineNodes(children, stats, options)
        out += wrapEmphasis(inner, '**')
        break
      }
      case 'em':
      case 'i': {
        const inner = renderInlineNodes(children, stats, options)
        out += wrapEmphasis(inner, '*')
        break
      }
      case 'del':
      case 's':
      case 'strike': {
        const inner = renderInlineNodes(children, stats, options)
        out += wrapEmphasis(inner, '~~')
        break
      }
      case 'code':
      case 'kbd':
      case 'samp': {
        const raw = extractPreText(children)
        out += wrapInlineCode(raw)
        break
      }
      case 'a': {
        const href = (attrs.href ?? '').trim()
        const title = (attrs.title ?? '').trim()
        const inner = trimInlineEdges(renderInlineNodes(children, stats, options))
        if (!href) {
          out += inner
        } else {
          stats.links++
          const label = inner || href
          const titlePart = title ? ` "${title.replace(/"/g, '\\"')}"` : ''
          out += `[${label}](${href}${titlePart})`
        }
        break
      }
      case 'img': {
        const src = (attrs.src ?? '').trim()
        const alt = (attrs.alt ?? '').replace(/\s+/g, ' ').trim()
        const title = (attrs.title ?? '').trim()
        if (src) {
          stats.images++
          const titlePart = title ? ` "${title.replace(/"/g, '\\"')}"` : ''
          out += `![${alt}](${src}${titlePart})`
        } else if (alt) {
          out += alt
        }
        break
      }
      default:
        out += renderInlineNodes(children, stats, options)
        break
    }
  }
  return out
}

function collectTableRows(node: ElementNode): ElementNode[] {
  const rows: ElementNode[] = []
  for (const child of node.children) {
    if (child.type !== 'element') continue
    if (child.tag === 'tr') {
      rows.push(child)
    } else if (child.tag === 'thead' || child.tag === 'tbody' || child.tag === 'tfoot') {
      rows.push(...collectTableRows(child))
    }
  }
  return rows
}

function renderTable(
  tableNode: ElementNode,
  stats: HtmlToMarkdownStats,
  options: Required<HtmlToMarkdownOptions>
): string {
  const trList = collectTableRows(tableNode)
  if (trList.length === 0) return ''

  const parsedRows: Array<{ cells: string[]; aligns: string[] }> = []
  for (const tr of trList) {
    const cells: string[] = []
    const aligns: string[] = []
    for (const cellNode of tr.children) {
      if (cellNode.type !== 'element') continue
      if (cellNode.tag !== 'th' && cellNode.tag !== 'td') continue
      const inline = trimInlineEdges(renderInlineNodes(cellNode.children, stats, options))
        .replace(/  \n/g, '<br>')
        .replace(/\n+/g, ' ')
        .replace(/\|/g, '\\|')
        .trim()
      cells.push(inline)
      const align = (cellNode.attrs.align ?? '').trim().toLowerCase()
      if (align === 'center') aligns.push(':---:')
      else if (align === 'right') aligns.push('---:')
      else if (align === 'left') aligns.push(':---')
      else aligns.push('---')
    }
    if (cells.length > 0) {
      parsedRows.push({ cells, aligns })
    }
  }

  if (parsedRows.length === 0) return ''

  const colCount = Math.max(...parsedRows.map(r => r.cells.length))
  if (colCount === 0) return ''

  stats.tables++

  const padRow = (cells: string[]) => {
    const padded = [...cells]
    while (padded.length < colCount) padded.push('')
    return `| ${padded.join(' | ')} |`
  }

  const header = parsedRows[0]
  const separator: string[] = []
  for (let c = 0; c < colCount; c++) {
    separator.push(header.aligns[c] ?? '---')
  }

  const lines = [padRow(header.cells), `| ${separator.join(' | ')} |`]
  for (let r = 1; r < parsedRows.length; r++) {
    lines.push(padRow(parsedRows[r].cells))
  }

  return lines.join('\n')
}

function renderList(
  listNode: ElementNode,
  indent: string,
  stats: HtmlToMarkdownStats,
  options: Required<HtmlToMarkdownOptions>
): string {
  const isOrdered = listNode.tag === 'ol'
  const parsedStart = Number.parseInt(listNode.attrs.start ?? '1', 10)
  let index = Number.isFinite(parsedStart) ? parsedStart : 1
  const itemLines: string[] = []

  for (const child of listNode.children) {
    if (child.type !== 'element' || child.tag !== 'li') continue
    stats.listItems++

    const marker = isOrdered ? `${index++}. ` : `${options.bulletMarker} `
    const childIndent = indent + ' '.repeat(marker.length)

    // Separate inline/paragraph content from nested block content (like nested ul/ol/blockquote/pre)
    const leadingInline: HtmlNode[] = []
    const nestedBlocks: ElementNode[] = []

    for (const liChild of child.children) {
      if (
        liChild.type === 'element' &&
        (liChild.tag === 'ul' ||
          liChild.tag === 'ol' ||
          liChild.tag === 'blockquote' ||
          liChild.tag === 'pre' ||
          liChild.tag === 'table')
      ) {
        nestedBlocks.push(liChild)
      } else if (liChild.type === 'element' && liChild.tag === 'p' && nestedBlocks.length === 0 && leadingInline.length === 0) {
        leadingInline.push(...liChild.children)
      } else if (liChild.type === 'element' && BLOCK_TAGS.has(liChild.tag)) {
        nestedBlocks.push(liChild)
      } else {
        leadingInline.push(liChild)
      }
    }

    const headText = trimInlineEdges(renderInlineNodes(leadingInline, stats, options))
      .replace(/\n/g, `\n${childIndent}`)
    let line = `${indent}${marker}${headText}`

    for (const nested of nestedBlocks) {
      if (nested.tag === 'ul' || nested.tag === 'ol') {
        const subList = renderList(nested, childIndent, stats, options)
        if (subList) {
          line += `\n${subList}`
        }
      } else {
        const blockText = renderElementBlock(nested, stats, options)
        if (blockText) {
          const indentedBlock = blockText
            .split('\n')
            .map(l => (l ? `${childIndent}${l}` : ''))
            .join('\n')
          line += headText ? `\n\n${indentedBlock}` : indentedBlock
        }
      }
    }

    itemLines.push(line)
  }

  return itemLines.join('\n')
}

function renderCodeBlock(
  preNode: ElementNode,
  stats: HtmlToMarkdownStats,
  options: Required<HtmlToMarkdownOptions>
): string {
  const codeChild = findSingleCodeChild(preNode)
  const lang = detectCodeLanguage(preNode, codeChild)
  let raw = extractPreText(codeChild ? codeChild.children : preNode.children)

  // Strip a single leading/trailing formatting newline commonly placed around <pre><code>...</code></pre>
  if (raw.startsWith('\n')) raw = raw.slice(1)
  if (raw.endsWith('\n')) raw = raw.slice(0, -1)

  if (!raw && !lang) return ''
  stats.codeBlocks++

  const fenceChar = options.codeFence[0]
  let fenceLen = 3
  const fenceMatches = raw.match(new RegExp(`${fenceChar}+`, 'g'))
  if (fenceMatches) {
    for (const m of fenceMatches) {
      if (m.length >= fenceLen) fenceLen = m.length + 1
    }
  }
  const fence = fenceChar.repeat(fenceLen)
  return `${fence}${lang}\n${raw}\n${fence}`
}

function renderElementBlock(
  node: ElementNode,
  stats: HtmlToMarkdownStats,
  options: Required<HtmlToMarkdownOptions>
): string {
  const { tag, children } = node
  if (IGNORED_TAGS.has(tag)) return ''

  if (/^h[1-6]$/.test(tag)) {
    const level = Number(tag[1])
    const text = trimInlineEdges(renderInlineNodes(children, stats, options)).replace(/\n+/g, ' ')
    if (!text) return ''
    stats.headings++
    return `${'#'.repeat(level)} ${text}`
  }

  switch (tag) {
    case 'p': {
      const text = trimInlineEdges(renderInlineNodes(children, stats, options))
      return text
    }
    case 'hr':
      return '---'
    case 'pre':
      return renderCodeBlock(node, stats, options)
    case 'blockquote': {
      const inner = renderBlockChildren(children, stats, options)
      if (!inner) return ''
      return inner
        .split('\n')
        .map(line => (line.trim() === '' ? '>' : `> ${line}`))
        .join('\n')
    }
    case 'ul':
    case 'ol':
      return renderList(node, '', stats, options)
    case 'table':
      return renderTable(node, stats, options)
    case 'br':
      return ''
    default:
      return renderBlockChildren(children, stats, options)
  }
}

function hasBlockElement(node: HtmlNode): boolean {
  if (node.type !== 'element') return false
  if (BLOCK_TAGS.has(node.tag)) return true
  return node.children.some(hasBlockElement)
}

function renderBlockChildren(
  nodes: HtmlNode[],
  stats: HtmlToMarkdownStats,
  options: Required<HtmlToMarkdownOptions>
): string {
  const blocks: string[] = []
  let inlineBuffer: HtmlNode[] = []

  const flushInline = () => {
    if (inlineBuffer.length === 0) return
    const text = trimInlineEdges(renderInlineNodes(inlineBuffer, stats, options))
    inlineBuffer = []
    if (text) blocks.push(text)
  }

  for (const node of nodes) {
    if (node.type === 'element' && IGNORED_TAGS.has(node.tag)) {
      continue
    }
    if (node.type === 'element' && (BLOCK_TAGS.has(node.tag) || hasBlockElement(node))) {
      flushInline()
      const block = renderElementBlock(node, stats, options)
      if (block) blocks.push(block)
    } else {
      inlineBuffer.push(node)
    }
  }
  flushInline()

  return blocks.join('\n\n')
}

export function htmlToMarkdown(
  html: string,
  options: HtmlToMarkdownOptions = {}
): HtmlToMarkdownResult {
  const resolvedOptions: Required<HtmlToMarkdownOptions> = {
    bulletMarker: options.bulletMarker ?? '-',
    codeFence: options.codeFence ?? '```',
    headingStyle: options.headingStyle ?? 'atx',
  }

  if (!html || html.trim().length === 0) {
    return {
      markdown: '',
      error: {
        code: 'EMPTY_INPUT',
        message: '请输入 HTML 内容后再转换。',
        line: 1,
        column: 1,
      },
      stats: null,
    }
  }

  const parsed = parseHtml(html)
  if (parsed.error || !parsed.root) {
    return {
      markdown: '',
      error: parsed.error,
      stats: null,
    }
  }

  const stats = createEmptyStats()
  const markdown = renderBlockChildren(parsed.root.children, stats, resolvedOptions).trim()

  if (!markdown) {
    return {
      markdown: '',
      error: {
        code: 'EMPTY_CONTENT',
        message: 'HTML 仅包含空标签或被忽略的脚本/样式标签，没有可转换为 Markdown 的有效内容。',
        line: 1,
        column: 1,
      },
      stats: null,
    }
  }

  return {
    markdown,
    error: null,
    stats,
  }
}
