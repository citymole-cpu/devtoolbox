import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  FILE_SIZE_UNITS,
  SPEED_UNITS,
  calculateDownloadTime,
  calculateRequiredBandwidth,
  formatDuration,
  formatMetric,
  getFileSizeUnitLabel,
  type BaseStandard,
  type CalculatorMode,
  type DownloadCalcErrorCode,
  type FileSizeUnit,
  type SpeedUnit,
} from '../../lib/downloadTimeCalculator'
import {
  AlertCircle,
  ArrowLeftRight,
  Clock,
  DownloadCloud,
  Gauge,
  Info,
  RotateCcw,
  Sparkles,
  Wifi,
} from 'lucide-react'

type Lang = 'zh-CN' | 'en-US' | 'ja-JP'

interface FileSizePreset {
  id: string
  value: string
  unit: FileSizeUnit
  label: Record<Lang, string>
}

interface SpeedPreset {
  id: string
  value: string
  unit: SpeedUnit
  label: Record<Lang, string>
}

interface DurationPreset {
  id: string
  days: string
  hours: string
  minutes: string
  seconds: string
  label: Record<Lang, string>
}

const FILE_SIZE_PRESETS: FileSizePreset[] = [
  {
    id: '100mb',
    value: '100',
    unit: 'MB',
    label: { 'zh-CN': '100 MB（安装包）', 'en-US': '100 MB (App)', 'ja-JP': '100 MB（アプリ）' },
  },
  {
    id: '1gb',
    value: '1',
    unit: 'GB',
    label: { 'zh-CN': '1 GB（高清视频）', 'en-US': '1 GB (HD Video)', 'ja-JP': '1 GB（HD動画）' },
  },
  {
    id: '4.7gb',
    value: '4.7',
    unit: 'GB',
    label: { 'zh-CN': '4.7 GB（DVD / ISO）', 'en-US': '4.7 GB (DVD / ISO)', 'ja-JP': '4.7 GB（DVD / ISO）' },
  },
  {
    id: '10gb',
    value: '10',
    unit: 'GB',
    label: { 'zh-CN': '10 GB（大型素材）', 'en-US': '10 GB (Media Pack)', 'ja-JP': '10 GB（大容量素材）' },
  },
  {
    id: '50gb',
    value: '50',
    unit: 'GB',
    label: { 'zh-CN': '50 GB（3A 游戏）', 'en-US': '50 GB (AAA Game)', 'ja-JP': '50 GB（大型ゲーム）' },
  },
  {
    id: '100gb',
    value: '100',
    unit: 'GB',
    label: { 'zh-CN': '100 GB（备份/数据集）', 'en-US': '100 GB (Backup)', 'ja-JP': '100 GB（バックアップ）' },
  },
  {
    id: '1tb',
    value: '1',
    unit: 'TB',
    label: { 'zh-CN': '1 TB（整盘迁移）', 'en-US': '1 TB (Drive Sync)', 'ja-JP': '1 TB（ドライブ移行）' },
  },
]

const SPEED_PRESETS: SpeedPreset[] = [
  {
    id: '10mbps',
    value: '10',
    unit: 'Mbps',
    label: { 'zh-CN': '10 Mbps（基础宽带）', 'en-US': '10 Mbps (Basic)', 'ja-JP': '10 Mbps（基本）' },
  },
  {
    id: '50mbps',
    value: '50',
    unit: 'Mbps',
    label: { 'zh-CN': '50 Mbps（4G/入门）', 'en-US': '50 Mbps (4G)', 'ja-JP': '50 Mbps（4G）' },
  },
  {
    id: '100mbps',
    value: '100',
    unit: 'Mbps',
    label: { 'zh-CN': '100 Mbps（百兆宽带）', 'en-US': '100 Mbps (Fast)', 'ja-JP': '100 Mbps（光100M）' },
  },
  {
    id: '300mbps',
    value: '300',
    unit: 'Mbps',
    label: { 'zh-CN': '300 Mbps（三百兆）', 'en-US': '300 Mbps (Fiber)', 'ja-JP': '300 Mbps（光300M）' },
  },
  {
    id: '500mbps',
    value: '500',
    unit: 'Mbps',
    label: { 'zh-CN': '500 Mbps（五百兆）', 'en-US': '500 Mbps (5G/Fiber)', 'ja-JP': '500 Mbps（5G/光）' },
  },
  {
    id: '1gbps',
    value: '1',
    unit: 'Gbps',
    label: { 'zh-CN': '1 Gbps（千兆宽带）', 'en-US': '1 Gbps (Gigabit)', 'ja-JP': '1 Gbps（ギガ光）' },
  },
  {
    id: '10mbs',
    value: '10',
    unit: 'MB/s',
    label: { 'zh-CN': '10 MB/s（实测速率）', 'en-US': '10 MB/s (Actual)', 'ja-JP': '10 MB/s（実測）' },
  },
]

