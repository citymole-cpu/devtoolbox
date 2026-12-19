import { useMemo, useState } from 'react'
import {
  AlertCircle,
  ExternalLink,
  Info,
  Link2,
  RotateCcw,
  Sparkles,
  Tag,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  UTM_CHANNEL_PRESETS,
  UTM_FULL_EXAMPLES,
  buildUtmUrl,
  type SpaceEncoding,
  type UtmBuildFailure,
  type UtmErrorCode,
  type UtmInput,
  type UtmRequiredKey,
} from '../../lib/utmBuilder'

const INITIAL_INPUT: UtmInput = {
  ...UTM_FULL_EXAMPLES[0].input,
}

function getUiCopy(language: Language) {
  if (language === 'en-US') {
    return {
      examplesLabel: 'Examples',
      exampleNames: {
        'google-ads': 'Google Ads',
        newsletter: 'Newsletter',
        'social-launch': 'Social Launch',
      } as Record<string, string>,
      channelPresetsLabel: 'Channel Presets (source / medium)',
      channelPresetNames: {
        'google-cpc': 'Google Ads (google / cpc)',
        'newsletter-email': 'Newsletter (newsletter / email)',
        'twitter-social': 'Twitter / X (twitter / social)',
        'wechat-social': 'WeChat (wechat / social)',
        'github-referral': 'GitHub (github / referral)',
        'producthunt-referral': 'Product Hunt (producthunt / referral)',
      } as Record<string, string>,
      reset: 'Reset',
      clear: 'Clear',
      spaceEncodingLabel: 'Space Encoding',
      spacePercent: '%20 (RFC 3986)',
      spacePlus: '+ (Form URL-encoded)',
      lowercaseLabel: 'Force lowercase UTM values',
      formTitle: 'Campaign Parameters',
      urlLabel: 'Target Website URL',
      urlPlaceholder: 'https://example.com/landing?ref=home#section',
      requiredBadge: 'Required',
      optionalBadge: 'Optional',
      fields: {
        utm_source: {
          label: 'utm_source',
          hint: 'Traffic referrer, e.g. google, newsletter, twitter',
          placeholder: 'e.g. google',
        },
        utm_medium: {
          label: 'utm_medium',
          hint: 'Marketing medium, e.g. cpc, email, social, referral',
          placeholder: 'e.g. cpc',
        },
        utm_campaign: {
          label: 'utm_campaign',
          hint: 'Campaign name or promo code, e.g. spring_sale_2026',
          placeholder: 'e.g. spring_sale_2026',
        },
        utm_term: {
          label: 'utm_term',
          hint: 'Paid search keywords or audience segment',
          placeholder: 'e.g. utm builder',
        },
        utm_content: {
          label: 'utm_content',
          hint: 'Ad variant or CTA placement for A/B testing',
          placeholder: 'e.g. hero_cta',
        },
      },
      resultTitle: 'Generated Campaign URL',
      copyUrl: 'Copy URL',
      openUrl: 'Open',
      resultPlaceholder: 'Fill in a valid URL and required UTM fields to generate the link.',
      statTotalParams: 'Total Params',
      statUtmParams: 'UTM Params',
      statExistingParams: 'Existing Params',
      statLength: 'Length',
      charsUnit: 'chars',
      fragmentLabel: 'Fragment',
      overriddenNotice: (keys: string[]) =>
        `Overrode existing URL parameter(s): ${keys.join(', ')}`,
      breakdownTitle: 'Query Parameter Breakdown',
      colParam: 'Parameter',
      colRawValue: 'Raw Value',
      colEncodedValue: 'Encoded Value',
      colOrigin: 'Origin',
      colAction: 'Copy',
      originUtm: 'UTM',
      originExisting: 'Existing',
      rulesTitle: 'Encoding & URL Rules',
      rulesBody:
        'Existing query parameters on the target URL are preserved in order, while conflicting UTM parameters are replaced by the values above. The #fragment is always kept at the very end after the query string. By default, spaces are encoded as %20 (RFC 3986 via encodeURIComponent); you can switch to + (application/x-www-form-urlencoded) and all query parameters will follow the exact same convention.',
      errorTitle: 'Cannot Generate URL',
      errorCodeLabel: 'Error code',
      missingPrefix: 'Missing required field(s): ',
      errors: {
        EMPTY_URL: 'Please enter a target website URL.',
        INVALID_URL: 'Invalid URL format. Please include a valid scheme and hostname (e.g. https://example.com).',
        UNSUPPORTED_PROTOCOL: 'Only http:// and https:// URLs are supported.',
        MISSING_REQUIRED_FIELDS: 'Please fill in all required UTM parameters.',
      } as Record<UtmErrorCode, string>,
    }
  }

  if (language === 'ja-JP') {
    return {
      examplesLabel: 'サンプル',
      exampleNames: {
        'google-ads': 'Google 広告',
        newsletter: 'メルマガ',
        'social-launch': 'SNS 告知',
      } as Record<string, string>,
      channelPresetsLabel: 'チャネルプリセット（source / medium）',
      channelPresetNames: {
        'google-cpc': 'Google 広告 (google / cpc)',
        'newsletter-email': 'メルマガ (newsletter / email)',
        'twitter-social': 'X / Twitter (twitter / social)',
        'wechat-social': 'WeChat (wechat / social)',
        'github-referral': 'GitHub (github / referral)',
        'producthunt-referral': 'Product Hunt (producthunt / referral)',
      } as Record<string, string>,
      reset: 'リセット',
      clear: 'クリア',
      spaceEncodingLabel: 'スペースのエンコード',
      spacePercent: '%20（RFC 3986）',
      spacePlus: '+（フォーム形式）',
      lowercaseLabel: 'UTM 値を小文字に統一',
      formTitle: 'キャンペーンパラメータ',
      urlLabel: '対象 URL',
      urlPlaceholder: 'https://example.com/landing?ref=home#section',
      requiredBadge: '必須',
      optionalBadge: '任意',
      fields: {
        utm_source: {
          label: 'utm_source',
          hint: '流入元（例：google、newsletter、twitter）',
          placeholder: '例：google',
        },
        utm_medium: {
          label: 'utm_medium',
          hint: 'メディア種別（例：cpc、email、social、referral）',
          placeholder: '例：cpc',
        },
        utm_campaign: {
          label: 'utm_campaign',
          hint: 'キャンペーン名（例：spring_sale_2026）',
          placeholder: '例：spring_sale_2026',
        },
        utm_term: {
          label: 'utm_term',
          hint: '検索キーワードやターゲット属性',
          placeholder: '例：utm builder',
        },
        utm_content: {
          label: 'utm_content',
          hint: '広告クリエイティブやリンク位置の識別子',
          placeholder: '例：hero_cta',
        },
      },
      resultTitle: '生成された UTM 付き URL',
      copyUrl: 'URL をコピー',
      openUrl: '開く',
      resultPlaceholder: '有効な URL と必須の UTM 項目を入力するとリンクが生成されます。',
      statTotalParams: '総パラメータ',
      statUtmParams: 'UTM 項目',
      statExistingParams: '既存パラメータ',
      statLength: '文字数',
      charsUnit: '文字',
      fragmentLabel: 'フラグメント',
      overriddenNotice: (keys: string[]) =>
        `元 URL の既存パラメータを上書きしました：${keys.join(', ')}`,
      breakdownTitle: 'パラメータ内訳テーブル',
      colParam: 'パラメータ名',
      colRawValue: '元の値',
      colEncodedValue: 'エンコード後',
      colOrigin: '由来',
      colAction: 'コピー',
      originUtm: 'UTM',
      originExisting: '既存',
      rulesTitle: 'エンコードと URL 処理ルール',
      rulesBody:
        '対象 URL に既存のクエリパラメータがある場合は順序を保持し、重複する UTM パラメータはフォームの値で上書きします。#fragment は常にクエリ文字列の末尾に保持されます。スペースはデフォルトで %20（RFC 3986 / encodeURIComponent）に変換され、+（application/x-www-form-urlencoded）へ切り替えた場合も全パラメータで一貫して適用されます。',
      errorTitle: 'URL を生成できません',
      errorCodeLabel: 'エラーコード',
      missingPrefix: '未入力の必須項目：',
      errors: {
        EMPTY_URL: '対象 URL を入力してください。',
        INVALID_URL: 'URL の形式が正しくありません（例：https://example.com）。',
        UNSUPPORTED_PROTOCOL: 'http:// または https:// の URL のみ対応しています。',
        MISSING_REQUIRED_FIELDS: '必須の UTM パラメータをすべて入力してください。',
      } as Record<UtmErrorCode, string>,
    }
  }

  return {
    examplesLabel: '快捷示例',
    exampleNames: {
      'google-ads': 'Google 广告',
      newsletter: '邮件通讯',
      'social-launch': '社媒发布',
    } as Record<string, string>,
    channelPresetsLabel: '常用渠道预设（source / medium）',
    channelPresetNames: {
      'google-cpc': 'Google 广告 (google / cpc)',
      'newsletter-email': '邮件订阅 (newsletter / email)',
      'twitter-social': 'Twitter / X (twitter / social)',
      'wechat-social': '微信公众号 (wechat / social)',
      'github-referral': 'GitHub 引荐 (github / referral)',
      'producthunt-referral': 'Product Hunt (producthunt / referral)',
    } as Record<string, string>,
    reset: '重置',
    clear: '清空',
    spaceEncodingLabel: '空格编码口径',
    spacePercent: '%20（RFC 3986 标准）',
    spacePlus: '+（表单 URL 编码）',
    lowercaseLabel: 'UTM 参数值自动转小写',
    formTitle: '推广参数配置',
    urlLabel: '目标网址 URL',
    urlPlaceholder: 'https://example.com/landing?ref=home#section',
    requiredBadge: '必填',
    optionalBadge: '选填',
    fields: {
      utm_source: {
        label: 'utm_source（流量来源）',
        hint: '标识流量来源平台，如 google、newsletter、twitter',
        placeholder: '例如：google',
      },
      utm_medium: {
        label: 'utm_medium（投放媒介）',
        hint: '标识推广媒介类型，如 cpc、email、social、referral',
        placeholder: '例如：cpc',
      },
      utm_campaign: {
        label: 'utm_campaign（活动名称）',
        hint: '标识具体营销活动或专题名称，如 spring_sale_2026',
        placeholder: '例如：spring_sale_2026',
      },
      utm_term: {
        label: 'utm_term（关键词）',
        hint: '用于付费搜索关键词或受众细分标识',
        placeholder: '例如：utm builder',
      },
      utm_content: {
        label: 'utm_content（内容区分）',
        hint: '用于区分同一活动下的不同素材、按钮或 A/B 测试版本',
        placeholder: '例如：hero_cta',
      },
    },
    resultTitle: '生成的带参推广链接',
    copyUrl: '复制链接',
    openUrl: '打开',
    resultPlaceholder: '填写合法的目标 URL 与必填 UTM 参数后将实时生成链接。',
    statTotalParams: '总参数数',
    statUtmParams: 'UTM 参数',
    statExistingParams: '原有参数',
    statLength: '链接长度',
    charsUnit: '字符',
    fragmentLabel: '锚点 Fragment',
    overriddenNotice: (keys: string[]) =>
      `已覆盖原 URL 中的同名参数：${keys.join(', ')}`,
    breakdownTitle: '参数拆解表',
    colParam: '参数名',
    colRawValue: '原始值',
    colEncodedValue: 'URL 编码后',
    colOrigin: '来源',
    colAction: '复制',
    originUtm: 'UTM',
    originExisting: '原有参数',
    rulesTitle: '编码口径与拼接规则',
    rulesBody:
      '目标 URL 已有 query 参数会按原顺序保留，若存在同名 UTM 参数则会由上方表单值覆盖；#fragment 锚点始终保留在查询参数末尾。空格默认按 RFC 3986 标准编码为 %20（encodeURIComponent），也可切换为 +（application/x-www-form-urlencoded），所有参数（含原有 query 与 UTM 参数）严格保持同一编码口径。',
    errorTitle: '无法生成链接',
    errorCodeLabel: '错误码',
    missingPrefix: '缺少必填项：',
    errors: {
      EMPTY_URL: '请输入目标网址 URL。',
      INVALID_URL: 'URL 格式不合法，请输入包含协议与域名的完整地址（如 https://example.com）。',
      UNSUPPORTED_PROTOCOL: '仅支持 http:// 或 https:// 协议的链接。',
      MISSING_REQUIRED_FIELDS: '请补全所有必填的 UTM 参数。',
    } as Record<UtmErrorCode, string>,
  }
}

