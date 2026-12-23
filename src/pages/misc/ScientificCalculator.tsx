import { useState, useMemo, useRef, useEffect, useCallback } from 'react'
import {
  Calculator,
  History,
  Trash2,
  Delete,
  ShieldCheck,
  AlertCircle,
  Sparkles,
  Keyboard,
  CornerDownLeft,
  Info,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  evaluateExpression,
  appendHistory,
  SCIENTIFIC_PRESETS,
  type AngleMode,
  type CalcErrorCode,
  type EvalResult,
  type HistoryEntry,
} from '../../lib/scientificCalculator'

function isEvalError(
  result: EvalResult
): result is { ok: false; code: CalcErrorCode; message: string; position?: number } {
  return !result.ok
}

interface CalcLocale {
  privacyBadge: string
  privacyNote: string
  angleLabel: string
  degLabel: string
  radLabel: string
  expressionLabel: string
  expressionPlaceholder: string
  resultLabel: string
  previewLabel: string
  copyResult: string
  copyEquation: string
  clearAll: string
  backspace: string
  evaluate: string
  secondFn: string
  ansBtn: string
  presetsTitle: string
  presetLabels: Record<'trig' | 'log' | 'power' | 'factorial' | 'percent' | 'physics', string>
  historyTitle: string
  historyClear: string
  historyEmptyTitle: string
  historyEmptyHint: string
  historyUseExpr: string
  historyUseVal: string
  notesTitle: string
  notesItems: string[]
  shortcutTitle: string
  shortcutHint: string
  errorPrefix: string
  errors: Record<CalcErrorCode, string>
}

