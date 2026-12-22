import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  CENTURY_REFERENCE,
  INVALID_ROMAN_SAMPLES,
  MAX_STANDARD_ROMAN,
  MAX_VINCULUM_ROMAN,
  ROMAN_1_TO_100,
  ROMAN_PRESETS,
  ROMAN_SYMBOLS,
  getCurrentYearRoman,
  numberToRoman,
  romanToNumber,
  type RomanBreakdownToken,
  type RomanError,
} from '../../lib/romanNumeralConverter'
import {
  AlertCircle,
  ArrowLeftRight,
  BookOpen,
  CheckCircle2,
  Landmark,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react'

type RefTab = 'chart100' | 'centuries' | 'symbols'

export default function RomanNumeralConverter() {
  const { language } = useI18n()
  const currentYear = useMemo(() => getCurrentYearRoman(), [])

  const [arabicInput, setArabicInput] = useState(String(currentYear.year))
  const [romanInput, setRomanInput] = useState(currentYear.roman)
  const [arabicError, setArabicError] = useState<RomanError | null>(null)
  const [romanError, setRomanError] = useState<RomanError | null>(null)
  const [activeValue, setActiveValue] = useState<number | null>(currentYear.year)
  const [activeAsciiVinculum, setActiveAsciiVinculum] = useState('')
  const [usesVinculum, setUsesVinculum] = useState(false)
  const [breakdown, setBreakdown] = useState<RomanBreakdownToken[]>(() => {
    const res = numberToRoman(currentYear.year)
    return res.ok ? res.breakdown : []
  })
  const [refTab, setRefTab] = useState<RefTab>('chart100')

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        privacyNote: 'Runs 100% locally in your browser — zero network requests, no data saved or uploaded.',
        rangeNote: `Standard subtractive notation: 1–${MAX_STANDARD_ROMAN.toLocaleString()} · Vinculum overline extension: 4,000–${MAX_VINCULUM_ROMAN.toLocaleString()} (supports both overline I̅V̅ and ASCII (IV)).`,
        presetsLabel: 'Quick examples:',
        currentYearLabel: `This year (${currentYear.year})`,
        presetLabels: {
          presetClock: '4 (IV)',
          presetNine: '9 (IX)',
          presetFortyNine: '49 (XLIX)',
          preset1984: '1984',
          preset1999: '1999',
          preset2026: '2026',
          presetMaxStd: 'Max standard (3,999)',
          presetVinculum4k: '4,000 (vinculum)',
          presetMillion: '1,000,000',
          presetMaxVinculum: 'Max (3,999,999)',
        } as Record<string, string>,
        reset: 'Reset',
        clear: 'Clear',
        arabicLabel: 'Arabic Number (Integer)',
        arabicPlaceholder: 'e.g. 2026 or 3,999,999',
        arabicHint: `Enter an integer from 1 to ${MAX_VINCULUM_ROMAN.toLocaleString()} (commas and spaces accepted).`,
        romanLabel: 'Roman Numeral',
        romanPlaceholder: 'e.g. MMXXVI, iv, or (IV)CXXIII',
        romanHint: 'Case-insensitive. Strict validation rejects non-canonical forms like IIII, VV, IL, XM.',
        copyArabic: 'Copy',
        copyRoman: 'Copy',
        copyAscii: 'Copy ASCII',
        asciiLabel: 'ASCII Vinculum:',
        vinculumBadge: 'Vinculum (×1,000)',
        standardBadge: 'Standard (1–3,999)',
        validBadge: 'Valid',
        invalidTitle: 'Invalid input',
        testInvalidLabel: 'Try invalid forms:',
        breakdownTitle: 'Step-by-Step Breakdown',
        breakdownSubtitle: 'Each token summed from left to right (subtractive pairs highlighted)',
        breakdownEmpty: 'Enter a valid Arabic or Roman numeral to inspect its structure.',
        subtractiveTag: 'subtractive',
        vinculumTag: '×1,000',
        tabChart100: '1–100 Chart',
        tabCenturies: 'Centuries (I–XXI)',
        tabSymbols: 'Symbols & Rules',
        chart100Hint: 'Click any cell to load it into the converter.',
        centuryCol: 'Century',
        romanCol: 'Roman',
        yearRangeCol: 'Years',
        centurySuffix: (c: number) => {
          const s = ['th', 'st', 'nd', 'rd']
          const v = c % 100
          return `${c}${s[(v - 20) % 10] || s[v] || s[0]}`
        },
        symCol: 'Symbol',
        asciiCol: 'ASCII',
        valCol: 'Value',
        repeatCol: 'Repeatable',
        subCol: 'Can subtract from',
        yes: 'Yes (max 3)',
        no: 'No',
        rulesTitle: 'Canonical Roman Numeral Rules',
        rules: [
          'Symbols I, X, C, M may be repeated up to 3 times consecutively (e.g. III = 3, MMM = 3,000). V, L, D are never repeated.',
          'Only 6 standard subtractive pairs exist: IV (4), IX (9), XL (40), XC (90), CD (400), CM (900).',
          'A symbol cannot be subtracted twice (e.g. IIX, XXL) and smaller symbols cannot precede mismatched larger ones (e.g. IL, XM).',
          'For 4,000 to 3,999,999, a vinculum overline (or parentheses in ASCII) multiplies the enclosed numeral by 1,000.',
        ],
        errorMessages: (err: RomanError): string => {
          switch (err.code) {
            case 'empty': return 'Please enter a value.'
            case 'non_numeric': return `Invalid number "${err.detail ?? ''}": digits only.`
            case 'decimal': return `Decimals are not supported ("${err.detail ?? ''}"). Enter a whole integer.`
            case 'negative': return `Roman numerals cannot represent negative numbers ("${err.detail ?? ''}").`
            case 'zero': return 'Roman numerals have no symbol for zero (0). Minimum value is 1.'
            case 'out_of_range': return `Out of range ("${err.detail ?? ''}"): maximum supported value is ${MAX_VINCULUM_ROMAN.toLocaleString()}.`
            case 'invalid_char': return `Invalid character "${err.detail ?? ''}": only I, V, X, L, C, D, M are allowed.`
            case 'unbalanced_parens': return `Unbalanced parentheses in "${err.detail ?? ''}".`
            case 'nested_parens': return `Only a single leading parenthesized vinculum group is allowed, e.g. (IV)XII.`
            case 'empty_parens': return `Empty vinculum group "()". Place a valid numeral inside, e.g. (IV).`
            case 'invalid_vinculum': return `Malformed vinculum notation "${err.detail ?? ''}". Overline/parentheses must form a contiguous prefix.`
            case 'vinculum_too_small': return `Use standard notation (M, MM, MMM) for 1–3,999 instead of overlined "${err.detail ?? ''}".`
            case 'vinculum_trailing_m': return `Remainder after vinculum must be less than 1,000 (no M in "${err.detail ?? ''}").`
            case 'invalid_repeat_four': return `Invalid repetition "${err.detail ?? ''}": I, X, C, M may repeat at most 3 times in a row.`
            case 'invalid_repeat_five': return `Invalid repetition "${err.detail ?? ''}": V, L, and D cannot be repeated.`
            case 'invalid_subtractive_pair': return `Invalid subtractive pair "${err.detail ?? ''}": only IV, IX, XL, XC, CD, CM are allowed.`
            case 'double_subtractive': return `Double subtraction "${err.detail ?? ''}" is not allowed (only a single smaller symbol may precede a larger one).`
            case 'non_canonical_order': return `Non-canonical order or repeated subtraction in "${err.detail ?? ''}". Check standard Roman numeral rules.`
          }
        },
      }
    }

    if (language === 'ja-JP') {
      return {
        privacyNote: 'すべてブラウザ内でローカル処理されます（通信なし・保存なし）。',
        rangeNote: `標準減算表記：1〜${MAX_STANDARD_ROMAN.toLocaleString()} · 上線（ウィンクルム）拡張：4,000〜${MAX_VINCULUM_ROMAN.toLocaleString()}（I̅V̅ 形式と ASCII (IV) 形式の両方に対応）。`,
        presetsLabel: 'クイック例：',
        currentYearLabel: `今年 (${currentYear.year})`,
        presetLabels: {
          presetClock: '4 (IV)',
          presetNine: '9 (IX)',
          presetFortyNine: '49 (XLIX)',
          preset1984: '1984',
          preset1999: '1999',
          preset2026: '2026',
          presetMaxStd: '標準最大 (3,999)',
          presetVinculum4k: '4,000 (上線)',
          presetMillion: '1,000,000',
          presetMaxVinculum: '最大 (3,999,999)',
        } as Record<string, string>,
        reset: 'リセット',
        clear: 'クリア',
        arabicLabel: 'アラビア数字（整数）',
        arabicPlaceholder: '例：2026 または 3,999,999',
        arabicHint: `1〜${MAX_VINCULUM_ROMAN.toLocaleString()} の整数を入力してください（カンマ区切り可）。`,
        romanLabel: 'ローマ数字',
        romanPlaceholder: '例：MMXXVI、iv、(IV)CXXIII',
        romanHint: '大文字・小文字を区別しません。IIII、VV、IL、XM などの非標準表記は厳密に拒否します。',
        copyArabic: 'コピー',
        copyRoman: 'コピー',
        copyAscii: 'ASCII コピー',
        asciiLabel: 'ASCII 上線表記：',
        vinculumBadge: '上線拡張 (×1,000)',
        standardBadge: '標準表記 (1–3,999)',
        validBadge: '有効',
        invalidTitle: '入力エラー',
        testInvalidLabel: '無効な表記を試す：',
        breakdownTitle: '構成の内訳',
        breakdownSubtitle: '左から右へ合算（減算ペアを強調表示）',
        breakdownEmpty: '有効な数字またはローマ数字を入力すると内訳が表示されます。',
        subtractiveTag: '減算',
        vinculumTag: '×1,000',
        tabChart100: '1–100 対照表',
        tabCenturies: '世紀早見表 (I–XXI)',
        tabSymbols: '記号と規則',
        chart100Hint: '各セルをクリックすると変換欄に入力されます。',
        centuryCol: '世紀',
        romanCol: 'ローマ数字',
        yearRangeCol: '西暦範囲',
        centurySuffix: (c: number) => `${c}世紀`,
        symCol: '記号',
        asciiCol: 'ASCII',
        valCol: '値',
        repeatCol: '連続可否',
        subCol: '減算対象',
        yes: '可（最大3回）',
        no: '不可',
        rulesTitle: 'ローマ数字の厳密表記ルール',
        rules: [
          'I・X・C・M は最大3回まで連続できます（例：III=3、MMM=3,000）。V・L・D は連続不可です。',
          '有効な減算ペアは IV(4)・IX(9)・XL(40)・XC(90)・CD(400)・CM(900) の6組のみです。',
          '二重減算（IIX、XXL 等）や不適合ペア（IL、XM 等）は無効です。',
          '4,000〜3,999,999 は上線（または ASCII 括弧）で囲んだ部分を1,000倍して表現します。',
        ],
        errorMessages: (err: RomanError): string => {
          switch (err.code) {
            case 'empty': return '値を入力してください。'
            case 'non_numeric': return `無効な数値「${err.detail ?? ''}」：数字のみ入力できます。`
            case 'decimal': return `小数はサポートされていません（「${err.detail ?? ''}」）。整数を入力してください。`
            case 'negative': return `ローマ数字は負の数を表せません（「${err.detail ?? ''}」）。`
            case 'zero': return 'ローマ数字に 0（ゼロ）は存在しません。最小値は 1 です。'
            case 'out_of_range': return `範囲外（「${err.detail ?? ''}」）：最大値は ${MAX_VINCULUM_ROMAN.toLocaleString()} です。`
            case 'invalid_char': return `無効な文字「${err.detail ?? ''}」：I, V, X, L, C, D, M のみ使用できます。`
            case 'unbalanced_parens': return `括弧が対応していません（「${err.detail ?? ''}」）。`
            case 'nested_parens': return `先頭に1つの括弧グループのみ使用できます（例：(IV)XII）。`
            case 'empty_parens': return `括弧内が空です「()」。有効なローマ数字を入力してください（例：(IV)）。`
            case 'invalid_vinculum': return `上線記法が不正です（「${err.detail ?? ''}」）。上線/括弧は先頭に連続して配置してください。`
            case 'vinculum_too_small': return `1〜3,999 は上線ではなく標準表記（M, MM, MMM）を使用してください（「${err.detail ?? ''}」）。`
            case 'vinculum_trailing_m': return `上線後の端数は 1,000 未満である必要があります（M を含めないでください：「${err.detail ?? ''}」）。`
            case 'invalid_repeat_four': return `不正な連続「${err.detail ?? ''}」：I, X, C, M は最大3回までです。`
            case 'invalid_repeat_five': return `不正な連続「${err.detail ?? ''}」：V, L, D は繰り返せません。`
            case 'invalid_subtractive_pair': return `無効な減算ペア「${err.detail ?? ''}」：IV, IX, XL, XC, CD, CM のみ有効です。`
            case 'double_subtractive': return `二重減算「${err.detail ?? ''}」は無効です。`
            case 'non_canonical_order': return `非標準の順序または重複減算です（「${err.detail ?? ''}」）。`
          }
        },
      }
    }

    return {
      privacyNote: '纯前端本地运行，零网络请求，不上传也不保存任何输入内容。',
      rangeNote: `标准减法记数：1–${MAX_STANDARD_ROMAN.toLocaleString()} · vinculum 上划线扩展：4,000–${MAX_VINCULUM_ROMAN.toLocaleString()}（同时支持上划线 I̅V̅ 与 ASCII 括号 (IV)）。`,
      presetsLabel: '快捷示例：',
      currentYearLabel: `今年 (${currentYear.year})`,
      presetLabels: {
        presetClock: '4 (IV)',
        presetNine: '9 (IX)',
        presetFortyNine: '49 (XLIX)',
        preset1984: '1984',
        preset1999: '1999',
        preset2026: '2026',
        presetMaxStd: '标准上限 (3,999)',
        presetVinculum4k: '4,000 (上划线)',
        presetMillion: '1,000,000',
        presetMaxVinculum: '扩展上限 (3,999,999)',
      } as Record<string, string>,
      reset: '重置',
      clear: '清空',
      arabicLabel: '阿拉伯数字（正整数）',
      arabicPlaceholder: '例如 2026 或 3,999,999',
      arabicHint: `请输入 1 至 ${MAX_VINCULUM_ROMAN.toLocaleString()} 的整数（支持千分位逗号或空格）。`,
      romanLabel: '罗马数字',
      romanPlaceholder: '例如 MMXXVI、iv 或 (IV)CXXIII',
      romanHint: '大小写不敏感；严格校验并拒绝 IIII、VV、IL、XM、重复减法等非法形式。',
      copyArabic: '复制',
      copyRoman: '复制',
      copyAscii: '复制括号形式',
      asciiLabel: 'ASCII 括号表示：',
      vinculumBadge: '上划线扩展 (×1,000)',
      standardBadge: '标准记数 (1–3,999)',
      validBadge: '校验通过',
      invalidTitle: '输入无效',
      testInvalidLabel: '测试非法形式：',
      breakdownTitle: '拆解说明',
      breakdownSubtitle: '从左至右逐项相加（减法组合与上划线部分已高亮）',
      breakdownEmpty: '输入有效的阿拉伯数字或罗马数字后，此处显示拆解过程。',
      subtractiveTag: '减法',
      vinculumTag: '×1,000',
      tabChart100: '1–100 对照表',
      tabCenturies: '世纪速查 (I–XXI)',
      tabSymbols: '符号与规则',
      chart100Hint: '点击任意单元格即可填入转换器。',
      centuryCol: '世纪',
      romanCol: '罗马数字',
      yearRangeCol: '年份范围',
      centurySuffix: (c: number) => `${c} 世纪`,
      symCol: '符号',
      asciiCol: '括号写法',
      valCol: '数值',
      repeatCol: '可重复',
      subCol: '可放在谁前作减法',
      yes: '是（最多 3 次）',
      no: '否',
      rulesTitle: '标准罗马数字书写规则',
      rules: [
        'I、X、C、M 最多连续重复 3 次（如 III=3、MMM=3,000）；V、L、D 不可重复。',
        '仅允许 6 组标准减法组合：IV(4)、IX(9)、XL(40)、XC(90)、CD(400)、CM(900)。',
        '禁止重复减法（如 IIX、XXL）以及跨级/非法减法（如 IL、XM、IC、VX）。',
        '4,000 至 3,999,999 采用 vinculum 上划线表示法（或 ASCII 括号），被标记部分乘以 1,000。',
      ],
      errorMessages: (err: RomanError): string => {
        switch (err.code) {
          case 'empty': return '输入不能为空。'
          case 'non_numeric': return `非法的数字「${err.detail ?? ''}」：仅允许输入正整数。`
          case 'decimal': return `不支持小数（「${err.detail ?? ''}」），请输入正整数。`
          case 'negative': return `罗马数字不支持负数（「${err.detail ?? ''}」）。`
          case 'zero': return '罗马数字没有零（0），最小值为 1。'
          case 'out_of_range': return `超出支持范围（「${err.detail ?? ''}」）：最大支持 ${MAX_VINCULUM_ROMAN.toLocaleString()}。`
          case 'invalid_char': return `包含非罗马数字字符「${err.detail ?? ''}」：仅允许 I、V、X、L、C、D、M。`
          case 'unbalanced_parens': return `括号未成对闭合（「${err.detail ?? ''}」）。`
          case 'nested_parens': return '仅支持开头一组括号表示上划线，例如 (IV)XII。'
          case 'empty_parens': return '空括号「()」，请在括号内填写合法罗马数字，例如 (IV)。'
          case 'invalid_vinculum': return `上划线语法错误（「${err.detail ?? ''}」），上划线/括号必须连续位于开头。`
          case 'vinculum_too_small': return `1–3,999 请使用标准写法（M/MM/MMM），无需对「${err.detail ?? ''}」加注上划线。`
          case 'vinculum_trailing_m': return `上划线之后的余数必须小于 1,000（「${err.detail ?? ''}」中不能含 M）。`
          case 'invalid_repeat_four': return `非法重复「${err.detail ?? ''}」：I、X、C、M 最多连续出现 3 次。`
          case 'invalid_repeat_five': return `非法重复「${err.detail ?? ''}」：V、L、D 不得重复。`
          case 'invalid_subtractive_pair': return `非法减法组合「${err.detail ?? ''}」：仅允许 IV、IX、XL、XC、CD、CM。`
          case 'double_subtractive': return `禁止重复减法「${err.detail ?? ''}」：大数前最多只能有一个较小的符号。`
          case 'non_canonical_order': return `顺序不规范或存在重复减法（「${err.detail ?? ''}」），请按标准减法规则书写。`
        }
      },
    }
  }, [language, currentYear.year])

  const applyArabicValue = (raw: string) => {
    setArabicInput(raw)
    if (!raw.trim()) {
      setArabicError(null)
      setRomanError(null)
      setRomanInput('')
      setActiveValue(null)
      setActiveAsciiVinculum('')
      setUsesVinculum(false)
      setBreakdown([])
      return
    }
    const res = numberToRoman(raw)
    if (res.ok) {
      setArabicError(null)
      setRomanError(null)
      setRomanInput(res.roman)
      setActiveValue(res.value)
      setActiveAsciiVinculum(res.asciiVinculum)
      setUsesVinculum(res.usesVinculum)
      setBreakdown(res.breakdown)
    } else if ('error' in res) {
      setArabicError(res.error)
      setRomanInput('')
      setActiveValue(null)
      setActiveAsciiVinculum('')
      setUsesVinculum(false)
      setBreakdown([])
    }
  }

  const applyRomanValue = (raw: string) => {
    setRomanInput(raw)
    if (!raw.trim()) {
      setRomanError(null)
      setArabicError(null)
      setArabicInput('')
      setActiveValue(null)
      setActiveAsciiVinculum('')
      setUsesVinculum(false)
      setBreakdown([])
      return
    }
    const res = romanToNumber(raw)
    if (res.ok) {
      setRomanError(null)
      setArabicError(null)
      setArabicInput(String(res.value))
      setActiveValue(res.value)
      setActiveAsciiVinculum(res.asciiVinculum)
      setUsesVinculum(res.usesVinculum)
      setBreakdown(res.breakdown)
    } else if ('error' in res) {
      setRomanError(res.error)
      setArabicInput('')
      setActiveValue(null)
      setActiveAsciiVinculum('')
      setUsesVinculum(false)
      setBreakdown([])
    }
  }

  const handleReset = () => applyArabicValue(String(currentYear.year))
  const handleClear = () => applyArabicValue('')

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Top Info Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/80 dark:bg-gray-900/60 text-xs text-gray-600 dark:text-gray-400">
          <div className="flex items-start gap-2">
            <Landmark className="w-4 h-4 text-brand-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-gray-700 dark:text-gray-300 font-medium">{ui.rangeNote}</p>
              <p className="mt-0.5">{ui.privacyNote}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={handleReset}
              className="btn-ghost btn-sm inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {ui.reset}
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="btn-ghost btn-sm inline-flex items-center gap-1.5 text-gray-500 hover:text-red-600 dark:hover:text-red-400"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {ui.clear}
            </button>
          </div>
        </div>

        {/* Bidirectional Converter Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 relative">
          {/* Arabic Card */}
          <div className="p-5 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="arabic-numeral-input"
                className="text-sm font-semibold text-gray-900 dark:text-gray-100"
              >
                {ui.arabicLabel}
              </label>
              <CopyButton text={arabicError ? '' : arabicInput} label={ui.copyArabic} />
            </div>

            <input
              id="arabic-numeral-input"
              type="text"
              inputMode="numeric"
              value={arabicInput}
              onChange={(e) => applyArabicValue(e.target.value)}
              placeholder={ui.arabicPlaceholder}
              autoComplete="off"
              spellCheck={false}
              className={`w-full px-4 py-3 rounded-lg border text-2xl font-mono font-semibold tracking-wide bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 transition-colors ${
                arabicError
                  ? 'border-red-400 dark:border-red-600 focus:ring-red-400/40'
                  : 'border-gray-200 dark:border-gray-700 focus:ring-brand-500/40 focus:border-brand-500'
              }`}
            />

            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-gray-500 dark:text-gray-400">{ui.arabicHint}</span>
              {activeValue !== null && !arabicError && !romanError && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-medium flex-shrink-0">
                  <CheckCircle2 className="w-3 h-3" />
                  {activeValue.toLocaleString()}
                </span>
              )}
            </div>

            {arabicError && (
              <div className="flex items-start gap-2 px-3 py-2 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/70 text-xs text-red-700 dark:text-red-300">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">{ui.invalidTitle}: </span>
                  {ui.errorMessages(arabicError)}
                </div>
              </div>
            )}
          </div>

          {/* Center visual icon on large screens */}
          <div className="hidden lg:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-sm items-center justify-center text-gray-500 dark:text-gray-400 pointer-events-none">
            <ArrowLeftRight className="w-4 h-4" />
          </div>

          {/* Roman Card */}
          <div className="p-5 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="roman-numeral-input"
                className="text-sm font-semibold text-gray-900 dark:text-gray-100"
              >
                {ui.romanLabel}
              </label>
              <div className="flex items-center gap-1.5">
                {usesVinculum && activeAsciiVinculum && (
                  <CopyButton text={activeAsciiVinculum} label={ui.copyAscii} />
                )}
                <CopyButton text={romanError ? '' : romanInput} label={ui.copyRoman} />
              </div>
            </div>

            <input
              id="roman-numeral-input"
              type="text"
              value={romanInput}
              onChange={(e) => applyRomanValue(e.target.value)}
              placeholder={ui.romanPlaceholder}
              autoComplete="off"
              spellCheck={false}
              className={`w-full px-4 py-3 rounded-lg border text-2xl font-serif font-semibold tracking-wider bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 transition-colors ${
                romanError
                  ? 'border-red-400 dark:border-red-600 focus:ring-red-400/40'
                  : 'border-gray-200 dark:border-gray-700 focus:ring-brand-500/40 focus:border-brand-500'
              }`}
            />

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-gray-500 dark:text-gray-400">{ui.romanHint}</span>
              {activeValue !== null && !romanError && (
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-medium flex-shrink-0 ${
                    usesVinculum
                      ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300'
                      : 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                  }`}
                >
                  {usesVinculum ? ui.vinculumBadge : ui.standardBadge}
                </span>
              )}
            </div>

            {usesVinculum && activeAsciiVinculum && !romanError && (
              <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400 px-3 py-1.5 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/50">
                <span>{ui.asciiLabel}</span>
                <code className="font-mono font-semibold text-amber-800 dark:text-amber-200">
                  {activeAsciiVinculum}
                </code>
              </div>
            )}

            {romanError && (
              <div className="flex items-start gap-2 px-3 py-2 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/70 text-xs text-red-700 dark:text-red-300">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">{ui.invalidTitle}: </span>
                  {ui.errorMessages(romanError)}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Presets & Invalid Samples */}
        <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 dark:text-gray-400 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-brand-500" />
              {ui.presetsLabel}
            </span>
            <button
              type="button"
              onClick={() => applyArabicValue(String(currentYear.year))}
              className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                activeValue === currentYear.year
                  ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                  : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 text-gray-700 dark:text-gray-300 hover:border-brand-400'
              }`}
            >
              {ui.currentYearLabel}
            </button>
            {ROMAN_PRESETS.filter((p) => p.number !== currentYear.year).map((preset) => (
              <button
                key={preset.number}
                type="button"
                onClick={() => applyArabicValue(String(preset.number))}
                className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                  activeValue === preset.number
                    ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                    : preset.category === 'vinculum'
                    ? 'border-amber-200 dark:border-amber-800/70 bg-amber-50/50 dark:bg-amber-950/20 text-amber-800 dark:text-amber-300 hover:border-amber-400'
                    : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 text-gray-700 dark:text-gray-300 hover:border-brand-400'
                }`}
              >
                {ui.presetLabels[preset.labelKey] ?? String(preset.number)}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 dark:text-gray-400 mr-1">
              <ShieldAlert className="w-3.5 h-3.5 text-red-500" />
              {ui.testInvalidLabel}
            </span>
            {INVALID_ROMAN_SAMPLES.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => applyRomanValue(sample)}
                className="px-2 py-0.5 rounded border border-red-200 dark:border-red-900/60 bg-red-50/50 dark:bg-red-950/20 text-xs font-mono text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/50 transition-colors"
              >
                {sample}
              </button>
            ))}
          </div>
        </div>

        {/* Breakdown Panel */}
        <div className="p-5 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
            <div>
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.breakdownTitle}
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {ui.breakdownSubtitle}
              </p>
            </div>
            {activeValue !== null && breakdown.length > 0 && (
              <span className="text-xs font-mono text-gray-600 dark:text-gray-400">
                = {activeValue.toLocaleString()}
              </span>
            )}
          </div>

          {breakdown.length === 0 ? (
            <p className="text-xs text-gray-500 dark:text-gray-400 py-2">{ui.breakdownEmpty}</p>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              {breakdown.map((token, idx) => (
                <div key={`${token.symbol}-${idx}`} className="flex items-center gap-2">
                  <div
                    className={`px-3 py-2 rounded-lg border text-center min-w-[60px] ${
                      token.isVinculum
                        ? 'border-amber-300 dark:border-amber-700 bg-amber-50/70 dark:bg-amber-950/40'
                        : token.isSubtractive
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/40'
                        : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60'
                    }`}
                  >
                    <div className="text-lg font-serif font-bold text-gray-900 dark:text-gray-100 leading-tight">
                      {token.symbol}
                    </div>
                    <div className="text-xs font-mono text-gray-600 dark:text-gray-300 mt-0.5">
                      {token.value.toLocaleString()}
                    </div>
                    {token.formula && (
                      <div className="text-[10px] font-mono text-gray-500 dark:text-gray-400 mt-0.5 whitespace-nowrap">
                        {token.formula}
                      </div>
                    )}
                    <div className="flex items-center justify-center gap-1 mt-1">
                      {token.isSubtractive && (
                        <span className="text-[10px] px-1 rounded bg-brand-100 dark:bg-brand-900/60 text-brand-700 dark:text-brand-300">
                          {ui.subtractiveTag}
                        </span>
                      )}
                      {token.isVinculum && (
                        <span className="text-[10px] px-1 rounded bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300">
                          {ui.vinculumTag}
                        </span>
                      )}
                    </div>
                  </div>
                  {idx < breakdown.length - 1 && (
                    <span className="text-gray-400 dark:text-gray-500 font-mono text-sm">+</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Reference Tabs */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
          <div className="flex flex-wrap items-center gap-1 px-4 pt-3 border-b border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/70">
            <BookOpen className="w-4 h-4 text-gray-500 dark:text-gray-400 mr-2 mb-2.5" />
            {(
              [
                ['chart100', ui.tabChart100],
                ['centuries', ui.tabCenturies],
                ['symbols', ui.tabSymbols],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setRefTab(key)}
                className={`px-3 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition-colors ${
                  refTab === key
                    ? 'border-brand-500 text-brand-600 dark:text-brand-400 bg-white dark:bg-gray-900'
                    : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="p-4">
            {refTab === 'chart100' && (
              <div className="flex flex-col gap-3">
                <p className="text-xs text-gray-500 dark:text-gray-400">{ui.chart100Hint}</p>
                <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-10 gap-1.5">
                  {ROMAN_1_TO_100.map((entry) => {
                    const isSelected = activeValue === entry.number
                    return (
                      <button
                        key={entry.number}
                        type="button"
                        onClick={() => applyArabicValue(String(entry.number))}
                        className={`p-2 rounded-lg border text-center transition-colors ${
                          isSelected
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                            : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 hover:border-brand-400 dark:hover:border-brand-600'
                        }`}
                      >
                        <div className="text-[11px] font-mono text-gray-500 dark:text-gray-400">
                          {entry.number}
                        </div>
                        <div className="text-xs font-serif font-bold text-gray-900 dark:text-gray-100 mt-0.5 break-all">
                          {entry.roman}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {refTab === 'centuries' && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2 px-3 font-medium">{ui.centuryCol}</th>
                      <th className="py-2 px-3 font-medium">{ui.romanCol}</th>
                      <th className="py-2 px-3 font-medium">{ui.yearRangeCol}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {CENTURY_REFERENCE.map((item) => (
                      <tr
                        key={item.century}
                        onClick={() => applyArabicValue(String(item.century))}
                        className={`border-b border-gray-100 dark:border-gray-800/70 cursor-pointer transition-colors ${
                          activeValue === item.century
                            ? 'bg-brand-50 dark:bg-brand-950/40'
                            : 'hover:bg-gray-50 dark:hover:bg-gray-800/40'
                        }`}
                      >
                        <td className="py-2 px-3 text-gray-800 dark:text-gray-200">
                          {ui.centurySuffix(item.century)}
                        </td>
                        <td className="py-2 px-3 font-serif font-bold text-gray-900 dark:text-gray-100">
                          {item.roman}
                        </td>
                        <td className="py-2 px-3 font-mono text-xs text-gray-500 dark:text-gray-400">
                          {item.range}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {refTab === 'symbols' && (
              <div className="flex flex-col gap-5">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left border-collapse">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                        <th className="py-2 px-3 font-medium">{ui.symCol}</th>
                        <th className="py-2 px-3 font-medium">{ui.asciiCol}</th>
                        <th className="py-2 px-3 font-medium">{ui.valCol}</th>
                        <th className="py-2 px-3 font-medium">{ui.repeatCol}</th>
                        <th className="py-2 px-3 font-medium">{ui.subCol}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ROMAN_SYMBOLS.map((sym) => (
                        <tr
                          key={sym.value}
                          onClick={() => applyArabicValue(String(sym.value))}
                          className="border-b border-gray-100 dark:border-gray-800/70 hover:bg-gray-50 dark:hover:bg-gray-800/40 cursor-pointer"
                        >
                          <td className="py-2 px-3 font-serif font-bold text-base text-gray-900 dark:text-gray-100">
                            {sym.symbol}
                          </td>
                          <td className="py-2 px-3 font-mono text-xs text-gray-500 dark:text-gray-400">
                            {sym.ascii ?? '—'}
                          </td>
                          <td className="py-2 px-3 font-mono text-gray-800 dark:text-gray-200">
                            {sym.value.toLocaleString()}
                          </td>
                          <td className="py-2 px-3 text-xs text-gray-600 dark:text-gray-400">
                            {sym.repeatable ? ui.yes : ui.no}
                          </td>
                          <td className="py-2 px-3 font-serif text-xs text-gray-600 dark:text-gray-400">
                            {sym.subtractiveTargets.length > 0 ? sym.subtractiveTargets.join(', ') : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="p-4 rounded-lg bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-800">
                  <h3 className="text-xs font-semibold text-gray-800 dark:text-gray-200 mb-2">
                    {ui.rulesTitle}
                  </h3>
                  <ul className="space-y-1.5 text-xs text-gray-600 dark:text-gray-400 list-disc pl-5">
                    {ui.rules.map((rule, i) => (
                      <li key={i}>{rule}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