export default function UtmBuilder() {
  const { language } = useI18n()
  const ui = useMemo(() => getUiCopy(language), [language])

  const [form, setForm] = useState<UtmInput>(INITIAL_INPUT)
  const [spaceEncoding, setSpaceEncoding] = useState<SpaceEncoding>('percent')
  const [lowercaseValues, setLowercaseValues] = useState(false)

  const result = useMemo(
    () => buildUtmUrl(form, { spaceEncoding, lowercaseValues }),
    [form, spaceEncoding, lowercaseValues],
  )

  const failure: UtmBuildFailure | null = result.ok ? null : (result as UtmBuildFailure)

  const missingSet = useMemo(() => {
    if (failure?.missingFields) {
      return new Set<UtmRequiredKey>(failure.missingFields)
    }
    return new Set<UtmRequiredKey>()
  }, [failure])

  const updateField = (key: keyof UtmInput, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const applyChannelPreset = (source: string, medium: string) => {
    setForm((prev) => ({
      ...prev,
      utm_source: source,
      utm_medium: medium,
    }))
  }

  const applyExample = (exampleId: string) => {
    const found = UTM_FULL_EXAMPLES.find((ex) => ex.id === exampleId)
    if (found) {
      setForm({ ...found.input })
    }
  }

  const handleReset = () => {
    setForm({ ...INITIAL_INPUT })
    setSpaceEncoding('percent')
    setLowercaseValues(false)
  }

  const handleClear = () => {
    setForm({
      url: '',
      utm_source: '',
      utm_medium: '',
      utm_campaign: '',
      utm_term: '',
      utm_content: '',
    })
  }

  const isUrlError =
    failure !== null &&
    (failure.code === 'EMPTY_URL' ||
      failure.code === 'INVALID_URL' ||
      failure.code === 'UNSUPPORTED_PROTOCOL')

  return (
    <ToolPage
      title="UTM 参数生成器"
      description="快速生成带 utm_source / utm_medium / utm_campaign 等参数的推广链接，自动保留原有 query 与 #fragment，实时校验并拆解编码参数"
    >
      <div className="space-y-4">
        {/* Toolbar: Examples & Options */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/60 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                <Sparkles className="w-3.5 h-3.5" />
                {ui.examplesLabel}
              </span>
              {UTM_FULL_EXAMPLES.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => applyExample(ex.id)}
                  className="px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-700 dark:text-slate-200 hover:border-cyan-400 dark:hover:border-cyan-500 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors"
                >
                  {ui.exampleNames[ex.id] ?? ex.id}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/60 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {ui.reset}
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="px-2.5 py-1 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/60 transition-colors"
              >
                {ui.clear}
              </button>
            </div>
          </div>

          {/* Channel presets */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-700/60">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
              <Tag className="w-3.5 h-3.5" />
              {ui.channelPresetsLabel}
            </span>
            {UTM_CHANNEL_PRESETS.map((preset) => {
              const active =
                form.utm_source.trim().toLowerCase() === preset.source &&
                form.utm_medium.trim().toLowerCase() === preset.medium
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyChannelPreset(preset.source, preset.medium)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors ${
                    active
                      ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-950/50 text-cyan-700 dark:text-cyan-300'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/40 text-slate-600 dark:text-slate-300 hover:border-cyan-400 dark:hover:border-cyan-500'
                  }`}
                >
                  {ui.channelPresetNames[preset.id] ?? `${preset.source}/${preset.medium}`}
                </button>
              )
            })}
          </div>

          {/* Encoding & lowercase controls */}
          <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-100 dark:border-slate-700/60">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {ui.spaceEncodingLabel}:
              </span>
              <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden text-xs">
                <button
                  type="button"
                  onClick={() => setSpaceEncoding('percent')}
                  className={`px-2.5 py-1 font-medium transition-colors ${
                    spaceEncoding === 'percent'
                      ? 'bg-cyan-600 text-white'
                      : 'bg-white dark:bg-slate-900/50 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {ui.spacePercent}
                </button>
                <button
                  type="button"
                  onClick={() => setSpaceEncoding('plus')}
                  className={`px-2.5 py-1 font-medium border-l border-slate-200 dark:border-slate-700 transition-colors ${
                    spaceEncoding === 'plus'
                      ? 'bg-cyan-600 text-white'
                      : 'bg-white dark:bg-slate-900/50 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {ui.spacePlus}
                </button>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={lowercaseValues}
                onChange={(e) => setLowercaseValues(e.target.checked)}
                className="rounded border-slate-300 dark:border-slate-600 text-cyan-600 focus:ring-cyan-500"
              />
              {ui.lowercaseLabel}
            </label>
          </div>
        </div>

        {/* Main 2-column responsive layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Left: Form Inputs */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/60 p-4 space-y-4">
            <div className="flex items-center gap-2">
              <Link2 className="w-4 h-4 text-cyan-500" />
              <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                {ui.formTitle}
              </h2>
            </div>

            {/* Target URL */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="utm-url"
                  className="text-xs font-medium text-slate-700 dark:text-slate-200"
                >
                  {ui.urlLabel}
                </label>
                <span className="px-1.5 py-0.5 text-[10px] font-medium rounded bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300">
                  {ui.requiredBadge}
                </span>
              </div>
              <input
                id="utm-url"
                type="url"
                value={form.url}
                onChange={(e) => updateField('url', e.target.value)}
                placeholder={ui.urlPlaceholder}
                className={`w-full px-3 py-2 text-sm font-mono rounded-lg border bg-slate-50 dark:bg-slate-900/70 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors ${
                  isUrlError
                    ? 'border-rose-400 dark:border-rose-500 focus:ring-rose-500/30'
                    : 'border-slate-200 dark:border-slate-700 focus:border-cyan-500 focus:ring-cyan-500/30'
                }`}
              />
            </div>

            {/* Required UTM fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(['utm_source', 'utm_medium', 'utm_campaign'] as const).map((fieldKey) => {
                const meta = ui.fields[fieldKey]
                const isMissing = missingSet.has(fieldKey)
                return (
                  <div
                    key={fieldKey}
                    className={fieldKey === 'utm_campaign' ? 'sm:col-span-2 space-y-1' : 'space-y-1'}
                  >
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor={`field-${fieldKey}`}
                        className="text-xs font-medium text-slate-700 dark:text-slate-200"
                      >
                        {meta.label}
                      </label>
                      <span className="px-1.5 py-0.5 text-[10px] font-medium rounded bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300">
                        {ui.requiredBadge}
                      </span>
                    </div>
                    <input
                      id={`field-${fieldKey}`}
                      type="text"
                      value={form[fieldKey]}
                      onChange={(e) => updateField(fieldKey, e.target.value)}
                      placeholder={meta.placeholder}
                      className={`w-full px-3 py-2 text-sm rounded-lg border bg-slate-50 dark:bg-slate-900/70 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors ${
                        isMissing
                          ? 'border-rose-400 dark:border-rose-500 focus:ring-rose-500/30'
                          : 'border-slate-200 dark:border-slate-700 focus:border-cyan-500 focus:ring-cyan-500/30'
                      }`}
                    />
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{meta.hint}</p>
                  </div>
                )
              })}
            </div>

            {/* Optional UTM fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-700/60">
              {(['utm_term', 'utm_content'] as const).map((fieldKey) => {
                const meta = ui.fields[fieldKey]
                return (
                  <div key={fieldKey} className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor={`field-${fieldKey}`}
                        className="text-xs font-medium text-slate-700 dark:text-slate-200"
                      >
                        {meta.label}
                      </label>
                      <span className="px-1.5 py-0.5 text-[10px] font-medium rounded bg-slate-100 dark:bg-slate-700/80 text-slate-500 dark:text-slate-300">
                        {ui.optionalBadge}
                      </span>
                    </div>
                    <input
                      id={`field-${fieldKey}`}
                      type="text"
                      value={form[fieldKey] ?? ''}
                      onChange={(e) => updateField(fieldKey, e.target.value)}
                      placeholder={meta.placeholder}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/30 transition-colors"
                    />
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{meta.hint}</p>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Right: Output & Stats */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/60 p-4 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                {ui.resultTitle}
              </h2>
              {result.ok && (
                <div className="flex items-center gap-2">
                  <CopyButton text={result.finalUrl} label={ui.copyUrl} />
                  <a
                    href={result.finalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/60 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    {ui.openUrl}
                  </a>
                </div>
              )}
            </div>

            {result.ok ? (
              <>
                <div className="p-3.5 rounded-lg border border-cyan-200 dark:border-cyan-800/70 bg-cyan-50/50 dark:bg-cyan-950/30 font-mono text-sm break-all text-slate-900 dark:text-slate-100 select-all">
                  {result.finalUrl}
                </div>

                {/* Stats grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-700/60 p-2.5">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {ui.statTotalParams}
                    </div>
                    <div className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {result.params.length}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-700/60 p-2.5">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {ui.statUtmParams}
                    </div>
                    <div className="text-base font-semibold text-cyan-600 dark:text-cyan-400">
                      {result.utmParamCount}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-700/60 p-2.5">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {ui.statExistingParams}
                    </div>
                    <div className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {result.existingParamCount}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-700/60 p-2.5">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {ui.statLength}
                    </div>
                    <div className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {result.finalUrl.length}{' '}
                      <span className="text-xs font-normal text-slate-400">
                        {ui.charsUnit}
                      </span>
                    </div>
                  </div>
                </div>

                {result.fragment && (
                  <div className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2">
                    <span className="font-medium text-slate-500 dark:text-slate-400">
                      {ui.fragmentLabel}:
                    </span>
                    <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-mono">
                      {result.fragment}
                    </code>
                  </div>
                )}

                {result.overriddenKeys.length > 0 && (
                  <div className="rounded-lg border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-xs text-amber-800 dark:text-amber-200">
                    {ui.overriddenNotice(result.overriddenKeys)}
                  </div>
                )}
              </>
            ) : failure ? (
              <div className="rounded-lg border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/40 p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-semibold text-rose-700 dark:text-rose-300">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{ui.errorTitle}</span>
                </div>
                <p className="text-xs text-rose-600 dark:text-rose-200">
                  {ui.errors[failure.code]}
                </p>
                {failure.missingFields && failure.missingFields.length > 0 && (
                  <p className="text-xs font-mono text-rose-700 dark:text-rose-300">
                    {ui.missingPrefix}
                    {failure.missingFields.join(', ')}
                  </p>
                )}
                <p className="text-[11px] font-mono text-rose-500 dark:text-rose-400">
                  {ui.errorCodeLabel}: {failure.code}
                </p>
              </div>
            ) : null}

            {/* Encoding & URL rules info */}
            <div className="mt-auto rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900/50 p-3 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                <Info className="w-3.5 h-3.5 text-cyan-500" />
                {ui.rulesTitle}
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {ui.rulesBody}
              </p>
            </div>
          </div>
        </div>

        {/* Parameter Breakdown Table */}
        {result.ok && result.params.length > 0 && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/60 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-700/60 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                {ui.breakdownTitle}
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {result.params.length}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-700/60 bg-slate-50/70 dark:bg-slate-900/40 text-slate-500 dark:text-slate-400">
                    <th className="px-4 py-2.5 font-medium">{ui.colParam}</th>
                    <th className="px-4 py-2.5 font-medium">{ui.colRawValue}</th>
                    <th className="px-4 py-2.5 font-medium">{ui.colEncodedValue}</th>
                    <th className="px-4 py-2.5 font-medium">{ui.colOrigin}</th>
                    <th className="px-4 py-2.5 font-medium text-right">{ui.colAction}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/50">
                  {result.params.map((item, idx) => (
                    <tr
                      key={`${item.key}-${idx}`}
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-700/30 transition-colors"
                    >
                      <td className="px-4 py-2.5 font-mono font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {item.key}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-700 dark:text-slate-300 break-all">
                        {item.value}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-cyan-700 dark:text-cyan-300 break-all">
                        {item.encodedValue}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium ${
                            item.origin === 'utm'
                              ? 'bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300'
                              : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {item.origin === 'utm' ? ui.originUtm : ui.originExisting}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        <CopyButton
                          text={`${item.encodedKey}=${item.encodedValue}`}
                          label={ui.colAction}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </ToolPage>
  )
}
