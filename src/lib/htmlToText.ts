export type HtmlToTextErrorCode =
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

export interface HtmlToTextErrorInfo {
  code: HtmlToTextErrorCode
  message: string
  line: number
  column: number
  tag?: string
  expectedTag?: string
  snippet?: string
}

export interface HtmlToTextStats {
  chars: number
  lines: number
  words: number
  links: number
}

export interface HtmlToTextOptions {
  appendLinkUrl?: boolean
  collapseBlankLines?: boolean
  trimLines?: boolean
  preserveListBullets?: boolean
}

export interface HtmlToTextResult {
  text: string
  error: HtmlToTextErrorInfo | null
  stats: HtmlToTextStats | null
}

export interface HtmlTextSample {
  id: string
  html: string
}

export const HTML_TEXT_SAMPLES: HtmlTextSample[] = [
  {
    id: 'article',
    html: `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <title>Ignored Page Title</title>
  <style>
    body { font-family: sans-serif; color: #1f2937; }
  </style>
  <script>console.log('ignored script');</script>
  <noscript>Please enable JavaScript.</noscript>
</head>
<body>
  <header>
    <svg width="20" height="20" viewBox="0 0 20 20"><circle cx="10" cy="10" r="8" /></svg>
    <span>DevToolBox 开发者文档</span>
  </header>
  <h1>HTML 转纯文本提取示例</h1>
  <p>
    支持剥离 HTML 标签、解码常见实体（如 &amp;、&lt;tag&gt;、&quot;引号&quot;、&#39;单引号&#39;、空格&nbsp;以及数字实体 &#169; / &#x2728;），
    同时保留清晰可读的段落与换行结构。
  </p>
  <h2>核心能力</h2>
  <ul>
    <li>自动忽略 &lt;script&gt;、&lt;style&gt;、&lt;head&gt;、&lt;noscript&gt;、&lt;template&gt; 与 &lt;svg&gt;</li>
    <li>支持嵌套列表与有序列表：
      <ol>
        <li>按块级元素（p / div / h1-h6 / li / tr）智能换行</li>
        <li>访问 <a href="https://zapbits.xyz/tools/">DevToolBox 在线工具箱</a> 获取更多工具</li>
      </ol>
    </li>
    <li>支持一行内<br>强制换行（br 标签）</li>
  </ul>
  <template><div>模板中的隐藏内容不会被提取</div></template>
</body>
</html>`,
  },
  {
    id: 'richText',
    html: `<article>
  <h2>  项目发布记录与对比表  </h2>
  <div>  第一行提示：支持去除行首行尾空白与多余空行。<br><br><br>  经过折叠后仅保留必要分隔。  </div>
  <p>更多详情请查看 <a href="https://github.com/citymole-cpu/devtoolbox">项目仓库</a> 或阅读 <a href="https://zapbits.xyz/tools/text/html-to-markdown">HTML 转 Markdown</a>。</p>
  <table>
    <thead>
      <tr>
        <th>模块</th>
        <th>状态</th>
        <th>说明</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>纯文本剥离</td>
        <td>已完成</td>
        <td>去除样式与标签，仅输出干净文本</td>
      </tr>
      <tr>
        <td>实体解码</td>
        <td>已完成</td>
        <td>支持命名实体与十进制/十六进制数字实体</td>
      </tr>
    </tbody>
  </table>
  <blockquote>
    <p>提示：可直接粘贴富文本源码，或拖入本地 .html / .htm / .txt 文件。</p>
  </blockquote>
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
  'head',
  'noscript',
  'template',
  'svg',
])

// 段落级块元素（相邻块间用双换行分隔，保持段落呼吸感）
const PARAGRAPH_BLOCK_TAGS = new Set([
  'article',
  'blockquote',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'hr',
  'ol',
  'p',
  'pre',
  'section',
  'table',
  'ul',
])

// 行级块元素（相邻块间用单换行分隔）
const LINE_BLOCK_TAGS = new Set([
  'address',
  'aside',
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
  'header',
  'hgroup',
  'html',
  'li',
  'main',
  'nav',
  'summary',
  'tbody',
  'td',
  'tfoot',
  'th',
  'thead',
  'tr',
])

function isBlockTag(tag: string): boolean {
  return PARAGRAPH_BLOCK_TAGS.has(tag) || LINE_BLOCK_TAGS.has(tag)
}

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ensp: ' ',
  emsp: ' ',
  thinsp: ' ',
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
  cent: '¢',
  pound: '£',
  yen: '¥',
  euro: '€',
  sect: '§',
  deg: '°',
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
  code: HtmlToTextErrorCode,
  message: string,
  line: number,
  column: number,
  extra?: { tag?: string; expectedTag?: string }
): HtmlToTextErrorInfo {
  return {
    code,
    message,
    line,
    column,
    ...extra,
    snippet: buildSnippet(lines, line, column),
  }
}

function findMatchingSvgClose(source: string, startIndex: number): number {
  const re = /<\/?svg(?:\s[^>]*)?>/gi
  re.lastIndex = startIndex
  let depth = 1
  let match: RegExpExecArray | null
  while ((match = re.exec(source)) !== null) {
    const token = match[0]
    if (token.startsWith('</')) {
      depth--
      if (depth === 0) return match.index + token.length
    } else if (!token.endsWith('/>')) {
      depth++
    }
  }
  return -1
}

function parseHtml(source: string): { root: ElementNode | null; error: HtmlToTextErrorInfo | null } {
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
      stack[stack.length - 1].children.push({
        type: 'element',
        tag: tagLower,
        attrs,
        children: [],
        line: pos.line,
        column: pos.column,
      })
      i = j + match.index + match[0].length
      continue
    }

    // SVG 内部常含非 HTML5 自闭合的矢量标签（如 <path d="...">），按平衡 <svg>/</svg> 跳过
    if (tagLower === 'svg' && !selfClosing) {
      const closeEnd = findMatchingSvgClose(normalized, j)
      if (closeEnd === -1) {
        return {
          root: null,
          error: makeError(
            lines,
            'UNCLOSED_TAG',
            `第 ${pos.line} 行、第 ${pos.column} 列的 <svg> 标签未闭合`,
            pos.line,
            pos.column,
            { tag: 'svg' }
          ),
        }
      }
      stack[stack.length - 1].children.push({
        type: 'element',
        tag: 'svg',
        attrs,
        children: [],
        line: pos.line,
        column: pos.column,
      })
      i = closeEnd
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

interface RenderContext {
  options: Required<HtmlToTextOptions>
  linksCount: number
}

interface RenderedBlock {
  text: string
  paragraphGap: boolean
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

function normalizeInlineEdges(text: string, trimLines: boolean): string {
  if (!trimLines) return text
  return text
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/^[ \t]+|[ \t]+$/g, '')
}

function renderInlineNodes(nodes: HtmlNode[], ctx: RenderContext): string {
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
        out = ctx.options.trimLines ? out.replace(/[ \t]+$/, '') + '\n' : out + '\n'
        break
      case 'a': {
        const href = (attrs.href ?? '').trim()
        const inner = normalizeInlineEdges(
          renderInlineNodes(children, ctx),
          ctx.options.trimLines
        )
        if (href && !/^javascript:/i.test(href)) {
          ctx.linksCount++
          if (ctx.options.appendLinkUrl) {
            if (!inner) {
              out += href
            } else if (inner === href) {
              out += inner
            } else {
              out += `${inner} (${href})`
            }
          } else {
            out += inner
          }
        } else {
          out += inner
        }
        break
      }
      case 'img':
        // 纯文本模式剥离图片标签
        break
      default:
        out += renderInlineNodes(children, ctx)
        break
    }
  }
  return out
}

function hasBlockElement(node: HtmlNode): boolean {
  if (node.type !== 'element') return false
  if (isBlockTag(node.tag)) return true
  return node.children.some(hasBlockElement)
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

function renderTable(tableNode: ElementNode, ctx: RenderContext): string {
  const trList = collectTableRows(tableNode)
  if (trList.length === 0) return ''

  const rowLines: string[] = []
  for (const tr of trList) {
    const cells: string[] = []
    for (const cellNode of tr.children) {
      if (cellNode.type !== 'element') continue
      if (cellNode.tag !== 'th' && cellNode.tag !== 'td') continue
      const cellText = normalizeInlineEdges(
        renderInlineNodes(cellNode.children, ctx),
        ctx.options.trimLines
      )
        .replace(/\n+/g, ' ')
      cells.push(cellText)
    }
    const line = cells.join('\t')
    if (line.trim() !== '') {
      rowLines.push(line)
    }
  }
  return rowLines.join('\n')
}

function renderList(listNode: ElementNode, indent: string, ctx: RenderContext): string {
  const isOrdered = listNode.tag === 'ol'
  const parsedStart = Number.parseInt(listNode.attrs.start ?? '1', 10)
  let index = Number.isFinite(parsedStart) ? parsedStart : 1
  const itemLines: string[] = []

  for (const child of listNode.children) {
    if (child.type !== 'element' || child.tag !== 'li') continue

    const marker = ctx.options.preserveListBullets
      ? (isOrdered ? `${index++}. ` : '- ')
      : ''
    const childIndent = ctx.options.preserveListBullets
      ? indent + ' '.repeat(marker.length)
      : indent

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
      } else if (
        liChild.type === 'element' &&
        liChild.tag === 'p' &&
        nestedBlocks.length === 0 &&
        leadingInline.length === 0
      ) {
        leadingInline.push(...liChild.children)
      } else if (liChild.type === 'element' && isBlockTag(liChild.tag)) {
        nestedBlocks.push(liChild)
      } else {
        leadingInline.push(liChild)
      }
    }

    const headText = normalizeInlineEdges(
      renderInlineNodes(leadingInline, ctx),
      ctx.options.trimLines
    ).replace(/\n/g, `\n${childIndent}`)

    let line = `${indent}${marker}${headText}`

    for (const nested of nestedBlocks) {
      if (nested.tag === 'ul' || nested.tag === 'ol') {
        const subList = renderList(nested, childIndent, ctx)
        if (subList) {
          line += headText || marker ? `\n${subList}` : subList
        }
      } else {
        const block = renderElementBlock(nested, ctx)
        if (block.text) {
          const indented = block.text
            .split('\n')
            .map(l => (l ? `${childIndent}${l}` : ''))
            .join('\n')
          line += line ? `\n${indented}` : indented
        }
      }
    }

    if (line.trim() !== '' || line.length > 0) {
      itemLines.push(line)
    }
  }

  return itemLines.join('\n')
}

function renderElementBlock(node: ElementNode, ctx: RenderContext): RenderedBlock {
  const { tag, children } = node
  if (IGNORED_TAGS.has(tag)) return { text: '', paragraphGap: false }

  switch (tag) {
    case 'hr':
      return { text: '', paragraphGap: true }
    case 'br':
      return { text: '', paragraphGap: false }
    case 'pre': {
      let raw = extractPreText(children)
      if (raw.startsWith('\n')) raw = raw.slice(1)
      if (raw.endsWith('\n')) raw = raw.slice(0, -1)
      return { text: raw, paragraphGap: true }
    }
    case 'ul':
    case 'ol':
      return { text: renderList(node, '', ctx), paragraphGap: true }
    case 'table':
      return { text: renderTable(node, ctx), paragraphGap: true }
    case 'tr': {
      const cells: string[] = []
      for (const child of children) {
        if (child.type === 'element' && (child.tag === 'th' || child.tag === 'td')) {
          cells.push(
            normalizeInlineEdges(renderInlineNodes(child.children, ctx), ctx.options.trimLines).replace(/\n+/g, ' ')
          )
        }
      }
      return { text: cells.join('\t'), paragraphGap: false }
    }
    case 'p':
    case 'h1':
    case 'h2':
    case 'h3':
    case 'h4':
    case 'h5':
    case 'h6':
    case 'blockquote':
    case 'article':
    case 'section': {
      const inner = renderBlockChildren(children, ctx)
      return { text: inner, paragraphGap: true }
    }
    default: {
      const inner = renderBlockChildren(children, ctx)
      return { text: inner, paragraphGap: false }
    }
  }
}

function renderBlockChildren(nodes: HtmlNode[], ctx: RenderContext): string {
  const blocks: RenderedBlock[] = []
  let inlineBuffer: HtmlNode[] = []

  const flushInline = () => {
    if (inlineBuffer.length === 0) return
    const raw = renderInlineNodes(inlineBuffer, ctx)
    inlineBuffer = []
    const text = normalizeInlineEdges(raw, ctx.options.trimLines)
    if (ctx.options.trimLines ? text.length > 0 : text.trim().length > 0 || text.includes('\n')) {
      blocks.push({ text, paragraphGap: false })
    }
  }

  for (const node of nodes) {
    if (node.type === 'element' && IGNORED_TAGS.has(node.tag)) {
      continue
    }
    if (node.type === 'element' && (isBlockTag(node.tag) || hasBlockElement(node))) {
      flushInline()
      const block = renderElementBlock(node, ctx)
      if (block.text.length > 0) {
        blocks.push(block)
      } else if (block.paragraphGap && !ctx.options.collapseBlankLines && blocks.length > 0) {
        blocks.push({ text: '', paragraphGap: true })
      }
    } else {
      inlineBuffer.push(node)
    }
  }
  flushInline()

  if (blocks.length === 0) return ''

  let out = blocks[0].text
  for (let idx = 1; idx < blocks.length; idx++) {
    const prev = blocks[idx - 1]
    const curr = blocks[idx]
    if (curr.text === '') {
      out += '\n'
      continue
    }
    const sep = prev.paragraphGap || curr.paragraphGap ? '\n\n' : '\n'
    out += sep + curr.text
  }
  return out
}

function postProcessText(raw: string, options: Required<HtmlToTextOptions>): string {
  let lines = raw.split('\n')

  if (options.trimLines) {
    lines = lines.map(line => line.replace(/^[ \t]+|[ \t]+$/g, ''))
  }

  if (options.collapseBlankLines) {
    lines = lines.map(line => (line.trim() === '' ? '' : line))
    let joined = lines.join('\n')
    joined = joined.replace(/\n{3,}/g, '\n\n')
    joined = joined.replace(/^\n+|\n+$/g, '')
    return joined
  }

  return lines.join('\n').replace(/^\n+|\n+$/g, '')
}

function countWords(text: string): number {
  const cjk = text.match(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g)?.length ?? 0
  const latin = text
    .replace(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length
  return cjk + latin
}

export function htmlToText(
  html: string,
  options: HtmlToTextOptions = {}
): HtmlToTextResult {
  const resolvedOptions: Required<HtmlToTextOptions> = {
    appendLinkUrl: options.appendLinkUrl ?? false,
    collapseBlankLines: options.collapseBlankLines ?? true,
    trimLines: options.trimLines ?? true,
    preserveListBullets: options.preserveListBullets ?? true,
  }

  if (!html || html.trim().length === 0) {
    return {
      text: '',
      error: {
        code: 'EMPTY_INPUT',
        message: '请输入 HTML 内容后再提取纯文本。',
        line: 1,
        column: 1,
      },
      stats: null,
    }
  }

  const parsed = parseHtml(html)
  if (parsed.error || !parsed.root) {
    return {
      text: '',
      error: parsed.error,
      stats: null,
    }
  }

  const ctx: RenderContext = {
    options: resolvedOptions,
    linksCount: 0,
  }

  const rawText = renderBlockChildren(parsed.root.children, ctx)
  const text = postProcessText(rawText, resolvedOptions)

  if (!text || text.trim().length === 0) {
    return {
      text: '',
      error: {
        code: 'EMPTY_CONTENT',
        message: 'HTML 仅包含空标签或被忽略的标签（script / style / head / svg 等），没有可提取的纯文本内容。',
        line: 1,
        column: 1,
      },
      stats: null,
    }
  }

  return {
    text,
    error: null,
    stats: {
      chars: text.length,
      lines: text.split('\n').length,
      words: countWords(text),
      links: ctx.linksCount,
    },
  }
}
