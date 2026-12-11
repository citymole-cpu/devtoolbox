import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  History,
  Info,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import { copyToClipboard, downloadFile } from '../../lib/utils'
import {
  MAX_UUID_COUNT,
  MIN_UUID_COUNT,
  type UuidCase,
  type UuidErrorCode,
  type UuidVersion,
  formatUuid,
  formatUuidBatchForExport,
  generateUuids,
  validateUuidOptions,
} from '../../lib/uuidGenerator'

const MAX_HISTORY_ENTRIES = 20
const QUICK_COUNTS = [1, 5, 10, 20, 50, 100]

interface BatchHistoryEntry {
  id: string
  createdAt: string
  version: UuidVersion
  rawUuids: string[]
  letterCase: UuidCase
  hyphens: boolean
}

export default function UuidGenerator() {
  const { language } = useI18n()

  const [version, setVersion] = useState<UuidVersion>('v4')
  const [countInput, setCountInput] = useState<string>('5')
  const [letterCase, setLetterCase] = useState<UuidCase>('lowercase')
  const [hyphens, setHyphens] = useState<boolean>(true)
  const [currentRawUuids, setCurrentRawUuids] = useState<string[]>([])
  const [currentVersion, setCurrentVersion] = useState<UuidVersion>('v4')
  const [errorCode, setErrorCode] = useState<UuidErrorCode | null>(null)
  const [history, setHistory] = useState<BatchHistoryEntry[]>([])
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false)
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null)
  const [copiedAll, setCopiedAll] = useState<boolean>(false)

  const initializedRef = useRef(false)
  const historySeqRef = useRef(0)

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        configTitle: 'Generator Settings',
        versionLabel: 'UUID Version',
        versionV4: 'UUID v4 (Random)',
        versionV1: 'UUID v1 (Timestamp + Random Node)',
        v4Hint: 'Generated via crypto.randomUUID() with automatic crypto.getRandomValues() fallback.',
        v1Note:
          'v1 Note: Implemented locally with a monotonic 60-bit timestamp and CSPRNG 48-bit random node (multicast bit set; non-standard MAC node, no hardware MAC accessed).',
        countLabel: 'Batch Count',
        countRange: `${MIN_UUID_COUNT}–${MAX_UUID_COUNT}`,
        formatLabel: 'Output Format',
        lowercase: 'Lowercase (a–f)',
        uppercase: 'Uppercase (A–F)',
        withHyphens: 'With Hyphens (8-4-4-4-12)',
        noHyphens: 'No Hyphens (32 hex)',
        generateBtn: 'Generate UUIDs',
        outputTitle: 'Generated UUIDs',
        totalBadge: (n: number) => `${n} item${n === 1 ? '' : 's'}`,
        copyAll: 'Copy All',
        copiedAll: 'Copied',
        downloadTxt: 'Download .txt',
        emptyOutput: 'Click "Generate UUIDs" above to create a batch of UUIDs.',
        historyTitle: 'Generation History',
        historyCount: (n: number) => `${n} / ${MAX_HISTORY_ENTRIES}`,
        clearHistory: 'Clear History',
        historyEmpty: 'No generation history yet.',
        restoreBatch: 'Load',
        showItems: 'Details',
        hideItems: 'Hide',
        formatTag: (c: UuidCase, h: boolean) =>
          `${c === 'uppercase' ? 'UPPER' : 'lower'} · ${h ? 'Hyphens' : 'Compact'}`,
        securityNote:
          '100% client-side execution using Web Crypto API (crypto.randomUUID / crypto.getRandomValues). Nothing is ever sent to any server.',
        errors: {
          INVALID_VERSION: 'Unsupported UUID version selected.',
          INVALID_COUNT_TYPE: 'Please enter a valid number for batch count.',
          INVALID_COUNT_INTEGER: 'Batch count must be a whole integer.',
          COUNT_OUT_OF_RANGE: `Batch count must be between ${MIN_UUID_COUNT} and ${MAX_UUID_COUNT}.`,
          INVALID_CASE: 'Invalid letter case option.',
          INVALID_HYPHENS: 'Invalid hyphen option.',
          CRYPTO_UNAVAILABLE: 'Web Crypto API is unavailable in this browser environment.',
        } as Record<UuidErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        configTitle: '生成設定',
        versionLabel: 'UUID バージョン',
        versionV4: 'UUID v4（ランダム）',
        versionV1: 'UUID v1（タイムスタンプ + ランダムノード）',
        v4Hint: 'crypto.randomUUID() を優先使用し、非対応時は crypto.getRandomValues() にフォールバックします。',
        v1Note:
          'v1 の仕様注記: 外部ライブラリを使わず、単調増加する 60 ビットタイムスタンプと乱数ノード（マルチキャストビット設定・非標準 MAC ノード）で生成します。',
        countLabel: '生成数',
        countRange: `${MIN_UUID_COUNT}–${MAX_UUID_COUNT}`,
        formatLabel: '出力フォーマット',
        lowercase: '小文字 (a–f)',
        uppercase: '大文字 (A–F)',
        withHyphens: 'ハイフンあり (8-4-4-4-12)',
        noHyphens: 'ハイフンなし (32文字)',
        generateBtn: 'UUID を生成',
        outputTitle: '生成結果',
        totalBadge: (n: number) => `${n} 件`,
        copyAll: 'すべてコピー',
        copiedAll: 'コピー済み',
        downloadTxt: '.txt ダウンロード',
        emptyOutput: '上の「UUID を生成」をクリックして生成してください。',
        historyTitle: '生成履歴',
        historyCount: (n: number) => `${n} / ${MAX_HISTORY_ENTRIES}`,
        clearHistory: '履歴をクリア',
        historyEmpty: '生成履歴はまだありません。',
        restoreBatch: '復元',
        showItems: '展開',
        hideItems: '折りたたむ',
        formatTag: (c: UuidCase, h: boolean) =>
          `${c === 'uppercase' ? '大文字' : '小文字'} · ${h ? 'ハイフン有' : 'ハイフン無'}`,
        securityNote:
          'Web Crypto API（crypto.randomUUID / crypto.getRandomValues）を用いてブラウザ内で生成しており、データは外部送信されません。',
        errors: {
          INVALID_VERSION: 'サポートされていない UUID バージョンです。',
          INVALID_COUNT_TYPE: '生成数には有効な数値を入力してください。',
          INVALID_COUNT_INTEGER: '生成数は整数で入力してください。',
          COUNT_OUT_OF_RANGE: `生成数は ${MIN_UUID_COUNT}〜${MAX_UUID_COUNT} の範囲で指定してください。`,
          INVALID_CASE: '大文字・小文字の設定が無効です。',
          INVALID_HYPHENS: 'ハイフンの設定が無効です。',
          CRYPTO_UNAVAILABLE: 'このブラウザ環境では Web Crypto API を利用できません。',
        } as Record<UuidErrorCode, string>,
      }
    }

    return {
      configTitle: '生成参数配置',
      versionLabel: 'UUID 版本',
      versionV4: 'UUID v4（随机）',
      versionV1: 'UUID v1（时间戳 + 随机节点）',
      v4Hint: '优先调用浏览器原生 crypto.randomUUID()，不支持时自动回退到 crypto.getRandomValues() 实现。',
      v1Note:
        'v1 说明：纯前端使用单调递增 60 位时间戳 + 密码学随机 48 位节点实现（已置组播位，属于非标准 MAC 节点，不读取本机网卡 MAC）。',
      countLabel: '批量生成数量',
      countRange: `${MIN_UUID_COUNT}–${MAX_UUID_COUNT} 个`,
      formatLabel: '格式选项',
      lowercase: '小写 (a–f)',
      uppercase: '大写 (A–F)',
      withHyphens: '带连字符 (8-4-4-4-12)',
      noHyphens: '不带连字符 (32位)',
      generateBtn: '生成 UUID',
      outputTitle: '生成结果',
      totalBadge: (n: number) => `共 ${n} 个`,
      copyAll: '复制全部',
      copiedAll: '已复制',
      downloadTxt: '下载 .txt',
      emptyOutput: '请点击上方「生成 UUID」按钮生成批量 UUID。',
      historyTitle: '历史记录',
      historyCount: (n: number) => `${n} / ${MAX_HISTORY_ENTRIES} 次`,
      clearHistory: '清空历史',
      historyEmpty: '暂无批量生成记录。',
      restoreBatch: '载入结果',
      showItems: '展开',
      hideItems: '收起',
      formatTag: (c: UuidCase, h: boolean) =>
        `${c === 'uppercase' ? '大写' : '小写'} · ${h ? '带连字符' : '无连字符'}`,
      securityNote:
        '全程在浏览器本地通过 Web Crypto API（crypto.randomUUID / crypto.getRandomValues）生成，无第三方依赖，绝不上传任何数据。',
      errors: {
        INVALID_VERSION: '不支持的 UUID 版本。',
        INVALID_COUNT_TYPE: '请输入有效的生成数量。',
        INVALID_COUNT_INTEGER: '生成数量必须为整数。',
        COUNT_OUT_OF_RANGE: `生成数量必须在 ${MIN_UUID_COUNT} 到 ${MAX_UUID_COUNT} 之间。`,
        INVALID_CASE: '大小写格式参数无效。',
        INVALID_HYPHENS: '连字符参数无效。',
        CRYPTO_UNAVAILABLE: '当前浏览器环境不支持 Web Crypto API。',
      } as Record<UuidErrorCode, string>,
    }
  }, [language])

  const parseCountInput = useCallback((raw: string): number => {
    const trimmed = raw.trim()
    if (!trimmed) return Number.NaN
    return Number(trimmed)
  }, [])

  const runGeneration = useCallback(
    (targetVersion: UuidVersion, rawCountStr: string, targetCase: UuidCase, targetHyphens: boolean) => {
      const parsedCount = parseCountInput(rawCountStr)
      const result = generateUuids({
        version: targetVersion,
        count: parsedCount,
        letterCase: targetCase,
        hyphens: targetHyphens,
      })

      if (!result.ok) {
        setErrorCode(result.error)
        return
      }

      setErrorCode(null)
      const rawUuids = result.data.map(item => item.raw)
      setCurrentRawUuids(rawUuids)
      setCurrentVersion(targetVersion)

      historySeqRef.current += 1
      const entry: BatchHistoryEntry = {
        id: `${Date.now()}-${historySeqRef.current}`,
        createdAt: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }),
        version: targetVersion,
        rawUuids,
        letterCase: targetCase,
        hyphens: targetHyphens,
      }
      setHistory(prev => [entry, ...prev].slice(0, MAX_HISTORY_ENTRIES))
    },
    [parseCountInput]
  )

  useEffect(() => {
    if (initializedRef.current) return
    initializedRef.current = true
    runGeneration('v4', '5', 'lowercase', true)
  }, [runGeneration])

  const sliderCount = useMemo(() => {
    const parsed = parseCountInput(countInput)
    if (!Number.isFinite(parsed)) return MIN_UUID_COUNT
    return Math.min(MAX_UUID_COUNT, Math.max(MIN_UUID_COUNT, Math.trunc(parsed)))
  }, [countInput, parseCountInput])

  const handleCountInputChange = (val: string) => {
    setCountInput(val)
    const parsed = parseCountInput(val)
    const err = validateUuidOptions({
      version,
      count: parsed,
      letterCase,
      hyphens,
    })
    setErrorCode(err)
  }

  const handleSliderChange = (num: number) => {
    setCountInput(String(num))
    setErrorCode(null)
  }

  const handleVersionChange = (nextVersion: UuidVersion) => {
    setVersion(nextVersion)
    runGeneration(nextVersion, countInput, letterCase, hyphens)
  }

  const handleGenerateClick = () => {
    runGeneration(version, countInput, letterCase, hyphens)
  }

  const formattedUuids = useMemo(
    () => currentRawUuids.map(raw => formatUuid(raw, { letterCase, hyphens })),
    [currentRawUuids, letterCase, hyphens]
  )

  const batchExportText = useMemo(
    () => formatUuidBatchForExport(formattedUuids),
    [formattedUuids]
  )

  const handleCopyAll = async () => {
    if (!batchExportText) return
    const ok = await copyToClipboard(batchExportText)
    if (ok) {
      setCopiedAll(true)
      setTimeout(() => setCopiedAll(false), 2000)
    }
  }

  const handleDownloadTxt = () => {
    if (!batchExportText) return
    downloadFile(batchExportText, `uuids-${currentVersion}.txt`, 'text/plain;charset=utf-8')
  }

  const handleLoadHistoryEntry = (entry: BatchHistoryEntry) => {
    setVersion(entry.version)
    setCurrentVersion(entry.version)
    setLetterCase(entry.letterCase)
    setHyphens(entry.hyphens)
    setCountInput(String(entry.rawUuids.length))
    setCurrentRawUuids(entry.rawUuids)
    setErrorCode(null)
  }

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* 配置卡片 */}
        <div className="card p-5 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold">{ui.configTitle}</h2>
            <button
              type="button"
              onClick={handleGenerateClick}
              className="btn-primary btn-sm"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{ui.generateBtn}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* 版本选择 */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {ui.versionLabel}
              </span>
              <div className="flex flex-col gap-2">
                {([
                  { id: 'v4' as UuidVersion, label: ui.versionV4 },
                  { id: 'v1' as UuidVersion, label: ui.versionV1 },
                ]).map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleVersionChange(opt.id)}
                    className={`px-3 py-2 rounded-lg text-left text-sm font-medium border transition-colors ${
                      version === opt.id
                        ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                        : 'bg-gray-50 dark:bg-gray-800/70 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 flex items-start gap-1.5 mt-1 leading-relaxed">
                <Info className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-brand-500" />
                <span>{version === 'v1' ? ui.v1Note : ui.v4Hint}</span>
              </p>
            </div>

            {/* 数量滑块 + 数字输入联动 */}
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="uuid-count-input"
                  className="text-xs font-medium text-gray-500 dark:text-gray-400"
                >
                  {ui.countLabel} ({ui.countRange})
                </label>
                <input
                  id="uuid-count-input"
                  type="number"
                  min={MIN_UUID_COUNT}
                  max={MAX_UUID_COUNT}
                  step={1}
                  value={countInput}
                  onChange={e => handleCountInputChange(e.target.value)}
                  className="w-24 px-2.5 py-1.5 rounded-lg border bg-white dark:bg-gray-900 text-sm font-mono text-right focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500"
                />
              </div>

              <input
                type="range"
                aria-label={ui.countLabel}
                min={MIN_UUID_COUNT}
                max={MAX_UUID_COUNT}
                step={1}
                value={sliderCount}
                onChange={e => handleSliderChange(Number(e.target.value))}
                className="w-full accent-brand-600 cursor-pointer"
              />

              <div className="flex flex-wrap gap-1.5">
                {QUICK_COUNTS.map(n => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => handleSliderChange(n)}
                    className={`px-2.5 py-1 rounded-md text-xs font-mono border transition-colors ${
                      countInput.trim() === String(n)
                        ? 'bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300 border-brand-300 dark:border-brand-700'
                        : 'bg-gray-50 dark:bg-gray-800/60 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            {/* 格式开关 */}
            <div className="flex flex-col gap-2.5">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {ui.formatLabel}
              </span>

              <div className="grid grid-cols-2 rounded-lg bg-gray-100 dark:bg-gray-950 p-1 border border-gray-200 dark:border-gray-800">
                {([
                  { id: 'lowercase' as UuidCase, label: ui.lowercase },
                  { id: 'uppercase' as UuidCase, label: ui.uppercase },
                ]).map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLetterCase(opt.id)}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                      letterCase === opt.id
                        ? 'bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 shadow-sm'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 rounded-lg bg-gray-100 dark:bg-gray-950 p-1 border border-gray-200 dark:border-gray-800">
                {([
                  { value: true, label: ui.withHyphens },
                  { value: false, label: ui.noHyphens },
                ]).map(opt => (
                  <button
                    key={String(opt.value)}
                    type="button"
                    onClick={() => setHyphens(opt.value)}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                      hyphens === opt.value
                        ? 'bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 shadow-sm'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {errorCode && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-sm flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{ui.errors[errorCode]}</span>
            </div>
          )}
        </div>

        {/* 生成结果列表 */}
        <div className="card p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold">{ui.outputTitle}</h2>
              {formattedUuids.length > 0 && (
                <>
                  <span className="badge bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
                    {currentVersion.toUpperCase()}
                  </span>
                  <span className="badge bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                    {ui.totalBadge(formattedUuids.length)}
                  </span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyAll}
                disabled={formattedUuids.length === 0}
                className="btn-secondary btn-sm"
              >
                {copiedAll ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-green-500" />
                    <span className="text-green-600 dark:text-green-400">{ui.copiedAll}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>{ui.copyAll}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownloadTxt}
                disabled={formattedUuids.length === 0}
                className="btn-secondary btn-sm"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{ui.downloadTxt}</span>
              </button>
            </div>
          </div>

          {formattedUuids.length === 0 ? (
            <div className="py-8 text-center text-sm text-gray-500 dark:text-gray-400">
              {ui.emptyOutput}
            </div>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-gray-800 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden max-h-[460px] overflow-y-auto">
              {formattedUuids.map((item, idx) => (
                <div
                  key={`${idx}-${item}`}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800/60 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 text-right text-xs font-mono text-gray-400 dark:text-gray-500 select-none flex-shrink-0">
                      #{idx + 1}
                    </span>
                    <code className="font-mono text-sm text-gray-900 dark:text-gray-100 select-all break-all">
                      {item}
                    </code>
                  </div>
                  <CopyButton text={item} className="flex-shrink-0" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 历史记录（最近 20 次批量生成，可折叠） */}
        <div className="card overflow-hidden">
          <div className="px-5 py-3.5 flex items-center justify-between gap-3 bg-gray-50/70 dark:bg-gray-900/60">
            <button
              type="button"
              onClick={() => setIsHistoryOpen(o => !o)}
              aria-expanded={isHistoryOpen}
              className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-200 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
            >
              {isHistoryOpen ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
              <History className="w-4 h-4 text-gray-500" />
              <span>{ui.historyTitle}</span>
              <span className="badge bg-gray-200/80 dark:bg-gray-800 text-gray-600 dark:text-gray-300 font-mono">
                {ui.historyCount(history.length)}
              </span>
            </button>

            {history.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setHistory([])
                  setExpandedHistoryId(null)
                }}
                className="btn-ghost btn-sm text-xs text-gray-500 hover:text-red-600 dark:hover:text-red-400"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{ui.clearHistory}</span>
              </button>
            )}
          </div>

          {isHistoryOpen && (
            <div className="p-4 border-t border-gray-200 dark:border-gray-800">
              {history.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">
                  {ui.historyEmpty}
                </p>
              ) : (
                <div className="flex flex-col gap-2.5 max-h-[420px] overflow-y-auto">
                  {history.map(entry => {
                    const formattedBatch = entry.rawUuids.map(raw =>
                      formatUuid(raw, {
                        letterCase: entry.letterCase,
                        hyphens: entry.hyphens,
                      })
                    )
                    const batchText = formatUuidBatchForExport(formattedBatch)
                    const isExpanded = expandedHistoryId === entry.id
                    return (
                      <div
                        key={entry.id}
                        className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-950/40 p-3 flex flex-col gap-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-mono text-gray-500 dark:text-gray-400">
                              {entry.createdAt}
                            </span>
                            <span className="badge bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
                              {entry.version.toUpperCase()}
                            </span>
                            <span className="badge bg-gray-200/70 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                              {ui.totalBadge(entry.rawUuids.length)}
                            </span>
                            <span className="text-gray-500 dark:text-gray-400">
                              {ui.formatTag(entry.letterCase, entry.hyphens)}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleLoadHistoryEntry(entry)}
                              className="btn-ghost btn-sm text-xs"
                            >
                              {ui.restoreBatch}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedHistoryId(isExpanded ? null : entry.id)
                              }
                              className="btn-ghost btn-sm text-xs"
                            >
                              {isExpanded ? ui.hideItems : ui.showItems}
                            </button>
                            <CopyButton text={batchText} />
                          </div>
                        </div>

                        {!isExpanded && formattedBatch[0] && (
                          <div className="font-mono text-xs text-gray-600 dark:text-gray-400 truncate">
                            {formattedBatch[0]}
                            {formattedBatch.length > 1 ? ` (+${formattedBatch.length - 1})` : ''}
                          </div>
                        )}

                        {isExpanded && (
                          <pre className="p-2.5 rounded-md bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 font-mono text-xs text-gray-800 dark:text-gray-200 overflow-x-auto max-h-48 overflow-y-auto select-all">
                            {batchText}
                          </pre>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* 安全与本地执行说明 */}
        <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 px-1">
          <ShieldCheck className="w-4 h-4 text-emerald-500 flex-shrink-0" />
          <span>{ui.securityNote}</span>
        </div>
      </div>
    </ToolPage>
  )
}
