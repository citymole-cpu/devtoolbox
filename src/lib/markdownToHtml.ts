import { Marked, Renderer, type Tokens } from 'marked'

export interface MarkdownToHtmlOptions {
  /** Whether to wrap output in a full <!DOCTYPE html> document with <head> and <style>. */
  fullDocument?: boolean
  /** Document <title> used when fullDocument is true. */
  documentTitle?: string
  /** Keep language-* classes on fenced <code> elements (default: true). */
  preserveCodeClass?: boolean
  /** Add class="md-table" to <table> elements (default: true). */
  styledTables?: boolean
  /** Add target="_blank" rel="noopener noreferrer" to <a> elements (default: false). */
  openLinksInNewTab?: boolean
  /** Convert single line breaks to <br> in GFM mode (default: false). */
  breaks?: boolean
}

export interface MarkdownToHtmlStats {
  headings: number
  links: number
  images: number
  tables: number
  codeBlocks: number
  listItems: number
}

export interface MarkdownToHtmlWarning {
  code: 'UNCLOSED_CODE_FENCE' | 'UNSAFE_CONTENT_STRIPPED' | 'INVALID_INPUT'
  message: string
}

export interface MarkdownToHtmlResult {
  /** Final HTML output (fragment or full HTML document depending on fullDocument option). */
  html: string
  /** Sanitized HTML body fragment (always suitable for inline preview). */
  bodyHtml: string
  /** Non-fatal warnings (e.g. stripped XSS vectors or unclosed fenced code block). */
  warnings: MarkdownToHtmlWarning[]
  /** Number of unsafe tags/attributes/URLs stripped by the sanitizer. */
  sanitizedCount: number
  /** Structural statistics of the parsed Markdown document. */
  stats: MarkdownToHtmlStats | null
  /** Error message when input is invalid (e.g. non-string runtime value). */
  error: string | null
}

export interface MarkdownSample {
  id: 'blog' | 'product'
  markdown: string
}

export const MARKDOWN_SAMPLES: MarkdownSample[] = [
  {
    id: 'blog',
    markdown: `# 构建零后端的纯前端开发工具箱

> 好的工具应当简洁、快速，并且把数据留在用户自己的浏览器里。

在日常研发中，我们经常需要处理 **JSON 格式化**、*Markdown 排版*、~~临时脚本~~ 与 \`Base64\` 编解码。把这些能力做成纯前端单页工具，不仅响应毫秒级，还能彻底避免敏感数据上传服务器。

## 核心架构要点

1. **本地运算优先**：借助 Web Crypto API 与标准浏览器能力完成加密、哈希与文件解析
2. **安全渲染隔离**：对任何富文本或 Markdown 输出执行严格的 XSS 清洗：
   - [x] 剥离 \`<script>\` 与 \`<iframe>\` 危险标签
   - [x] 移除 \`on*\` 内联事件属性
   - [ ] 集成可选的自定义主题导出

### 代码示例：配置解析

\`\`\`typescript
export interface ToolConfig {
  id: string
  clientOnly: boolean
  features: string[]
}

export function createConfig(id: string): ToolConfig {
  return {
    id,
    clientOnly: true,
    features: ['gfm', 'sanitize', 'export-html'],
  }
}
\`\`\`

## 方案对比

| 指标 | 纯前端方案 | 传统服务端方案 |
| :--- | :---: | ---: |
| 响应延迟 | < 5 ms | 80–300 ms |
| 隐私安全 | 数据不出本地 | 需传输至服务端 |
| 离线可用 | 支持 | 不支持 |

![DevToolBox Preview](https://zapbits.xyz/tools/favicon.svg "DevToolBox Icon")

更多工具请访问 [DevToolBox 首页](https://zapbits.xyz/tools/)。
`,
  },
  {
    id: 'product',
    markdown: `# ZapFlow Cloud 2.0 产品说明

面向现代研发团队的 **轻量级自动化发布平台** — 从代码提交到全球边缘节点上线，仅需一步。

---

## 核心功能亮点

- **零配置构建**：自动识别 Vite、Next.js、Astro 与静态站点工程
- **预览环境隔离**：每个 Pull Request 自动生成独立预览链接
- **实时回滚**：任意历史版本 \`1 秒\` 内无感切换回退
- **团队协作清单**：
  - [x] GitHub / GitLab Webhook 自动触发
  - [x] 边缘节点 Brotli + HTTP/3 加速
  - [x] 自定义域名自动签发 TLS 证书
  - [ ] 企业级 SSO 单点登录（即将推出）

## 版本套餐对比

| 版本 | 适用团队 | 每月构建分钟 | 并发构建数 | 价格 |
| :--- | :--- | :---: | :---: | ---: |
| Starter | 个人开发者 | 500 分钟 | 1 | 免费 |
| Pro | 成长型团队 | 3,000 分钟 | 4 | $19 / 月 |
| Enterprise | 大型组织 | 无限制 | 16+ | 定制报价 |

## 快速接入（CLI）

\`\`\`bash
# 安装命令行工具
npm install -g @zapflow/cli

# 登录并一键部署当前目录
zapflow login && zapflow deploy --prod
\`\`\`

> 提示：所有免费套餐均包含 **DDoS 基础防护** 与全球 Anycast 路由，无需绑定信用卡即可体验。

立即查看 [开发文档](https://zapbits.xyz/tools/) 或联系支持团队。
`,
  },
]

