import { useCallback, useMemo, useState } from 'react'
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { ToolGuide } from '../../components/ToolGuide'
import { useI18n } from '../../components/I18nProvider'
import { copyToClipboard, downloadFile } from '../../lib/utils'
import {
  CrackTimeInfo,
  DEFAULT_OPTIONS,
  MAX_BATCH_COUNT,
  MAX_PASSWORD_LENGTH,
  MIN_BATCH_COUNT,
  MIN_PASSWORD_LENGTH,
  PASSWORD_PRESETS,
  PasswordGeneratorOptions,
  PresetId,
  StrengthLevel,
  clampCount,
  clampLength,
  generatePasswords,
} from '../../lib/passwordGenerator'

const STRENGTH_STYLE: Record<
  StrengthLevel,
  { bar: string; badge: string }
> = {
  weak: {
    bar: 'bg-red-500',
    badge: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
  },
  medium: {
    bar: 'bg-amber-500',
    badge: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  },
  strong: {
    bar: 'bg-blue-500',
    badge: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  },
  very_strong: {
    bar: 'bg-emerald-500',
    badge: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  },
}

export default function PasswordGenerator() {
  const { language } = useI18n()
  const [options, setOptions] = useState<PasswordGeneratorOptions>(DEFAULT_OPTIONS)
  const [activePreset, setActivePreset] = useState<PresetId | null>('strong-16')
  const [generationNonce, setGenerationNonce] = useState(0)
  const [copiedAll, setCopiedAll] = useState(false)

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        presetsLabel: 'Quick Presets',
        presetStrong: 'Strong Password (16)',
        presetMemorable: 'Readable (12)',
        presetPin: '6-Digit PIN',
        regenerate: 'Regenerate',
        configTitle: 'Password Options',
        lengthLabel: 'Password Length',
        lengthRange: `${MIN_PASSWORD_LENGTH}–${MAX_PASSWORD_LENGTH}`,
        countLabel: 'Batch Count',
        countRange: `${MIN_BATCH_COUNT}–${MAX_BATCH_COUNT}`,
        charsetsTitle: 'Character Sets',
        uppercase: 'Uppercase (A-Z)',
        lowercase: 'Lowercase (a-z)',
        numbers: 'Numbers (0-9)',
        symbols: 'Symbols (!@#$...)',
        advancedTitle: 'Advanced Rules',
        excludeAmbiguous: 'Exclude ambiguous chars (0, O, o, 1, l, I)',
        excludeDuplicates: 'Exclude duplicate characters',
        poolInfo: (poolSize: number) => `Active character pool: ${poolSize} chars`,
        noCharsetError: 'Please enable at least one character set (uppercase, lowercase, numbers, or symbols).',
        insufficientUniqueError: (maxLen: number) =>
          `With "Exclude duplicate characters" enabled, the active pool only has ${maxLen} unique characters. Reduce length to ≤ ${maxLen} or enable more character sets.`,
        outputTitle: 'Generated Passwords',
        copyAll: 'Copy All',
        copiedAll: 'Copied',
        downloadTxt: 'Download .txt',
        entropyLabel: 'Entropy',
        crackTimeLabel: 'Est. Crack Time (10¹⁰/s)',
        strengthLabels: {
          weak: 'Weak',
          medium: 'Medium',
          strong: 'Strong',
          very_strong: 'Very Strong',
        } as Record<StrengthLevel, string>,
        strengthTips: {
          weak: 'Low entropy — suitable only for temporary PINs or low-risk use; avoid for accounts.',
          medium: 'Moderate strength — consider increasing length to 12+ or adding more character types.',
          strong: 'Strong password — solid protection for everyday accounts and services.',
          very_strong: 'Very strong — ideal for primary accounts, vaults, servers, and sensitive keys.',
        } as Record<StrengthLevel, string>,
        formatCrackTime: (info: CrackTimeInfo) => {
          switch (info.tier) {
            case 'instant':
              return '< 1 second'
            case 'seconds':
              return `~${info.value} sec`
            case 'minutes':
              return `~${info.value} min`
            case 'hours':
              return `~${info.value} hr`
            case 'days':
              return `~${info.value} days`
            case 'years':
              return `~${info.value} yr`
            case 'millennia':
              return `~${info.value}k yr`
            case 'millions_years':
              return `~${info.value}M yr`
            case 'billions_years':
              return info.value >= 100 ? '100B+ yr' : `~${info.value}B yr`
          }
        },
        cryptoNote: 'Generated 100% locally via Web Crypto API (crypto.getRandomValues) with unbiased rejection sampling — nothing leaves your browser.',
      }
    }

    if (language === 'ja-JP') {
      return {
        presetsLabel: 'クイックプリセット',
        presetStrong: '強力パスワード (16桁)',
        presetMemorable: '読みやすい (12桁)',
        presetPin: 'PINコード (6桁)',
        regenerate: '再生成',
        configTitle: 'パスワード設定',
        lengthLabel: 'パスワード長',
        lengthRange: `${MIN_PASSWORD_LENGTH}–${MAX_PASSWORD_LENGTH}`,
        countLabel: '生成数',
        countRange: `${MIN_BATCH_COUNT}–${MAX_BATCH_COUNT}`,
        charsetsTitle: '文字種',
        uppercase: '英大文字 (A-Z)',
        lowercase: '英小文字 (a-z)',
        numbers: '数字 (0-9)',
        symbols: '記号 (!@#$...)',
        advancedTitle: '詳細オプション',
        excludeAmbiguous: '紛らわしい文字を除外 (0, O, o, 1, l, I)',
        excludeDuplicates: '重複文字を除外',
        poolInfo: (poolSize: number) => `有効文字プール: ${poolSize} 文字`,
        noCharsetError: '少なくとも 1 つの文字種（大文字・小文字・数字・記号）を選択してください。',
        insufficientUniqueError: (maxLen: number) =>
          `「重複文字を除外」がオンの場合、現在の文字プールでは最大 ${maxLen} 文字までしか生成できません。長さを ${maxLen} 以下にするか文字種を増やしてください。`,
        outputTitle: '生成結果',
        copyAll: 'すべてコピー',
        copiedAll: 'コピー済み',
        downloadTxt: '.txt ダウンロード',
        entropyLabel: 'エントロピー',
        crackTimeLabel: '推定解読時間 (10¹⁰回/秒)',
        strengthLabels: {
          weak: '弱',
          medium: '中',
          strong: '強',
          very_strong: '極めて強い',
        } as Record<StrengthLevel, string>,
        strengthTips: {
          weak: 'エントロピーが低めです。一時的な PIN 以外の重要アカウントには不向きです。',
          medium: '標準的な強度です。12 文字以上や記号の追加を推奨します。',
          strong: '十分な強度があり、一般的な Web サービスに適しています。',
          very_strong: '非常に強力です。メインアカウントやサーバー鍵などに最適です。',
        } as Record<StrengthLevel, string>,
        formatCrackTime: (info: CrackTimeInfo) => {
          switch (info.tier) {
            case 'instant':
              return '1秒未満'
            case 'seconds':
              return `約 ${info.value} 秒`
            case 'minutes':
              return `約 ${info.value} 分`
            case 'hours':
              return `約 ${info.value} 時間`
            case 'days':
              return `約 ${info.value} 日`
            case 'years':
              return `約 ${info.value} 年`
            case 'millennia':
              return `約 ${info.value} 千年`
            case 'millions_years':
              return `約 ${info.value} 百万年`
            case 'billions_years':
              return info.value >= 100 ? '1000億年以上' : `約 ${info.value} 十億年`
          }
        },
        cryptoNote: 'Web Crypto API（crypto.getRandomValues）を用いてブラウザ内で安全に乱数生成しています。外部への送信は一切ありません。',
      }
    }

    return {
      presetsLabel: '快捷预设',
      presetStrong: '强密码（16位）',
      presetMemorable: '易记密码（12位）',
      presetPin: 'PIN 码（6位数字）',
      regenerate: '重新生成',
      configTitle: '生成参数配置',
      lengthLabel: '密码长度',
      lengthRange: `${MIN_PASSWORD_LENGTH}–${MAX_PASSWORD_LENGTH} 位`,
      countLabel: '一次生成数量',
      countRange: `${MIN_BATCH_COUNT}–${MAX_BATCH_COUNT} 条`,
      charsetsTitle: '字符集开关',
      uppercase: '大写字母 (A-Z)',
      lowercase: '小写字母 (a-z)',
      numbers: '数字 (0-9)',
      symbols: '特殊符号 (!@#$...)',
      advancedTitle: '安全选项',
      excludeAmbiguous: '排除易混淆字符 (0, O, o, 1, l, I)',
      excludeDuplicates: '排除重复字符',
      poolInfo: (poolSize: number) => `当前可用字符池：${poolSize} 个字符`,
      noCharsetError: '请至少选择一种字符集（大写字母、小写字母、数字或特殊符号）。',
      insufficientUniqueError: (maxLen: number) =>
        `开启“排除重复字符”时，当前可用字符池仅有 ${maxLen} 个不重复字符，请将长度调至 ≤ ${maxLen} 位或勾选更多字符集。`,
      outputTitle: '生成结果',
      copyAll: '复制全部',
      copiedAll: '已复制',
      downloadTxt: '下载 .txt',
      entropyLabel: '信息熵',
      crackTimeLabel: '预计破解时间 (10¹⁰ 次/秒)',
      strengthLabels: {
        weak: '弱',
        medium: '中',
        strong: '强',
        very_strong: '极强',
      } as Record<StrengthLevel, string>,
      strengthTips: {
        weak: '强度偏弱，仅适合临时 PIN 码或低风险场景，不建议用于重要账号。',
        medium: '中等强度，建议增加至 12 位以上或勾选更多字符类型以提升安全性。',
        strong: '强度良好，可满足绝大多数日常网站与应用的账号安全要求。',
        very_strong: '极强密码，适合主密码、金融账号、服务器及密钥等高安全场景。',
      } as Record<StrengthLevel, string>,
      formatCrackTime: (info: CrackTimeInfo) => {
        switch (info.tier) {
          case 'instant':
            return '不到 1 秒'
          case 'seconds':
            return `约 ${info.value} 秒`
          case 'minutes':
            return `约 ${info.value} 分钟`
          case 'hours':
            return `约 ${info.value} 小时`
          case 'days':
            return `约 ${info.value} 天`
          case 'years':
            return `约 ${info.value} 年`
          case 'millennia':
            return `约 ${info.value} 千年`
          case 'millions_years':
            return `约 ${info.value} 百万年`
          case 'billions_years':
            return info.value >= 100 ? '超过千亿年' : `约 ${info.value} 十亿年`
        }
      },
      cryptoNote: '全程在浏览器本地通过密码学安全接口 crypto.getRandomValues（拒绝采样防模偏差）生成，绝不上传任何数据。',
    }
  }, [language])

  const result = useMemo(() => {
    void generationNonce
    return generatePasswords(options)
  }, [options, generationNonce])

  const updateOption = useCallback(
    <K extends keyof PasswordGeneratorOptions>(key: K, value: PasswordGeneratorOptions[K]) => {
      setActivePreset(null)
      setOptions(prev => ({ ...prev, [key]: value }))
    },
    []
  )

  const handleApplyPreset = useCallback((presetId: PresetId) => {
    const preset = PASSWORD_PRESETS.find(p => p.id === presetId)
    if (!preset) return
    setActivePreset(presetId)
    setOptions(prev => ({
      ...preset.options,
      count: prev.count,
    }))
    setGenerationNonce(n => n + 1)
  }, [])

  const handleRegenerate = useCallback(() => {
    setGenerationNonce(n => n + 1)
  }, [])

  const allPasswordsText = useMemo(
    () => result.items.map(item => item.password).join('\n'),
    [result.items]
  )

  const handleCopyAll = useCallback(async () => {
    if (!allPasswordsText) return
    const ok = await copyToClipboard(allPasswordsText)
    if (ok) {
      setCopiedAll(true)
      setTimeout(() => setCopiedAll(false), 2000)
    }
  }, [allPasswordsText])

  const handleDownloadTxt = useCallback(() => {
    if (!allPasswordsText) return
    downloadFile(allPasswordsText, 'passwords.txt', 'text/plain;charset=utf-8')
  }, [allPasswordsText])

  const presetButtons: { id: PresetId; label: string }[] = [
    { id: 'strong-16', label: ui.presetStrong },
    { id: 'memorable-12', label: ui.presetMemorable },
    { id: 'pin-6', label: ui.presetPin },
  ]

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* Preset Bar & Regenerate */}
        <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 flex items-center gap-1 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-teal-500" />
              {ui.presetsLabel}:
            </span>
            {presetButtons.map(preset => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleApplyPreset(preset.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
                  activePreset === preset.id
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'bg-gray-50 dark:bg-gray-800/80 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleRegenerate}
            className="btn-primary btn-sm"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{ui.regenerate}</span>
          </button>
        </div>

        {/* Configuration Card */}
        <div className="card p-5 sm:p-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-teal-500" />
              {ui.configTitle}
            </h2>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {ui.poolInfo(result.poolSize)}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Length Control */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="pwd-length-number" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  {ui.lengthLabel} <span className="text-xs text-gray-400">({ui.lengthRange})</span>
                </label>
                <input
                  id="pwd-length-number"
                  type="number"
                  min={MIN_PASSWORD_LENGTH}
                  max={MAX_PASSWORD_LENGTH}
                  value={options.length}
                  onChange={e => updateOption('length', clampLength(Number(e.target.value)))}
                  className="input-field w-20 text-center font-mono py-1"
                />
              </div>
              <input
                aria-label={ui.lengthLabel}
                type="range"
                min={MIN_PASSWORD_LENGTH}
                max={MAX_PASSWORD_LENGTH}
                value={options.length}
                onChange={e => updateOption('length', clampLength(Number(e.target.value)))}
                className="w-full accent-teal-600 cursor-pointer"
              />
            </div>

            {/* Batch Count Control */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="pwd-count-number" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  {ui.countLabel} <span className="text-xs text-gray-400">({ui.countRange})</span>
                </label>
                <input
                  id="pwd-count-number"
                  type="number"
                  min={MIN_BATCH_COUNT}
                  max={MAX_BATCH_COUNT}
                  value={options.count}
                  onChange={e => updateOption('count', clampCount(Number(e.target.value)))}
                  className="input-field w-20 text-center font-mono py-1"
                />
              </div>
              <input
                aria-label={ui.countLabel}
                type="range"
                min={MIN_BATCH_COUNT}
                max={MAX_BATCH_COUNT}
                value={options.count}
                onChange={e => updateOption('count', clampCount(Number(e.target.value)))}
                className="w-full accent-teal-600 cursor-pointer"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2 border-t">
            {/* Character Sets */}
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3">
                {ui.charsetsTitle}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="flex items-center gap-2.5 text-sm cursor-pointer select-none p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/60">
                  <input
                    type="checkbox"
                    checked={options.uppercase}
                    onChange={e => updateOption('uppercase', e.target.checked)}
                    className="rounded text-teal-600 focus:ring-teal-500 w-4 h-4"
                  />
                  <span>{ui.uppercase}</span>
                </label>

                <label className="flex items-center gap-2.5 text-sm cursor-pointer select-none p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/60">
                  <input
                    type="checkbox"
                    checked={options.lowercase}
                    onChange={e => updateOption('lowercase', e.target.checked)}
                    className="rounded text-teal-600 focus:ring-teal-500 w-4 h-4"
                  />
                  <span>{ui.lowercase}</span>
                </label>

                <label className="flex items-center gap-2.5 text-sm cursor-pointer select-none p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/60">
                  <input
                    type="checkbox"
                    checked={options.numbers}
                    onChange={e => updateOption('numbers', e.target.checked)}
                    className="rounded text-teal-600 focus:ring-teal-500 w-4 h-4"
                  />
                  <span>{ui.numbers}</span>
                </label>

                <label className="flex items-center gap-2.5 text-sm cursor-pointer select-none p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/60">
                  <input
                    type="checkbox"
                    checked={options.symbols}
                    onChange={e => updateOption('symbols', e.target.checked)}
                    className="rounded text-teal-600 focus:ring-teal-500 w-4 h-4"
                  />
                  <span>{ui.symbols}</span>
                </label>
              </div>
            </div>

            {/* Advanced Rules */}
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-3">
                {ui.advancedTitle}
              </div>
              <div className="flex flex-col gap-2.5">
                <label className="flex items-center gap-2.5 text-sm cursor-pointer select-none p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/60">
                  <input
                    type="checkbox"
                    checked={options.excludeAmbiguous}
                    onChange={e => updateOption('excludeAmbiguous', e.target.checked)}
                    className="rounded text-teal-600 focus:ring-teal-500 w-4 h-4"
                  />
                  <span>{ui.excludeAmbiguous}</span>
                </label>

                <label className="flex items-center gap-2.5 text-sm cursor-pointer select-none p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800/60">
                  <input
                    type="checkbox"
                    checked={options.excludeDuplicates}
                    onChange={e => updateOption('excludeDuplicates', e.target.checked)}
                    className="rounded text-teal-600 focus:ring-teal-500 w-4 h-4"
                  />
                  <span>{ui.excludeDuplicates}</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Output / Error Card */}
        <div className="card p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-teal-500" />
              {ui.outputTitle}
              {result.items.length > 0 && (
                <span className="badge bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                  {result.items.length}
                </span>
              )}
            </h2>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyAll}
                disabled={result.items.length === 0}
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
                disabled={result.items.length === 0}
                className="btn-secondary btn-sm"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{ui.downloadTxt}</span>
              </button>
            </div>
          </div>

          {result.error === 'NO_CHARSET_SELECTED' && (
            <div className="flex items-start gap-2.5 p-4 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 text-sm">
              <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{ui.noCharsetError}</span>
            </div>
          )}

          {result.error === 'INSUFFICIENT_UNIQUE_CHARS' && (
            <div className="flex items-start gap-2.5 p-4 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 text-sm">
              <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{ui.insufficientUniqueError(result.maxUniqueLength)}</span>
            </div>
          )}

          {result.items.length > 0 && (
            <div className="flex flex-col gap-3">
              {result.items.map((item, idx) => {
                const style = STRENGTH_STYLE[item.strength.level]
                return (
                  <div
                    key={`${idx}-${item.password}`}
                    className="p-4 rounded-xl border bg-gray-50/70 dark:bg-gray-950/60 flex flex-col gap-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-xs font-mono text-gray-400 select-none flex-shrink-0">
                          #{idx + 1}
                        </span>
                        <code className="font-mono text-base sm:text-lg font-semibold tracking-wide text-gray-900 dark:text-gray-100 break-all select-all">
                          {item.password}
                        </code>
                      </div>
                      <CopyButton text={item.password} className="flex-shrink-0" />
                    </div>

                    {/* Strength Bar */}
                    <div className="h-1.5 w-full bg-gray-200 dark:bg-gray-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${style.bar} transition-all duration-300`}
                        style={{ width: `${item.strength.score}%` }}
                      />
                    </div>

                    {/* Strength Metadata & Tip */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`badge font-semibold ${style.badge}`}>
                          {ui.strengthLabels[item.strength.level]}
                        </span>
                        <span className="text-gray-600 dark:text-gray-300 font-mono">
                          {ui.entropyLabel}: {item.strength.entropyBits} bits
                        </span>
                        <span className="text-gray-500 dark:text-gray-400">
                          · {ui.crackTimeLabel}: <strong className="text-gray-700 dark:text-gray-200">{ui.formatCrackTime(item.strength.crackTime)}</strong>
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {ui.strengthTips[item.strength.level]}
                    </p>
                  </div>
                )
              })}
            </div>
          )}

          <p className="text-xs text-gray-400 dark:text-gray-500 pt-1">
            {ui.cryptoNote}
          </p>
        </div>
      </div>
      <ToolGuide toolId="password-generator" />
    </ToolPage>
  )
}
