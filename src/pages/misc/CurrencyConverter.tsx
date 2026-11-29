import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  CURRENCIES,
  QUICK_AMOUNTS,
  STATIC_RATE_BASE_DATE,
  convertCurrency,
  formatCurrencyAmount,
  formatExchangeRate,
  formatRateInput,
  getCurrencyMeta,
  getReferenceRate,
  parseStrictNumber,
  type CurrencyCode,
  type CurrencyConverterErrorCode,
} from '../../lib/currencyConverter'
import {
  AlertCircle,
  ArrowLeftRight,
  Calculator,
  Info,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react'

const POPULAR_CODES: CurrencyCode[] = ['CNY', 'USD', 'EUR', 'JPY', 'GBP', 'HKD']

export default function CurrencyConverter() {
  const { language } = useI18n()

  const [amountInput, setAmountInput] = useState<string>('1000')
  const [fromCurrency, setFromCurrency] = useState<CurrencyCode>('USD')
  const [toCurrency, setToCurrency] = useState<CurrencyCode>('CNY')
  const [useCustomRate, setUseCustomRate] = useState<boolean>(false)
  const [customRateInput, setCustomRateInput] = useState<string>(() =>
    formatRateInput(getReferenceRate('USD', 'CNY'))
  )

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        noticeTitle: 'Static Reference Rates Only (Offline)',
        noticeBody: `All built-in rates are static reference values anchored to CNY (baseline ${STATIC_RATE_BASE_DATE}). They do not represent real-time bank or market quotes and are for estimation/reference only.`,
        customActiveBadge: 'Custom Rate Override Active — Calculated using your manual rate',
        amountLabel: 'Amount',
        amountPlaceholder: 'Enter amount, e.g. 1000',
        quickAmountsLabel: 'Quick Amounts',
        fromLabel: 'From Currency',
        toLabel: 'To Currency',
        swapTitle: 'Swap Currencies',
        swapBtn: 'Swap',
        customRateToggle: 'Custom Rate Override',
        customRateHint: 'When enabled, conversion uses your manual rate instead of the static reference table.',
        customRateReset: 'Reset to Reference Rate',
        clear: 'Clear',
        copyResult: 'Copy Result',
        resultTitle: 'Conversion Result',
        rateBadgeReference: 'Static Reference Rate',
        rateBadgeCustom: 'Custom Override Rate',
        formulaLabel: 'Formula',
        forwardRateLabel: 'Forward Rate',
        inverseRateLabel: 'Inverse Rate',
        emptyHint: 'Enter an amount above to convert between currencies immediately.',
        tableTitle: 'All Currencies Reference Comparison (Static CNY-Anchored Table)',
        tableSubtitle: 'Click any row to set it as the target currency',
        colCurrency: 'Currency',
        colCode: 'Code',
        colRateFrom: (from: CurrencyCode) => `1 ${from} =`,
        colCnyBase: '1 Unit in CNY',
        colConverted: 'Converted Amount',
        customRateTableNote: 'Comparison table always shows built-in static reference rates.',
        copySummary: (d: {
          amountStr: string
          fromCode: CurrencyCode
          fromName: string
          convertedStr: string
          toCode: CurrencyCode
          toName: string
          rateStr: string
          isCustom: boolean
        }) =>
          [
            `${d.amountStr} ${d.fromCode} (${d.fromName}) = ${d.convertedStr} ${d.toCode} (${d.toName})`,
            `Formula: ${d.amountStr} × ${d.rateStr} = ${d.convertedStr}`,
            `Rate Source: ${d.isCustom ? 'Custom Override Rate' : 'Static Reference Rate (for reference only)'}`,
          ].join('\n'),
        errors: {
          empty_amount: 'Please enter an amount to convert.',
          invalid_amount: 'Amount must be a valid number (letters or symbols are not allowed).',
          negative_amount: 'Amount cannot be negative. Please enter a number ≥ 0.',
          amount_out_of_range: 'Amount exceeds the supported maximum limit.',
          invalid_custom_rate: 'Custom exchange rate must be a valid number.',
          non_positive_custom_rate: 'Custom exchange rate must be greater than 0.',
          custom_rate_out_of_range: 'Custom exchange rate exceeds the supported maximum limit.',
        } as Record<CurrencyConverterErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        noticeTitle: '静的参考レート（オフライン計算・参考用）',
        noticeBody: `内蔵レートは人民元（CNY）を基準とした静的参考値（基準 ${STATIC_RATE_BASE_DATE}）です。銀行・市場のリアルタイムレートではなく、概算・参考用としてご利用ください。`,
        customActiveBadge: 'カスタムレート適用中 — 手動入力レートで計算されています',
        amountLabel: '換算金額',
        amountPlaceholder: '金額を入力（例: 1000）',
        quickAmountsLabel: 'よく使う金額',
        fromLabel: '換算元の通貨',
        toLabel: '換算先の通貨',
        swapTitle: '通貨を入れ替え',
        swapBtn: '入れ替え',
        customRateToggle: 'カスタムレートで上書き',
        customRateHint: '有効にすると、内蔵の静的参考レートではなく手動入力のレートで計算します。',
        customRateReset: '参考レートに戻す',
        clear: 'クリア',
        copyResult: '結果をコピー',
        resultTitle: '換算結果',
        rateBadgeReference: '静的参考レート',
        rateBadgeCustom: 'カスタム上書きレート',
        formulaLabel: '計算式',
        forwardRateLabel: '換算レート',
        inverseRateLabel: '逆換算レート',
        emptyHint: '上の欄に金額を入力すると、リアルタイムで通貨換算が行われます。',
        tableTitle: '主要通貨一括換算表（CNY 基準・静的参考レート）',
        tableSubtitle: '行をクリックすると換算先通貨にセットされます',
        colCurrency: '通貨',
        colCode: 'コード',
        colRateFrom: (from: CurrencyCode) => `1 ${from} =`,
        colCnyBase: '1 単位あたり CNY',
        colConverted: '換算結果',
        customRateTableNote: '一覧表は常に内蔵の静的参考レート基準で表示されます。',
        copySummary: (d: {
          amountStr: string
          fromCode: CurrencyCode
          fromName: string
          convertedStr: string
          toCode: CurrencyCode
          toName: string
          rateStr: string
          isCustom: boolean
        }) =>
          [
            `${d.amountStr} ${d.fromCode}（${d.fromName}）= ${d.convertedStr} ${d.toCode}（${d.toName}）`,
            `計算式: ${d.amountStr} × ${d.rateStr} = ${d.convertedStr}`,
            `レート種別: ${d.isCustom ? 'カスタム上書きレート' : '静的参考レート（参考値）'}`,
          ].join('\n'),
        errors: {
          empty_amount: '換算する金額を入力してください。',
          invalid_amount: '金額は有効な半角数字で入力してください。',
          negative_amount: '負の金額は入力できません。0 以上の数値を入力してください。',
          amount_out_of_range: '入力金額が上限を超えています。',
          invalid_custom_rate: 'カスタムレートは有効な数値を入力してください。',
          non_positive_custom_rate: 'カスタムレートは 0 より大きい数値を入力してください。',
          custom_rate_out_of_range: 'カスタムレートが上限を超えています。',
        } as Record<CurrencyConverterErrorCode, string>,
      }
    }

    return {
      noticeTitle: '静态参考汇率声明（纯前端离线计算）',
      noticeBody: `本工具内置以人民币（CNY）为基准的静态参考汇率（基准参考 ${STATIC_RATE_BASE_DATE}），不联网拉取数据，不代表银行实时牌价或成交汇率，仅供估算参考。`,
      customActiveBadge: '已启用自定义汇率覆盖 — 当前按您手动输入的汇率计算',
      amountLabel: '兑换金额',
      amountPlaceholder: '请输入金额，例如 1000',
      quickAmountsLabel: '常用金额快捷按钮',
      fromLabel: '持有币种（源货币）',
      toLabel: '目标币种（兑换为）',
      swapTitle: '一键对调源货币与目标货币',
      swapBtn: '一键对调',
      customRateToggle: '自定义汇率（手动覆盖）',
      customRateHint: '开启并填写自定义汇率后，将按您手动覆盖的汇率计算结果，不再使用内置静态参考汇率。',
      customRateReset: '恢复参考汇率',
      clear: '清空',
      copyResult: '复制结果',
      resultTitle: '换算结果',
      rateBadgeReference: '静态参考汇率',
      rateBadgeCustom: '自定义覆盖汇率',
      formulaLabel: '换算公式',
      forwardRateLabel: '正向汇率',
      inverseRateLabel: '反向汇率',
      emptyHint: '请输入有效的兑换金额，即可实时查看换算结果与换算公式。',
      tableTitle: '主流货币静态参考汇率对照表（以人民币为基准）',
      tableSubtitle: '点击任意货币行可快速设为目标币种',
      colCurrency: '货币名称',
      colCode: '代码',
      colRateFrom: (from: CurrencyCode) => `1 ${from} =`,
      colCnyBase: '1 单位折合 CNY',
      colConverted: '参考换算金额',
      customRateTableNote: '下方多币种对照表固定按内置静态参考汇率计算展示。',
      copySummary: (d: {
        amountStr: string
        fromCode: CurrencyCode
        fromName: string
        convertedStr: string
        toCode: CurrencyCode
        toName: string
        rateStr: string
        isCustom: boolean
      }) =>
        [
          `${d.amountStr} ${d.fromCode}（${d.fromName}）= ${d.convertedStr} ${d.toCode}（${d.toName}）`,
          `换算公式：${d.amountStr} × ${d.rateStr} = ${d.convertedStr}`,
          `汇率来源：${d.isCustom ? '自定义覆盖汇率' : '静态参考汇率（仅供参考）'}`,
        ].join('\n'),
      errors: {
        empty_amount: '请输入需要换算的金额。',
        invalid_amount: '金额格式无效，请输入合法数字（不能包含字母或非数字字符）。',
        negative_amount: '金额不能为负数，请输入大于或等于 0 的数字。',
        amount_out_of_range: '输入金额超出支持的最大范围。',
        invalid_custom_rate: '自定义汇率格式无效，请输入合法数字。',
        non_positive_custom_rate: '自定义汇率必须大于 0。',
        custom_rate_out_of_range: '自定义汇率超出支持的最大范围。',
      } as Record<CurrencyConverterErrorCode, string>,
    }
  }, [language])

  const referenceRate = useMemo(
    () => getReferenceRate(fromCurrency, toCurrency),
    [fromCurrency, toCurrency]
  )

  const handleFromChange = (nextFrom: CurrencyCode) => {
    setFromCurrency(nextFrom)
    if (!useCustomRate) {
      setCustomRateInput(formatRateInput(getReferenceRate(nextFrom, toCurrency)))
    }
  }

  const handleToChange = (nextTo: CurrencyCode) => {
    setToCurrency(nextTo)
    if (!useCustomRate) {
      setCustomRateInput(formatRateInput(getReferenceRate(fromCurrency, nextTo)))
    }
  }

  const handleSwap = () => {
    const nextFrom = toCurrency
    const nextTo = fromCurrency
    setFromCurrency(nextFrom)
    setToCurrency(nextTo)
    if (useCustomRate) {
      const parsed = parseStrictNumber(customRateInput)
      if (!Number.isNaN(parsed) && parsed > 0) {
        setCustomRateInput(formatRateInput(1 / parsed))
      }
    } else {
      setCustomRateInput(formatRateInput(getReferenceRate(nextFrom, nextTo)))
    }
  }

  const handleToggleCustomRate = (checked: boolean) => {
    setUseCustomRate(checked)
    if (checked && !customRateInput.trim()) {
      setCustomRateInput(formatRateInput(referenceRate))
    }
  }

  const handleResetCustomRate = () => {
    setCustomRateInput(formatRateInput(referenceRate))
    setUseCustomRate(false)
  }

  const handleClear = () => {
    setAmountInput('')
    if (useCustomRate) {
      setCustomRateInput(formatRateInput(referenceRate))
      setUseCustomRate(false)
    }
  }

  const outcome = useMemo(
    () =>
      convertCurrency({
        amountInput,
        from: fromCurrency,
        to: toCurrency,
        useCustomRate,
        customRateInput,
      }),
    [amountInput, fromCurrency, toCurrency, useCustomRate, customRateInput]
  )

  const visibleErrors = useMemo(() => {
    if (!('errors' in outcome)) return []
    const isJustEmptyAmount =
      outcome.errors.length === 1 &&
      outcome.errors[0] === 'empty_amount' &&
      amountInput.trim() === ''
    return isJustEmptyAmount ? [] : outcome.errors
  }, [outcome, amountInput])

  const resultData = 'data' in outcome ? outcome.data : null

  const copyText = useMemo(() => {
    if (!resultData) return ''
    const d = resultData
    return ui.copySummary({
      amountStr: formatCurrencyAmount(d.amount),
      fromCode: d.from.code,
      fromName: d.from.names[language],
      convertedStr: formatCurrencyAmount(d.convertedAmount),
      toCode: d.to.code,
      toName: d.to.names[language],
      rateStr: formatExchangeRate(d.effectiveRate),
      isCustom: d.isCustomRate,
    })
  }, [resultData, ui, language])

  const fromMeta = getCurrencyMeta(fromCurrency)
  const toMeta = getCurrencyMeta(toCurrency)

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Top Prominent Static Reference Rate Notice */}
        <div
          role="note"
          className="rounded-xl border border-amber-300 dark:border-amber-700/80 bg-amber-50 dark:bg-amber-950/35 px-4 py-3.5 flex items-start gap-3"
        >
          <Info className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
          <div className="space-y-1 text-sm">
            <div className="font-semibold text-amber-900 dark:text-amber-200">
              {ui.noticeTitle}
            </div>
            <p className="text-amber-800 dark:text-amber-300/90 leading-relaxed">
              {ui.noticeBody}
            </p>
            {useCustomRate && (
              <p className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-md bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800 mt-1">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                {ui.customActiveBadge}
              </p>
            )}
          </div>
        </div>

        {/* Main Converter Card */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-5">
          {/* Header Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
              <Calculator className="w-4 h-4 text-orange-500" />
              {ui.amountLabel}
            </span>
            <div className="flex items-center gap-2">
              {outcome.ok && <CopyButton text={copyText} label={ui.copyResult} />}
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

          {/* Amount Input + Quick Amount Buttons */}
          <div className="space-y-2.5">
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-mono font-semibold text-gray-500 dark:text-gray-400">
                {fromMeta.symbol}
              </span>
              <input
                type="text"
                inputMode="decimal"
                value={amountInput}
                onChange={e => setAmountInput(e.target.value)}
                placeholder={ui.amountPlaceholder}
                aria-label={ui.amountLabel}
                className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 pl-12 pr-16 py-3 text-lg font-mono font-semibold text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-mono font-semibold text-gray-500 dark:text-gray-400">
                {fromCurrency}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {ui.quickAmountsLabel}:
              </span>
              {QUICK_AMOUNTS.map(val => {
                const active = amountInput.trim() === String(val)
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setAmountInput(String(val))}
                    className={`px-3 py-1 rounded-md text-xs font-mono font-medium border transition-colors ${
                      active
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:border-brand-400'
                    }`}
                  >
                    {val.toLocaleString('en-US')}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Currency Pair Selector + Swap */}
          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-3 items-end">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400">
                {ui.fromLabel}
              </label>
              <select
                value={fromCurrency}
                onChange={e => handleFromChange(e.target.value as CurrencyCode)}
                aria-label={ui.fromLabel}
                className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 px-3 py-2.5 text-sm font-medium text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                {CURRENCIES.map(c => (
                  <option key={c.code} value={c.code}>
                    {c.code} — {c.names[language]} ({c.symbol})
                  </option>
                ))}
              </select>
              <div className="flex flex-wrap gap-1 pt-0.5">
                {POPULAR_CODES.map(code => (
                  <button
                    key={`from-${code}`}
                    type="button"
                    onClick={() => handleFromChange(code)}
                    className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors ${
                      fromCurrency === code
                        ? 'bg-brand-500 text-white'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-center md:pb-6">
              <button
                type="button"
                onClick={handleSwap}
                title={ui.swapTitle}
                aria-label={ui.swapTitle}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-brand-50 hover:border-brand-400 hover:text-brand-600 dark:hover:bg-brand-950/40 dark:hover:text-brand-300 transition-colors"
              >
                <ArrowLeftRight className="w-4 h-4" />
                <span>{ui.swapBtn}</span>
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400">
                {ui.toLabel}
              </label>
              <select
                value={toCurrency}
                onChange={e => handleToChange(e.target.value as CurrencyCode)}
                aria-label={ui.toLabel}
                className="w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 px-3 py-2.5 text-sm font-medium text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                {CURRENCIES.map(c => (
                  <option key={c.code} value={c.code}>
                    {c.code} — {c.names[language]} ({c.symbol})
                  </option>
                ))}
              </select>
              <div className="flex flex-wrap gap-1 pt-0.5">
                {POPULAR_CODES.map(code => (
                  <button
                    key={`to-${code}`}
                    type="button"
                    onClick={() => handleToChange(code)}
                    className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors ${
                      toCurrency === code
                        ? 'bg-brand-500 text-white'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Custom Rate Override */}
          <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 cursor-pointer text-sm font-medium text-gray-800 dark:text-gray-200">
                <input
                  type="checkbox"
                  checked={useCustomRate}
                  onChange={e => handleToggleCustomRate(e.target.checked)}
                  className="rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
                />
                <span>{ui.customRateToggle}</span>
              </label>
              {useCustomRate && (
                <button
                  type="button"
                  onClick={handleResetCustomRate}
                  className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 dark:text-brand-400 hover:underline"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {ui.customRateReset}
                </button>
              )}
            </div>

            <p className="text-xs text-gray-500 dark:text-gray-400">{ui.customRateHint}</p>

            {useCustomRate && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-mono text-gray-700 dark:text-gray-300">
                  1 {fromCurrency} =
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={customRateInput}
                  onChange={e => setCustomRateInput(e.target.value)}
                  aria-label={ui.customRateToggle}
                  className="w-40 rounded-lg border border-brand-300 dark:border-brand-700 bg-white dark:bg-gray-900 px-3 py-1.5 text-sm font-mono font-semibold text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
                <span className="text-sm font-mono text-gray-700 dark:text-gray-300">
                  {toCurrency}
                </span>
              </div>
            )}
          </div>

          {/* Errors */}
          {visibleErrors.length > 0 && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-3 space-y-1"
            >
              {visibleErrors.map(code => (
                <div
                  key={code}
                  className="flex items-center gap-2 text-sm text-red-700 dark:text-red-300"
                >
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{ui.errors[code]}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Result Display Card */}
        {outcome.ok ? (
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                {ui.resultTitle}
              </h2>
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  outcome.data.isCustomRate
                    ? 'bg-brand-100 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                }`}
              >
                {outcome.data.isCustomRate ? ui.rateBadgeCustom : ui.rateBadgeReference}
              </span>
            </div>

            <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-4 space-y-2">
              <div className="text-sm text-gray-500 dark:text-gray-400 font-mono">
                {formatCurrencyAmount(outcome.data.amount)} {fromMeta.code} ({fromMeta.names[language]}) =
              </div>
              <div className="text-3xl font-bold font-mono tracking-tight text-gray-900 dark:text-gray-100 break-all">
                {toMeta.symbol} {formatCurrencyAmount(outcome.data.convertedAmount)}{' '}
                <span className="text-lg font-semibold text-brand-600 dark:text-brand-400">
                  {toMeta.code}
                </span>
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400">
                {toMeta.names[language]}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="rounded-lg border border-gray-200 dark:border-gray-800 px-3.5 py-2.5 space-y-1">
                <div className="text-gray-500 dark:text-gray-400">{ui.formulaLabel}</div>
                <div className="font-mono font-medium text-gray-900 dark:text-gray-100 break-all">
                  {formatCurrencyAmount(outcome.data.amount)} × {formatExchangeRate(outcome.data.effectiveRate)} ={' '}
                  {formatCurrencyAmount(outcome.data.convertedAmount)} {toMeta.code}
                </div>
              </div>
              <div className="rounded-lg border border-gray-200 dark:border-gray-800 px-3.5 py-2.5 space-y-1">
                <div className="text-gray-500 dark:text-gray-400">{ui.forwardRateLabel}</div>
                <div className="font-mono font-medium text-gray-900 dark:text-gray-100">
                  1 {fromMeta.code} = {formatExchangeRate(outcome.data.effectiveRate)} {toMeta.code}
                </div>
              </div>
              <div className="rounded-lg border border-gray-200 dark:border-gray-800 px-3.5 py-2.5 space-y-1">
                <div className="text-gray-500 dark:text-gray-400">{ui.inverseRateLabel}</div>
                <div className="font-mono font-medium text-gray-900 dark:text-gray-100">
                  1 {toMeta.code} = {formatExchangeRate(outcome.data.inverseRate)} {fromMeta.code}
                </div>
              </div>
            </div>
          </div>
        ) : (
          visibleErrors.length === 0 && (
            <div className="rounded-xl border border-dashed border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 text-center text-sm text-gray-500 dark:text-gray-400">
              {ui.emptyHint}
            </div>
          )
        )}

        {/* All Currencies Reference Table */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.tableTitle}
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {ui.tableSubtitle}
                {useCustomRate ? ` · ${ui.customRateTableNote}` : ''}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-800 text-left text-xs text-gray-500 dark:text-gray-400">
                  <th className="py-2 pr-3 font-medium">{ui.colCode}</th>
                  <th className="py-2 pr-3 font-medium">{ui.colCurrency}</th>
                  <th className="py-2 pr-3 font-medium text-right">{ui.colRateFrom(fromCurrency)}</th>
                  <th className="py-2 pr-3 font-medium text-right">{ui.colCnyBase}</th>
                  <th className="py-2 font-medium text-right">{ui.colConverted}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                {CURRENCIES.map(currency => {
                  const rowRate = getReferenceRate(fromCurrency, currency.code)
                  const isTarget = currency.code === toCurrency
                  const isSource = currency.code === fromCurrency
                  const convertedVal = outcome.ok ? outcome.data.amount * rowRate : null
                  return (
                    <tr
                      key={currency.code}
                      onClick={() => handleToChange(currency.code)}
                      className={`cursor-pointer transition-colors ${
                        isTarget
                          ? 'bg-brand-50/70 dark:bg-brand-950/30'
                          : 'hover:bg-gray-50 dark:hover:bg-gray-800/50'
                      }`}
                    >
                      <td className="py-2.5 pr-3 font-mono font-semibold text-gray-900 dark:text-gray-100">
                        <span className="inline-flex items-center gap-1.5">
                          {currency.code}
                          {isSource && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200">
                              FROM
                            </span>
                          )}
                          {isTarget && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-500 text-white">
                              TO
                            </span>
                          )}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 text-gray-700 dark:text-gray-300">
                        {currency.names[language]} ({currency.symbol})
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono text-gray-700 dark:text-gray-300">
                        {formatExchangeRate(rowRate)} {currency.code}
                      </td>
                      <td className="py-2.5 pr-3 text-right font-mono text-gray-500 dark:text-gray-400">
                        {formatExchangeRate(currency.cnyPerUnit)} CNY
                      </td>
                      <td className="py-2.5 text-right font-mono font-semibold text-gray-900 dark:text-gray-100">
                        {convertedVal !== null
                          ? `${currency.symbol} ${formatCurrencyAmount(convertedVal)}`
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
    </ToolPage>
  )
}
