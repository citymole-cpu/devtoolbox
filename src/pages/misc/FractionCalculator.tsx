import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  calculateFractionOp,
  decimalToFraction,
  formatFraction,
  formatMixedNumber,
  formatMixedNumberZh,
  mixedToImproper,
  percentToFraction,
  simplifyFraction,
  type CalculationStep,
  type Fraction,
  type FractionErrorCode,
  type FractionOp,
  type MixedNumber,
} from '../../lib/fractionCalculator'
import {
  AlertCircle,
  ArrowLeftRight,
  Calculator,
  Divide,
  Equal,
  Minus,
  Percent,
  Plus,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react'

type ActiveTab = 'arithmetic' | 'simplify' | 'decimal' | 'percent'
type SimplifyMode = 'reduce' | 'mixedToImproper'
type DecimalMode = 'toFraction' | 'toDecimal'
type PercentMode = 'toFraction' | 'toPercent'

const PRECISION_OPTIONS = [2, 4, 6, 8]

const OP_META: Record<FractionOp, { symbol: string; icon: typeof Plus }> = {
  add: { symbol: '+', icon: Plus },
  subtract: { symbol: '−', icon: Minus },
  multiply: { symbol: '×', icon: X },
  divide: { symbol: '÷', icon: Divide },
}

function StackedFraction({
  numerator,
  denominator,
  whole,
  negative,
  size = 'lg',
}: {
  numerator: string
  denominator: string
  whole?: string
  negative?: boolean
  size?: 'sm' | 'md' | 'lg'
}) {
  const showWhole = whole !== undefined && whole !== '' && whole !== '0'
  const sizeClasses =
    size === 'lg'
      ? { whole: 'text-3xl font-bold', num: 'text-2xl font-bold', den: 'text-2xl font-bold', bar: 'border-t-2', px: 'px-2' }
      : size === 'md'
        ? { whole: 'text-xl font-semibold', num: 'text-base font-semibold', den: 'text-base font-semibold', bar: 'border-t-2', px: 'px-1.5' }
        : { whole: 'text-base font-semibold', num: 'text-sm font-semibold', den: 'text-sm font-semibold', bar: 'border-t', px: 'px-1' }

  if (denominator === '1' && numerator !== '0' && !showWhole) {
    return (
      <span className={`font-mono tabular-nums ${sizeClasses.whole}`}>
        {negative ? '−' : ''}
        {numerator}
      </span>
    )
  }

  if (numerator === '0') {
    return <span className={`font-mono tabular-nums ${sizeClasses.whole}`}>0</span>
  }

  return (
    <span className="inline-flex items-center gap-1.5 font-mono tabular-nums align-middle">
      {negative && <span className={sizeClasses.whole}>−</span>}
      {showWhole && <span className={sizeClasses.whole}>{whole}</span>}
      <span className="inline-flex flex-col items-center leading-tight">
        <span className={`${sizeClasses.num} ${sizeClasses.px}`}>{numerator}</span>
        <span className={`w-full ${sizeClasses.bar} border-current my-0.5`} />
        <span className={`${sizeClasses.den} ${sizeClasses.px}`}>{denominator}</span>
      </span>
    </span>
  )
}

function formatMixedForLang(m: MixedNumber, lang: string): string {
  return lang === 'zh-CN' ? formatMixedNumberZh(m) : formatMixedNumber(m)
}

function FractionVisualResult({
  result,
  mixed,
  lang,
}: {
  result: Fraction
  mixed: MixedNumber
  lang: string
}) {
  const isNegative = result.numerator < 0n
  const absNum = isNegative ? (-result.numerator).toString() : result.numerator.toString()
  const den = result.denominator.toString()
  const hasMixedForm = mixed.whole !== 0n && mixed.numerator !== 0n

  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className="text-brand-600 dark:text-brand-400">
        <StackedFraction
          numerator={absNum}
          denominator={den}
          negative={isNegative}
          size="lg"
        />
      </div>
      {hasMixedForm && (
        <>
          <Equal className="w-5 h-5 text-gray-400" />
          <div className="text-gray-800 dark:text-gray-100">
            <StackedFraction
              whole={mixed.whole.toString()}
              numerator={mixed.numerator.toString()}
              denominator={mixed.denominator.toString()}
              negative={mixed.negative}
              size="lg"
            />
          </div>
          <span className="text-sm text-gray-500 dark:text-gray-400 font-mono">
            ({formatMixedForLang(mixed, lang)})
          </span>
        </>
      )}
    </div>
  )
}

function FractionFieldEditor({
  label,
  whole,
  numerator,
  denominator,
  showMixed,
  onChangeWhole,
  onChangeNumerator,
  onChangeDenominator,
  wholePlaceholder,
  numPlaceholder,
  denPlaceholder,
}: {
  label: string
  whole: string
  numerator: string
  denominator: string
  showMixed: boolean
  onChangeWhole: (v: string) => void
  onChangeNumerator: (v: string) => void
  onChangeDenominator: (v: string) => void
  wholePlaceholder: string
  numPlaceholder: string
  denPlaceholder: string
}) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide">
        {label}
      </span>
      <div className="flex items-center gap-2 p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-900/60">
        {showMixed && (
          <input
            type="text"
            inputMode="numeric"
            value={whole}
            onChange={e => onChangeWhole(e.target.value)}
            placeholder={wholePlaceholder}
            aria-label={`${label} ${wholePlaceholder}`}
            className="w-16 h-16 text-center text-lg font-mono rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        )}
        <div className="flex-1 flex flex-col items-center gap-1.5 min-w-[76px]">
          <input
            type="text"
            inputMode="numeric"
            value={numerator}
            onChange={e => onChangeNumerator(e.target.value)}
            placeholder={numPlaceholder}
            aria-label={`${label} ${numPlaceholder}`}
            className="w-full h-10 text-center text-base font-mono rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
          <div className="w-full border-t-2 border-gray-500 dark:border-gray-400" />
          <input
            type="text"
            inputMode="numeric"
            value={denominator}
            onChange={e => onChangeDenominator(e.target.value)}
            placeholder={denPlaceholder}
            aria-label={`${label} ${denPlaceholder}`}
            className="w-full h-10 text-center text-base font-mono rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
      </div>
    </div>
  )
}

