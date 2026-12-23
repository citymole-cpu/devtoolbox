import { useState, useMemo, useCallback } from 'react'
import {
  UserPlus,
  RefreshCw,
  ShieldCheck,
  Copy,
  Check,
  Sparkles,
  AlertCircle,
  Globe,
  SlidersHorizontal,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import { copyToClipboard } from '../../lib/utils'
import {
  PRESET_COUNTS,
  DEFAULT_COUNT,
  generateRandomNames,
  formatNames,
  getPoolStats,
  type NameLanguage,
  type NameGender,
  type NameFormat,
  type SupportedLocale,
  type NameGeneratorErrorCode,
  type GenerateNamesResult,
} from '../../lib/randomNameGenerator'

interface RandomNameCopy {
  privacyBadge: string
  privacyNote: string
  settingsTitle: string
  languageLabel: string
  langZh: string
  langEn: string
  genderLabel: string
  genderAny: string
  genderMale: string
  genderFemale: string
  genderHint: string
  countLabel: string
  formatLabel: string
  formatLines: string
  formatComma: string
  generateBtn: string
  poolStatsText: (family: number, given: number, total: number) => string
  resultsTitle: string
  resultCountBadge: (n: number) => string
  dedupBadge: string
  copyAllBtn: string
  copySingleAria: (name: string) => string
  copiedShort: string
  formattedPreviewLabel: string
  errorTitle: string
  errors: Record<NameGeneratorErrorCode, string>
  emptyHint: string
  disclaimerNote: string
}

const I18N_COPY: Record<SupportedLocale, RandomNameCopy> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 零上传零持久化',
    privacyNote:
      '内置中英文姓氏与名字词库，全部姓名在浏览器本地使用 Web Crypto 随机生成，零网络请求，不上传不保存任何数据，刷新页面即清空。',
    settingsTitle: '生成设置',
    languageLabel: '语言模式',
    langZh: '中文姓名',
    langEn: '英文姓名',
    genderLabel: '性别倾向',
    genderAny: '不限',
    genderMale: '偏男性',
    genderFemale: '偏女性',
    genderHint: '性别选项仅作名字池倾向，不包含任何现实人物身份信息。',
    countLabel: '生成数量',
    formatLabel: '复制格式',
    formatLines: '逐行分隔',
    formatComma: '逗号分隔',
    generateBtn: '重新生成',
    poolStatsText: (family, given, total) =>
      `当前词库：${family} 个姓氏 × ${given} 个名字 ≈ ${total.toLocaleString()} 种组合`,
    resultsTitle: '生成结果',
    resultCountBadge: n => `共 ${n} 个`,
    dedupBadge: '批内已去重',
    copyAllBtn: '一键复制全部',
    copySingleAria: name => `复制 ${name}`,
    copiedShort: '已复制',
    formattedPreviewLabel: '文本格式预览',
    errorTitle: '生成失败',
    errors: {
      INVALID_LANGUAGE: '不支持的语言模式。',
      INVALID_GENDER: '不支持的性别倾向参数。',
      INVALID_COUNT: '生成数量必须是整数。',
      COUNT_OUT_OF_RANGE: '生成数量超出允许范围。',
      INVALID_RNG: '随机源返回了无效值，请重试。',
      EMPTY_POOL: '当前词库为空，无法生成。',
    },
    emptyHint: '点击「重新生成」开始批量生成随机姓名。',
    disclaimerNote: '提示：生成的姓名仅用于角色起名、测试样例与创意参考，如有雷同纯属巧合。',
  },
  'en-US': {
    privacyBadge: '100% Local · No Upload or Storage',
    privacyNote:
      'Built-in Chinese and English name pools run entirely in your browser using Web Crypto randomness. Zero network requests, nothing uploaded or saved—refresh to clear.',
    settingsTitle: 'Generator Settings',
    languageLabel: 'Language',
    langZh: 'Chinese Names',
    langEn: 'English Names',
    genderLabel: 'Gender Tendency',
    genderAny: 'Any',
    genderMale: 'Male',
    genderFemale: 'Female',
    genderHint: 'Gender only steers the given-name pool selection.',
    countLabel: 'Quantity',
    formatLabel: 'Copy Format',
    formatLines: 'One per line',
    formatComma: 'Comma-separated',
    generateBtn: 'Regenerate',
    poolStatsText: (family, given, total) =>
      `Current pool: ${family} surnames × ${given} given names = ${total.toLocaleString()} combinations`,
    resultsTitle: 'Generated Names',
    resultCountBadge: n => `${n} names`,
    dedupBadge: 'Deduplicated',
    copyAllBtn: 'Copy All',
    copySingleAria: name => `Copy ${name}`,
    copiedShort: 'Copied',
    formattedPreviewLabel: 'Text Preview',
    errorTitle: 'Generation Error',
    errors: {
      INVALID_LANGUAGE: 'Unsupported language mode.',
      INVALID_GENDER: 'Unsupported gender preference.',
      INVALID_COUNT: 'Quantity must be an integer.',
      COUNT_OUT_OF_RANGE: 'Quantity is out of the allowed range.',
      INVALID_RNG: 'Random generator returned an invalid value. Please retry.',
      EMPTY_POOL: 'The name pool is empty.',
    },
    emptyHint: 'Click "Regenerate" to create a batch of random names.',
    disclaimerNote:
      'Note: Generated names are intended for creative writing, demos, and test data. Any resemblance to real persons is coincidental.',
  },
  'ja-JP': {
    privacyBadge: 'ローカル実行 · 送信・保存なし',
    privacyNote:
      '中国語・英語の姓名辞書を内蔵し、ブラウザ内で Web Crypto 乱数を使って生成します。通信なし、アップロードや保存は一切行われません。',
    settingsTitle: '生成設定',
    languageLabel: '言語モード',
    langZh: '中国語名',
    langEn: '英語名',
    genderLabel: '性別の傾向',
    genderAny: '指定なし',
    genderMale: '男性寄り',
    genderFemale: '女性寄り',
    genderHint: '性別は名前プールの傾向選択にのみ使用されます。',
    countLabel: '生成数',
    formatLabel: 'コピー形式',
    formatLines: '改行区切り',
    formatComma: 'カンマ区切り',
    generateBtn: '再生成',
    poolStatsText: (family, given, total) =>
      `現在の辞書：姓 ${family} × 名 ${given} = 約 ${total.toLocaleString()} 通り`,
    resultsTitle: '生成結果',
    resultCountBadge: n => `${n} 件`,
    dedupBadge: '重複なし',
    copyAllBtn: 'すべてコピー',
    copySingleAria: name => `${name} をコピー`,
    copiedShort: 'コピー済み',
    formattedPreviewLabel: 'テキストプレビュー',
    errorTitle: '生成エラー',
    errors: {
      INVALID_LANGUAGE: '未対応の言語モードです。',
      INVALID_GENDER: '未対応の性別傾向です。',
      INVALID_COUNT: '生成数は整数である必要があります。',
      COUNT_OUT_OF_RANGE: '生成数が許可範囲外です。',
      INVALID_RNG: '乱数生成で無効な値が返されました。再試行してください。',
      EMPTY_POOL: '名前辞書が空のため生成できません。',
    },
    emptyHint: '「再生成」をクリックしてランダムな名前を一括生成します。',
    disclaimerNote:
      '注意：生成された名前はキャラクター命名やテストデータ用途を想定しており、実在の人物とは関係ありません。',
  },
}

