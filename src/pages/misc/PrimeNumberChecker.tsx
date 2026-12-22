import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  MAX_CHECK_VALUE,
  MAX_DIVISOR_LIST_COUNT,
  MAX_RANGE_SPAN,
  MAX_RANGE_VALUE,
  checkPrimeNumber,
  formatBigInt,
  listPrimesInRange,
  type PrimeErrorCode,
} from '../../lib/primeNumberChecker'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Hash,
  Info,
  ListOrdered,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react'

type ActiveTab = 'single' | 'range'
type CopySeparator = 'comma' | 'newline'

const PAGE_SIZE = 200

const SINGLE_EXAMPLES = [
  '2',
  '3',
  '91',
  '97',
  '360',
  '561',
  '7919',
  '1000003',
  '999999999989',
  '1',
  '0',
  '-7',
]

const RANGE_EXAMPLES: Array<{ start: string; end: string }> = [
  { start: '1', end: '100' },
  { start: '1', end: '1000' },
  { start: '100', end: '500' },
  { start: '1000', end: '2000' },
  { start: '1000000', end: '1000500' },
]

interface UiText {
  tabSingle: string
  tabRange: string
  singleLabel: string
  singlePlaceholder: string
  singleLimitNote: string
  quickExamples: string
  reset: string
  copySummary: string
  copyList: string
  primeBadge: string
  compositeBadge: string
  notPrimeBadge: string
  primeHeadline: (n: string) => string
  compositeHeadline: (n: string) => string
  unitHeadline: string
  zeroHeadline: string
  negativeHeadline: (n: string) => string
  primeExplain: string
  compositeExplain: (count: number, smallest: string) => string
  unitExplain: string
  zeroExplain: string
  negativeExplain: string
  factorizationTitle: string
  superscriptForm: string
  asciiForm: string
  expandedForm: string
  factorTablePrime: string
  factorTableExp: string
  factorTablePower: string
  divisorStatsTitle: string
  divisorCountLabel: string
  divisorSumLabel: string
  allDivisorsLabel: string
  divisorsOmittedNote: (max: number) => string
  neighborsTitle: string
  prevPrimeLabel: string
  nextPrimeLabel: string
  noPrevPrime: string
  nextPrimeExceeded: string
  clickToInspect: string
  rangeStartLabel: string
  rangeEndLabel: string
  rangeLimitNote: string
  rangeClampedNote: (origStart: string) => string
  rangeNoPrimesNote: string
  rangeCountLabel: string
  rangeDensityLabel: string
  rangeSumLabel: string
  rangeMinMaxLabel: string
  rangeSeparatorLabel: string
  sepComma: string
  sepNewline: string
  rangeListTitle: string
  rangePageInfo: (shownStart: number, shownEnd: number, total: number) => string
  prevPage: string
  nextPage: string
  guideTitle: string
  guideItems: string[]
  errors: Record<PrimeErrorCode, string>
  summaryLabels: {
    number: string
    status: string
    factorization: string
    divisorCount: string
    divisorSum: string
    prevPrime: string
    nextPrime: string
    none: string
    outOfRange: string
  }
}

