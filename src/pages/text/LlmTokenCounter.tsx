import { useMemo, useState } from 'react'
import { AlertTriangle, Gauge, Info, Layers, RotateCcw, Sparkles, Trash2 } from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  TOKEN_COUNTER_EXAMPLES,
  TOKEN_PROFILES,
  TOKEN_PROFILE_LIST,
  estimateLlmTokens,
  type TokenCategoryKey,
  type TokenProfileId,
} from '../../lib/llmTokenCounter'

function formatNumber(n: number): string {
  return n.toLocaleString('en-US')
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function formatPercent(pct: number): string {
  if (pct === 0) return '0%'
  if (pct < 0.01) return '<0.01%'
  if (pct < 1) return `${pct.toFixed(2)}%`
  return `${pct.toFixed(1)}%`
}

function getUiCopy(language: Language) {
  if (language === 'en-US') {
    return {
      disclaimerTitle: 'Heuristic Estimation Notice',
      disclaimerBody:
        'All token counts are pure client-side heuristic estimates based on character categories (no network requests). Actual counts from proprietary BPE / SentencePiece tokenizers (OpenAI tiktoken, Claude, Gemini, DeepSeek, Qwen) may differ by roughly ±10%–20% and also depend on chat message framing overhead.',
      examplesLabel: 'Examples',
      exampleNames: {
        'zh-en-prompt': 'Bilingual Prompt',
        'code-snippet': 'TypeScript Code',
        'ja-doc': 'Japanese Spec',
        'long-doc': 'Long Log (40 lines)',
      } as Record<string, string>,
      profileLabel: 'Estimation Profile',
      profileLabels: {
        general: 'General (Balanced)',
        gpt4o: 'GPT-4o / o-series',
        claude: 'Claude 3.5 / 4',
        gemini: 'Gemini 2.5',
        deepseek: 'DeepSeek / Qwen',
      } as Record<TokenProfileId, string>,
      reset: 'Reset',
      clear: 'Clear',
      copyReport: 'Copy Report',
      inputTitle: 'Input Text / Prompt',
      inputPlaceholder: 'Paste your prompt, document, JSON, or source code here (supports large texts)...',
      emptyHint: 'Paste or type text above to estimate LLM token count and context window usage.',
      whitespaceHint: 'Input contains only whitespace characters (still consumes tokens in LLMs).',
      kpiEstimatedTokens: 'Estimated Tokens',
      kpiRangePrefix: 'Ref. range (±15%):',
      kpiChars: 'Characters',
      kpiNoSpaces: 'No spaces',
      kpiWords: 'Words (EN + CJK)',
      kpiEnWords: 'EN words',
      kpiLines: 'Lines',
      kpiBytes: 'UTF-8 Size',
      contextTitle: 'Context Window Usage',
      contextSubtitle: 'Estimated occupancy against common LLM context limits',
      remainingLabel: 'Remaining',
      exceededLabel: 'Exceeded by',
      breakdownTitle: 'Character Category Breakdown',
      colCategory: 'Category',
      colChars: 'Chars',
      colCoeff: 'Coeff (tok/ch)',
      colEstTokens: 'Raw Tokens',
      colShare: 'Share',
      categoryLabels: {
        latin: 'English Letters (A–Z)',
        digits: 'Digits (0–9)',
        cjk: 'CJK / Kana / Hangul',
        codeAndPunct: 'Code Symbols & Punctuation',
        whitespace: 'Spaces & Newlines',
        other: 'Emoji & Other Unicode',
      } as Record<TokenCategoryKey, string>,
      comparisonTitle: 'Cross-Model Heuristic Comparison',
      comparisonSubtitle: 'Estimated range across major model tokenizer families',
      colModel: 'Profile',
      colEstimate: 'Estimate',
      colRange: '±15% Range',
      formulaTitle: 'Estimation Coefficients & Methodology',
      formulaBody:
        'Each Unicode code point is classified into one of 6 mutually exclusive categories and multiplied by the active profile coefficient (tokens per character). Raw tokens are summed and rounded up (min 1 for non-empty input), with a ±15% reference band. General baseline: English letters 0.25 (~4 chars/token), Digits 0.35, CJK/Kana 0.65, Code/Punctuation 0.50, Whitespace 0.25, Emoji/Other 1.50.',
      reportHeader: 'LLM Token Estimation Summary (Heuristic)',
    }
  }

  if (language === 'ja-JP') {
    return {
      disclaimerTitle: 'ヒューリスティック推定に関する注意',
      disclaimerBody:
        '本ツールは文字種別に基づく完全クライアントサイドのヒューリスティック推定値です（外部通信なし）。各社固有の BPE / SentencePiece トークナイザー（OpenAI tiktoken、Claude、Gemini、DeepSeek、Qwen 等）の実際のトークン数とは ±10%〜20% 程度の誤差が生じる場合があります。',
      examplesLabel: 'サンプル',
      exampleNames: {
        'zh-en-prompt': '中英混在プロンプト',
        'code-snippet': 'TypeScript コード',
        'ja-doc': '日本語技術ドキュメント',
        'long-doc': '長文ログ（40行）',
      } as Record<string, string>,
      profileLabel: '推定プロファイル',
      profileLabels: {
        general: '汎用（バランス）',
        gpt4o: 'GPT-4o / o系',
        claude: 'Claude 3.5 / 4',
        gemini: 'Gemini 2.5',
        deepseek: 'DeepSeek / Qwen',
      } as Record<TokenProfileId, string>,
      reset: 'リセット',
      clear: 'クリア',
      copyReport: '結果をコピー',
      inputTitle: 'テキスト / プロンプト入力',
      inputPlaceholder: 'プロンプト、ドキュメント、JSON、ソースコードなどを貼り付けてください（長文対応）...',
      emptyHint: 'テキストを入力または貼り付けると、推定トークン数とコンテキスト占有率を計算します。',
      whitespaceHint: '入力は空白・改行文字のみです（LLM では空白もトークンを消費します）。',
      kpiEstimatedTokens: '推定トークン数',
      kpiRangePrefix: '目安範囲（±15%）:',
      kpiChars: '文字数',
      kpiNoSpaces: '空白除く',
      kpiWords: '単語数（英＋CJK）',
      kpiEnWords: '英単語',
      kpiLines: '行数',
      kpiBytes: 'UTF-8 バイト数',
      contextTitle: 'コンテキストウィンドウ占有率',
      contextSubtitle: '主要な LLM コンテキスト上限に対する推定使用率',
      remainingLabel: '残り',
      exceededLabel: '超過',
      breakdownTitle: '文字種別の内訳',
      colCategory: '文字種別',
      colChars: '文字数',
      colCoeff: '係数 (tok/文字)',
      colEstTokens: '換算値',
      colShare: '割合',
      categoryLabels: {
        latin: '英字 (A–Z)',
        digits: '数字 (0–9)',
        cjk: '漢字・仮名・ハングル',
        codeAndPunct: 'コード記号・句読点',
        whitespace: '空白・改行',
        other: '絵文字・その他 Unicode',
      } as Record<TokenCategoryKey, string>,
      comparisonTitle: 'モデル別ヒューリスティック比較',
      comparisonSubtitle: '主要モデル群ごとの推定トークン数目安',
      colModel: 'プロファイル',
      colEstimate: '推定値',
      colRange: '±15% 範囲',
      formulaTitle: '推定係数と計算方式',
      formulaBody:
        '各 Unicode コードポイントを 6 つの排他的な文字種別に分類し、選択中のプロファイル係数（1文字あたりトークン数）を掛けて合算・切り上げ（非空時は最小 1）し、±15% の参考範囲を算出します。汎用基準係数：英字 0.25（約4文字/token）、数字 0.35、CJK/仮名 0.65、コード記号 0.50、空白改行 0.25、絵文字その他 1.50。',
      reportHeader: 'LLM トークン数推定サマリー（ヒューリスティック）',
    }
  }

  return {
    disclaimerTitle: '启发式估算说明（非官方真实分词器）',
    disclaimerBody:
      '本工具采用纯前端字符分类启发式算法进行离线估算（不联网、不上传数据），结果与各厂商真实 BPE / SentencePiece 分词器（OpenAI tiktoken、Claude、Gemini、DeepSeek、Qwen 等）存在约 ±10%–20% 偏差，且未计入对话模板（system/user role）的额外系统 token 开销，仅供长度与上下文窗口预估参考。',
    examplesLabel: '快捷示例',
    exampleNames: {
      'zh-en-prompt': '中英混合 Prompt',
      'code-snippet': 'TypeScript 代码',
      'ja-doc': '日文技术说明',
      'long-doc': '长文本日志（40行）',
    } as Record<string, string>,
    profileLabel: '估算口径',
    profileLabels: {
      general: '通用均衡估算',
      gpt4o: 'GPT-4o / o 系列',
      claude: 'Claude 3.5 / 4',
      gemini: 'Gemini 2.5',
      deepseek: 'DeepSeek / Qwen',
    } as Record<TokenProfileId, string>,
    reset: '重置',
    clear: '清空',
    copyReport: '复制估算结果',
    inputTitle: '输入文本 / Prompt',
    inputPlaceholder: '粘贴 Prompt、文章、JSON 或代码片段（支持长文本，实时估算）...',
    emptyHint: '请在上方输入或粘贴文本，以实时估算 LLM Token 数与上下文窗口占用。',
    whitespaceHint: '当前输入仅包含空格或换行符（大模型分词器同样会为空白字符消耗 Token）。',
    kpiEstimatedTokens: '估算 Token 数',
    kpiRangePrefix: '参考区间（±15%）:',
    kpiChars: '字符数',
    kpiNoSpaces: '不含空白',
    kpiWords: '词数（英+中日韩）',
    kpiEnWords: '英文单词',
    kpiLines: '行数',
    kpiBytes: 'UTF-8 字节',
    contextTitle: '常见上下文窗口占用对照',
    contextSubtitle: '按当前估算 Token 数计算各规格上下文窗口占用百分比',
    remainingLabel: '剩余',
    exceededLabel: '超出',
    breakdownTitle: '字符类别拆解明细',
    colCategory: '字符类别',
    colChars: '字符数',
    colCoeff: '系数 (token/字)',
    colEstTokens: '折算 Token',
    colShare: '占比',
    categoryLabels: {
      latin: '英文字母 (A–Z)',
      digits: '数字 (0–9)',
      cjk: '中文/日文汉字及假名',
      codeAndPunct: '代码符号与英文标点',
      whitespace: '空格与换行',
      other: 'Emoji 及其他 Unicode',
    } as Record<TokenCategoryKey, string>,
    comparisonTitle: '多模型估算口径对比',
    comparisonSubtitle: '同一文本在不同大模型常见分词倾向下的启发式估算值',
    colModel: '模型口径',
    colEstimate: '估算值',
    colRange: '±15% 区间',
    formulaTitle: '估算系数与计算口径说明',
    formulaBody:
      '逐个扫描 Unicode 码点并归入 6 个互斥类别，分别乘以当前口径系数（token/字符）后求和并向上取整（非空文本最小为 1），同时给出 ±15% 参考波动区间。通用均衡口径默认系数：英文字母 0.25（约 4 字母/token）、数字 0.35、中文/日文汉字及假名 0.65、代码符号与标点 0.50、空格与换行 0.25、Emoji 及其他多字节字符 1.50。',
    reportHeader: 'LLM Token 计数估算摘要（启发式估算）',
  }
}

export default function LlmTokenCounter() {
  const { language } = useI18n()
  const ui = useMemo(() => getUiCopy(language), [language])

  const [text, setText] = useState<string>(TOKEN_COUNTER_EXAMPLES[0].text)
  const [profileId, setProfileId] = useState<TokenProfileId>('general')

  const result = useMemo(() => estimateLlmTokens(text, profileId), [text, profileId])
  const activeProfile = TOKEN_PROFILES[profileId]

  const copySummary = useMemo(() => {
    if (!result.ok) return ''
    const lines = [
      ui.reportHeader,
      `${ui.profileLabel}: ${ui.profileLabels[profileId]}`,
      `${ui.kpiEstimatedTokens}: ~${formatNumber(result.estimatedTokens)} (${formatNumber(result.minTokens)} – ${formatNumber(result.maxTokens)})`,
      `${ui.kpiChars}: ${formatNumber(result.stats.charCount)} (${ui.kpiNoSpaces}: ${formatNumber(result.stats.charCountNoSpaces)})`,
      `${ui.kpiWords}: ${formatNumber(result.stats.wordCount)} (${ui.kpiEnWords}: ${formatNumber(result.stats.englishWordCount)})`,
      `${ui.kpiLines}: ${formatNumber(result.stats.lineCount)} | ${ui.kpiBytes}: ${formatNumber(result.stats.utf8Bytes)} B (${formatBytes(result.stats.utf8Bytes)})`,
      '',
      `${ui.contextTitle}:`,
      ...result.contextWindows.map(
        w => `  - ${w.label} (${formatNumber(w.tokens)}): ${formatPercent(w.usagePercent)}`
      ),
    ]
    return lines.join('\n')
  }, [result, ui, profileId])

  const handleReset = () => {
    setText(TOKEN_COUNTER_EXAMPLES[0].text)
    setProfileId('general')
  }

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Prominent Heuristic Disclaimer */}
        <div className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/30 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-amber-900 dark:text-amber-200 space-y-1">
            <div className="font-semibold">{ui.disclaimerTitle}</div>
            <p className="text-amber-800/90 dark:text-amber-300/90 leading-relaxed">
              {ui.disclaimerBody}
            </p>
          </div>
        </div>

        {/* Toolbar: Examples + Profile + Actions */}
        <div className="card p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">
                <Sparkles className="w-3.5 h-3.5" />
                {ui.examplesLabel}:
              </span>
              {TOKEN_COUNTER_EXAMPLES.map(ex => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => setText(ex.text)}
                  className="btn-ghost btn-sm text-xs border border-gray-200 dark:border-gray-700"
                >
                  {ui.exampleNames[ex.id] ?? ex.id}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <CopyButton text={copySummary} label={ui.copyReport} />
              <button
                type="button"
                onClick={handleReset}
                className="btn-ghost btn-sm inline-flex items-center gap-1.5 text-xs"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{ui.reset}</span>
              </button>
              <button
                type="button"
                onClick={() => setText('')}
                disabled={text.length === 0}
                className="btn-ghost btn-sm inline-flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{ui.clear}</span>
              </button>
            </div>
          </div>

          {/* Profile selector */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">
              <Gauge className="w-3.5 h-3.5" />
              {ui.profileLabel}:
            </span>
            {TOKEN_PROFILE_LIST.map(p => {
              const active = p.id === profileId
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setProfileId(p.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
                    active
                      ? 'bg-brand-600 text-white border-brand-600'
                      : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                  }`}
                >
                  {ui.profileLabels[p.id]}
                </button>
              )
            })}
          </div>
        </div>

        {/* Input Textarea */}
        <div className="card p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="llm-token-input" className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {ui.inputTitle}
            </label>
            <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">
              {formatNumber(result.stats.charCount)} chars · {formatBytes(result.stats.utf8Bytes)}
            </span>
          </div>
          <textarea
            id="llm-token-input"
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder={ui.inputPlaceholder}
            rows={9}
            spellCheck={false}
            className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/70 p-3 text-sm font-mono text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500 resize-y"
          />
          {!result.ok && result.errorCode === 'EMPTY_INPUT' && (
            <p className="text-sm text-gray-500 dark:text-gray-400 pt-1">{ui.emptyHint}</p>
          )}
          {result.ok && result.stats.isWhitespaceOnly && (
            <p className="text-xs text-amber-600 dark:text-amber-400 pt-1">{ui.whitespaceHint}</p>
          )}
        </div>

        {/* KPI Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="card p-4 border-brand-200 dark:border-brand-800 bg-brand-50/40 dark:bg-brand-950/20 col-span-2 sm:col-span-3 lg:col-span-1">
            <div className="text-xs font-medium text-brand-700 dark:text-brand-300">
              {ui.kpiEstimatedTokens}
            </div>
            <div className="mt-1 text-2xl font-bold font-mono text-brand-700 dark:text-brand-300">
              {result.ok ? `~${formatNumber(result.estimatedTokens)}` : '0'}
            </div>
            <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 font-mono">
              {result.ok
                ? `${ui.kpiRangePrefix} ${formatNumber(result.minTokens)}–${formatNumber(result.maxTokens)}`
                : '—'}
            </div>
          </div>

          <div className="card p-4">
            <div className="text-xs font-medium text-gray-500 dark:text-gray-400">{ui.kpiChars}</div>
            <div className="mt-1 text-xl font-bold font-mono text-gray-900 dark:text-gray-100">
              {formatNumber(result.stats.charCount)}
            </div>
            <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 font-mono">
              {ui.kpiNoSpaces}: {formatNumber(result.stats.charCountNoSpaces)}
            </div>
          </div>

          <div className="card p-4">
            <div className="text-xs font-medium text-gray-500 dark:text-gray-400">{ui.kpiWords}</div>
            <div className="mt-1 text-xl font-bold font-mono text-gray-900 dark:text-gray-100">
              {formatNumber(result.stats.wordCount)}
            </div>
            <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 font-mono">
              {ui.kpiEnWords}: {formatNumber(result.stats.englishWordCount)}
            </div>
          </div>

          <div className="card p-4">
            <div className="text-xs font-medium text-gray-500 dark:text-gray-400">{ui.kpiLines}</div>
            <div className="mt-1 text-xl font-bold font-mono text-gray-900 dark:text-gray-100">
              {formatNumber(result.stats.lineCount)}
            </div>
            <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 font-mono">
              raw: {result.rawTokens.toFixed(2)}
            </div>
          </div>

          <div className="card p-4">
            <div className="text-xs font-medium text-gray-500 dark:text-gray-400">{ui.kpiBytes}</div>
            <div className="mt-1 text-xl font-bold font-mono text-gray-900 dark:text-gray-100">
              {formatNumber(result.stats.utf8Bytes)}
            </div>
            <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 font-mono">
              {formatBytes(result.stats.utf8Bytes)}
            </div>
          </div>
        </div>

        {/* Context Window Utilization */}
        <div className="card p-4 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <Layers className="w-4 h-4 text-brand-500" />
                {ui.contextTitle}
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{ui.contextSubtitle}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {result.contextWindows.map(w => {
              const barColor =
                w.status === 'danger'
                  ? 'bg-red-500'
                  : w.status === 'warning'
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'

              return (
                <div
                  key={w.id}
                  className="rounded-lg border border-gray-200 dark:border-gray-800 p-3 space-y-2 bg-gray-50/50 dark:bg-gray-900/40"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <span className="font-bold text-sm text-gray-900 dark:text-gray-100">
                        {w.label}
                      </span>
                      <span className="ml-1.5 text-xs text-gray-500 dark:text-gray-400 font-mono">
                        ({formatNumber(w.tokens)})
                      </span>
                    </div>
                    <span
                      className={`text-xs font-mono font-semibold ${
                        w.status === 'danger'
                          ? 'text-red-600 dark:text-red-400'
                          : w.status === 'warning'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {formatPercent(w.usagePercent)}
                    </span>
                  </div>

                  <div className="w-full h-2 rounded-full bg-gray-200 dark:bg-gray-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                      style={{ width: `${w.clampedPercent}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span className="truncate">{w.modelsHint}</span>
                    <span className="font-mono flex-shrink-0 ml-2">
                      {w.isExceeded
                        ? `${ui.exceededLabel} ${formatNumber(Math.abs(w.remainingTokens))}`
                        : `${ui.remainingLabel} ${formatNumber(w.remainingTokens)}`}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Category Breakdown & Cross-Model Comparison */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="card p-4 lg:col-span-2 space-y-3">
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
              {ui.breakdownTitle}
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-800 text-left text-xs text-gray-500 dark:text-gray-400">
                    <th className="py-2 pr-3 font-medium">{ui.colCategory}</th>
                    <th className="py-2 px-3 font-medium text-right">{ui.colChars}</th>
                    <th className="py-2 px-3 font-medium text-right">{ui.colCoeff}</th>
                    <th className="py-2 px-3 font-medium text-right">{ui.colEstTokens}</th>
                    <th className="py-2 pl-3 font-medium text-right">{ui.colShare}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                  {result.breakdown.map(item => (
                    <tr key={item.key}>
                      <td className="py-2.5 pr-3 font-medium text-gray-800 dark:text-gray-200">
                        {ui.categoryLabels[item.key]}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-gray-700 dark:text-gray-300">
                        {formatNumber(item.charCount)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-gray-500 dark:text-gray-400">
                        ×{item.coefficient.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold text-gray-900 dark:text-gray-100">
                        {item.rawTokens.toFixed(2)}
                      </td>
                      <td className="py-2.5 pl-3 text-right font-mono text-xs text-gray-600 dark:text-gray-400">
                        {formatPercent(item.sharePercent)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card p-4 space-y-3">
            <div>
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.comparisonTitle}
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {ui.comparisonSubtitle}
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-800 text-left text-xs text-gray-500 dark:text-gray-400">
                    <th className="py-2 pr-2 font-medium">{ui.colModel}</th>
                    <th className="py-2 px-2 font-medium text-right">{ui.colEstimate}</th>
                    <th className="py-2 pl-2 font-medium text-right">{ui.colRange}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                  {result.modelComparison.map(item => {
                    const isCurrent = item.profileId === profileId
                    return (
                      <tr
                        key={item.profileId}
                        onClick={() => setProfileId(item.profileId)}
                        className={`cursor-pointer transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/50 ${
                          isCurrent ? 'bg-brand-50/50 dark:bg-brand-950/30' : ''
                        }`}
                      >
                        <td className="py-2.5 pr-2 font-medium text-gray-800 dark:text-gray-200">
                          {ui.profileLabels[item.profileId]}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono font-semibold text-gray-900 dark:text-gray-100">
                          {result.ok ? `~${formatNumber(item.estimatedTokens)}` : '0'}
                        </td>
                        <td className="py-2.5 pl-2 text-right font-mono text-xs text-gray-500 dark:text-gray-400">
                          {result.ok
                            ? `${formatNumber(item.minTokens)}–${formatNumber(item.maxTokens)}`
                            : '—'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Formula / Methodology Reference Card */}
        <div className="card p-4 space-y-2">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
            <Info className="w-4 h-4 text-brand-500" />
            {ui.formulaTitle}
          </h3>
          <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
            {ui.formulaBody}
          </p>
          <div className="pt-1 flex flex-wrap gap-2 text-xs font-mono text-gray-600 dark:text-gray-400">
            <span className="px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800">
              latin: {activeProfile.coefficients.latin.toFixed(2)}
            </span>
            <span className="px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800">
              digits: {activeProfile.coefficients.digits.toFixed(2)}
            </span>
            <span className="px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800">
              cjk: {activeProfile.coefficients.cjk.toFixed(2)}
            </span>
            <span className="px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800">
              code/punct: {activeProfile.coefficients.codeAndPunct.toFixed(2)}
            </span>
            <span className="px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800">
              whitespace: {activeProfile.coefficients.whitespace.toFixed(2)}
            </span>
            <span className="px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800">
              other/emoji: {activeProfile.coefficients.other.toFixed(2)}
            </span>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