const DURATION_PRESETS: DurationPreset[] = [
  {
    id: '1m',
    days: '0',
    hours: '0',
    minutes: '1',
    seconds: '0',
    label: { 'zh-CN': '1 分钟', 'en-US': '1 min', 'ja-JP': '1 分' },
  },
  {
    id: '5m',
    days: '0',
    hours: '0',
    minutes: '5',
    seconds: '0',
    label: { 'zh-CN': '5 分钟', 'en-US': '5 min', 'ja-JP': '5 分' },
  },
  {
    id: '15m',
    days: '0',
    hours: '0',
    minutes: '15',
    seconds: '0',
    label: { 'zh-CN': '15 分钟', 'en-US': '15 min', 'ja-JP': '15 分' },
  },
  {
    id: '1h',
    days: '0',
    hours: '1',
    minutes: '0',
    seconds: '0',
    label: { 'zh-CN': '1 小时', 'en-US': '1 hour', 'ja-JP': '1 時間' },
  },
]

const EFFICIENCY_PRESETS = [
  { value: '100', label: { 'zh-CN': '100%（理论满速）', 'en-US': '100% (Theoretical)', 'ja-JP': '100%（理論値）' } },
  { value: '90', label: { 'zh-CN': '90%（TCP/IP 常见）', 'en-US': '90% (Typical TCP)', 'ja-JP': '90%（TCP標準）' } },
  { value: '80', label: { 'zh-CN': '80%（含波动开销）', 'en-US': '80% (With Overhead)', 'ja-JP': '80%（実効目安）' } },
] as const

