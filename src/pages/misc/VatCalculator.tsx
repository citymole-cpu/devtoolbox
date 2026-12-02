import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  MAX_VAT_AMOUNT,
  VAT_PRESET_RATES,
  calculateVat,
  convertVatAmount,
  parseBatchAmountsText,
  type VatDirection,
  type VatErrorCode,
  type VatPresetRate,
  type VatRowInput,
} from '../../lib/vatCalculator'
import {
  AlertCircle,
  ArrowLeftRight,
  Calculator,
  ClipboardPaste,
  Info,
  Layers,
  ListChecks,
  Plus,
  Receipt,
  Trash2,
} from 'lucide-react'

type InputMode = 'single' | 'batch'

const QUICK_AMOUNTS = [1000, 10000, 50000, 100000]

let nextRowSeq = 3

function createDefaultBatchRows(): VatRowInput[] {
  return [
    { id: 'vat-row-1', label: '', amount: '11300' },
    { id: 'vat-row-2', label: '', amount: '5650' },
  ]
}

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatNumberTrim(value: number): string {
  if (!Number.isFinite(value)) return '0'
  return String(Number(value.toFixed(4)))
}

export default function VatCalculator() {
  const { language } = useI18n()

  const [direction, setDirection] = useState<VatDirection>('included_to_excluded')
  const [inputMode, setInputMode] = useState<InputMode>('single')
  const [selectedPreset, setSelectedPreset] = useState<VatPresetRate | 'custom'>(13)
  const [customRate, setCustomRate] = useState<string>('13')
  const [singleAmount, setSingleAmount] = useState<string>('11300')
  const [batchRows, setBatchRows] = useState<VatRowInput[]>(createDefaultBatchRows)
  const [pasteOpen, setPasteOpen] = useState<boolean>(false)
  const [pasteText, setPasteText] = useState<string>('')

  const activeRateText = selectedPreset === 'custom' ? customRate : String(selectedPreset)

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        sectionTitle: 'VAT Conversion Settings',
        clear: 'Clear',
        copyResult: 'Copy Result',
        copyCsv: 'Copy CSV',
        directionLabel: 'Conversion Direction',
        dirIncludedToExcluded: 'Tax-Included → Tax-Excluded',
        dirIncludedToExcludedDesc: 'Tax-Excluded = Tax-Included ÷ (1 + Rate)',
        dirExcludedToIncluded: 'Tax-Excluded → Tax-Included',
        dirExcludedToIncludedDesc: 'VAT = Tax-Excluded × Rate; Total = Excl + VAT',
        modeLabel: 'Calculation Mode',
        modeSingle: 'Single Amount',
        modeBatch: 'Batch Rows',
        rateLabel: 'VAT Rate / Levy Rate',
        rateCustomBtn: 'Custom Rate',
        rateCustomPlaceholder: 'e.g. 5 or 13',
        rateHint: 'Supports 0% – 100% (up to 4 decimal places).',
        presetNames: {
          13: '13% · General Goods / Sales',
          9: '9% · Construction / Transport / Real Estate',
          6: '6% · Modern / Financial / Lifestyle Services',
          3: '3% · Small-Scale Taxpayer Standard Rate',
          1: '1% · Small-Scale Taxpayer Reduced Rate',
        } as Record<VatPresetRate, string>,
        amountLabelIncluded: 'Tax-Included Amount (CNY)',
        amountLabelExcluded: 'Tax-Excluded Amount (CNY)',
        amountPlaceholder: 'e.g. 11300',
        amountHint: `Valid range: > 0 up to ¥${MAX_VAT_AMOUNT.toLocaleString('en-US')}. Rounded to cents (0.01) per row.`,
        quickPresets: 'Quick Amounts',
        batchTitle: 'Batch Amount Rows',
        addRow: 'Add Row',
        pasteToggle: 'Paste Multi-Line',
        pastePlaceholder: 'Paste one amount per line, e.g.\n11300\n5650\n2260',
        pasteApply: 'Import Rows',
        pasteEmptyHint: 'No valid numbers detected in pasted text.',
        itemPlaceholder: (idx: number) => `Item #${idx} (optional)`,
        colItem: 'Item',
        colInputIncluded: 'Input (Incl. Tax)',
        colInputExcluded: 'Input (Excl. Tax)',
        colTaxExcluded: 'Tax-Excluded',
        colTaxAmount: 'VAT Amount',
        colTaxIncluded: 'Tax-Included',
        colAction: 'Action',
        totalRowLabel: 'Total',
        emptyHint: 'Enter a valid amount and VAT rate to view the tax-excluded price, VAT amount, and summary.',
        cardTaxExcluded: 'Tax-Excluded Price',
        cardTaxAmount: 'VAT Amount (Output Tax)',
        cardTaxIncluded: 'Tax-Included Price',
        cardTotalSuffix: ' (Total)',
        shareBarTitle: 'Price Composition',
        shareExcludedLabel: 'Tax-Excluded',
        shareVatLabel: 'VAT',
        detailTitle: 'Formula & Calculation Summary',
        labelDirection: 'Conversion Direction',
        labelAppliedRate: 'Applied VAT Rate',
        labelFormula: 'Formula Used',
        formulaInclToExcl: (rate: string) => `Tax-Excluded = Tax-Included ÷ (1 + ${rate}%)`,
        formulaExclToIncl: (rate: string) => `VAT = Tax-Excluded × ${rate}%, Tax-Included = Excl + VAT`,
        batchDetailTitle: 'Batch Breakdown & Summary',
        rowCountLabel: (n: number) => `${n} item(s)`,
        compareTitle: 'Multi-Rate Quick Reference (Same Input Total)',
        compareRateCol: 'VAT Rate Tier',
        disclaimerTitle: 'Policy & Reference Notice',
        disclaimerBody:
          'Preset VAT rates (13%, 9%, 6%) and small-scale taxpayer levy rates (3%, 1%) reflect common current reference tiers. Actual applicable tax rates, exemptions, and rounding rules are subject to official tax authority regulations. Results are for reference only.',
        rowErrorPrefix: (rowIdx: number) => `Row #${rowIdx + 1}: `,
        errors: {
          invalid_rate: 'Please enter a valid numeric VAT rate.',
          rate_out_of_range: 'VAT rate must be between 0% and 100%.',
          empty_rows: 'Please add at least one amount row.',
          invalid_amount: 'Please enter a valid numeric amount.',
          amount_non_positive: 'Amount must be greater than 0.',
          amount_out_of_range: `Amount must not exceed ¥${MAX_VAT_AMOUNT.toLocaleString('en-US')}.`,
        } as Record<VatErrorCode, string>,
        copySummary: (d: {
          dirText: string
          rate: string
          excl: string
          tax: string
          incl: string
          count: number
        }) =>
          [
            `VAT Calculation (${d.dirText})`,
            `VAT Rate: ${d.rate}%`,
            `Items: ${d.count}`,
            `Tax-Excluded Total: ¥${d.excl}`,
            `VAT Total: ¥${d.tax}`,
            `Tax-Included Total: ¥${d.incl}`,
          ].join('\n'),
      }
    }

    if (language === 'ja-JP') {
      return {
        sectionTitle: '増値税（付加価値税）換算設定',
        clear: 'クリア',
        copyResult: '結果をコピー',
        copyCsv: 'CSVコピー',
        directionLabel: '換算方向',
        dirIncludedToExcluded: '税込価格 → 税抜価格・税額',
        dirIncludedToExcludedDesc: '税抜価格 = 税込価格 ÷ (1 + 税率)',
        dirExcludedToIncluded: '税抜価格 → 税込価格・税額',
        dirExcludedToIncludedDesc: '税額 = 税抜価格 × 税率、税込 = 税抜 + 税額',
        modeLabel: '計算モード',
        modeSingle: '単一計算',
        modeBatch: '一括計算（複数行）',
        rateLabel: '税率・徴収率',
        rateCustomBtn: 'カスタム税率',
        rateCustomPlaceholder: '例: 5 または 13',
        rateHint: '0% ～ 100% の範囲で入力可能（小数第4位まで対応）。',
        presetNames: {
          13: '13% · 一般納税者 貨物販売・動産リース等',
          9: '9% · 建設・運輸・不動産・農産品等',
          6: '6% · 現代サービス・金融・生活サービス等',
          3: '3% · 小規模納税者 標準徴収率',
          1: '1% · 小規模納税者 優遇徴収率',
        } as Record<VatPresetRate, string>,
        amountLabelIncluded: '税込価格（元）',
        amountLabelExcluded: '税抜価格（元）',
        amountPlaceholder: '例: 11300',
        amountHint: `0 超 ～ ¥${MAX_VAT_AMOUNT.toLocaleString('en-US')} 以下。各行は分（0.01）単位で四捨五入し合算します。`,
        quickPresets: 'よく使う金額',
        batchTitle: '一括金額リスト',
        addRow: '行を追加',
        pasteToggle: '複数行貼り付け',
        pastePlaceholder: '1行に1金額を貼り付け（例）\n11300\n5650\n2260',
        pasteApply: '行に反映',
        pasteEmptyHint: '貼り付けたテキストに有効な数値が見つかりません。',
        itemPlaceholder: (idx: number) => `項目 #${idx}（任意）`,
        colItem: '項目',
        colInputIncluded: '入力（税込）',
        colInputExcluded: '入力（税抜）',
        colTaxExcluded: '税抜価格',
        colTaxAmount: '税額',
        colTaxIncluded: '税込価格',
        colAction: '操作',
        totalRowLabel: '合計',
        emptyHint: '金額と税率を入力すると、税抜価格・税額・税込価格および一括合計をリアルタイム算出します。',
        cardTaxExcluded: '税抜価格',
        cardTaxAmount: '増値税額（売上税額）',
        cardTaxIncluded: '税込価格',
        cardTotalSuffix: '（合計）',
        shareBarTitle: '価格構成比',
        shareExcludedLabel: '税抜本体',
        shareVatLabel: '税額',
        detailTitle: '計算式・サマリー',
        labelDirection: '換算方向',
        labelAppliedRate: '適用税率',
        labelFormula: '計算式',
        formulaInclToExcl: (rate: string) => `税抜価格 = 税込価格 ÷ (1 + ${rate}%)`,
        formulaExclToIncl: (rate: string) => `税額 = 税抜価格 × ${rate}%、税込価格 = 税抜 + 税額`,
        batchDetailTitle: '一括計算明細・合計',
        rowCountLabel: (n: number) => `${n} 件`,
        compareTitle: '主要税率別クイック比較（同じ入力合計）',
        compareRateCol: '税率区分',
        disclaimerTitle: '税率・参考表示に関するご注意',
        disclaimerBody:
          '13%・9%・6% の税率および 3%・1% の小規模納税者徴収率は現行の一般的な参考値です。実際の適用税率・免税規定・端数処理は税務当局の最新規定に従ってください。試算結果は参考用です。',
        rowErrorPrefix: (rowIdx: number) => `${rowIdx + 1}行目：`,
        errors: {
          invalid_rate: '有効な税率（数値）を入力してください。',
          rate_out_of_range: '税率は 0% ～ 100% の範囲で指定してください。',
          empty_rows: '少なくとも1行以上の金額を追加してください。',
          invalid_amount: '有効な金額（数値）を入力してください。',
          amount_non_positive: '金額は 0 より大きい値を入力してください。',
          amount_out_of_range: `金額は ¥${MAX_VAT_AMOUNT.toLocaleString('en-US')} 以下にしてください。`,
        } as Record<VatErrorCode, string>,
        copySummary: (d: {
          dirText: string
          rate: string
          excl: string
          tax: string
          incl: string
          count: number
        }) =>
          [
            `増値税計算結果（${d.dirText}）`,
            `税率: ${d.rate}%`,
            `件数: ${d.count}`,
            `税抜合計: ¥${d.excl}`,
            `税額合計: ¥${d.tax}`,
            `税込合計: ¥${d.incl}`,
          ].join('\n'),
      }
    }

    return {
      sectionTitle: '增值税换算配置',
      clear: '清空',
      copyResult: '复制结果',
      copyCsv: '复制 CSV',
      directionLabel: '换算方向',
      dirIncludedToExcluded: '已知含税价 → 求不含税价与税额',
      dirIncludedToExcludedDesc: '不含税价 = 含税价 ÷ (1 + 税率)',
      dirExcludedToIncluded: '已知不含税价 → 求含税价与税额',
      dirExcludedToIncludedDesc: '税额 = 不含税价 × 税率，含税价 = 不含税价 + 税额',
      modeLabel: '计算模式',
      modeSingle: '单笔换算',
      modeBatch: '批量换算（多行汇总）',
      rateLabel: '增值税税率 / 征收率',
      rateCustomBtn: '自定义税率',
      rateCustomPlaceholder: '如 5 或 13',
      rateHint: '支持 0% – 100%（最多 4 位小数）。',
      presetNames: {
        13: '13% · 一般纳税人货物/加工修理修配等',
        9: '9% · 建筑/交通/不动产/农产品等',
        6: '6% · 现代服务/金融/生活服务等',
        3: '3% · 小规模纳税人征收率',
        1: '1% · 小规模纳税人优惠征收率',
      } as Record<VatPresetRate, string>,
      amountLabelIncluded: '含税金额（元）',
      amountLabelExcluded: '不含税金额（元）',
      amountPlaceholder: '例如 11300',
      amountHint: `支持大于 0 且不超过 ¥${MAX_VAT_AMOUNT.toLocaleString('en-US')}，逐行四舍五入到分（0.01 元）后再汇总。`,
      quickPresets: '常用快捷金额',
      batchTitle: '批量金额明细',
      addRow: '添加一行',
      pasteToggle: '批量粘贴多行',
      pastePlaceholder: '每行输入一个金额（支持回车或制表符分隔），例如：\n11300\n5650\n2260',
      pasteApply: '导入到列表',
      pasteEmptyHint: '未在粘贴内容中识别到金额文本。',
      itemPlaceholder: (idx: number) => `明细 #${idx}（可选备注）`,
      colItem: '项目/备注',
      colInputIncluded: '输入（含税价）',
      colInputExcluded: '输入（不含税价）',
      colTaxExcluded: '不含税价',
      colTaxAmount: '税额',
      colTaxIncluded: '含税价',
      colAction: '操作',
      totalRowLabel: '汇总合计',
      emptyHint: '输入金额并选择税率，即可实时计算不含税价、销项税额、含税价与批量合计。',
      cardTaxExcluded: '不含税价',
      cardTaxAmount: '增值税额（销项税额）',
      cardTaxIncluded: '含税价',
      cardTotalSuffix: '（合计）',
      shareBarTitle: '含税价构成占比',
      shareExcludedLabel: '不含税价',
      shareVatLabel: '增值税额',
      detailTitle: '换算公式与汇总摘要',
      labelDirection: '换算方向',
      labelAppliedRate: '适用税率',
      labelFormula: '计算公式',
      formulaInclToExcl: (rate: string) => `不含税价 = 含税价 ÷ (1 + ${rate}%)`,
      formulaExclToIncl: (rate: string) => `税额 = 不含税价 × ${rate}%，含税价 = 不含税价 + 税额`,
      batchDetailTitle: '逐行换算明细与汇总合计',
      rowCountLabel: (n: number) => `共 ${n} 行`,
      compareTitle: '常见税率档位快捷对照（按当前输入总额）',
      compareRateCol: '税率档位',
      disclaimerTitle: '税率说明与免责声明',
      disclaimerBody:
        '13%、9%、6% 税率及 3%、1% 小规模纳税人征收率为现行常见档位参考；实际适用税率、免税政策及开票尾差规则以国家税务总局最新规定为准，计算结果仅供参考。',
      rowErrorPrefix: (rowIdx: number) => `第 ${rowIdx + 1} 行：`,
      errors: {
        invalid_rate: '请输入合法的税率数字。',
        rate_out_of_range: '税率必须在 0% 到 100% 之间。',
        empty_rows: '请至少保留一行金额进行计算。',
        invalid_amount: '请输入合法的数字金额。',
        amount_non_positive: '金额必须大于 0 元。',
        amount_out_of_range: `单行金额不能超过 ¥${MAX_VAT_AMOUNT.toLocaleString('en-US')}。`,
      } as Record<VatErrorCode, string>,
      copySummary: (d: {
        dirText: string
        rate: string
        excl: string
        tax: string
        incl: string
        count: number
      }) =>
        [
          `增值税换算结果（${d.dirText}）`,
          `适用税率：${d.rate}%`,
          `明细笔数：${d.count} 笔`,
          `不含税价合计：¥${d.excl}`,
          `税额合计：¥${d.tax}`,
          `含税价合计：¥${d.incl}`,
        ].join('\n'),
    }
  }, [language])

  const activeRows: VatRowInput[] = useMemo(() => {
    if (inputMode === 'single') {
      return [{ id: 'single', label: '#1', amount: singleAmount }]
    }
    return batchRows
  }, [inputMode, singleAmount, batchRows])

  const hasAnyInput = useMemo(() => {
    if (inputMode === 'single') return singleAmount.trim() !== ''
    return batchRows.some(r => r.amount.trim() !== '')
  }, [inputMode, singleAmount, batchRows])

  const outcome = useMemo(
    () =>
      calculateVat({
        direction,
        ratePercent: activeRateText,
        rows: activeRows,
      }),
    [direction, activeRateText, activeRows]
  )

  const rowErrorMap = useMemo(() => {
    const map = new Map<string, VatErrorCode>()
    if ('rowErrors' in outcome) {
      for (const re of outcome.rowErrors) {
        map.set(re.rowId, re.code)
      }
    }
    return map
  }, [outcome])

  const multiRateComparison = useMemo(() => {
    if (!outcome.ok) return []
    const baseTotal =
      direction === 'included_to_excluded'
        ? outcome.data.totalTaxIncluded
        : outcome.data.totalTaxExcluded
    return VAT_PRESET_RATES.map(rate => {
      const converted = convertVatAmount(baseTotal, rate / 100, direction)
      return {
        rate,
        ...converted,
      }
    })
  }, [outcome, direction])

  const copyText = useMemo(() => {
    if (!outcome.ok) return ''
    const d = outcome.data
    return ui.copySummary({
      dirText:
        d.direction === 'included_to_excluded'
          ? ui.dirIncludedToExcluded
          : ui.dirExcludedToIncluded,
      rate: formatNumberTrim(d.ratePercent),
      excl: formatMoney(d.totalTaxExcluded),
      tax: formatMoney(d.totalTaxAmount),
      incl: formatMoney(d.totalTaxIncluded),
      count: d.rows.length,
    })
  }, [outcome, ui])

  const copyCsvText = useMemo(() => {
    if (!outcome.ok) return ''
    const header = [ui.colItem, ui.colTaxExcluded, ui.colTaxAmount, ui.colTaxIncluded].join(',')
    const lines = outcome.data.rows.map(r =>
      [
        `"${r.label.replace(/"/g, '""')}"`,
        r.taxExcluded.toFixed(2),
        r.taxAmount.toFixed(2),
        r.taxIncluded.toFixed(2),
      ].join(',')
    )
    lines.push(
      [
        `"${ui.totalRowLabel}"`,
        outcome.data.totalTaxExcluded.toFixed(2),
        outcome.data.totalTaxAmount.toFixed(2),
        outcome.data.totalTaxIncluded.toFixed(2),
      ].join(',')
    )
    return [header, ...lines].join('\n')
  }, [outcome, ui])

  const handleAddRow = () => {
    const id = `vat-row-${nextRowSeq++}`
    setBatchRows(prev => [...prev, { id, label: '', amount: '' }])
  }

  const handleRemoveRow = (id: string) => {
    setBatchRows(prev => (prev.length <= 1 ? prev : prev.filter(r => r.id !== id)))
  }

  const handleUpdateRow = (id: string, patch: Partial<VatRowInput>) => {
    setBatchRows(prev => prev.map(r => (r.id === id ? { ...r, ...patch } : r)))
  }

  const handleApplyPaste = () => {
    const parts = parseBatchAmountsText(pasteText)
    if (parts.length === 0) return
    const newRows: VatRowInput[] = parts.map(amount => ({
      id: `vat-row-${nextRowSeq++}`,
      label: '',
      amount,
    }))
    setBatchRows(newRows)
    setPasteOpen(false)
    setPasteText('')
  }

  const handleClear = () => {
    if (inputMode === 'single') {
      setSingleAmount('')
    } else {
      setBatchRows([{ id: `vat-row-${nextRowSeq++}`, label: '', amount: '' }])
    }
  }

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Configuration & Input Card */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
              <Calculator className="w-4 h-4 text-orange-500" />
              {ui.sectionTitle}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {outcome.ok && <CopyButton text={copyText} label={ui.copyResult} />}
              {outcome.ok && inputMode === 'batch' && (
                <CopyButton text={copyCsvText} label={ui.copyCsv} />
              )}
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {ui.clear}
              </button>
            </div>
          </div>

          {/* Direction & Mode */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-2">
              <span className="block text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                {ui.directionLabel}
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setDirection('included_to_excluded')}
                  className={`text-left rounded-lg border p-3 transition-colors ${
                    direction === 'included_to_excluded'
                      ? 'border-orange-500 bg-orange-50/70 dark:bg-orange-950/30 text-orange-700 dark:text-orange-300'
                      : 'border-gray-200 dark:border-gray-700 hover:border-orange-300 dark:hover:border-orange-700 text-gray-700 dark:text-gray-300'
                  }`}
                >
                  <div className="text-xs sm:text-sm font-semibold">{ui.dirIncludedToExcluded}</div>
                  <div className="mt-0.5 text-[11px] opacity-80 font-mono">
                    {ui.dirIncludedToExcludedDesc}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setDirection('excluded_to_included')}
                  className={`text-left rounded-lg border p-3 transition-colors ${
                    direction === 'excluded_to_included'
                      ? 'border-orange-500 bg-orange-50/70 dark:bg-orange-950/30 text-orange-700 dark:text-orange-300'
                      : 'border-gray-200 dark:border-gray-700 hover:border-orange-300 dark:hover:border-orange-700 text-gray-700 dark:text-gray-300'
                  }`}
                >
                  <div className="text-xs sm:text-sm font-semibold">{ui.dirExcludedToIncluded}</div>
                  <div className="mt-0.5 text-[11px] opacity-80 font-mono">
                    {ui.dirExcludedToIncludedDesc}
                  </div>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                {ui.modeLabel}
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setInputMode('single')}
                  className={`rounded-lg border px-3 py-3 text-xs sm:text-sm font-semibold transition-colors ${
                    inputMode === 'single'
                      ? 'border-orange-500 bg-orange-50/70 dark:bg-orange-950/30 text-orange-700 dark:text-orange-300'
                      : 'border-gray-200 dark:border-gray-700 hover:border-orange-300 dark:hover:border-orange-700 text-gray-700 dark:text-gray-300'
                  }`}
                >
                  {ui.modeSingle}
                </button>
                <button
                  type="button"
                  onClick={() => setInputMode('batch')}
                  className={`rounded-lg border px-3 py-3 text-xs sm:text-sm font-semibold transition-colors ${
                    inputMode === 'batch'
                      ? 'border-orange-500 bg-orange-50/70 dark:bg-orange-950/30 text-orange-700 dark:text-orange-300'
                      : 'border-gray-200 dark:border-gray-700 hover:border-orange-300 dark:hover:border-orange-700 text-gray-700 dark:text-gray-300'
                  }`}
                >
                  {ui.modeBatch}
                </button>
              </div>
            </div>
          </div>

          {/* Tax Rate Selection */}
          <div className="space-y-2.5">
            <span className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              {ui.rateLabel}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {VAT_PRESET_RATES.map(rate => {
                const active = selectedPreset === rate
                return (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => {
                      setSelectedPreset(rate)
                      setCustomRate(String(rate))
                    }}
                    className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors ${
                      active
                        ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 font-semibold'
                        : 'border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-orange-300 dark:hover:border-orange-700'
                    }`}
                  >
                    {ui.presetNames[rate]}
                  </button>
                )
              })}
              <button
                type="button"
                onClick={() => setSelectedPreset('custom')}
                className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors ${
                  selectedPreset === 'custom'
                    ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 font-semibold'
                    : 'border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-orange-300 dark:hover:border-orange-700'
                }`}
              >
                {ui.rateCustomBtn}
              </button>
            </div>

            {selectedPreset === 'custom' && (
              <div className="pt-1 max-w-xs space-y-1">
                <div className="relative">
                  <input
                    id="vat-custom-rate"
                    type="text"
                    inputMode="decimal"
                    value={customRate}
                    onChange={e => setCustomRate(e.target.value)}
                    placeholder={ui.rateCustomPlaceholder}
                    className="w-full pr-8 pl-3.5 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-gray-400">
                    %
                  </span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">{ui.rateHint}</p>
              </div>
            )}
          </div>

          {/* Single or Batch Inputs */}
          {inputMode === 'single' ? (
            <div className="space-y-2.5">
              <label
                htmlFor="vat-single-amount"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                {direction === 'included_to_excluded'
                  ? ui.amountLabelIncluded
                  : ui.amountLabelExcluded}
              </label>
              <input
                id="vat-single-amount"
                type="text"
                inputMode="decimal"
                value={singleAmount}
                onChange={e => setSingleAmount(e.target.value)}
                placeholder={ui.amountPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400">{ui.amountHint}</p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.quickPresets}:
                </span>
                {QUICK_AMOUNTS.map(amount => {
                  const active = Number(singleAmount.trim()) === amount && singleAmount.trim() !== ''
                  return (
                    <button
                      key={amount}
                      type="button"
                      onClick={() => setSingleAmount(String(amount))}
                      className={`px-2.5 py-1 rounded-lg border text-xs font-mono transition-colors ${
                        active
                          ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 font-semibold'
                          : 'border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-orange-300 dark:hover:border-orange-700'
                      }`}
                    >
                      ¥{amount.toLocaleString('en-US')}
                    </button>
                  )
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  {ui.batchTitle}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPasteOpen(prev => !prev)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5" />
                    {ui.pasteToggle}
                  </button>
                  <button
                    type="button"
                    onClick={handleAddRow}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-medium transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {ui.addRow}
                  </button>
                </div>
              </div>

              {pasteOpen && (
                <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950/60 p-3 space-y-2">
                  <textarea
                    rows={4}
                    value={pasteText}
                    onChange={e => setPasteText(e.target.value)}
                    placeholder={ui.pastePlaceholder}
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-gray-500 dark:text-gray-400">
                      {pasteText.trim() !== '' && parseBatchAmountsText(pasteText).length === 0
                        ? ui.pasteEmptyHint
                        : ui.amountHint}
                    </span>
                    <button
                      type="button"
                      onClick={handleApplyPaste}
                      disabled={parseBatchAmountsText(pasteText).length === 0}
                      className="px-3 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 disabled:opacity-40 text-white text-xs font-medium transition-colors"
                    >
                      {ui.pasteApply}
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                {batchRows.map((row, idx) => {
                  const rowErr = rowErrorMap.get(row.id)
                  return (
                    <div
                      key={row.id}
                      className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2 items-center"
                    >
                      <input
                        type="text"
                        value={row.label ?? ''}
                        onChange={e => handleUpdateRow(row.id, { label: e.target.value })}
                        placeholder={ui.itemPlaceholder(idx + 1)}
                        className="px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                      />
                      <input
                        type="text"
                        inputMode="decimal"
                        value={row.amount}
                        onChange={e => handleUpdateRow(row.id, { amount: e.target.value })}
                        placeholder={
                          direction === 'included_to_excluded'
                            ? ui.colInputIncluded
                            : ui.colInputExcluded
                        }
                        className={`px-3 py-2 rounded-lg border bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 ${
                          rowErr
                            ? 'border-red-400 dark:border-red-700'
                            : 'border-gray-300 dark:border-gray-700'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveRow(row.id)}
                        disabled={batchRows.length <= 1}
                        aria-label={ui.clear}
                        className="p-2 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-40 transition-colors justify-self-end sm:justify-self-auto"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )
                })}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">{ui.amountHint}</p>
            </div>
          )}

          {/* Validation Errors */}
          {'errors' in outcome && hasAnyInput && (
            <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3.5 text-sm text-red-700 dark:text-red-300 space-y-1">
              {outcome.errors
                .filter(
                  e =>
                    e === 'invalid_rate' ||
                    e === 'rate_out_of_range' ||
                    e === 'empty_rows' ||
                    inputMode === 'single'
                )
                .map(err => (
                  <div key={err} className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>{ui.errors[err]}</span>
                  </div>
                ))}
              {inputMode === 'batch' &&
                outcome.rowErrors.map(re => (
                  <div key={`${re.rowId}-${re.code}`} className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>
                      {ui.rowErrorPrefix(re.rowIndex)}
                      {ui.errors[re.code]}
                    </span>
                  </div>
                ))}
            </div>
          )}
        </div>

        {/* Results */}
        {outcome.ok ? (
          <div className="space-y-6">
            {/* Summary Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-900/50 p-4">
                <div className="text-xs text-emerald-700 dark:text-emerald-400">
                  {ui.cardTaxExcluded}
                  {outcome.data.rows.length > 1 ? ui.cardTotalSuffix : ''}
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-emerald-700 dark:text-emerald-300">
                  ¥{formatMoney(outcome.data.totalTaxExcluded)}
                </div>
              </div>
              <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/70 dark:border-amber-900/50 p-4">
                <div className="text-xs text-amber-700 dark:text-amber-400">
                  {ui.cardTaxAmount}
                  {outcome.data.rows.length > 1 ? ui.cardTotalSuffix : ''}
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-amber-700 dark:text-amber-300">
                  ¥{formatMoney(outcome.data.totalTaxAmount)}
                </div>
              </div>
              <div className="rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.cardTaxIncluded}
                  {outcome.data.rows.length > 1 ? ui.cardTotalSuffix : ''}
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  ¥{formatMoney(outcome.data.totalTaxIncluded)}
                </div>
              </div>
            </div>

            {/* Proportion Bar */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                <span className="font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-1.5">
                  <ArrowLeftRight className="w-4 h-4 text-orange-500" />
                  {ui.shareBarTitle}
                </span>
                <div className="flex items-center gap-4 text-xs font-mono">
                  <span className="text-emerald-600 dark:text-emerald-400">
                    {ui.shareExcludedLabel}{' '}
                    {(100 - outcome.data.taxShareOfIncluded).toFixed(2)}%
                  </span>
                  <span className="text-amber-600 dark:text-amber-400">
                    {ui.shareVatLabel} {outcome.data.taxShareOfIncluded.toFixed(2)}%
                  </span>
                </div>
              </div>
              <div className="h-3 w-full rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800 flex">
                <div
                  className="bg-emerald-500 transition-all"
                  style={{ width: `${Math.max(0, 100 - outcome.data.taxShareOfIncluded)}%` }}
                />
                <div
                  className="bg-amber-500 transition-all"
                  style={{ width: `${Math.max(0, outcome.data.taxShareOfIncluded)}%` }}
                />
              </div>
            </div>

            {/* Formula & Summary */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-3">
              <div className="flex items-center gap-2 pb-1">
                <Receipt className="w-4 h-4 text-orange-500" />
                <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  {ui.detailTitle}
                </h2>
              </div>
              <div className="divide-y divide-gray-100 dark:divide-gray-800 text-xs sm:text-sm">
                <div className="py-2.5 flex items-center justify-between gap-3">
                  <span className="text-gray-500 dark:text-gray-400">{ui.labelDirection}</span>
                  <span className="font-medium text-gray-900 dark:text-gray-100">
                    {outcome.data.direction === 'included_to_excluded'
                      ? ui.dirIncludedToExcluded
                      : ui.dirExcludedToIncluded}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-3">
                  <span className="text-gray-500 dark:text-gray-400">{ui.labelAppliedRate}</span>
                  <span className="font-mono font-semibold text-orange-600 dark:text-orange-400">
                    {formatNumberTrim(outcome.data.ratePercent)}%
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-3">
                  <span className="text-gray-500 dark:text-gray-400">{ui.labelFormula}</span>
                  <span className="font-mono text-gray-800 dark:text-gray-200 text-right">
                    {outcome.data.direction === 'included_to_excluded'
                      ? ui.formulaInclToExcl(formatNumberTrim(outcome.data.ratePercent))
                      : ui.formulaExclToIncl(formatNumberTrim(outcome.data.ratePercent))}
                  </span>
                </div>
              </div>
            </div>

            {/* Batch Breakdown Table */}
            {inputMode === 'batch' && (
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ListChecks className="w-4 h-4 text-orange-500" />
                    <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                      {ui.batchDetailTitle}
                    </h2>
                  </div>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {ui.rowCountLabel(outcome.data.rows.length)}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs sm:text-sm text-left border-collapse">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                        <th className="py-2 pr-3 font-medium">{ui.colItem}</th>
                        <th className="py-2 px-3 font-medium text-right">{ui.colTaxExcluded}</th>
                        <th className="py-2 px-3 font-medium text-right">{ui.colTaxAmount}</th>
                        <th className="py-2 pl-3 font-medium text-right">{ui.colTaxIncluded}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800 font-mono">
                      {outcome.data.rows.map(row => (
                        <tr key={row.id} className="text-gray-800 dark:text-gray-200">
                          <td className="py-2.5 pr-3 font-sans">{row.label}</td>
                          <td className="py-2.5 px-3 text-right text-emerald-700 dark:text-emerald-300">
                            ¥{formatMoney(row.taxExcluded)}
                          </td>
                          <td className="py-2.5 px-3 text-right text-amber-700 dark:text-amber-300">
                            ¥{formatMoney(row.taxAmount)}
                          </td>
                          <td className="py-2.5 pl-3 text-right font-semibold">
                            ¥{formatMoney(row.taxIncluded)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="border-t-2 border-gray-200 dark:border-gray-700 font-mono font-bold text-gray-900 dark:text-gray-100">
                        <td className="py-2.5 pr-3 font-sans">{ui.totalRowLabel}</td>
                        <td className="py-2.5 px-3 text-right text-emerald-700 dark:text-emerald-300">
                          ¥{formatMoney(outcome.data.totalTaxExcluded)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-amber-700 dark:text-amber-300">
                          ¥{formatMoney(outcome.data.totalTaxAmount)}
                        </td>
                        <td className="py-2.5 pl-3 text-right">
                          ¥{formatMoney(outcome.data.totalTaxIncluded)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            )}

            {/* Multi-Rate Comparison Table */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-orange-500" />
                <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  {ui.compareTitle}
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-3 font-medium">{ui.compareRateCol}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.colTaxExcluded}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.colTaxAmount}</th>
                      <th className="py-2 pl-3 font-medium text-right">{ui.colTaxIncluded}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {multiRateComparison.map(item => {
                      const isCurrent = item.rate === outcome.data.ratePercent
                      return (
                        <tr
                          key={item.rate}
                          className={
                            isCurrent
                              ? 'bg-orange-50/70 dark:bg-orange-950/25 font-semibold text-orange-700 dark:text-orange-300'
                              : 'text-gray-700 dark:text-gray-300'
                          }
                        >
                          <td className="py-2 pr-3">{ui.presetNames[item.rate]}</td>
                          <td className="py-2 px-3 text-right font-mono">
                            ¥{formatMoney(item.taxExcluded)}
                          </td>
                          <td className="py-2 px-3 text-right font-mono">
                            ¥{formatMoney(item.taxAmount)}
                          </td>
                          <td className="py-2 pl-3 text-right font-mono">
                            ¥{formatMoney(item.taxIncluded)}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          !hasAnyInput && (
            <div className="rounded-xl border border-dashed border-gray-300 dark:border-gray-700 bg-white/60 dark:bg-gray-900/40 p-8 text-center text-sm text-gray-500 dark:text-gray-400">
              {ui.emptyHint}
            </div>
          )
        )}

        {/* Policy Disclaimer */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/80 dark:bg-gray-900/60 p-4 text-xs text-gray-600 dark:text-gray-400 flex items-start gap-2.5">
          <Info className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
          <div className="space-y-1">
            <div className="font-semibold text-gray-700 dark:text-gray-300">
              {ui.disclaimerTitle}
            </div>
            <p className="leading-relaxed">{ui.disclaimerBody}</p>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
