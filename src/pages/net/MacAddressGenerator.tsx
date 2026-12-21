import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Info,
  Network,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import { downloadFile } from '../../lib/utils'
import {
  COMMON_OUI_PRESETS,
  DEFAULT_BATCH_COUNT,
  MAX_BATCH_COUNT,
  MIN_BATCH_COUNT,
  MacAddressError,
  type DetectedMacFormat,
  type MacAddressType,
  type MacErrorCode,
  type MacLetterCase,
  type MacSeparatorFormat,
  type ParsedMacAddress,
  formatMacListForExport,
  generateMacAddresses,
  parseMacAddress,
  parseOuiPrefix,
} from '../../lib/macAddressGenerator'

type PageMode = 'generate' | 'parse'

const QUICK_COUNTS = [1, 5, 10, 50, 100, 500]

interface GeneratorPreset {
  id: string
  format: MacSeparatorFormat
  letterCase: MacLetterCase
  addressType: MacAddressType
  locallyAdministered: boolean
  oui: string
  count: number
}

const GENERATOR_PRESETS: GeneratorPreset[] = [
  {
    id: 'laa-colon',
    format: 'colon',
    letterCase: 'upper',
    addressType: 'unicast',
    locallyAdministered: true,
    oui: '',
    count: 10,
  },
  {
    id: 'windows-hyphen',
    format: 'hyphen',
    letterCase: 'upper',
    addressType: 'unicast',
    locallyAdministered: true,
    oui: '',
    count: 10,
  },
  {
    id: 'cisco-dot',
    format: 'dot',
    letterCase: 'lower',
    addressType: 'unicast',
    locallyAdministered: true,
    oui: '',
    count: 10,
  },
  {
    id: 'vmware-oui',
    format: 'colon',
    letterCase: 'upper',
    addressType: 'unicast',
    locallyAdministered: false,
    oui: '00:50:56',
    count: 10,
  },
  {
    id: 'multicast-laa',
    format: 'colon',
    letterCase: 'upper',
    addressType: 'multicast',
    locallyAdministered: true,
    oui: '',
    count: 5,
  },
]

const PARSE_EXAMPLES = [
  { id: 'laa-docker', value: '02:42:AC:11:00:02' },
  { id: 'uaa-vmware', value: '00-50-56-C0-00-08' },
  { id: 'cisco-multicast', value: '0100.5e00.00fb' },
  { id: 'broadcast', value: 'FF:FF:FF:FF:FF:FF' },
  { id: 'plain', value: 'b827eb123456' },
]

