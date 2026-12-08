export type DiffMode = 'line' | 'word'

export interface DiffOptions {
  mode: DiffMode
  ignoreTrailingWhitespace: boolean
  ignoreCase: boolean
  ignoreEmptyLines: boolean
}

export const DEFAULT_DIFF_OPTIONS: DiffOptions = {
  mode: 'line',
  ignoreTrailingWhitespace: false,
  ignoreCase: false,
  ignoreEmptyLines: false,
}

export interface DiffSegment {
  text: string
  type: 'equal' | 'added' | 'removed'
}

export type DiffRowType = 'equal' | 'added' | 'removed' | 'modified'

export interface DiffRow {
  id: number
  type: DiffRowType
  leftLineNumber: number | null
  rightLineNumber: number | null
  leftText: string | null
  rightText: string | null
  leftSegments: DiffSegment[] | null
  rightSegments: DiffSegment[] | null
  hunkIndex: number | null
}

export interface DiffStats {
  addedLines: number
  removedLines: number
  modifiedLines: number
  unchangedLines: number
  totalLeftLines: number
  totalRightLines: number
  diffHunks: number
  similarity: number
}

export interface DiffResult {
  rows: DiffRow[]
  hunkStartRowIds: number[]
  stats: DiffStats
  isEmpty: boolean
  isIdentical: boolean
}

export interface DiffReportLabels {
  title: string
  modeLabel: string
  modeValue: string
  optionsLabel: string
  optionsNone: string
  optionTrimTrailing: string
  optionIgnoreCase: string
  optionIgnoreEmpty: string
  similarityLabel: string
  addedLabel: string
  removedLabel: string
  modifiedLabel: string
  unchangedLabel: string
  identicalNotice: string
  emptyNotice: string
}

interface LineEntry {
  lineNumber: number
  raw: string
  normalized: string
}

interface EditOp<T> {
  type: 'equal' | 'delete' | 'insert'
  left?: T
  right?: T
}

const MAX_MYERS_D = 2500

/**
 * Compute shortest edit script using Myers O((N+M)*D) diff algorithm
 * with common prefix/suffix trimming and bounded trace memory.
 */
export function myersDiff<T>(
  a: readonly T[],
  b: readonly T[],
  equals: (x: T, y: T) => boolean
): EditOp<T>[] {
  const nTotal = a.length
  const mTotal = b.length

  let prefix = 0
  while (prefix < nTotal && prefix < mTotal && equals(a[prefix], b[prefix])) {
    prefix++
  }

  let suffix = 0
  while (
    suffix < nTotal - prefix &&
    suffix < mTotal - prefix &&
    equals(a[nTotal - 1 - suffix], b[mTotal - 1 - suffix])
  ) {
    suffix++
  }

  const aMid = a.slice(prefix, nTotal - suffix)
  const bMid = b.slice(prefix, mTotal - suffix)
  const n = aMid.length
  const m = bMid.length

  const ops: EditOp<T>[] = []
  for (let i = 0; i < prefix; i++) {
    ops.push({ type: 'equal', left: a[i], right: b[i] })
  }

  if (n === 0 && m === 0) {
    // Nothing in middle
  } else if (n === 0) {
    for (let j = 0; j < m; j++) {
      ops.push({ type: 'insert', right: bMid[j] })
    }
  } else if (m === 0) {
    for (let i = 0; i < n; i++) {
      ops.push({ type: 'delete', left: aMid[i] })
    }
  } else {
    const midOps = myersCore(aMid, bMid, equals)
    for (const op of midOps) {
      ops.push(op)
    }
  }

  for (let i = 0; i < suffix; i++) {
    const ai = nTotal - suffix + i
    const bi = mTotal - suffix + i
    ops.push({ type: 'equal', left: a[ai], right: b[bi] })
  }

  return ops
}

