#!/usr/bin/env node
// Self-test for src/data/toolGuides.json:
// 1. Every guide ID exists in src/lib/toolRegistry.ts
// 2. Every relatedToolId exists in toolRegistry, is unique, not self, count 4-6
// 3. Every guide has complete zh-CN / en-US / ja-JP steps, FAQs (3-4), and example
// 4. Optional --check-dist verifies prerendered dist/<path>/index.html contains guide content
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const registrySrc = readFileSync(join(root, 'src/lib/toolRegistry.ts'), 'utf8')
const guides = JSON.parse(readFileSync(join(root, 'src/data/toolGuides.json'), 'utf8'))
const checkDist = process.argv.includes('--check-dist')

const toolMap = new Map()
for (const line of registrySrc.split('\n')) {
  const m = line.match(/\{\s*id:\s*'([^']+)',\s*name:\s*'((?:[^'\\]|\\.)+)',\s*description:\s*'((?:[^'\\]|\\.)*)',\s*path:\s*'([^']+)'/)
  if (m) toolMap.set(m[1], { id: m[1], name: m[2], path: m[4] })
}

const errors = []
const requiredLocales = ['zh-CN', 'en-US', 'ja-JP']
const guideIds = Object.keys(guides)

if (guideIds.length === 0) errors.push('toolGuides.json is empty')

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

for (const id of guideIds) {
  const tool = toolMap.get(id)
  if (!tool) {
    errors.push(`Guide tool id "${id}" does not exist in toolRegistry.ts`)
    continue
  }

  const entry = guides[id]
  const related = entry.relatedToolIds
  if (!Array.isArray(related) || related.length < 4 || related.length > 6) {
    errors.push(`[${id}] relatedToolIds must contain 4-6 items (got ${Array.isArray(related) ? related.length : 'non-array'})`)
  } else {
    const seen = new Set()
    for (const relId of related) {
      if (relId === id) errors.push(`[${id}] relatedToolIds must not reference itself`)
      if (seen.has(relId)) errors.push(`[${id}] duplicate relatedToolId "${relId}"`)
      seen.add(relId)
      if (!toolMap.has(relId)) {
        errors.push(`[${id}] dead relatedToolId "${relId}" (not in toolRegistry.ts)`)
      }
    }
  }

  for (const locale of requiredLocales) {
    const content = entry.locales?.[locale]
    if (!content) {
      errors.push(`[${id}] missing locale "${locale}"`)
      continue
    }
    if (!Array.isArray(content.steps) || content.steps.length < 3) {
      errors.push(`[${id}][${locale}] steps must have at least 3 items`)
    } else if (content.steps.some(s => typeof s !== 'string' || !s.trim())) {
      errors.push(`[${id}][${locale}] contains empty step`)
    }

    if (!Array.isArray(content.faqs) || content.faqs.length < 3 || content.faqs.length > 4) {
      errors.push(`[${id}][${locale}] faqs must have 3-4 items (got ${Array.isArray(content.faqs) ? content.faqs.length : 'non-array'})`)
    } else if (content.faqs.some(f => !f?.q?.trim() || !f?.a?.trim())) {
      errors.push(`[${id}][${locale}] contains FAQ with empty question or answer`)
    }

    const ex = content.example
    if (!ex || !ex.title?.trim() || !ex.description?.trim() || !ex.input?.trim() || !ex.output?.trim()) {
      errors.push(`[${id}][${locale}] example is missing title/description/input/output`)
    }
  }

  if (checkDist) {
    const htmlPath = join(root, 'dist', tool.path, 'index.html')
    if (!existsSync(htmlPath)) {
      errors.push(`[${id}] missing prerendered HTML: ${htmlPath}`)
    } else {
      const html = readFileSync(htmlPath, 'utf8')
      const zh = entry.locales['zh-CN']
      const en = entry.locales['en-US']
      const ja = entry.locales['ja-JP']
      if (!html.includes(esc(zh.steps[0]))) errors.push(`[${id}] dist HTML missing zh-CN step 1`)
      if (!html.includes(esc(zh.faqs[0].q))) errors.push(`[${id}] dist HTML missing zh-CN FAQ 1`)
      if (!html.includes(esc(en.faqs[0].q))) errors.push(`[${id}] dist HTML missing en-US FAQ 1`)
      if (!html.includes(esc(ja.faqs[0].q))) errors.push(`[${id}] dist HTML missing ja-JP FAQ 1`)
      if (!html.includes(esc(zh.example.input))) errors.push(`[${id}] dist HTML missing example input`)
      for (const relId of entry.relatedToolIds) {
        const relTool = toolMap.get(relId)
        if (relTool && !html.includes(`https://zapbits.xyz/tools${relTool.path}/`)) {
          errors.push(`[${id}] dist HTML missing related link to ${relId} (${relTool.path}/)`)
        }
      }
    }
  }
}

if (errors.length > 0) {
  console.error(`verify-tool-guides FAILED (${errors.length} error(s)):`)
  for (const err of errors) console.error(`  - ${err}`)
  process.exit(1)
}

console.log(`verify-tool-guides PASSED: ${guideIds.length} guides validated (registry=${toolMap.size} tools, checkDist=${checkDist})`)