const DANGEROUS_BLOCK_PATTERNS: RegExp[] = [
  /<script\b[^>]*>[\s\S]*?<\/script\s*>/gi,
  /<style\b[^>]*>[\s\S]*?<\/style\s*>/gi,
  /<iframe\b[^>]*>[\s\S]*?<\/iframe\s*>/gi,
  /<object\b[^>]*>[\s\S]*?<\/object\s*>/gi,
  /<applet\b[^>]*>[\s\S]*?<\/applet\s*>/gi,
  /<embed\b[^>]*\/?>/gi,
  /<\/(?:script|style|iframe|object|applet|embed)\s*>/gi,
]

const DANGEROUS_VOID_OR_META_TAGS = new Set([
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'applet',
  'base',
  'meta',
  'link',
])

const URL_ATTRS = new Set([
  'href',
  'src',
  'xlink:href',
  'action',
  'formaction',
  'poster',
  'data',
])

const NAMED_ENTITIES: Record<string, string> = {
  colon: ':',
  tab: '\t',
  newline: '\n',
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function decodeHtmlEntitiesForUrlCheck(raw: string): string {
  return raw
    .replace(/&#(\d+);?/g, (_, dec: string) => {
      const code = Number(dec)
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : ''
    })
    .replace(/&#x([0-9a-f]+);?/gi, (_, hex: string) => {
      const code = parseInt(hex, 16)
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : ''
    })
    .replace(/&([a-z]+);?/gi, (full, name: string) => {
      const mapped = NAMED_ENTITIES[name.toLowerCase()]
      return mapped !== undefined ? mapped : full
    })
}

function isUnsafeUrl(rawUrl: string): boolean {
  const decoded = decodeHtmlEntitiesForUrlCheck(rawUrl)
  // Strip ASCII control characters and whitespace so "java\tscript:" or " javascript :" is caught
  const normalized = decoded.replace(/[\u0000-\u0020\u007f]+/g, '').toLowerCase()
  return (
    normalized.startsWith('javascript:') ||
    normalized.startsWith('vbscript:') ||
    normalized.startsWith('data:text/html') ||
    normalized.startsWith('data:image/svg+xml')
  )
}

interface ParsedAttr {
  name: string
  hasValue: boolean
  value: string
  quote: '"' | "'" | ''
}

function parseTagAttributes(attrSource: string): ParsedAttr[] {
  const attrs: ParsedAttr[] = []
  let i = 0
  const len = attrSource.length

  while (i < len) {
    while (i < len && /[\s/]/.test(attrSource[i])) i++
    if (i >= len) break

    const nameStart = i
    while (i < len && !/[\s=/>]/.test(attrSource[i])) i++
    const name = attrSource.slice(nameStart, i)
    if (!name) {
      i++
      continue
    }

    while (i < len && /\s/.test(attrSource[i])) i++
    if (i >= len || attrSource[i] !== '=') {
      attrs.push({ name, hasValue: false, value: '', quote: '' })
      continue
    }

    i++ // skip '='
    while (i < len && /\s/.test(attrSource[i])) i++
    if (i >= len) {
      attrs.push({ name, hasValue: true, value: '', quote: '"' })
      break
    }

    const ch = attrSource[i]
    if (ch === '"' || ch === "'") {
      const quote = ch
      i++
      const valStart = i
      while (i < len && attrSource[i] !== quote) i++
      const value = attrSource.slice(valStart, i)
      if (i < len && attrSource[i] === quote) i++
      attrs.push({ name, hasValue: true, value, quote })
    } else {
      const valStart = i
      while (i < len && !/[\s>]/.test(attrSource[i])) i++
      const value = attrSource.slice(valStart, i)
      attrs.push({ name, hasValue: true, value, quote: '"' })
    }
  }

  return attrs
}

