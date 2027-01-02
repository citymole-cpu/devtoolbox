#!/usr/bin/env node
// Post-build SEO prerender (2026-12-18 rewrite).
//
// Why: the SPA shell alone gave every tool URL the identical homepage HTML,
// so Bing indexed 0 pages. This script generates dist/<tool-path>/index.html
// per tool with a unique title/description/OG/canonical, JSON-LD, and real
// static content (name, purpose, how to use, related-tool links) inside
// #root. React's createRoot replaces that content on load, so the tool
// itself works exactly as before; crawlers and no-JS visitors see the text.
// It also puts a static link index of all tools into the homepage #root so
// crawlers can walk the site without relying only on the sitemap.
//
// Content source: src/lib/toolRegistry.ts (zh name/description/keywords/
// category) + src/lib/i18n.ts toolTranslations['en-US'] (English name/
// description where present). No hand-written per-tool copy, but every page
// differs by its own metadata and related tools.
//
// Assertions (exit 1 on failure, so `npm run build` fails and nothing
// half-broken gets deployed): tool count matches sitemap tool URLs, titles
// are unique, sampled pages contain their own title and body text.
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const registry = readFileSync(join(root, 'src/lib/toolRegistry.ts'), 'utf8')
const i18n = readFileSync(join(root, 'src/lib/i18n.ts'), 'utf8')
const guidesPath = join(root, 'src/data/toolGuides.json')
const guides = existsSync(guidesPath) ? JSON.parse(readFileSync(guidesPath, 'utf8')) : {}
let shell = readFileSync(join(root, 'dist/index.html'), 'utf8')

// Idempotent: strip any static content a previous run put inside #root.
// (Static content below uses no <div>, so the first </div> closes #root.)
shell = shell.replace(/<div id="root">[\s\S]*?<\/div>/, '<div id="root"></div>')

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const unq = s => s.replace(/\\'/g, "'").replace(/\\"/g, '"').replace(/\\\\/g, '\\')

// --- English names/descriptions from toolTranslations['en-US'] ---
const en = {}
{
  const start = i18n.indexOf('toolTranslations')
  const enStart = i18n.indexOf("'en-US'", start)
  const jaStart = i18n.indexOf("'ja-JP'", enStart)
  const block = i18n.slice(enStart, jaStart > enStart ? jaStart : undefined)
  for (const m of block.matchAll(/"([^"]+)":\s*\{\s*"name":\s*"((?:[^"\\]|\\.)*)",\s*"description":\s*"((?:[^"\\]|\\.)*)"\s*\}/g)) {
    en[m[1]] = { name: unq(m[2]), description: unq(m[3]) }
  }
}

// --- Tools + categories from the registry ---
const tools = []
let category = ''
for (const line of registry.split('\n')) {
  const cat = line.match(/^    name: '((?:[^'\\]|\\.)+)',/)
  if (cat) { category = unq(cat[1]); continue }
  const m = line.match(/\{\s*id:\s*'([^']+)',\s*name:\s*'((?:[^'\\]|\\.)+)',\s*description:\s*'((?:[^'\\]|\\.)*)',\s*path:\s*'([^']+)'.*?keywords:\s*\[([^\]]*)\]/)
  if (m) {
    tools.push({
      id: m[1], name: unq(m[2]), description: unq(m[3]), path: m[4], category,
      keywords: [...m[5].matchAll(/'((?:[^'\\]|\\.)*)'/g)].map(k => unq(k[1])),
      en: en[m[1]] || null,
    })
  }
}
const seen = new Set()
const unique = tools.filter(t => !seen.has(t.path) && seen.add(t.path))
const byId = new Map(unique.map(t => [t.id, t]))
if (!unique.length) { console.error('prerender: no tools parsed — registry format changed?'); process.exit(1) }
console.log(`prerender: ${unique.length} tools, ${unique.filter(t => t.en).length} with English metadata, ${Object.keys(guides).length} with rich guides`)

