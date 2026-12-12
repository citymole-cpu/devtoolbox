import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  SIZE_CATEGORIES,
  SIZE_REGIONS,
  convertSize,
  getRegionOptions,
  getSizeChart,
  type SizeCategory,
  type SizeConverterErrorCode,
  type SizeLookupMode,
  type SizeRegion,
  type SizeRow,
} from '../../lib/sizeConverter'
import { AlertCircle, CheckCircle2, Info, RotateCcw, Ruler } from 'lucide-react'

interface SizeConverterUi {
  disclaimer: string
  categoryLabel: string
  categories: Record<SizeCategory, string>
  regionLabel: string
  regions: Record<SizeRegion, string>
  footLengthTab: string
  inputLabelSize: string
  inputLabelFoot: string
  inputPlaceholderSize: (examples: string) => string
  inputPlaceholderFoot: (min: number, max: number) => string
  quickPickLabel: string
  resetBtn: string
  resultTitle: string
  copyReport: string
  exactMatchBadge: string
  recommendedFitBadge: (footCm: number) => string
  activeInputBadge: string
  intlRefLabel: string
  measurementLabels: {
    bust: string
    chest: string
    waist: string
    hip: string
    height: string
    age: string
    footLength: string
  }
  tableTitle: string
  tableSubtitle: string
  colRef: string
  colMeasurements: string
  errors: Record<SizeConverterErrorCode, (min?: number, max?: number) => string>
  reportHeader: (categoryName: string, inputLabel: string) => string
  reportNote: string
}