function myersCore<T>(
  a: readonly T[],
  b: readonly T[],
  equals: (x: T, y: T) => boolean
): EditOp<T>[] {
  const n = a.length
  const m = b.length
  const max = n + m
  const dLimit = Math.min(max, MAX_MYERS_D)
  const v = new Int32Array(2 * max + 1)
  v[1 + max] = 0

  // Each trace[d] stores only indices k in [-d, d] (length 2*d + 1)
  const trace: Int32Array[] = []
  let foundD = -1

  for (let d = 0; d <= dLimit; d++) {
    trace.push(v.slice(max - d, max + d + 1))
    for (let k = -d; k <= d; k += 2) {
      let x: number
      if (k === -d || (k !== d && v[k - 1 + max] < v[k + 1 + max])) {
        x = v[k + 1 + max]
      } else {
        x = v[k - 1 + max] + 1
      }
      let y = x - k
      while (x < n && y < m && equals(a[x], b[y])) {
        x++
        y++
      }
      v[k + max] = x
      if (x >= n && y >= m) {
        foundD = d
        break
      }
    }
    if (foundD !== -1) break
  }

  // Fallback for extraordinarily divergent massive inputs
  if (foundD === -1) {
    const fallback: EditOp<T>[] = []
    for (let i = 0; i < n; i++) fallback.push({ type: 'delete', left: a[i] })
    for (let j = 0; j < m; j++) fallback.push({ type: 'insert', right: b[j] })
    return fallback
  }

  const reversed: EditOp<T>[] = []
  let x = n
  let y = m

  for (let d = foundD; d > 0; d--) {
    const prevV = trace[d]
    const k = x - y
    const getPrev = (diag: number) => prevV[diag + d]

    let prevK: number
    if (k === -d || (k !== d && getPrev(k - 1) < getPrev(k + 1))) {
      prevK = k + 1
    } else {
      prevK = k - 1
    }

    const prevX = getPrev(prevK)
    const prevY = prevX - prevK
    const xStart = prevK === k + 1 ? prevX : prevX + 1
    const yStart = xStart - k

    while (x > xStart && y > yStart) {
      x--
      y--
      reversed.push({ type: 'equal', left: a[x], right: b[y] })
    }

    if (xStart > prevX) {
      reversed.push({ type: 'delete', left: a[prevX] })
    } else {
      reversed.push({ type: 'insert', right: b[prevY] })
    }

    x = prevX
    y = prevY
  }

  while (x > 0 && y > 0) {
    x--
    y--
    reversed.push({ type: 'equal', left: a[x], right: b[y] })
  }

  reversed.reverse()
  return reversed
}

function normalizeLine(raw: string, options: DiffOptions): string {
  let result = raw
  if (options.ignoreTrailingWhitespace) {
    result = result.replace(/[ \t]+$/, '')
  }
  if (options.ignoreCase) {
    result = result.toLowerCase()
  }
  return result
}

function prepareLines(text: string, options: DiffOptions): LineEntry[] {
  if (text === '') return []
  const rawLines = text.replace(/\r\n?/g, '\n').split('\n')
  const entries: LineEntry[] = []

  for (let i = 0; i < rawLines.length; i++) {
    const raw = rawLines[i]
    if (options.ignoreEmptyLines && raw.trim() === '') {
      continue
    }
    entries.push({
      lineNumber: i + 1,
      raw,
      normalized: normalizeLine(raw, options),
    })
  }
  return entries
}

