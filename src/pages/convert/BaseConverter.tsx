import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  BASE_EXAMPLES,
  computeBitwiseOps,
  formatAllBases,
  formatBaseValue,
  formatGroupedBinary,
  getAsciiMapping,
  getTwosComplementRows,
  parseBaseInput,
  type BaseExample,
  type BaseParseResult,
  type BaseType,
  type BitwiseWidth,
} from '../../lib/baseConverter'
import {
  AlertCircle,
  ArrowLeftRight,
  Binary,
  Calculator,
  Cpu,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react'

const INITIAL_VALUE = 255n

function parseFlexibleOperand(raw: string): BaseParseResult {
  const trimmed = raw.trim()
  if (!trimmed) return { status: 'empty' }
  const unsigned = trimmed.replace(/^[+-]/, '').trimStart()
  if (/^0x/i.test(unsigned)) return parseBaseInput('hex', trimmed)
  if (/^0b/i.test(unsigned)) return parseBaseInput('bin', trimmed)
  if (/^0o/i.test(unsigned)) return parseBaseInput('oct', trimmed)
  return parseBaseInput('dec', trimmed)
}

export default function BaseConverter() {
  const { language } = useI18n()

  const [hexUppercase, setHexUppercase] = useState(true)
  const [currentValue, setCurrentValue] = useState<bigint | null>(INITIAL_VALUE)
  const [inputs, setInputs] = useState<Record<BaseType, string>>(() =>
    formatAllBases(INITIAL_VALUE, true)
  )
  const [errors, setErrors] = useState<Partial<Record<BaseType, string>>>({})
  const [exampleIndex, setExampleIndex] = useState(0)

  // Bitwise inspector state
  const [bitwiseWidth, setBitwiseWidth] = useState<BitwiseWidth>(32)
  const [operandBInput, setOperandBInput] = useState('0xFF')
  const [shiftAmount, setShiftAmount] = useState(1)

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        examplesLabel: 'Examples:',
        cycleExample: 'Swap Example',
        hexCaseUpper: 'Hex: A-F',
        hexCaseLower: 'Hex: a-f',
        clear: 'Clear',
        negate: 'Negate (±)',
        binLabel: 'Binary (Base 2)',
        octLabel: 'Octal (Base 8)',
        decLabel: 'Decimal (Base 10)',
        hexLabel: 'Hexadecimal (Base 16)',
        binPlaceholder: 'e.g. 11111111 or 0b11111111',
        octPlaceholder: 'e.g. 377 or 0o377',
        decPlaceholder: 'e.g. 255 or -42',
        hexPlaceholder: 'e.g. FF or 0xDEADBEEF',
        binHint: 'Allowed: 0, 1 (supports -, 0b prefix, spaces)',
        octHint: 'Allowed: 0–7 (supports -, 0o prefix)',
        decHint: 'Supports signed BigInt (64-bit+ exact)',
        hexHint: 'Case-insensitive, supports 0x prefix paste',
        errBin: (ch?: string) =>
          `Invalid binary character${ch ? ` '${ch}'` : ''}: only 0 and 1 are allowed (optional sign and 0b prefix).`,
        errOct: (ch?: string) =>
          `Invalid octal character${ch ? ` '${ch}'` : ''}: only digits 0–7 are allowed (optional sign and 0o prefix).`,
        errDec: (ch?: string) =>
          `Invalid decimal character${ch ? ` '${ch}'` : ''}: only digits 0–9 and leading +/- sign are allowed.`,
        errHex: (ch?: string) =>
          `Invalid hexadecimal character${ch ? ` '${ch}'` : ''}: only 0–9 and A–F are allowed (optional sign and 0x prefix).`,
        errOperandB: 'Invalid operand B (supports decimal, 0x hex, 0b bin, 0o oct)',
        groupedTitle: '4-Bit Grouped Binary & Summary',
        groupedCopy: 'Copy Grouped',
        bitLength: 'Bit Length',
        signLabel: 'Sign',
        signPositive: 'Positive',
        signNegative: 'Negative',
        signZero: 'Zero',
        emptyNotice: 'Enter a number in any base above or pick an example to view conversions, two’s complement, ASCII mapping, and bitwise operations.',
        twosTitle: "8 / 16 / 32 / 64-Bit Two's Complement",
        twosSubtitle: 'Bit pattern, 4-bit nibble grouping, and signed/unsigned interpretation',
        bitsUnit: '-bit',
        fitsSigned: 'Signed OK',
        fitsUnsignedOnly: 'Unsigned OK (Signed Overflow)',
        overflowTruncated: 'Overflow (Low Bits Truncated)',
        signedVal: 'Signed',
        unsignedVal: 'Unsigned',
        asciiTitle: 'ASCII Character Mapping',
        asciiPrintable: 'Printable ASCII',
        asciiControl: 'ASCII Control Character',
        asciiNonPrintable: 'Non-printable / Control',
        asciiOutOfRange: 'Outside 0–127 single-byte ASCII range',
        asciiBytesTitle: 'Big-Endian Byte Breakdown',
        asciiSummaryLabel: 'Printable String',
        asciiTruncatedNote: 'Showing top 32 bytes only',
        bitwiseTitle: 'Bitwise Operations',
        bitwiseSubtitle: 'Inspect &, |, ^, ~, <<, >> using BigInt or fixed unsigned bit width',
        widthBigInt: 'BigInt (Exact)',
        operandA: 'Operand A (Current Value)',
        operandB: 'Operand B',
        swapAB: 'Swap A ↔ B',
        shiftBits: 'Shift',
        popCount: 'Set Bits (1s)',
        opCol: 'Operation',
        decCol: 'Decimal',
        hexCol: 'Hex',
        binCol: 'Binary (4-bit grouped)',
      }
    }
    if (language === 'ja-JP') {
      return {
        examplesLabel: 'サンプル:',
        cycleExample: 'サンプル切替',
        hexCaseUpper: '16進: A-F',
        hexCaseLower: '16進: a-f',
        clear: 'クリア',
        negate: '符号反転 (±)',
        binLabel: '2進数 (Binary · 2)',
        octLabel: '8進数 (Octal · 8)',
        decLabel: '10進数 (Decimal · 10)',
        hexLabel: '16進数 (Hex · 16)',
        binPlaceholder: '例: 11111111 または 0b11111111',
        octPlaceholder: '例: 377 または 0o377',
        decPlaceholder: '例: 255 または -42',
        hexPlaceholder: '例: FF または 0xDEADBEEF',
        binHint: '0・1 のみ（符号 -、0b 接頭辞、空白可）',
        octHint: '0〜7 のみ（符号 -、0o 接頭辞可）',
        decHint: '負数および 64bit 以上の BigInt に対応',
        hexHint: '大小文字不問・0x 接頭辞貼り付け対応',
        errBin: (ch?: string) =>
          `2進数に不正な文字${ch ? ` '${ch}'` : ''} が含まれています（0 と 1 のみ許可）。`,
        errOct: (ch?: string) =>
          `8進数に不正な文字${ch ? ` '${ch}'` : ''} が含まれています（0〜7 のみ許可）。`,
        errDec: (ch?: string) =>
          `10進数に不正な文字${ch ? ` '${ch}'` : ''} が含まれています（0〜9 と先頭符号のみ許可）。`,
        errHex: (ch?: string) =>
          `16進数に不正な文字${ch ? ` '${ch}'` : ''} が含まれています（0〜9・A〜F のみ許可）。`,
        errOperandB: 'オペランド B が不正です（10進、0x 16進、0b 2進、0o 8進に対応）',
        groupedTitle: '4ビット区切り表示とサマリー',
        groupedCopy: '区切り形式をコピー',
        bitLength: 'ビット長',
        signLabel: '符号',
        signPositive: '正数',
        signNegative: '負数',
        signZero: 'ゼロ',
        emptyNotice: '上の任意の入力欄に数値を入力するかサンプルを選択すると、2の補数・ASCII 文字対応・ビット演算が表示されます。',
        twosTitle: '8 / 16 / 32 / 64 ビット 2の補数表示',
        twosSubtitle: '各ビット幅でのビットパターン（4ビット区切り）と符号付き/符号なし解釈',
        bitsUnit: 'bit',
        fitsSigned: '符号付き範囲内',
        fitsUnsignedOnly: '符号なし範囲内 (符号付き超過)',
        overflowTruncated: '範囲超過 (下位ビット切詰)',
        signedVal: '符号付き',
        unsignedVal: '符号なし',
        asciiTitle: 'ASCII 文字対照',
        asciiPrintable: '印字可能 ASCII 文字',
        asciiControl: 'ASCII 制御文字',
        asciiNonPrintable: '非印字 / 制御',
        asciiOutOfRange: '単一バイト ASCII (0〜127) の範囲外です',
        asciiBytesTitle: 'バイト分解（ビッグエンディアン）',
        asciiSummaryLabel: '印字可能文字列',
        asciiTruncatedNote: '先頭 32 バイトのみ表示',
        bitwiseTitle: 'ビット演算プレビュー',
        bitwiseSubtitle: 'BigInt または固定ビット幅マスクで &、|、^、~、<<、>> を確認',
        widthBigInt: 'BigInt (任意精度)',
        operandA: 'オペランド A (現在値)',
        operandB: 'オペランド B',
        swapAB: 'A ↔ B 入替',
        shiftBits: 'シフト量',
        popCount: '1 ビット数',
        opCol: '演算',
        decCol: '10進数',
        hexCol: '16進数',
        binCol: '2進数 (4ビット区切り)',
      }
    }
    return {
      examplesLabel: '快捷示例：',
      cycleExample: '交换示例',
      hexCaseUpper: '十六进制：大写 A-F',
      hexCaseLower: '十六进制：小写 a-f',
      clear: '清空',
      negate: '正负取反 (±)',
      binLabel: '二进制 (Binary · 2)',
      octLabel: '八进制 (Octal · 8)',
      decLabel: '十进制 (Decimal · 10)',
      hexLabel: '十六进制 (Hex · 16)',
      binPlaceholder: '如 11111111 或 0b11111111',
      octPlaceholder: '如 377 或 0o377',
      decPlaceholder: '如 255 或 -42',
      hexPlaceholder: '如 FF 或 0xDEADBEEF',
      binHint: '仅允许 0 / 1（支持负号 -、0b 前缀与空格分组）',
      octHint: '仅允许 0–7（支持负号 -、0o 前缀）',
      decHint: '支持负数与 64 位及以上大整数（BigInt 无精度丢失）',
      hexHint: '大小写均可，支持粘贴 0x 前缀',
      errBin: (ch?: string) =>
        `二进制输入包含非法字符${ch ? ` '${ch}'` : ''}：仅允许 0 和 1（可选 +/- 符号与 0b 前缀）`,
      errOct: (ch?: string) =>
        `八进制输入包含非法字符${ch ? ` '${ch}'` : ''}：仅允许 0–7（可选 +/- 符号与 0o 前缀）`,
      errDec: (ch?: string) =>
        `十进制输入包含非法字符${ch ? ` '${ch}'` : ''}：仅允许数字 0–9 与开头 +/- 符号`,
      errHex: (ch?: string) =>
        `十六进制输入包含非法字符${ch ? ` '${ch}'` : ''}：仅允许 0–9 和 A–F（可选 +/- 符号与 0x 前缀）`,
      errOperandB: '操作数 B 格式无效（支持十进制、0x 十六进制、0b 二进制、0o 八进制）',
      groupedTitle: '按位分组（每 4 位一组）与数值概览',
      groupedCopy: '复制分组二进制',
      bitLength: '有效位宽',
      signLabel: '符号状态',
      signPositive: '正整数',
      signNegative: '负整数',
      signZero: '零值',
      emptyNotice: '在上方任意进制框输入数值或点击示例，即可实时查看四进制互转、8/16/32/64 位补码、ASCII 对照与位运算展示。',
      twosTitle: '8 / 16 / 32 / 64 位二进制补码',
      twosSubtitle: '展示对应位宽下的补码比特流（4 位分组）、十六进制与有/无符号数值解释',
      bitsUnit: '位',
      fitsSigned: '有符号适配',
      fitsUnsignedOnly: '无符号适配（有符号溢出）',
      overflowTruncated: '超出范围（已截断低位）',
      signedVal: '有符号解释',
      unsignedVal: '无符号解释',
      asciiTitle: 'ASCII 字符对照',
      asciiPrintable: '可打印 ASCII 字符',
      asciiControl: 'ASCII 控制字符',
      asciiNonPrintable: '不可打印 / 控制字符',
      asciiOutOfRange: '当前值不在单字节 ASCII（0–127）范围内',
      asciiBytesTitle: '按字节拆解（大端序）',
      asciiSummaryLabel: '可打印字符序列',
      asciiTruncatedNote: '仅展示前 32 字节',
      bitwiseTitle: '位运算展示',
      bitwiseSubtitle: '支持 BigInt 任意精度与 8/16/32/64 位无符号掩码下的按位与、或、异或、取反及移位',
      widthBigInt: 'BigInt（无限精度）',
      operandA: '操作数 A（当前转换值）',
      operandB: '操作数 B',
      swapAB: '交换 A ↔ B',
      shiftBits: '移位位数',
      popCount: '1 的个数',
      opCol: '运算',
      decCol: '十进制',
      hexCol: '十六进制',
      binCol: '二进制（4 位分组）',
    }
  }, [language])

  const getErrorMessage = (base: BaseType, res: BaseParseResult): string => {
    switch (base) {
      case 'bin':
        return ui.errBin(res.badChar)
      case 'oct':
        return ui.errOct(res.badChar)
      case 'dec':
        return ui.errDec(res.badChar)
      case 'hex':
        return ui.errHex(res.badChar)
    }
  }

  const handleBaseChange = (base: BaseType, raw: string) => {
    const parsed = parseBaseInput(base, raw)

    if (parsed.status === 'ok' && parsed.value !== undefined) {
      const nextVal = parsed.value
      const formatted = formatAllBases(nextVal, hexUppercase)
      formatted[base] = raw
      setInputs(formatted)
      setCurrentValue(nextVal)
      setErrors({})
      return
    }

    if (parsed.status === 'empty') {
      setInputs({ bin: '', oct: '', dec: '', hex: '' })
      setCurrentValue(null)
      setErrors({})
      return
    }

    if (parsed.status === 'partial') {
      // Allow typing '-', '+', '0x', '0b', '0o' without clobbering other valid boxes or flashing errors
      setInputs(prev => ({ ...prev, [base]: raw }))
      setErrors(prev => {
        const next = { ...prev }
        delete next[base]
        return next
      })
      return
    }

    // Invalid character: mark active input red with readable error, keep other valid values intact!
    setInputs(prev => ({ ...prev, [base]: raw }))
    setErrors(prev => ({ ...prev, [base]: getErrorMessage(base, parsed) }))
  }

  const applyExample = (example: BaseExample, idx?: number) => {
    const formatted = formatAllBases(example.value, hexUppercase)
    if (example.base === 'hex') {
      formatted.hex = hexUppercase ? example.input.toUpperCase().replace(/^0X/, '0x') : example.input.toLowerCase()
    }
    setInputs(formatted)
    setCurrentValue(example.value)
    setErrors({})
    if (typeof idx === 'number') {
      setExampleIndex(idx)
    }
  }

  const handleCycleExample = () => {
    const nextIdx = (exampleIndex + 1) % BASE_EXAMPLES.length
    applyExample(BASE_EXAMPLES[nextIdx], nextIdx)
  }

  const handleToggleHexCase = () => {
    const nextUpper = !hexUppercase
    setHexUppercase(nextUpper)
    if (currentValue !== null && !errors.hex) {
      setInputs(prev => ({
        ...prev,
        hex: formatBaseValue(currentValue, 'hex', nextUpper),
      }))
    }
  }

  const handleClear = () => {
    setInputs({ bin: '', oct: '', dec: '', hex: '' })
    setCurrentValue(null)
    setErrors({})
  }

  const handleNegate = () => {
    if (currentValue === null) return
    const nextVal = -currentValue
    setInputs(formatAllBases(nextVal, hexUppercase))
    setCurrentValue(nextVal)
    setErrors({})
  }

  const operandBParsed = useMemo(() => parseFlexibleOperand(operandBInput), [operandBInput])

  const handleSwapOperands = () => {
    if (currentValue === null || operandBParsed.status !== 'ok' || operandBParsed.value === undefined) {
      return
    }
    const prevA = currentValue
    const prevB = operandBParsed.value
    setInputs(formatAllBases(prevB, hexUppercase))
    setCurrentValue(prevB)
    setErrors({})
    setOperandBInput('0x' + (prevA < 0n ? '-' : '') + (prevA < 0n ? -prevA : prevA).toString(16).toUpperCase())
  }

  const groupedBin = useMemo(
    () => (currentValue !== null ? formatGroupedBinary(currentValue) : ''),
    [currentValue]
  )

  const twosRows = useMemo(
    () => (currentValue !== null ? getTwosComplementRows(currentValue) : []),
    [currentValue]
  )

  const asciiInfo = useMemo(
    () => (currentValue !== null ? getAsciiMapping(currentValue) : null),
    [currentValue]
  )

  const bitwiseOps = useMemo(() => {
    if (currentValue === null || operandBParsed.status !== 'ok' || operandBParsed.value === undefined) {
      return null
    }
    return computeBitwiseOps(currentValue, operandBParsed.value, shiftAmount, bitwiseWidth)
  }, [currentValue, operandBParsed, shiftAmount, bitwiseWidth])

  const signText =
    currentValue === null
      ? ''
      : currentValue > 0n
        ? ui.signPositive
        : currentValue < 0n
          ? ui.signNegative
          : ui.signZero

  const bitLength =
    currentValue === null
      ? 0
      : currentValue === 0n
        ? 1
        : (currentValue < 0n ? -currentValue : currentValue).toString(2).length

  const baseCards: Array<{
    key: BaseType
    label: string
    placeholder: string
    hint: string
    boxClass: string
    labelClass: string
  }> = [
    {
      key: 'bin',
      label: ui.binLabel,
      placeholder: ui.binPlaceholder,
      hint: ui.binHint,
      boxClass: 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900',
      labelClass: 'text-emerald-700 dark:text-emerald-300',
    },
    {
      key: 'oct',
      label: ui.octLabel,
      placeholder: ui.octPlaceholder,
      hint: ui.octHint,
      boxClass: 'bg-amber-50/50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900',
      labelClass: 'text-amber-700 dark:text-amber-300',
    },
    {
      key: 'dec',
      label: ui.decLabel,
      placeholder: ui.decPlaceholder,
      hint: ui.decHint,
      boxClass: 'bg-brand-50/50 dark:bg-brand-950/20 border-brand-200 dark:border-brand-900',
      labelClass: 'text-brand-700 dark:text-brand-300',
    },
    {
      key: 'hex',
      label: ui.hexLabel,
      placeholder: ui.hexPlaceholder,
      hint: ui.hexHint,
      boxClass: 'bg-purple-50/50 dark:bg-purple-950/20 border-purple-200 dark:border-purple-900',
      labelClass: 'text-purple-700 dark:text-purple-300',
    },
  ]

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* Top Action Bar & Examples */}
        <div className="card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">
              <Sparkles className="w-3.5 h-3.5 text-brand-500" />
              {ui.examplesLabel}
            </span>
            {BASE_EXAMPLES.map((ex, idx) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => applyExample(ex, idx)}
                className="btn-secondary btn-sm font-mono"
              >
                {ex.label}
              </button>
            ))}
            <button
              type="button"
              onClick={handleCycleExample}
              className="btn-ghost btn-sm"
              title={ui.cycleExample}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{ui.cycleExample}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleHexCase}
              className="btn-secondary btn-sm font-mono"
            >
              {hexUppercase ? ui.hexCaseUpper : ui.hexCaseLower}
            </button>
            <button
              type="button"
              onClick={handleNegate}
              disabled={currentValue === null || currentValue === 0n}
              className="btn-secondary btn-sm"
            >
              {ui.negate}
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="btn-ghost btn-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{ui.clear}</span>
            </button>
          </div>
        </div>

        {/* 4 Synchronized Base Inputs */}
        <div className="card p-5 sm:p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
            {baseCards.map(card => {
              const errMsg = errors[card.key]
              const val = inputs[card.key]
              return (
                <div
                  key={card.key}
                  className={`p-4 rounded-xl border transition-colors ${
                    errMsg
                      ? 'bg-red-50/60 dark:bg-red-950/20 border-red-400 dark:border-red-700'
                      : card.boxClass
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <label
                      htmlFor={`base-input-${card.key}`}
                      className={`font-semibold text-sm ${
                        errMsg ? 'text-red-700 dark:text-red-300' : card.labelClass
                      }`}
                    >
                      {card.label}
                    </label>
                    <CopyButton text={val} />
                  </div>
                  <input
                    id={`base-input-${card.key}`}
                    type="text"
                    value={val}
                    onChange={e => handleBaseChange(card.key, e.target.value)}
                    placeholder={card.placeholder}
                    spellCheck={false}
                    autoComplete="off"
                    aria-invalid={Boolean(errMsg)}
                    className={`input-field font-mono font-semibold text-base sm:text-lg ${
                      errMsg
                        ? 'border-red-500 dark:border-red-500 focus:border-red-500 focus:ring-red-500/30 text-red-700 dark:text-red-300'
                        : ''
                    }`}
                  />
                  {errMsg ? (
                    <p className="error-text text-xs mt-2" role="alert">
                      <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                      <span>{errMsg}</span>
                    </p>
                  ) : (
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">{card.hint}</p>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {currentValue === null ? (
          <div className="card p-6 text-center text-sm text-gray-500 dark:text-gray-400">
            {ui.emptyNotice}
          </div>
        ) : (
          <>
            {/* 4-Bit Grouped Binary & Summary */}
            <div className="card p-5 sm:p-6 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Binary className="w-4 h-4 text-emerald-500" />
                  <h2 className="font-semibold text-base">{ui.groupedTitle}</h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="badge bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                    {ui.signLabel}: {signText}
                  </span>
                  <span className="badge bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                    {ui.bitLength}: {bitLength} {ui.bitsUnit}
                  </span>
                  <CopyButton text={groupedBin} label={ui.groupedCopy} />
                </div>
              </div>
              <div className="p-3.5 rounded-lg bg-gray-50 dark:bg-gray-950 border font-mono text-sm sm:text-base tracking-wider break-all select-all">
                {groupedBin}
              </div>
            </div>

            {/* 8 / 16 / 32 / 64-bit Two's Complement */}
            <div className="card p-5 sm:p-6 flex flex-col gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-brand-500" />
                  <h2 className="font-semibold text-base">{ui.twosTitle}</h2>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{ui.twosSubtitle}</p>
              </div>

              <div className="flex flex-col gap-3">
                {twosRows.map(row => (
                  <div
                    key={row.bits}
                    className="p-3.5 sm:p-4 rounded-xl border bg-gray-50/70 dark:bg-gray-950/50 flex flex-col gap-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-sm px-2.5 py-0.5 rounded-md bg-brand-100 dark:bg-brand-950/70 text-brand-700 dark:text-brand-300">
                          {row.bits}
                          {ui.bitsUnit}
                        </span>
                        <span className="font-mono text-xs px-2 py-0.5 rounded bg-purple-100/80 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300">
                          {row.hex}
                        </span>
                        {row.fitsSigned ? (
                          <span className="badge bg-green-100 dark:bg-green-950/60 text-green-700 dark:text-green-300">
                            {ui.fitsSigned}
                          </span>
                        ) : row.fitsUnsigned ? (
                          <span className="badge bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
                            {ui.fitsUnsignedOnly}
                          </span>
                        ) : (
                          <span className="badge bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300">
                            {ui.overflowTruncated}
                          </span>
                        )}
                      </div>
                      <CopyButton text={row.groupedBinary} />
                    </div>

                    <div className="font-mono text-xs sm:text-sm tracking-wide break-all leading-relaxed text-gray-800 dark:text-gray-200 bg-white dark:bg-gray-900 px-3 py-2 rounded-lg border">
                      {row.groupedBinary}
                    </div>

                    <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-gray-500 dark:text-gray-400 font-mono">
                      <span>
                        {ui.signedVal}:{' '}
                        <strong className="text-gray-800 dark:text-gray-200">
                          {row.signedValue.toString(10)}
                        </strong>
                      </span>
                      <span>
                        {ui.unsignedVal}:{' '}
                        <strong className="text-gray-800 dark:text-gray-200">
                          {row.unsignedValue.toString(10)}
                        </strong>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ASCII Mapping */}
            {asciiInfo && (
              <div className="card p-5 sm:p-6 flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-semibold text-base">{ui.asciiTitle}</h2>
                  {asciiInfo.isSingleAscii && asciiInfo.singleByte ? (
                    asciiInfo.singleByte.isPrintable ? (
                      <div className="flex items-center gap-2">
                        <span className="badge bg-green-100 dark:bg-green-950/60 text-green-700 dark:text-green-300">
                          {ui.asciiPrintable}
                        </span>
                        <span className="font-mono font-bold text-base px-2.5 py-0.5 rounded-md border bg-gray-50 dark:bg-gray-900">
                          {asciiInfo.singleByte.byte === 32 ? "' ' (SPACE)" : `'${asciiInfo.singleByte.char}'`}
                        </span>
                        <CopyButton text={asciiInfo.singleByte.char} />
                      </div>
                    ) : (
                      <span className="badge bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
                        {ui.asciiControl}: {asciiInfo.singleByte.controlName ?? ui.asciiNonPrintable}
                      </span>
                    )
                  ) : (
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {ui.asciiOutOfRange}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400">
                    <span>
                      {ui.asciiBytesTitle}
                      {asciiInfo.truncatedBytes ? ` (${ui.asciiTruncatedNote})` : ''}
                    </span>
                    <div className="flex items-center gap-2">
                      <span>
                        {ui.asciiSummaryLabel}:{' '}
                        <code className="font-mono px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200">
                          {asciiInfo.printableSummary}
                        </code>
                      </span>
                      <CopyButton text={asciiInfo.printableSummary} />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {asciiInfo.bytes.map((b, idx) => (
                      <div
                        key={`${b.hex}-${idx}`}
                        className={`px-2.5 py-1.5 rounded-lg border font-mono text-xs flex flex-col items-center min-w-[58px] ${
                          b.isPrintable
                            ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800'
                            : 'bg-gray-50 dark:bg-gray-950/60 border-gray-200 dark:border-gray-800 text-gray-500'
                        }`}
                      >
                        <span className="font-bold text-sm text-gray-900 dark:text-gray-100">
                          {b.isPrintable
                            ? b.byte === 32
                              ? 'SP'
                              : b.char
                            : b.controlName ?? '·'}
                        </span>
                        <span className="text-[11px] opacity-80">{b.hex}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Bitwise Operations Inspector */}
            <div className="card p-5 sm:p-6 flex flex-col gap-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Calculator className="w-4 h-4 text-purple-500" />
                    <h2 className="font-semibold text-base">{ui.bitwiseTitle}</h2>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {ui.bitwiseSubtitle}
                  </p>
                </div>

                {/* Width Selector */}
                <div className="flex flex-wrap gap-1.5">
                  {(['bigint', 8, 16, 32, 64] as BitwiseWidth[]).map(w => (
                    <button
                      key={String(w)}
                      type="button"
                      onClick={() => setBitwiseWidth(w)}
                      className={`btn-sm rounded-lg border font-mono text-xs transition-colors ${
                        bitwiseWidth === w
                          ? 'bg-brand-600 text-white border-brand-600'
                          : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                      }`}
                    >
                      {w === 'bigint' ? ui.widthBigInt : `${w}${ui.bitsUnit}`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Operands Row */}
              <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr_auto] gap-3 items-end">
                <div>
                  <label className="label text-xs">{ui.operandA}</label>
                  <div className="input-field font-mono bg-gray-50 dark:bg-gray-950 text-gray-700 dark:text-gray-300 truncate">
                    {currentValue.toString(10)} (0x
                    {(currentValue < 0n ? '-' : '') +
                      (currentValue < 0n ? -currentValue : currentValue)
                        .toString(16)
                        .toUpperCase()}
                    )
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSwapOperands}
                  disabled={operandBParsed.status !== 'ok'}
                  className="btn-secondary btn-sm h-[38px]"
                  title={ui.swapAB}
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  <span className="md:hidden lg:inline">{ui.swapAB}</span>
                </button>

                <div>
                  <label htmlFor="bitwise-operand-b" className="label text-xs">
                    {ui.operandB}
                  </label>
                  <input
                    id="bitwise-operand-b"
                    type="text"
                    value={operandBInput}
                    onChange={e => setOperandBInput(e.target.value)}
                    placeholder="0xFF / 255 / 0b1010"
                    spellCheck={false}
                    className={`input-field font-mono ${
                      operandBParsed.status === 'error'
                        ? 'border-red-500 focus:border-red-500 focus:ring-red-500/30'
                        : ''
                    }`}
                  />
                </div>

                <div className="w-full md:w-28">
                  <label htmlFor="bitwise-shift" className="label text-xs">
                    {ui.shiftBits} (n)
                  </label>
                  <input
                    id="bitwise-shift"
                    type="number"
                    min={0}
                    max={64}
                    value={shiftAmount}
                    onChange={e => {
                      const n = Number(e.target.value)
                      setShiftAmount(Number.isFinite(n) ? Math.max(0, Math.min(64, n)) : 0)
                    }}
                    className="input-field font-mono"
                  />
                </div>
              </div>

              {operandBParsed.status === 'error' && (
                <p className="error-text text-xs mt-0" role="alert">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>{ui.errOperandB}</span>
                </p>
              )}

              {bitwiseOps && (
                <>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="badge bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-mono">
                      {ui.bitLength} (A): {bitwiseOps.bitLength} {ui.bitsUnit}
                    </span>
                    {bitwiseOps.popCount !== null && (
                      <span className="badge bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 font-mono">
                        {ui.popCount} (A): {bitwiseOps.popCount}
                      </span>
                    )}
                  </div>

                  <div className="overflow-x-auto border rounded-xl">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr className="bg-gray-50 dark:bg-gray-950/70 border-b text-gray-500 dark:text-gray-400">
                          <th className="py-2.5 px-3 font-medium whitespace-nowrap">{ui.opCol}</th>
                          <th className="py-2.5 px-3 font-medium whitespace-nowrap">{ui.decCol}</th>
                          <th className="py-2.5 px-3 font-medium whitespace-nowrap">{ui.hexCol}</th>
                          <th className="py-2.5 px-3 font-medium">{ui.binCol}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y font-mono">
                        {[
                          { label: 'A & B (AND)', val: bitwiseOps.and },
                          { label: 'A | B (OR)', val: bitwiseOps.or },
                          { label: 'A ^ B (XOR)', val: bitwiseOps.xor },
                          { label: '~A (NOT)', val: bitwiseOps.notA },
                          { label: `A << ${shiftAmount} (SHL)`, val: bitwiseOps.shl },
                          { label: `A >> ${shiftAmount} (SHR)`, val: bitwiseOps.shr },
                        ].map(item => {
                          const decStr = item.val.toString(10)
                          const hexStr =
                            (item.val < 0n ? '-' : '') +
                            '0x' +
                            (item.val < 0n ? -item.val : item.val)
                              .toString(16)
                              .toUpperCase()
                          const binGrouped = formatGroupedBinary(item.val)
                          return (
                            <tr
                              key={item.label}
                              className="hover:bg-gray-50/70 dark:hover:bg-gray-900/60"
                            >
                              <td className="py-2.5 px-3 font-semibold text-gray-800 dark:text-gray-200 whitespace-nowrap">
                                {item.label}
                              </td>
                              <td className="py-2.5 px-3 whitespace-nowrap">
                                <div className="inline-flex items-center gap-1">
                                  <span>{decStr}</span>
                                  <CopyButton text={decStr} />
                                </div>
                              </td>
                              <td className="py-2.5 px-3 whitespace-nowrap text-purple-700 dark:text-purple-300">
                                <div className="inline-flex items-center gap-1">
                                  <span>{hexStr}</span>
                                  <CopyButton text={hexStr} />
                                </div>
                              </td>
                              <td className="py-2.5 px-3 break-all text-emerald-700 dark:text-emerald-300">
                                <div className="inline-flex items-center gap-1">
                                  <span>{binGrouped}</span>
                                  <CopyButton text={binGrouped} />
                                </div>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </ToolPage>
  )
}
