import { useState, useMemo, useCallback } from 'react'
import {
  Shuffle,
  RotateCcw,
  ShieldCheck,
  AlertCircle,
  Sparkles,
  ArrowUpDown,
  BarChart3,
  Hash,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  MIN_COUNT,
  MAX_COUNT,
  MIN_DECIMALS,
  MAX_DECIMALS,
  RANDOM_NUMBER_PRESETS,
  generateRandomNumbers,
  formatNumbersForCopy,
  type SupportedLocale,
  type NumberMode,
  type SortOrder,
  type CopySeparator,
  type GeneratorError,
  type GenerationResult,
} from '../../lib/randomNumberGenerator'

interface RngCopy {
  privacyBadge: string
  privacyNote: string
  randomnessNote: string
  presetsLabel: string
  configTitle: string
  minLabel: string
  maxLabel: string
  countLabel: string
  countHint: string
  modeLabel: string
  modeInteger: string
  modeDecimal: string
  decimalsLabel: string
  decimalsHint: string
  optionsLabel: string
  uniqueToggle: string
  uniqueHint: string
  sortToggle: string
  sortHint: string
  sortAsc: string
  sortDesc: string
  generateBtn: string
  resetBtn: string
  errorTitle: string
  resultsTitle: string
  resultsCount: (n: number) => string
  resultsEmpty: string
  separatorLabel: string
  separators: Record<CopySeparator, string>
  copyAllBtn: string
  statsTitle: string
  statMin: string
  statMax: string
  statMean: string
  statSum: string
  singleValueNotice: string
  formatError: (error: GeneratorError) => string
}

