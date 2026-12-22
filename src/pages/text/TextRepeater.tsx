import { useCallback, useMemo, useState } from 'react'
import {
  AlertCircle,
  Hash,
  Info,
  Repeat,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  DEFAULT_TEXT_REPEATER_OPTIONS,
  TEXT_REPEATER_LIMITS,
  TEXT_REPEATER_PRESETS,
  repeatText,
  type SeparatorMode,
  type TextRepeaterError,
  type TextRepeaterPreset,
} from '../../lib/textRepeater'

type UiLang = 'zh-CN' | 'en-US' | 'ja-JP'

const QUICK_COUNTS = [5, 10, 50, 100, 500] as const

function parseNumberInput(raw: string): number {
  const trimmed = raw.trim()
  if (trimmed === '') return Number.NaN
  return Number(trimmed)
}

export default function TextRepeater() {
  const { language: appLang } = useI18n()
  const lang: UiLang =
    appLang === 'en-US' || appLang === 'ja-JP' ? appLang : 'zh-CN'

  const [text, setText] = useState<string>(DEFAULT_TEXT_REPEATER_OPTIONS.text)
  const [countRaw, setCountRaw] = useState<string>(
    String(DEFAULT_TEXT_REPEATER_OPTIONS.count)
  )
  const [separatorMode, setSeparatorMode] = useState<SeparatorMode>(
    DEFAULT_TEXT_REPEATER_OPTIONS.separatorMode
  )
  const [customSeparator, setCustomSeparator] = useState<string>(
    DEFAULT_TEXT_REPEATER_OPTIONS.customSeparator ?? ', '
  )
  const [addNumbering, setAddNumbering] = useState<boolean>(
    Boolean(DEFAULT_TEXT_REPEATER_OPTIONS.addNumbering)
  )
  const [trimInput, setTrimInput] = useState<boolean>(
    Boolean(DEFAULT_TEXT_REPEATER_OPTIONS.trimInput)
  )

  const ui = useMemo(() => {
    if (lang === 'en-US') {
      return {
        presetsLabel: 'Quick Presets',
        presetNames: {
          'numbered-list': 'Numbered List (10x)',
          'social-burst': 'Emoji Burst (20x)',
          'sql-placeholders': 'SQL Placeholders (12x)',
          'divider-line': 'Divider Line (50x)',
          'mock-logs': 'Mock Log Lines (8x)',
        } as Record<string, string>,
        inputTitle: 'Source Text',
        inputPlaceholder: 'Enter or paste text to repeat...',
        clearInput: 'Clear',
        reset: 'Reset',
        countLabel: 'Repeat Count',
        countHint: `Range: ${TEXT_REPEATER_LIMITS.MIN_COUNT.toLocaleString()} – ${TEXT_REPEATER_LIMITS.MAX_COUNT.toLocaleString()}`,
        separatorLabel: 'Separator',
        sepNone: 'None',
        sepSpace: 'Space',
        sepNewline: 'Newline',
        sepCustom: 'Custom',
        customSepLabel: 'Custom Separator',
        customSepPlaceholder: 'e.g. , or | or ---',
        optionsLabel: 'Options',
        addNumberingLabel: 'Add numbering (1. 2. 3. ...)',
        trimInputLabel: 'Trim leading & trailing whitespace',
        outputTitle: 'Repeated Output',
        copyOutput: 'Copy Result',
        statChars: 'Characters',
        statLines: 'Lines',
        statBytes: 'UTF-8 Bytes',
        statRepeats: 'Repeats',
        emptyHint: 'Enter text above to generate repeated output.',
        emptyAfterTrimHint:
          'Input contains only whitespace and becomes empty after trimming.',
        privacyNote:
          'Runs 100% locally in your browser with zero network requests and zero data persistence.',
        maxLenNote: `Safety limit: max ${TEXT_REPEATER_LIMITS.MAX_OUTPUT_LENGTH.toLocaleString()} characters.`,
        formatError: (err: TextRepeaterError) => {
          switch (err.code) {
            case 'INVALID_COUNT':
              return 'Repeat count must be a valid number.'
            case 'NOT_AN_INTEGER':
              return 'Repeat count must be a whole integer.'
            case 'COUNT_TOO_SMALL':
              return `Repeat count must be at least ${err.min ?? TEXT_REPEATER_LIMITS.MIN_COUNT}.`
            case 'COUNT_TOO_LARGE':
              return `Repeat count cannot exceed ${(err.max ?? TEXT_REPEATER_LIMITS.MAX_COUNT).toLocaleString()}.`
            case 'OUTPUT_TOO_LONG':
              return `Estimated output length (${(err.estimatedLength ?? 0).toLocaleString()} chars) exceeds the ${(err.maxLength ?? TEXT_REPEATER_LIMITS.MAX_OUTPUT_LENGTH).toLocaleString()}-character safety limit. Reduce the text length or repeat count.`
            default:
              return err.message
          }
        },
      }
    }

    if (lang === 'ja-JP') {
      return {
        presetsLabel: 'クイックプリセット',
        presetNames: {
          'numbered-list': '番号付きリスト (10回)',
          'social-burst': '絵文字リピート (20回)',
          'sql-placeholders': 'SQL プレースホルダ (12回)',
          'divider-line': '区切り線 (50回)',
          'mock-logs': 'テストログ (8回)',
        } as Record<string, string>,
        inputTitle: '入力テキスト',
        inputPlaceholder: '繰り返すテキストを入力または貼り付け...',
        clearInput: 'クリア',
        reset: 'リセット',
        countLabel: '繰り返し回数',
        countHint: `範囲：${TEXT_REPEATER_LIMITS.MIN_COUNT.toLocaleString()} ～ ${TEXT_REPEATER_LIMITS.MAX_COUNT.toLocaleString()}`,
        separatorLabel: '区切り文字',
        sepNone: 'なし',
        sepSpace: 'スペース',
        sepNewline: '改行',
        sepCustom: 'カスタム',
        customSepLabel: 'カスタム区切り文字',
        customSepPlaceholder: '例：, や | や ---',
        optionsLabel: 'オプション',
        addNumberingLabel: '行番号を付ける (1. 2. 3. ...)',
        trimInputLabel: '前後の空白を除去する',
        outputTitle: '生成結果',
        copyOutput: '結果をコピー',
        statChars: '総文字数',
        statLines: '総行数',
        statBytes: 'UTF-8 バイト',
        statRepeats: '回数',
        emptyHint: '上の入力欄にテキストを入力すると繰り返し結果を生成します。',
        emptyAfterTrimHint:
          '入力は空白文字のみのため、前後空白除去後に空になります。',
        privacyNote:
          'すべてブラウザ内でローカル処理されます。ネットワーク通信やデータ保存は一切行いません。',
        maxLenNote: `安全上限：最大 ${TEXT_REPEATER_LIMITS.MAX_OUTPUT_LENGTH.toLocaleString()} 文字まで。`,
        formatError: (err: TextRepeaterError) => {
          switch (err.code) {
            case 'INVALID_COUNT':
              return '繰り返し回数には有効な数値を入力してください。'
            case 'NOT_AN_INTEGER':
              return '繰り返し回数は整数で入力してください。'
            case 'COUNT_TOO_SMALL':
              return `繰り返し回数は ${err.min ?? TEXT_REPEATER_LIMITS.MIN_COUNT} 以上を指定してください。`
            case 'COUNT_TOO_LARGE':
              return `繰り返し回数は ${(err.max ?? TEXT_REPEATER_LIMITS.MAX_COUNT).toLocaleString()} 以下にしてください。`
            case 'OUTPUT_TOO_LONG':
              return `推定出力長（${(err.estimatedLength ?? 0).toLocaleString()} 文字）が上限（${(err.maxLength ?? TEXT_REPEATER_LIMITS.MAX_OUTPUT_LENGTH).toLocaleString()} 文字）を超えています。テキスト長または回数を減らしてください。`
            default:
              return err.message
          }
        },
      }
    }

    return {
      presetsLabel: '快捷预设',
      presetNames: {
        'numbered-list': '编号测试列表 (10次)',
        'social-burst': '社媒表情连发 (20次)',
        'sql-placeholders': 'SQL 占位符 (12次)',
        'divider-line': '字符分割线 (50次)',
        'mock-logs': '模拟日志行 (8次)',
      } as Record<string, string>,
      inputTitle: '待重复文本',
      inputPlaceholder: '输入或粘贴需要重复生成的文本...',
      clearInput: '清空',
      reset: '重置',
      countLabel: '重复次数',
      countHint: `范围：${TEXT_REPEATER_LIMITS.MIN_COUNT.toLocaleString()} – ${TEXT_REPEATER_LIMITS.MAX_COUNT.toLocaleString()}`,
      separatorLabel: '分隔符',
      sepNone: '无',
      sepSpace: '空格',
      sepNewline: '换行',
      sepCustom: '自定义',
      customSepLabel: '自定义分隔字符串',
      customSepPlaceholder: '例如 , 或 | 或 ---',
      optionsLabel: '附加选项',
      addNumberingLabel: '每项添加编号（1. 2. 3. ...）',
      trimInputLabel: '去除输入文本首尾空白',
      outputTitle: '重复生成结果',
      copyOutput: '复制结果',
      statChars: '总字符数',
      statLines: '总行数',
      statBytes: 'UTF-8 字节',
      statRepeats: '重复次数',
      emptyHint: '请输入待重复文本，结果将在此实时生成。',
      emptyAfterTrimHint: '当前输入仅包含空白字符，开启「去除首尾空白」后为空。',
      privacyNote: '100% 浏览器本地计算，零网络请求，不上传也不保存您的任何输入。',
      maxLenNote: `安全上限：最多输出 ${TEXT_REPEATER_LIMITS.MAX_OUTPUT_LENGTH.toLocaleString()} 字符，避免页面卡顿。`,
      formatError: (err: TextRepeaterError) => {
        switch (err.code) {
          case 'INVALID_COUNT':
            return '重复次数必须是有效数字。'
          case 'NOT_AN_INTEGER':
            return '重复次数必须是整数。'
          case 'COUNT_TOO_SMALL':
            return `重复次数不能小于 ${err.min ?? TEXT_REPEATER_LIMITS.MIN_COUNT}。`
          case 'COUNT_TOO_LARGE':
            return `重复次数不能超过 ${(err.max ?? TEXT_REPEATER_LIMITS.MAX_COUNT).toLocaleString()}。`
          case 'OUTPUT_TOO_LONG':
            return `预计输出长度（${(err.estimatedLength ?? 0).toLocaleString()} 字符）超出安全上限（${(err.maxLength ?? TEXT_REPEATER_LIMITS.MAX_OUTPUT_LENGTH).toLocaleString()} 字符），请减少单次文本长度或重复次数。`
          default:
            return err.message
        }
      },
    }
  }, [lang])

  const result = useMemo(() => {
    return repeatText({
      text,
      count: parseNumberInput(countRaw),
      separatorMode,
      customSeparator,
      addNumbering,
      trimInput,
    })
  }, [text, countRaw, separatorMode, customSeparator, addNumbering, trimInput])

  const applyPreset = useCallback((preset: TextRepeaterPreset) => {
    setText(preset.text)
    setCountRaw(String(preset.count))
    setSeparatorMode(preset.separatorMode)
    setCustomSeparator(preset.customSeparator)
    setAddNumbering(preset.addNumbering)
    setTrimInput(preset.trimInput)
  }, [])

  const handleReset = useCallback(() => {
    setText(DEFAULT_TEXT_REPEATER_OPTIONS.text)
    setCountRaw(String(DEFAULT_TEXT_REPEATER_OPTIONS.count))
    setSeparatorMode(DEFAULT_TEXT_REPEATER_OPTIONS.separatorMode)
    setCustomSeparator(DEFAULT_TEXT_REPEATER_OPTIONS.customSeparator ?? ', ')
    setAddNumbering(Boolean(DEFAULT_TEXT_REPEATER_OPTIONS.addNumbering))
    setTrimInput(Boolean(DEFAULT_TEXT_REPEATER_OPTIONS.trimInput))
  }, [])

  const separatorButtons: { id: SeparatorMode; label: string }[] = [
    { id: 'none', label: ui.sepNone },
    { id: 'space', label: ui.sepSpace },
    { id: 'newline', label: ui.sepNewline },
    { id: 'custom', label: ui.sepCustom },
  ]

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Quick Presets */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-brand-500" />
              {ui.presetsLabel}
            </span>
            {TEXT_REPEATER_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className="px-2.5 py-1 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 text-gray-700 dark:text-gray-300 hover:border-brand-400 dark:hover:border-brand-500 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
              >
                {ui.presetNames[preset.id] ?? preset.id}
              </button>
            ))}
          </div>
        </div>

        {/* Main 2-column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Input & Controls */}
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-5">
              {/* Source Text */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="text-repeater-input"
                    className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-1.5"
                  >
                    <Repeat className="w-4 h-4 text-brand-500" />
                    {ui.inputTitle}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setText('')}
                      disabled={text.length === 0}
                      className="btn-ghost btn-sm inline-flex items-center gap-1 text-xs disabled:opacity-40"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {ui.clearInput}
                    </button>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="btn-ghost btn-sm inline-flex items-center gap-1 text-xs"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      {ui.reset}
                    </button>
                  </div>
                </div>
                <textarea
                  id="text-repeater-input"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={ui.inputPlaceholder}
                  rows={4}
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 px-3 py-2.5 text-sm font-mono text-gray-900 dark:text-gray-100 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 resize-y"
                />
              </div>

              {/* Repeat Count */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="text-repeater-count"
                    className="text-sm font-medium text-gray-800 dark:text-gray-200 flex items-center gap-1.5"
                  >
                    <Hash className="w-3.5 h-3.5 text-brand-500" />
                    {ui.countLabel}
                  </label>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {ui.countHint}
                  </span>
                </div>
                <input
                  id="text-repeater-count"
                  type="number"
                  min={TEXT_REPEATER_LIMITS.MIN_COUNT}
                  max={TEXT_REPEATER_LIMITS.MAX_COUNT}
                  step={1}
                  value={countRaw}
                  onChange={(e) => setCountRaw(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 px-3 py-2 text-sm font-mono text-gray-900 dark:text-gray-100 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_COUNTS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setCountRaw(String(n))}
                      className={`px-2.5 py-1 rounded-md text-xs font-mono border transition-colors ${
                        countRaw.trim() === String(n)
                          ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 font-semibold'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-brand-400'
                      }`}
                    >
                      ×{n}
                    </button>
                  ))}
                </div>
              </div>

              {/* Separator */}
              <div className="space-y-2.5">
                <span className="block text-sm font-medium text-gray-800 dark:text-gray-200">
                  {ui.separatorLabel}
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {separatorButtons.map((btn) => (
                    <button
                      key={btn.id}
                      type="button"
                      onClick={() => setSeparatorMode(btn.id)}
                      className={`px-2.5 py-2 rounded-lg text-xs font-medium border transition-colors ${
                        separatorMode === btn.id
                          ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                          : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 text-gray-700 dark:text-gray-300 hover:border-brand-400'
                      }`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>

                {separatorMode === 'custom' && (
                  <div className="space-y-1 pt-1">
                    <label
                      htmlFor="text-repeater-custom-sep"
                      className="text-xs font-medium text-gray-600 dark:text-gray-400"
                    >
                      {ui.customSepLabel}
                    </label>
                    <input
                      id="text-repeater-custom-sep"
                      type="text"
                      value={customSeparator}
                      onChange={(e) => setCustomSeparator(e.target.value)}
                      placeholder={ui.customSepPlaceholder}
                      className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 px-3 py-2 text-sm font-mono text-gray-900 dark:text-gray-100 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                    />
                  </div>
                )}
              </div>

              {/* Toggles */}
              <div className="space-y-2.5 pt-1 border-t border-gray-100 dark:border-gray-800">
                <span className="block text-sm font-medium text-gray-800 dark:text-gray-200">
                  {ui.optionsLabel}
                </span>
                <label className="flex items-center gap-2.5 cursor-pointer select-none text-sm text-gray-700 dark:text-gray-300">
                  <input
                    type="checkbox"
                    checked={addNumbering}
                    onChange={(e) => setAddNumbering(e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
                  />
                  <span>{ui.addNumberingLabel}</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer select-none text-sm text-gray-700 dark:text-gray-300">
                  <input
                    type="checkbox"
                    checked={trimInput}
                    onChange={(e) => setTrimInput(e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
                  />
                  <span>{ui.trimInputLabel}</span>
                </label>
              </div>
            </div>
          </div>

          {/* Right: Output & Stats */}
          <div className="lg:col-span-7 flex flex-col space-y-4">
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 flex-1 flex flex-col space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {ui.outputTitle}
                </h2>
                <CopyButton
                  text={result.status === 'ok' ? result.output : ''}
                  label={ui.copyOutput}
                />
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200/70 dark:border-gray-700/60 px-3 py-2">
                  <div className="text-[11px] text-gray-500 dark:text-gray-400">
                    {ui.statChars}
                  </div>
                  <div className="text-base font-bold font-mono text-gray-900 dark:text-gray-100">
                    {result.stats.charCount.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200/70 dark:border-gray-700/60 px-3 py-2">
                  <div className="text-[11px] text-gray-500 dark:text-gray-400">
                    {ui.statLines}
                  </div>
                  <div className="text-base font-bold font-mono text-gray-900 dark:text-gray-100">
                    {result.stats.lineCount.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200/70 dark:border-gray-700/60 px-3 py-2">
                  <div className="text-[11px] text-gray-500 dark:text-gray-400">
                    {ui.statBytes}
                  </div>
                  <div className="text-base font-bold font-mono text-gray-900 dark:text-gray-100">
                    {result.stats.byteLength.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200/70 dark:border-gray-700/60 px-3 py-2">
                  <div className="text-[11px] text-gray-500 dark:text-gray-400">
                    {ui.statRepeats}
                  </div>
                  <div className="text-base font-bold font-mono text-gray-900 dark:text-gray-100">
                    {result.stats.repeatCount.toLocaleString()}
                  </div>
                </div>
              </div>

              {/* Error / Empty / Output */}
              {result.status === 'error' && result.error ? (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-4 flex items-start gap-3 text-sm text-red-700 dark:text-red-300"
                >
                  <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                  <span>{ui.formatError(result.error)}</span>
                </div>
              ) : result.status === 'empty' ? (
                <div className="flex-1 min-h-[240px] rounded-lg border border-dashed border-gray-300 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-950/40 flex flex-col items-center justify-center p-6 text-center text-sm text-gray-500 dark:text-gray-400 gap-2">
                  <Info className="w-5 h-5 text-gray-400" />
                  <span>
                    {trimInput && text.length > 0
                      ? ui.emptyAfterTrimHint
                      : ui.emptyHint}
                  </span>
                </div>
              ) : (
                <textarea
                  readOnly
                  value={result.output}
                  aria-label={ui.outputTitle}
                  rows={12}
                  className="w-full flex-1 min-h-[240px] rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 px-3 py-2.5 text-sm font-mono text-gray-900 dark:text-gray-100 focus:border-brand-500 focus:outline-none resize-y"
                />
              )}

              {/* Footer Notes */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-gray-500 dark:text-gray-400">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                  {ui.privacyNote}
                </span>
                <span>{ui.maxLenNote}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