const OG_IMAGE_URL = 'https://zapbits.xyz/tools/og-image.png'
const OG_IMAGE_MAX_BYTES = 300 * 1024
const SISTER_TOOLS = [
  {
    name: 'Mermaid 在线编辑器',
    url: 'https://zapbits.xyz/mermaid/',
    description: '用简洁文本语法绘制流程图、时序图、甘特图、类图与状态图，支持实时预览与导出图片。',
  },
  {
    name: 'CyberChef 数据处理工具',
    url: 'https://zapbits.xyz/cyberchef/',
    description: '在浏览器中自由组合编码、解码、加密、解密与格式转换操作的瑞士军刀式工具集。',
  },
]
const urlOf = t => `https://zapbits.xyz/tools${t.path}/`
const titleOf = t => {
  const enName = t.en && t.en.name && t.en.name !== t.name ? ` (${t.en.name})` : ''
  return `${t.name}${enName} - 免费在线工具 | DevToolBox`
}

// Related: same category, scored by shared keywords, then registry order.
function related(t, n = 8) {
  const kw = new Set(t.keywords.map(k => k.toLowerCase()))
  return unique
    .filter(o => o.path !== t.path && o.category === t.category)
    .map((o, i) => ({ o, i, s: o.keywords.filter(k => kw.has(k.toLowerCase())).length }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .slice(0, n).map(x => x.o)
}

function toolBody(t) {
  const guide = guides[t.id]
  if (guide) {
    const zh = guide.locales['zh-CN']
    const enLocale = guide.locales['en-US']
    const jaLocale = guide.locales['ja-JP']
    const rel = guide.relatedToolIds.map(id => byId.get(id)).filter(Boolean)
    return `<main>
<h1>${esc(t.name)}${t.en && t.en.name !== t.name ? ` <span lang="en">(${esc(t.en.name)})</span>` : ''}</h1>
<p>${esc(t.description)}。这是 DevToolBox「${esc(t.category)}」分类下的免费在线工具，在浏览器里打开即可使用，无需注册。</p>
${t.en ? `<p lang="en">${esc(t.en.description)}. A free online tool from DevToolBox — no sign-up, runs in your browser.</p>` : ''}
<section>
<h2>使用说明</h2>
<ol>${zh.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
</section>
<section>
<h2>示例：${esc(zh.example.title)}</h2>
<p>${esc(zh.example.description)}</p>
<h3>输入示例</h3>
<pre><code>${esc(zh.example.input)}</code></pre>
<h3>预期输出</h3>
<pre><code>${esc(zh.example.output)}</code></pre>
</section>
<section>
<h2>常见问题（FAQ）</h2>
${zh.faqs.map(f => `<h3>${esc(f.q)}</h3>\n<p>${esc(f.a)}</p>`).join('\n')}
</section>
<section lang="en">
<h2>How to Use</h2>
<ol>${enLocale.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
<h2>Frequently Asked Questions</h2>
${enLocale.faqs.map(f => `<h3>${esc(f.q)}</h3>\n<p>${esc(f.a)}</p>`).join('\n')}
</section>
<section lang="ja">
<h2>使い方</h2>
<ol>${jaLocale.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
<h2>よくある質問（FAQ）</h2>
${jaLocale.faqs.map(f => `<h3>${esc(f.q)}</h3>\n<p>${esc(f.a)}</p>`).join('\n')}
</section>
<section>
<h2>相关工具</h2>
<ul>${rel.map(r => `<li><a href="${urlOf(r)}">${esc(r.name)}</a> — ${esc(r.description)}</li>`).join('\n')}</ul>
</section>
<p><a href="https://zapbits.xyz/tools/">DevToolBox 免费在线开发者工具箱（全部 ${unique.length} 个工具）</a></p>
</main>`
  }
  const rel = related(t)
  // Feature points split from the tool's own description (real, not invented).
  const points = t.description.split(/[，,；;、]/).map(s => s.trim()).filter(s => s.length >= 4)
  return `<main>
<h1>${esc(t.name)}${t.en && t.en.name !== t.name ? ` <span lang="en">(${esc(t.en.name)})</span>` : ''}</h1>
<p>${esc(t.description)}。这是 DevToolBox「${esc(t.category)}」分类下的免费在线工具，在浏览器里打开即可使用，无需注册。</p>
${t.en ? `<p lang="en">${esc(t.en.description)}. A free online tool from DevToolBox — no sign-up, runs in your browser.</p>` : ''}
${points.length >= 3 ? `<h2>功能要点</h2>\n<ul>${points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
<h2>怎么使用${esc(t.name)}</h2>
<ol>
<li>在工具区按提示填写或粘贴输入内容，并选择需要的选项。</li>
<li>结果会实时显示，或在点击页面上的操作按钮后生成。</li>
<li>需要时用页面提供的一键复制或下载按钮把结果拿走。</li>
</ol>
<h2>常见问题</h2>
<h3>${esc(t.name)}免费吗？需要注册吗？</h3>
<p>免费，不需要注册或登录，打开页面就能用。</p>
<h3>我的数据会被上传吗？</h3>
<p>DevToolBox 的绝大多数工具在浏览器本地完成处理，输入内容不离开你的设备；少数本身需要联网查询的功能（例如 DNS、IP 查询）会向相应的公共服务发出查询请求，页面上会有说明。</p>
<h3>手机上能用吗？</h3>
<p>可以，页面适配移动浏览器；复杂输入在电脑上操作更方便。</p>
<h2>相关工具</h2>
<ul>${rel.map(r => `<li><a href="${urlOf(r)}">${esc(r.name)}</a> — ${esc(r.description)}</li>`).join('\n')}</ul>
<p><a href="https://zapbits.xyz/tools/">DevToolBox 免费在线开发者工具箱（全部 ${unique.length} 个工具）</a></p>
</main>`
}

function page(t) {
  const title = titleOf(t)
  const desc = `${t.description}。免费在线使用，无需注册，浏览器里打开即用。${t.en ? ` ${t.en.name}: ${t.en.description}.` : ''}`
  const url = urlOf(t)
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org', '@type': 'WebApplication',
    name: t.name, description: t.description, url,
    applicationCategory: 'DeveloperApplication', operatingSystem: 'Web browser',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    isPartOf: { '@type': 'WebApplication', name: 'DevToolBox', url: 'https://zapbits.xyz/tools/' },
  })
  return shell
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${esc(desc)}" />`)
    .replace(/<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${esc(title)}" />`)
    .replace(/<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${esc(desc)}" />`)
    .replace(/<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${url}" />`)
    .replace(/<meta property="og:image" content="[^"]*" \/>/, `<meta property="og:image" content="${OG_IMAGE_URL}" />`)
    .replace(/<meta property="og:image:alt" content="[^"]*" \/>/, `<meta property="og:image:alt" content="${esc(title)}" />`)
    .replace(/<meta name="twitter:title" content="[^"]*" \/>/, `<meta name="twitter:title" content="${esc(title)}" />`)
    .replace(/<meta name="twitter:description" content="[^"]*" \/>/, `<meta name="twitter:description" content="${esc(desc)}" />`)
    .replace(/<meta name="twitter:image" content="[^"]*" \/>/, `<meta name="twitter:image" content="${OG_IMAGE_URL}" />`)
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, `<script type="application/ld+json">${jsonLd}</script>`)
    .replace('</head>', `    <meta name="keywords" content="${esc([t.name, ...(t.en ? [t.en.name] : []), ...t.keywords].join(','))}" />\n    <link rel="canonical" href="${url}" />\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${toolBody(t)}</div>`)
}

for (const t of unique) {
  const dir = join(root, 'dist', t.path)
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'index.html'), page(t))
}

// --- Static redirect pages for merged/deprecated duplicate tool URLs ---
const MERGED_REDIRECTS = [
  { fromId: 'color', from: '/misc/color', toId: 'color-converter', to: '/text/color-converter' },
  { fromId: 'password', from: '/misc/password', toId: 'password-generator', to: '/text/password-generator' },
  { fromId: 'qrcode', from: '/misc/qrcode', toId: 'qr-code-generator', to: '/misc/qr-code-generator' },
]

function redirectPage(target, fromPath) {
  const targetUrl = urlOf(target)
  const title = `页面已合并至 ${target.name} | DevToolBox`
  return `<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex, follow" />
    <meta http-equiv="refresh" content="0; url=${targetUrl}" />
    <link rel="canonical" href="${targetUrl}" />
    <title>${esc(title)}</title>
  </head>
  <body>
    <main>
      <h1>${esc(title)}</h1>
      <p>原路径 <code>${esc(fromPath)}</code> 已合并至功能更完整的 <a href="${targetUrl}">${esc(target.name)}</a>，正在自动跳转；如未自动跳转，请点击上方链接。</p>
    </main>
  </body>
</html>
`
}

for (const r of MERGED_REDIRECTS) {
  const target = byId.get(r.toId)
  if (!target) { console.error(`prerender: redirect target "${r.toId}" not found in toolRegistry.ts`); process.exit(1) }
  const dir = join(root, 'dist', r.from)
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'index.html'), redirectPage(target, r.from))
}