const RNG_I18N: Record<SupportedLocale, RngCopy> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 零上传零持久化',
    privacyNote: '所有随机数均在浏览器本地生成，零网络请求，不会上传或保存任何参数与结果，刷新页面即清空。',
    randomnessNote: '使用浏览器 Web Crypto API（crypto.getRandomValues）提供高质量伪随机源。',
    presetsLabel: '快速预设',
    configTitle: '生成参数',
    minLabel: '最小值（Min）',
    maxLabel: '最大值（Max）',
    countLabel: '生成个数',
    countHint: `范围 ${MIN_COUNT}–${MAX_COUNT}（含上限 ${MAX_COUNT}）`,
    modeLabel: '数字类型',
    modeInteger: '整数',
    modeDecimal: '小数',
    decimalsLabel: '小数位数',
    decimalsHint: `范围 ${MIN_DECIMALS}–${MAX_DECIMALS} 位`,
    optionsLabel: '高级选项',
    uniqueToggle: '不重复（无放回）',
    uniqueHint: '结果中每个数字仅出现一次，范围内可选值不足时会报错提示',
    sortToggle: '结果排序',
    sortHint: '对生成后的数字按升序或降序排列',
    sortAsc: '升序（小→大）',
    sortDesc: '降序（大→小）',
    generateBtn: '立即生成',
    resetBtn: '重置',
    errorTitle: '参数有误',
    resultsTitle: '生成结果',
    resultsCount: n => `共 ${n} 个`,
    resultsEmpty: '设置范围与个数后，点击“立即生成”获取随机数。',
    separatorLabel: '复制分隔符',
    separators: {
      comma: '逗号',
      space: '空格',
      newline: '换行',
      tab: '制表符',
    },
    copyAllBtn: '复制全部',
    statsTitle: '结果统计',
    statMin: '最小值',
    statMax: '最大值',
    statMean: '平均值',
    statSum: '总和',
    singleValueNotice: '当前最小值等于最大值且个数为 1，已直接返回该唯一值。',
    formatError: error => {
      switch (error.code) {
        case 'min_empty':
          return '请输入最小值。'
        case 'min_invalid':
          return '最小值不是有效的数字。'
        case 'min_not_integer':
          return '整数模式下，最小值必须为整数。'
        case 'min_out_of_safe_range':
          return '最小值超出安全整数范围（±9007199254740991）。'
        case 'max_empty':
          return '请输入最大值。'
        case 'max_invalid':
          return '最大值不是有效的数字。'
        case 'max_not_integer':
          return '整数模式下，最大值必须为整数。'
        case 'max_out_of_safe_range':
          return '最大值超出安全整数范围（±9007199254740991）。'
        case 'count_empty':
          return '请输入生成个数。'
        case 'count_invalid':
          return '生成个数不是有效的数字。'
        case 'count_not_integer':
          return '生成个数必须为整数。'
        case 'count_out_of_range':
          return `生成个数必须在 ${MIN_COUNT} 到 ${MAX_COUNT} 之间。`
        case 'decimals_empty':
          return '请输入小数位数。'
        case 'decimals_invalid':
          return '小数位数不是有效的数字。'
        case 'decimals_not_integer':
          return '小数位数必须为整数。'
        case 'decimals_out_of_range':
          return `小数位数必须在 ${MIN_DECIMALS} 到 ${MAX_DECIMALS} 之间。`
        case 'min_greater_than_max':
          return '最小值不能大于最大值，请确保 Min < Max（单值时 Min = Max 且个数为 1）。'
        case 'min_equal_max_multi':
          return '最小值等于最大值时仅支持生成 1 个数字；如需批量生成，请确保 Min < Max。'
        case 'range_insufficient':
          return `开启不重复模式时，当前范围仅包含 ${error.available ?? '0'} 个可选值，不足以生成 ${error.requested ?? ''} 个不重复数字。`
        case 'invalid_rng':
          return '随机源返回值异常，必须为 [0, 1) 区间内的有限数字。'
      }
    },
  },
  'en-US': {
    privacyBadge: 'Client-side Only · Zero Uploads or Storage',
    privacyNote: 'All random numbers are generated locally in your browser with zero network requests. Inputs and results are never uploaded or saved and clear on refresh.',
    randomnessNote: 'Powered by the browser Web Crypto API (crypto.getRandomValues) as the local random source.',
    presetsLabel: 'Quick Presets',
    configTitle: 'Settings',
    minLabel: 'Minimum (Min)',
    maxLabel: 'Maximum (Max)',
    countLabel: 'Count',
    countHint: `Range ${MIN_COUNT}–${MAX_COUNT} (max ${MAX_COUNT})`,
    modeLabel: 'Number Type',
    modeInteger: 'Integer',
    modeDecimal: 'Decimal',
    decimalsLabel: 'Decimal Places',
    decimalsHint: `Range ${MIN_DECIMALS}–${MAX_DECIMALS}`,
    optionsLabel: 'Options',
    uniqueToggle: 'No duplicates (unique)',
    uniqueHint: 'Each number appears at most once; reports an error if the range is too small',
    sortToggle: 'Sort results',
    sortHint: 'Order generated numbers ascending or descending',
    sortAsc: 'Ascending',
    sortDesc: 'Descending',
    generateBtn: 'Generate',
    resetBtn: 'Reset',
    errorTitle: 'Invalid Input',
    resultsTitle: 'Results',
    resultsCount: n => `${n} ${n === 1 ? 'number' : 'numbers'}`,
    resultsEmpty: 'Configure range and count, then click "Generate" to produce random numbers.',
    separatorLabel: 'Copy separator',
    separators: {
      comma: 'Comma',
      space: 'Space',
      newline: 'Newline',
      tab: 'Tab',
    },
    copyAllBtn: 'Copy All',
    statsTitle: 'Statistics',
    statMin: 'Min',
    statMax: 'Max',
    statMean: 'Average',
    statSum: 'Sum',
    singleValueNotice: 'Min equals Max with count 1, so that single exact value was returned.',
    formatError: error => {
      switch (error.code) {
        case 'min_empty':
          return 'Please enter a minimum value.'
        case 'min_invalid':
          return 'Minimum value is not a valid number.'
        case 'min_not_integer':
          return 'Minimum value must be an integer in Integer mode.'
        case 'min_out_of_safe_range':
          return 'Minimum value exceeds the safe integer range (±9007199254740991).'
        case 'max_empty':
          return 'Please enter a maximum value.'
        case 'max_invalid':
          return 'Maximum value is not a valid number.'
        case 'max_not_integer':
          return 'Maximum value must be an integer in Integer mode.'
        case 'max_out_of_safe_range':
          return 'Maximum value exceeds the safe integer range (±9007199254740991).'
        case 'count_empty':
          return 'Please enter a count.'
        case 'count_invalid':
          return 'Count is not a valid number.'
        case 'count_not_integer':
          return 'Count must be an integer.'
        case 'count_out_of_range':
          return `Count must be between ${MIN_COUNT} and ${MAX_COUNT}.`
        case 'decimals_empty':
          return 'Please enter decimal places.'
        case 'decimals_invalid':
          return 'Decimal places must be a valid number.'
        case 'decimals_not_integer':
          return 'Decimal places must be an integer.'
        case 'decimals_out_of_range':
          return `Decimal places must be between ${MIN_DECIMALS} and ${MAX_DECIMALS}.`
        case 'min_greater_than_max':
          return 'Min cannot be greater than Max. Use Min < Max (or Min = Max only when count is 1).'
        case 'min_equal_max_multi':
          return 'When Min equals Max, only count = 1 is allowed. Ensure Min < Max for multiple numbers.'
        case 'range_insufficient':
          return `Unique mode requires ${error.requested ?? ''} values, but the range only contains ${error.available ?? '0'} distinct values.`
        case 'invalid_rng':
          return 'Random source returned an invalid value; expected a finite number in [0, 1).'
      }
    },
  },
  'ja-JP': {
    privacyBadge: 'ブラウザ完結 · 送信なし・保存なし',
    privacyNote: '乱数生成はすべてブラウザ内で完結し、通信は一切行われません。入力値や結果はアップロード・保存されず、再読み込みで消去されます。',
    randomnessNote: 'ブラウザの Web Crypto API（crypto.getRandomValues）をローカル乱数ソースとして使用します。',
    presetsLabel: 'プリセット',
    configTitle: '生成設定',
    minLabel: '最小値（Min）',
    maxLabel: '最大値（Max）',
    countLabel: '生成個数',
    countHint: `範囲 ${MIN_COUNT}〜${MAX_COUNT}（上限 ${MAX_COUNT}）`,
    modeLabel: '数値タイプ',
    modeInteger: '整数',
    modeDecimal: '小数',
    decimalsLabel: '小数点以下の桁数',
    decimalsHint: `範囲 ${MIN_DECIMALS}〜${MAX_DECIMALS} 桁`,
    optionsLabel: 'オプション',
    uniqueToggle: '重複なし',
    uniqueHint: '同じ数値を繰り返しません（範囲不足の場合はエラーを表示）',
    sortToggle: '並べ替え',
    sortHint: '生成結果を昇順または降順に並べ替えます',
    sortAsc: '昇順（小→大）',
    sortDesc: '降順（大→小）',
    generateBtn: '生成する',
    resetBtn: 'リセット',
    errorTitle: '入力エラー',
    resultsTitle: '生成結果',
    resultsCount: n => `${n} 個`,
    resultsEmpty: '範囲と個数を設定し、「生成する」をクリックしてください。',
    separatorLabel: 'コピー区切り',
    separators: {
      comma: 'カンマ',
      space: 'スペース',
      newline: '改行',
      tab: 'タブ',
    },
    copyAllBtn: 'すべてコピー',
    statsTitle: '統計情報',
    statMin: '最小値',
    statMax: '最大値',
    statMean: '平均値',
    statSum: '合計',
    singleValueNotice: '最小値と最大値が同じで個数が 1 のため、その単一値を返しました。',
    formatError: error => {
      switch (error.code) {
        case 'min_empty':
          return '最小値を入力してください。'
        case 'min_invalid':
          return '最小値が有効な数値ではありません。'
        case 'min_not_integer':
          return '整数モードでは、最小値に整数を入力してください。'
        case 'min_out_of_safe_range':
          return '最小値が安全整数範囲（±9007199254740991）を超えています。'
        case 'max_empty':
          return '最大値を入力してください。'
        case 'max_invalid':
          return '最大値が有効な数値ではありません。'
        case 'max_not_integer':
          return '整数モードでは、最大値に整数を入力してください。'
        case 'max_out_of_safe_range':
          return '最大値が安全整数範囲（±9007199254740991）を超えています。'
        case 'count_empty':
          return '生成個数を入力してください。'
        case 'count_invalid':
          return '生成個数が有効な数値ではありません。'
        case 'count_not_integer':
          return '生成個数は整数で入力してください。'
        case 'count_out_of_range':
          return `生成個数は ${MIN_COUNT}〜${MAX_COUNT} の範囲で指定してください。`
        case 'decimals_empty':
          return '小数点以下の桁数を入力してください。'
        case 'decimals_invalid':
          return '桁数が有効な数値ではありません。'
        case 'decimals_not_integer':
          return '桁数は整数で入力してください。'
        case 'decimals_out_of_range':
          return `桁数は ${MIN_DECIMALS}〜${MAX_DECIMALS} の範囲で指定してください。`
        case 'min_greater_than_max':
          return '最小値は最大値より大きくできません。Min < Max を指定してください（単一値の場合は Min = Max かつ個数 1）。'
        case 'min_equal_max_multi':
          return '最小値と最大値が同じ場合は個数 1 のみ指定できます。複数生成するには Min < Max にしてください。'
        case 'range_insufficient':
          return `重複なしモードでは ${error.requested ?? ''} 個必要ですが、現在の範囲には ${error.available ?? '0'} 個の候補しかありません。`
        case 'invalid_rng':
          return '乱数ソースの戻り値が不正です。[0, 1) の有限数である必要があります。'
      }
    },
  },
}