function tokenizeLine(line: string): string[] {
  if (line === '') return []
  // Split into whitespace runs, ASCII word runs, single CJK chars, or single punctuation/other chars
  return line.match(/\s+|[A-Za-z0-9_]+|[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]|[^\sA-Za-z0-9_\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g) ?? [line]
}

function mergeSegments(segments: DiffSegment[]): DiffSegment[] {
  const merged: DiffSegment[] = []
  for (const seg of segments) {
    if (!seg.text) continue
    const last = merged[merged.length - 1]
    if (last && last.type === seg.type) {
      last.text += seg.text
    } else {
      merged.push({ ...seg })
    }
  }
  return merged
}

function computeInlineWordDiff(
  leftRaw: string,
  rightRaw: string,
  options: DiffOptions
): {
  leftSegments: DiffSegment[]
  rightSegments: DiffSegment[]
  similarity: number
} {
  const leftText = options.ignoreTrailingWhitespace
    ? leftRaw.replace(/[ \t]+$/, '')
    : leftRaw
  const rightText = options.ignoreTrailingWhitespace
    ? rightRaw.replace(/[ \t]+$/, '')
    : rightRaw

  const leftTokens = tokenizeLine(leftText)
  const rightTokens = tokenizeLine(rightText)

  if (leftTokens.length === 0 && rightTokens.length === 0) {
    return { leftSegments: [], rightSegments: [], similarity: 1 }
  }

  const ops = myersDiff(leftTokens, rightTokens, (x, y) =>
    options.ignoreCase ? x.toLowerCase() === y.toLowerCase() : x === y
  )

  const leftSegments: DiffSegment[] = []
  const rightSegments: DiffSegment[] = []
  let matchedCount = 0

  for (const op of ops) {
    if (op.type === 'equal') {
      leftSegments.push({ text: op.left!, type: 'equal' })
      rightSegments.push({ text: op.right!, type: 'equal' })
      matchedCount++
    } else if (op.type === 'delete') {
      leftSegments.push({ text: op.left!, type: 'removed' })
    } else {
      rightSegments.push({ text: op.right!, type: 'added' })
    }
  }

  const totalTokens = leftTokens.length + rightTokens.length
  const similarity = totalTokens === 0 ? 1 : (2 * matchedCount) / totalTokens

  return {
    leftSegments: mergeSegments(leftSegments),
    rightSegments: mergeSegments(rightSegments),
    similarity,
  }
}

export function computeDiff(
  leftRaw: string,
  rightRaw: string,
  options: DiffOptions
): DiffResult {
  const isEmpty = leftRaw.length === 0 && rightRaw.length === 0
  if (isEmpty) {
    return {
      rows: [],
      hunkStartRowIds: [],
      stats: {
        addedLines: 0,
        removedLines: 0,
        modifiedLines: 0,
        unchangedLines: 0,
        totalLeftLines: 0,
        totalRightLines: 0,
        diffHunks: 0,
        similarity: 100,
      },
      isEmpty: true,
      isIdentical: false,
    }
  }

  const leftEntries = prepareLines(leftRaw, options)
  const rightEntries = prepareLines(rightRaw, options)

  const ops = myersDiff(
    leftEntries,
    rightEntries,
    (x, y) => x.normalized === y.normalized
  )

  const rows: DiffRow[] = []
  const hunkStartRowIds: number[] = []
  let addedLines = 0
  let removedLines = 0
  let modifiedLines = 0
  let unchangedLines = 0
  let matchedScore = 0
  let currentHunkIndex = -1

  let idx = 0
  while (idx < ops.length) {
    const op = ops[idx]
    if (op.type === 'equal') {
      rows.push({
        id: rows.length,
        type: 'equal',
        leftLineNumber: op.left!.lineNumber,
        rightLineNumber: op.right!.lineNumber,
        leftText: op.left!.raw,
        rightText: op.right!.raw,
        leftSegments: null,
        rightSegments: null,
        hunkIndex: null,
      })
      unchangedLines++
      matchedScore += 1
      idx++
      continue
    }

    // Collect contiguous delete/insert block into a single diff hunk
    const deletes: LineEntry[] = []
    const inserts: LineEntry[] = []
    while (idx < ops.length && ops[idx].type !== 'equal') {
      if (ops[idx].type === 'delete') {
        deletes.push(ops[idx].left!)
      } else {
        inserts.push(ops[idx].right!)
      }
      idx++
    }

    currentHunkIndex++
    hunkStartRowIds.push(rows.length)

    const pairedCount = Math.min(deletes.length, inserts.length)
    for (let k = 0; k < pairedCount; k++) {
      const leftEntry = deletes[k]
      const rightEntry = inserts[k]
      const inline = computeInlineWordDiff(leftEntry.raw, rightEntry.raw, options)
      rows.push({
        id: rows.length,
        type: 'modified',
        leftLineNumber: leftEntry.lineNumber,
        rightLineNumber: rightEntry.lineNumber,
        leftText: leftEntry.raw,
        rightText: rightEntry.raw,
        leftSegments: options.mode === 'word' ? inline.leftSegments : null,
        rightSegments: options.mode === 'word' ? inline.rightSegments : null,
        hunkIndex: currentHunkIndex,
      })
      modifiedLines++
      matchedScore += inline.similarity
    }

    for (let k = pairedCount; k < deletes.length; k++) {
      const leftEntry = deletes[k]
      rows.push({
        id: rows.length,
        type: 'removed',
        leftLineNumber: leftEntry.lineNumber,
        rightLineNumber: null,
        leftText: leftEntry.raw,
        rightText: null,
        leftSegments: null,
        rightSegments: null,
        hunkIndex: currentHunkIndex,
      })
      removedLines++
    }

    for (let k = pairedCount; k < inserts.length; k++) {
      const rightEntry = inserts[k]
      rows.push({
        id: rows.length,
        type: 'added',
        leftLineNumber: null,
        rightLineNumber: rightEntry.lineNumber,
        leftText: null,
        rightText: rightEntry.raw,
        leftSegments: null,
        rightSegments: null,
        hunkIndex: currentHunkIndex,
      })
      addedLines++
    }
  }

  const hasDiff = addedLines > 0 || removedLines > 0 || modifiedLines > 0
  const totalLines = leftEntries.length + rightEntries.length
  let similarity = 100
  if (hasDiff) {
    const rawPercent = totalLines === 0 ? 0 : ((2 * matchedScore) / totalLines) * 100
    similarity = Math.min(99.9, Math.max(0, Math.round(rawPercent * 10) / 10))
  }

  return {
    rows,
    hunkStartRowIds,
    stats: {
      addedLines,
      removedLines,
      modifiedLines,
      unchangedLines,
      totalLeftLines: leftEntries.length,
      totalRightLines: rightEntries.length,
      diffHunks: hunkStartRowIds.length,
      similarity,
    },
    isEmpty: false,
    isIdentical: !hasDiff,
  }
}

export function buildDiffSummaryText(
  result: DiffResult,
  options: DiffOptions,
  labels: DiffReportLabels
): string {
  if (result.isEmpty) {
    return labels.emptyNotice
  }

  const activeOptions: string[] = []
  if (options.ignoreTrailingWhitespace) activeOptions.push(labels.optionTrimTrailing)
  if (options.ignoreCase) activeOptions.push(labels.optionIgnoreCase)
  if (options.ignoreEmptyLines) activeOptions.push(labels.optionIgnoreEmpty)

  const header = [
    `=== ${labels.title} ===`,
    `${labels.modeLabel}: ${labels.modeValue}`,
    `${labels.optionsLabel}: ${activeOptions.length > 0 ? activeOptions.join(', ') : labels.optionsNone}`,
    `${labels.similarityLabel}: ${result.stats.similarity}%`,
    `+${result.stats.addedLines} ${labels.addedLabel} | -${result.stats.removedLines} ${labels.removedLabel} | ~${result.stats.modifiedLines} ${labels.modifiedLabel} | =${result.stats.unchangedLines} ${labels.unchangedLabel}`,
    '',
  ]

  if (result.isIdentical) {
    header.push(labels.identicalNotice)
    return header.join('\n')
  }

  const body = result.rows.map((row) => {
    const lNum = row.leftLineNumber !== null ? String(row.leftLineNumber).padStart(4, ' ') : '   -'
    const rNum = row.rightLineNumber !== null ? String(row.rightLineNumber).padStart(4, ' ') : '   -'
    if (row.type === 'equal') {
      return `  [${lNum} | ${rNum}] ${row.leftText ?? ''}`
    }
    if (row.type === 'removed') {
      return `- [${lNum} | ${rNum}] ${row.leftText ?? ''}`
    }
    if (row.type === 'added') {
      return `+ [${lNum} | ${rNum}] ${row.rightText ?? ''}`
    }
    return [
      `~ [${lNum} |    -] - ${row.leftText ?? ''}`,
      `~ [   - | ${rNum}] + ${row.rightText ?? ''}`,
    ].join('\n')
  })

  return [...header, ...body].join('\n')
}

export interface DiffSamplePair {
  id: 'code' | 'copy'
  left: string
  right: string
}

export function getDiffSamples(language: string): Record<'code' | 'copy', DiffSamplePair> {
  const codeSample: DiffSamplePair = {
    id: 'code',
    left: [
      'export interface RequestConfig {',
      '  endpoint: string',
      '  timeoutMs: number',
      '  retries: number',
      '}',
      '',
      'export async function fetchUser(id: string, config: RequestConfig) {',
      '  const url = `${config.endpoint}/users/${id}`',
      '  const res = await fetch(url)',
      '  if (!res.ok) {',
      '    throw new Error("Request failed")',
      '  }',
      '  return res.json()',
      '}',
    ].join('\n'),
    right: [
      'export interface RequestConfig {',
      '  endpoint: string',
      '  timeoutMs: number',
      '  retries: number',
      '  headers?: Record<string, string>',
      '}',
      '',
      'export async function fetchUser(id: string, config: RequestConfig) {',
      '  const url = `${config.endpoint}/v2/users/${encodeURIComponent(id)}`',
      '  const res = await fetch(url, { headers: config.headers })',
      '  if (!res.ok) {',
      '    throw new Error(`Request failed: ${res.status}`)',
      '  }',
      '  return res.json()',
      '}',
    ].join('\n'),
  }

  if (language === 'en-US') {
    return {
      code: codeSample,
      copy: {
        id: 'copy',
        left: [
          'DevToolBox v2.3 Release Notes',
          '',
          'Highlights:',
          '- Added 5 new format converters for daily workflows.',
          '- Improved JSON formatter performance on medium files.',
          '- Fixed minor alignment issues in mobile navigation.',
          '',
          'Feedback: Please email support@example.com for bug reports.',
        ].join('\n'),
        right: [
          'DevToolBox v2.4 Release Notes',
          '',
          'Highlights:',
          '- Added 8 new format converters and text utilities for daily workflows.',
          '- Improved JSON formatter performance on large files (up to 5x faster).',
          '- Added full dark mode polish for mobile navigation.',
          '- Introduced client-side Text Diff Checker with word-level highlights.',
          '',
          'Feedback: Open an issue on GitHub or email support@example.com.',
        ].join('\n'),
      },
    }
  }

  if (language === 'ja-JP') {
    return {
      code: codeSample,
      copy: {
        id: 'copy',
        left: [
          'DevToolBox v2.3 リリースノート',
          '',
          '主な変更点：',
          '・日常業務向けのフォーマット変換ツールを 5 件追加しました。',
          '・中規模 JSON ファイルの整形パフォーマンスを改善しました。',
          '・モバイルナビゲーションの軽微な表示崩れを修正しました。',
          '',
          'お問い合わせ：不具合報告は support@example.com までご連絡ください。',
        ].join('\n'),
        right: [
          'DevToolBox v2.4 リリースノート',
          '',
          '主な変更点：',
          '・日常業務向けのフォーマット変換・テキストツールを 8 件追加しました。',
          '・大容量 JSON ファイルの整形パフォーマンスを大幅に改善しました（最大 5 倍高速化）。',
          '・ダークモード対応とモバイルナビゲーションの操作性を向上しました。',
          '・単語単位ハイライト対応のテキスト差分比較ツールを新規追加しました。',
          '',
          'お問い合わせ：GitHub Issue または support@example.com までご連絡ください。',
        ].join('\n'),
      },
    }
  }

  return {
    code: codeSample,
    copy: {
      id: 'copy',
      left: [
        'DevToolBox v2.3 更新公告',
        '',
        '本次更新内容：',
        '1. 新增 5 个常用格式转换工具，提升日常开发效率。',
        '2. 优化中等体积 JSON 数据的格式化速度。',
        '3. 修复移动端导航栏的若干样式对齐问题。',
        '',
        '问题反馈：如遇异常请发送邮件至 support@example.com。',
      ].join('\n'),
      right: [
        'DevToolBox v2.4 更新公告',
        '',
        '本次更新内容：',
        '1. 新增 8 个常用格式转换与文本处理工具，覆盖更多日常开发场景。',
        '2. 大幅优化大体积 JSON 数据的格式化与校验速度（最高提速 5 倍）。',
        '3. 全面打磨深色模式与移动端交互体验。',
        '4. 上线纯前端文本差异对比工具，支持行级与词级精准高亮。',
        '',
        '问题反馈：欢迎在 GitHub 提交 Issue 或联系 support@example.com。',
      ].join('\n'),
    },
  }
}