const UI_TEXT: Record<'zh-CN' | 'en-US' | 'ja-JP', UiText> = {
  'zh-CN': {
    tabSingle: '单数检测与质因数分解',
    tabRange: '区间质数列表',
    singleLabel: '输入整数（支持逗号或下划线分隔）',
    singlePlaceholder: '例如：360、7919、999999999989 或 -7',
    singleLimitNote: `支持范围：−10¹⁸ 至 10¹⁸（±${formatBigInt(MAX_CHECK_VALUE)}），采用确定性 Miller-Rabin 与 Brent Pollard's Rho 算法，纯本地计算。`,
    quickExamples: '快捷示例',
    reset: '重置',
    copySummary: '复制结果',
    copyList: '复制全部质数',
    primeBadge: '质数（素数）',
    compositeBadge: '合数',
    notPrimeBadge: '非质数',
    primeHeadline: (n) => `${n} 是质数`,
    compositeHeadline: (n) => `${n} 是合数（非质数）`,
    unitHeadline: '1 既不是质数也不是合数',
    zeroHeadline: '0 既不是质数也不是合数',
    negativeHeadline: (n) => `${n} 是负数，不是质数`,
    primeExplain: '它大于 1，且正因数只有 1 和它本身。',
    compositeExplain: (count, smallest) => `它可分解为 ${count} 个质因数（含重数），最小质因数是 ${smallest}。`,
    unitExplain: '按算术基本定理，质数要求恰好有两个不同的正因数；1 只有一个正因数（1），因此被排除。',
    zeroExplain: '0 可以被任意非零整数整除，有无穷多个因数，因此既不是质数也不是合数。',
    negativeExplain: '质数仅定义在大于 1 的正整数范围内，负数不属于质数。',
    factorizationTitle: '质因数分解',
    superscriptForm: '指数形式',
    asciiForm: '文本形式 (^)',
    expandedForm: '展开乘积',
    factorTablePrime: '质因数 (p)',
    factorTableExp: '指数 (e)',
    factorTablePower: '幂次值 (p^e)',
    divisorStatsTitle: '正因数统计',
    divisorCountLabel: '正因数个数 d(n)',
    divisorSumLabel: '正因数之和 σ(n)',
    allDivisorsLabel: '全部正因数',
    divisorsOmittedNote: (max) => `因数总数超过 ${max} 个，已省略完整因数列表以避免页面卡顿。`,
    neighborsTitle: '相邻质数',
    prevPrimeLabel: '上一个质数',
    nextPrimeLabel: '下一个质数',
    noPrevPrime: '不存在（最小质数为 2）',
    nextPrimeExceeded: `超出检测上限 10¹⁸`,
    clickToInspect: '点击可切换检测该数',
    rangeStartLabel: '起始整数',
    rangeEndLabel: '结束整数',
    rangeLimitNote: `区间上限：端点绝对值 ≤ 10¹²（${formatBigInt(MAX_RANGE_VALUE)}），单次跨度 ≤ ${formatBigInt(BigInt(MAX_RANGE_SPAN))}，采用分段埃拉托斯特尼筛法防卡死。`,
    rangeClampedNote: (origStart) => `质数为 ≥ 2 的整数，已自动从 2 开始统计（原输入起始值为 ${origStart}）。`,
    rangeNoPrimesNote: '该区间内没有质数。',
    rangeCountLabel: '质数个数 π',
    rangeDensityLabel: '质数占比',
    rangeSumLabel: '质数总和',
    rangeMinMaxLabel: '最小 / 最大质数',
    rangeSeparatorLabel: '复制分隔符',
    sepComma: '逗号',
    sepNewline: '换行',
    rangeListTitle: '区间质数明细（点击任意质数查看详情）',
    rangePageInfo: (s, e, total) => `第 ${s}–${e} 个，共 ${total} 个`,
    prevPage: '上一页',
    nextPage: '下一页',
    guideTitle: '说明与算法',
    guideItems: [
      '质数（素数）是指大于 1 且只能被 1 和自身整除的正整数；2 是唯一的偶质数。',
      '0、1 与负数均不是质数。例如 561 = 3 × 11 × 17 是著名的卡迈克尔数（伪质数），在本工具中会被精确识别为合数。',
      '单数检测使用 12 组确定性基底的 Miller-Rabin 算法，对所有 n < 3.317 × 10²⁴（远大于上限 10¹⁸）在数学上 100% 精确无误判。',
      '大数质因数分解结合小素数试除与 Brent 改进版 Pollard\'s Rho 算法；区间筛选使用分段埃拉托斯特尼筛法，全程零网络请求、零本地存储。',
    ],
    errors: {
      empty: '请输入一个整数。',
      decimal: '请输入整数，不支持小数。',
      scientific: '请直接输入完整整数，暂不支持科学计数法（如 1e5）。',
      invalid: '输入格式无效，仅支持整数及可选正负号、逗号或下划线分隔符。',
      tooLarge: `超出单数检测上限：绝对值不能超过 ${formatBigInt(MAX_CHECK_VALUE)}（10¹⁸）。`,
      rangeReversed: '起始值不能大于结束值，请交换或调整区间。',
      rangeTooLarge: `区间端点超出上限：绝对值不能超过 ${formatBigInt(MAX_RANGE_VALUE)}（10¹²）。`,
      rangeSpanExceeded: `区间跨度过大：结束值减起始值不能超过 ${formatBigInt(BigInt(MAX_RANGE_SPAN))}，以防止页面卡顿。`,
    },
    summaryLabels: {
      number: '数字',
      status: '判定',
      factorization: '质因数分解',
      divisorCount: '正因数个数',
      divisorSum: '正因数之和',
      prevPrime: '上一个质数',
      nextPrime: '下一个质数',
      none: '无',
      outOfRange: '超出上限 10¹⁸',
    },
  },
  'en-US': {
    tabSingle: 'Check & Factorize',
    tabRange: 'Primes in Range',
    singleLabel: 'Enter an integer (commas or underscores allowed)',
    singlePlaceholder: 'e.g., 360, 7919, 999999999989, or -7',
    singleLimitNote: `Supported range: −10¹⁸ to 10¹⁸ (±${formatBigInt(MAX_CHECK_VALUE)}). Uses deterministic Miller-Rabin & Brent's Pollard's Rho, 100% local.`,
    quickExamples: 'Examples',
    reset: 'Reset',
    copySummary: 'Copy Summary',
    copyList: 'Copy All Primes',
    primeBadge: 'Prime',
    compositeBadge: 'Composite',
    notPrimeBadge: 'Not Prime',
    primeHeadline: (n) => `${n} is a prime number`,
    compositeHeadline: (n) => `${n} is composite (not prime)`,
    unitHeadline: '1 is neither prime nor composite',
    zeroHeadline: '0 is neither prime nor composite',
    negativeHeadline: (n) => `${n} is negative and not prime`,
    primeExplain: 'It is greater than 1 and has exactly two positive divisors: 1 and itself.',
    compositeExplain: (count, smallest) => `It factors into ${count} prime factor${count > 1 ? 's' : ''} (with multiplicity). Smallest prime factor: ${smallest}.`,
    unitExplain: 'A prime number must have exactly two distinct positive divisors. The number 1 has only one divisor (1).',
    zeroExplain: 'Zero is divisible by every non-zero integer and has infinitely many divisors, so it is neither prime nor composite.',
    negativeExplain: 'Prime numbers are defined strictly for positive integers greater than 1.',
    factorizationTitle: 'Prime Factorization',
    superscriptForm: 'Exponential form',
    asciiForm: 'Plain text (^)',
    expandedForm: 'Expanded product',
    factorTablePrime: 'Prime (p)',
    factorTableExp: 'Exponent (e)',
    factorTablePower: 'Power (p^e)',
    divisorStatsTitle: 'Divisor Summary',
    divisorCountLabel: 'Positive divisors d(n)',
    divisorSumLabel: 'Sum of divisors σ(n)',
    allDivisorsLabel: 'All positive divisors',
    divisorsOmittedNote: (max) => `Divisor list omitted because d(n) exceeds ${max}.`,
    neighborsTitle: 'Neighboring Primes',
    prevPrimeLabel: 'Previous prime',
    nextPrimeLabel: 'Next prime',
    noPrevPrime: 'None (smallest prime is 2)',
    nextPrimeExceeded: 'Exceeds 10¹⁸ limit',
    clickToInspect: 'Click to inspect this number',
    rangeStartLabel: 'Start integer',
    rangeEndLabel: 'End integer',
    rangeLimitNote: `Range limit: |endpoint| ≤ 10¹² (${formatBigInt(MAX_RANGE_VALUE)}), span ≤ ${formatBigInt(BigInt(MAX_RANGE_SPAN))}. Uses Segmented Sieve of Eratosthenes.`,
    rangeClampedNote: (origStart) => `Primes are integers ≥ 2; automatically scanning from 2 (original start: ${origStart}).`,
    rangeNoPrimesNote: 'No prime numbers exist in this interval.',
    rangeCountLabel: 'Prime count π',
    rangeDensityLabel: 'Prime density',
    rangeSumLabel: 'Sum of primes',
    rangeMinMaxLabel: 'Smallest / Largest',
    rangeSeparatorLabel: 'Copy separator',
    sepComma: 'Comma',
    sepNewline: 'Newline',
    rangeListTitle: 'Prime Numbers (click any value to inspect)',
    rangePageInfo: (s, e, total) => `Showing ${s}–${e} of ${total}`,
    prevPage: 'Previous',
    nextPage: 'Next',
    guideTitle: 'Notes & Algorithms',
    guideItems: [
      'A prime number is an integer greater than 1 divisible only by 1 and itself; 2 is the only even prime.',
      '0, 1, and negative integers are not prime. Carmichael numbers like 561 = 3 × 11 × 17 are accurately detected as composite.',
      'Primality testing uses deterministic Miller-Rabin with 12 proven bases, exact for all n < 3.317 × 10²⁴ (well above the 10¹⁸ cap).',
      'Factorization combines trial division with Brent\'s Pollard\'s Rho; range listing uses a segmented sieve. Zero network requests, zero persistence.',
    ],
    errors: {
      empty: 'Please enter an integer.',
      decimal: 'Decimals are not allowed. Please enter a whole integer.',
      scientific: 'Scientific notation (e.g., 1e5) is not supported. Enter all digits.',
      invalid: 'Invalid input. Only digits, optional leading +/-, commas, or underscores are allowed.',
      tooLarge: `Value exceeds the ±${formatBigInt(MAX_CHECK_VALUE)} (10¹⁸) limit.`,
      rangeReversed: 'Start value must be less than or equal to end value.',
      rangeTooLarge: `Endpoints must stay within ±${formatBigInt(MAX_RANGE_VALUE)} (10¹²).`,
      rangeSpanExceeded: `Interval span cannot exceed ${formatBigInt(BigInt(MAX_RANGE_SPAN))} to keep the browser responsive.`,
    },
    summaryLabels: {
      number: 'Number',
      status: 'Status',
      factorization: 'Prime Factorization',
      divisorCount: 'Divisor Count',
      divisorSum: 'Sum of Divisors',
      prevPrime: 'Previous Prime',
      nextPrime: 'Next Prime',
      none: 'None',
      outOfRange: 'Exceeds 10¹⁸',
    },
  },
  'ja-JP': {
    tabSingle: '素数判定・素因数分解',
    tabRange: '区間内の素数一覧',
    singleLabel: '整数を入力（カンマ・アンダースコア区切り可）',
    singlePlaceholder: '例：360、7919、999999999989、-7',
    singleLimitNote: `対応範囲：−10¹⁸ 〜 10¹⁸（±${formatBigInt(MAX_CHECK_VALUE)}）。確定的ミラー・ラビン法と Brent 版 Pollard's Rho を使用（完全ローカル計算）。`,
    quickExamples: '入力例',
    reset: 'リセット',
    copySummary: '結果をコピー',
    copyList: '全素数をコピー',
    primeBadge: '素数',
    compositeBadge: '合成数',
    notPrimeBadge: '非素数',
    primeHeadline: (n) => `${n} は素数です`,
    compositeHeadline: (n) => `${n} は合成数です（素数ではありません）`,
    unitHeadline: '1 は素数でも合成数でもありません',
    zeroHeadline: '0 は素数でも合成数でもありません',
    negativeHeadline: (n) => `${n} は負の整数のため素数ではありません`,
    primeExplain: '1 より大きく、正の約数は 1 と自分自身の 2 つだけです。',
    compositeExplain: (count, smallest) => `重複を含めて ${count} 個の素因数に分解できます。最小の素因数は ${smallest} です。`,
    unitExplain: '素数は「ちょうど 2 個の異なる正の約数を持つ整数」と定義されます。1 の正の約数は 1 のみです。',
    zeroExplain: '0 は 0 以外のすべての整数で割り切れるため、素数でも合成数でもありません。',
    negativeExplain: '素数は 1 より大きい正の整数に対してのみ定義されます。',
    factorizationTitle: '素因数分解',
    superscriptForm: '指数表記',
    asciiForm: 'テキスト表記 (^)',
    expandedForm: '展開した積',
    factorTablePrime: '素因数 (p)',
    factorTableExp: '指数 (e)',
    factorTablePower: 'べき乗値 (p^e)',
    divisorStatsTitle: '約数の情報',
    divisorCountLabel: '正の約数の個数 d(n)',
    divisorSumLabel: '正の約数の総和 σ(n)',
    allDivisorsLabel: 'すべての正の約数',
    divisorsOmittedNote: (max) => `約数の個数が ${max} 個を超えるため、一覧表示を省略しています。`,
    neighborsTitle: '前後の素数',
    prevPrimeLabel: '前の素数',
    nextPrimeLabel: '次の素数',
    noPrevPrime: 'なし（最小の素数は 2）',
    nextPrimeExceeded: '上限 10¹⁸ を超過',
    clickToInspect: 'クリックしてこの数を判定',
    rangeStartLabel: '開始整数',
    rangeEndLabel: '終了整数',
    rangeLimitNote: `上限：端点の絶対値 ≤ 10¹²（${formatBigInt(MAX_RANGE_VALUE)}）、区間幅 ≤ ${formatBigInt(BigInt(MAX_RANGE_SPAN))}。区間エラトステネスの篩を使用。`,
    rangeClampedNote: (origStart) => `素数は 2 以上の整数のため、2 から集計しています（元の開始値：${origStart}）。`,
    rangeNoPrimesNote: 'この区間には素数がありません。',
    rangeCountLabel: '素数の個数 π',
    rangeDensityLabel: '素数の割合',
    rangeSumLabel: '素数の合計',
    rangeMinMaxLabel: '最小 / 最大素数',
    rangeSeparatorLabel: 'コピー区切り',
    sepComma: 'カンマ',
    sepNewline: '改行',
    rangeListTitle: '素数一覧（クリックで詳細を表示）',
    rangePageInfo: (s, e, total) => `${total} 件中 ${s}–${e} 件を表示`,
    prevPage: '前へ',
    nextPage: '次へ',
    guideTitle: '解説とアルゴリズム',
    guideItems: [
      '素数とは 1 より大きく、1 と自分自身以外に正の約数を持たない整数です。2 は唯一の偶素数です。',
      '0、1、負の数は素数ではありません。カーマイケル数 561 = 3 × 11 × 17 のような擬素数も正確に合成数と判定します。',
      '素数判定には 12 個の確定的基底を用いたミラー・ラビン法を採用しており、n < 3.317 × 10²⁴（上限 10¹⁸ を大きく上回る範囲）で誤判定ゼロを保証します。',
      '素因数分解は試し割りと Brent 版 Pollard\'s Rho、区間検索は区間エラトステネスの篩で高速に実行します。通信や保存は一切行いません。',
    ],
    errors: {
      empty: '整数を入力してください。',
      decimal: '小数は入力できません。整数を入力してください。',
      scientific: '指数表記（例：1e5）には対応していません。すべての桁を入力してください。',
      invalid: '入力形式が無効です。数字、先頭の +/-、カンマ、アンダースコアのみ使用できます。',
      tooLarge: `上限超過：絶対値は ${formatBigInt(MAX_CHECK_VALUE)}（10¹⁸）以下にしてください。`,
      rangeReversed: '開始値は終了値以下にしてください。',
      rangeTooLarge: `端点の絶対値は ${formatBigInt(MAX_RANGE_VALUE)}（10¹²）以下にしてください。`,
      rangeSpanExceeded: `フリーズ防止のため、区間幅は ${formatBigInt(BigInt(MAX_RANGE_SPAN))} 以下にしてください。`,
    },
    summaryLabels: {
      number: '数値',
      status: '判定',
      factorization: '素因数分解',
      divisorCount: '約数の個数',
      divisorSum: '約数の総和',
      prevPrime: '前の素数',
      nextPrime: '次の素数',
      none: 'なし',
      outOfRange: '上限 10¹⁸ 超過',
    },
  },
}