const COPY = {
  'zh-CN': {
    modeTime: '计算下载/上传耗时',
    modeBandwidth: '按目标耗时求所需带宽',
    reset: '重置',
    copySummary: '复制结果',
    fileSizeLabel: '文件大小',
    fileSizePlaceholder: '例如 1 或 4.7',
    speedLabel: '网络带宽 / 传输速率',
    speedPlaceholder: '例如 100',
    targetDurationLabel: '目标完成耗时',
    days: '天',
    hours: '小时',
    minutes: '分钟',
    seconds: '秒',
    baseLabel: '文件大小进制标准',
    base1000: '十进制 1000（SI：1 GB = 1000 MB）',
    base1024: '二进制 1024（IEC：1 GiB = 1024 MiB）',
    efficiencyLabel: '有效吞吐率（协议开销）',
    efficiencyHint: '100% 为纯理论满速；实际 TCP/HTTP 传输通常约为 85%–95%。',
    quickFilePresets: '常见文件大小',
    quickSpeedPresets: '常见宽带档位',
    quickDurationPresets: '常见目标耗时',
    estimatedTimeTitle: '预计下载 / 上传耗时',
    requiredBandwidthTitle: '所需最低带宽',
    totalSeconds: '总秒数',
    totalData: '换算数据量',
    bytesUnit: '字节 (Bytes)',
    bitsUnit: '比特 (bits)',
    effectiveRate: '有效传输速率',
    nominalRate: '标称带宽',
    speedConversionTitle: '网速单位实时互转（1 Byte = 8 bits）',
    bitUnits: '比特率（运营商标称，小写 b）',
    byteUnits: '字节率（下载器显示，大写 B）',
    comparisonTitle: '常见宽带档位下载耗时对照表',
    comparisonSubtitle: '点击任意档位可直接应用到上方网速输入框',
    colTier: '宽带档位',
    colByteSpeed: '理论下载速率',
    colDuration: '预计耗时',
    colTotalSec: '总秒数',
    currentMatch: '当前接近',
    applyTier: '应用',
    noteTitle: '换算说明：bit 与 Byte、1000 与 1024 进制',
    noteItems: [
      '运营商宽带通常以比特每秒（Mbps / Gbps，小写 b）标称，而浏览器和下载软件多显示字节每秒（MB/s，大写 B）。因为 1 Byte = 8 bits，所以 100 Mbps 的理论满速下载约为 12.5 MB/s（100 ÷ 8）。',
      '十进制 SI（1000 进制）：1 GB = 1,000 MB = 1,000,000,000 Bytes（硬盘厂商与网络标准常用）；1 GB @ 100 Mbps 理论耗时正好为 80 秒（1 分 20 秒）。',
      '二进制 IEC（1024 进制）：1 GiB = 1,024 MiB = 1,073,741,824 Bytes（Windows 文件属性常用）；1 GiB @ 100 Mbps 理论耗时约为 85.9 秒（1 分 25.9 秒）。',
      '所有计算均在浏览器本地即时完成，不产生任何网络请求。',
    ],
    errors: {
      INVALID_FILE_SIZE: '请输入有效的文件大小数字。',
      NON_POSITIVE_FILE_SIZE: '文件大小必须大于 0。',
      INVALID_SPEED: '请输入有效的网速数字。',
      NON_POSITIVE_SPEED: '网速必须大于 0。',
      INVALID_DURATION: '目标耗时各字段必须为非负数字。',
      NON_POSITIVE_DURATION: '目标耗时总时长必须大于 0 秒。',
      INVALID_EFFICIENCY: '有效吞吐率必须在 1% 到 100% 之间。',
      OVERFLOW: '输入数值过大导致计算溢出，请调小数值后重试。',
    } as Record<DownloadCalcErrorCode, string>,
    summaryForward: (
      sizeText: string,
      speedText: string,
      base: BaseStandard,
      eff: number,
      durText: string,
      secText: string,
      mbpsText: string,
      mbsText: string
    ) =>
      `文件大小: ${sizeText} (${base} 进制)\n网络速率: ${speedText} (有效吞吐率 ${eff}%)\n预计耗时: ${durText} (${secText} 秒)\n等效速率: ${mbpsText} Mbps ≈ ${mbsText} MB/s`,
    summaryReverse: (
      sizeText: string,
      durText: string,
      base: BaseStandard,
      eff: number,
      mbpsText: string,
      gbpsText: string,
      mbsText: string
    ) =>
      `文件大小: ${sizeText} (${base} 进制)\n目标耗时: ${durText} (有效吞吐率 ${eff}%)\n所需带宽: ${mbpsText} Mbps (${gbpsText} Gbps) / ${mbsText} MB/s`,
  },
  'en-US': {
    modeTime: 'Calculate Transfer Time',
    modeBandwidth: 'Required Bandwidth (Reverse)',
    reset: 'Reset',
    copySummary: 'Copy Result',
    fileSizeLabel: 'File Size',
    fileSizePlaceholder: 'e.g. 1 or 4.7',
    speedLabel: 'Network Speed / Bandwidth',
    speedPlaceholder: 'e.g. 100',
    targetDurationLabel: 'Target Transfer Time',
    days: 'Days',
    hours: 'Hours',
    minutes: 'Minutes',
    seconds: 'Seconds',
    baseLabel: 'File Size Standard',
    base1000: 'Decimal 1000 (SI: 1 GB = 1000 MB)',
    base1024: 'Binary 1024 (IEC: 1 GiB = 1024 MiB)',
    efficiencyLabel: 'Effective Throughput (Protocol Overhead)',
    efficiencyHint: '100% is theoretical max; real-world TCP/HTTP is typically 85%–95%.',
    quickFilePresets: 'Common File Sizes',
    quickSpeedPresets: 'Common Speeds',
    quickDurationPresets: 'Target Durations',
    estimatedTimeTitle: 'Estimated Download / Upload Time',
    requiredBandwidthTitle: 'Minimum Required Bandwidth',
    totalSeconds: 'Total Seconds',
    totalData: 'Converted Size',
    bytesUnit: 'Bytes',
    bitsUnit: 'bits',
    effectiveRate: 'Effective Rate',
    nominalRate: 'Nominal Bandwidth',
    speedConversionTitle: 'Speed Unit Converter (1 Byte = 8 bits)',
    bitUnits: 'Bit Rate (ISP plans, lowercase b)',
    byteUnits: 'Byte Rate (File transfers, uppercase B)',
    comparisonTitle: 'Common Bandwidth Comparison Table',
    comparisonSubtitle: 'Click any tier row to apply it to the speed input above',
    colTier: 'Bandwidth Tier',
    colByteSpeed: 'Effective Byte Rate',
    colDuration: 'Estimated Time',
    colTotalSec: 'Total Seconds',
    currentMatch: 'Current',
    applyTier: 'Use',
    noteTitle: 'Reference: bit vs Byte & 1000 vs 1024 Base',
    noteItems: [
      'ISPs advertise speeds in bits per second (Mbps / Gbps, lowercase b), while browsers show bytes per second (MB/s, uppercase B). Since 1 Byte = 8 bits, 100 Mbps equals 12.5 MB/s theoretically (100 ÷ 8).',
      'Decimal SI (base 1000): 1 GB = 1,000 MB = 1,000,000,000 Bytes. At 100 Mbps, 1 GB takes exactly 80 seconds (1m 20s).',
      'Binary IEC (base 1024): 1 GiB = 1,024 MiB = 1,073,741,824 Bytes (commonly shown in Windows Explorer). At 100 Mbps, 1 GiB takes ~85.9 seconds (1m 25.9s).',
      'All calculations run 100% locally in your browser with zero network requests.',
    ],
    errors: {
      INVALID_FILE_SIZE: 'Please enter a valid number for file size.',
      NON_POSITIVE_FILE_SIZE: 'File size must be greater than 0.',
      INVALID_SPEED: 'Please enter a valid number for network speed.',
      NON_POSITIVE_SPEED: 'Network speed must be greater than 0.',
      INVALID_DURATION: 'Duration fields must be non-negative numbers.',
      NON_POSITIVE_DURATION: 'Target duration must be greater than 0 seconds.',
      INVALID_EFFICIENCY: 'Effective throughput must be between 1% and 100%.',
      OVERFLOW: 'Input values are too large and caused an overflow. Please use smaller numbers.',
    } as Record<DownloadCalcErrorCode, string>,
    summaryForward: (
      sizeText: string,
      speedText: string,
      base: BaseStandard,
      eff: number,
      durText: string,
      secText: string,
      mbpsText: string,
      mbsText: string
    ) =>
      `File Size: ${sizeText} (base ${base})\nSpeed: ${speedText} (efficiency ${eff}%)\nEstimated Time: ${durText} (${secText} s)\nEquivalent Rate: ${mbpsText} Mbps ≈ ${mbsText} MB/s`,
    summaryReverse: (
      sizeText: string,
      durText: string,
      base: BaseStandard,
      eff: number,
      mbpsText: string,
      gbpsText: string,
      mbsText: string
    ) =>
      `File Size: ${sizeText} (base ${base})\nTarget Time: ${durText} (efficiency ${eff}%)\nRequired Bandwidth: ${mbpsText} Mbps (${gbpsText} Gbps) / ${mbsText} MB/s`,
  },
  'ja-JP': {
    modeTime: 'ダウンロード・転送時間を計算',
    modeBandwidth: '目標時間から必要帯域を逆算',
    reset: 'リセット',
    copySummary: '結果をコピー',
    fileSizeLabel: 'ファイルサイズ',
    fileSizePlaceholder: '例: 1 または 4.7',
    speedLabel: '回線速度 / 転送レート',
    speedPlaceholder: '例: 100',
    targetDurationLabel: '目標転送時間',
    days: '日',
    hours: '時間',
    minutes: '分',
    seconds: '秒',
    baseLabel: '容量の進数基準',
    base1000: '10進法 1000（SI：1 GB = 1000 MB）',
    base1024: '2進法 1024（IEC：1 GiB = 1024 MiB）',
    efficiencyLabel: '実効スループット（プロトコル効率）',
    efficiencyHint: '100% は理論最大値。実際の TCP/HTTP 通信では 85%〜95% 程度が目安です。',
    quickFilePresets: 'よくあるファイルサイズ',
    quickSpeedPresets: 'よくある回線速度',
    quickDurationPresets: '目標時間のプリセット',
    estimatedTimeTitle: '推定ダウンロード / アップロード時間',
    requiredBandwidthTitle: '必要な最低帯域幅',
    totalSeconds: '合計秒数',
    totalData: 'データ量換算',
    bytesUnit: 'バイト (Bytes)',
    bitsUnit: 'ビット (bits)',
    effectiveRate: '実効転送速度',
    nominalRate: '公称帯域幅',
    speedConversionTitle: '通信速度の単位変換（1 Byte = 8 bits）',
    bitUnits: 'ビットレート（回線表記、小文字 b）',
    byteUnits: 'バイト毎秒（ダウンロード表示、大文字 B）',
    comparisonTitle: '主な回線速度ごとの転送時間比較表',
    comparisonSubtitle: '行をクリックするとその速度を上の入力欄に反映できます',
    colTier: '回線速度',
    colByteSpeed: '実効バイト速度',
    colDuration: '推定時間',
    colTotalSec: '合計秒数',
    currentMatch: '現在値に近い',
    applyTier: '適用',
    noteTitle: '換算の補足：bit と Byte・1000進法 と 1024進法',
    noteItems: [
      '回線契約の速度はビット毎秒（Mbps / Gbps、小文字 b）で表記され、ブラウザのダウンロード表示はバイト毎秒（MB/s、大文字 B）が使われます。1 Byte = 8 bits のため、100 Mbps の理論値は 12.5 MB/s（100 ÷ 8）です。',
      '10進法 SI（1000進）：1 GB = 1,000 MB = 1,000,000,000 Bytes。1 GB を 100 Mbps で転送すると理論上ちょうど 80 秒（1分20秒）です。',
      '2進法 IEC（1024進）：1 GiB = 1,024 MiB = 1,073,741,824 Bytes（Windows のプロパティ表示など）。1 GiB を 100 Mbps で転送すると約 85.9 秒（1分25.9秒）です。',
      'すべての計算はブラウザ内でローカル完結し、外部へ送信されません。',
    ],
    errors: {
      INVALID_FILE_SIZE: 'ファイルサイズには有効な数値を入力してください。',
      NON_POSITIVE_FILE_SIZE: 'ファイルサイズは 0 より大きい値を入力してください。',
      INVALID_SPEED: '回線速度には有効な数値を入力してください。',
      NON_POSITIVE_SPEED: '回線速度は 0 より大きい値を入力してください。',
      INVALID_DURATION: '目標時間の各項目には 0 以上の数値を入力してください。',
      NON_POSITIVE_DURATION: '目標時間の合計は 0 秒より大きくしてください。',
      INVALID_EFFICIENCY: '実効スループットは 1%〜100% の範囲で指定してください。',
      OVERFLOW: '数値が大きすぎて計算できません。より小さい値を入力してください。',
    } as Record<DownloadCalcErrorCode, string>,
    summaryForward: (
      sizeText: string,
      speedText: string,
      base: BaseStandard,
      eff: number,
      durText: string,
      secText: string,
      mbpsText: string,
      mbsText: string
    ) =>
      `ファイルサイズ: ${sizeText} (${base}進)\n回線速度: ${speedText} (実効効率 ${eff}%)\n推定時間: ${durText} (${secText} 秒)\n換算速度: ${mbpsText} Mbps ≈ ${mbsText} MB/s`,
    summaryReverse: (
      sizeText: string,
      durText: string,
      base: BaseStandard,
      eff: number,
      mbpsText: string,
      gbpsText: string,
      mbsText: string
    ) =>
      `ファイルサイズ: ${sizeText} (${base}進)\n目標時間: ${durText} (実効効率 ${eff}%)\n必要帯域: ${mbpsText} Mbps (${gbpsText} Gbps) / ${mbsText} MB/s`,
  },
} as const

