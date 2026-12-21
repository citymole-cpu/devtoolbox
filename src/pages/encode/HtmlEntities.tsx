import { useCallback, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowLeftRight,
  ChevronDown,
  ChevronUp,
  Code2,
  Info,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  COMMON_ENTITY_REFERENCE,
  DEFAULT_ENCODE_OPTIONS,
  HTML_ENTITY_PRESETS,
  decodeHtmlEntities,
  encodeHtmlEntities,
  type HtmlEntityDirection,
  type HtmlEntityEncodeMode,
  type HtmlEntityPreset,
  type InvalidHtmlEntity,
} from '../../lib/htmlEntityEncoder'

type UiLang = 'zh-CN' | 'en-US' | 'ja-JP'

export default function HtmlEntities() {
  const { language: appLang } = useI18n()
  const lang: UiLang =
    appLang === 'en-US' || appLang === 'ja-JP' ? appLang : 'zh-CN'

  const [direction, setDirection] = useState<HtmlEntityDirection>('encode')
  const [mode, setMode] = useState<HtmlEntityEncodeMode>(DEFAULT_ENCODE_OPTIONS.mode)
  const [encodeNonAscii, setEncodeNonAscii] = useState<boolean>(
    DEFAULT_ENCODE_OPTIONS.encodeNonAscii
  )
  const [input, setInput] = useState<string>('')
  const [showRefTable, setShowRefTable] = useState<boolean>(false)

  const encodeResult = useMemo(
    () =>
      direction === 'encode'
        ? encodeHtmlEntities(input, { mode, encodeNonAscii })
        : null,
    [direction, input, mode, encodeNonAscii]
  )

  const decodeResult = useMemo(
    () => (direction === 'decode' ? decodeHtmlEntities(input) : null),
    [direction, input]
  )

  const output = direction === 'encode' ? encodeResult?.output ?? '' : decodeResult?.output ?? ''
  const isEmpty = input.length === 0

  const ui = useMemo(() => {
    if (lang === 'en-US') {
      return {
        directionLabel: 'Operation',
        encode: 'Encode',
        decode: 'Decode',
        swap: 'Swap Input / Output',
        reset: 'Reset',
        presetsLabel: 'Quick Examples',
        presetNames: {
          'html-snippet': 'HTML Tags & Quotes',
          'symbols-named': 'Named Symbols (© € —)',
          'emoji-unicode': 'CJK & Emoji (Hex)',
          'mixed-decode': 'Decode Mixed Entities',
          'invalid-decode': 'Decode Invalid Entities',
        } as Record<string, string>,
        modeLabel: 'Encoding Mode',
        modes: [
          { id: 'special' as const, label: 'Special Only', hint: '< > & " \'' },
          { id: 'named' as const, label: 'Named Entities', hint: '&amp; &copy;' },
          { id: 'decimal' as const, label: 'Decimal Numeric', hint: '&#60; &#128640;' },
          { id: 'hex' as const, label: 'Hex Numeric', hint: '&#x3C; &#x1F680;' },
        ],
        nonAsciiLabel: 'Encode all non-ASCII characters (CJK, accented letters, Emoji by code point)',
        inputTitle: direction === 'encode' ? 'Plain Text / Raw HTML' : 'HTML Entities Input',
        outputTitle: direction === 'encode' ? 'Encoded HTML Entities' : 'Decoded Text',
        inputPlaceholder:
          direction === 'encode'
            ? 'Enter raw HTML or text (e.g. <div class="hi">Hello 🚀</div>)...'
            : 'Enter HTML entities to decode (e.g. &lt;div&gt;&copy; &#x1F680; &amp; more)...',
        outputPlaceholder: 'Result will appear here...',
        emptyNotice: 'Enter text or choose a quick example above to start converting.',
        copyOutput: 'Copy Output',
        statInputChars: 'Input Chars',
        statCodePoints: 'Code Points',
        statOutputChars: 'Output Chars',
        statConverted: direction === 'encode' ? 'Encoded' : 'Decoded',
        statNamed: 'Named',
        statDecimal: 'Decimal',
        statHex: 'Hex',
        statInvalid: 'Invalid Kept',
        invalidTitle: (count: number) =>
          `${count} invalid or unknown ${count === 1 ? 'entity' : 'entities'} detected and preserved verbatim:`,
        invalidReason: (reason: InvalidHtmlEntity['reason']) => {
          switch (reason) {
            case 'unknown_name':
              return 'unknown named entity'
            case 'invalid_syntax':
              return 'invalid numeric syntax'
            case 'out_of_range':
              return 'code point out of Unicode range'
            case 'surrogate':
              return 'disallowed surrogate code point'
            case 'nul_codepoint':
              return 'disallowed NUL (U+0000)'
          }
        },
        refToggle: 'Common HTML Entities Quick Reference',
        refChar: 'Char',
        refNamed: 'Named',
        refDecimal: 'Decimal',
        refHex: 'Hex',
        refDesc: 'Description',
        refSpaceLabel: 'NBSP',
        privacyNote:
          'Runs 100% locally in your browser with zero network requests and zero data persistence.',
      }
    }

    if (lang === 'ja-JP') {
      return {
        directionLabel: '変換モード',
        encode: 'エンコード',
        decode: 'デコード',
        swap: '入出力を入替',
        reset: 'リセット',
        presetsLabel: 'クイックサンプル',
        presetNames: {
          'html-snippet': 'HTML タグと引用符',
          'symbols-named': '名前付き記号 (© € —)',
          'emoji-unicode': '日本語・絵文字 (16進)',
          'mixed-decode': '混在エンティティのデコード',
          'invalid-decode': '不正エンティティ検証',
        } as Record<string, string>,
        modeLabel: 'エンコード方式',
        modes: [
          { id: 'special' as const, label: '特殊文字のみ', hint: '< > & " \'' },
          { id: 'named' as const, label: '名前付き実体', hint: '&amp; &copy;' },
          { id: 'decimal' as const, label: '10進数値文字参照', hint: '&#60; &#128640;' },
          { id: 'hex' as const, label: '16進数値文字参照', hint: '&#x3C; &#x1F680;' },
        ],
        nonAsciiLabel: '非 ASCII 文字をすべてエンコード（日本語・絵文字はコードポイント単位）',
        inputTitle: direction === 'encode' ? '元テキスト / HTML' : 'HTML エンティティ入力',
        outputTitle: direction === 'encode' ? 'エンコード結果' : 'デコード結果',
        inputPlaceholder:
          direction === 'encode'
            ? 'HTML やテキストを入力してください（例: <div class="hi">こんにちは 🚀</div>）...'
            : 'デコードしたい HTML エンティティを入力してください（例: &lt;div&gt;&copy; &#x1F680;）...',
        outputPlaceholder: 'ここに変換結果が表示されます...',
        emptyNotice: 'テキストを入力するか、上のクイックサンプルを選択してください。',
        copyOutput: '結果をコピー',
        statInputChars: '入力文字数',
        statCodePoints: 'コードポイント',
        statOutputChars: '出力文字数',
        statConverted: direction === 'encode' ? 'エンコード数' : 'デコード数',
        statNamed: '名前付き',
        statDecimal: '10進',
        statHex: '16進',
        statInvalid: '不正(保持)',
        invalidTitle: (count: number) =>
          `不正または未知のエンティティを ${count} 件検出し、そのまま保持しました：`,
        invalidReason: (reason: InvalidHtmlEntity['reason']) => {
          switch (reason) {
            case 'unknown_name':
              return '未知の名前付きエンティティ'
            case 'invalid_syntax':
              return '数値文字参照の構文エラー'
            case 'out_of_range':
              return 'Unicode 範囲外'
            case 'surrogate':
              return 'サロゲート領域（無効）'
            case 'nul_codepoint':
              return 'NUL 文字（U+0000 無効）'
          }
        },
        refToggle: 'よく使う HTML エンティティ早見表',
        refChar: '文字',
        refNamed: '名前付き',
        refDecimal: '10進',
        refHex: '16進',
        refDesc: '説明',
        refSpaceLabel: 'NBSP',
        privacyNote:
          'すべての変換処理はブラウザ内で完結し、外部通信や入力データの保存は一切行いません。',
      }
    }

    return {
      directionLabel: '转换方向',
      encode: '编码',
      decode: '解码',
      swap: '交换输入输出',
      reset: '重置',
      presetsLabel: '快捷示例',
      presetNames: {
        'html-snippet': 'HTML 标签与引号',
        'symbols-named': '命名符号（© € —）',
        'emoji-unicode': '中文与 Emoji（十六进制）',
        'mixed-decode': '混合实体解码',
        'invalid-decode': '含非法实体解码',
      } as Record<string, string>,
      modeLabel: '编码模式',
      modes: [
        { id: 'special' as const, label: '仅转义特殊字符', hint: '< > & " \'' },
        { id: 'named' as const, label: '命名实体', hint: '&amp; &copy;' },
        { id: 'decimal' as const, label: '十进制数字实体', hint: '&#60; &#128640;' },
        { id: 'hex' as const, label: '十六进制数字实体', hint: '&#x3C; &#x1F680;' },
      ],
      nonAsciiLabel: '非 ASCII 字符全编码（中文、重音字母及 Emoji 按 Unicode 码点编码）',
      inputTitle: direction === 'encode' ? '原始文本 / HTML' : 'HTML 实体文本',
      outputTitle: direction === 'encode' ? 'HTML 实体编码结果' : '解码结果',
      inputPlaceholder:
        direction === 'encode'
          ? '请输入包含特殊字符的文本或 HTML（如 <div class="hi">你好 🚀</div>）...'
          : '请输入混合的命名/十进制/十六进制 HTML 实体（如 &lt;div&gt;&copy; &#x1F680;）...',
      outputPlaceholder: '转换结果将在此实时显示...',
      emptyNotice: '请输入待转换内容，或点击上方快捷示例快速体验。',
      copyOutput: '复制结果',
      statInputChars: '输入字符',
      statCodePoints: 'Unicode 码点',
      statOutputChars: '输出字符',
      statConverted: direction === 'encode' ? '已编码' : '已解码',
      statNamed: '命名实体',
      statDecimal: '十进制',
      statHex: '十六进制',
      statInvalid: '非法实体(原样保留)',
      invalidTitle: (count: number) =>
        `检测到 ${count} 处非法或未知 HTML 实体，已按原样保留：`,
      invalidReason: (reason: InvalidHtmlEntity['reason']) => {
        switch (reason) {
          case 'unknown_name':
            return '未知命名实体'
          case 'invalid_syntax':
            return '数字实体格式非法'
          case 'out_of_range':
            return '码点超出 Unicode 范围'
          case 'surrogate':
            return '非法代理区码点'
          case 'nul_codepoint':
            return '不允许的 NUL (U+0000)'
        }
      },
      refToggle: '常用 HTML 实体速查表',
      refChar: '字符',
      refNamed: '命名实体',
      refDecimal: '十进制',
      refHex: '十六进制',
      refDesc: '说明',
      refSpaceLabel: 'NBSP',
      privacyNote: '纯前端本地实时计算，零网络请求，不上传、不保存任何用户输入内容。',
    }
  }, [lang, direction])

  const applyPreset = useCallback((preset: HtmlEntityPreset) => {
    setDirection(preset.direction)
    if (preset.mode) setMode(preset.mode)
    if (typeof preset.encodeNonAscii === 'boolean') {
      setEncodeNonAscii(preset.encodeNonAscii)
    }
    setInput(preset.input)
  }, [])

  const handleSwap = useCallback(() => {
    const nextDir: HtmlEntityDirection = direction === 'encode' ? 'decode' : 'encode'
    setDirection(nextDir)
    if (output) {
      setInput(output)
    }
  }, [direction, output])

  const handleReset = useCallback(() => {
    setDirection('encode')
    setMode(DEFAULT_ENCODE_OPTIONS.mode)
    setEncodeNonAscii(DEFAULT_ENCODE_OPTIONS.encodeNonAscii)
    setInput('')
  }, [])

  const invalidEntities = decodeResult?.invalidEntities ?? []

  return (
    <ToolPage>
      <div className="space-y-5">
        {/* Controls Card */}
        <div className="card p-4 sm:p-5 space-y-4">
          {/* Direction & Actions Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {ui.directionLabel}
              </span>
              <div className="inline-flex rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 p-0.5">
                <button
                  type="button"
                  onClick={() => setDirection('encode')}
                  className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors ${
                    direction === 'encode'
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200/70 dark:hover:bg-gray-800'
                  }`}
                >
                  {ui.encode}
                </button>
                <button
                  type="button"
                  onClick={() => setDirection('decode')}
                  className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors ${
                    direction === 'decode'
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200/70 dark:hover:bg-gray-800'
                  }`}
                >
                  {ui.decode}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSwap}
                disabled={isEmpty && !output}
                className="btn-secondary btn-sm inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>{ui.swap}</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="btn-ghost btn-sm inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{ui.reset}</span>
              </button>
            </div>
          </div>

          {/* Encoding Mode & Non-ASCII Toggle */}
          {direction === 'encode' && (
            <div className="space-y-3 pt-2 border-t border-gray-200 dark:border-gray-800">
              <div className="space-y-2">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {ui.modeLabel}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  {ui.modes.map((m) => {
                    const active = mode === m.id
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMode(m.id)}
                        className={`flex flex-col items-start rounded-lg border px-3 py-2 text-left transition-colors ${
                          active
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                            : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/60 text-gray-700 dark:text-gray-300 hover:border-brand-300 dark:hover:border-brand-700'
                        }`}
                      >
                        <span className="text-sm font-medium">{m.label}</span>
                        <span className="text-xs font-mono text-gray-500 dark:text-gray-400 mt-0.5">
                          {m.hint}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <label className="inline-flex items-center gap-2.5 text-sm text-gray-700 dark:text-gray-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={encodeNonAscii}
                  onChange={(e) => setEncodeNonAscii(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
                />
                <span>{ui.nonAsciiLabel}</span>
              </label>
            </div>
          )}

          {/* Quick Presets */}
          <div className="pt-2 border-t border-gray-200 dark:border-gray-800">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 dark:text-gray-400">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                {ui.presetsLabel}:
              </span>
              {HTML_ENTITY_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="px-2.5 py-1 text-xs font-medium rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 text-gray-700 dark:text-gray-300 hover:border-brand-400 dark:hover:border-brand-600 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
                >
                  {ui.presetNames[preset.id] ?? preset.id}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Input / Output Dual Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Input Card */}
          <div className="card p-4 sm:p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="html-entity-input"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-800 dark:text-gray-100"
              >
                <Code2 className="w-4 h-4 text-brand-500" />
                {ui.inputTitle}
              </label>
              <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                {input.length} chars
              </span>
            </div>
            <textarea
              id="html-entity-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={ui.inputPlaceholder}
              rows={9}
              spellCheck={false}
              className="textarea-code w-full min-h-[220px] font-mono text-sm resize-y"
            />
          </div>

          {/* Output Card */}
          <div className="card p-4 sm:p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-800 dark:text-gray-100">
                <Code2 className="w-4 h-4 text-emerald-500" />
                {ui.outputTitle}
              </span>
              <CopyButton text={output} label={ui.copyOutput} />
            </div>
            <textarea
              readOnly
              value={output}
              placeholder={ui.outputPlaceholder}
              rows={9}
              spellCheck={false}
              className="textarea-code w-full min-h-[220px] font-mono text-sm resize-y bg-gray-50/70 dark:bg-gray-900/60"
            />
          </div>
        </div>

        {/* Status / Empty / Invalid Warnings */}
        {isEmpty && (
          <div className="flex items-center gap-2.5 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/60 px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
            <Info className="w-4 h-4 flex-shrink-0 text-brand-500" />
            <span>{ui.emptyNotice}</span>
          </div>
        )}

        {direction === 'decode' && invalidEntities.length > 0 && (
          <div className="rounded-lg border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/30 p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm font-medium text-amber-800 dark:text-amber-300">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{ui.invalidTitle(invalidEntities.length)}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {invalidEntities.slice(0, 20).map((item, idx) => (
                <span
                  key={`${item.index}-${idx}`}
                  className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 dark:border-amber-800 bg-white dark:bg-gray-900/80 px-2 py-0.5 text-xs"
                >
                  <code className="font-mono font-semibold text-amber-700 dark:text-amber-300">
                    {item.raw}
                  </code>
                  <span className="text-gray-500 dark:text-gray-400">
                    ({ui.invalidReason(item.reason)})
                  </span>
                </span>
              ))}
              {invalidEntities.length > 20 && (
                <span className="text-xs text-amber-700 dark:text-amber-400 self-center">
                  +{invalidEntities.length - 20}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Stats Strip */}
        {!isEmpty && (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            <div className="card px-3 py-2.5">
              <div className="text-xs text-gray-500 dark:text-gray-400">{ui.statInputChars}</div>
              <div className="text-base font-semibold font-mono text-gray-900 dark:text-gray-100">
                {direction === 'encode'
                  ? encodeResult?.stats.inputChars ?? 0
                  : decodeResult?.stats.inputChars ?? 0}
              </div>
            </div>
            <div className="card px-3 py-2.5">
              <div className="text-xs text-gray-500 dark:text-gray-400">{ui.statCodePoints}</div>
              <div className="text-base font-semibold font-mono text-gray-900 dark:text-gray-100">
                {direction === 'encode'
                  ? encodeResult?.stats.inputCodePoints ?? 0
                  : decodeResult?.stats.outputCodePoints ?? 0}
              </div>
            </div>
            <div className="card px-3 py-2.5">
              <div className="text-xs text-gray-500 dark:text-gray-400">{ui.statOutputChars}</div>
              <div className="text-base font-semibold font-mono text-gray-900 dark:text-gray-100">
                {direction === 'encode'
                  ? encodeResult?.stats.outputChars ?? 0
                  : decodeResult?.stats.outputChars ?? 0}
              </div>
            </div>
            <div className="card px-3 py-2.5">
              <div className="text-xs text-gray-500 dark:text-gray-400">{ui.statConverted}</div>
              <div className="text-base font-semibold font-mono text-brand-600 dark:text-brand-400">
                {direction === 'encode'
                  ? encodeResult?.stats.encodedCount ?? 0
                  : decodeResult?.stats.decodedCount ?? 0}
              </div>
            </div>
            <div className="card px-3 py-2.5">
              <div className="text-xs text-gray-500 dark:text-gray-400">{ui.statNamed}</div>
              <div className="text-base font-semibold font-mono text-gray-900 dark:text-gray-100">
                {direction === 'encode'
                  ? encodeResult?.stats.namedCount ?? 0
                  : decodeResult?.stats.namedCount ?? 0}
              </div>
            </div>
            <div className="card px-3 py-2.5">
              <div className="text-xs text-gray-500 dark:text-gray-400">{ui.statDecimal}</div>
              <div className="text-base font-semibold font-mono text-gray-900 dark:text-gray-100">
                {direction === 'encode'
                  ? encodeResult?.stats.decimalCount ?? 0
                  : decodeResult?.stats.decimalCount ?? 0}
              </div>
            </div>
            <div className="card px-3 py-2.5">
              <div className="text-xs text-gray-500 dark:text-gray-400">
                {direction === 'decode' && invalidEntities.length > 0
                  ? ui.statInvalid
                  : ui.statHex}
              </div>
              <div
                className={`text-base font-semibold font-mono ${
                  direction === 'decode' && invalidEntities.length > 0
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-gray-900 dark:text-gray-100'
                }`}
              >
                {direction === 'decode' && invalidEntities.length > 0
                  ? decodeResult?.stats.invalidCount ?? 0
                  : direction === 'encode'
                    ? encodeResult?.stats.hexCount ?? 0
                    : decodeResult?.stats.hexCount ?? 0}
              </div>
            </div>
          </div>
        )}

        {/* Collapsible Common Entities Reference */}
        <div className="card overflow-hidden">
          <button
            type="button"
            onClick={() => setShowRefTable((v) => !v)}
            className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
          >
            <span>{ui.refToggle}</span>
            {showRefTable ? (
              <ChevronUp className="w-4 h-4 text-gray-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-gray-400" />
            )}
          </button>
          {showRefTable && (
            <div className="border-t border-gray-200 dark:border-gray-800 overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 dark:bg-gray-900/60 text-xs uppercase text-gray-500 dark:text-gray-400">
                  <tr>
                    <th className="px-4 py-2">{ui.refChar}</th>
                    <th className="px-4 py-2">{ui.refNamed}</th>
                    <th className="px-4 py-2">{ui.refDecimal}</th>
                    <th className="px-4 py-2">{ui.refHex}</th>
                    <th className="px-4 py-2">{ui.refDesc}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
                  {COMMON_ENTITY_REFERENCE.map((item) => (
                    <tr
                      key={item.named}
                      className="hover:bg-gray-50/80 dark:hover:bg-gray-800/40"
                    >
                      <td className="px-4 py-2 font-mono font-semibold text-gray-900 dark:text-gray-100">
                        {item.char === '\u00A0' ? (
                          <span className="text-xs px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400">
                            {ui.refSpaceLabel}
                          </span>
                        ) : (
                          item.char
                        )}
                      </td>
                      <td className="px-4 py-2 font-mono text-brand-600 dark:text-brand-400">
                        {item.named}
                      </td>
                      <td className="px-4 py-2 font-mono text-gray-700 dark:text-gray-300">
                        {item.decimal}
                      </td>
                      <td className="px-4 py-2 font-mono text-gray-700 dark:text-gray-300">
                        {item.hex}
                      </td>
                      <td className="px-4 py-2 text-gray-600 dark:text-gray-400">
                        {lang === 'en-US'
                          ? item.labelEn
                          : lang === 'ja-JP'
                            ? item.labelJa
                            : item.labelZh}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Privacy Notice */}
        <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
          <ShieldCheck className="w-4 h-4 text-emerald-500 flex-shrink-0" />
          <span>{ui.privacyNote}</span>
        </div>
      </div>
    </ToolPage>
  )
}