const UI_TEXT: Record<Language, SizeConverterUi> = {
  'zh-CN': {
    disclaimer: '说明：各品牌、版型与剪裁存在差异（如美码偏大、日码偏修身），本换算对照表按常用国际参考标准整理，仅供参考。',
    categoryLabel: '类目切换',
    categories: {
      women_clothing: '女装',
      men_clothing: '男装',
      kids_clothing: '童装',
      women_shoes: '女鞋',
      men_shoes: '男鞋',
    },
    regionLabel: '输入地区 / 查询方式',
    regions: {
      CN: 'CN 中国码',
      US: 'US 美码',
      UK: 'UK 英码',
      EU: 'EU 欧码',
      JP: 'JP 日码',
    },
    footLengthTab: '脚长反查 (cm)',
    inputLabelSize: '输入或选择尺码',
    inputLabelFoot: '输入脚长（厘米 cm）',
    inputPlaceholderSize: examples => `输入尺码，如 ${examples}`,
    inputPlaceholderFoot: (min, max) => `输入 ${min.toFixed(1)}–${max.toFixed(1)} 之间的脚长（如 24.5）`,
    quickPickLabel: '常用尺码快捷选择',
    resetBtn: '重置默认',
    resultTitle: '换算结果',
    copyReport: '复制报告',
    exactMatchBadge: '精确匹配',
    recommendedFitBadge: footCm => `脚长 ${footCm} cm 推荐尺码（向上取整不挤脚）`,
    activeInputBadge: '当前输入',
    intlRefLabel: '参考号型',
    measurementLabels: {
      bust: '胸围',
      chest: '胸围',
      waist: '腰围',
      hip: '臀围',
      height: '参考身高',
      age: '参考年龄',
      footLength: '对应脚长',
    },
    tableTitle: '完整国际尺码对照表',
    tableSubtitle: '当前匹配行已高亮显示；点击任意一行可直接查看该尺码换算详情',
    colRef: '参考',
    colMeasurements: '参考维度',
    errors: {
      invalid_category: () => '无效的尺码类目，请重新选择。',
      invalid_region: () => '无效的地区编码，请选择 CN / US / UK / EU / JP。',
      empty_input: () => '请输入尺码或脚长后再进行查询。',
      size_not_found: () => '未在当前类目的对照表中找到该尺码，请检查输入格式或从下方快捷尺码中选择。',
      foot_length_not_supported: () => '当前服装类目不支持按脚长反查，请切换至男鞋或女鞋。',
      invalid_foot_length: () => '脚长格式无效，请输入正数（例如 24.5 或 24.5 cm）。',
      foot_length_out_of_range: (min, max) =>
        `脚长超出支持范围，请输入 ${min?.toFixed(1) ?? '22.0'}–${max?.toFixed(1) ?? '30.0'} cm 之间的数值。`,
    },
    reportHeader: (categoryName, inputLabel) => `【国际尺码换算报告】${categoryName} · 输入：${inputLabel}`,
    reportNote: '提示：各品牌版型存在差异，结果仅供参考。',
  },
  'en-US': {
    disclaimer: 'Note: Sizing varies across brands and cuts (e.g., US cuts often run larger, JP cuts slimmer). These tables reflect common international reference standards for reference only.',
    categoryLabel: 'Category',
    categories: {
      women_clothing: "Women's Apparel",
      men_clothing: "Men's Apparel",
      kids_clothing: "Kids' Apparel",
      women_shoes: "Women's Shoes",
      men_shoes: "Men's Shoes",
    },
    regionLabel: 'Input Region / Lookup Mode',
    regions: {
      CN: 'CN (China)',
      US: 'US (United States)',
      UK: 'UK (United Kingdom)',
      EU: 'EU (Europe)',
      JP: 'JP (Japan)',
    },
    footLengthTab: 'Foot Length (cm)',
    inputLabelSize: 'Enter or Pick Size',
    inputLabelFoot: 'Enter Foot Length (cm)',
    inputPlaceholderSize: examples => `Enter a size, e.g. ${examples}`,
    inputPlaceholderFoot: (min, max) => `Enter foot length between ${min.toFixed(1)}–${max.toFixed(1)} cm`,
    quickPickLabel: 'Quick Pick Sizes',
    resetBtn: 'Reset',
    resultTitle: 'Conversion Result',
    copyReport: 'Copy Report',
    exactMatchBadge: 'Exact Match',
    recommendedFitBadge: footCm => `Recommended fit for ${footCm} cm foot (rounded up)`,
    activeInputBadge: 'Input',
    intlRefLabel: 'Reference',
    measurementLabels: {
      bust: 'Bust',
      chest: 'Chest',
      waist: 'Waist',
      hip: 'Hip',
      height: 'Height',
      age: 'Age',
      footLength: 'Foot Length',
    },
    tableTitle: 'Full International Size Chart',
    tableSubtitle: 'Matched row is highlighted; click any row to inspect and load its sizes',
    colRef: 'Ref',
    colMeasurements: 'Measurements',
    errors: {
      invalid_category: () => 'Invalid size category selected.',
      invalid_region: () => 'Invalid region code. Choose CN, US, UK, EU, or JP.',
      empty_input: () => 'Please enter a size or foot length to convert.',
      size_not_found: () => 'Size not found in this category table. Check the format or pick from the quick options below.',
      foot_length_not_supported: () => 'Foot length lookup is only available for Men’s and Women’s Shoes.',
      invalid_foot_length: () => 'Invalid foot length format. Enter a positive number such as 24.5.',
      foot_length_out_of_range: (min, max) =>
        `Foot length is out of supported range (${min?.toFixed(1) ?? '22.0'}–${max?.toFixed(1) ?? '30.0'} cm).`,
    },
    reportHeader: (categoryName, inputLabel) => `[International Size Report] ${categoryName} · Input: ${inputLabel}`,
    reportNote: 'Note: Brand fits vary; for reference only.',
  },
  'ja-JP': {
    disclaimer: 'ご注意：ブランドやシルエットによってサイズ感は異なります（米国サイズは大きめ、日本サイズは細めなど）。本換算表は一般的な国際基準の目安であり、参考用としてご利用ください。',
    categoryLabel: 'カテゴリ選択',
    categories: {
      women_clothing: 'レディースウェア',
      men_clothing: 'メンズウェア',
      kids_clothing: 'キッズウェア',
      women_shoes: 'レディースシューズ',
      men_shoes: 'メンズシューズ',
    },
    regionLabel: '入力地域・検索方法',
    regions: {
      CN: 'CN 中国',
      US: 'US アメリカ',
      UK: 'UK イギリス',
      EU: 'EU ヨーロッパ',
      JP: 'JP 日本',
    },
    footLengthTab: '足長から逆引き (cm)',
    inputLabelSize: 'サイズを入力または選択',
    inputLabelFoot: '足長を入力（cm）',
    inputPlaceholderSize: examples => `サイズを入力（例: ${examples}）`,
    inputPlaceholderFoot: (min, max) => `${min.toFixed(1)}〜${max.toFixed(1)} cm の数値を入力`,
    quickPickLabel: 'クイック選択',
    resetBtn: 'リセット',
    resultTitle: '換算結果',
    copyReport: 'レポートをコピー',
    exactMatchBadge: '完全一致',
    recommendedFitBadge: footCm => `足長 ${footCm} cm の推奨サイズ（切り上げ目安）`,
    activeInputBadge: '入力元',
    intlRefLabel: '参考表記',
    measurementLabels: {
      bust: 'バスト',
      chest: 'チェスト',
      waist: 'ウエスト',
      hip: 'ヒップ',
      height: '身長目安',
      age: '年齢目安',
      footLength: '足長目安',
    },
    tableTitle: '国際サイズ対照表（一覧）',
    tableSubtitle: '該当行がハイライト表示されます。任意の行をクリックするとそのサイズを読み込めます',
    colRef: '参考',
    colMeasurements: 'ヌード寸法目安',
    errors: {
      invalid_category: () => '無効なカテゴリです。再度選択してください。',
      invalid_region: () => '無効な地域コードです。CN / US / UK / EU / JP から選択してください。',
      empty_input: () => 'サイズまたは足長を入力してください。',
      size_not_found: () => '現在のカテゴリの対照表に該当サイズが見つかりません。入力形式を確認するか下のボタンから選択してください。',
      foot_length_not_supported: () => '足長からの逆引きはシューズカテゴリのみ対応しています。',
      invalid_foot_length: () => '足長の形式が正しくありません。24.5 のような正の数値を入力してください。',
      foot_length_out_of_range: (min, max) =>
        `足長が対応範囲外です（${min?.toFixed(1) ?? '22.0'}〜${max?.toFixed(1) ?? '30.0'} cm）。`,
    },
    reportHeader: (categoryName, inputLabel) => `【国際サイズ換算レポート】${categoryName} · 入力: ${inputLabel}`,
    reportNote: '※ ブランドによりサイズ感が異なるため、参考値としてご利用ください。',
  },
}