const LOCALES: Record<Language, CalcLocale> = {
  'zh-CN': {
    privacyBadge: '纯前端计算 · 零上传零保存',
    privacyNote: '所有表达式均通过自写解析器在当前浏览器内存中求值（禁用 eval/Function），零网络请求、零持久化，刷新页面即清空。',
    angleLabel: '角度制',
    degLabel: 'DEG 角度',
    radLabel: 'RAD 弧度',
    expressionLabel: '表达式',
    expressionPlaceholder: '例如：sin(30°) + log10(100) * 2^3',
    resultLabel: '计算结果',
    previewLabel: '实时预览',
    copyResult: '复制结果',
    copyEquation: '复制算式',
    clearAll: '清空',
    backspace: '退格',
    evaluate: '计算',
    secondFn: '2nd',
    ansBtn: 'Ans',
    presetsTitle: '常用示例',
    presetLabels: {
      trig: '三角函数',
      log: '对数与自然底数',
      power: '幂与开方',
      factorial: '阶乘组合',
      percent: '百分比运算',
      physics: '弧度三角函数',
    },
    historyTitle: '历史记录（仅内存）',
    historyClear: '清空历史',
    historyEmptyTitle: '暂无历史记录',
    historyEmptyHint: '输入算式并按 = 或 Enter 后，结果会显示在这里。',
    historyUseExpr: '回填算式',
    historyUseVal: '引用结果',
    notesTitle: '运算说明',
    notesItems: [
      '禁用 eval / Function，内置递归下降解析器，严格按数学优先级运算（括号 > 后缀 ! % ° > 幂 ^ > 一元正负 > 乘除与隐式乘法 > 加减）。',
      '支持 % 后缀将前值换算为 1/100（如 50% = 0.5、250 * 15% = 37.5）；° 后缀在 DEG / RAD 模式下均按角度处理。',
      'log / log10 为常用对数（以 10 为底），ln 为自然对数（以 e 为底），支持 asin / acos / atan（及 arcsin / arccos / arctan）。',
      '支持隐式乘法（如 2π、2sin(30)、(2+3)(4+5)）、Unicode 符号（× ÷ − π √ °）与全角括号。',
    ],
    shortcutTitle: '键盘快捷键',
    shortcutHint: '支持直接键盘输入数字、+ - * / ^ ( ) % !、Enter 计算、Backspace 删除、Esc 清空。',
    errorPrefix: '错误',
    errors: {
      empty: '请输入表达式',
      too_long: '表达式过长，请精简后再试（最多 500 字符）',
      syntax_error: '语法错误，请检查运算符或数字格式',
      unmatched_paren: '括号不匹配，请检查左右括号数量',
      unknown_identifier: '无法识别的函数或常数名称',
      invalid_argument_count: '函数参数数量不正确',
      division_by_zero: '除数不能为零',
      domain_error: '超出定义域（如负数开方、非正数取对数、负数/小数阶乘、tan(90°)）',
      overflow: '结果超出有限数值范围（溢出）',
    },
  },
  'en-US': {
    privacyBadge: '100% Client-Side · No Upload or Storage',
    privacyNote: 'Every expression is evaluated in browser memory by a custom parser (no eval/Function). Zero network requests and zero persistence — refreshing clears everything.',
    angleLabel: 'Angle Mode',
    degLabel: 'DEG',
    radLabel: 'RAD',
    expressionLabel: 'Expression',
    expressionPlaceholder: 'e.g. sin(30°) + log10(100) * 2^3',
    resultLabel: 'Result',
    previewLabel: 'Live preview',
    copyResult: 'Copy result',
    copyEquation: 'Copy equation',
    clearAll: 'Clear',
    backspace: 'Backspace',
    evaluate: 'Evaluate',
    secondFn: '2nd',
    ansBtn: 'Ans',
    presetsTitle: 'Quick Examples',
    presetLabels: {
      trig: 'Trigonometry',
      log: 'Log & Natural e',
      power: 'Powers & Roots',
      factorial: 'Factorials',
      percent: 'Percentages',
      physics: 'Radian Trig',
    },
    historyTitle: 'History (In-Memory)',
    historyClear: 'Clear history',
    historyEmptyTitle: 'No history yet',
    historyEmptyHint: 'Press = or Enter after entering an expression to record it here.',
    historyUseExpr: 'Load expression',
    historyUseVal: 'Insert result',
    notesTitle: 'Usage Notes',
    notesItems: [
      'Custom recursive-descent parser (no eval/Function) following standard math precedence: parentheses > postfix ! % ° > exponent ^ > unary +/- > multiply/divide & implicit multiplication > add/subtract.',
      'Postfix % divides the preceding value by 100 (e.g. 50% = 0.5, 250 * 15% = 37.5). The degree symbol ° works in both DEG and RAD modes.',
      'log / log10 is base-10 logarithm, ln is natural logarithm (base e). Inverse trig functions asin / acos / atan (and arcsin / arccos / arctan) are supported.',
      'Supports implicit multiplication (2π, 2sin(30), (2+3)(4+5)) and Unicode symbols (× ÷ − π √ °).',
    ],
    shortcutTitle: 'Keyboard Support',
    shortcutHint: 'Type digits and operators (+ - * / ^ ( ) % !) directly. Enter evaluates, Backspace deletes, Esc clears.',
    errorPrefix: 'Error',
    errors: {
      empty: 'Please enter an expression',
      too_long: 'Expression is too long (max 500 characters)',
      syntax_error: 'Syntax error: check operators or number formatting',
      unmatched_paren: 'Unmatched parentheses',
      unknown_identifier: 'Unknown function or constant name',
      invalid_argument_count: 'Invalid number of function arguments',
      division_by_zero: 'Cannot divide by zero',
      domain_error: 'Domain error (e.g. sqrt of negative, log of non-positive, invalid factorial, tan(90°))',
      overflow: 'Result overflows finite numeric range',
    },
  },
  'ja-JP': {
    privacyBadge: '完全ローカル実行 · 送信・保存なし',
    privacyNote: 'すべての数式は独自パーサーによりブラウザメモリ内で計算されます（eval/Function 不使用）。通信なし・永続保存なし（再読み込みで消去）。',
    angleLabel: '角度単位',
    degLabel: 'DEG 度数',
    radLabel: 'RAD 弧度',
    expressionLabel: '数式',
    expressionPlaceholder: '例：sin(30°) + log10(100) * 2^3',
    resultLabel: '計算結果',
    previewLabel: 'リアルタイム表示',
    copyResult: '結果をコピー',
    copyEquation: '式をコピー',
    clearAll: 'クリア',
    backspace: '1文字削除',
    evaluate: '計算',
    secondFn: '2nd',
    ansBtn: 'Ans',
    presetsTitle: 'サンプル数式',
    presetLabels: {
      trig: '三角関数',
      log: '対数とネイピア数',
      power: '累乗と平方根',
      factorial: '階乗・組合せ',
      percent: 'パーセント計算',
      physics: '弧度法の三角関数',
    },
    historyTitle: '計算履歴（メモリのみ）',
    historyClear: '履歴をクリア',
    historyEmptyTitle: '履歴はまだありません',
    historyEmptyHint: '数式を入力して = または Enter を押すとここに表示されます。',
    historyUseExpr: '数式を戻す',
    historyUseVal: '結果を挿入',
    notesTitle: '計算仕様',
    notesItems: [
      'eval / Function を使わない独自再帰下降パーサーで、標準の優先順位（括弧 > 後置 ! % ° > 累乗 ^ > 単項符号 > 乗除・暗黙の乗算 > 加減）に従います。',
      '後置 % は直前の値を 100 で割ります（例：50% = 0.5、250 * 15% = 37.5）。° は DEG / RAD どちらでも度数として計算されます。',
      'log / log10 は常用対数（底 10）、ln は自然対数（底 e）。逆三角関数 asin / acos / atan（および arcsin / arccos / arctan）にも対応します。',
      '暗黙の乗算（2π、2sin(30)、(2+3)(4+5)）や Unicode 記号（× ÷ − π √ °）、全角括弧にも対応しています。',
    ],
    shortcutTitle: 'キーボード操作',
    shortcutHint: '数字や演算子（+ - * / ^ ( ) % !）を直接入力できます。Enter で計算、Backspace で削除、Esc でクリア。',
    errorPrefix: 'エラー',
    errors: {
      empty: '数式を入力してください',
      too_long: '数式が長すぎます（最大 500 文字）',
      syntax_error: '構文エラー：演算子や数値形式を確認してください',
      unmatched_paren: '括弧の対応が一致していません',
      unknown_identifier: '未定義の関数または定数名です',
      invalid_argument_count: '関数の引数の数が正しくありません',
      division_by_zero: '0 で割ることはできません',
      domain_error: '定義域エラー（負数の平方根、0 以下の対数、負数・小数の階乗、tan(90°) など）',
      overflow: '計算結果が有限数値範囲を超えました（オーバーフロー）',
    },
  },
}