export default function DownloadTimeCalculator() {
  const { language: lang } = useI18n()
  const ui = COPY[lang]

  const [mode, setMode] = useState<CalculatorMode>('time')
  const [fileSize, setFileSize] = useState('1')
  const [fileSizeUnit, setFileSizeUnit] = useState<FileSizeUnit>('GB')
  const [speed, setSpeed] = useState('100')
  const [speedUnit, setSpeedUnit] = useState<SpeedUnit>('Mbps')
  const [base, setBase] = useState<BaseStandard>(1000)
  const [efficiency, setEfficiency] = useState('100')

  // Reverse mode target duration
  const [targetDays, setTargetDays] = useState('0')
  const [targetHours, setTargetHours] = useState('0')
  const [targetMinutes, setTargetMinutes] = useState('5')
  const [targetSeconds, setTargetSeconds] = useState('0')

  const forwardResult = useMemo(() => {
    if (mode !== 'time') return null
    return calculateDownloadTime({
      fileSize,
      fileSizeUnit,
      speed,
      speedUnit,
      base,
      efficiencyPercent: efficiency,
    })
  }, [mode, fileSize, fileSizeUnit, speed, speedUnit, base, efficiency])

  const reverseResult = useMemo(() => {
    if (mode !== 'bandwidth') return null
    return calculateRequiredBandwidth({
      fileSize,
      fileSizeUnit,
      days: targetDays,
      hours: targetHours,
      minutes: targetMinutes,
      seconds: targetSeconds,
      base,
      efficiencyPercent: efficiency,
    })
  }, [mode, fileSize, fileSizeUnit, targetDays, targetHours, targetMinutes, targetSeconds, base, efficiency])

  const handleReset = () => {
    setFileSize('1')
    setFileSizeUnit('GB')
    setSpeed('100')
    setSpeedUnit('Mbps')
    setBase(1000)
    setEfficiency('100')
    setTargetDays('0')
    setTargetHours('0')
    setTargetMinutes('5')
    setTargetSeconds('0')
  }

  const copyText = useMemo(() => {
    const sizeText = `${fileSize.trim()} ${getFileSizeUnitLabel(fileSizeUnit, base)}`
    if (mode === 'time' && forwardResult?.ok) {
      return ui.summaryForward(
        sizeText,
        `${speed.trim()} ${speedUnit}`,
        base,
        forwardResult.efficiencyPercent,
        formatDuration(forwardResult.duration, lang),
        formatMetric(forwardResult.duration.totalSeconds, 2),
        formatMetric(forwardResult.effectiveSpeed.mbps, 2),
        formatMetric(forwardResult.effectiveSpeed.mbPerSec, 2)
      )
    }
    if (mode === 'bandwidth' && reverseResult?.ok) {
      return ui.summaryReverse(
        sizeText,
        formatDuration(reverseResult.targetDuration, lang),
        base,
        reverseResult.efficiencyPercent,
        formatMetric(reverseResult.requiredNominalSpeed.mbps, 2),
        formatMetric(reverseResult.requiredNominalSpeed.gbps, 3),
        formatMetric(reverseResult.requiredNominalSpeed.mbPerSec, 2)
      )
    }
    return ''
  }, [mode, forwardResult, reverseResult, fileSize, fileSizeUnit, speed, speedUnit, base, lang, ui])

  const activeError =
    mode === 'time'
      ? forwardResult && 'error' in forwardResult
        ? forwardResult.error
        : null
      : reverseResult && 'error' in reverseResult
        ? reverseResult.error
        : null

  const activeSpeedConversions =
    mode === 'time'
      ? forwardResult?.ok
        ? forwardResult.effectiveSpeed
        : null
      : reverseResult?.ok
        ? reverseResult.requiredNominalSpeed
        : null

  const currentNominalMbps = forwardResult?.ok ? forwardResult.nominalSpeed.mbps : null

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Top Mode Switcher & Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-100/80 dark:bg-gray-900 p-1">
            <button
              type="button"
              onClick={() => setMode('time')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                mode === 'time'
                  ? 'bg-white dark:bg-gray-800 text-brand-600 dark:text-brand-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>{ui.modeTime}</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('bandwidth')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                mode === 'bandwidth'
                  ? 'bg-white dark:bg-gray-800 text-brand-600 dark:text-brand-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              <Gauge className="w-4 h-4" />
              <span>{ui.modeBandwidth}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {copyText && <CopyButton text={copyText} label={ui.copySummary} />}
            <button
              type="button"
              onClick={handleReset}
              className="btn-secondary btn-sm inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{ui.reset}</span>
            </button>
          </div>
        </div>

        {/* Main Input & Result Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Inputs */}
          <div className="lg:col-span-7 space-y-5">
            <div className="card p-5 space-y-5">
              {/* File Size */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  {ui.fileSizeLabel}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={fileSize}
                    onChange={e => setFileSize(e.target.value)}
                    placeholder={ui.fileSizePlaceholder}
                    className={`input flex-1 font-mono text-base ${
                      activeError?.field === 'fileSize' ? 'border-red-500 focus:ring-red-500' : ''
                    }`}
                  />
                  <select
                    value={fileSizeUnit}
                    onChange={e => setFileSizeUnit(e.target.value as FileSizeUnit)}
                    className="input w-36 font-mono text-sm"
                    aria-label={ui.fileSizeLabel}
                  >
                    {FILE_SIZE_UNITS.map(u => (
                      <option key={u} value={u}>
                        {getFileSizeUnitLabel(u, base)}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Quick File Size Presets */}
                <div className="pt-1">
                  <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400 mb-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{ui.quickFilePresets}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {FILE_SIZE_PRESETS.map(p => {
                      const active = fileSize === p.value && fileSizeUnit === p.unit
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setFileSize(p.value)
                            setFileSizeUnit(p.unit)
                          }}
                          className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                            active
                              ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                              : 'border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50 text-gray-600 dark:text-gray-400 hover:border-brand-400'
                          }`}
                        >
                          {p.label[lang]}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              {/* Conditional Second Input: Speed (Forward) vs Target Duration (Reverse) */}
              {mode === 'time' ? (
                <div className="space-y-2 pt-2 border-t border-gray-100 dark:border-gray-800">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    {ui.speedLabel}
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={speed}
                      onChange={e => setSpeed(e.target.value)}
                      placeholder={ui.speedPlaceholder}
                      className={`input flex-1 font-mono text-base ${
                        activeError?.field === 'speed' ? 'border-red-500 focus:ring-red-500' : ''
                      }`}
                    />
                    <select
                      value={speedUnit}
                      onChange={e => setSpeedUnit(e.target.value as SpeedUnit)}
                      className="input w-36 font-mono text-sm"
                      aria-label={ui.speedLabel}
                    >
                      {SPEED_UNITS.map(u => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Quick Speed Presets */}
                  <div className="pt-1">
                    <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400 mb-1.5">
                      <Wifi className="w-3.5 h-3.5" />
                      <span>{ui.quickSpeedPresets}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {SPEED_PRESETS.map(p => {
                        const active = speed === p.value && speedUnit === p.unit
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              setSpeed(p.value)
                              setSpeedUnit(p.unit)
                            }}
                            className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                              active
                                ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-950/50 text-cyan-700 dark:text-cyan-300'
                                : 'border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50 text-gray-600 dark:text-gray-400 hover:border-cyan-400'
                            }`}
                          >
                            {p.label[lang]}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 pt-2 border-t border-gray-100 dark:border-gray-800">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    {ui.targetDurationLabel}
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div>
                      <span className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                        {ui.days}
                      </span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={targetDays}
                        onChange={e => setTargetDays(e.target.value)}
                        className={`input w-full font-mono text-sm ${
                          activeError?.field === 'duration' ? 'border-red-500' : ''
                        }`}
                      />
                    </div>
                    <div>
                      <span className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                        {ui.hours}
                      </span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={targetHours}
                        onChange={e => setTargetHours(e.target.value)}
                        className={`input w-full font-mono text-sm ${
                          activeError?.field === 'duration' ? 'border-red-500' : ''
                        }`}
                      />
                    </div>
                    <div>
                      <span className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                        {ui.minutes}
                      </span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={targetMinutes}
                        onChange={e => setTargetMinutes(e.target.value)}
                        className={`input w-full font-mono text-sm ${
                          activeError?.field === 'duration' ? 'border-red-500' : ''
                        }`}
                      />
                    </div>
                    <div>
                      <span className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                        {ui.seconds}
                      </span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={targetSeconds}
                        onChange={e => setTargetSeconds(e.target.value)}
                        className={`input w-full font-mono text-sm ${
                          activeError?.field === 'duration' ? 'border-red-500' : ''
                        }`}
                      />
                    </div>
                  </div>

                  {/* Quick Duration Presets */}
                  <div className="pt-1">
                    <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400 mb-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{ui.quickDurationPresets}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {DURATION_PRESETS.map(p => {
                        const active =
                          targetDays === p.days &&
                          targetHours === p.hours &&
                          targetMinutes === p.minutes &&
                          targetSeconds === p.seconds
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              setTargetDays(p.days)
                              setTargetHours(p.hours)
                              setTargetMinutes(p.minutes)
                              setTargetSeconds(p.seconds)
                            }}
                            className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                              active
                                ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-950/50 text-cyan-700 dark:text-cyan-300'
                                : 'border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50 text-gray-600 dark:text-gray-400 hover:border-cyan-400'
                            }`}
                          >
                            {p.label[lang]}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Base Standard & Protocol Efficiency */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-gray-100 dark:border-gray-800">
                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                    {ui.baseLabel}
                  </span>
                  <div className="flex flex-col gap-1.5">
                    {([1000, 1024] as const).map(b => (
                      <button
                        key={b}
                        type="button"
                        onClick={() => setBase(b)}
                        className={`text-left px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
                          base === b
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                            : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-700'
                        }`}
                      >
                        {b === 1000 ? ui.base1000 : ui.base1024}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      {ui.efficiencyLabel}
                    </span>
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={efficiency}
                        onChange={e => setEfficiency(e.target.value)}
                        className={`input w-16 py-0.5 px-2 text-right font-mono text-xs ${
                          activeError?.field === 'efficiency' ? 'border-red-500' : ''
                        }`}
                        aria-label={ui.efficiencyLabel}
                      />
                      <span className="text-xs text-gray-500">%</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {EFFICIENCY_PRESETS.map(p => (
                      <button
                        key={p.value}
                        type="button"
                        onClick={() => setEfficiency(p.value)}
                        className={`px-2 py-1 rounded-md border text-xs transition-colors ${
                          efficiency === p.value
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300 font-medium'
                            : 'border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 hover:border-gray-300'
                        }`}
                      >
                        {p.label[lang]}
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed">
                    {ui.efficiencyHint}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Primary Result Card */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            {activeError ? (
              <div className="card p-6 border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/20 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-red-700 dark:text-red-300 font-medium">
                  {ui.errors[activeError.code]}
                </div>
              </div>
            ) : mode === 'time' && forwardResult?.ok ? (
              <div className="card p-6 bg-gradient-to-br from-cyan-50/80 via-white to-brand-50/60 dark:from-cyan-950/30 dark:via-gray-900 dark:to-brand-950/20 border-cyan-200/80 dark:border-cyan-900/50 space-y-5">
                <div className="flex items-center gap-2 text-cyan-700 dark:text-cyan-400 text-sm font-semibold">
                  <DownloadCloud className="w-4 h-4" />
                  <span>{ui.estimatedTimeTitle}</span>
                </div>

                <div>
                  <div className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 dark:text-white font-mono break-words">
                    {formatDuration(forwardResult.duration, lang)}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500 dark:text-gray-400 font-mono">
                    <span>
                      {ui.totalSeconds}: {formatMetric(forwardResult.duration.totalSeconds, 2)} s
                    </span>
                    {forwardResult.efficiencyPercent < 100 && (
                      <span>({forwardResult.efficiencyPercent}%)</span>
                    )}
                  </div>
                </div>

                {/* Breakdown grid */}
                <div className="grid grid-cols-2 gap-3 pt-4 border-t border-gray-200/70 dark:border-gray-800">
                  <div className="rounded-xl bg-white/80 dark:bg-gray-900/70 border border-gray-200/70 dark:border-gray-800 p-3">
                    <div className="text-xs text-gray-500 dark:text-gray-400">{ui.effectiveRate}</div>
                    <div className="mt-1 text-lg font-bold font-mono text-gray-900 dark:text-gray-100">
                      {formatMetric(forwardResult.effectiveSpeed.mbPerSec, 2)} MB/s
                    </div>
                    <div className="text-xs font-mono text-gray-500 dark:text-gray-400">
                      {formatMetric(forwardResult.effectiveSpeed.mbps, 2)} Mbps
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/80 dark:bg-gray-900/70 border border-gray-200/70 dark:border-gray-800 p-3">
                    <div className="text-xs text-gray-500 dark:text-gray-400">{ui.totalData}</div>
                    <div className="mt-1 text-sm font-semibold font-mono text-gray-900 dark:text-gray-100 truncate">
                      {formatMetric(forwardResult.fileSizeBytes, 0)} B
                    </div>
                    <div className="text-xs font-mono text-gray-500 dark:text-gray-400 truncate">
                      {formatMetric(forwardResult.fileSizeBits, 0)} bits
                    </div>
                  </div>
                </div>
              </div>
            ) : mode === 'bandwidth' && reverseResult?.ok ? (
              <div className="card p-6 bg-gradient-to-br from-brand-50/80 via-white to-cyan-50/60 dark:from-brand-950/30 dark:via-gray-900 dark:to-cyan-950/20 border-brand-200/80 dark:border-brand-900/50 space-y-5">
                <div className="flex items-center gap-2 text-brand-700 dark:text-brand-400 text-sm font-semibold">
                  <Gauge className="w-4 h-4" />
                  <span>{ui.requiredBandwidthTitle}</span>
                </div>

                <div>
                  <div className="text-3xl sm:text-4xl font-bold tracking-tight text-gray-900 dark:text-white font-mono break-words">
                    {reverseResult.requiredNominalSpeed.mbps >= 1000
                      ? `${formatMetric(reverseResult.requiredNominalSpeed.gbps, 2)} Gbps`
                      : `${formatMetric(reverseResult.requiredNominalSpeed.mbps, 2)} Mbps`}
                  </div>
                  <div className="mt-2 text-sm font-mono text-gray-600 dark:text-gray-300">
                    ≈ {formatMetric(reverseResult.requiredNominalSpeed.mbPerSec, 2)} MB/s
                    {reverseResult.requiredNominalSpeed.mbps >= 1000 && (
                      <span className="ml-2 text-xs text-gray-500 dark:text-gray-400">
                        ({formatMetric(reverseResult.requiredNominalSpeed.mbps, 1)} Mbps)
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-4 border-t border-gray-200/70 dark:border-gray-800">
                  <div className="rounded-xl bg-white/80 dark:bg-gray-900/70 border border-gray-200/70 dark:border-gray-800 p-3">
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {ui.targetDurationLabel}
                    </div>
                    <div className="mt-1 text-base font-bold font-mono text-gray-900 dark:text-gray-100">
                      {formatDuration(reverseResult.targetDuration, lang)}
                    </div>
                    <div className="text-xs font-mono text-gray-500 dark:text-gray-400">
                      {formatMetric(reverseResult.targetDuration.totalSeconds, 2)} s
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/80 dark:bg-gray-900/70 border border-gray-200/70 dark:border-gray-800 p-3">
                    <div className="text-xs text-gray-500 dark:text-gray-400">{ui.totalData}</div>
                    <div className="mt-1 text-sm font-semibold font-mono text-gray-900 dark:text-gray-100 truncate">
                      {formatMetric(reverseResult.fileSizeBytes, 0)} B
                    </div>
                    <div className="text-xs font-mono text-gray-500 dark:text-gray-400 truncate">
                      {formatMetric(reverseResult.fileSizeBits, 0)} bits
                    </div>
                  </div>
                </div>
              </div>
            ) : null}

            {/* Speed Unit Conversions Panel */}
            {activeSpeedConversions && (
              <div className="card p-5 space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-200">
                  <ArrowLeftRight className="w-4 h-4 text-cyan-500" />
                  <span>{ui.speedConversionTitle}</span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="space-y-1.5">
                    <div className="text-gray-500 dark:text-gray-400 font-medium">{ui.bitUnits}</div>
                    <div className="rounded-lg bg-gray-50 dark:bg-gray-900/70 p-2.5 space-y-1 font-mono">
                      <div className="flex justify-between">
                        <span className="text-gray-500">Kbps</span>
                        <span className="font-semibold text-gray-900 dark:text-gray-100">
                          {formatMetric(activeSpeedConversions.kbps, 2)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Mbps</span>
                        <span className="font-semibold text-cyan-600 dark:text-cyan-400">
                          {formatMetric(activeSpeedConversions.mbps, 2)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Gbps</span>
                        <span className="font-semibold text-gray-900 dark:text-gray-100">
                          {formatMetric(activeSpeedConversions.gbps, 4)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <div className="text-gray-500 dark:text-gray-400 font-medium">{ui.byteUnits}</div>
                    <div className="rounded-lg bg-gray-50 dark:bg-gray-900/70 p-2.5 space-y-1 font-mono">
                      <div className="flex justify-between">
                        <span className="text-gray-500">KB/s</span>
                        <span className="font-semibold text-gray-900 dark:text-gray-100">
                          {formatMetric(activeSpeedConversions.kbPerSec, 2)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">MB/s</span>
                        <span className="font-semibold text-brand-600 dark:text-brand-400">
                          {formatMetric(activeSpeedConversions.mbPerSec, 2)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">GB/s</span>
                        <span className="font-semibold text-gray-900 dark:text-gray-100">
                          {formatMetric(activeSpeedConversions.gbPerSec, 4)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Common Bandwidth Comparison Table (shown when file size is valid in forward mode) */}
        {mode === 'time' && forwardResult?.ok && (
          <div className="card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {ui.comparisonTitle}
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.comparisonSubtitle}
                </p>
              </div>
              <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                {fileSize.trim()} {getFileSizeUnitLabel(fileSizeUnit, base)} · {base}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                    <th className="py-2.5 px-3 font-medium">{ui.colTier}</th>
                    <th className="py-2.5 px-3 font-medium">{ui.colByteSpeed}</th>
                    <th className="py-2.5 px-3 font-medium">{ui.colDuration}</th>
                    <th className="py-2.5 px-3 font-medium text-right">{ui.colTotalSec}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                  {forwardResult.comparisons.map(row => {
                    const isClose =
                      currentNominalMbps !== null &&
                      Math.abs(currentNominalMbps - row.mbps) / row.mbps < 0.01
                    return (
                      <tr
                        key={row.id}
                        onClick={() => {
                          setSpeed(String(row.mbps))
                          setSpeedUnit('Mbps')
                        }}
                        className={`cursor-pointer transition-colors ${
                          isClose
                            ? 'bg-cyan-50/70 dark:bg-cyan-950/30 font-medium'
                            : 'hover:bg-gray-50 dark:hover:bg-gray-800/50'
                        }`}
                      >
                        <td className="py-2.5 px-3 font-mono text-gray-900 dark:text-gray-100">
                          <div className="flex items-center gap-2">
                            <span>{row.label}</span>
                            {isClose && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-100 dark:bg-cyan-900/60 text-cyan-700 dark:text-cyan-300 font-sans">
                                {ui.currentMatch}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-gray-600 dark:text-gray-300">
                          {formatMetric(row.speedConversions.mbPerSec, 2)} MB/s
                        </td>
                        <td className="py-2.5 px-3 font-mono font-semibold text-brand-600 dark:text-brand-400">
                          {formatDuration(row.duration, lang)}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-right text-gray-500 dark:text-gray-400">
                          {formatMetric(row.duration.totalSeconds, 2)} s
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Reference Notes */}
        <div className="card p-5 space-y-2.5 bg-gray-50/70 dark:bg-gray-900/40">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-200">
            <Info className="w-4 h-4 text-brand-500" />
            <span>{ui.noteTitle}</span>
          </div>
          <ul className="list-disc pl-5 space-y-1.5 text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
            {ui.noteItems.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </ToolPage>
  )
}