function powBigInt(base: bigint, exp: number): bigint {
  let result = 1n
  for (let i = 0; i < exp; i += 1) {
    result *= base
  }
  return result
}

export default function PrimeNumberChecker() {
  const { language } = useI18n()
  const txt = UI_TEXT[language] ?? UI_TEXT['zh-CN']

  const [activeTab, setActiveTab] = useState<ActiveTab>('single')
  const [singleInput, setSingleInput] = useState('360')
  const [rangeStart, setRangeStart] = useState('1')
  const [rangeEnd, setRangeEnd] = useState('100')
  const [copySep, setCopySep] = useState<CopySeparator>('comma')
  const [page, setPage] = useState(0)

  const checkResult = useMemo(() => checkPrimeNumber(singleInput), [singleInput])
  const rangeResult = useMemo(
    () => listPrimesInRange(rangeStart, rangeEnd),
    [rangeStart, rangeEnd]
  )
  const singleError = 'error' in checkResult ? checkResult.error : null
  const rangeError = 'error' in rangeResult ? rangeResult.error : null

  const inspectNumber = (val: bigint) => {
    setSingleInput(val.toString())
    setActiveTab('single')
  }

  const handleResetSingle = () => {
    setSingleInput('360')
  }

  const handleResetRange = () => {
    setRangeStart('1')
    setRangeEnd('100')
    setPage(0)
  }

  const singleSummaryText = useMemo(() => {
    if (!checkResult.ok) return ''
    const L = txt.summaryLabels
    const statusText =
      checkResult.classification === 'prime'
        ? txt.primeBadge
        : checkResult.classification === 'composite'
          ? txt.compositeBadge
          : checkResult.classification === 'unit'
            ? txt.unitHeadline
            : checkResult.classification === 'zero'
              ? txt.zeroHeadline
              : txt.negativeHeadline(formatBigInt(checkResult.value))

    const lines = [
      `${L.number}: ${formatBigInt(checkResult.value)}`,
      `${L.status}: ${statusText}`,
    ]
    if (checkResult.value >= 2n) {
      lines.push(`${L.factorization}: ${checkResult.factorizationAscii}`)
      lines.push(`${L.divisorCount}: ${formatBigInt(checkResult.divisorCount)}`)
      lines.push(`${L.divisorSum}: ${formatBigInt(checkResult.divisorSum)}`)
    }
    lines.push(
      `${L.prevPrime}: ${checkResult.previousPrime !== null ? formatBigInt(checkResult.previousPrime) : L.none}`
    )
    lines.push(
      `${L.nextPrime}: ${
        checkResult.nextPrime !== null
          ? formatBigInt(checkResult.nextPrime)
          : checkResult.nextPrimeOutOfRange
            ? L.outOfRange
            : L.none
      }`
    )
    return lines.join('\n')
  }, [checkResult, txt])

  const rangeCopyText = useMemo(() => {
    if (!rangeResult.ok || rangeResult.primes.length === 0) return ''
    return rangeResult.primes
      .map((p) => p.toString())
      .join(copySep === 'comma' ? ', ' : '\n')
  }, [rangeResult, copySep])

  const pagedPrimes = useMemo(() => {
    if (!rangeResult.ok) return []
    const startIdx = page * PAGE_SIZE
    return rangeResult.primes.slice(startIdx, startIdx + PAGE_SIZE)
  }, [rangeResult, page])

  const totalPages = rangeResult.ok
    ? Math.max(1, Math.ceil(rangeResult.primes.length / PAGE_SIZE))
    : 1

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('single')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'single'
                ? 'bg-brand-600 text-white shadow-sm'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            <Hash className="w-4 h-4" />
            <span>{txt.tabSingle}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('range')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'range'
                ? 'bg-brand-600 text-white shadow-sm'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            <ListOrdered className="w-4 h-4" />
            <span>{txt.tabRange}</span>
          </button>
        </div>

        {/* Single number check & factorization */}
        {activeTab === 'single' && (
          <div className="space-y-5">
            <div className="card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="prime-single-input" className="label mb-0">
                  {txt.singleLabel}
                </label>
                <div className="flex items-center gap-2">
                  {checkResult.ok && (
                    <CopyButton text={singleSummaryText} label={txt.copySummary} />
                  )}
                  <button
                    type="button"
                    onClick={handleResetSingle}
                    className="btn-ghost btn-sm"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{txt.reset}</span>
                  </button>
                </div>
              </div>

              <input
                id="prime-single-input"
                type="text"
                inputMode="text"
                autoComplete="off"
                spellCheck={false}
                value={singleInput}
                onChange={(e) => setSingleInput(e.target.value)}
                placeholder={txt.singlePlaceholder}
                className="input-field font-mono text-lg sm:text-xl py-3"
              />

              <p className="text-xs text-gray-500 dark:text-gray-400">
                {txt.singleLimitNote}
              </p>

              {/* Quick examples */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 dark:text-gray-400">
                  <Sparkles className="w-3.5 h-3.5" />
                  {txt.quickExamples}:
                </span>
                {SINGLE_EXAMPLES.map((ex) => (
                  <button
                    key={ex}
                    type="button"
                    onClick={() => setSingleInput(ex)}
                    className={`px-2.5 py-1 rounded-md text-xs font-mono border transition-colors ${
                      singleInput.trim() === ex
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 text-gray-700 dark:text-gray-300 hover:border-brand-400'
                    }`}
                  >
                    {ex}
                  </button>
                ))}
              </div>
            </div>

            {/* Validation Error */}
            {singleError && (
              <div className="card p-5 border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30">
                <div className="flex items-start gap-3 text-red-700 dark:text-red-300">
                  <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
                  <p className="text-sm font-medium">{txt.errors[singleError]}</p>
                </div>
              </div>
            )}

            {/* Result */}
            {checkResult.ok && (
              <>
                {/* Verdict Card */}
                <div
                  className={`card p-5 border ${
                    checkResult.classification === 'prime'
                      ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30'
                      : checkResult.classification === 'composite'
                        ? 'border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30'
                        : 'border-blue-200 dark:border-blue-800 bg-blue-50/60 dark:bg-blue-950/25'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {checkResult.classification === 'prime' ? (
                      <CheckCircle2 className="w-7 h-7 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                    ) : checkResult.classification === 'composite' ? (
                      <XCircle className="w-7 h-7 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                    ) : (
                      <Info className="w-7 h-7 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`badge ${
                            checkResult.classification === 'prime'
                              ? 'bg-emerald-600 text-white'
                              : checkResult.classification === 'composite'
                                ? 'bg-amber-600 text-white'
                                : 'bg-blue-600 text-white'
                          }`}
                        >
                          {checkResult.classification === 'prime'
                            ? txt.primeBadge
                            : checkResult.classification === 'composite'
                              ? txt.compositeBadge
                              : txt.notPrimeBadge}
                        </span>
                        <h2 className="text-xl font-bold break-all">
                          {checkResult.classification === 'prime'
                            ? txt.primeHeadline(formatBigInt(checkResult.value))
                            : checkResult.classification === 'composite'
                              ? txt.compositeHeadline(formatBigInt(checkResult.value))
                              : checkResult.classification === 'unit'
                                ? txt.unitHeadline
                                : checkResult.classification === 'zero'
                                  ? txt.zeroHeadline
                                  : txt.negativeHeadline(formatBigInt(checkResult.value))}
                        </h2>
                      </div>
                      <p className="text-sm text-gray-700 dark:text-gray-300">
                        {checkResult.classification === 'prime'
                          ? txt.primeExplain
                          : checkResult.classification === 'composite'
                            ? txt.compositeExplain(
                                checkResult.expandedFactors.length,
                                formatBigInt(checkResult.factors[0].prime)
                              )
                            : checkResult.classification === 'unit'
                              ? txt.unitExplain
                              : checkResult.classification === 'zero'
                                ? txt.zeroExplain
                                : txt.negativeExplain}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Factorization Card (for n >= 2) */}
                {checkResult.value >= 2n && (
                  <div className="card p-5 space-y-5">
                    <h3 className="text-base font-semibold">{txt.factorizationTitle}</h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Superscript */}
                      <div className="rounded-lg border bg-gray-50 dark:bg-gray-800/50 p-4 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                            {txt.superscriptForm}
                          </span>
                          <CopyButton text={checkResult.factorizationUnicode} />
                        </div>
                        <div className="font-mono text-xl font-bold text-brand-700 dark:text-brand-300 break-all">
                          {formatBigInt(checkResult.value)} = {checkResult.factorizationUnicode}
                        </div>
                      </div>

                      {/* ASCII */}
                      <div className="rounded-lg border bg-gray-50 dark:bg-gray-800/50 p-4 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                            {txt.asciiForm}
                          </span>
                          <CopyButton text={checkResult.factorizationAscii} />
                        </div>
                        <div className="font-mono text-lg font-semibold break-all">
                          {checkResult.factorizationAscii}
                        </div>
                      </div>
                    </div>

                    {/* Expanded product */}
                    <div className="rounded-lg border bg-gray-50 dark:bg-gray-800/40 p-4 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                          {txt.expandedForm}
                        </span>
                        <CopyButton text={checkResult.factorizationExpanded} />
                      </div>
                      <div className="font-mono text-sm sm:text-base break-all">
                        {checkResult.factorizationExpanded}
                      </div>
                    </div>

                    {/* Factor table */}
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm border-collapse">
                        <thead>
                          <tr className="border-b text-left text-gray-500 dark:text-gray-400">
                            <th className="py-2 pr-4 font-medium">{txt.factorTablePrime}</th>
                            <th className="py-2 pr-4 font-medium">{txt.factorTableExp}</th>
                            <th className="py-2 font-medium">{txt.factorTablePower}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {checkResult.factors.map((f) => (
                            <tr key={f.prime.toString()} className="border-b last:border-b-0">
                              <td className="py-2 pr-4 font-mono">
                                <button
                                  type="button"
                                  onClick={() => inspectNumber(f.prime)}
                                  title={txt.clickToInspect}
                                  className="text-brand-600 dark:text-brand-400 hover:underline"
                                >
                                  {formatBigInt(f.prime)}
                                </button>
                              </td>
                              <td className="py-2 pr-4 font-mono">{f.exponent}</td>
                              <td className="py-2 font-mono">
                                {formatBigInt(powBigInt(f.prime, f.exponent))}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Divisor summary */}
                    <div className="border-t pt-4 space-y-3">
                      <h4 className="text-sm font-semibold">{txt.divisorStatsTitle}</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="rounded-lg border p-3 flex items-center justify-between">
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            {txt.divisorCountLabel}
                          </span>
                          <span className="font-mono font-bold text-base">
                            {formatBigInt(checkResult.divisorCount)}
                          </span>
                        </div>
                        <div className="rounded-lg border p-3 flex items-center justify-between gap-2">
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            {txt.divisorSumLabel}
                          </span>
                          <span className="font-mono font-bold text-base break-all text-right">
                            {formatBigInt(checkResult.divisorSum)}
                          </span>
                        </div>
                      </div>

                      {checkResult.divisors ? (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                              {txt.allDivisorsLabel} ({checkResult.divisors.length})
                            </span>
                            <CopyButton
                              text={checkResult.divisors.map((d) => d.toString()).join(', ')}
                            />
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {checkResult.divisors.map((d) => (
                              <span
                                key={d.toString()}
                                className="px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800 font-mono text-xs"
                              >
                                {formatBigInt(d)}
                              </span>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {txt.divisorsOmittedNote(MAX_DIVISOR_LIST_COUNT)}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Neighboring Primes */}
                <div className="card p-5 space-y-3">
                  <h3 className="text-base font-semibold">{txt.neighborsTitle}</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="rounded-lg border p-4 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400 mb-1">
                          <ArrowLeft className="w-3.5 h-3.5" />
                          <span>{txt.prevPrimeLabel}</span>
                        </div>
                        {checkResult.previousPrime !== null ? (
                          <button
                            type="button"
                            onClick={() => inspectNumber(checkResult.previousPrime!)}
                            title={txt.clickToInspect}
                            className="font-mono text-lg font-bold text-brand-600 dark:text-brand-400 hover:underline break-all text-left"
                          >
                            {formatBigInt(checkResult.previousPrime)}
                          </button>
                        ) : (
                          <span className="text-sm text-gray-500 dark:text-gray-400">
                            {txt.noPrevPrime}
                          </span>
                        )}
                      </div>
                      {checkResult.previousPrime !== null && (
                        <CopyButton text={checkResult.previousPrime.toString()} />
                      )}
                    </div>

                    <div className="rounded-lg border p-4 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400 mb-1">
                          <span>{txt.nextPrimeLabel}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </div>
                        {checkResult.nextPrime !== null ? (
                          <button
                            type="button"
                            onClick={() => inspectNumber(checkResult.nextPrime!)}
                            title={txt.clickToInspect}
                            className="font-mono text-lg font-bold text-brand-600 dark:text-brand-400 hover:underline break-all text-left"
                          >
                            {formatBigInt(checkResult.nextPrime)}
                          </button>
                        ) : (
                          <span className="text-sm text-gray-500 dark:text-gray-400">
                            {txt.nextPrimeExceeded}
                          </span>
                        )}
                      </div>
                      {checkResult.nextPrime !== null && (
                        <CopyButton text={checkResult.nextPrime.toString()} />
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* Range primes list */}
        {activeTab === 'range' && (
          <div className="space-y-5">
            <div className="card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  {txt.tabRange}
                </span>
                <button
                  type="button"
                  onClick={handleResetRange}
                  className="btn-ghost btn-sm"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{txt.reset}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="prime-range-start" className="label">
                    {txt.rangeStartLabel}
                  </label>
                  <input
                    id="prime-range-start"
                    type="text"
                    inputMode="text"
                    autoComplete="off"
                    spellCheck={false}
                    value={rangeStart}
                    onChange={(e) => {
                      setRangeStart(e.target.value)
                      setPage(0)
                    }}
                    className="input-field font-mono text-base"
                  />
                </div>
                <div>
                  <label htmlFor="prime-range-end" className="label">
                    {txt.rangeEndLabel}
                  </label>
                  <input
                    id="prime-range-end"
                    type="text"
                    inputMode="text"
                    autoComplete="off"
                    spellCheck={false}
                    value={rangeEnd}
                    onChange={(e) => {
                      setRangeEnd(e.target.value)
                      setPage(0)
                    }}
                    className="input-field font-mono text-base"
                  />
                </div>
              </div>

              <p className="text-xs text-gray-500 dark:text-gray-400">
                {txt.rangeLimitNote}
              </p>

              {/* Quick examples */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 dark:text-gray-400">
                  <Sparkles className="w-3.5 h-3.5" />
                  {txt.quickExamples}:
                </span>
                {RANGE_EXAMPLES.map((ex) => {
                  const active = rangeStart.trim() === ex.start && rangeEnd.trim() === ex.end
                  return (
                    <button
                      key={`${ex.start}-${ex.end}`}
                      type="button"
                      onClick={() => {
                        setRangeStart(ex.start)
                        setRangeEnd(ex.end)
                        setPage(0)
                      }}
                      className={`px-2.5 py-1 rounded-md text-xs font-mono border transition-colors ${
                        active
                          ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                          : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 text-gray-700 dark:text-gray-300 hover:border-brand-400'
                      }`}
                    >
                      {ex.start}–{ex.end}
                    </button>
                  )
                })}
              </div>
            </div>

            {rangeError && (
              <div className="card p-5 border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30">
                <div className="flex items-start gap-3 text-red-700 dark:text-red-300">
                  <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
                  <p className="text-sm font-medium">{txt.errors[rangeError]}</p>
                </div>
              </div>
            )}

            {rangeResult.ok && (
              <>
                {rangeResult.clampedToTwo && (
                  <div className="flex items-start gap-2 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50/60 dark:bg-blue-950/25 px-4 py-3 text-xs text-blue-800 dark:text-blue-300">
                    <Info className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>{txt.rangeClampedNote(formatBigInt(rangeResult.start))}</span>
                  </div>
                )}

                {/* Stats cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="card p-4">
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {txt.rangeCountLabel}
                    </div>
                    <div className="mt-1 font-mono text-2xl font-bold text-brand-600 dark:text-brand-400">
                      {formatBigInt(BigInt(rangeResult.count))}
                    </div>
                  </div>
                  <div className="card p-4">
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {txt.rangeDensityLabel}
                    </div>
                    <div className="mt-1 font-mono text-2xl font-bold">
                      {rangeResult.density.toFixed(2)}%
                    </div>
                  </div>
                  <div className="card p-4">
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {txt.rangeMinMaxLabel}
                    </div>
                    <div className="mt-1 font-mono text-sm sm:text-base font-bold break-all">
                      {rangeResult.minPrime !== null && rangeResult.maxPrime !== null
                        ? `${formatBigInt(rangeResult.minPrime)} / ${formatBigInt(rangeResult.maxPrime)}`
                        : '—'}
                    </div>
                  </div>
                  <div className="card p-4">
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {txt.rangeSumLabel}
                    </div>
                    <div className="mt-1 font-mono text-sm sm:text-base font-bold break-all">
                      {formatBigInt(rangeResult.sum)}
                    </div>
                  </div>
                </div>

                {/* Prime list */}
                <div className="card p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-base font-semibold">{txt.rangeListTitle}</h3>
                    {rangeResult.count > 0 && (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {txt.rangeSeparatorLabel}:
                        </span>
                        <select
                          value={copySep}
                          onChange={(e) => setCopySep(e.target.value as CopySeparator)}
                          className="select-field py-1 text-xs"
                        >
                          <option value="comma">{txt.sepComma}</option>
                          <option value="newline">{txt.sepNewline}</option>
                        </select>
                        <CopyButton text={rangeCopyText} label={txt.copyList} />
                      </div>
                    )}
                  </div>

                  {rangeResult.count === 0 ? (
                    <p className="text-sm text-gray-500 dark:text-gray-400 py-4 text-center">
                      {txt.rangeNoPrimesNote}
                    </p>
                  ) : (
                    <>
                      <div className="flex flex-wrap gap-1.5">
                        {pagedPrimes.map((p) => (
                          <button
                            key={p.toString()}
                            type="button"
                            onClick={() => inspectNumber(p)}
                            title={txt.clickToInspect}
                            className="px-2.5 py-1 rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 hover:border-brand-500 hover:text-brand-600 dark:hover:text-brand-400 font-mono text-xs sm:text-sm transition-colors"
                          >
                            {formatBigInt(p)}
                          </button>
                        ))}
                      </div>

                      {totalPages > 1 && (
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t text-xs text-gray-500 dark:text-gray-400">
                          <span>
                            {txt.rangePageInfo(
                              page * PAGE_SIZE + 1,
                              Math.min((page + 1) * PAGE_SIZE, rangeResult.count),
                              rangeResult.count
                            )}
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setPage((p) => Math.max(0, p - 1))}
                              disabled={page === 0}
                              className="btn-secondary btn-sm"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                              <span>{txt.prevPage}</span>
                            </button>
                            <span className="font-mono">
                              {page + 1} / {totalPages}
                            </span>
                            <button
                              type="button"
                              onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                              disabled={page >= totalPages - 1}
                              className="btn-secondary btn-sm"
                            >
                              <span>{txt.nextPage}</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* Reference guide */}
        <div className="card p-5 space-y-2.5">
          <h3 className="text-sm font-semibold">{txt.guideTitle}</h3>
          <ul className="list-disc list-inside space-y-1.5 text-xs sm:text-sm text-gray-600 dark:text-gray-400">
            {txt.guideItems.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </ToolPage>
  )
}