function findTagEnd(html: string, start: number): number {
  let quote: '"' | "'" | null = null
  for (let i = start; i < html.length; i++) {
    const ch = html[i]
    if (quote) {
      if (ch === quote) quote = null
    } else {
      if (ch === '"' || ch === "'") quote = ch
      else if (ch === '>') return i
    }
  }
  return -1
}

/**
 * Sanitize rendered HTML without relying on browser DOM APIs so it works identically
 * in browser UI and Node.js test environments.
 */
export function sanitizeHtml(rawHtml: string): { html: string; strippedCount: number } {
  let strippedCount = 0
  let cleaned = rawHtml

  for (const pattern of DANGEROUS_BLOCK_PATTERNS) {
    cleaned = cleaned.replace(pattern, () => {
      strippedCount++
      return ''
    })
  }

  let out = ''
  let cursor = 0

  while (cursor < cleaned.length) {
    const lt = cleaned.indexOf('<', cursor)
    if (lt === -1) {
      out += cleaned.slice(cursor)
      break
    }

    out += cleaned.slice(cursor, lt)
    const next = cleaned[lt + 1]

    if (!next || !/[a-zA-Z!/]/.test(next)) {
      out += '<'
      cursor = lt + 1
      continue
    }

    // HTML comment
    if (cleaned.startsWith('<!--', lt)) {
      const endComment = cleaned.indexOf('-->', lt + 4)
      if (endComment === -1) {
        strippedCount++
        break
      }
      cursor = endComment + 3
      continue
    }

    const gt = findTagEnd(cleaned, lt + 1)
    if (gt === -1) {
      out += escapeHtml(cleaned.slice(lt))
      break
    }

    const rawTag = cleaned.slice(lt + 1, gt)
    cursor = gt + 1

    const isClosing = rawTag.startsWith('/')
    const body = isClosing ? rawTag.slice(1).trim() : rawTag.trim()
    const nameMatch = body.match(/^([a-zA-Z][a-zA-Z0-9:-]*)/)

    if (!nameMatch) {
      strippedCount++
      continue
    }

    const tagName = nameMatch[1]
    const lowerTag = tagName.toLowerCase()

    if (DANGEROUS_VOID_OR_META_TAGS.has(lowerTag)) {
      strippedCount++
      continue
    }

    if (isClosing) {
      out += `</${lowerTag}>`
      continue
    }

    let rest = body.slice(tagName.length)
    const selfClosing = rest.trimEnd().endsWith('/')
    if (selfClosing) {
      rest = rest.replace(/\/\s*$/, '')
    }

    const attrs = parseTagAttributes(rest)
    const safeAttrs: ParsedAttr[] = []
    let droppedHrefOnAnchor = false

    for (const attr of attrs) {
      const lowerAttr = attr.name.toLowerCase()
      if (/^on[a-z0-9_-]*$/i.test(lowerAttr) || lowerAttr === 'srcdoc' || lowerAttr === 'formaction') {
        strippedCount++
        continue
      }

      if (URL_ATTRS.has(lowerAttr) && isUnsafeUrl(attr.value)) {
        strippedCount++
        if (lowerTag === 'a' && lowerAttr === 'href') {
          droppedHrefOnAnchor = true
        }
        continue
      }

      safeAttrs.push(attr)
    }

    const finalAttrs = droppedHrefOnAnchor
      ? safeAttrs.filter(a => {
          const l = a.name.toLowerCase()
          return l !== 'target' && l !== 'rel'
        })
      : safeAttrs

    const attrString = finalAttrs
      .map(a => {
        if (!a.hasValue) return a.name.toLowerCase()
        const q = a.quote || '"'
        const escapedVal = q === '"' ? a.value.replace(/"/g, '&quot;') : a.value.replace(/'/g, '&#39;')
        return `${a.name.toLowerCase()}=${q}${escapedVal}${q}`
      })
      .join(' ')

    out += `<${lowerTag}${attrString ? ' ' + attrString : ''}${selfClosing ? ' /' : ''}>`
  }

  return { html: out, strippedCount }
}

function detectUnclosedCodeFence(markdown: string): boolean {
  const lines = markdown.split(/\r?\n/)
  let activeFenceChar: '`' | '~' | null = null
  let activeFenceLen = 0

  for (const line of lines) {
    const trimmed = line.trimStart()
    const match = trimmed.match(/^(`{3,}|~{3,})(.*)$/)
    if (!match) continue

    const fence = match[1]
    const char = fence[0] as '`' | '~'
    const rest = match[2]

    if (!activeFenceChar) {
      // Info strings for backtick fences cannot contain backticks
      if (char === '`' && rest.includes('`')) continue
      activeFenceChar = char
      activeFenceLen = fence.length
    } else if (char === activeFenceChar && fence.length >= activeFenceLen && rest.trim() === '') {
      activeFenceChar = null
      activeFenceLen = 0
    }
  }

  return activeFenceChar !== null
}

function extractFirstHeading(markdown: string): string | null {
  const match = markdown.match(/^\s{0,3}#{1,6}\s+(.+?)\s*#*\s*$/m)
  if (!match) return null
  return match[1].replace(/[`*_~[\]]/g, '').trim() || null
}

function countStats(markdown: string, bodyHtml: string): MarkdownToHtmlStats {
  const headings = (bodyHtml.match(/<h[1-6]\b/gi) || []).length
  const links = (bodyHtml.match(/<a\b/gi) || []).length
  const images = (bodyHtml.match(/<img\b/gi) || []).length
  const tables = (bodyHtml.match(/<table\b/gi) || []).length
  const codeBlocks = (bodyHtml.match(/<pre\b/gi) || []).length
  const listItems = (bodyHtml.match(/<li\b/gi) || []).length

  // Fallback check if markdown had headings
  void markdown
  return { headings, links, images, tables, codeBlocks, listItems }
}

export function buildFullHtmlDocument(bodyHtml: string, title: string, styledTables = true): string {
  const safeTitle = escapeHtml(title.trim() || 'Markdown Document')
  const tableSelector = styledTables ? '.markdown-body table, .markdown-body .md-table' : '.markdown-body table'

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
  <style>
    :root { color-scheme: light dark; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 2rem 1.25rem;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "PingFang SC", "Microsoft YaHei", sans-serif;
      line-height: 1.7;
      color: #1f2937;
      background: #f9fafb;
    }
    .markdown-body {
      max-width: 820px;
      margin: 0 auto;
      padding: 2rem 2.25rem;
      background: #ffffff;
      border: 1px solid #e5e7eb;
      border-radius: 12px;
    }
    .markdown-body h1, .markdown-body h2, .markdown-body h3, .markdown-body h4 {
      margin-top: 1.5em;
      margin-bottom: 0.6em;
      line-height: 1.3;
      font-weight: 600;
      color: #111827;
    }
    .markdown-body h1 { font-size: 1.875rem; margin-top: 0; padding-bottom: 0.35em; border-bottom: 1px solid #e5e7eb; }
    .markdown-body h2 { font-size: 1.45rem; padding-bottom: 0.25em; border-bottom: 1px solid #f3f4f6; }
    .markdown-body h3 { font-size: 1.2rem; }
    .markdown-body p { margin: 0.85em 0; }
    .markdown-body a { color: #2563eb; text-decoration: underline; }
    .markdown-body ul, .markdown-body ol { padding-left: 1.6em; margin: 0.75em 0; }
    .markdown-body li { margin: 0.3em 0; }
    .markdown-body input[type="checkbox"] { margin-right: 0.45em; accent-color: #2563eb; }
    .markdown-body blockquote {
      margin: 1em 0;
      padding: 0.5em 1em;
      border-left: 4px solid #3b82f6;
      background: #eff6ff;
      color: #374151;
      border-radius: 0 8px 8px 0;
    }
    .markdown-body code {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 0.88em;
      padding: 0.15em 0.4em;
      background: #f3f4f6;
      border-radius: 4px;
    }
    .markdown-body pre {
      margin: 1em 0;
      padding: 1em 1.2em;
      overflow-x: auto;
      background: #0f172a;
      color: #e2e8f0;
      border-radius: 8px;
      line-height: 1.55;
    }
    .markdown-body pre code {
      padding: 0;
      background: none;
      color: inherit;
      font-size: 0.875em;
    }
    ${tableSelector} {
      width: 100%;
      border-collapse: collapse;
      margin: 1em 0;
      font-size: 0.92em;
    }
    ${tableSelector} th, ${tableSelector} td {
      border: 1px solid #d1d5db;
      padding: 0.55em 0.8em;
    }
    ${tableSelector} th {
      background: #f3f4f6;
      font-weight: 600;
    }
    .markdown-body hr { border: none; border-top: 1px solid #e5e7eb; margin: 1.5em 0; }
    .markdown-body img { max-width: 100%; height: auto; border-radius: 8px; }
    @media (prefers-color-scheme: dark) {
      body { background: #030712; color: #e5e7eb; }
      .markdown-body { background: #111827; border-color: #1f2937; }
      .markdown-body h1, .markdown-body h2, .markdown-body h3, .markdown-body h4 { color: #f9fafb; border-color: #1f2937; }
      .markdown-body a { color: #60a5fa; }
      .markdown-body blockquote { background: #1e293b; color: #cbd5e1; border-left-color: #60a5fa; }
      .markdown-body code { background: #1f2937; color: #e5e7eb; }
      ${tableSelector} th, ${tableSelector} td { border-color: #374151; }
      ${tableSelector} th { background: #1f2937; }
      .markdown-body hr { border-top-color: #1f2937; }
    }
  </style>
</head>
<body>
  <article class="markdown-body">
${bodyHtml.trim()}
  </article>
</body>
</html>
`
}

export function markdownToHtml(
  markdown: string,
  options: MarkdownToHtmlOptions = {}
): MarkdownToHtmlResult {
  if (typeof markdown !== 'string') {
    return {
      html: '',
      bodyHtml: '',
      warnings: [
        {
          code: 'INVALID_INPUT',
          message: 'Markdown input must be a string.',
        },
      ],
      sanitizedCount: 0,
      stats: null,
      error: 'Markdown input must be a string.',
    }
  }

  if (!markdown.trim()) {
    return {
      html: '',
      bodyHtml: '',
      warnings: [],
      sanitizedCount: 0,
      stats: null,
      error: null,
    }
  }

  const {
    fullDocument = false,
    documentTitle,
    preserveCodeClass = true,
    styledTables = true,
    openLinksInNewTab = false,
    breaks = false,
  } = options

  const warnings: MarkdownToHtmlWarning[] = []
  if (detectUnclosedCodeFence(markdown)) {
    warnings.push({
      code: 'UNCLOSED_CODE_FENCE',
      message: 'Detected an unclosed fenced code block (``` or ~~~); trailing content was rendered as code.',
    })
  }

  const renderer = new Renderer()

  renderer.code = function (token: Tokens.Code): string {
    if (!preserveCodeClass) {
      return Renderer.prototype.code.call(this, { ...token, lang: undefined })
    }
    return Renderer.prototype.code.call(this, token)
  }

  renderer.table = function (token: Tokens.Table): string {
    const rendered = Renderer.prototype.table.call(this, token)
    if (!styledTables) return rendered
    return rendered.replace(/^<table>/, '<table class="md-table">')
  }

  renderer.link = function (token: Tokens.Link): string {
    const rendered = Renderer.prototype.link.call(this, token)
    if (!openLinksInNewTab || !rendered.startsWith('<a ')) return rendered
    return rendered.replace(/^<a /, '<a target="_blank" rel="noopener noreferrer" ')
  }

  const markedInstance = new Marked({
    gfm: true,
    breaks,
    renderer,
  })

  const rawBody = markedInstance.parse(markdown, { async: false }) as string
  const { html: bodyHtml, strippedCount } = sanitizeHtml(rawBody)

  if (strippedCount > 0) {
    warnings.push({
      code: 'UNSAFE_CONTENT_STRIPPED',
      message: `Stripped ${strippedCount} unsafe tag/attribute/URL pattern(s) for XSS protection.`,
    })
  }

  const trimmedBody = bodyHtml.trim()
  const resolvedTitle = documentTitle?.trim() || extractFirstHeading(markdown) || 'Markdown Document'
  const html = fullDocument
    ? buildFullHtmlDocument(trimmedBody, resolvedTitle, styledTables)
    : trimmedBody

  return {
    html,
    bodyHtml: trimmedBody,
    warnings,
    sanitizedCount: strippedCount,
    stats: countStats(markdown, trimmedBody),
    error: null,
  }
}
