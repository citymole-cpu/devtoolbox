import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, Info, Layers, Network, RotateCcw } from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  BoundaryKind,
  CidrLanguage,
  DEFAULT_SUBNET_DISPLAY_LIMIT,
  SpecialRangeKind,
  calculateCidr,
  formatCidrError,
  maskToPrefix,
  prefixToMask,
  splitSubnets,
} from '../../lib/cidrCalculator'

type InputMode = 'cidr' | 'mask'

interface PresetItem {
  id: string
  ip: string
  prefix: number
  mask: string
  label: Record<CidrLanguage, string>
}

const PRESETS: PresetItem[] = [
  {
    id: 'lan24',
    ip: '192.168.1.50',
    prefix: 24,
    mask: '255.255.255.0',
    label: {
      'zh-CN': '/24 常规局域网',
      'en-US': '/24 Standard LAN',
      'ja-JP': '/24 標準 LAN',
    },
  },
  {
    id: 'sub26',
    ip: '10.0.10.65',
    prefix: 26,
    mask: '255.255.255.192',
    label: {
      'zh-CN': '/26 小型子网',
      'en-US': '/26 Small Subnet',
      'ja-JP': '/26 小規模サブネット',
    },
  },
  {
    id: 'p2p31',
    ip: '10.0.0.0',
    prefix: 31,
    mask: '255.255.255.254',
    label: {
      'zh-CN': '/31 点对点 (RFC 3021)',
      'en-US': '/31 Point-to-Point (RFC 3021)',
      'ja-JP': '/31 P2P (RFC 3021)',
    },
  },
  {
    id: 'host32',
    ip: '8.8.8.8',
    prefix: 32,
    mask: '255.255.255.255',
    label: {
      'zh-CN': '/32 单主机路由',
      'en-US': '/32 Single Host',
      'ja-JP': '/32 単一ホスト',
    },
  },
  {
    id: 'default0',
    ip: '0.0.0.0',
    prefix: 0,
    mask: '0.0.0.0',
    label: {
      'zh-CN': '/0 默认路由全网',
      'en-US': '/0 Default Route',
      'ja-JP': '/0 デフォルトルート',
    },
  },
]

const UI_TEXT: Record<
  CidrLanguage,
  {
    modeLabel: string
    modeCidr: string
    modeMask: string
    presetsLabel: string
    reset: string
    ipLabel: string
    ipPlaceholder: string
    prefixLabel: string
    prefixSelectLabel: string
    maskLabel: string
    maskPlaceholder: string
    maskConvertedLabel: string
    cidrNotation: string
    networkAddress: string
    broadcastAddress: string
    broadcastNaHint: string
    usableHosts: string
    totalAddresses: string
    hostsUnit: string
    usableRange: string
    subnetMask: string
    wildcardMask: string
    ipClassification: string
    ipClassLabel: string
    specialRangeLabel: string
    binaryTitle: string
    ipBinary: string
    maskBinary: string
    networkBinary: string
    wildcardBinary: string
    boundaryNotices: Record<Exclude<BoundaryKind, 'standard'>, string>
    specialRanges: Record<SpecialRangeKind, string>
    splitTitle: string
    splitDesc: string
    targetPrefixLabel: string
    totalSubnetsLabel: string
    perSubnetHostsLabel: string
    copyAllCidrs: string
    truncatedNotice: (displayed: number, total: string) => string
    colIndex: string
    colCidr: string
    colNetwork: string
    colUsableRange: string
    colBroadcast: string
    colUsableHosts: string
    colAction: string
  }