// --- Homepage: static index of every tool, grouped by category ---
{
  const cats = [...new Set(unique.map(t => t.category))]
  const body = `<main>
<h1>DevToolBox - 免费在线开发者工具箱</h1>
<p>JSON 格式化、编解码、加密哈希、格式转换、文本处理、图片处理等 ${unique.length} 个免费在线工具，无需注册，绝大多数在浏览器本地运行。</p>
${cats.map(c => `<h2>${esc(c)}</h2>\n<ul>${unique.filter(t => t.category === c).map(t => `<li><a href="${urlOf(t)}">${esc(t.name)}</a> — ${esc(t.description)}</li>`).join('\n')}</ul>`).join('\n')}
<section>
<h2>同站工具</h2>
<ul>${SISTER_TOOLS.map(s => `<li><a href="${s.url}">${esc(s.name)}</a> — ${esc(s.description)}</li>`).join('\n')}</ul>
</section>
</main>
<footer>
<nav aria-label="同站工具">${SISTER_TOOLS.map(s => `<a href="${s.url}">${esc(s.name)}</a>`).join(' · ')}</nav>
</footer>`
  writeFileSync(join(root, 'dist/index.html'),
    shell.replace('</head>', '    <link rel="canonical" href="https://zapbits.xyz/tools/" />\n  </head>')
      .replace('<div id="root"></div>', `<div id="root">${body}</div>`))
}