export default function FractionCalculator() {
  const { language } = useI18n()

  const [activeTab, setActiveTab] = useState<ActiveTab>('arithmetic')
  const [precision, setPrecision] = useState<number>(6)

  // Tab 1: Arithmetic
  const [op, setOp] = useState<FractionOp>('add')
  const [showMixedInput, setShowMixedInput] = useState<boolean>(false)
  const [aWhole, setAWhole] = useState<string>('')
  const [aNum, setANum] = useState<string>('1')
  const [aDen, setADen] = useState<string>('2')
  const [bWhole, setBWhole] = useState<string>('')
  const [bNum, setBNum] = useState<string>('1')
  const [bDen, setBDen] = useState<string>('3')

  // Tab 2: Simplify & Mixed <-> Improper
  const [simplifyMode, setSimplifyMode] = useState<SimplifyMode>('reduce')
  const [sWhole, setSWhole] = useState<string>('2')
  const [sNum, setSNum] = useState<string>('6')
  const [sDen, setSDen] = useState<string>('8')

  // Tab 3: Decimal <-> Fraction
  const [decimalMode, setDecimalMode] = useState<DecimalMode>('toFraction')
  const [decInput, setDecInput] = useState<string>('0.75')
  const [dfNum, setDFNum] = useState<string>('5')
  const [dfDen, setDFDen] = useState<string>('6')

  // Tab 4: Percent <-> Fraction
  const [percentMode, setPercentMode] = useState<PercentMode>('toFraction')
  const [pctInput, setPctInput] = useState<string>('75%')
  const [pfNum, setPFNum] = useState<string>('3')
  const [pfDen, setPFDen] = useState<string>('8')

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        tabs: {
          arithmetic: 'Add / Sub / Mul / Div',
          simplify: 'Simplify & Mixed',
          decimal: 'Decimal ↔ Fraction',
          percent: 'Percent ↔ Fraction',
        },
        precisionLabel: 'Decimals',
        mixedInputToggle: 'Mixed Number Input',
        fractionA: 'Fraction A',
        fractionB: 'Fraction B',
        wholePh: 'Whole',
        numPh: 'Num',
        denPh: 'Den',
        swap: 'Swap',
        reset: 'Reset',
        examples: 'Quick Examples',
        opLabels: { add: 'Add', subtract: 'Subtract', multiply: 'Multiply', divide: 'Divide' },
        simplifyModes: { reduce: 'Simplify / To Mixed', mixedToImproper: 'Mixed → Improper' },
        decimalModes: { toFraction: 'Decimal → Fraction', toDecimal: 'Fraction → Decimal' },
        percentModes: { toFraction: 'Percent → Fraction', toPercent: 'Fraction → Percent' },
        inputDecimal: 'Decimal Number',
        inputPercent: 'Percentage (e.g. 75% or 12.5)',
        inputFraction: 'Fraction',
        resultTitle: 'Result',
        exactBadge: 'Exact',
        approxBadge: 'Rounded',
        cards: {
          fraction: 'Reduced Fraction',
          mixed: 'Mixed Number',
          decimal: 'Decimal',
          repeating: 'Repeating',
          percent: 'Percentage',
          gcd: 'GCD',
          lcd: 'LCD',
        },
        stepsTitle: 'Step-by-Step Solution',
        copyResult: 'Copy Result',
        copySteps: 'Copy All',
        localNote: '100% client-side · Exact BigInt arithmetic · Zero network requests',
        errors: {
          empty_input: 'Please fill in all required fields.',
          invalid_number: 'Please enter valid integers (or a valid decimal/percentage in conversion mode). For negative mixed numbers, put the minus sign only on the whole part.',
          denominator_zero: 'Denominator cannot be 0.',
          divide_by_zero: 'Cannot divide by zero (the second fraction equals 0).',
          overflow: 'Number is too large to calculate safely.',
        } as Record<FractionErrorCode, string>,
        stepText: (s: CalculationStep): { title: string; expr: string } => {
          switch (s.type) {
            case 'mixed_to_improper':
              return {
                title: `Convert mixed number (${s.side}) to improper fraction`,
                expr: `${s.mixed} = ${s.formula} = ${s.result}`,
              }
            case 'reduce_input':
              return {
                title: `Simplify input fraction (${s.side}) by GCD ${s.gcd}`,
                expr: `${s.before} = ${s.after}`,
              }
            case 'common_denominator':
              return {
                title: `Find common denominator LCD(${s.aDen}, ${s.bDen}) = ${s.lcd}`,
                expr: `A × ${s.aFactor}/${s.aFactor} → ${s.aExpanded} ,  B × ${s.bFactor}/${s.bFactor} → ${s.bExpanded}`,
              }
            case 'combine_numerators':
              return {
                title: s.op === 'add' ? 'Add numerators over common denominator' : 'Subtract numerators over common denominator',
                expr: `(${s.aNum} ${s.op === 'add' ? '+' : '−'} ${s.bNum}) / ${s.lcd} = ${s.resultNum}/${s.lcd}`,
              }
            case 'multiply_fractions':
              return {
                title: 'Multiply numerators and denominators',
                expr: `(${s.aNum} × ${s.bNum}) / (${s.aDen} × ${s.bDen}) = ${s.resultNum}/${s.resultDen}`,
              }
            case 'divide_reciprocal':
              return {
                title: 'Multiply by the reciprocal of the divisor',
                expr: `${s.aStr} ÷ ${s.bStr} = ${s.expression}`,
              }
            case 'reduce_result':
              return s.alreadyReduced
                ? { title: 'Result is already in lowest terms', expr: `${s.before} = ${s.after}` }
                : { title: `Simplify by dividing numerator & denominator by GCD(${s.gcd})`, expr: `${s.before} = ${s.after}` }
            case 'to_mixed':
              return {
                title: 'Convert improper fraction to mixed number',
                expr: `${s.improper} → quotient ${s.quotient}, remainder ${s.remainder} ⇒ ${s.mixed}`,
              }
            case 'decimal_to_raw':
              return {
                title: 'Write decimal as fraction over a power of 10',
                expr: `${s.input} = ${s.rawFraction}`,
              }
            case 'percent_to_raw':
              return {
                title: 'Convert percentage by dividing by 100',
                expr: `${s.input} = ${s.decimal} = ${s.rawFraction}`,
              }
          }
        },
        tipsTitle: 'Quick Reference',
        tips: [
          'Add/Subtract: find the least common denominator (LCD), expand both fractions, combine numerators, then reduce.',
          'Multiply: multiply numerator × numerator and denominator × denominator, then divide by the GCD.',
          'Divide: flip the second fraction (reciprocal) and multiply. Dividing by 0 is undefined.',
          'Mixed ↔ Improper: a b/c = (a×c + b)/c; negative mixed numbers like −2 1/3 mean −(2 + 1/3) = −7/3.',
        ],
      }
    }
    if (language === 'ja-JP') {
      return {
        tabs: {
          arithmetic: '四則演算 (+ − × ÷)',
          simplify: '約分・帯分数変換',
          decimal: '小数 ↔ 分数',
          percent: 'パーセント ↔ 分数',
        },
        precisionLabel: '小数桁数',
        mixedInputToggle: '帯分数で入力',
        fractionA: '分数 A',
        fractionB: '分数 B',
        wholePh: '整数部',
        numPh: '分子',
        denPh: '分母',
        swap: '入替',
        reset: 'リセット',
        examples: 'クイック例',
        opLabels: { add: '足し算', subtract: '引き算', multiply: '掛け算', divide: '割り算' },
        simplifyModes: { reduce: '約分・仮分数→帯分数', mixedToImproper: '帯分数→仮分数' },
        decimalModes: { toFraction: '小数 → 分数', toDecimal: '分数 → 小数' },
        percentModes: { toFraction: 'パーセント → 分数', toPercent: '分数 → パーセント' },
        inputDecimal: '小数',
        inputPercent: 'パーセント（例: 75% または 12.5）',
        inputFraction: '分数',
        resultTitle: '計算結果',
        exactBadge: '正確値',
        approxBadge: '丸め値',
        cards: {
          fraction: '既約分数',
          mixed: '帯分数',
          decimal: '小数',
          repeating: '循環小数',
          percent: 'パーセント',
          gcd: '最大公約数 (GCD)',
          lcd: '最小公分母 (LCD)',
        },
        stepsTitle: '計算手順',
        copyResult: '結果をコピー',
        copySteps: '全体をコピー',
        localNote: '完全クライアント処理 · BigInt 精密計算 · 通信なし',
        errors: {
          empty_input: '必要な項目をすべて入力してください。',
          invalid_number: '有効な整数（または小数・パーセント）を入力してください。負の帯分数では符号を整数部にのみ付けてください。',
          denominator_zero: '分母に 0 は指定できません。',
          divide_by_zero: '0 で割ることはできません（分数 B が 0 です）。',
          overflow: '数値が大きすぎるため安全に計算できません。',
        } as Record<FractionErrorCode, string>,
        stepText: (s: CalculationStep): { title: string; expr: string } => {
          switch (s.type) {
            case 'mixed_to_improper':
              return {
                title: `帯分数 (${s.side}) を仮分数に変換`,
                expr: `${s.mixed} = ${s.formula} = ${s.result}`,
              }
            case 'reduce_input':
              return {
                title: `入力分数 (${s.side}) を GCD ${s.gcd} で約分`,
                expr: `${s.before} = ${s.after}`,
              }
            case 'common_denominator':
              return {
                title: `最小公分母 LCD(${s.aDen}, ${s.bDen}) = ${s.lcd} に通分`,
                expr: `A × ${s.aFactor}/${s.aFactor} → ${s.aExpanded} ,  B × ${s.bFactor}/${s.bFactor} → ${s.bExpanded}`,
              }
            case 'combine_numerators':
              return {
                title: s.op === 'add' ? '分子同士を足し算' : '分子同士を引き算',
                expr: `(${s.aNum} ${s.op === 'add' ? '+' : '−'} ${s.bNum}) / ${s.lcd} = ${s.resultNum}/${s.lcd}`,
              }
            case 'multiply_fractions':
              return {
                title: '分子同士・分母同士を掛け算',
                expr: `(${s.aNum} × ${s.bNum}) / (${s.aDen} × ${s.bDen}) = ${s.resultNum}/${s.resultDen}`,
              }
            case 'divide_reciprocal':
              return {
                title: '割る数の逆数を掛ける',
                expr: `${s.aStr} ÷ ${s.bStr} = ${s.expression}`,
              }
            case 'reduce_result':
              return s.alreadyReduced
                ? { title: 'これ以上約分できません（既約分数）', expr: `${s.before} = ${s.after}` }
                : { title: `分子と分母を最大公約数 ${s.gcd} で約分`, expr: `${s.before} = ${s.after}` }
            case 'to_mixed':
              return {
                title: '仮分数を帯分数に変換',
                expr: `${s.improper} → 商 ${s.quotient}, 余り ${s.remainder} ⇒ ${s.mixed}`,
              }
            case 'decimal_to_raw':
              return {
                title: '小数を 10 の累乗を分母とする分数に変換',
                expr: `${s.input} = ${s.rawFraction}`,
              }
            case 'percent_to_raw':
              return {
                title: 'パーセントを 100 で割って分数化',
                expr: `${s.input} = ${s.decimal} = ${s.rawFraction}`,
              }
          }
        },
        tipsTitle: '計算ルールメモ',
        tips: [
          '足し算・引き算：最小公分母（LCD）で通分してから分子を計算し、最後に約分します。',
          '掛け算：分子同士・分母同士を掛け、最大公約数（GCD）で約分します。',
          '割り算：割る数を逆数にして掛け算に変換します（0 での除算は不可）。',
          '帯分数 ↔ 仮分数：a b/c = (a×c + b)/c。負の帯分数 −2 1/3 は −(2 + 1/3) = −7/3 を意味します。',
        ],
      }
    }
    return {
      tabs: {
        arithmetic: '四则运算 (+ − × ÷)',
        simplify: '约分与带分数互转',
        decimal: '小数 ↔ 分数',
        percent: '百分数 ↔ 分数',
      },
      precisionLabel: '小数位数',
      mixedInputToggle: '带分数输入',
      fractionA: '分数 A',
      fractionB: '分数 B',
      wholePh: '整数',
      numPh: '分子',
      denPh: '分母',
      swap: '互换',
      reset: '重置',
      examples: '快捷示例',
      opLabels: { add: '加法', subtract: '减法', multiply: '乘法', divide: '除法' },
      simplifyModes: { reduce: '约分 / 假分数→带分数', mixedToImproper: '带分数 → 假分数' },
      decimalModes: { toFraction: '小数 → 分数', toDecimal: '分数 → 小数' },
      percentModes: { toFraction: '百分数 → 分数', toPercent: '分数 → 百分数' },
      inputDecimal: '输入小数',
      inputPercent: '输入百分数（如 75% 或 12.5）',
      inputFraction: '输入分数',
      resultTitle: '计算结果',
      exactBadge: '精确值',
      approxBadge: '近似值',
      cards: {
        fraction: '最简分数',
        mixed: '带分数',
        decimal: '小数形式',
        repeating: '循环节表示',
        percent: '百分数',
        gcd: '最大公约数 (GCD)',
        lcd: '最小公分母 (LCD)',
      },
      stepsTitle: '逐步计算过程',
      copyResult: '复制结果',
      copySteps: '复制过程',
      localNote: '纯前端运行 · BigInt 精确有理数运算 · 零网络请求',
      errors: {
        empty_input: '请完整填写必填项。',
        invalid_number: '请输入合法整数（换算模式支持小数/百分数）；负带分数请仅在整数部分输入负号。',
        denominator_zero: '分母不能为 0。',
        divide_by_zero: '不能除以 0（除数分数不能等于 0）。',
        overflow: '数值过大，超出安全计算范围。',
      } as Record<FractionErrorCode, string>,
      stepText: (s: CalculationStep): { title: string; expr: string } => {
        switch (s.type) {
          case 'mixed_to_improper':
            return {
              title: `带分数 (${s.side}) 化为假分数`,
              expr: `${s.mixed} = ${s.formula} = ${s.result}`,
            }
          case 'reduce_input':
            return {
              title: `先将输入分数 (${s.side}) 按最大公约数 ${s.gcd} 约分`,
              expr: `${s.before} = ${s.after}`,
            }
          case 'common_denominator':
            return {
              title: `通分：最小公分母 LCD(${s.aDen}, ${s.bDen}) = ${s.lcd}`,
              expr: `A 同乘 ${s.aFactor} 得 ${s.aExpanded} ， B 同乘 ${s.bFactor} 得 ${s.bExpanded}`,
            }
          case 'combine_numerators':
            return {
              title: s.op === 'add' ? '同分母分子相加' : '同分母分子相减',
              expr: `(${s.aNum} ${s.op === 'add' ? '+' : '−'} ${s.bNum}) / ${s.lcd} = ${s.resultNum}/${s.lcd}`,
            }
          case 'multiply_fractions':
            return {
              title: '分子乘分子，分母乘分母',
              expr: `(${s.aNum} × ${s.bNum}) / (${s.aDen} × ${s.bDen}) = ${s.resultNum}/${s.resultDen}`,
            }
          case 'divide_reciprocal':
            return {
              title: '除以一个分数等于乘以它的倒数',
              expr: `${s.aStr} ÷ ${s.bStr} = ${s.expression}`,
            }
          case 'reduce_result':
            return s.alreadyReduced
              ? { title: '结果已是最简分数', expr: `${s.before} = ${s.after}` }
              : { title: `约分：分子分母同除以最大公约数 ${s.gcd}`, expr: `${s.before} = ${s.after}` }
          case 'to_mixed':
            return {
              title: '假分数化为带分数',
              expr: `${s.improper} → 商 ${s.quotient}，余数 ${s.remainder} ⇒ ${s.mixed}`,
            }
          case 'decimal_to_raw':
            return {
              title: '将小数写成分母为 10 的幂的分数',
              expr: `${s.input} = ${s.rawFraction}`,
            }
          case 'percent_to_raw':
            return {
              title: '百分数除以 100 写成分数',
              expr: `${s.input} = ${s.decimal} = ${s.rawFraction}`,
            }
        }
      },
      tipsTitle: '分数运算规则速查',
      tips: [
        '加减法：先求最小公分母（LCD）通分，再将分子相加或相减，最后约分至最简。',
        '乘法：分子×分子作新分子，分母×分母作新分母，最后除以最大公约数（GCD）约分。',
        '除法：将除数的分子分母倒置（求倒数）后转为乘法；除数不能为 0。',
        '带分数互转：a又b/c = (a×c + b)/c；负带分数 −2又1/3 表示 −(2 + 1/3) = −7/3。',
      ],
    }
  }, [language])

  // Computed outcomes
  const arithmeticOutcome = useMemo(
    () =>
      calculateFractionOp(
        { whole: showMixedInput ? aWhole : '', numerator: aNum, denominator: aDen },
        { whole: showMixedInput ? bWhole : '', numerator: bNum, denominator: bDen },
        op,
        { allowMixed: showMixedInput, precision }
      ),
    [showMixedInput, aWhole, aNum, aDen, bWhole, bNum, bDen, op, precision]
  )

  const simplifyOutcome = useMemo(() => {
    if (simplifyMode === 'reduce') {
      return simplifyFraction(sNum, sDen, precision)
    }
    return mixedToImproper(sWhole, sNum, sDen, precision)
  }, [simplifyMode, sWhole, sNum, sDen, precision])

  const decimalOutcome = useMemo(() => {
    if (decimalMode === 'toFraction') {
      return decimalToFraction(decInput, precision)
    }
    return simplifyFraction(dfNum, dfDen, precision)
  }, [decimalMode, decInput, dfNum, dfDen, precision])

  const percentOutcome = useMemo(() => {
    if (percentMode === 'toFraction') {
      return percentToFraction(pctInput, precision)
    }
    return simplifyFraction(pfNum, pfDen, precision)
  }, [percentMode, pctInput, pfNum, pfDen, precision])

  const handleSwap = () => {
    setAWhole(bWhole)
    setANum(bNum)
    setADen(bDen)
    setBWhole(aWhole)
    setBNum(aNum)
    setBDen(aDen)
  }

  const handleReset = () => {
    if (activeTab === 'arithmetic') {
      setOp('add')
      setShowMixedInput(false)
      setAWhole('')
      setANum('1')
      setADen('2')
      setBWhole('')
      setBNum('1')
      setBDen('3')
    } else if (activeTab === 'simplify') {
      setSimplifyMode('reduce')
      setSWhole('2')
      setSNum('6')
      setSDen('8')
    } else if (activeTab === 'decimal') {
      setDecimalMode('toFraction')
      setDecInput('0.75')
      setDFNum('5')
      setDFDen('6')
    } else {
      setPercentMode('toFraction')
      setPctInput('75%')
      setPFNum('3')
      setPFDen('8')
    }
  }

  const applyArithmeticExample = (ex: {
    op: FractionOp
    mixed?: boolean
    aw?: string
    an: string
    ad: string
    bw?: string
    bn: string
    bd: string
  }) => {
    setOp(ex.op)
    setShowMixedInput(Boolean(ex.mixed))
    setAWhole(ex.aw ?? '')
    setANum(ex.an)
    setADen(ex.ad)
    setBWhole(ex.bw ?? '')
    setBNum(ex.bn)
    setBDen(ex.bd)
  }

  const renderSteps = (steps: CalculationStep[], copyHeader: string, resultText: string) => {
    const stepLines = steps.map((s, i) => {
      const t = ui.stepText(s)
      return `${i + 1}. ${t.title}: ${t.expr}`
    })
    const allText = `${copyHeader} = ${resultText}\n${stepLines.join('\n')}`

    return (
      <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-100">
            {ui.stepsTitle}
          </h3>
          <CopyButton text={allText} label={ui.copySteps} />
        </div>
        <ol className="space-y-2.5">
          {steps.map((s, idx) => {
            const t = ui.stepText(s)
            return (
              <li
                key={idx}
                className="flex items-start gap-3 p-2.5 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800"
              >
                <span className="w-6 h-6 rounded-full bg-brand-100 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300 text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-xs text-gray-600 dark:text-gray-400">{t.title}</div>
                  <div className="text-sm font-mono text-gray-900 dark:text-gray-100 break-all mt-0.5">
                    {t.expr}
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      </div>
    )
  }

  const renderError = (code: FractionErrorCode) => (
    <div className="flex items-start gap-2.5 p-4 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 text-sm">
      <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
      <span>{ui.errors[code]}</span>
    </div>
  )

  const renderSummaryCards = (
    formattedFraction: string,
    mixed: MixedNumber,
    decimal: string,
    isExact: boolean,
    repeating: string | null,
    percent: string,
    isPercentExact: boolean,
    gcd: string,
    lcd?: string
  ) => (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700">
        <div className="text-xs text-gray-500 dark:text-gray-400">{ui.cards.fraction}</div>
        <div className="text-base font-mono font-semibold text-gray-900 dark:text-gray-100 mt-1 break-all">
          {formattedFraction}
        </div>
      </div>
      <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700">
        <div className="text-xs text-gray-500 dark:text-gray-400">{ui.cards.mixed}</div>
        <div className="text-base font-mono font-semibold text-gray-900 dark:text-gray-100 mt-1 break-all">
          {formatMixedForLang(mixed, language)}
        </div>
      </div>
      <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between gap-1 text-xs text-gray-500 dark:text-gray-400">
          <span>{ui.cards.decimal}</span>
          <span
            className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
              isExact
                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                : 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
            }`}
          >
            {isExact ? ui.exactBadge : ui.approxBadge}
          </span>
        </div>
        <div className="text-base font-mono font-semibold text-gray-900 dark:text-gray-100 mt-1 break-all">
          {decimal}
        </div>
        {repeating && (
          <div className="text-[11px] font-mono text-gray-500 dark:text-gray-400 mt-0.5 break-all">
            {ui.cards.repeating}: {repeating}
          </div>
        )}
      </div>
      <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between gap-1 text-xs text-gray-500 dark:text-gray-400">
          <span>{ui.cards.percent}</span>
          <span
            className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
              isPercentExact
                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                : 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
            }`}
          >
            {isPercentExact ? ui.exactBadge : ui.approxBadge}
          </span>
        </div>
        <div className="text-base font-mono font-semibold text-gray-900 dark:text-gray-100 mt-1 break-all">
          {percent}%
        </div>
      </div>
      <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700">
        <div className="text-xs text-gray-500 dark:text-gray-400">
          {lcd ? `${ui.cards.lcd} / ${ui.cards.gcd}` : ui.cards.gcd}
        </div>
        <div className="text-base font-mono font-semibold text-gray-900 dark:text-gray-100 mt-1">
          {lcd ? `${lcd} / ${gcd}` : gcd}
        </div>
      </div>
    </div>
  )

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Top bar: Mode Tabs + Precision + Reset */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
            {([
              { id: 'arithmetic', icon: Calculator, label: ui.tabs.arithmetic },
              { id: 'simplify', icon: Sparkles, label: ui.tabs.simplify },
              { id: 'decimal', icon: ArrowLeftRight, label: ui.tabs.decimal },
              { id: 'percent', icon: Percent, label: ui.tabs.percent },
            ] as const).map(tab => {
              const Icon = tab.icon
              const active = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? 'bg-white dark:bg-gray-900 text-brand-600 dark:text-brand-400 shadow-sm'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
              <span>{ui.precisionLabel}</span>
              <select
                value={precision}
                onChange={e => setPrecision(Number(e.target.value))}
                className="px-2 py-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                {PRECISION_OPTIONS.map(p => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={handleReset}
              className="btn-ghost btn-sm inline-flex items-center gap-1.5 border border-gray-200 dark:border-gray-700"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{ui.reset}</span>
            </button>
          </div>
        </div>

        {/* TAB 1: Arithmetic */}
        {activeTab === 'arithmetic' && (
          <div className="flex flex-col gap-5">
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 flex flex-col gap-4">
              {/* Toggle mixed + quick examples */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showMixedInput}
                    onChange={e => setShowMixedInput(e.target.checked)}
                    className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span>{ui.mixedInputToggle}</span>
                </label>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-gray-500 dark:text-gray-400 mr-1">{ui.examples}:</span>
                  {[
                    { label: '1/2 + 1/3', op: 'add' as FractionOp, an: '1', ad: '2', bn: '1', bd: '3' },
                    { label: '3/4 − 1/4', op: 'subtract' as FractionOp, an: '3', ad: '4', bn: '1', bd: '4' },
                    { label: '2/3 × 3/5', op: 'multiply' as FractionOp, an: '2', ad: '3', bn: '3', bd: '5' },
                    { label: '1/2 ÷ 1/4', op: 'divide' as FractionOp, an: '1', ad: '2', bn: '1', bd: '4' },
                    {
                      label: language === 'zh-CN' ? '2又1/3 + 1又1/2' : '2 1/3 + 1 1/2',
                      op: 'add' as FractionOp,
                      mixed: true,
                      aw: '2',
                      an: '1',
                      ad: '3',
                      bw: '1',
                      bn: '1',
                      bd: '2',
                    },
                    { label: '−3/4 + 1/2', op: 'add' as FractionOp, an: '-3', ad: '4', bn: '1', bd: '2' },
                  ].map(ex => (
                    <button
                      key={ex.label}
                      type="button"
                      onClick={() => applyArithmeticExample(ex)}
                      className="px-2.5 py-1 rounded-lg text-xs font-mono border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 hover:border-brand-400 dark:hover:border-brand-600 text-gray-700 dark:text-gray-300 transition-colors"
                    >
                      {ex.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Dual Fraction Inputs + Operator */}
              <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-4">
                <FractionFieldEditor
                  label={ui.fractionA}
                  whole={aWhole}
                  numerator={aNum}
                  denominator={aDen}
                  showMixed={showMixedInput}
                  onChangeWhole={setAWhole}
                  onChangeNumerator={setANum}
                  onChangeDenominator={setADen}
                  wholePlaceholder={ui.wholePh}
                  numPlaceholder={ui.numPh}
                  denPlaceholder={ui.denPh}
                />

                <div className="flex flex-col items-center gap-2">
                  <div className="grid grid-cols-4 md:grid-cols-2 gap-1.5">
                    {(['add', 'subtract', 'multiply', 'divide'] as FractionOp[]).map(k => {
                      const Meta = OP_META[k]
                      const Icon = Meta.icon
                      const active = op === k
                      return (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setOp(k)}
                          title={ui.opLabels[k]}
                          aria-label={ui.opLabels[k]}
                          className={`w-11 h-11 rounded-xl border flex items-center justify-center transition-colors ${
                            active
                              ? 'bg-brand-600 border-brand-600 text-white shadow-sm'
                              : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:border-brand-400'
                          }`}
                        >
                          <Icon className="w-5 h-5" />
                        </button>
                      )
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={handleSwap}
                    className="btn-ghost btn-sm inline-flex items-center gap-1 text-xs"
                  >
                    <ArrowLeftRight className="w-3 h-3" />
                    <span>{ui.swap}</span>
                  </button>
                </div>

                <FractionFieldEditor
                  label={ui.fractionB}
                  whole={bWhole}
                  numerator={bNum}
                  denominator={bDen}
                  showMixed={showMixedInput}
                  onChangeWhole={setBWhole}
                  onChangeNumerator={setBNum}
                  onChangeDenominator={setBDen}
                  wholePlaceholder={ui.wholePh}
                  numPlaceholder={ui.numPh}
                  denPlaceholder={ui.denPh}
                />
              </div>
            </div>

            {/* Result & Steps */}
            {arithmeticOutcome.ok ? (
              <>
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                        {ui.resultTitle}
                      </h2>
                      <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                        {arithmeticOutcome.data.inputA.originalRaw} {OP_META[op].symbol}{' '}
                        {arithmeticOutcome.data.inputB.originalRaw}
                      </span>
                    </div>
                    <CopyButton
                      text={
                        arithmeticOutcome.data.mixed.whole !== 0n &&
                        arithmeticOutcome.data.mixed.numerator !== 0n
                          ? `${arithmeticOutcome.data.formattedResult} (${formatMixedForLang(arithmeticOutcome.data.mixed, language)}, ${arithmeticOutcome.data.conversion.decimal}, ${arithmeticOutcome.data.conversion.percent}%)`
                          : arithmeticOutcome.data.formattedResult
                      }
                      label={ui.copyResult}
                    />
                  </div>

                  <FractionVisualResult
                    result={arithmeticOutcome.data.result}
                    mixed={arithmeticOutcome.data.mixed}
                    lang={language}
                  />

                  {renderSummaryCards(
                    arithmeticOutcome.data.formattedResult,
                    arithmeticOutcome.data.mixed,
                    arithmeticOutcome.data.conversion.decimal,
                    arithmeticOutcome.data.conversion.isExact,
                    arithmeticOutcome.data.conversion.repeating,
                    arithmeticOutcome.data.conversion.percent,
                    arithmeticOutcome.data.conversion.isPercentExact,
                    arithmeticOutcome.data.gcd.toString(),
                    arithmeticOutcome.data.lcd?.toString()
                  )}
                </div>

                {renderSteps(
                  arithmeticOutcome.data.steps,
                  `${arithmeticOutcome.data.inputA.originalRaw} ${OP_META[op].symbol} ${arithmeticOutcome.data.inputB.originalRaw}`,
                  arithmeticOutcome.data.formattedResult
                )}
              </>
            ) : (
              renderError((arithmeticOutcome as { error: FractionErrorCode }).error)
            )}
          </div>
        )}

        {/* TAB 2: Simplify & Mixed <-> Improper */}
        {activeTab === 'simplify' && (
          <div className="flex flex-col gap-5">
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex gap-1 p-1 rounded-lg bg-gray-100 dark:bg-gray-800">
                  {(['reduce', 'mixedToImproper'] as SimplifyMode[]).map(m => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        setSimplifyMode(m)
                        if (m === 'reduce') {
                          setSNum('6')
                          setSDen('8')
                        } else {
                          setSWhole('2')
                          setSNum('1')
                          setSDen('3')
                        }
                      }}
                      className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                        simplifyMode === m
                          ? 'bg-white dark:bg-gray-900 text-brand-600 dark:text-brand-400 shadow-sm'
                          : 'text-gray-600 dark:text-gray-400'
                      }`}
                    >
                      {ui.simplifyModes[m]}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-gray-500 dark:text-gray-400 mr-1">{ui.examples}:</span>
                  {simplifyMode === 'reduce'
                    ? [
                        { label: '6/8', n: '6', d: '8' },
                        { label: '7/3', n: '7', d: '3' },
                        { label: '18/12', n: '18', d: '12' },
                        { label: '−7/3', n: '-7', d: '3' },
                        { label: '24/36', n: '24', d: '36' },
                      ].map(ex => (
                        <button
                          key={ex.label}
                          type="button"
                          onClick={() => {
                            setSNum(ex.n)
                            setSDen(ex.d)
                          }}
                          className="px-2.5 py-1 rounded-lg text-xs font-mono border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 hover:border-brand-400 text-gray-700 dark:text-gray-300"
                        >
                          {ex.label}
                        </button>
                      ))
                    : [
                        { label: language === 'zh-CN' ? '2又1/3' : '2 1/3', w: '2', n: '1', d: '3' },
                        { label: language === 'zh-CN' ? '3又3/4' : '3 3/4', w: '3', n: '3', d: '4' },
                        { label: language === 'zh-CN' ? '−2又1/3' : '−2 1/3', w: '-2', n: '1', d: '3' },
                        { label: language === 'zh-CN' ? '1又2/4' : '1 2/4', w: '1', n: '2', d: '4' },
                      ].map(ex => (
                        <button
                          key={ex.label}
                          type="button"
                          onClick={() => {
                            setSWhole(ex.w)
                            setSNum(ex.n)
                            setSDen(ex.d)
                          }}
                          className="px-2.5 py-1 rounded-lg text-xs font-mono border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 hover:border-brand-400 text-gray-700 dark:text-gray-300"
                        >
                          {ex.label}
                        </button>
                      ))}
                </div>
              </div>

              <div className="max-w-sm">
                <FractionFieldEditor
                  label={simplifyMode === 'reduce' ? ui.inputFraction : ui.cards.mixed}
                  whole={sWhole}
                  numerator={sNum}
                  denominator={sDen}
                  showMixed={simplifyMode === 'mixedToImproper'}
                  onChangeWhole={setSWhole}
                  onChangeNumerator={setSNum}
                  onChangeDenominator={setSDen}
                  wholePlaceholder={ui.wholePh}
                  numPlaceholder={ui.numPh}
                  denPlaceholder={ui.denPh}
                />
              </div>
            </div>

            {simplifyOutcome.ok ? (
              <>
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                      {ui.resultTitle}
                    </h2>
                    <CopyButton
                      text={`${simplifyOutcome.data.formattedResult} (${formatMixedForLang(simplifyOutcome.data.mixed, language)})`}
                      label={ui.copyResult}
                    />
                  </div>
                  <FractionVisualResult
                    result={simplifyOutcome.data.result}
                    mixed={simplifyOutcome.data.mixed}
                    lang={language}
                  />
                  {renderSummaryCards(
                    simplifyOutcome.data.formattedResult,
                    simplifyOutcome.data.mixed,
                    simplifyOutcome.data.conversion.decimal,
                    simplifyOutcome.data.conversion.isExact,
                    simplifyOutcome.data.conversion.repeating,
                    simplifyOutcome.data.conversion.percent,
                    simplifyOutcome.data.conversion.isPercentExact,
                    simplifyOutcome.data.gcd.toString()
                  )}
                </div>
                {renderSteps(
                  simplifyOutcome.data.steps,
                  simplifyMode === 'reduce'
                    ? formatFraction(simplifyOutcome.data.result) === `${sNum.trim()}/${sDen.trim()}`
                      ? `${sNum.trim()}/${sDen.trim()}`
                      : `${sNum.trim()}/${sDen.trim()}`
                    : `${sWhole.trim()} ${sNum.trim()}/${sDen.trim()}`,
                  simplifyOutcome.data.formattedResult
                )}
              </>
            ) : (
              renderError((simplifyOutcome as { error: FractionErrorCode }).error)
            )}
          </div>
        )}

        {/* TAB 3: Decimal <-> Fraction */}
        {activeTab === 'decimal' && (
          <div className="flex flex-col gap-5">
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex gap-1 p-1 rounded-lg bg-gray-100 dark:bg-gray-800">
                  {(['toFraction', 'toDecimal'] as DecimalMode[]).map(m => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setDecimalMode(m)}
                      className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                        decimalMode === m
                          ? 'bg-white dark:bg-gray-900 text-brand-600 dark:text-brand-400 shadow-sm'
                          : 'text-gray-600 dark:text-gray-400'
                      }`}
                    >
                      {ui.decimalModes[m]}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-gray-500 dark:text-gray-400 mr-1">{ui.examples}:</span>
                  {decimalMode === 'toFraction'
                    ? ['0.75', '0.125', '0.5', '2.5', '-1.25', '0.04'].map(ex => (
                        <button
                          key={ex}
                          type="button"
                          onClick={() => setDecInput(ex)}
                          className="px-2.5 py-1 rounded-lg text-xs font-mono border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 hover:border-brand-400 text-gray-700 dark:text-gray-300"
                        >
                          {ex}
                        </button>
                      ))
                    : [
                        { label: '1/3', n: '1', d: '3' },
                        { label: '5/6', n: '5', d: '6' },
                        { label: '3/8', n: '3', d: '8' },
                        { label: '7/4', n: '7', d: '4' },
                        { label: '1/7', n: '1', d: '7' },
                      ].map(ex => (
                        <button
                          key={ex.label}
                          type="button"
                          onClick={() => {
                            setDFNum(ex.n)
                            setDFDen(ex.d)
                          }}
                          className="px-2.5 py-1 rounded-lg text-xs font-mono border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 hover:border-brand-400 text-gray-700 dark:text-gray-300"
                        >
                          {ex.label}
                        </button>
                      ))}
                </div>
              </div>

              {decimalMode === 'toFraction' ? (
                <div className="max-w-sm">
                  <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">
                    {ui.inputDecimal}
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={decInput}
                    onChange={e => setDecInput(e.target.value)}
                    placeholder="0.75"
                    className="w-full h-12 px-4 text-lg font-mono rounded-xl border border-gray-300 dark:border-gray-600 bg-gray-50/70 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
              ) : (
                <div className="max-w-sm">
                  <FractionFieldEditor
                    label={ui.inputFraction}
                    whole=""
                    numerator={dfNum}
                    denominator={dfDen}
                    showMixed={false}
                    onChangeWhole={() => {}}
                    onChangeNumerator={setDFNum}
                    onChangeDenominator={setDFDen}
                    wholePlaceholder={ui.wholePh}
                    numPlaceholder={ui.numPh}
                    denPlaceholder={ui.denPh}
                  />
                </div>
              )}
            </div>

            {decimalOutcome.ok ? (
              <>
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                      {ui.resultTitle}
                    </h2>
                    <CopyButton
                      text={
                        decimalMode === 'toFraction'
                          ? decimalOutcome.data.formattedResult
                          : decimalOutcome.data.conversion.decimal
                      }
                      label={ui.copyResult}
                    />
                  </div>
                  {decimalMode === 'toFraction' ? (
                    <FractionVisualResult
                      result={decimalOutcome.data.result}
                      mixed={decimalOutcome.data.mixed}
                      lang={language}
                    />
                  ) : (
                    <div className="flex flex-wrap items-baseline gap-3">
                      <span className="text-3xl font-bold font-mono tabular-nums text-brand-600 dark:text-brand-400">
                        {decimalOutcome.data.conversion.decimal}
                      </span>
                      {decimalOutcome.data.conversion.repeating && (
                        <span className="text-sm font-mono text-gray-500 dark:text-gray-400">
                          {ui.cards.repeating}: {decimalOutcome.data.conversion.repeating}
                        </span>
                      )}
                    </div>
                  )}
                  {renderSummaryCards(
                    decimalOutcome.data.formattedResult,
                    decimalOutcome.data.mixed,
                    decimalOutcome.data.conversion.decimal,
                    decimalOutcome.data.conversion.isExact,
                    decimalOutcome.data.conversion.repeating,
                    decimalOutcome.data.conversion.percent,
                    decimalOutcome.data.conversion.isPercentExact,
                    decimalOutcome.data.gcd.toString()
                  )}
                </div>
                {renderSteps(
                  decimalOutcome.data.steps,
                  decimalMode === 'toFraction' ? decInput.trim() : `${dfNum.trim()}/${dfDen.trim()}`,
                  decimalMode === 'toFraction'
                    ? decimalOutcome.data.formattedResult
                    : decimalOutcome.data.conversion.decimal
                )}
              </>
            ) : (
              renderError((decimalOutcome as { error: FractionErrorCode }).error)
            )}
          </div>
        )}

        {/* TAB 4: Percent <-> Fraction */}
        {activeTab === 'percent' && (
          <div className="flex flex-col gap-5">
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex gap-1 p-1 rounded-lg bg-gray-100 dark:bg-gray-800">
                  {(['toFraction', 'toPercent'] as PercentMode[]).map(m => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPercentMode(m)}
                      className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                        percentMode === m
                          ? 'bg-white dark:bg-gray-900 text-brand-600 dark:text-brand-400 shadow-sm'
                          : 'text-gray-600 dark:text-gray-400'
                      }`}
                    >
                      {ui.percentModes[m]}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-gray-500 dark:text-gray-400 mr-1">{ui.examples}:</span>
                  {percentMode === 'toFraction'
                    ? ['25%', '50%', '75%', '12.5%', '150%', '0.5%'].map(ex => (
                        <button
                          key={ex}
                          type="button"
                          onClick={() => setPctInput(ex)}
                          className="px-2.5 py-1 rounded-lg text-xs font-mono border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 hover:border-brand-400 text-gray-700 dark:text-gray-300"
                        >
                          {ex}
                        </button>
                      ))
                    : [
                        { label: '1/2', n: '1', d: '2' },
                        { label: '3/8', n: '3', d: '8' },
                        { label: '5/6', n: '5', d: '6' },
                        { label: '7/4', n: '7', d: '4' },
                        { label: '2/5', n: '2', d: '5' },
                      ].map(ex => (
                        <button
                          key={ex.label}
                          type="button"
                          onClick={() => {
                            setPFNum(ex.n)
                            setPFDen(ex.d)
                          }}
                          className="px-2.5 py-1 rounded-lg text-xs font-mono border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 hover:border-brand-400 text-gray-700 dark:text-gray-300"
                        >
                          {ex.label}
                        </button>
                      ))}
                </div>
              </div>

              {percentMode === 'toFraction' ? (
                <div className="max-w-sm">
                  <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">
                    {ui.inputPercent}
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={pctInput}
                      onChange={e => setPctInput(e.target.value)}
                      placeholder="75%"
                      className="w-full h-12 px-4 text-lg font-mono rounded-xl border border-gray-300 dark:border-gray-600 bg-gray-50/70 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                </div>
              ) : (
                <div className="max-w-sm">
                  <FractionFieldEditor
                    label={ui.inputFraction}
                    whole=""
                    numerator={pfNum}
                    denominator={pfDen}
                    showMixed={false}
                    onChangeWhole={() => {}}
                    onChangeNumerator={setPFNum}
                    onChangeDenominator={setPFDen}
                    wholePlaceholder={ui.wholePh}
                    numPlaceholder={ui.numPh}
                    denPlaceholder={ui.denPh}
                  />
                </div>
              )}
            </div>

            {percentOutcome.ok ? (
              <>
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5 flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                      {ui.resultTitle}
                    </h2>
                    <CopyButton
                      text={
                        percentMode === 'toFraction'
                          ? percentOutcome.data.formattedResult
                          : `${percentOutcome.data.conversion.percent}%`
                      }
                      label={ui.copyResult}
                    />
                  </div>
                  {percentMode === 'toFraction' ? (
                    <FractionVisualResult
                      result={percentOutcome.data.result}
                      mixed={percentOutcome.data.mixed}
                      lang={language}
                    />
                  ) : (
                    <div className="flex flex-wrap items-baseline gap-3">
                      <span className="text-3xl font-bold font-mono tabular-nums text-brand-600 dark:text-brand-400">
                        {percentOutcome.data.conversion.percent}%
                      </span>
                      <span className="text-sm font-mono text-gray-500 dark:text-gray-400">
                        ({percentOutcome.data.conversion.decimal})
                      </span>
                    </div>
                  )}
                  {renderSummaryCards(
                    percentOutcome.data.formattedResult,
                    percentOutcome.data.mixed,
                    percentOutcome.data.conversion.decimal,
                    percentOutcome.data.conversion.isExact,
                    percentOutcome.data.conversion.repeating,
                    percentOutcome.data.conversion.percent,
                    percentOutcome.data.conversion.isPercentExact,
                    percentOutcome.data.gcd.toString()
                  )}
                </div>
                {renderSteps(
                  percentOutcome.data.steps,
                  percentMode === 'toFraction' ? pctInput.trim() : `${pfNum.trim()}/${pfDen.trim()}`,
                  percentMode === 'toFraction'
                    ? percentOutcome.data.formattedResult
                    : `${percentOutcome.data.conversion.percent}%`
                )}
              </>
            ) : (
              renderError((percentOutcome as { error: FractionErrorCode }).error)
            )}
          </div>
        )}

        {/* Reference Notes */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/50 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
              {ui.tipsTitle}
            </h3>
            <span className="text-xs text-gray-500 dark:text-gray-400">{ui.localNote}</span>
          </div>
          <ul className="space-y-1.5 text-xs text-gray-600 dark:text-gray-400 list-disc list-inside">
            {ui.tips.map((tip, i) => (
              <li key={i}>{tip}</li>
            ))}
          </ul>
        </div>
      </div>
    </ToolPage>
  )
}