> = {
  'zh-CN': {
    modeLabel: '输入模式',
    modeCidr: 'IP + CIDR 前缀',
    modeMask: 'IP + 点分十进制掩码',
    presetsLabel: '快捷预设',
    reset: '重置',
    ipLabel: 'IPv4 地址（支持直接粘贴 IP/前缀，如 192.168.1.50/24）',
    ipPlaceholder: '例如：192.168.1.50 或 10.0.10.65/26',
    prefixLabel: 'CIDR 前缀长度 (0-32)',
    prefixSelectLabel: '快速选择掩码位',
    maskLabel: '点分十进制子网掩码',
    maskPlaceholder: '例如：255.255.255.0',
    maskConvertedLabel: '对应前缀',
    cidrNotation: '标准 CIDR 网段',
    networkAddress: '网络地址 (Network ID)',
    broadcastAddress: '广播地址 (Broadcast)',
    broadcastNaHint: '无独立广播地址',
    usableHosts: '可用主机数量 (Usable Hosts)',
    totalAddresses: '总地址数',
    hostsUnit: '个',
    usableRange: '可用 IP 范围 (Usable Range)',
    subnetMask: '子网掩码 (Subnet Mask)',
    wildcardMask: '反向掩码 (Wildcard Mask)',
    ipClassification: 'IP 类别与特殊网段判定',
    ipClassLabel: 'IP 类别',
    specialRangeLabel: '网段属性',
    binaryTitle: '32 位二进制表示',
    ipBinary: 'IP 地址二进制',
    maskBinary: '子网掩码二进制',
    networkBinary: '网络地址二进制',
    wildcardBinary: '反向掩码二进制',
    boundaryNotices: {
      rfc3021:
        '边界语义说明：/31 网段遵循 RFC 3021 点对点链路规范，不保留网络地址与广播地址，2 个地址均可用于主机通信。',
      host32:
        '边界语义说明：/32 表示单个主机路由（Host Route），仅包含 1 个可用主机地址，无独立广播地址。',
      default0:
        '边界语义说明：/0 表示整个 IPv4 地址空间（0.0.0.0/0 默认路由），共 4,294,967,296 个地址，去除全 0 与全 1 后为 4,294,967,294 个可用主机地址。',
    },
    specialRanges: {
      'private-a': '私网地址 (Class A)',
      'private-b': '私网地址 (Class B)',
      'private-c': '私网地址 (Class C)',
      loopback: '环回地址 (Loopback)',
      'link-local': '链路本地地址 (Link-Local)',
      cgnat: '运营商级 NAT (CGNAT)',
      multicast: '多播地址 (Multicast)',
      'this-network': '本机/未指定网段 (This Network)',
      'limited-broadcast': '受限广播地址 (Limited Broadcast)',
      reserved: '保留地址 (Reserved / Future Use)',
      public: '公网地址 (Public IP)',
    },
    splitTitle: '子网切分 (Subnet Splitting)',
    splitDesc: '按目标前缀长度将当前网段均匀切分为更小的子网清单',
    targetPrefixLabel: '目标前缀长度',
    totalSubnetsLabel: '子网总数',
    perSubnetHostsLabel: '每子网可用主机',
    copyAllCidrs: '复制当前列表 CIDR',
    truncatedNotice: (displayed, total) =>
      `当前切分共产生 ${total} 个子网，为保障页面性能仅展示前 ${displayed} 个。`,
    colIndex: '#',
    colCidr: '子网 CIDR',
    colNetwork: '网络地址',
    colUsableRange: '可用主机范围',
    colBroadcast: '广播地址',
    colUsableHosts: '可用主机数',
    colAction: '复制',
  },
  'en-US': {
    modeLabel: 'Input Mode',
    modeCidr: 'IP + CIDR Prefix',
    modeMask: 'IP + Dotted Subnet Mask',
    presetsLabel: 'Quick Presets',
    reset: 'Reset',
    ipLabel: 'IPv4 Address (also accepts IP/prefix, e.g., 192.168.1.50/24)',
    ipPlaceholder: 'e.g., 192.168.1.50 or 10.0.10.65/26',
    prefixLabel: 'CIDR Prefix (0-32)',
    prefixSelectLabel: 'Quick Mask Selector',
    maskLabel: 'Dotted-Decimal Subnet Mask',
    maskPlaceholder: 'e.g., 255.255.255.0',
    maskConvertedLabel: 'Mapped Prefix',
    cidrNotation: 'Normalized CIDR',
    networkAddress: 'Network Address',
    broadcastAddress: 'Broadcast Address',
    broadcastNaHint: 'No dedicated broadcast',
    usableHosts: 'Usable Hosts',
    totalAddresses: 'Total IPs',
    hostsUnit: '',
    usableRange: 'Usable IP Range',
    subnetMask: 'Subnet Mask',
    wildcardMask: 'Wildcard Mask',
    ipClassification: 'IP Class & Special Range',
    ipClassLabel: 'IP Class',
    specialRangeLabel: 'Address Scope',
    binaryTitle: '32-bit Binary Representation',
    ipBinary: 'IP Binary',
    maskBinary: 'Mask Binary',
    networkBinary: 'Network Binary',
    wildcardBinary: 'Wildcard Binary',
    boundaryNotices: {
      rfc3021:
        'Boundary note: /31 follows RFC 3021 for point-to-point links — both addresses are usable with no dedicated network or broadcast address.',
      host32:
        'Boundary note: /32 represents a single host route with 1 usable address and no separate broadcast address.',
      default0:
        'Boundary note: /0 covers the entire IPv4 space (0.0.0.0/0 default route) with 4,294,967,296 total addresses (4,294,967,294 usable excluding network/broadcast).',
    },
    specialRanges: {
      'private-a': 'Private Network (Class A)',
      'private-b': 'Private Network (Class B)',
      'private-c': 'Private Network (Class C)',
      loopback: 'Loopback',
      'link-local': 'Link-Local',
      cgnat: 'Carrier-Grade NAT (CGNAT)',
      multicast: 'Multicast',
      'this-network': 'This Network / Unspecified',
      'limited-broadcast': 'Limited Broadcast',
      reserved: 'Reserved (Future Use)',
      public: 'Public IP',
    },
    splitTitle: 'Subnet Splitting',
    splitDesc: 'Divide the current network evenly into smaller subnets by target prefix length',
    targetPrefixLabel: 'Target Prefix',
    totalSubnetsLabel: 'Total Subnets',
    perSubnetHostsLabel: 'Usable Hosts / Subnet',
    copyAllCidrs: 'Copy Displayed CIDRs',
    truncatedNotice: (displayed, total) =>
      `Splitting produces ${total} subnets in total. Showing the first ${displayed} for performance.`,
    colIndex: '#',
    colCidr: 'Subnet CIDR',
    colNetwork: 'Network',
    colUsableRange: 'Usable Range',
    colBroadcast: 'Broadcast',
    colUsableHosts: 'Usable Hosts',
    colAction: 'Copy',
  },
  'ja-JP': {
    modeLabel: '入力モード',
    modeCidr: 'IP + CIDR プレフィックス',
    modeMask: 'IP + サブネットマスク',
    presetsLabel: 'プリセット',
    reset: 'リセット',
    ipLabel: 'IPv4 アドレス（192.168.1.50/24 の形式も直接入力可能）',
    ipPlaceholder: '例: 192.168.1.50 または 10.0.10.65/26',
    prefixLabel: 'CIDR プレフィックス長 (0-32)',
    prefixSelectLabel: 'マスク長を選択',
    maskLabel: 'ドット区切り 10 進サブネットマスク',
    maskPlaceholder: '例: 255.255.255.0',
    maskConvertedLabel: '対応プレフィックス',
    cidrNotation: '正規化 CIDR',
    networkAddress: 'ネットワークアドレス',
    broadcastAddress: 'ブロードキャストアドレス',
    broadcastNaHint: '専用ブロードキャストなし',
    usableHosts: '利用可能ホスト数',
    totalAddresses: '総アドレス数',
    hostsUnit: '台',
    usableRange: '利用可能 IP 範囲',
    subnetMask: 'サブネットマスク',
    wildcardMask: 'ワイルドカードマスク',
    ipClassification: 'IP クラス・特殊レンジ判定',
    ipClassLabel: 'IP クラス',
    specialRangeLabel: 'アドレス種別',
    binaryTitle: '32 ビット 2 進表現',
    ipBinary: 'IP アドレス (2進)',
    maskBinary: 'サブネットマスク (2進)',
    networkBinary: 'ネットワーク (2進)',
    wildcardBinary: 'ワイルドカード (2進)',
    boundaryNotices: {
      rfc3021:
        '境界仕様: /31 は RFC 3021 のポイントツーポイントリンク仕様に従い、2 アドレスすべてをホストとして利用できます（専用ブロードキャストなし）。',
      host32:
        '境界仕様: /32 は単一ホストルートを表し、利用可能ホスト数は 1、専用のブロードキャストアドレスはありません。',
      default0:
        '境界仕様: /0 は IPv4 全空間（0.0.0.0/0 デフォルトルート）を表し、総アドレス数は 4,294,967,296（利用可能 4,294,967,294）です。',
    },
    specialRanges: {
      'private-a': 'プライベート IP (Class A)',
      'private-b': 'プライベート IP (Class B)',
      'private-c': 'プライベート IP (Class C)',
      loopback: 'ループバック (Loopback)',
      'link-local': 'リンクローカル (Link-Local)',
      cgnat: 'キャリアグレード NAT (CGNAT)',
      multicast: 'マルチキャスト (Multicast)',
      'this-network': '自ネットワーク / 未指定',
      'limited-broadcast': 'リミテッドブロードキャスト',
      reserved: '予約済み (Reserved)',
      public: 'グローバル IP (Public IP)',
    },
    splitTitle: 'サブネット分割',
    splitDesc: '現在のネットワークを指定プレフィックス長で均等に分割します',
    targetPrefixLabel: '分割先プレフィックス',
    totalSubnetsLabel: '分割サブネット総数',
    perSubnetHostsLabel: '各サブネット利用可能ホスト',
    copyAllCidrs: '表示中の CIDR を一括コピー',
    truncatedNotice: (displayed, total) =>
      `合計 ${total} 個のサブネットが生成されます。パフォーマンス保護のため先頭 ${displayed} 件のみ表示しています。`,
    colIndex: '#',
    colCidr: 'サブネット CIDR',
    colNetwork: 'ネットワーク',
    colUsableRange: '利用可能範囲',
    colBroadcast: 'ブロードキャスト',
    colUsableHosts: '利用可能数',
    colAction: 'コピー',
  },
}