interface KeyDef {
  label: string
  insert?: string
  cursorOffset?: number
  action?: 'clear' | 'backspace' | 'equals' | 'toggle2nd' | 'ans'
  variant?: 'digit' | 'op' | 'fn' | 'action' | 'equals'
  active?: boolean
  ariaLabel?: string
}

export default function ScientificCalculator() {
  const { language } = useI18n()
  const l = LOCALES[language]

  const [expression, setExpression] = useState('')
  const [angleMode, setAngleMode] = useState<AngleMode>('deg')
  const [isSecond, setIsSecond] = useState(false)
  const [lastResult, setLastResult] = useState<{ value: number; formatted: string } | null>(null)
  const [submittedError, setSubmittedError] = useState<CalcErrorCode | null>(null)
  const [justEvaluated, setJustEvaluated] = useState(false)
  const [history, setHistory] = useState<HistoryEntry[]>([])

  const inputRef = useRef<HTMLInputElement | null>(null)

  const liveEval = useMemo(() => {
    if (!expression.trim()) return null
    return evaluateExpression(expression, { angleMode, ans: lastResult?.value })
  }, [expression, angleMode, lastResult?.value])

  const insertAtCursor = useCallback(
    (snippet: string, cursorOffset = 0, replaceIfJustEvaluated = false) => {
      setSubmittedError(null)
      const input = inputRef.current
      if (replaceIfJustEvaluated && justEvaluated) {
        const next = snippet
        setExpression(next)
        setJustEvaluated(false)
        requestAnimationFrame(() => {
          if (inputRef.current) {
            const pos = next.length + cursorOffset
            inputRef.current.focus()
            inputRef.current.setSelectionRange(pos, pos)
          }
        })
        return
      }

      setJustEvaluated(false)
      if (!input || document.activeElement !== input) {
        setExpression(prev => {
          const next = prev + snippet
          requestAnimationFrame(() => {
            if (inputRef.current) {
              const pos = next.length + cursorOffset
              inputRef.current.setSelectionRange(pos, pos)
            }
          })
          return next
        })
        return
      }

      const start = input.selectionStart ?? expression.length
      const end = input.selectionEnd ?? expression.length
      const next = expression.slice(0, start) + snippet + expression.slice(end)
      setExpression(next)
      requestAnimationFrame(() => {
        const pos = start + snippet.length + cursorOffset
        input.setSelectionRange(pos, pos)
      })
    },
    [expression, justEvaluated]
  )

  const handleBackspace = useCallback(() => {
    setSubmittedError(null)
    setJustEvaluated(false)
    const input = inputRef.current
    if (!input || document.activeElement !== input) {
      setExpression(prev => prev.slice(0, -1))
      return
    }
    const start = input.selectionStart ?? expression.length
    const end = input.selectionEnd ?? expression.length
    if (start !== end) {
      const next = expression.slice(0, start) + expression.slice(end)
      setExpression(next)
      requestAnimationFrame(() => input.setSelectionRange(start, start))
    } else if (start > 0) {
      const next = expression.slice(0, start - 1) + expression.slice(end)
      setExpression(next)
      requestAnimationFrame(() => input.setSelectionRange(start - 1, start - 1))
    }
  }, [expression])

  const handleClear = useCallback(() => {
    setExpression('')
    setSubmittedError(null)
    setJustEvaluated(false)
    requestAnimationFrame(() => inputRef.current?.focus())
  }, [])

  const handleEvaluate = useCallback(
    (overrideExpr?: string, overrideMode?: AngleMode) => {
      const targetExpr = overrideExpr ?? expression
      const targetMode = overrideMode ?? angleMode
      const res = evaluateExpression(targetExpr, { angleMode: targetMode, ans: lastResult?.value })
      if (res.ok) {
        setLastResult({ value: res.value, formatted: res.formatted })
        setSubmittedError(null)
        setJustEvaluated(true)
        setHistory(prev =>
          appendHistory(prev, {
            expression: targetExpr.trim(),
            result: res.formatted,
            value: res.value,
            angleMode: targetMode,
          })
        )
      } else if (isEvalError(res)) {
        setSubmittedError(res.code)
        setJustEvaluated(false)
      }
    },
    [expression, angleMode, lastResult?.value]
  )

  const handleKeyAction = useCallback(
    (key: KeyDef) => {
      if (key.action === 'clear') {
        handleClear()
        return
      }
      if (key.action === 'backspace') {
        handleBackspace()
        return
      }
      if (key.action === 'equals') {
        handleEvaluate()
        return
      }
      if (key.action === 'toggle2nd') {
        setIsSecond(prev => !prev)
        return
      }
      if (key.action === 'ans') {
        insertAtCursor('Ans', 0, false)
        return
      }
      if (key.insert !== undefined) {
        const shouldReplace =
          justEvaluated && (key.variant === 'digit' || key.variant === 'fn')
        insertAtCursor(key.insert, key.cursorOffset ?? 0, shouldReplace)
      }
    },
    [handleClear, handleBackspace, handleEvaluate, insertAtCursor, justEvaluated]
  )

  // Global keyboard shortcut listener when input is not focused
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const target = e.target as HTMLElement | null
      const tag = target?.tagName?.toLowerCase()
      const isEditable =
        tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable
      if (isEditable) return

      if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault()
        handleEvaluate()
        return
      }
      if (e.key === 'Escape') {
        e.preventDefault()
        handleClear()
        return
      }
      if (e.key === 'Backspace') {
        e.preventDefault()
        handleBackspace()
        return
      }
      if (/^[0-9.]$/.test(e.key)) {
        insertAtCursor(e.key, 0, justEvaluated)
        return
      }
      if (/^[+\-*/^()%!]$/.test(e.key)) {
        insertAtCursor(e.key, 0, false)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleEvaluate, handleClear, handleBackspace, insertAtCursor, justEvaluated])

  const sciKeys: KeyDef[] = [
    { label: l.secondFn, action: 'toggle2nd', variant: 'fn', active: isSecond },
    isSecond
      ? { label: 'sin⁻¹', insert: 'asin()', cursorOffset: -1, variant: 'fn' }
      : { label: 'sin', insert: 'sin()', cursorOffset: -1, variant: 'fn' },
    isSecond
      ? { label: 'cos⁻¹', insert: 'acos()', cursorOffset: -1, variant: 'fn' }
      : { label: 'cos', insert: 'cos()', cursorOffset: -1, variant: 'fn' },
    isSecond
      ? { label: 'tan⁻¹', insert: 'atan()', cursorOffset: -1, variant: 'fn' }
      : { label: 'tan', insert: 'tan()', cursorOffset: -1, variant: 'fn' },
    { label: '°', insert: '°', variant: 'fn', ariaLabel: 'degree' },
    { label: '(', insert: '(', variant: 'fn' },
    { label: ')', insert: ')', variant: 'fn' },
    isSecond
      ? { label: 'log₂', insert: 'log2()', cursorOffset: -1, variant: 'fn' }
      : { label: 'log', insert: 'log10()', cursorOffset: -1, variant: 'fn' },
    { label: 'ln', insert: 'ln()', cursorOffset: -1, variant: 'fn' },
    isSecond
      ? { label: 'eˣ', insert: 'exp()', cursorOffset: -1, variant: 'fn' }
      : { label: 'π', insert: 'π', variant: 'fn' },
    { label: 'e', insert: 'e', variant: 'fn' },
    isSecond
      ? { label: '∛x', insert: 'cbrt()', cursorOffset: -1, variant: 'fn' }
      : { label: '√x', insert: 'sqrt()', cursorOffset: -1, variant: 'fn' },
    isSecond
      ? { label: 'x³', insert: '^3', variant: 'fn' }
      : { label: 'x²', insert: '^2', variant: 'fn' },
    { label: 'xʸ', insert: '^', variant: 'fn' },
    { label: 'x!', insert: '!', variant: 'fn' },
    isSecond
      ? { label: '|x|', insert: 'abs()', cursorOffset: -1, variant: 'fn' }
      : { label: '%', insert: '%', variant: 'fn' },
  ]

  const mainKeys: KeyDef[] = [
    { label: 'AC', action: 'clear', variant: 'action', ariaLabel: l.clearAll },
    { label: '⌫', action: 'backspace', variant: 'action', ariaLabel: l.backspace },
    { label: l.ansBtn, action: 'ans', variant: 'fn' },
    { label: '÷', insert: ' / ', variant: 'op', ariaLabel: 'divide' },

    { label: '7', insert: '7', variant: 'digit' },
    { label: '8', insert: '8', variant: 'digit' },
    { label: '9', insert: '9', variant: 'digit' },
    { label: '×', insert: ' * ', variant: 'op', ariaLabel: 'multiply' },

    { label: '4', insert: '4', variant: 'digit' },
    { label: '5', insert: '5', variant: 'digit' },
    { label: '6', insert: '6', variant: 'digit' },
    { label: '−', insert: ' - ', variant: 'op', ariaLabel: 'subtract' },

    { label: '1', insert: '1', variant: 'digit' },
    { label: '2', insert: '2', variant: 'digit' },
    { label: '3', insert: '3', variant: 'digit' },
    { label: '+', insert: ' + ', variant: 'op', ariaLabel: 'add' },

    { label: '0', insert: '0', variant: 'digit' },
    { label: '.', insert: '.', variant: 'digit' },
    { label: '10ˣ', insert: '10^', variant: 'fn' },
    { label: '=', action: 'equals', variant: 'equals', ariaLabel: l.evaluate },
  ]

  const displayedResult = liveEval?.ok ? liveEval.formatted : lastResult?.formatted ?? '0'
  const equationText =
    liveEval?.ok && expression.trim() ? `${expression.trim()} = ${liveEval.formatted}` : ''
  const liveError = liveEval && isEvalError(liveEval) && liveEval.code !== 'empty' ? liveEval.code : null
  const activeError = submittedError ?? liveError

  const keyClass = (key: KeyDef): string => {
    const base =
      'select-none rounded-xl font-medium transition-all active:scale-[0.97] focus:outline-none focus:ring-2 focus:ring-brand-500/40 flex items-center justify-center'
    if (key.variant === 'equals') {
      return `${base} h-12 text-lg font-semibold bg-brand-600 hover:bg-brand-700 text-white shadow-sm`
    }
    if (key.variant === 'op') {
      return `${base} h-12 text-lg font-semibold bg-brand-50 hover:bg-brand-100 text-brand-700 dark:bg-brand-950/50 dark:hover:bg-brand-900/60 dark:text-brand-300 border border-brand-200/70 dark:border-brand-800/70`
    }
    if (key.variant === 'action') {
      return `${base} h-12 text-sm font-semibold bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 dark:text-rose-300 border border-rose-200/70 dark:border-rose-800/60`
    }
    if (key.variant === 'fn') {
      if (key.active) {
        return `${base} h-10 text-xs sm:text-sm font-semibold bg-amber-500 text-white shadow-sm`
      }
      return `${base} h-10 text-xs sm:text-sm bg-gray-100 hover:bg-gray-200/80 text-gray-800 dark:bg-gray-800 dark:hover:bg-gray-700 dark:text-gray-200 border border-gray-200/60 dark:border-gray-700/70`
    }
    return `${base} h-12 text-base sm:text-lg font-semibold bg-white hover:bg-gray-50 text-gray-900 dark:bg-gray-900 dark:hover:bg-gray-800 dark:text-gray-100 border border-gray-200 dark:border-gray-700 shadow-sm`
  }

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Privacy Banner */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-2.5 text-sm">
          <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-medium">
            <ShieldCheck className="w-4 h-4 flex-shrink-0" />
            <span>{l.privacyBadge}</span>
          </div>
          <p className="text-xs text-emerald-700/90 dark:text-emerald-400/90">{l.privacyNote}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Calculator Card */}
          <div className="lg:col-span-8 card p-4 sm:p-5 flex flex-col gap-4">
            {/* Top Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Calculator className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {l.angleLabel}
                </span>
                <div
                  className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 p-0.5"
                  role="group"
                  aria-label={l.angleLabel}
                >
                  {(['deg', 'rad'] as AngleMode[]).map(mode => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        setAngleMode(mode)
                        setSubmittedError(null)
                      }}
                      className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                        angleMode === mode
                          ? 'bg-white dark:bg-gray-900 text-brand-600 dark:text-brand-400 shadow-sm'
                          : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                      }`}
                    >
                      {mode === 'deg' ? l.degLabel : l.radLabel}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <CopyButton text={liveEval?.ok ? liveEval.formatted : (lastResult?.formatted ?? '')} label={l.copyResult} />
                <CopyButton text={equationText} label={l.copyEquation} />
              </div>
            </div>

            {/* Display Screen */}
            <div className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-950/70 p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400">
                <label htmlFor="sci-calc-expr" className="font-medium">
                  {l.expressionLabel}
                </label>
                <span className="font-mono uppercase px-1.5 py-0.5 rounded bg-gray-200/70 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                  {angleMode}
                </span>
              </div>

              <input
                ref={inputRef}
                id="sci-calc-expr"
                type="text"
                value={expression}
                onChange={e => {
                  setExpression(e.target.value)
                  setSubmittedError(null)
                  setJustEvaluated(false)
                }}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleEvaluate()
                  } else if (e.key === 'Escape') {
                    e.preventDefault()
                    handleClear()
                  }
                }}
                placeholder={l.expressionPlaceholder}
                autoComplete="off"
                spellCheck={false}
                className="w-full bg-transparent border-0 p-0 text-right font-mono text-lg sm:text-xl text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-600 focus:outline-none focus:ring-0"
              />

              <div className="border-t border-gray-200/80 dark:border-gray-800 pt-3 flex flex-col items-end gap-1 min-h-[3.75rem]">
                {activeError ? (
                  <div className="flex items-center gap-1.5 text-sm text-rose-600 dark:text-rose-400 text-right">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>
                      <strong className="font-mono mr-1">[{activeError}]</strong>
                      {l.errors[activeError]}
                    </span>
                  </div>
                ) : (
                  <>
                    <span className="text-xs text-gray-400 dark:text-gray-500">
                      {expression.trim() && !justEvaluated ? l.previewLabel : l.resultLabel}
                    </span>
                    <div
                      className="font-mono text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 dark:text-white break-all text-right"
                      aria-live="polite"
                    >
                      {displayedResult}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Scientific Function Keys */}
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {sciKeys.map(key => (
                <button
                  key={key.label}
                  type="button"
                  onClick={() => handleKeyAction(key)}
                  aria-label={key.ariaLabel ?? key.label}
                  className={keyClass(key)}
                >
                  <span className="font-mono">{key.label}</span>
                </button>
              ))}
            </div>

            {/* Main Numeric & Operator Keypad */}
            <div className="grid grid-cols-4 gap-2">
              {mainKeys.map(key => (
                <button
                  key={key.label}
                  type="button"
                  onClick={() => handleKeyAction(key)}
                  aria-label={key.ariaLabel ?? key.label}
                  className={keyClass(key)}
                >
                  {key.action === 'backspace' ? (
                    <Delete className="w-5 h-5" />
                  ) : key.action === 'equals' ? (
                    <span className="inline-flex items-center gap-1">
                      <span>=</span>
                      <CornerDownLeft className="w-4 h-4 opacity-80" />
                    </span>
                  ) : (
                    <span className="font-mono">{key.label}</span>
                  )}
                </button>
              ))}
            </div>

            {/* Keyboard Shortcut Hint */}
            <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 pt-1">
              <Keyboard className="w-3.5 h-3.5 flex-shrink-0" />
              <span>{l.shortcutHint}</span>
            </div>
          </div>

          {/* Side Panel: Presets, History & Notes */}
          <div className="lg:col-span-4 flex flex-col gap-5">
            {/* Quick Presets */}
            <div className="card p-4 flex flex-col gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>{l.presetsTitle}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                {SCIENTIFIC_PRESETS.map(preset => (
                  <button
                    key={preset.expression}
                    type="button"
                    onClick={() => {
                      setAngleMode(preset.angleMode)
                      setExpression(preset.expression)
                      handleEvaluate(preset.expression, preset.angleMode)
                    }}
                    className="flex items-center justify-between gap-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50/70 hover:bg-gray-100 dark:bg-gray-800/60 dark:hover:bg-gray-800 px-3 py-2 text-left transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {l.presetLabels[preset.labelKey]}
                      </div>
                      <div className="font-mono text-sm text-gray-900 dark:text-gray-100 truncate">
                        {preset.expression}
                      </div>
                    </div>
                    <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-gray-200/80 dark:bg-gray-700 text-gray-600 dark:text-gray-300 flex-shrink-0">
                      {preset.angleMode}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* In-Memory History */}
            <div className="card p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                  <History className="w-4 h-4 text-brand-500" />
                  <span>{l.historyTitle}</span>
                  {history.length > 0 && (
                    <span className="text-xs font-mono text-gray-400">({history.length})</span>
                  )}
                </div>
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setHistory([])}
                    className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-rose-600 dark:text-gray-400 dark:hover:text-rose-400 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{l.historyClear}</span>
                  </button>
                )}
              </div>

              {history.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-200 dark:border-gray-700 py-6 px-3 text-center">
                  <div className="text-sm font-medium text-gray-600 dark:text-gray-400">
                    {l.historyEmptyTitle}
                  </div>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                    {l.historyEmptyHint}
                  </p>
                </div>
              ) : (
                <ul className="flex flex-col gap-2 max-h-72 overflow-y-auto pr-1">
                  {history.map(item => (
                    <li
                      key={item.id}
                      className="rounded-xl border border-gray-200/80 dark:border-gray-700/80 bg-gray-50/60 dark:bg-gray-900/60 px-3 py-2 flex flex-col gap-1"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400">
                        <span className="font-mono truncate">{item.expression}</span>
                        <span className="font-mono uppercase text-[10px] px-1 rounded bg-gray-200/70 dark:bg-gray-800 flex-shrink-0">
                          {item.angleMode}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-base font-semibold text-gray-900 dark:text-gray-100 truncate">
                          = {item.result}
                        </span>
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setAngleMode(item.angleMode)
                              setExpression(item.expression)
                              setSubmittedError(null)
                              setJustEvaluated(false)
                              requestAnimationFrame(() => inputRef.current?.focus())
                            }}
                            className="text-[11px] px-2 py-0.5 rounded bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
                          >
                            {l.historyUseExpr}
                          </button>
                          <button
                            type="button"
                            onClick={() => insertAtCursor(item.result, 0, false)}
                            className="text-[11px] px-2 py-0.5 rounded bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
                          >
                            {l.historyUseVal}
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Notes Card */}
            <div className="card p-4 flex flex-col gap-2.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                <Info className="w-4 h-4 text-sky-500" />
                <span>{l.notesTitle}</span>
              </div>
              <ul className="flex flex-col gap-1.5 text-xs text-gray-600 dark:text-gray-400 list-disc pl-4 leading-relaxed">
                {l.notesItems.map((note, idx) => (
                  <li key={idx}>{note}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