const DEFAULT_INPUT_BY_CATEGORY: Record<SizeCategory, { mode: SizeLookupMode; value: string }> = {
  women_clothing: { mode: 'CN', value: '165/88A' },
  men_clothing: { mode: 'CN', value: '175/92A' },
  kids_clothing: { mode: 'CN', value: '110' },
  women_shoes: { mode: 'CN', value: '37' },
  men_shoes: { mode: 'CN', value: '42' },
}

const FOOT_LENGTH_PRESETS: Record<'women_shoes' | 'men_shoes', readonly string[]> = {
  women_shoes: ['22.5', '23.0', '23.5', '24.0', '24.5', '25.0'],
  men_shoes: ['25.0', '25.5', '26.0', '26.5', '27.0', '27.5'],
}

function formatMeasurementsText(row: SizeRow, category: SizeCategory, ui: SizeConverterUi): string {
  const m = row.measurements
  const parts: string[] = []
  if (m.footCm !== undefined) {
    parts.push(`${ui.measurementLabels.footLength}: ${m.footCm.toFixed(1)} cm (${m.footMm} mm)`)
  }
  if (m.chestOrBustCm) {
    const label = category === 'women_clothing' ? ui.measurementLabels.bust : ui.measurementLabels.chest
    parts.push(`${label} ${m.chestOrBustCm} cm`)
  }
  if (m.waistCm) {
    parts.push(`${ui.measurementLabels.waist} ${m.waistCm} cm`)
  }
  if (m.hipCm) {
    parts.push(`${ui.measurementLabels.hip} ${m.hipCm} cm`)
  }
  if (m.heightCm) {
    parts.push(`${ui.measurementLabels.height} ${m.heightCm} cm`)
  }
  if (m.ageRange) {
    parts.push(`${ui.measurementLabels.age} ${m.ageRange}`)
  }
  return parts.join(' · ')
}