const DEFAULT_IP = '192.168.1.50'
const DEFAULT_PREFIX = '24'
const DEFAULT_MASK = '255.255.255.0'

export default function CidrCalc() {
  const { language } = useI18n()
  const lang: CidrLanguage =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const text = UI_TEXT[lang]

  const [mode, setMode] = useState<InputMode>('cidr')
  const [ipInput, setIpInput] = useState(DEFAULT_IP)
  const [prefixInput, setPrefixInput] = useState(DEFAULT_PREFIX)
  const [maskInput, setMaskInput] = useState(DEFAULT_MASK)
  const [targetPrefix, setTargetPrefix] = useState<number>(26)

  const maskConversion = useMemo(() => maskToPrefix(maskInput), [maskInput])

  const calcOutcome = useMemo(() => {
    const trimmed = ipInput.trim()
    if (trimmed.includes('/')) {
      return calculateCidr(trimmed)
    }
    return calculateCidr(
      trimmed,
      mode === 'cidr' ? prefixInput : maskInput,
      mode === 'cidr' ? 'prefix' : 'mask'
    )
  }, [ipInput, mode, prefixInput, maskInput])

  const result = calcOutcome.ok ? calcOutcome.data : null
  const errorMessage =
    !calcOutcome.ok && calcOutcome.errorCode
      ? formatCidrError(calcOutcome.errorCode, lang)
      : ''

  useEffect(() => {
    if (!result) return
    setTargetPrefix((prev) => {
      if (prev < result.prefix || prev > 32) {
        return Math.min(result.prefix + 2, 32)
      }
      return prev
    })
  }, [result?.prefix])

  const splitOutcome = useMemo(() => {
    if (!result) return null
    const safeTarget = Math.max(result.prefix, Math.min(targetPrefix, 32))
    return splitSubnets(
      result.network,
      result.prefix,
      safeTarget,
      DEFAULT_SUBNET_DISPLAY_LIMIT
    )
  }, [result, targetPrefix])

  const splitData = splitOutcome && splitOutcome.ok ? splitOutcome.data : null

  const handleIpChange = (value: string) => {
    setIpInput(value)
    if (value.includes('/')) {
      const parts = value.split('/')
      if (parts.length === 2) {
        const suffix = parts[1].trim()
        if (suffix.includes('.')) {
          setMaskInput(suffix)
          const parsed = maskToPrefix(suffix)
          if (parsed.ok) {
            setPrefixInput(String(parsed.data))
          }
        } else {
          setPrefixInput(suffix)
          const parsedNum = Number(suffix)
          if (/^(0|[1-9]\d*)$/.test(suffix) && parsedNum >= 0 && parsedNum <= 32) {
            const converted = prefixToMask(parsedNum)
            if (converted.ok) setMaskInput(converted.data)
          }
        }
      }
    }
  }

  const handlePrefixChange = (value: string) => {
    setPrefixInput(value)
    if (ipInput.includes('/')) {
      setIpInput(ipInput.split('/')[0])
    }
    if (/^(0|[1-9]\d*)$/.test(value.trim())) {
      const num = Number(value.trim())
      if (num >= 0 && num <= 32) {
        const converted = prefixToMask(num)
        if (converted.ok) setMaskInput(converted.data)
      }
    }
  }

  const handleMaskChange = (value: string) => {
    setMaskInput(value)
    if (ipInput.includes('/')) {
      setIpInput(ipInput.split('/')[0])
    }
    const parsed = maskToPrefix(value)
    if (parsed.ok) {
      setPrefixInput(String(parsed.data))
    }
  }

  const applyPreset = (preset: PresetItem) => {
    setIpInput(preset.ip)
    setPrefixInput(String(preset.prefix))
    setMaskInput(preset.mask)
    setTargetPrefix(Math.min(preset.prefix + 2, 32))
  }

  const handleReset = () => {
    setMode('cidr')
    setIpInput(DEFAULT_IP)
    setPrefixInput(DEFAULT_PREFIX)
    setMaskInput(DEFAULT_MASK)
    setTargetPrefix(26)
  }

  const allDisplayedCidrs = useMemo(
    () => (splitData ? splitData.subnets.map((s) => s.cidr).join('\n') : ''),
    [splitData]
  )

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* Input & Controls Card */}
        <div className="card p-6 space-y-5">
          {/* Top toolbar: Mode switch + Reset */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {text.modeLabel}:
              </span>
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 p-0.5 bg-gray-50 dark:bg-gray-900">
                <button
                  type="button"
                  onClick={() => setMode('cidr')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    mode === 'cidr'
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  {text.modeCidr}
                </button>
                <button
                  type="button"
                  onClick={() => setMode('mask')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    mode === 'mask'
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  {text.modeMask}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="btn-ghost btn-sm inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{text.reset}</span>
            </button>
          </div>

          {/* Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {text.presetsLabel}:
            </span>
            {PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className="px-2.5 py-1 text-xs font-mono rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 hover:border-brand-400 dark:hover:border-brand-500 text-gray-700 dark:text-gray-200 transition-colors"
              >
                {preset.label[lang]}
              </button>
            ))}
          </div>

          {/* Inputs */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-6">
              <label className="label">{text.ipLabel}</label>
              <input
                type="text"
                value={ipInput}
                onChange={(e) => handleIpChange(e.target.value)}
                placeholder={text.ipPlaceholder}
                className="input-field font-mono text-base font-semibold"
                spellCheck={false}
              />
            </div>

            {mode === 'cidr' ? (
              <>
                <div className="md:col-span-2">
                  <label className="label">{text.prefixLabel}</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-mono font-bold">
                      /
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={prefixInput}
                      onChange={(e) => handlePrefixChange(e.target.value)}
                      placeholder="24"
                      className="input-field pl-7 font-mono text-base font-semibold"
                      spellCheck={false}
                    />
                  </div>
                </div>
                <div className="md:col-span-4">
                  <label className="label">{text.prefixSelectLabel}</label>
                  <select
                    value={result ? result.prefix : 24}
                    onChange={(e) => handlePrefixChange(e.target.value)}
                    className="select-field w-full font-mono text-sm"
                  >
                    {Array.from({ length: 33 }, (_, i) => 32 - i).map((bits) => {
                      const m = prefixToMask(bits)
                      return (
                        <option key={bits} value={bits}>
                          /{bits} ({m.ok ? m.data : ''})
                        </option>
                      )
                    })}
                  </select>
                </div>
              </>
            ) : (
              <div className="md:col-span-6">
                <div className="flex items-center justify-between">
                  <label className="label">{text.maskLabel}</label>
                  {maskConversion.ok && (
                    <span className="text-xs font-mono text-brand-600 dark:text-brand-400">
                      {text.maskConvertedLabel}: /{maskConversion.data}
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  value={maskInput}
                  onChange={(e) => handleMaskChange(e.target.value)}
                  placeholder={text.maskPlaceholder}
                  className="input-field font-mono text-base font-semibold"
                  spellCheck={false}
                />
              </div>
            )}
          </div>

          {errorMessage && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 dark:border-red-900 bg-red-50/70 dark:bg-red-950/30 p-3 text-sm text-red-700 dark:text-red-300">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>

        {/* Boundary Notice Banner */}
        {result && result.boundaryKind !== 'standard' && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-4 text-sm text-amber-800 dark:text-amber-200">
            <Info className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>{text.boundaryNotices[result.boundaryKind]}</span>
          </div>
        )}

        {/* Primary Result Cards */}
        {result && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="card p-4 bg-brand-50/40 dark:bg-brand-950/20 border-brand-200 dark:border-brand-900">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{text.networkAddress}</span>
                  <span className="font-mono text-brand-600 dark:text-brand-400">{result.cidr}</span>
                </div>
                <div className="flex justify-between items-center mt-1.5">
                  <span className="font-mono font-bold text-lg text-brand-700 dark:text-brand-300">
                    {result.network}
                  </span>
                  <div className="flex items-center gap-1">
                    <CopyButton text={result.network} />
                  </div>
                </div>
              </div>

              <div className="card p-4 bg-purple-50/40 dark:bg-purple-950/20 border-purple-200 dark:border-purple-900">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{text.broadcastAddress}</span>
                  {(result.boundaryKind === 'rfc3021' || result.boundaryKind === 'host32') && (
                    <span className="text-[11px] text-amber-600 dark:text-amber-400">
                      {text.broadcastNaHint}
                    </span>
                  )}
                </div>
                <div className="flex justify-between items-center mt-1.5">
                  <span className="font-mono font-bold text-lg text-purple-700 dark:text-purple-300">
                    {result.broadcast}
                  </span>
                  <CopyButton text={result.broadcast} />
                </div>
              </div>

              <div className="card p-4 bg-green-50/40 dark:bg-green-950/20 border-green-200 dark:border-green-900">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{text.usableHosts}</span>
                  <span className="font-mono">
                    {text.totalAddresses}: {result.totalAddresses.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between items-center mt-1.5">
                  <span className="font-mono font-bold text-lg text-green-700 dark:text-green-300">
                    {result.usableHosts.toLocaleString()}
                    {text.hostsUnit ? ` ${text.hostsUnit}` : ''}
                  </span>
                  <CopyButton text={String(result.usableHosts)} />
                </div>
              </div>

              <div className="card p-4">
                <span className="text-xs text-gray-500 dark:text-gray-400">{text.usableRange}</span>
                <div className="flex justify-between items-center mt-1.5 gap-2">
                  <span className="font-mono font-semibold text-sm break-all">
                    {result.usableRange}
                  </span>
                  <CopyButton text={result.usableRange} />
                </div>
              </div>

              <div className="card p-4">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{text.subnetMask}</span>
                  <span className="font-mono">/{result.prefix}</span>
                </div>
                <div className="flex justify-between items-center mt-1.5">
                  <span className="font-mono font-semibold text-sm">{result.mask}</span>
                  <CopyButton text={result.mask} />
                </div>
              </div>

              <div className="card p-4">
                <span className="text-xs text-gray-500 dark:text-gray-400">{text.wildcardMask}</span>
                <div className="flex justify-between items-center mt-1.5">
                  <span className="font-mono font-semibold text-sm">{result.wildcard}</span>
                  <CopyButton text={result.wildcard} />
                </div>
              </div>

              {/* Classification & Binary Details */}
              <div className="card p-5 md:col-span-2 lg:col-span-3 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Network className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                    <h2 className="text-sm font-semibold">{text.ipClassification}</h2>
                  </div>
                  <CopyButton text={result.cidr} label={text.cidrNotation} />
                </div>

                <div className="flex flex-wrap gap-3 text-sm">
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gray-100 dark:bg-gray-800">
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {text.ipClassLabel}:
                    </span>
                    <span className="font-mono font-bold text-brand-600 dark:text-brand-400">
                      Class {result.ipClass}
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gray-100 dark:bg-gray-800">
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {text.specialRangeLabel}:
                    </span>
                    <span className="font-semibold text-gray-900 dark:text-gray-100">
                      {text.specialRanges[result.specialRange.kind]}
                    </span>
                    <span className="font-mono text-xs text-gray-500 dark:text-gray-400">
                      ({result.specialRange.cidr}, {result.specialRange.rfc})
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t border-gray-200 dark:border-gray-800">
                  <div className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">
                    {text.binaryTitle}
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 text-xs font-mono">
                    {[
                      { label: text.ipBinary, value: result.ipBinary },
                      { label: text.maskBinary, value: result.maskBinary },
                      { label: text.networkBinary, value: result.networkBinary },
                      { label: text.wildcardBinary, value: result.wildcardBinary },
                    ].map((row) => (
                      <div
                        key={row.label}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-900/60"
                      >
                        <div className="min-w-0">
                          <span className="text-gray-400 mr-2">{row.label}:</span>
                          <span className="text-gray-800 dark:text-gray-200 break-all">
                            {row.value}
                          </span>
                        </div>
                        <CopyButton text={row.value} />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Subnet Splitting Section */}
            <div className="card p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                    <h2 className="text-base font-semibold">{text.splitTitle}</h2>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {text.splitDesc}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2">
                    <label className="text-xs font-medium text-gray-600 dark:text-gray-300">
                      {text.targetPrefixLabel}:
                    </label>
                    <select
                      value={Math.max(result.prefix, targetPrefix)}
                      onChange={(e) => setTargetPrefix(Number(e.target.value))}
                      className="select-field font-mono text-sm py-1.5"
                    >
                      {Array.from(
                        { length: 33 - result.prefix },
                        (_, i) => result.prefix + i
                      ).map((bits) => {
                        const count = Math.pow(2, bits - result.prefix)
                        return (
                          <option key={bits} value={bits}>
                            /{bits} ({count.toLocaleString()})
                          </option>
                        )
                      })}
                    </select>
                  </div>

                  {allDisplayedCidrs && (
                    <CopyButton text={allDisplayedCidrs} label={text.copyAllCidrs} />
                  )}
                </div>
              </div>

              {splitData && (
                <>
                  <div className="flex flex-wrap gap-4 text-xs text-gray-600 dark:text-gray-300">
                    <div>
                      <span className="text-gray-400 mr-1.5">{text.totalSubnetsLabel}:</span>
                      <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">
                        {splitData.totalSubnets.toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-400 mr-1.5">{text.perSubnetHostsLabel}:</span>
                      <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">
                        {splitData.usableHostsPerSubnet.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {splitData.truncated && (
                    <div className="flex items-center gap-2 rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50/60 dark:bg-blue-950/30 px-3 py-2 text-xs text-blue-800 dark:text-blue-200">
                      <Info className="w-4 h-4 flex-shrink-0" />
                      <span>
                        {text.truncatedNotice(
                          splitData.displayedCount,
                          splitData.totalSubnets.toLocaleString()
                        )}
                      </span>
                    </div>
                  )}

                  <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-800">
                    <table className="w-full text-left border-collapse text-xs font-mono">
                      <thead>
                        <tr className="bg-gray-50 dark:bg-gray-900/70 text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-gray-800 font-sans">
                          <th className="py-2.5 px-3">{text.colIndex}</th>
                          <th className="py-2.5 px-3">{text.colCidr}</th>
                          <th className="py-2.5 px-3">{text.colNetwork}</th>
                          <th className="py-2.5 px-3">{text.colUsableRange}</th>
                          <th className="py-2.5 px-3">{text.colBroadcast}</th>
                          <th className="py-2.5 px-3 text-right">{text.colUsableHosts}</th>
                          <th className="py-2.5 px-3 text-right">{text.colAction}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                        {splitData.subnets.map((item) => (
                          <tr
                            key={item.cidr}
                            className="hover:bg-gray-50/80 dark:hover:bg-gray-900/40"
                          >
                            <td className="py-2 px-3 text-gray-400">{item.index}</td>
                            <td className="py-2 px-3 font-semibold text-brand-700 dark:text-brand-300">
                              {item.cidr}
                            </td>
                            <td className="py-2 px-3">{item.network}</td>
                            <td className="py-2 px-3">{item.usableRange}</td>
                            <td className="py-2 px-3">{item.broadcast}</td>
                            <td className="py-2 px-3 text-right">
                              {item.usableHosts.toLocaleString()}
                            </td>
                            <td className="py-2 px-3 text-right">
                              <CopyButton text={item.cidr} />
                            </td>
                          </tr>
                        ))}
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
