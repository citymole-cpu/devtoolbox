import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  Clock,
  Download,
  Fingerprint,
  Info,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import { downloadFile } from '../../lib/utils'
import {
  DEFAULT_NANOID_ALPHABET,
  DEFAULT_NANOID_LENGTH,
  IdGeneratorError,
  MAX_ALPHABET_LENGTH,
  MAX_BATCH_COUNT,
  MAX_NANOID_LENGTH,
  MAX_ULID_TIMESTAMP,
  MIN_ALPHABET_LENGTH,
  MIN_BATCH_COUNT,
  MIN_NANOID_LENGTH,
  NANOID_ALPHABET_PRESETS,
  type DecodedUlid,
  type GeneratedUlidItem,
  type GeneratorMode,
  type IdGeneratorErrorCode,
  calculateNanoIdEntropyBits,
  decodeUlid,
  formatIdsForExport,
  generateNanoIds,
  generateUlids,
  splitAlphabetChars,
} from '../../lib/nanoidUlidGenerator'

const QUICK_COUNTS = [1, 5, 10, 50, 100]
const QUICK_NANOID_LENGTHS = [8, 12, 16, 21, 32]

function toDatetimeLocalValue(ms: number): string {
  const d = new Date(ms)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number, len = 2) => String(n).padStart(len, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

export default function NanoidUlidGenerator() {
  const { language } = useI18n()

  const [mode, setMode] = useState<GeneratorMode>('nanoid')

  // NanoID state
  const [nanoLengthInput, setNanoLengthInput] = useState<string>(String(DEFAULT_NANOID_LENGTH))
  const [nanoAlphabet, setNanoAlphabet] = useState<string>(DEFAULT_NANOID_ALPHABET)
  const [nanoCountInput, setNanoCountInput] = useState<string>('10')
  const [nanoResults, setNanoResults] = useState<string[]>([])
  const [nanoError, setNanoError] = useState<{ code: IdGeneratorErrorCode; detail?: string } | null>(
    null
  )

  // ULID state
  const [ulidCountInput, setUlidCountInput] = useState<string>('10')
  const [ulidMonotonic, setUlidMonotonic] = useState<boolean>(true)
  const [useCustomTimestamp, setUseCustomTimestamp] = useState<boolean>(false)
  const [customTimestampInput, setCustomTimestampInput] = useState<string>(() => String(Date.now()))
  const [ulidResults, setUlidResults] = useState<GeneratedUlidItem[]>([])
  const [ulidError, setUlidError] = useState<{ code: IdGeneratorErrorCode; detail?: string } | null>(
    null
  )

  // ULID decoder inspector state
  const [inspectInput, setInspectInput] = useState<string>('')

  const initializedRef = useRef(false)

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        tabNanoid: 'NanoID Generator',
        tabUlid: 'ULID Generator',
        quickPresets: 'Quick Presets',
        reset: 'Reset',
        generate: 'Generate',
        configTitle: 'Configuration',
        lengthLabel: 'ID Length',
        lengthRange: `${MIN_NANOID_LENGTH}–${MAX_NANOID_LENGTH}`,
        alphabetLabel: 'Custom Alphabet',
        alphabetMeta: (chars: number, bits: number) =>
          `${chars} unique chars · ~${bits.toFixed(1)} bits entropy`,
        alphabetPlaceholder: 'Enter 2–256 unique characters',
        alphabetPresetsLabel: 'Alphabet Presets',
        presetNames: {
          'url-safe': 'URL-Safe (64)',
          alphanumeric: 'Alphanumeric (62)',
          'no-lookalikes': 'No Lookalikes (49)',
          'lowercase-alnum': 'Lowercase (36)',
          'hex-lower': 'Hex (16)',
          numeric: 'Numeric (10)',
        } as Record<string, string>,
        nanoQuickPresets: [
          { label: 'Default (21 · URL-Safe)', length: 21, alphabet: DEFAULT_NANOID_ALPHABET, count: 10 },
          { label: 'Short Invite (10 · No Lookalikes)', length: 10, alphabet: NANOID_ALPHABET_PRESETS[2].alphabet, count: 10 },
          { label: 'Token (32 · Hex)', length: 32, alphabet: NANOID_ALPHABET_PRESETS[4].alphabet, count: 5 },
          { label: 'PIN Code (6 · Numeric)', length: 6, alphabet: NANOID_ALPHABET_PRESETS[5].alphabet, count: 10 },
        ],
        ulidQuickPresets: [
          { label: 'Monotonic Batch (10 · Now)', count: 10, monotonic: true, customTs: false, ts: '' },
          { label: 'Fixed Epoch (2026-01-01 UTC)', count: 5, monotonic: true, customTs: true, ts: '1767225600000' },
          { label: 'Non-Monotonic (10 · Now)', count: 10, monotonic: false, customTs: false, ts: '' },
          { label: 'Large Batch (100 · Monotonic)', count: 100, monotonic: true, customTs: false, ts: '' },
        ],
        countLabel: 'Batch Count',
        countRange: `${MIN_BATCH_COUNT}–${MAX_BATCH_COUNT}`,
        monotonicLabel: 'Monotonic Mode (Strictly Increasing)',
        monotonicDesc:
          'When multiple ULIDs share the same millisecond, the 80-bit random segment increments by 1 to guarantee strict lexicographical sort order.',
        customTsLabel: 'Custom Timestamp (ms)',
        customTsDesc: `Specify a 48-bit Unix millisecond timestamp (0 – ${MAX_ULID_TIMESTAMP}).`,
        useNow: 'Now',
        unixMsPlaceholder: 'Unix timestamp in milliseconds',
        outputTitle: 'Generated IDs',
        totalBadge: (n: number) => `${n} item${n === 1 ? '' : 's'}`,
        copyAll: 'Copy All',
        downloadTxt: 'Download .txt',
        emptyOutput: 'Click "Generate" to create IDs.',
        decodedTimeLabel: 'Decoded Time',
        inspectTitle: 'ULID Timestamp Decoder',
        inspectPlaceholder: 'Paste a 26-char ULID (e.g. 01ARYZ6S41TSV4RRFFQ69G5FAV) to decode...',
        inspectTimePart: '48-bit Time (10 chars)',
        inspectRandomPart: '80-bit Random (16 chars)',
        inspectUtc: 'UTC (ISO 8601)',
        inspectMs: 'Unix ms',
        compareTitle: 'NanoID vs ULID: Differences & Use Cases',
        compareCols: {
          feature: 'Dimension',
          nanoid: 'NanoID',
          ulid: 'ULID',
        },
        compareRows: [
          ['Default Format', '21 chars (URL-safe A-Za-z0-9_-)', '26 chars (Crockford Base32, case-insensitive)'],
          ['Bit Structure', '126 bits random (default 21×6 bits)', '128 bits = 48-bit ms timestamp + 80-bit random'],
          ['Lexicographical Sort', 'No (purely random)', 'Yes (chronologically sortable, monotonic option)'],
          ['Customization', 'Adjustable length & custom alphabet', 'Fixed 26-char spec (excludes I, L, O, U)'],
          ['Best Use Cases', 'Short URLs, frontend keys, invite codes, compact tokens', 'Database primary keys, B-Tree indexes, event logs, distributed tracing'],
        ],
        securityNote:
          'Generated 100% locally using Web Crypto API (crypto.getRandomValues) — never Math.random. No data leaves your browser.',
        errors: {
          CRYPTO_UNAVAILABLE: 'Web Crypto API (crypto.getRandomValues) is unavailable in this environment.',
          INVALID_LENGTH: 'ID length must be a valid integer.',
          LENGTH_OUT_OF_RANGE: `ID length must be between ${MIN_NANOID_LENGTH} and ${MAX_NANOID_LENGTH}.`,
          EMPTY_ALPHABET: 'Alphabet cannot be empty.',
          ALPHABET_TOO_SHORT: `Alphabet must contain at least ${MIN_ALPHABET_LENGTH} characters.`,
          ALPHABET_TOO_LONG: `Alphabet cannot exceed ${MAX_ALPHABET_LENGTH} characters.`,
          ALPHABET_DUPLICATE_CHARS: 'Alphabet contains duplicate characters',
          INVALID_COUNT: 'Batch count must be a valid integer.',
          COUNT_OUT_OF_RANGE: `Batch count must be between ${MIN_BATCH_COUNT} and ${MAX_BATCH_COUNT}.`,
          INVALID_TIMESTAMP: 'Timestamp must be a valid integer in milliseconds.',
          TIMESTAMP_OUT_OF_RANGE: `Timestamp must be between 0 and ${MAX_ULID_TIMESTAMP} (48-bit ms).`,
          ULID_MONOTONIC_OVERFLOW: 'Monotonic random segment overflowed (80-bit max reached within the same millisecond).',
          INVALID_ULID_LENGTH: 'ULID must be exactly 26 characters long.',
          INVALID_ULID_CHAR: 'ULID contains invalid Crockford Base32 character (I, L, O, U are disallowed)',
          INVALID_ULID_TIME_OVERFLOW: 'ULID timestamp exceeds 48-bit maximum (first character must be 0–7).',
        } as Record<IdGeneratorErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        tabNanoid: 'NanoID 生成',
        tabUlid: 'ULID 生成',
        quickPresets: 'クイックプリセット',
        reset: 'リセット',
        generate: '生成',
        configTitle: '生成設定',
        lengthLabel: 'ID 長さ',
        lengthRange: `${MIN_NANOID_LENGTH}–${MAX_NANOID_LENGTH}`,
        alphabetLabel: 'カスタム文字セット',
        alphabetMeta: (chars: number, bits: number) =>
          `${chars} 文字（重複なし）· 約 ${bits.toFixed(1)} bits エントロピー`,
        alphabetPlaceholder: '2〜256 文字の重複しない文字を入力',
        alphabetPresetsLabel: '文字セットプリセット',
        presetNames: {
          'url-safe': 'URL 安全 (64)',
          alphanumeric: '英数字 (62)',
          'no-lookalikes': '誤読文字除外 (49)',
          'lowercase-alnum': '小文字英数字 (36)',
          'hex-lower': '16 進数 (16)',
          numeric: '数字のみ (10)',
        } as Record<string, string>,
        nanoQuickPresets: [
          { label: '標準 (21文字 · URL安全)', length: 21, alphabet: DEFAULT_NANOID_ALPHABET, count: 10 },
          { label: '招待コード (10文字 · 誤読除外)', length: 10, alphabet: NANOID_ALPHABET_PRESETS[2].alphabet, count: 10 },
          { label: 'トークン (32文字 · Hex)', length: 32, alphabet: NANOID_ALPHABET_PRESETS[4].alphabet, count: 5 },
          { label: '認証コード (6文字 · 数字)', length: 6, alphabet: NANOID_ALPHABET_PRESETS[5].alphabet, count: 10 },
        ],
        ulidQuickPresets: [
          { label: '単調増加 (10件 · 現在時刻)', count: 10, monotonic: true, customTs: false, ts: '' },
          { label: '指定時刻例 (2026-01-01 UTC)', count: 5, monotonic: true, customTs: true, ts: '1767225600000' },
          { label: '通常ランダム (10件 · 現在時刻)', count: 10, monotonic: false, customTs: false, ts: '' },
          { label: '大量生成 (100件 · 単調増加)', count: 100, monotonic: true, customTs: false, ts: '' },
        ],
        countLabel: '生成数',
        countRange: `${MIN_BATCH_COUNT}–${MAX_BATCH_COUNT}`,
        monotonicLabel: '単調増加モード（Monotonic）',
        monotonicDesc:
          '同一ミリ秒内で複数生成する際、80 ビット乱数部を +1 して厳密な辞書順ソートを保証します。',
        customTsLabel: 'タイムスタンプ指定（ミリ秒）',
        customTsDesc: `48 ビット Unix ミリ秒タイムスタンプを指定します（0 – ${MAX_ULID_TIMESTAMP}）。`,
        useNow: '現在時刻',
        unixMsPlaceholder: 'Unix ミリ秒タイムスタンプ',
        outputTitle: '生成結果',
        totalBadge: (n: number) => `${n} 件`,
        copyAll: 'すべてコピー',
        downloadTxt: '.txt ダウンロード',
        emptyOutput: '「生成」ボタンを押して ID を作成してください。',
        decodedTimeLabel: 'デコード時刻',
        inspectTitle: 'ULID タイムスタンプデコーダー',
        inspectPlaceholder: '26文字の ULID を貼り付けて時刻を解析（例: 01ARYZ6S41TSV4RRFFQ69G5FAV）...',
        inspectTimePart: '48bit 時刻部 (10文字)',
        inspectRandomPart: '80bit 乱数部 (16文字)',
        inspectUtc: 'UTC (ISO 8601)',
        inspectMs: 'Unix ミリ秒',
        compareTitle: 'NanoID と ULID の違い・使い分け',
        compareCols: {
          feature: '比較項目',
          nanoid: 'NanoID',
          ulid: 'ULID',
        },
        compareRows: [
          ['標準フォーマット', '21 文字（URL 安全 A-Za-z0-9_-）', '26 文字（Crockford Base32・大文字小文字非区別）'],
          ['ビット構成', '126 ビット乱数（既定 21×6 bits）', '128 ビット = 48bit 時刻(ms) + 80bit 乱数'],
          ['時系列ソート', '不可（完全ランダム）', '可能（辞書順＝時系列順、単調増加対応）'],
          ['カスタマイズ性', '長さ・文字セットを自由に設定可能', '仕様固定 26 文字（I, L, O, U 除外）'],
          ['主な用途', '短縮 URL、フロントエンド一意キー、招待コード、短いトークン', 'DB 主キー、B-Tree インデックス、ログ追跡、分散イベント ID'],
        ],
        securityNote:
          'Web Crypto API（crypto.getRandomValues）を使用してブラウザ内で完全にローカル生成します（Math.random 不使用）。',
        errors: {
          CRYPTO_UNAVAILABLE: 'この環境では Web Crypto API（crypto.getRandomValues）が利用できません。',
          INVALID_LENGTH: 'ID の長さは有効な整数で入力してください。',
          LENGTH_OUT_OF_RANGE: `ID の長さは ${MIN_NANOID_LENGTH}〜${MAX_NANOID_LENGTH} の範囲で指定してください。`,
          EMPTY_ALPHABET: '文字セットが空です。',
          ALPHABET_TOO_SHORT: `文字セットは ${MIN_ALPHABET_LENGTH} 文字以上必要です。`,
          ALPHABET_TOO_LONG: `文字セットは ${MAX_ALPHABET_LENGTH} 文字以下にしてください。`,
          ALPHABET_DUPLICATE_CHARS: '文字セットに重複する文字が含まれています',
          INVALID_COUNT: '生成数は有効な整数で入力してください。',
          COUNT_OUT_OF_RANGE: `生成数は ${MIN_BATCH_COUNT}〜${MAX_BATCH_COUNT} の範囲で指定してください。`,
          INVALID_TIMESTAMP: 'タイムスタンプは有効なミリ秒整数で入力してください。',
          TIMESTAMP_OUT_OF_RANGE: `タイムスタンプは 0〜${MAX_ULID_TIMESTAMP}（48bit ms）の範囲で指定してください。`,
          ULID_MONOTONIC_OVERFLOW: '同一ミリ秒内で 80 ビット乱数部が上限に達しました（オーバーフロー）。',
          INVALID_ULID_LENGTH: 'ULID はちょうど 26 文字である必要があります。',
          INVALID_ULID_CHAR: 'Crockford Base32 で無効な文字が含まれています（I, L, O, U は使用不可）',
          INVALID_ULID_TIME_OVERFLOW: 'ULID のタイムスタンプが 48 ビット上限を超えています（先頭文字は 0〜7）。',
        } as Record<IdGeneratorErrorCode, string>,
      }
    }

    return {
      tabNanoid: 'NanoID 生成器',
      tabUlid: 'ULID 生成器',
      quickPresets: '快捷预设',
      reset: '重置',
      generate: '重新生成',
      configTitle: '参数配置',
      lengthLabel: 'ID 长度',
      lengthRange: `${MIN_NANOID_LENGTH}–${MAX_NANOID_LENGTH}`,
      alphabetLabel: '自定义字母表',
      alphabetMeta: (chars: number, bits: number) =>
        `${chars} 个不重复字符 · 约 ${bits.toFixed(1)} bits 熵值`,
      alphabetPlaceholder: '输入 2–256 个不重复字符',
      alphabetPresetsLabel: '常用字母表',
      presetNames: {
        'url-safe': 'URL 安全 (64)',
        alphanumeric: '字母数字 (62)',
        'no-lookalikes': '去易混淆字符 (49)',
        'lowercase-alnum': '小写字母数字 (36)',
        'hex-lower': '十六进制 (16)',
        numeric: '纯数字 (10)',
      } as Record<string, string>,
      nanoQuickPresets: [
        { label: '标准默认 (21 位 URL 安全)', length: 21, alphabet: DEFAULT_NANOID_ALPHABET, count: 10 },
        { label: '邀请码 (10 位去易混淆)', length: 10, alphabet: NANOID_ALPHABET_PRESETS[2].alphabet, count: 10 },
        { label: '令牌 (32 位 Hex)', length: 32, alphabet: NANOID_ALPHABET_PRESETS[4].alphabet, count: 5 },
        { label: '验证码 (6 位纯数字)', length: 6, alphabet: NANOID_ALPHABET_PRESETS[5].alphabet, count: 10 },
      ],
      ulidQuickPresets: [
        { label: '单调批量 (10 个 · 当前时间)', count: 10, monotonic: true, customTs: false, ts: '' },
        { label: '固定时间示例 (2026-01-01 UTC)', count: 5, monotonic: true, customTs: true, ts: '1767225600000' },
        { label: '非单调随机 (10 个 · 当前时间)', count: 10, monotonic: false, customTs: false, ts: '' },
        { label: '大批量演示 (100 个 · 单调递增)', count: 100, monotonic: true, customTs: false, ts: '' },
      ],
      countLabel: '批量数量',
      countRange: `${MIN_BATCH_COUNT}–${MAX_BATCH_COUNT}`,
      monotonicLabel: '单调递增模式（Monotonic）',
      monotonicDesc: '同一毫秒内批量生成时，80 位随机段依次 +1 进位，确保严格按字典序递增。',
      customTsLabel: '指定时间戳生成（毫秒）',
      customTsDesc: `可指定 48 位 Unix 毫秒时间戳（范围 0 – ${MAX_ULID_TIMESTAMP}）。`,
      useNow: '当前时间',
      unixMsPlaceholder: '输入 Unix 毫秒时间戳',
      outputTitle: '生成结果',
      totalBadge: (n: number) => `共 ${n} 条`,
      copyAll: '全部复制',
      downloadTxt: '下载 .txt',
      emptyOutput: '点击上方“重新生成”按钮批量生成 ID。',
      decodedTimeLabel: '解出时间',
      inspectTitle: 'ULID 时间戳解码校验',
      inspectPlaceholder: '粘贴任意 26 位 ULID（如 01ARYZ6S41TSV4RRFFQ69G5FAV）即时解码时间戳...',
      inspectTimePart: '48 位时间段 (10 字符)',
      inspectRandomPart: '80 位随机段 (16 字符)',
      inspectUtc: 'UTC 时间 (ISO 8601)',
      inspectMs: 'Unix 毫秒',
      compareTitle: 'NanoID 与 ULID 区别与适用场景',
      compareCols: {
        feature: '对比维度',
        nanoid: 'NanoID',
        ulid: 'ULID',
      },
      compareRows: [
        ['默认格式', '21 位 URL 安全字符（A-Za-z0-9_-）', '26 位 Crockford Base32（不区分大小写）'],
        ['位宽结构', '默认 126 位纯随机（21×6 bits）', '128 位 = 48 位毫秒时间戳 + 80 位随机'],
        ['可排序性', '无序（纯随机分布）', '按时间字典序可排序（支持单调递增）'],
        ['自定义能力', '长度与字母表均可自由定制', '固定 26 位规范（排除易混淆的 I/L/O/U）'],
        ['适用场景', '短链接、前端唯一键、邀请码、紧凑 Token', '数据库主键、B-Tree 索引、日志/事件追踪、分布式排序 ID'],
      ],
      securityNote:
        '完全在浏览器本地通过 Web Crypto API（crypto.getRandomValues）安全随机生成，不使用 Math.random，不会上传任何数据。',
      errors: {
        CRYPTO_UNAVAILABLE: '当前浏览器环境不支持 Web Crypto API（crypto.getRandomValues）。',
        INVALID_LENGTH: 'ID 长度必须是有效整数。',
        LENGTH_OUT_OF_RANGE: `ID 长度必须在 ${MIN_NANOID_LENGTH} 到 ${MAX_NANOID_LENGTH} 之间。`,
        EMPTY_ALPHABET: '字母表不能为空。',
        ALPHABET_TOO_SHORT: `字母表至少需要包含 ${MIN_ALPHABET_LENGTH} 个字符。`,
        ALPHABET_TOO_LONG: `字母表长度不能超过 ${MAX_ALPHABET_LENGTH} 个字符。`,
        ALPHABET_DUPLICATE_CHARS: '字母表包含重复字符',
        INVALID_COUNT: '批量数量必须是有效整数。',
        COUNT_OUT_OF_RANGE: `批量数量必须在 ${MIN_BATCH_COUNT} 到 ${MAX_BATCH_COUNT} 之间。`,
        INVALID_TIMESTAMP: '时间戳必须是有效的毫秒整数。',
        TIMESTAMP_OUT_OF_RANGE: `时间戳必须在 0 到 ${MAX_ULID_TIMESTAMP}（48 位毫秒范围）之间。`,
        ULID_MONOTONIC_OVERFLOW: '同一毫秒内单调随机段已达 80 位上限（溢出）。',
        INVALID_ULID_LENGTH: 'ULID 长度必须严格为 26 位。',
        INVALID_ULID_CHAR: 'ULID 包含非法 Crockford Base32 字符（不含 I、L、O、U）',
        INVALID_ULID_TIME_OVERFLOW: 'ULID 时间段超出 48 位上限（首字符必须为 0–7）。',
      } as Record<IdGeneratorErrorCode, string>,
    }
  }, [language])

  const formatErrorMessage = useCallback(
    (err: { code: IdGeneratorErrorCode; detail?: string } | null) => {
      if (!err) return ''
      const base = ui.errors[err.code] || err.code
      return err.detail ? `${base}: ${err.detail}` : base
    },
    [ui.errors]
  )

  const runNanoIdGeneration = useCallback(
    (lengthStr: string, alphabet: string, countStr: string) => {
      const parsedLength = lengthStr.trim() === '' ? Number.NaN : Number(lengthStr.trim())
      const parsedCount = countStr.trim() === '' ? Number.NaN : Number(countStr.trim())
      try {
        const ids = generateNanoIds({
          length: parsedLength,
          alphabet,
          count: parsedCount,
        })
        setNanoResults(ids)
        setNanoError(null)
      } catch (e) {
        if (e instanceof IdGeneratorError) {
          setNanoError({ code: e.code, detail: e.detail })
        } else {
          setNanoError({ code: 'CRYPTO_UNAVAILABLE' })
        }
      }
    },
    []
  )

  const runUlidGeneration = useCallback(
    (countStr: string, monotonic: boolean, customTsEnabled: boolean, customTsStr: string) => {
      const parsedCount = countStr.trim() === '' ? Number.NaN : Number(countStr.trim())
      let parsedTs: number | undefined
      if (customTsEnabled) {
        parsedTs = customTsStr.trim() === '' ? Number.NaN : Number(customTsStr.trim())
      }
      try {
        const items = generateUlids({
          count: parsedCount,
          monotonic,
          timestampMs: parsedTs,
        })
        setUlidResults(items)
        setUlidError(null)
      } catch (e) {
        if (e instanceof IdGeneratorError) {
          setUlidError({ code: e.code, detail: e.detail })
        } else {
          setUlidError({ code: 'CRYPTO_UNAVAILABLE' })
        }
      }
    },
    []
  )

  useEffect(() => {
    if (initializedRef.current) return
    initializedRef.current = true
    runNanoIdGeneration(String(DEFAULT_NANOID_LENGTH), DEFAULT_NANOID_ALPHABET, '10')
    runUlidGeneration('10', true, false, '')
  }, [runNanoIdGeneration, runUlidGeneration])

  const handleReset = useCallback(() => {
    if (mode === 'nanoid') {
      setNanoLengthInput(String(DEFAULT_NANOID_LENGTH))
      setNanoAlphabet(DEFAULT_NANOID_ALPHABET)
      setNanoCountInput('10')
      runNanoIdGeneration(String(DEFAULT_NANOID_LENGTH), DEFAULT_NANOID_ALPHABET, '10')
    } else {
      const nowStr = String(Date.now())
      setUlidCountInput('10')
      setUlidMonotonic(true)
      setUseCustomTimestamp(false)
      setCustomTimestampInput(nowStr)
      setInspectInput('')
      runUlidGeneration('10', true, false, nowStr)
    }
  }, [mode, runNanoIdGeneration, runUlidGeneration])

  const alphabetCharsCount = useMemo(() => splitAlphabetChars(nanoAlphabet).length, [nanoAlphabet])
  const parsedNanoLength = Number(nanoLengthInput)
  const nanoEntropyBits = useMemo(() => {
    if (!Number.isInteger(parsedNanoLength) || parsedNanoLength < 1) return 0
    return calculateNanoIdEntropyBits(alphabetCharsCount, parsedNanoLength)
  }, [alphabetCharsCount, parsedNanoLength])

  const currentExportText = useMemo(() => {
    if (mode === 'nanoid') {
      return formatIdsForExport(nanoResults)
    }
    return formatIdsForExport(ulidResults.map(item => item.id))
  }, [mode, nanoResults, ulidResults])

  const handleDownloadTxt = useCallback(() => {
    if (!currentExportText) return
    const filename = mode === 'nanoid' ? 'nanoids.txt' : 'ulids.txt'
    downloadFile(currentExportText, filename, 'text/plain;charset=utf-8')
  }, [currentExportText, mode])

  const inspectedUlid = useMemo<{
    decoded: DecodedUlid | null
    error: { code: IdGeneratorErrorCode; detail?: string } | null
  }>(() => {
    if (!inspectInput.trim()) return { decoded: null, error: null }
    try {
      return { decoded: decodeUlid(inspectInput), error: null }
    } catch (e) {
      if (e instanceof IdGeneratorError) {
        return { decoded: null, error: { code: e.code, detail: e.detail } }
      }
      return { decoded: null, error: { code: 'INVALID_ULID_LENGTH' } }
    }
  }, [inspectInput])

  const activeError = mode === 'nanoid' ? nanoError : ulidError
  const activeCount = mode === 'nanoid' ? nanoResults.length : ulidResults.length

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Mode Switcher + Quick Presets */}
        <div className="card p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl bg-gray-100 dark:bg-gray-800 p-1">
              <button
                type="button"
                onClick={() => setMode('nanoid')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                  mode === 'nanoid'
                    ? 'bg-white dark:bg-gray-900 text-brand-600 dark:text-brand-400 shadow-sm'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                {ui.tabNanoid}
              </button>
              <button
                type="button"
                onClick={() => setMode('ulid')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                  mode === 'ulid'
                    ? 'bg-white dark:bg-gray-900 text-brand-600 dark:text-brand-400 shadow-sm'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                }`}
              >
                <Clock className="w-4 h-4" />
                {ui.tabUlid}
              </button>
            </div>

            <div className="flex items-center gap-2">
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
                onClick={() => {
                  if (mode === 'nanoid') {
                    runNanoIdGeneration(nanoLengthInput, nanoAlphabet, nanoCountInput)
                  } else {
                    runUlidGeneration(
                      ulidCountInput,
                      ulidMonotonic,
                      useCustomTimestamp,
                      customTimestampInput
                    )
                  }
                }}
                className="btn-primary btn-sm inline-flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {ui.generate}
              </button>
            </div>
          </div>

          {/* Quick Presets */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 mr-1">
              {ui.quickPresets}:
            </span>
            {mode === 'nanoid'
              ? ui.nanoQuickPresets.map(preset => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      const l = String(preset.length)
                      const c = String(preset.count)
                      setNanoLengthInput(l)
                      setNanoAlphabet(preset.alphabet)
                      setNanoCountInput(c)
                      runNanoIdGeneration(l, preset.alphabet, c)
                    }}
                    className="px-2.5 py-1 rounded-lg text-xs font-medium bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-brand-50 dark:hover:bg-brand-950/40 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
                  >
                    {preset.label}
                  </button>
                ))
              : ui.ulidQuickPresets.map(preset => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      const c = String(preset.count)
                      const ts = preset.customTs ? preset.ts : String(Date.now())
                      setUlidCountInput(c)
                      setUlidMonotonic(preset.monotonic)
                      setUseCustomTimestamp(preset.customTs)
                      setCustomTimestampInput(ts)
                      runUlidGeneration(c, preset.monotonic, preset.customTs, ts)
                    }}
                    className="px-2.5 py-1 rounded-lg text-xs font-medium bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-brand-50 dark:hover:bg-brand-950/40 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
                  >
                    {preset.label}
                  </button>
                ))}
          </div>
        </div>

        {/* Configuration + Results Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Configuration */}
          <div className="lg:col-span-5 space-y-6">
            <div className="card p-5 space-y-5">
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <Fingerprint className="w-4 h-4 text-brand-500" />
                {ui.configTitle}
              </h2>

              {mode === 'nanoid' ? (
                <div className="space-y-4">
                  {/* Length */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="nanoid-length"
                        className="text-sm font-medium text-gray-700 dark:text-gray-300"
                      >
                        {ui.lengthLabel}
                      </label>
                      <span className="text-xs text-gray-400">{ui.lengthRange}</span>
                    </div>
                    <input
                      id="nanoid-length"
                      type="number"
                      min={MIN_NANOID_LENGTH}
                      max={MAX_NANOID_LENGTH}
                      value={nanoLengthInput}
                      onChange={e => setNanoLengthInput(e.target.value)}
                      className="input-base font-mono"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_NANOID_LENGTHS.map(len => (
                        <button
                          key={len}
                          type="button"
                          onClick={() => {
                            const s = String(len)
                            setNanoLengthInput(s)
                            runNanoIdGeneration(s, nanoAlphabet, nanoCountInput)
                          }}
                          className={`px-2 py-0.5 rounded text-xs font-mono transition-colors ${
                            nanoLengthInput === String(len)
                              ? 'bg-brand-500 text-white'
                              : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                          }`}
                        >
                          {len}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Alphabet */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="nanoid-alphabet"
                        className="text-sm font-medium text-gray-700 dark:text-gray-300"
                      >
                        {ui.alphabetLabel}
                      </label>
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {ui.alphabetMeta(alphabetCharsCount, nanoEntropyBits)}
                      </span>
                    </div>
                    <textarea
                      id="nanoid-alphabet"
                      rows={2}
                      value={nanoAlphabet}
                      onChange={e => setNanoAlphabet(e.target.value)}
                      placeholder={ui.alphabetPlaceholder}
                      spellCheck={false}
                      className="input-base font-mono text-xs break-all"
                    />
                    <div className="space-y-1">
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {ui.alphabetPresetsLabel}:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {NANOID_ALPHABET_PRESETS.map(p => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              setNanoAlphabet(p.alphabet)
                              runNanoIdGeneration(nanoLengthInput, p.alphabet, nanoCountInput)
                            }}
                            className={`px-2 py-1 rounded text-xs transition-colors ${
                              nanoAlphabet === p.alphabet
                                ? 'bg-brand-500 text-white'
                                : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                            }`}
                          >
                            {ui.presetNames[p.id] || p.id}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Batch count */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="nanoid-count"
                        className="text-sm font-medium text-gray-700 dark:text-gray-300"
                      >
                        {ui.countLabel}
                      </label>
                      <span className="text-xs text-gray-400">{ui.countRange}</span>
                    </div>
                    <input
                      id="nanoid-count"
                      type="number"
                      min={MIN_BATCH_COUNT}
                      max={MAX_BATCH_COUNT}
                      value={nanoCountInput}
                      onChange={e => setNanoCountInput(e.target.value)}
                      className="input-base font-mono"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_COUNTS.map(n => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => {
                            const s = String(n)
                            setNanoCountInput(s)
                            runNanoIdGeneration(nanoLengthInput, nanoAlphabet, s)
                          }}
                          className={`px-2 py-0.5 rounded text-xs font-mono transition-colors ${
                            nanoCountInput === String(n)
                              ? 'bg-brand-500 text-white'
                              : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                          }`}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* ULID Batch count */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="ulid-count"
                        className="text-sm font-medium text-gray-700 dark:text-gray-300"
                      >
                        {ui.countLabel}
                      </label>
                      <span className="text-xs text-gray-400">{ui.countRange}</span>
                    </div>
                    <input
                      id="ulid-count"
                      type="number"
                      min={MIN_BATCH_COUNT}
                      max={MAX_BATCH_COUNT}
                      value={ulidCountInput}
                      onChange={e => setUlidCountInput(e.target.value)}
                      className="input-base font-mono"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_COUNTS.map(n => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => {
                            const s = String(n)
                            setUlidCountInput(s)
                            runUlidGeneration(s, ulidMonotonic, useCustomTimestamp, customTimestampInput)
                          }}
                          className={`px-2 py-0.5 rounded text-xs font-mono transition-colors ${
                            ulidCountInput === String(n)
                              ? 'bg-brand-500 text-white'
                              : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                          }`}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Monotonic toggle */}
                  <label className="flex items-start gap-3 p-3 rounded-xl border border-gray-200 dark:border-gray-800 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                    <input
                      type="checkbox"
                      checked={ulidMonotonic}
                      onChange={e => {
                        const next = e.target.checked
                        setUlidMonotonic(next)
                        runUlidGeneration(ulidCountInput, next, useCustomTimestamp, customTimestampInput)
                      }}
                      className="mt-1 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                    />
                    <div className="space-y-0.5">
                      <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        {ui.monotonicLabel}
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{ui.monotonicDesc}</p>
                    </div>
                  </label>

                  {/* Custom timestamp toggle & inputs */}
                  <div className="p-3 rounded-xl border border-gray-200 dark:border-gray-800 space-y-3">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={useCustomTimestamp}
                        onChange={e => {
                          const next = e.target.checked
                          setUseCustomTimestamp(next)
                          if (next && !customTimestampInput.trim()) {
                            const nowStr = String(Date.now())
                            setCustomTimestampInput(nowStr)
                            runUlidGeneration(ulidCountInput, ulidMonotonic, next, nowStr)
                          } else {
                            runUlidGeneration(ulidCountInput, ulidMonotonic, next, customTimestampInput)
                          }
                        }}
                        className="mt-1 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                      />
                      <div className="space-y-0.5">
                        <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          {ui.customTsLabel}
                        </div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {ui.customTsDesc}
                        </p>
                      </div>
                    </label>

                    {useCustomTimestamp && (
                      <div className="space-y-2 pt-1">
                        <div className="flex gap-2">
                          <input
                            type="text"
                            inputMode="numeric"
                            value={customTimestampInput}
                            onChange={e => setCustomTimestampInput(e.target.value)}
                            placeholder={ui.unixMsPlaceholder}
                            className="input-base font-mono text-sm flex-1"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const nowStr = String(Date.now())
                              setCustomTimestampInput(nowStr)
                              runUlidGeneration(ulidCountInput, ulidMonotonic, true, nowStr)
                            }}
                            className="btn-ghost btn-sm whitespace-nowrap"
                          >
                            {ui.useNow}
                          </button>
                        </div>
                        <input
                          type="datetime-local"
                          step="1"
                          value={
                            Number.isFinite(Number(customTimestampInput)) &&
                            Number(customTimestampInput) >= 0 &&
                            Number(customTimestampInput) <= 8640000000000000
                              ? toDatetimeLocalValue(Number(customTimestampInput))
                              : ''
                          }
                          onChange={e => {
                            if (!e.target.value) return
                            const ms = new Date(e.target.value).getTime()
                            if (Number.isFinite(ms)) {
                              const s = String(ms)
                              setCustomTimestampInput(s)
                              runUlidGeneration(ulidCountInput, ulidMonotonic, true, s)
                            }
                          }}
                          className="input-base text-xs"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeError && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{formatErrorMessage(activeError)}</span>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  if (mode === 'nanoid') {
                    runNanoIdGeneration(nanoLengthInput, nanoAlphabet, nanoCountInput)
                  } else {
                    runUlidGeneration(
                      ulidCountInput,
                      ulidMonotonic,
                      useCustomTimestamp,
                      customTimestampInput
                    )
                  }
                }}
                className="btn-primary w-full inline-flex items-center justify-center gap-2"
              >
                <RefreshCw className="w-4 h-4" />
                {ui.generate}
              </button>
            </div>

            {/* ULID Decoder Box (shown in ULID mode) */}
            {mode === 'ulid' && (
              <div className="card p-5 space-y-3">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                  <Search className="w-4 h-4 text-brand-500" />
                  {ui.inspectTitle}
                </h3>
                <input
                  type="text"
                  value={inspectInput}
                  onChange={e => setInspectInput(e.target.value)}
                  placeholder={ui.inspectPlaceholder}
                  spellCheck={false}
                  className="input-base font-mono text-sm uppercase"
                />
                {inspectedUlid.error && (
                  <div className="flex items-start gap-2 p-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs">
                    <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>{formatErrorMessage(inspectedUlid.error)}</span>
                  </div>
                )}
                {inspectedUlid.decoded && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs bg-gray-50 dark:bg-gray-800/60 p-3 rounded-lg">
                    <div>
                      <div className="text-gray-500 dark:text-gray-400">{ui.inspectUtc}</div>
                      <div className="font-mono font-medium text-gray-900 dark:text-gray-100 mt-0.5">
                        {inspectedUlid.decoded.isoTime}
                      </div>
                    </div>
                    <div>
                      <div className="text-gray-500 dark:text-gray-400">{ui.inspectMs}</div>
                      <div className="font-mono font-medium text-gray-900 dark:text-gray-100 mt-0.5">
                        {inspectedUlid.decoded.timestampMs}
                      </div>
                    </div>
                    <div>
                      <div className="text-gray-500 dark:text-gray-400">{ui.inspectTimePart}</div>
                      <div className="font-mono text-brand-600 dark:text-brand-400 mt-0.5">
                        {inspectedUlid.decoded.timePart}
                      </div>
                    </div>
                    <div>
                      <div className="text-gray-500 dark:text-gray-400">{ui.inspectRandomPart}</div>
                      <div className="font-mono text-emerald-600 dark:text-emerald-400 mt-0.5">
                        {inspectedUlid.decoded.randomPart}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Generated Output */}
          <div className="lg:col-span-7">
            <div className="card p-5 space-y-4 h-full flex flex-col">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                    {ui.outputTitle}
                  </h2>
                  <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400">
                    {ui.totalBadge(activeCount)}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <CopyButton text={currentExportText} label={ui.copyAll} />
                  <button
                    type="button"
                    onClick={handleDownloadTxt}
                    disabled={!currentExportText}
                    className="btn-ghost btn-sm inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{ui.downloadTxt}</span>
                  </button>
                </div>
              </div>

              {activeCount === 0 ? (
                <div className="flex-1 flex items-center justify-center py-16 text-sm text-gray-400">
                  {ui.emptyOutput}
                </div>
              ) : (
                <div className="max-h-[520px] overflow-y-auto divide-y divide-gray-100 dark:divide-gray-800 border border-gray-200 dark:border-gray-800 rounded-xl">
                  {mode === 'nanoid'
                    ? nanoResults.map((id, idx) => (
                        <div
                          key={`${idx}-${id}`}
                          className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="text-xs font-mono text-gray-400 w-7 text-right flex-shrink-0">
                              {idx + 1}
                            </span>
                            <code className="font-mono text-sm text-gray-900 dark:text-gray-100 break-all select-all">
                              {id}
                            </code>
                          </div>
                          <CopyButton text={id} className="flex-shrink-0" />
                        </div>
                      ))
                    : ulidResults.map((item, idx) => (
                        <div
                          key={`${idx}-${item.id}`}
                          className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-3.5 py-2.5 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="text-xs font-mono text-gray-400 w-7 text-right flex-shrink-0">
                              {idx + 1}
                            </span>
                            <div className="min-w-0">
                              <div className="font-mono text-sm select-all break-all">
                                <span className="text-brand-600 dark:text-brand-400 font-semibold">
                                  {item.id.slice(0, 10)}
                                </span>
                                <span className="text-gray-900 dark:text-gray-100">
                                  {item.id.slice(10)}
                                </span>
                              </div>
                              <div className="text-xs text-gray-500 dark:text-gray-400 font-mono mt-0.5">
                                {ui.decodedTimeLabel}: {item.isoTime} ({item.timestampMs})
                              </div>
                            </div>
                          </div>
                          <CopyButton text={item.id} className="flex-shrink-0" />
                        </div>
                      ))}
                </div>
              )}

              <div className="flex items-start gap-2 text-xs text-gray-500 dark:text-gray-400 pt-1">
                <ShieldCheck className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                <span>{ui.securityNote}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Comparison & Use Cases */}
        <div className="card p-5 space-y-4">
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Info className="w-4 h-4 text-brand-500" />
            {ui.compareTitle}
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                  <th className="py-2.5 pr-4 font-medium">{ui.compareCols.feature}</th>
                  <th className="py-2.5 px-4 font-medium">{ui.compareCols.nanoid}</th>
                  <th className="py-2.5 pl-4 font-medium">{ui.compareCols.ulid}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {ui.compareRows.map(([feature, nanoDesc, ulidDesc]) => (
                  <tr key={feature}>
                    <td className="py-2.5 pr-4 font-medium text-gray-900 dark:text-gray-100 whitespace-nowrap">
                      {feature}
                    </td>
                    <td className="py-2.5 px-4 text-gray-600 dark:text-gray-300">{nanoDesc}</td>
                    <td className="py-2.5 pl-4 text-gray-600 dark:text-gray-300">{ulidDesc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