export default function RandomNameGenerator() {
  const { language: uiLang } = useI18n()
  const locale: SupportedLocale =
    uiLang === 'en-US' || uiLang === 'ja-JP' ? uiLang : 'zh-CN'
  const copy = I18N_COPY[locale]

  const [nameLang, setNameLang] = useState<NameLanguage>('zh')
  const [gender, setGender] = useState<NameGender>('any')
  const [count, setCount] = useState<number>(DEFAULT_COUNT)
  const [format, setFormat] = useState<NameFormat>('lines')
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null)

  const [result, setResult] = useState<GenerateNamesResult>(() =>
    generateRandomNames({ language: 'zh', gender: 'any', count: DEFAULT_COUNT, dedupe: true })
  )

  const poolStats = useMemo(() => getPoolStats(nameLang, gender), [nameLang, gender])

  const runGenerate = useCallback(
    (nextLang: NameLanguage, nextGender: NameGender, nextCount: number) => {
      setCopiedIndex(null)
      setResult(
        generateRandomNames({
          language: nextLang,
          gender: nextGender,
          count: nextCount,
          dedupe: true,
        })
      )
    },
    []
  )

  const handleLanguageChange = (nextLang: NameLanguage) => {
    setNameLang(nextLang)
    runGenerate(nextLang, gender, count)
  }

  const handleGenderChange = (nextGender: NameGender) => {
    setGender(nextGender)
    runGenerate(nameLang, nextGender, count)
  }

  const handleCountChange = (nextCount: number) => {
    setCount(nextCount)
    runGenerate(nameLang, gender, nextCount)
  }

  const handleRegenerate = () => {
    runGenerate(nameLang, gender, count)
  }

  const handleCopySingle = useCallback(async (name: string, index: number) => {
    const ok = await copyToClipboard(name)
    if (ok) {
      setCopiedIndex(index)
      setTimeout(() => {
        setCopiedIndex(prev => (prev === index ? null : prev))
      }, 1500)
    }
  }, [])

  const formattedText = useMemo(() => {
    if (!result.ok) return ''
    return formatNames(result.names, format)
  }, [result, format])

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* Privacy banner */}
        <div className="card p-4 flex flex-col sm:flex-row sm:items-center gap-3 border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/20">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 w-fit flex-shrink-0">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{copy.privacyBadge}</span>
          </div>
          <p className="text-xs sm:text-sm text-emerald-900/80 dark:text-emerald-200/80 leading-relaxed">
            {copy.privacyNote}
          </p>
        </div>

        {/* Settings Card */}
        <div className="card p-5 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-gray-100">
              <SlidersHorizontal className="w-4 h-4 text-brand-500" />
              <span>{copy.settingsTitle}</span>
            </div>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {copy.poolStatsText(poolStats.familyCount, poolStats.givenCount, poolStats.maxUnique)}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Language */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-medium text-gray-600 dark:text-gray-400 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5" />
                {copy.languageLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {([
                  { value: 'zh', label: copy.langZh },
                  { value: 'en', label: copy.langEn },
                ] as const).map(opt => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleLanguageChange(opt.value)}
                    aria-pressed={nameLang === opt.value}
                    className={`px-3 py-2 rounded-lg text-sm font-medium border transition-colors ${
                      nameLang === opt.value
                        ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                        : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Gender */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                {copy.genderLabel}
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {([
                  { value: 'any', label: copy.genderAny },
                  { value: 'male', label: copy.genderMale },
                  { value: 'female', label: copy.genderFemale },
                ] as const).map(opt => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleGenderChange(opt.value)}
                    aria-pressed={gender === opt.value}
                    className={`px-2 py-2 rounded-lg text-sm font-medium border transition-colors whitespace-nowrap ${
                      gender === opt.value
                        ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                        : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">{copy.genderHint}</p>
            </div>

            {/* Quantity */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                {copy.countLabel}
              </label>
              <div className="grid grid-cols-5 gap-1.5">
                {PRESET_COUNTS.map(n => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => handleCountChange(n)}
                    aria-pressed={count === n}
                    className={`py-2 rounded-lg text-sm font-medium border transition-colors tabular-nums ${
                      count === n
                        ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                        : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            {/* Copy format */}
            <div className="flex flex-col gap-2">
              <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                {copy.formatLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {([
                  { value: 'lines', label: copy.formatLines },
                  { value: 'comma', label: copy.formatComma },
                ] as const).map(opt => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setFormat(opt.value)}
                    aria-pressed={format === opt.value}
                    className={`px-3 py-2 rounded-lg text-sm font-medium border transition-colors ${
                      format === opt.value
                        ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                        : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleRegenerate}
              className="btn-primary inline-flex items-center gap-2 px-5 py-2.5"
            >
              <RefreshCw className="w-4 h-4" />
              <span>{copy.generateBtn}</span>
            </button>
            <CopyButton
              text={formattedText}
              label={copy.copyAllBtn}
              className="border border-gray-200 dark:border-gray-700 px-4 py-2 rounded-lg"
            />
          </div>
        </div>

        {/* Error */}
        {'errorCode' in result && (
          <div className="card p-4 border-red-300 dark:border-red-800 bg-red-50/70 dark:bg-red-950/30 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-sm text-red-700 dark:text-red-300">{copy.errorTitle}</p>
              <p className="text-sm text-red-600 dark:text-red-400 mt-0.5">
                {copy.errors[result.errorCode]}
              </p>
            </div>
          </div>
        )}

        {/* Results */}
        {'names' in result && (
          <div className="card p-5 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <UserPlus className="w-4 h-4 text-brand-500" />
                <h2 className="font-semibold text-gray-900 dark:text-gray-100">
                  {copy.resultsTitle}
                </h2>
                <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 tabular-nums">
                  {copy.resultCountBadge(result.names.length)}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                  <Sparkles className="w-3 h-3" />
                  {copy.dedupBadge}
                </span>
              </div>
              <CopyButton text={formattedText} label={copy.copyAllBtn} />
            </div>

            {result.names.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400 py-6 text-center">
                {copy.emptyHint}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5">
                {result.names.map((name, idx) => {
                  const isCopied = copiedIndex === idx
                  return (
                    <button
                      key={`${name}-${idx}`}
                      type="button"
                      onClick={() => handleCopySingle(name, idx)}
                      aria-label={copy.copySingleAria(name)}
                      className={`group flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border text-left transition-all ${
                        isCopied
                          ? 'border-emerald-400 dark:border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40'
                          : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/60 hover:border-brand-400 dark:hover:border-brand-600 hover:bg-white dark:hover:bg-gray-900'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[11px] font-mono text-gray-400 dark:text-gray-500 tabular-nums w-5 flex-shrink-0">
                          {idx + 1}.
                        </span>
                        <span className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                          {name}
                        </span>
                      </div>
                      <span className="flex-shrink-0">
                        {isCopied ? (
                          <span className="inline-flex items-center gap-0.5 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                            <Check className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">{copy.copiedShort}</span>
                          </span>
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-gray-400 group-hover:text-brand-500 transition-colors" />
                        )}
                      </span>
                    </button>
                  )
                })}
              </div>
            )}

            {/* Plain text preview matching selected format */}
            <div className="pt-2 border-t border-gray-100 dark:border-gray-800 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {copy.formattedPreviewLabel}（{format === 'lines' ? copy.formatLines : copy.formatComma}）
                </span>
              </div>
              <textarea
                readOnly
                value={formattedText}
                rows={format === 'comma' ? 3 : Math.min(Math.max(result.names.length, 3), 10)}
                aria-label={copy.formattedPreviewLabel}
                className="w-full rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950/60 px-3 py-2 text-xs sm:text-sm font-mono text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-brand-500/40 resize-y"
              />
            </div>

            <p className="text-xs text-gray-500 dark:text-gray-400">{copy.disclaimerNote}</p>
          </div>
        )}
      </div>
    </ToolPage>
  )
}