export default function SizeConverter() {
  const { language } = useI18n()
  const ui = UI_TEXT[language] ?? UI_TEXT['zh-CN']

  const [category, setCategory] = useState<SizeCategory>('women_clothing')
  const [lookupMode, setLookupMode] = useState<SizeLookupMode>('CN')
  const [inputValue, setInputValue] = useState<string>(DEFAULT_INPUT_BY_CATEGORY.women_clothing.value)

  const chart = useMemo(() => getSizeChart(category), [category])

  const result = useMemo(
    () => convertSize(category, lookupMode, inputValue),
    [category, lookupMode, inputValue],
  )

  const quickOptions = useMemo(() => {
    if (lookupMode === 'FOOT_CM') {
      if (category === 'women_shoes' || category === 'men_shoes') {
        return [...FOOT_LENGTH_PRESETS[category]]
      }
      return []
    }
    return getRegionOptions(category, lookupMode)
  }, [category, lookupMode])

  const handleCategoryChange = (nextCategory: SizeCategory) => {
    setCategory(nextCategory)
    const nextChart = getSizeChart(nextCategory)
    const nextMode: SizeLookupMode =
      lookupMode === 'FOOT_CM' && !nextChart.isShoes ? 'CN' : lookupMode
    setLookupMode(nextMode)

    if (nextMode === 'FOOT_CM' && nextChart.isShoes) {
      const midRow = nextChart.rows[Math.floor(nextChart.rows.length / 2)]
      setInputValue(midRow.measurements.footCm?.toFixed(1) ?? '25.0')
    } else if (nextMode !== 'FOOT_CM') {
      const midRow = nextChart.rows[2] ?? nextChart.rows[0]
      setInputValue(midRow.sizes[nextMode])
    } else {
      setInputValue(DEFAULT_INPUT_BY_CATEGORY[nextCategory].value)
    }
  }

  const handleModeChange = (nextMode: SizeLookupMode) => {
    setLookupMode(nextMode)
    if (result.ok) {
      if (nextMode === 'FOOT_CM') {
        if (result.matchedRow.measurements.footCm !== undefined) {
          setInputValue(result.matchedRow.measurements.footCm.toFixed(1))
        }
      } else {
        setInputValue(result.matchedRow.sizes[nextMode])
      }
      return
    }

    if (nextMode === 'FOOT_CM' && chart.isShoes) {
      const midRow = chart.rows[Math.floor(chart.rows.length / 2)]
      setInputValue(midRow.measurements.footCm?.toFixed(1) ?? '25.0')
    } else if (nextMode !== 'FOOT_CM') {
      const midRow = chart.rows[2] ?? chart.rows[0]
      setInputValue(midRow.sizes[nextMode])
    }
  }

  const handleRowSelect = (row: SizeRow) => {
    if (lookupMode === 'FOOT_CM') {
      if (row.measurements.footCm !== undefined) {
        setInputValue(row.measurements.footCm.toFixed(1))
      }
    } else {
      setInputValue(row.sizes[lookupMode])
    }
  }

  const handleReset = () => {
    const def = DEFAULT_INPUT_BY_CATEGORY[category]
    setLookupMode(def.mode)
    setInputValue(def.value)
  }

  const reportText = useMemo(() => {
    if (!result.ok) return ''
    const row = result.matchedRow
    const modeLabel =
      result.lookupMode === 'FOOT_CM' ? ui.footLengthTab : result.lookupMode
    const header = ui.reportHeader(ui.categories[category], `${modeLabel} ${result.input}`)
    const lines = [
      header,
      `${ui.intlRefLabel}: ${row.intlLabel}`,
      ...SIZE_REGIONS.map(r => `${r}: ${row.sizes[r]}`),
    ]
    const meas = formatMeasurementsText(row, category, ui)
    if (meas) {
      lines.push(`${ui.colMeasurements}: ${meas}`)
    }
    lines.push(ui.reportNote)
    return lines.join('\n')
  }, [result, category, ui])

  const placeholderText = useMemo(() => {
    if (lookupMode === 'FOOT_CM') {
      return ui.inputPlaceholderFoot(chart.minFootCm ?? 22.0, chart.maxFootCm ?? 30.0)
    }
    const examples = quickOptions.slice(1, 4).join(' / ')
    return ui.inputPlaceholderSize(examples)
  }, [lookupMode, chart, quickOptions, ui])

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* Disclaimer banner */}
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200 text-xs sm:text-sm">
          <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>{ui.disclaimer}</span>
        </div>

        {/* Category + Region + Input card */}
        <div className="card p-5 flex flex-col gap-5">
          {/* Category switch */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                {ui.categoryLabel}
              </span>
              <button
                type="button"
                onClick={handleReset}
                className="btn-ghost btn-sm text-xs"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{ui.resetBtn}</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {SIZE_CATEGORIES.map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleCategoryChange(cat)}
                  className={`btn btn-sm ${
                    category === cat ? 'btn-primary' : 'btn-secondary'
                  }`}
                >
                  {ui.categories[cat]}
                </button>
              ))}
            </div>
          </div>

          {/* Region / Foot length mode switch */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
              {ui.regionLabel}
            </span>
            <div className="flex flex-wrap gap-2">
              {SIZE_REGIONS.map(region => (
                <button
                  key={region}
                  type="button"
                  onClick={() => handleModeChange(region)}
                  className={`btn btn-sm ${
                    lookupMode === region ? 'btn-primary' : 'btn-secondary'
                  }`}
                >
                  {ui.regions[region]}
                </button>
              ))}
              {chart.isShoes && (
                <button
                  type="button"
                  onClick={() => handleModeChange('FOOT_CM')}
                  className={`btn btn-sm ${
                    lookupMode === 'FOOT_CM' ? 'btn-primary' : 'btn-secondary'
                  }`}
                >
                  <Ruler className="w-3.5 h-3.5" />
                  <span>{ui.footLengthTab}</span>
                </button>
              )}
            </div>
          </div>

          {/* Input + Quick picks */}
          <div className="flex flex-col gap-3">
            <div>
              <label className="label text-xs font-semibold text-gray-600 dark:text-gray-400">
                {lookupMode === 'FOOT_CM' ? ui.inputLabelFoot : ui.inputLabelSize}
              </label>
              <input
                type="text"
                value={inputValue}
                onChange={e => setInputValue(e.target.value)}
                placeholder={placeholderText}
                className="input-field font-mono text-base sm:max-w-md"
              />
            </div>

            {quickOptions.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.quickPickLabel}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {quickOptions.map(opt => {
                    const isSelected =
                      inputValue.trim().toUpperCase() === opt.toUpperCase()
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setInputValue(opt)}
                        className={`px-2.5 py-1 rounded-lg border text-xs font-mono transition-colors ${
                          isSelected
                            ? 'bg-brand-600 text-white border-brand-600'
                            : 'bg-gray-50 dark:bg-gray-800/70 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                        }`}
                      >
                        {lookupMode === 'FOOT_CM' ? `${opt} cm` : opt}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Error state OR Result Cards */}
        {result.ok === false ? (
          <div
            role="alert"
            className="card p-5 border-red-200 dark:border-red-900 bg-red-50/70 dark:bg-red-950/30 text-red-700 dark:text-red-300 flex items-start gap-3"
          >
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div className="text-sm">
              {ui.errors[result.error](result.minFootCm, result.maxFootCm)}
            </div>
          </div>
        ) : (
          <div className="card p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-base font-bold">{ui.resultTitle}</h2>
                <span className="badge bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                  {ui.intlRefLabel}: {result.matchedRow.intlLabel}
                </span>
                {result.exactMatch ? (
                  <span className="badge bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    {ui.exactMatchBadge}
                  </span>
                ) : (
                  <span className="badge bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800">
                    {ui.recommendedFitBadge(result.footCmInput ?? 0)}
                  </span>
                )}
              </div>
              <CopyButton
                text={reportText}
                label={ui.copyReport}
                className="border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900"
              />
            </div>

            {/* 5 Region Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {SIZE_REGIONS.map(region => {
                const isActive = lookupMode === region
                const val = result.matchedRow.sizes[region]
                return (
                  <div
                    key={region}
                    className={`p-3.5 rounded-xl border flex flex-col gap-1.5 transition-colors ${
                      isActive
                        ? 'bg-brand-50/70 dark:bg-brand-950/30 border-brand-300 dark:border-brand-700'
                        : 'bg-gray-50/80 dark:bg-gray-900/80 border-gray-200 dark:border-gray-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                        {region}
                      </span>
                      {isActive && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-600 text-white font-medium">
                          {ui.activeInputBadge}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-lg text-gray-900 dark:text-gray-100">
                        {val}
                      </span>
                      <CopyButton text={val} />
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Measurements summary bar */}
            <div className="px-3.5 py-2.5 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-800 text-xs sm:text-sm text-gray-600 dark:text-gray-300">
              <span className="font-semibold text-gray-700 dark:text-gray-200 mr-2">
                {ui.colMeasurements}:
              </span>
              <span className="font-mono">
                {formatMeasurementsText(result.matchedRow, category, ui)}
              </span>
            </div>
          </div>
        )}

        {/* Full Reference Table */}
        <div className="card p-5 flex flex-col gap-3">
          <div>
            <h2 className="text-base font-bold">{ui.tableTitle}</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              {ui.tableSubtitle}
            </p>
          </div>

          <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-800">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-gray-50 dark:bg-gray-800/80 text-xs uppercase text-gray-500 dark:text-gray-400">
                <tr>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap">{ui.colRef}</th>
                  {SIZE_REGIONS.map(r => (
                    <th
                      key={r}
                      className={`px-3 py-2.5 font-semibold whitespace-nowrap ${
                        lookupMode === r ? 'text-brand-600 dark:text-brand-400' : ''
                      }`}
                    >
                      {r}
                    </th>
                  ))}
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap">
                    {ui.colMeasurements}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                {chart.rows.map(row => {
                  const isMatched = result.ok && result.matchedRow.id === row.id
                  return (
                    <tr
                      key={row.id}
                      onClick={() => handleRowSelect(row)}
                      className={`cursor-pointer transition-colors ${
                        isMatched
                          ? 'bg-brand-50/80 dark:bg-brand-950/40 font-semibold'
                          : 'hover:bg-gray-50 dark:hover:bg-gray-800/40'
                      }`}
                    >
                      <td className="px-3 py-2.5 whitespace-nowrap font-mono">
                        <span className="inline-flex items-center gap-1.5">
                          <span>{row.intlLabel}</span>
                          {isMatched && (
                            <span className="w-2 h-2 rounded-full bg-brand-600 inline-block" />
                          )}
                        </span>
                      </td>
                      {SIZE_REGIONS.map(r => (
                        <td
                          key={r}
                          className={`px-3 py-2.5 whitespace-nowrap font-mono ${
                            isMatched && lookupMode === r
                              ? 'text-brand-600 dark:text-brand-400 font-bold'
                              : ''
                          }`}
                        >
                          {row.sizes[r]}
                        </td>
                      ))}
                      <td className="px-3 py-2.5 text-xs text-gray-600 dark:text-gray-300 whitespace-nowrap font-mono">
                        {formatMeasurementsText(row, category, ui)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