const DEFAULT_MIN = '1'
const DEFAULT_MAX = '100'
const DEFAULT_COUNT = '10'
const DEFAULT_MODE: NumberMode = 'integer'
const DEFAULT_DECIMALS = '2'
const DEFAULT_UNIQUE = false
const DEFAULT_SORT_ENABLED = false
const DEFAULT_SORT_DIR: 'asc' | 'desc' = 'asc'

export default function RandomNumberGenerator() {
  const { language } = useI18n()
  const locale: SupportedLocale = language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const copy = RNG_I18N[locale]

  const [minStr, setMinStr] = useState(DEFAULT_MIN)
  const [maxStr, setMaxStr] = useState(DEFAULT_MAX)
  const [countStr, setCountStr] = useState(DEFAULT_COUNT)
  const [mode, setMode] = useState<NumberMode>(DEFAULT_MODE)
  const [decimalsStr, setDecimalsStr] = useState(DEFAULT_DECIMALS)
  const [unique, setUnique] = useState(DEFAULT_UNIQUE)
  const [sortEnabled, setSortEnabled] = useState(DEFAULT_SORT_ENABLED)
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>(DEFAULT_SORT_DIR)
  const [separator, setSeparator] = useState<CopySeparator>('comma')
  const [lastResult, setLastResult] = useState<GenerationResult | null>(null)
  const [error, setError] = useState<GeneratorError | null>(null)

  const activeSort: SortOrder = sortEnabled ? sortDir : 'none'

  const runGeneration = useCallback(
    (overrides?: Partial<{
      min: string
      max: string
      count: string
      mode: NumberMode
      decimals: string
      unique: boolean
      sort: SortOrder
    }>) => {
      const res = generateRandomNumbers({
        min: overrides?.min ?? minStr,
        max: overrides?.max ?? maxStr,
        count: overrides?.count ?? countStr,
        mode: overrides?.mode ?? mode,
        decimals: overrides?.decimals ?? decimalsStr,
        unique: overrides?.unique ?? unique,
        sort: overrides?.sort ?? activeSort,
      })

      if (!res.ok) {
        setError(res.error)
        return
      }

      setError(null)
      setLastResult(res)
    },
    [minStr, maxStr, countStr, mode, decimalsStr, unique, activeSort]
  )

  const handleApplyPreset = useCallback(
    (presetId: string) => {
      const preset = RANDOM_NUMBER_PRESETS.find(p => p.id === presetId)
      if (!preset) return
      const cfg = preset.config
      const nextSort: SortOrder = cfg.sort ?? 'none'
      setMinStr(cfg.min)
      setMaxStr(cfg.max)
      setCountStr(cfg.count)
      setMode(cfg.mode)
      setDecimalsStr(cfg.decimals)
      setUnique(cfg.unique)
      if (nextSort === 'none') {
        setSortEnabled(false)
      } else {
        setSortEnabled(true)
        setSortDir(nextSort)
      }
      runGeneration({
        min: cfg.min,
        max: cfg.max,
        count: cfg.count,
        mode: cfg.mode,
        decimals: cfg.decimals,
        unique: cfg.unique,
        sort: nextSort,
      })
    },
    [runGeneration]
  )

  const handleReset = useCallback(() => {
    setMinStr(DEFAULT_MIN)
    setMaxStr(DEFAULT_MAX)
    setCountStr(DEFAULT_COUNT)
    setMode(DEFAULT_MODE)
    setDecimalsStr(DEFAULT_DECIMALS)
    setUnique(DEFAULT_UNIQUE)
    setSortEnabled(DEFAULT_SORT_ENABLED)
    setSortDir(DEFAULT_SORT_DIR)
    setSeparator('comma')
    setError(null)
    setLastResult(null)
  }, [])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        runGeneration()
      }
    },
    [runGeneration]
  )

  const copyText = useMemo(() => {
    if (!lastResult || lastResult.formattedValues.length === 0) return ''
    return formatNumbersForCopy(lastResult.formattedValues, separator)
  }, [lastResult, separator])

  const isSingleValueResult =
    lastResult !== null &&
    lastResult.ok &&
    lastResult.values.length === 1 &&
    minStr.trim() !== '' &&
    maxStr.trim() !== '' &&
    Number(minStr) === Number(maxStr)

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Privacy Banner */}
        <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 text-sm">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 flex-shrink-0" />
            <div>
              <div className="font-medium text-emerald-800 dark:text-emerald-300">
                {copy.privacyBadge}
              </div>
              <p className="text-emerald-700/90 dark:text-emerald-400/90 text-xs mt-0.5">
                {copy.privacyNote}
              </p>
            </div>
          </div>
          <span className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80 font-mono">
            {copy.randomnessNote}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Configuration Card */}
          <div className="lg:col-span-5 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 flex flex-col gap-5 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
                <Hash className="w-4 h-4 text-brand-500" />
                <span>{copy.configTitle}</span>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="btn-ghost btn-sm inline-flex items-center gap-1.5 text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{copy.resetBtn}</span>
              </button>
            </div>

            {/* Presets */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{copy.presetsLabel}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {RANDOM_NUMBER_PRESETS.map(preset => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleApplyPreset(preset.id)}
                    className="px-2.5 py-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/80 hover:border-brand-400 dark:hover:border-brand-500 hover:text-brand-600 dark:hover:text-brand-400 text-xs font-medium text-gray-700 dark:text-gray-300 transition-colors"
                  >
                    {preset.label[locale]}
                  </button>
                ))}
              </div>
            </div>

            {/* Min / Max Inputs */}
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {copy.minLabel}
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={minStr}
                  onChange={e => setMinStr(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="input font-mono"
                  placeholder="1"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {copy.maxLabel}
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={maxStr}
                  onChange={e => setMaxStr(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="input font-mono"
                  placeholder="100"
                />
              </label>
            </div>

            {/* Count & Mode */}
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {copy.countLabel}
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={countStr}
                  onChange={e => setCountStr(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="input font-mono"
                  placeholder="10"
                />
                <span className="text-[11px] text-gray-500 dark:text-gray-400">
                  {copy.countHint}
                </span>
              </label>

              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {copy.modeLabel}
                </span>
                <div className="grid grid-cols-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 p-0.5">
                  <button
                    type="button"
                    onClick={() => setMode('integer')}
                    className={`px-2 py-1.5 rounded-md text-xs font-medium transition-colors ${
                      mode === 'integer'
                        ? 'bg-white dark:bg-gray-900 text-brand-600 dark:text-brand-400 shadow-sm'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                    }`}
                  >
                    {copy.modeInteger}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('decimal')}
                    className={`px-2 py-1.5 rounded-md text-xs font-medium transition-colors ${
                      mode === 'decimal'
                        ? 'bg-white dark:bg-gray-900 text-brand-600 dark:text-brand-400 shadow-sm'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                    }`}
                  >
                    {copy.modeDecimal}
                  </button>
                </div>
              </div>
            </div>

            {/* Decimals input (shown in decimal mode) */}
            {mode === 'decimal' && (
              <label className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
                    {copy.decimalsLabel}
                  </span>
                  <span className="text-[11px] text-gray-500 dark:text-gray-400">
                    {copy.decimalsHint}
                  </span>
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  value={decimalsStr}
                  onChange={e => setDecimalsStr(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="input font-mono"
                  placeholder="2"
                />
              </label>
            )}

            {/* Toggles */}
            <div className="flex flex-col gap-3 pt-1 border-t border-gray-100 dark:border-gray-800">
              <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {copy.optionsLabel}
              </div>

              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={unique}
                  onChange={e => setUnique(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                />
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
                    {copy.uniqueToggle}
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {copy.uniqueHint}
                  </span>
                </div>
              </label>

              <div className="flex flex-col gap-2">
                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={sortEnabled}
                    onChange={e => setSortEnabled(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                  />
                  <div className="flex flex-col">
                    <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
                      {copy.sortToggle}
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {copy.sortHint}
                    </span>
                  </div>
                </label>

                {sortEnabled && (
                  <div className="ml-6 inline-flex items-center gap-1.5">
                    <ArrowUpDown className="w-3.5 h-3.5 text-gray-400" />
                    <button
                      type="button"
                      onClick={() => setSortDir('asc')}
                      className={`px-2.5 py-1 rounded-md border text-xs font-medium transition-colors ${
                        sortDir === 'asc'
                          ? 'border-brand-400 dark:border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                      }`}
                    >
                      {copy.sortAsc}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSortDir('desc')}
                      className={`px-2.5 py-1 rounded-md border text-xs font-medium transition-colors ${
                        sortDir === 'desc'
                          ? 'border-brand-400 dark:border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                      }`}
                    >
                      {copy.sortDesc}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Validation Error */}
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 dark:border-rose-900/70 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 text-sm text-rose-700 dark:text-rose-300"
              >
                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <div>
                  <div className="font-semibold text-xs">{copy.errorTitle}</div>
                  <div className="text-xs mt-0.5">{copy.formatError(error)}</div>
                </div>
              </div>
            )}

            {/* Primary Generate Button */}
            <button
              type="button"
              onClick={() => runGeneration()}
              className="btn-primary w-full inline-flex items-center justify-center gap-2 py-2.5 text-sm font-semibold"
            >
              <Shuffle className="w-4 h-4" />
              <span>{copy.generateBtn}</span>
            </button>
          </div>

          {/* Right: Results & Statistics */}
          <div className="lg:col-span-7 flex flex-col gap-5">
            {/* Statistics Cards */}
            {lastResult?.stats && (
              <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm">
                <div className="flex items-center gap-2 text-xs font-semibold text-gray-500 dark:text-gray-400 mb-3">
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>{copy.statsTitle}</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-xl bg-gray-50 dark:bg-gray-800/70 px-3 py-2.5 border border-gray-100 dark:border-gray-800">
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">{copy.statMin}</div>
                    <div className="text-base font-bold font-mono text-gray-900 dark:text-gray-100 break-all mt-0.5">
                      {lastResult.stats.minFormatted}
                    </div>
                  </div>
                  <div className="rounded-xl bg-gray-50 dark:bg-gray-800/70 px-3 py-2.5 border border-gray-100 dark:border-gray-800">
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">{copy.statMax}</div>
                    <div className="text-base font-bold font-mono text-gray-900 dark:text-gray-100 break-all mt-0.5">
                      {lastResult.stats.maxFormatted}
                    </div>
                  </div>
                  <div className="rounded-xl bg-gray-50 dark:bg-gray-800/70 px-3 py-2.5 border border-gray-100 dark:border-gray-800">
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">{copy.statMean}</div>
                    <div className="text-base font-bold font-mono text-gray-900 dark:text-gray-100 break-all mt-0.5">
                      {lastResult.stats.meanFormatted}
                    </div>
                  </div>
                  <div className="rounded-xl bg-gray-50 dark:bg-gray-800/70 px-3 py-2.5 border border-gray-100 dark:border-gray-800">
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">{copy.statSum}</div>
                    <div className="text-base font-bold font-mono text-gray-900 dark:text-gray-100 break-all mt-0.5">
                      {lastResult.stats.sumFormatted}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Results Card */}
            <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 flex flex-col gap-4 shadow-sm min-h-[280px]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-gray-900 dark:text-gray-100">
                    {copy.resultsTitle}
                  </span>
                  {lastResult && lastResult.formattedValues.length > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 border border-brand-200/70 dark:border-brand-800/60">
                      {copy.resultsCount(lastResult.formattedValues.length)}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                    <span>{copy.separatorLabel}</span>
                    <select
                      value={separator}
                      onChange={e => setSeparator(e.target.value as CopySeparator)}
                      className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-2 py-1 text-xs text-gray-800 dark:text-gray-200"
                    >
                      {(['comma', 'space', 'newline', 'tab'] as CopySeparator[]).map(sep => (
                        <option key={sep} value={sep}>
                          {copy.separators[sep]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <CopyButton text={copyText} label={copy.copyAllBtn} />
                </div>
              </div>

              {isSingleValueResult && (
                <div className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-lg px-3 py-2">
                  {copy.singleValueNotice}
                </div>
              )}

              {!lastResult || lastResult.formattedValues.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center py-12 text-gray-400 dark:text-gray-500">
                  <Shuffle className="w-10 h-10 mb-3 opacity-40" />
                  <p className="text-sm">{copy.resultsEmpty}</p>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {/* Visual Chips Grid */}
                  <div className="max-h-[420px] overflow-y-auto pr-1">
                    <div className="flex flex-wrap gap-2">
                      {lastResult.formattedValues.map((val, idx) => (
                        <span
                          key={`${idx}-${val}`}
                          title={`#${idx + 1}: ${val}`}
                          className="inline-flex items-center px-3 py-1.5 rounded-xl font-mono text-sm font-semibold bg-brand-50/70 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300 border border-brand-200/60 dark:border-brand-800/60 select-all"
                        >
                          {val}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Plain Copyable Preview */}
                  <textarea
                    readOnly
                    aria-label={copy.resultsTitle}
                    value={copyText}
                    rows={separator === 'newline' ? Math.min(8, Math.max(3, lastResult.formattedValues.length)) : 3}
                    className="w-full rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 px-3 py-2 font-mono text-xs text-gray-700 dark:text-gray-300 focus:outline-none resize-y"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