export default function MacAddressGenerator() {
  const { language } = useI18n()

  const [mode, setMode] = useState<PageMode>('generate')

  // Generator state
  const [countInput, setCountInput] = useState<string>(String(DEFAULT_BATCH_COUNT))
  const [format, setFormat] = useState<MacSeparatorFormat>('colon')
  const [letterCase, setLetterCase] = useState<MacLetterCase>('upper')
  const [addressType, setAddressType] = useState<MacAddressType>('unicast')
  const [locallyAdministered, setLocallyAdministered] = useState<boolean>(true)
  const [ouiInput, setOuiInput] = useState<string>('')
  const [results, setResults] = useState<string[]>([])
  const [genError, setGenError] = useState<{ code: MacErrorCode; detail?: string } | null>(null)

  // Validator / Parser state
  const [parseInput, setParseInput] = useState<string>('02:42:AC:11:00:02')
  const [parseFormatCase, setParseFormatCase] = useState<MacLetterCase>('upper')

  const initializedRef = useRef(false)

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        tabGenerate: 'Batch Generator',
        tabParse: 'Validate & Parse',
        quickPresets: 'Quick Presets',
        reset: 'Reset',
        generate: 'Generate',
        regenerate: 'Regenerate',
        configTitle: 'Generator Options',
        countLabel: 'Batch Count',
        countRange: `${MIN_BATCH_COUNT}–${MAX_BATCH_COUNT}`,
        formatLabel: 'Separator Format',
        formats: {
          colon: 'Colon (AA:BB:CC:DD:EE:FF)',
          hyphen: 'Hyphen (AA-BB-CC-DD-EE-FF)',
          dot: 'Cisco Dot (aabb.ccdd.eeff)',
          none: 'No Separator (AABBCCDDEEFF)',
        } as Record<MacSeparatorFormat, string>,
        caseLabel: 'Letter Case',
        upper: 'Uppercase (A–F)',
        lower: 'Lowercase (a–f)',
        addressTypeLabel: 'Transmission Type (I/G Bit 0)',
        unicast: 'Unicast (bit 0 = 0)',
        multicast: 'Multicast (bit 0 = 1)',
        adminLabel: 'Administration (U/L Bit 1)',
        laa: 'Locally Administered (LAA, bit 1 = 1)',
        uaa: 'Universally Administered (UAA, bit 1 = 0)',
        ouiLabel: 'Optional OUI Prefix (3-byte Hex)',
        ouiPlaceholder: 'e.g. 00:50:56, 00-1A-2B, or 001A2B (leave blank for random)',
        ouiPresetsLabel: 'Common OUI Presets',
        ouiOverrideHint:
          'Custom OUI locks the first 3 bytes (including I/G and U/L bits); only the last 3 NIC bytes are randomized.',
        presetLabels: {
          'laa-colon': 'Random LAA (Colon · 10)',
          'windows-hyphen': 'Windows Hyphen (10)',
          'cisco-dot': 'Cisco Dot Lower (10)',
          'vmware-oui': 'VMware OUI 00:50:56 (10)',
          'multicast-laa': 'Multicast LAA (5)',
        } as Record<string, string>,
        outputTitle: 'Generated MAC Addresses',
        outputCount: (n: number) => `${n} unique ${n === 1 ? 'address' : 'addresses'}`,
        copyAll: 'Copy All',
        downloadTxt: 'Download .txt',
        inspectItem: 'Parse',
        emptyOutput: 'Click Generate to create random MAC addresses using Web Crypto API.',
        cryptoNote:
          'Uses browser Web Crypto API (crypto.getRandomValues) locally. Generated batches are deduplicated.',
        // Parse mode
        parseTitle: 'MAC Address Validator & Parser',
        parseInputLabel: 'MAC Address to Validate / Parse',
        parsePlaceholder: 'Enter a MAC address, e.g. 00:1A:2B:3C:4D:5E, 00-1A-2B-3C-4D-5E, 001a.2b3c.4d5e, or 001A2B3C4D5E',
        parseExamplesLabel: 'Examples',
        parseExampleLabels: {
          'laa-docker': 'Docker LAA',
          'uaa-vmware': 'VMware Hyphen',
          'cisco-multicast': 'Cisco Multicast',
          broadcast: 'Broadcast',
          plain: 'No Separator',
        } as Record<string, string>,
        clear: 'Clear',
        validBadge: 'Valid IEEE 802 MAC Address',
        invalidBadge: 'Invalid MAC Address',
        transmissionLabel: 'Transmission (I/G Bit)',
        unicastValue: 'Unicast (Individual)',
        multicastValue: 'Multicast (Group)',
        broadcastTag: 'Broadcast (FF:FF:FF:FF:FF:FF)',
        zeroTag: 'All-Zero (00:00:00:00:00:00)',
        adminScopeLabel: 'Administration (U/L Bit)',
        laaValue: 'Locally Administered (LAA)',
        uaaValue: 'Universally Administered (UAA / IEEE OUI)',
        ouiPartLabel: 'OUI Prefix (First 3 Bytes)',
        nicPartLabel: 'NIC Specific (Last 3 Bytes)',
        detectedFormatLabel: 'Detected Input Format',
        detectedFormats: {
          colon: 'Colon-separated (XX:XX:XX:XX:XX:XX)',
          hyphen: 'Hyphen-separated (XX-XX-XX-XX-XX-XX)',
          dot: 'Cisco dot notation (XXXX.XXXX.XXXX)',
          space: 'Space-separated (XX XX XX XX XX XX)',
          none: 'Plain 12 hex digits (XXXXXXXXXXXX)',
        } as Record<DetectedMacFormat, string>,
        firstOctetTitle: 'First Octet Bit Breakdown',
        bitUL: 'U/L (Bit 1)',
        bitIG: 'I/G (Bit 0)',
        normalizedTitle: 'Standardized Formats',
        errors: {
          INVALID_COUNT: `Batch count must be an integer between ${MIN_BATCH_COUNT} and ${MAX_BATCH_COUNT}.`,
          INVALID_OUI: 'Invalid OUI prefix: enter exactly 3 hex bytes (e.g. 00:1A:2B, 00-1A-2B, or 001A2B).',
          INVALID_BYTES: 'Internal byte error: MAC address requires 6 valid octets.',
          CRYPTO_UNAVAILABLE: 'Web Crypto API (crypto.getRandomValues) is unavailable in this browser.',
          EMPTY_INPUT: 'Please enter a MAC address to validate and parse.',
          INVALID_MAC_FORMAT:
            'Invalid MAC address format. Expected 6 hex bytes (colon, hyphen, Cisco dot, space, or 12 plain hex chars).',
          GENERATION_EXHAUSTED: 'Could not generate enough unique MAC addresses.',
        } as Record<MacErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        tabGenerate: '一括生成',
        tabParse: '検証・解析',
        quickPresets: 'クイックプリセット',
        reset: 'リセット',
        generate: '生成',
        regenerate: '再生成',
        configTitle: '生成オプション',
        countLabel: '生成件数',
        countRange: `${MIN_BATCH_COUNT}〜${MAX_BATCH_COUNT}`,
        formatLabel: '区切り形式',
        formats: {
          colon: 'コロン (AA:BB:CC:DD:EE:FF)',
          hyphen: 'ハイフン (AA-BB-CC-DD-EE-FF)',
          dot: 'Cisco ドット (aabb.ccdd.eeff)',
          none: '区切りなし (AABBCCDDEEFF)',
        } as Record<MacSeparatorFormat, string>,
        caseLabel: '大文字 / 小文字',
        upper: '大文字 (A–F)',
        lower: '小文字 (a–f)',
        addressTypeLabel: '送信種別（I/G ビット 0）',
        unicast: 'ユニキャスト (bit 0 = 0)',
        multicast: 'マルチキャスト (bit 0 = 1)',
        adminLabel: '管理区分（U/L ビット 1）',
        laa: 'ローカル管理 (LAA, bit 1 = 1)',
        uaa: 'グローバル管理 (UAA, bit 1 = 0)',
        ouiLabel: 'OUI プレフィックス（任意・3バイト16進数）',
        ouiPlaceholder: '例: 00:50:56 / 00-1A-2B / 001A2B（空欄で完全ランダム）',
        ouiPresetsLabel: 'よく使う OUI',
        ouiOverrideHint:
          'OUI を指定すると先頭 3 バイト（I/G・U/L ビット含む）が固定され、末尾 3 バイトのみランダム生成されます。',
        presetLabels: {
          'laa-colon': 'ランダム LAA（コロン・10件）',
          'windows-hyphen': 'Windows ハイフン（10件）',
          'cisco-dot': 'Cisco ドット小文字（10件）',
          'vmware-oui': 'VMware OUI 00:50:56（10件）',
          'multicast-laa': 'マルチキャスト LAA（5件）',
        } as Record<string, string>,
        outputTitle: '生成結果',
        outputCount: (n: number) => `${n} 件（重複なし）`,
        copyAll: 'すべてコピー',
        downloadTxt: '.txt をダウンロード',
        inspectItem: '解析',
        emptyOutput: '「生成」をクリックすると Web Crypto API で MAC アドレスを生成します。',
        cryptoNote:
          'ブラウザの Web Crypto API（crypto.getRandomValues）でローカル生成し、同一バッチ内の重複を自動排除します。',
        parseTitle: 'MAC アドレス検証・解析',
        parseInputLabel: '検証・解析する MAC アドレス',
        parsePlaceholder: '例: 00:1A:2B:3C:4D:5E / 00-1A-2B-3C-4D-5E / 001a.2b3c.4d5e / 001A2B3C4D5E',
        parseExamplesLabel: 'サンプル',
        parseExampleLabels: {
          'laa-docker': 'Docker LAA',
          'uaa-vmware': 'VMware ハイフン',
          'cisco-multicast': 'Cisco マルチキャスト',
          broadcast: 'ブロードキャスト',
          plain: '区切りなし',
        } as Record<string, string>,
        clear: 'クリア',
        validBadge: '有効な IEEE 802 MAC アドレス',
        invalidBadge: '無効な MAC アドレス',
        transmissionLabel: '送信種別（I/G ビット）',
        unicastValue: 'ユニキャスト（単一宛先）',
        multicastValue: 'マルチキャスト（グループ）',
        broadcastTag: 'ブロードキャスト (FF:FF:FF:FF:FF:FF)',
        zeroTag: 'オールゼロ (00:00:00:00:00:00)',
        adminScopeLabel: '管理区分（U/L ビット）',
        laaValue: 'ローカル管理 (LAA)',
        uaaValue: 'グローバル管理 (UAA / IEEE OUI)',
        ouiPartLabel: 'OUI 部分（先頭 3 バイト）',
        nicPartLabel: 'NIC 固有部（末尾 3 バイト）',
        detectedFormatLabel: '検出された形式',
        detectedFormats: {
          colon: 'コロン区切り (XX:XX:XX:XX:XX:XX)',
          hyphen: 'ハイフン区切り (XX-XX-XX-XX-XX-XX)',
          dot: 'Cisco ドット形式 (XXXX.XXXX.XXXX)',
          space: 'スペース区切り (XX XX XX XX XX XX)',
          none: '区切りなし 12 桁 (XXXXXXXXXXXX)',
        } as Record<DetectedMacFormat, string>,
        firstOctetTitle: '先頭オクテットのビット構成',
        bitUL: 'U/L (Bit 1)',
        bitIG: 'I/G (Bit 0)',
        normalizedTitle: '各形式への変換結果',
        errors: {
          INVALID_COUNT: `生成件数は ${MIN_BATCH_COUNT}〜${MAX_BATCH_COUNT} の整数で入力してください。`,
          INVALID_OUI: 'OUI プレフィックスが不正です。3 バイトの 16 進数（例: 00:1A:2B / 00-1A-2B / 001A2B）を入力してください。',
          INVALID_BYTES: '内部バイトエラー：6 バイトが必要です。',
          CRYPTO_UNAVAILABLE: 'このブラウザでは Web Crypto API（crypto.getRandomValues）を利用できません。',
          EMPTY_INPUT: '検証・解析する MAC アドレスを入力してください。',
          INVALID_MAC_FORMAT:
            'MAC アドレスの形式が不正です。6 バイトの 16 進数（コロン・ハイフン・Cisco ドット・スペース・区切りなし）を入力してください。',
          GENERATION_EXHAUSTED: '指定された件数の一意な MAC アドレスを生成できませんでした。',
        } as Record<MacErrorCode, string>,
      }
    }

    return {
      tabGenerate: '批量生成',
      tabParse: '校验与解析',
      quickPresets: '快捷预设',
      reset: '重置',
      generate: '生成',
      regenerate: '重新生成',
      configTitle: '生成参数',
      countLabel: '生成数量',
      countRange: `${MIN_BATCH_COUNT}–${MAX_BATCH_COUNT}`,
      formatLabel: '分隔符格式',
      formats: {
        colon: '冒号分隔 (AA:BB:CC:DD:EE:FF)',
        hyphen: '连字符分隔 (AA-BB-CC-DD-EE-FF)',
        dot: 'Cisco 点分 (aabb.ccdd.eeff)',
        none: '无分隔符 (AABBCCDDEEFF)',
      } as Record<MacSeparatorFormat, string>,
      caseLabel: '字母大小写',
      upper: '大写 (A–F)',
      lower: '小写 (a–f)',
      addressTypeLabel: '传输类型（I/G 位 · Bit 0）',
      unicast: '单播 Unicast (bit 0 = 0)',
      multicast: '组播 Multicast (bit 0 = 1)',
      adminLabel: '管理位（U/L 位 · Bit 1）',
      laa: '本地管理 LAA (bit 1 = 1)',
      uaa: '全局管理 UAA (bit 1 = 0)',
      ouiLabel: '可选 OUI 前缀（3 字节十六进制）',
      ouiPlaceholder: '如 00:50:56、00-1A-2B 或 001A2B（留空则全随机）',
      ouiPresetsLabel: '常用 OUI 预设',
      ouiOverrideHint: '填写 OUI 前缀后将锁定前 3 字节（含单播/组播与本地管理位），仅随机生成后 3 字节 NIC 部分。',
      presetLabels: {
        'laa-colon': '随机本地单播（冒号 · 10条）',
        'windows-hyphen': 'Windows 连字符（10条）',
        'cisco-dot': 'Cisco 点分小写（10条）',
        'vmware-oui': 'VMware OUI 00:50:56（10条）',
        'multicast-laa': '本地组播地址（5条）',
      } as Record<string, string>,
      outputTitle: '生成结果',
      outputCount: (n: number) => `共 ${n} 条（批次内唯一）`,
      copyAll: '复制全部',
      downloadTxt: '下载 .txt',
      inspectItem: '解析',
      emptyOutput: '点击「生成」按钮，使用 Web Crypto API 生成随机 MAC 地址。',
      cryptoNote: '使用浏览器 Web Crypto API（crypto.getRandomValues）本地安全生成，批次内自动去重。',
      parseTitle: 'MAC 地址校验与解析',
      parseInputLabel: '输入待校验 / 解析的 MAC 地址',
      parsePlaceholder: '支持冒号、连字符、Cisco 点分、空格或无分隔格式，如 00:1A:2B:3C:4D:5E / 001a.2b3c.4d5e',
      parseExamplesLabel: '快捷示例',
      parseExampleLabels: {
        'laa-docker': 'Docker 本地单播',
        'uaa-vmware': 'VMware 连字符',
        'cisco-multicast': 'Cisco 点分组播',
        broadcast: '广播地址',
        plain: '无分隔 12 位',
      } as Record<string, string>,
      clear: '清空',
      validBadge: '合法的 IEEE 802 MAC 地址',
      invalidBadge: 'MAC 地址格式无效',
      transmissionLabel: '传输类型（I/G 位）',
      unicastValue: '单播（Unicast）',
      multicastValue: '组播（Multicast）',
      broadcastTag: '广播地址 (FF:FF:FF:FF:FF:FF)',
      zeroTag: '全零地址 (00:00:00:00:00:00)',
      adminScopeLabel: '管理范围（U/L 位）',
      laaValue: '本地管理地址（Locally Administered / LAA）',
      uaaValue: '全局管理地址（Universally Administered / IEEE OUI）',
      ouiPartLabel: 'OUI 前缀（前 3 字节）',
      nicPartLabel: 'NIC 设备标识（后 3 字节）',
      detectedFormatLabel: '识别到的输入格式',
      detectedFormats: {
        colon: '冒号分隔 (XX:XX:XX:XX:XX:XX)',
        hyphen: '连字符分隔 (XX-XX-XX-XX-XX-XX)',
        dot: 'Cisco 点分格式 (XXXX.XXXX.XXXX)',
        space: '空格分隔 (XX XX XX XX XX XX)',
        none: '无分隔 12 位十六进制 (XXXXXXXXXXXX)',
      } as Record<DetectedMacFormat, string>,
      firstOctetTitle: '首字节二进制位解析',
      bitUL: 'U/L (Bit 1)',
      bitIG: 'I/G (Bit 0)',
      normalizedTitle: '标准格式对照',
      errors: {
        INVALID_COUNT: `生成数量必须为 ${MIN_BATCH_COUNT}–${MAX_BATCH_COUNT} 之间的整数。`,
        INVALID_OUI: 'OUI 前缀格式无效：请输入恰好 3 字节十六进制（如 00:1A:2B、00-1A-2B 或 001A2B）。',
        INVALID_BYTES: '内部字节异常：MAC 地址必须包含 6 个有效字节。',
        CRYPTO_UNAVAILABLE: '当前浏览器环境不支持 Web Crypto API（crypto.getRandomValues）。',
        EMPTY_INPUT: '请输入要校验与解析的 MAC 地址。',
        INVALID_MAC_FORMAT:
          'MAC 地址格式无效，请输入 6 字节十六进制（支持冒号、连字符、Cisco 点分、空格或无分隔格式）。',
        GENERATION_EXHAUSTED: '无法在限定次数内生成足够数量的唯一 MAC 地址。',
      } as Record<MacErrorCode, string>,
    }
  }, [language])

  const runGenerate = useCallback(
    (overrides?: Partial<{
      count: number
      format: MacSeparatorFormat
      letterCase: MacLetterCase
      addressType: MacAddressType
      locallyAdministered: boolean
      oui: string
    }>) => {
      const rawCount = overrides?.count !== undefined ? overrides.count : Number(countInput.trim())
      const useFormat = overrides?.format ?? format
      const useCase = overrides?.letterCase ?? letterCase
      const useAddrType = overrides?.addressType ?? addressType
      const useLaa = overrides?.locallyAdministered ?? locallyAdministered
      const useOui = overrides?.oui !== undefined ? overrides.oui : ouiInput

      if (!Number.isInteger(rawCount) || rawCount < MIN_BATCH_COUNT || rawCount > MAX_BATCH_COUNT) {
        setGenError({ code: 'INVALID_COUNT', detail: String(rawCount) })
        setResults([])
        return
      }

      try {
        const list = generateMacAddresses({
          count: rawCount,
          format: useFormat,
          letterCase: useCase,
          addressType: useAddrType,
          locallyAdministered: useLaa,
          oui: useOui,
        })
        setResults(list)
        setGenError(null)
      } catch (err) {
        if (err instanceof MacAddressError) {
          setGenError({ code: err.code, detail: err.detail })
        } else {
          setGenError({ code: 'INVALID_BYTES' })
        }
        setResults([])
      }
    },
    [countInput, format, letterCase, addressType, locallyAdministered, ouiInput]
  )

  useEffect(() => {
    if (!initializedRef.current) {
      initializedRef.current = true
      runGenerate()
    }
  }, [runGenerate])

  const hasOui = ouiInput.trim().length > 0

  const ouiPreview = useMemo(() => {
    if (!hasOui) return null
    try {
      const bytes = parseOuiPrefix(ouiInput)
      return {
        ok: true as const,
        bytes,
        isMulticast: (bytes[0] & 0x01) === 1,
        isLocallyAdministered: (bytes[0] & 0x02) === 0x02,
      }
    } catch {
      return { ok: false as const }
    }
  }, [hasOui, ouiInput])

  const handleApplyPreset = (preset: GeneratorPreset) => {
    setFormat(preset.format)
    setLetterCase(preset.letterCase)
    setAddressType(preset.addressType)
    setLocallyAdministered(preset.locallyAdministered)
    setOuiInput(preset.oui)
    setCountInput(String(preset.count))
    runGenerate({
      count: preset.count,
      format: preset.format,
      letterCase: preset.letterCase,
      addressType: preset.addressType,
      locallyAdministered: preset.locallyAdministered,
      oui: preset.oui,
    })
  }

  const handleResetGenerator = () => {
    setCountInput(String(DEFAULT_BATCH_COUNT))
    setFormat('colon')
    setLetterCase('upper')
    setAddressType('unicast')
    setLocallyAdministered(true)
    setOuiInput('')
    runGenerate({
      count: DEFAULT_BATCH_COUNT,
      format: 'colon',
      letterCase: 'upper',
      addressType: 'unicast',
      locallyAdministered: true,
      oui: '',
    })
  }

  const handleDownloadTxt = () => {
    if (results.length === 0) return
    downloadFile(formatMacListForExport(results), 'mac-addresses.txt', 'text/plain;charset=utf-8')
  }

  const handleInspectGenerated = (mac: string) => {
    setParseInput(mac)
    setMode('parse')
  }

  const parsedState = useMemo<{
    result: ParsedMacAddress | null
    error: MacErrorCode | null
  }>(() => {
    try {
      return { result: parseMacAddress(parseInput), error: null }
    } catch (err) {
      if (err instanceof MacAddressError) {
        return { result: null, error: err.code }
      }
      return { result: null, error: 'INVALID_MAC_FORMAT' }
    }
  }, [parseInput])

  const exportText = useMemo(() => formatMacListForExport(results), [results])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Mode tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-100/70 dark:bg-gray-900 p-1">
            <button
              type="button"
              onClick={() => setMode('generate')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                mode === 'generate'
                  ? 'bg-white dark:bg-gray-800 text-brand-600 dark:text-brand-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              <Network className="w-4 h-4" />
              <span>{ui.tabGenerate}</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('parse')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                mode === 'parse'
                  ? 'bg-white dark:bg-gray-800 text-brand-600 dark:text-brand-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              <Search className="w-4 h-4" />
              <span>{ui.tabParse}</span>
            </button>
          </div>
        </div>

        {mode === 'generate' ? (
          <div className="space-y-6">
            {/* Quick presets bar */}
            <div className="card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                  <Sparkles className="w-4 h-4 text-brand-500" />
                  <span>{ui.quickPresets}</span>
                </div>
                <button
                  type="button"
                  onClick={handleResetGenerator}
                  className="btn-ghost btn-sm inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{ui.reset}</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {GENERATOR_PRESETS.map(preset => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleApplyPreset(preset)}
                    className="btn-secondary btn-sm"
                  >
                    {ui.presetLabels[preset.id]}
                  </button>
                ))}
              </div>
            </div>

            {/* Configuration card */}
            <div className="card p-5 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {ui.configTitle}
                </h2>
                <button
                  type="button"
                  onClick={() => runGenerate()}
                  className="btn-primary inline-flex items-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>{ui.generate}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Batch count */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="mac-count" className="label mb-0">
                      {ui.countLabel}
                    </label>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {ui.countRange}
                    </span>
                  </div>
                  <input
                    id="mac-count"
                    type="number"
                    min={MIN_BATCH_COUNT}
                    max={MAX_BATCH_COUNT}
                    step={1}
                    value={countInput}
                    onChange={e => setCountInput(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') runGenerate()
                    }}
                    className="input-field font-mono"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {QUICK_COUNTS.map(n => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => {
                          setCountInput(String(n))
                          runGenerate({ count: n })
                        }}
                        className={`px-2.5 py-1 rounded-md text-xs font-mono border transition-colors ${
                          Number(countInput) === n
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                            : 'border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Separator format */}
                <div>
                  <label htmlFor="mac-format" className="label">
                    {ui.formatLabel}
                  </label>
                  <select
                    id="mac-format"
                    value={format}
                    onChange={e => {
                      const next = e.target.value as MacSeparatorFormat
                      setFormat(next)
                      runGenerate({ format: next })
                    }}
                    className="select-field w-full"
                  >
                    {(['colon', 'hyphen', 'dot', 'none'] as MacSeparatorFormat[]).map(f => (
                      <option key={f} value={f}>
                        {ui.formats[f]}
                      </option>
                    ))}
                  </select>

                  {/* Letter case */}
                  <div className="mt-3">
                    <span className="label">{ui.caseLabel}</span>
                    <div className="grid grid-cols-2 gap-2">
                      {(['upper', 'lower'] as MacLetterCase[]).map(c => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => {
                            setLetterCase(c)
                            runGenerate({ letterCase: c })
                          }}
                          className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
                            letterCase === c
                              ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                              : 'border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                          }`}
                        >
                          {c === 'upper' ? ui.upper : ui.lower}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Transmission type (Unicast / Multicast) */}
                <div className={hasOui ? 'opacity-60' : ''}>
                  <span className="label">{ui.addressTypeLabel}</span>
                  <div className="grid grid-cols-2 gap-2">
                    {(['unicast', 'multicast'] as MacAddressType[]).map(t => (
                      <button
                        key={t}
                        type="button"
                        disabled={hasOui}
                        onClick={() => {
                          setAddressType(t)
                          runGenerate({ addressType: t })
                        }}
                        className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors disabled:cursor-not-allowed ${
                          addressType === t
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                            : 'border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                        }`}
                      >
                        {t === 'unicast' ? ui.unicast : ui.multicast}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Locally Administered (LAA / UAA) */}
                <div className={hasOui ? 'opacity-60' : ''}>
                  <span className="label">{ui.adminLabel}</span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={hasOui}
                      onClick={() => {
                        setLocallyAdministered(true)
                        runGenerate({ locallyAdministered: true })
                      }}
                      className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors disabled:cursor-not-allowed ${
                        locallyAdministered
                          ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                          : 'border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}
                    >
                      {ui.laa}
                    </button>
                    <button
                      type="button"
                      disabled={hasOui}
                      onClick={() => {
                        setLocallyAdministered(false)
                        runGenerate({ locallyAdministered: false })
                      }}
                      className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors disabled:cursor-not-allowed ${
                        !locallyAdministered
                          ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                          : 'border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}
                    >
                      {ui.uaa}
                    </button>
                  </div>
                </div>
              </div>

              {/* Optional OUI Prefix */}
              <div className="pt-2 border-t border-gray-100 dark:border-gray-800">
                <label htmlFor="mac-oui" className="label">
                  {ui.ouiLabel}
                </label>
                <div className="relative">
                  <input
                    id="mac-oui"
                    type="text"
                    value={ouiInput}
                    onChange={e => setOuiInput(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') runGenerate()
                    }}
                    placeholder={ui.ouiPlaceholder}
                    className="input-field font-mono pr-9"
                  />
                  {hasOui && (
                    <button
                      type="button"
                      onClick={() => {
                        setOuiInput('')
                        runGenerate({ oui: '' })
                      }}
                      aria-label={ui.clear}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Common OUI chips */}
                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                  <span className="text-xs text-gray-500 dark:text-gray-400 mr-1">
                    {ui.ouiPresetsLabel}:
                  </span>
                  {COMMON_OUI_PRESETS.map(item => (
                    <button
                      key={item.oui}
                      type="button"
                      onClick={() => {
                        setOuiInput(item.oui)
                        runGenerate({ oui: item.oui })
                      }}
                      className={`px-2 py-1 rounded-md text-xs border transition-colors ${
                        ouiInput.trim().toUpperCase() === item.oui
                          ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                          : 'border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                      }`}
                    >
                      <span className="font-mono">{item.oui}</span>
                      <span className="ml-1 opacity-75">({item.vendor})</span>
                    </button>
                  ))}
                </div>

                {hasOui && ouiPreview?.ok && (
                  <p className="mt-2 text-xs text-amber-700 dark:text-amber-400 flex items-start gap-1.5">
                    <Info className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                    <span>{ui.ouiOverrideHint}</span>
                  </p>
                )}
              </div>

              {genError && (
                <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3 text-sm text-red-700 dark:text-red-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <span>{ui.errors[genError.code]}</span>
                </div>
              )}
            </div>

            {/* Output card */}
            <div className="card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                    {ui.outputTitle}
                  </h2>
                  {results.length > 0 && (
                    <span className="badge bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300">
                      {ui.outputCount(results.length)}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => runGenerate()}
                    className="btn-secondary btn-sm inline-flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{ui.regenerate}</span>
                  </button>
                  <CopyButton text={exportText} label={ui.copyAll} />
                  <button
                    type="button"
                    onClick={handleDownloadTxt}
                    disabled={results.length === 0}
                    className="btn-secondary btn-sm inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{ui.downloadTxt}</span>
                  </button>
                </div>
              </div>

              {results.length === 0 ? (
                <div className="py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                  {ui.emptyOutput}
                </div>
              ) : (
                <div className="max-h-[460px] overflow-y-auto rounded-lg border border-gray-200 dark:border-gray-800 divide-y divide-gray-100 dark:divide-gray-800/80">
                  {results.map((mac, idx) => (
                    <div
                      key={`${idx}-${mac}`}
                      className="flex items-center justify-between gap-3 px-3.5 py-2 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-9 text-right text-xs font-mono text-gray-400 select-none">
                          {idx + 1}.
                        </span>
                        <code className="font-mono text-sm text-gray-900 dark:text-gray-100 select-all truncate">
                          {mac}
                        </code>
                      </div>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => handleInspectGenerated(mac)}
                          className="btn-ghost btn-sm text-xs"
                          title={ui.inspectItem}
                        >
                          <Search className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">{ui.inspectItem}</span>
                        </button>
                        <CopyButton text={mac} />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 flex-shrink-0" />
                <span>{ui.cryptoNote}</span>
              </p>
            </div>
          </div>
        ) : (
          /* Validate & Parse Mode */
          <div className="space-y-6">
            <div className="card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {ui.parseTitle}
                </h2>
                <button
                  type="button"
                  onClick={() => setParseInput('')}
                  disabled={!parseInput}
                  className="btn-ghost btn-sm inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{ui.clear}</span>
                </button>
              </div>

              <div>
                <label htmlFor="mac-parse-input" className="label">
                  {ui.parseInputLabel}
                </label>
                <input
                  id="mac-parse-input"
                  type="text"
                  value={parseInput}
                  onChange={e => setParseInput(e.target.value)}
                  placeholder={ui.parsePlaceholder}
                  className="input-field font-mono text-base"
                />
              </div>

              {/* Example chips */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-gray-500 dark:text-gray-400 mr-1">
                  {ui.parseExamplesLabel}:
                </span>
                {PARSE_EXAMPLES.map(ex => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => setParseInput(ex.value)}
                    className="btn-secondary btn-sm"
                  >
                    <span>{ui.parseExampleLabels[ex.id]}</span>
                    <span className="font-mono opacity-75">{ex.value}</span>
                  </button>
                ))}
              </div>

              {/* Validation banner */}
              {parsedState.result ? (
                <div className="rounded-lg border border-green-200 dark:border-green-900/60 bg-green-50 dark:bg-green-950/30 p-3 text-sm text-green-800 dark:text-green-300 flex flex-wrap items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                  <span className="font-medium">{ui.validBadge}</span>
                  {parsedState.result.isBroadcast && (
                    <span className="badge bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300">
                      {ui.broadcastTag}
                    </span>
                  )}
                  {parsedState.result.isZero && (
                    <span className="badge bg-gray-200 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                      {ui.zeroTag}
                    </span>
                  )}
                </div>
              ) : (
                <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3 text-sm text-red-700 dark:text-red-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <div>
                    <div className="font-medium">{ui.invalidBadge}</div>
                    <div className="text-xs mt-0.5 opacity-90">
                      {parsedState.error ? ui.errors[parsedState.error] : ui.errors.INVALID_MAC_FORMAT}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {parsedState.result && (
              <>
                {/* Key properties grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="card p-4 space-y-1">
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {ui.transmissionLabel}
                    </div>
                    <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {parsedState.result.isMulticast ? ui.multicastValue : ui.unicastValue}
                    </div>
                  </div>

                  <div className="card p-4 space-y-1">
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {ui.adminScopeLabel}
                    </div>
                    <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {parsedState.result.isLocallyAdministered ? ui.laaValue : ui.uaaValue}
                    </div>
                  </div>

                  <div className="card p-4 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {ui.ouiPartLabel}
                      </div>
                      <div className="font-mono text-base font-semibold text-gray-900 dark:text-gray-100 mt-0.5">
                        {parsedState.result.oui}
                      </div>
                    </div>
                    <CopyButton text={parsedState.result.oui} />
                  </div>

                  <div className="card p-4 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {ui.nicPartLabel}
                      </div>
                      <div className="font-mono text-base font-semibold text-gray-900 dark:text-gray-100 mt-0.5">
                        {parsedState.result.nic}
                      </div>
                    </div>
                    <CopyButton text={parsedState.result.nic} />
                  </div>
                </div>

                {/* First Octet Bit Breakdown */}
                <div className="card p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {ui.firstOctetTitle}
                    </h3>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {ui.detectedFormatLabel}: {ui.detectedFormats[parsedState.result.detectedFormat]}
                    </span>
                  </div>
                  <div className="grid grid-cols-8 gap-1.5 sm:gap-2">
                    {parsedState.result.firstOctetBinary.split('').map((bit, idx) => {
                      const bitPos = 7 - idx
                      const isUL = bitPos === 1
                      const isIG = bitPos === 0
                      return (
                        <div
                          key={bitPos}
                          className={`rounded-lg border p-2 text-center ${
                            isUL
                              ? 'border-amber-400 dark:border-amber-600 bg-amber-50 dark:bg-amber-950/40'
                              : isIG
                              ? 'border-brand-400 dark:border-brand-600 bg-brand-50 dark:bg-brand-950/40'
                              : 'border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900'
                          }`}
                        >
                          <div className="font-mono text-base font-bold text-gray-900 dark:text-gray-100">
                            {bit}
                          </div>
                          <div className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5 truncate">
                            {isUL ? ui.bitUL : isIG ? ui.bitIG : `b${bitPos}`}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* Standardized formats */}
                <div className="card p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {ui.normalizedTitle}
                    </h3>
                    <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-800 p-0.5">
                      {(['upper', 'lower'] as MacLetterCase[]).map(c => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setParseFormatCase(c)}
                          className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                            parseFormatCase === c
                              ? 'bg-brand-600 text-white'
                              : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                          }`}
                        >
                          {c === 'upper' ? 'UPPER' : 'lower'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(
                      [
                        {
                          label: ui.formats.colon,
                          val:
                            parseFormatCase === 'upper'
                              ? parsedState.result.formatted.colonUpper
                              : parsedState.result.formatted.colonLower,
                        },
                        {
                          label: ui.formats.hyphen,
                          val:
                            parseFormatCase === 'upper'
                              ? parsedState.result.formatted.hyphenUpper
                              : parsedState.result.formatted.hyphenLower,
                        },
                        {
                          label: ui.formats.dot,
                          val:
                            parseFormatCase === 'upper'
                              ? parsedState.result.formatted.dotUpper
                              : parsedState.result.formatted.dotLower,
                        },
                        {
                          label: ui.formats.none,
                          val:
                            parseFormatCase === 'upper'
                              ? parsedState.result.formatted.noneUpper
                              : parsedState.result.formatted.noneLower,
                        },
                      ] as const
                    ).map(item => (
                      <div
                        key={item.label}
                        className="flex items-center justify-between gap-2 rounded-lg border border-gray-200 dark:border-gray-800 px-3.5 py-2.5 bg-gray-50/70 dark:bg-gray-900/60"
                      >
                        <div className="min-w-0">
                          <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
                            {item.label}
                          </div>
                          <code className="font-mono text-sm text-gray-900 dark:text-gray-100 select-all">
                            {item.val}
                          </code>
                        </div>
                        <CopyButton text={item.val} />
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </ToolPage>
  )
}