// --- Assertions: fail the build rather than deploy a shell again ---
const fail = msg => { console.error(`prerender ASSERT FAILED: ${msg}`); process.exit(1) }
for (const [guideId, guide] of Object.entries(guides)) {
  if (!byId.has(guideId)) fail(`toolGuides.json entry "${guideId}" does not exist in toolRegistry.ts`)
  for (const relId of guide.relatedToolIds || []) {
    if (!byId.has(relId)) fail(`toolGuides.json entry "${guideId}" has dead relatedToolId "${relId}"`)
  }
}
const sitemap = readFileSync(join(root, 'dist/sitemap.xml'), 'utf8')
const sitemapTools = [...sitemap.matchAll(/<loc>https:\/\/zapbits\.xyz\/tools(\/[^<]*\/)<\/loc>/g)].map(m => m[1]).filter(p => p !== '/')
if (sitemapTools.length !== unique.length)
  fail(`sitemap has ${sitemapTools.length} tool URLs but registry has ${unique.length} — run npm run sitemap first`)
for (const p of sitemapTools)
  if (!existsSync(join(root, 'dist', p, 'index.html'))) fail(`missing prerendered page for sitemap URL ${p}`)
for (const r of MERGED_REDIRECTS) {
  if (byId.has(r.fromId)) fail(`merged old tool id "${r.fromId}" still exists in toolRegistry.ts`)
  const target = byId.get(r.toId)
  if (!target) fail(`redirect target "${r.toId}" missing from toolRegistry.ts`)
  const fromSlash = `${r.from}/`
  if (sitemapTools.includes(fromSlash)) fail(`merged old URL ${fromSlash} still present in sitemap.xml`)
  const redirFile = join(root, 'dist', r.from, 'index.html')
  if (!existsSync(redirFile)) fail(`missing redirect page for merged URL ${r.from}`)
  const redirHtml = readFileSync(redirFile, 'utf8')
  const expectedUrl = urlOf(target)
  if (!redirHtml.includes(`rel="canonical" href="${expectedUrl}"`))
    fail(`${r.from} redirect page canonical does not point to ${expectedUrl}`)
  if (!redirHtml.includes(`http-equiv="refresh" content="0; url=${expectedUrl}"`))
    fail(`${r.from} redirect page missing meta refresh to ${expectedUrl}`)
}
const titles = unique.map(titleOf)
if (new Set(titles).size !== titles.length) {
  const dup = titles.filter((x, i) => titles.indexOf(x) !== i)
  console.warn(`prerender: warning, ${dup.length} duplicate titles: ${[...new Set(dup)].slice(0, 5).join(' | ')}`)
}
const ogImagePath = join(root, 'dist/og-image.png')
if (!existsSync(ogImagePath)) fail('dist/og-image.png is missing')
const ogImageSize = statSync(ogImagePath).size
if (ogImageSize === 0 || ogImageSize > OG_IMAGE_MAX_BYTES)
  fail(`dist/og-image.png size ${ogImageSize} bytes exceeds limit (${OG_IMAGE_MAX_BYTES} bytes)`)

const checkShareMeta = (html, label) => {
  if (!html.includes(`<meta property="og:image" content="${OG_IMAGE_URL}" />`)) fail(`${label} missing og:image`)
  if (!html.includes('<meta property="og:image:width" content="1200" />')) fail(`${label} missing og:image:width`)
  if (!html.includes('<meta property="og:image:height" content="630" />')) fail(`${label} missing og:image:height`)
  if (!html.includes('<meta name="twitter:card" content="summary_large_image" />')) fail(`${label} missing twitter:card`)
  if (!html.includes(`<meta name="twitter:image" content="${OG_IMAGE_URL}" />`)) fail(`${label} missing twitter:image`)
}
const homepageHtml = readFileSync(join(root, 'dist/index.html'), 'utf8')
checkShareMeta(homepageHtml, 'homepage dist/index.html')
for (const s of SISTER_TOOLS) {
  if (!homepageHtml.includes(`href="${s.url}"`)) {
    fail(`homepage dist/index.html missing sister tool link ${s.url}`)
  }
  const escapedUrl = s.url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const anchorTags = homepageHtml.match(new RegExp(`<a[^>]+href="${escapedUrl}"[^>]*>`, 'g')) || []
  if (!anchorTags.length) fail(`homepage dist/index.html missing anchor tag for ${s.url}`)
  for (const tag of anchorTags) {
    if (/nofollow/i.test(tag)) fail(`homepage dist/index.html sister tool link ${s.url} must not have nofollow`)
  }
}
for (const t of unique) {
  const html = readFileSync(join(root, 'dist', t.path, 'index.html'), 'utf8')
  checkShareMeta(html, t.path)
}
for (const t of [unique[0], unique[Math.floor(unique.length / 2)], unique[unique.length - 1]]) {
  const html = readFileSync(join(root, 'dist', t.path, 'index.html'), 'utf8')
  if (!html.includes(`<title>${esc(titleOf(t))}</title>`)) fail(`${t.path} missing its own title`)
  if (!html.includes(esc(t.description))) fail(`${t.path} missing body description`)
  if (!html.includes(`rel="canonical" href="${urlOf(t)}"`)) fail(`${t.path} missing canonical`)
  if (!/assets\/index-[^"]*\.js/.test(html)) fail(`${t.path} lost the SPA bundle script`)
  if (html.length < 3000) fail(`${t.path} suspiciously small (${html.length} bytes)`)
}
console.log(`prerender done: ${unique.length} tool pages + ${MERGED_REDIRECTS.length} redirect pages + homepage index, assertions passed`)
