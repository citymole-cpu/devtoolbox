import { useCallback, useMemo, useState } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  Lock,
  RotateCcw,
  Shield,
  ShieldAlert,
  Sparkles,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  CSP_DIRECTIVE_ORDER,
  CSP_SOURCE_OPTIONS,
  DEFAULT_CSP_INPUT,
  REFERRER_POLICY_OPTIONS,
  X_FRAME_OPTIONS_VALUES,
  createPresetInput,
  generateCspHeaders,
  type CspDirectiveName,
  type CspErrorCode,
  type CspGeneratorInput,
  type CspOutputFormat,
  type CspPresetId,
  type CspPresetSource,
  type CspValidationError,
  type CspWarningCode,
  type ReferrerPolicyValue,
  type XFrameOptionsValue,
} from '../../lib/cspHeaderGenerator'

const PRESET_IDS: CspPresetId[] = ['strict', 'compatible', 'wordpress']
const OUTPUT_FORMATS: CspOutputFormat[] = ['raw', 'nginx', 'apache', 'nextjs']

function getUiCopy(language: Language) {
  if (language === 'en-US') {
    return {
      presetsLabel: 'Presets',
      presetNames: {
        strict: 'Strict',
        compatible: 'Compatible (Allow Inline)',
        wordpress: 'WordPress Common',
      } as Record<CspPresetId, string>,
      presetRelaxations: {
        strict:
          'Strict baseline: only allows same-origin scripts, styles, fonts, and APIs, plus data: for images (e.g., inline SVG icons). Blocks unsafe-inline, unsafe-eval, external hosts, plugins (object-src), and iframe embedding (frame-ancestors).',
        compatible:
          "Relaxed vs. Strict: adds 'unsafe-inline' to script-src and style-src (for legacy inline scripts/styles, which noticeably weakens XSS protection), allows any https: host for img/font/connect-src (plus data: for fonts), and relaxes frame-ancestors to 'self'.",
        wordpress:
          "Relaxed for WordPress (Gutenberg editor, themes & plugins): adds 'unsafe-eval' and https: to script-src, allows Google Fonts (fonts.googleapis.com / fonts.gstatic.com), adds blob: and secure.gravatar.com to img-src, and leaves HSTS off by default. Tighten per-plugin after observing in Report-Only mode.",
      } as Record<CspPresetId, string>,
      presetComparisonTitle: 'What Each Preset Relaxes',
      reset: 'Reset',
      localOnlyBadge: '100% Local · No Uploads',
      reportOnlyBannerTitle: 'Start with Content-Security-Policy-Report-Only first',
      reportOnlyBannerDesc:
        'Deploy in Report-Only mode first and inspect browser DevTools / violation reports before switching to enforcing mode, so legitimate scripts, styles, or third-party integrations are not broken. Security headers provide defense-in-depth and do NOT by themselves guarantee your site is secure.',
      cspModeLabel: 'CSP Enforcement Mode',
      modeReportOnly: 'Report-Only (Observe First · Recommended)',
      modeEnforce: 'Enforce (Block Violations)',
      directivesSection: 'CSP Directives',
      customSourcesPlaceholder: 'Custom sources (space-separated), e.g. https://cdn.example.com *.api.example.com',
      directiveHints: {
        'default-src': 'Fallback for fetch directives not explicitly configured',
        'script-src': 'Valid sources for JavaScript execution',
        'style-src': 'Valid sources for CSS stylesheets',
        'img-src': 'Valid sources for images and favicons',
        'font-src': 'Valid sources for web fonts (@font-face)',
        'connect-src': 'Valid endpoints for fetch, XHR, WebSocket, EventSource',
        'frame-ancestors': 'Valid parents allowed to embed this page in iframe/frame',
        'base-uri': 'Restricts URLs allowed in the HTML <base> element',
        'form-action': 'Restricts target URLs for HTML <form> submissions',
        'object-src': 'Valid sources for legacy plugins (<object>, <embed>)',
      } as Record<CspDirectiveName, string>,
      extraHeadersSection: 'Additional Security Response Headers',
      xContentTypeDesc: 'Prevents browsers from MIME-sniffing responses away from declared Content-Type',
      referrerPolicyDesc: 'Controls how much referrer information is sent with cross-origin requests',
      xFrameOptionsDesc: 'Legacy clickjacking protection (complement to CSP frame-ancestors)',
      permissionsPolicyDesc: 'Restricts browser features such as camera, microphone, and geolocation',
      permissionsPolicyPlaceholder: 'camera=(), microphone=(), geolocation=()',
      hstsDesc: 'Forces HTTPS connections for the specified duration (max-age in seconds)',
      hstsMaxAgeLabel: 'max-age (seconds)',
      hstsIncludeSubDomains: 'includeSubDomains',
      hstsPreload: 'preload',
      outputTitle: 'Generated Security Headers',
      formatLabels: {
        raw: 'Raw Headers',
        nginx: 'Nginx add_header',
        apache: 'Apache Header set',
        nextjs: 'Next.js headers()',
      } as Record<CspOutputFormat, string>,
      copyOutput: 'Copy',
      statDirectives: 'CSP Directives',
      statHeaders: 'Total Headers',
      statMode: 'CSP Mode',
      statModeReportOnly: 'Report-Only',
      statModeEnforce: 'Enforce',
      statModeNone: 'Off',
      errorTitle: 'Invalid input detected — fix highlighted items to generate',
      warningTitle: 'Security & Deployment Notes',
      breakdownTitle: 'Generated Header Breakdown',
      headerNameCol: 'Header',
      headerValueCol: 'Value',
      readyHint: 'Verify in DevTools Console & Network tab under Report-Only before enforcing in production.',
      errorMessages: {
        NO_HEADERS_ENABLED: 'Enable at least one CSP directive or additional security header.',
        DIRECTIVE_EMPTY: 'Enabled directive must have at least one source.',
        NONE_CONFLICT: "'none' cannot be combined with other sources in the same directive.",
        SOURCE_CONTAINS_SEMICOLON: 'Source cannot contain semicolons ";" (directives are separated by ";").',
        SOURCE_CONTAINS_COMMA: 'Source cannot contain commas "," — separate multiple sources with spaces.',
        SOURCE_CONTAINS_CONTROL_CHAR: 'Source contains invalid control characters.',
        SOURCE_UNQUOTED_KEYWORD: "CSP keyword must be wrapped in single quotes, e.g. 'self' or 'none'.",
        SOURCE_UNSUPPORTED_SCHEME: 'Unsupported or unsafe URL scheme (use https:, http:, data:, blob:, ws:, wss:, etc.).',
        SOURCE_INVALID_PORT: 'Invalid port number (must be * or an integer from 1 to 65535).',
        SOURCE_INVALID_FORMAT: 'Invalid CSP source format (use a valid domain, *.domain, scheme:, or quoted keyword).',
        PERMISSIONS_POLICY_EMPTY: 'Permissions-Policy value cannot be empty when enabled.',
        PERMISSIONS_POLICY_INVALID: 'Permissions-Policy cannot contain semicolons or control characters.',
        HSTS_MAX_AGE_INVALID: 'HSTS max-age must be an integer between 0 and 315360000 seconds.',
      } as Record<CspErrorCode, string>,
      warningMessages: {
        ENFORCE_MODE_CAUTION:
          'You selected enforcing Content-Security-Policy. Test with Content-Security-Policy-Report-Only first to avoid breaking production resources.',
        UNSAFE_INLINE_ENABLED:
          "'unsafe-inline' is enabled. Inline scripts/styles are allowed, which significantly weakens XSS mitigation.",
        UNSAFE_EVAL_ENABLED:
          "'unsafe-eval' is enabled. Dynamic code execution (eval/new Function) is permitted, increasing XSS risk.",
        HSTS_HTTPS_ONLY:
          'Strict-Transport-Security only takes effect over HTTPS and locks browsers to HTTPS for max-age — confirm TLS works on all covered domains first.',
        HSTS_PRELOAD_REQUIREMENTS:
          'HSTS preload requires max-age >= 31536000 (1 year) and includeSubDomains enabled.',
      } as Record<CspWarningCode, string>,
    }
  }

  if (language === 'ja-JP') {
    return {
      presetsLabel: 'プリセット',
      presetNames: {
        strict: '厳格型',
        compatible: '互換型（インライン許可）',
        wordpress: 'WordPress 定番型',
      } as Record<CspPresetId, string>,
      presetRelaxations: {
        strict:
          "厳格ベースライン：同一オリジンのスクリプト・スタイル・フォント・通信のみ許可し、画像のみ data:（インライン SVG 等）を許可。'unsafe-inline'、'unsafe-eval'、外部ドメイン、object-src、iframe 埋め込みを禁止します。",
        compatible:
          "厳格型からの緩和点：script-src と style-src に 'unsafe-inline' を許可（既存インラインコード互換のため。XSS 防御は大きく低下）、img/font/connect-src で任意の https:（font-src は data: も）を許可、frame-ancestors を 'self' に緩和。",
        wordpress:
          "WordPress（Gutenberg エディタ・テーマ・プラグイン）向けの緩和点：互換型に加えて script-src に 'unsafe-eval' と https: を許可、Google Fonts（fonts.googleapis.com / fonts.gstatic.com）、img-src に blob: と secure.gravatar.com を追加。HSTS は初期オフ。Report-Only で観測しながら絞り込んでください。",
      } as Record<CspPresetId, string>,
      presetComparisonTitle: '各プリセットの緩和内容',
      reset: 'リセット',
      localOnlyBadge: '100% ローカル処理',
      reportOnlyBannerTitle: 'まず Content-Security-Policy-Report-Only で観測してください',
      reportOnlyBannerDesc:
        '本番適用前に Report-Only モードでブラウザ開発者ツールや違反レポートを確認し、正規のスクリプトや外部連携が遮断されないことを検証してください。セキュリティヘッダーは多層防御の一部であり、設定だけでサイトの安全性を保証するものではありません。',
      cspModeLabel: 'CSP 適用モード',
      modeReportOnly: 'Report-Only（観測のみ・推奨）',
      modeEnforce: 'Enforce（強制ブロック）',
      directivesSection: 'CSP ディレクティブ設定',
      customSourcesPlaceholder: 'カスタムソース（スペース区切り）例: https://cdn.example.com *.api.example.com',
      directiveHints: {
        'default-src': '個別指定がないフェッチディレクティブの既定値',
        'script-src': 'JavaScript の読み込み・実行許可元',
        'style-src': 'CSS スタイルシートの許可元',
        'img-src': '画像・ファビコンの許可元',
        'font-src': 'Web フォント（@font-face）の許可元',
        'connect-src': 'fetch / XHR / WebSocket / EventSource の接続先',
        'frame-ancestors': 'このページを iframe 等に埋め込める親オリジン',
        'base-uri': 'HTML <base> タグで許可する URL',
        'form-action': 'HTML <form> の送信先 URL',
        'object-src': 'プラグイン要素（<object> / <embed>）の許可元',
      } as Record<CspDirectiveName, string>,
      extraHeadersSection: '追加セキュリティレスポンスヘッダー',
      xContentTypeDesc: 'ブラウザによる MIME タイプ推測（スニッフィング）を防止',
      referrerPolicyDesc: 'クロスオリジン遷移時に送信する Referer 情報量を制御',
      xFrameOptionsDesc: 'クリックジャッキング対策（旧ブラウザ向け。frame-ancestors と併用可）',
      permissionsPolicyDesc: 'カメラ・マイク・位置情報などのブラウザ機能利用を制限',
      permissionsPolicyPlaceholder: 'camera=(), microphone=(), geolocation=()',
      hstsDesc: '指定秒数（max-age）の間ブラウザに HTTPS 接続を強制',
      hstsMaxAgeLabel: 'max-age（秒）',
      hstsIncludeSubDomains: 'includeSubDomains',
      hstsPreload: 'preload',
      outputTitle: '生成されたセキュリティヘッダー',
      formatLabels: {
        raw: '生ヘッダー',
        nginx: 'Nginx add_header',
        apache: 'Apache Header set',
        nextjs: 'Next.js headers()',
      } as Record<CspOutputFormat, string>,
      copyOutput: 'コピー',
      statDirectives: 'CSP ディレクティブ',
      statHeaders: '出力ヘッダー数',
      statMode: 'CSP モード',
      statModeReportOnly: 'Report-Only',
      statModeEnforce: '強制',
      statModeNone: '無効',
      errorTitle: '入力エラーがあります — 該当箇所を修正してください',
      warningTitle: 'セキュリティ・運用上の注意',
      breakdownTitle: '生成ヘッダー一覧',
      headerNameCol: 'ヘッダー名',
      headerValueCol: '値',
      readyHint: '強制適用前に Report-Only で DevTools の Console / Network を確認してください。',
      errorMessages: {
        NO_HEADERS_ENABLED: '少なくとも 1 つの CSP ディレクティブまたは追加ヘッダーを有効にしてください。',
        DIRECTIVE_EMPTY: '有効なディレクティブには 1 つ以上のソースを指定してください。',
        NONE_CONFLICT: "'none' は同一ディレクティブ内で他のソースと併用できません。",
        SOURCE_CONTAINS_SEMICOLON: 'ソースにセミコロン ";" は含められません。',
        SOURCE_CONTAINS_COMMA: 'ソースにカンマ "," は含められません。複数ソースはスペースで区切ってください。',
        SOURCE_CONTAINS_CONTROL_CHAR: 'ソースに不正な制御文字が含まれています。',
        SOURCE_UNQUOTED_KEYWORD: "CSP キーワードはシングルクォートで囲んでください（例: 'self'、'none'）。",
        SOURCE_UNSUPPORTED_SCHEME: '未対応または危険なスキームです（https: / http: / data: / blob: / ws: / wss: 等を使用）。',
        SOURCE_INVALID_PORT: 'ポート番号が不正です（* または 1〜65535 の整数を指定してください）。',
        SOURCE_INVALID_FORMAT: 'CSP ソース形式が不正です（有効なドメイン、*.domain、スキーム、引用キーワードを指定）。',
        PERMISSIONS_POLICY_EMPTY: 'Permissions-Policy が有効な場合、空にはできません。',
        PERMISSIONS_POLICY_INVALID: 'Permissions-Policy にセミコロンや制御文字は含められません。',
        HSTS_MAX_AGE_INVALID: 'HSTS の max-age は 0〜315360000 の整数で指定してください。',
      } as Record<CspErrorCode, string>,
      warningMessages: {
        ENFORCE_MODE_CAUTION:
          '強制モード（Content-Security-Policy）が選択されています。先に Content-Security-Policy-Report-Only で動作確認することを推奨します。',
        UNSAFE_INLINE_ENABLED:
          "'unsafe-inline' が有効です。インラインスクリプト／スタイルが許可され、XSS 対策強度が大きく下がります。",
        UNSAFE_EVAL_ENABLED:
          "'unsafe-eval' が有効です。eval 等の動的実行が許可され、XSS リスクが高まります。",
        HSTS_HTTPS_ONLY:
          'Strict-Transport-Security は HTTPS 専用です。対象ドメイン全体の TLS 証明書が正常であることを確認してから有効化してください。',
        HSTS_PRELOAD_REQUIREMENTS:
          'HSTS preload には max-age >= 31536000（1年）かつ includeSubDomains の有効化が必要です。',
      } as Record<CspWarningCode, string>,
    }
  }

  return {
    presetsLabel: '快捷预设',
    presetNames: {
      strict: '严格型',
      compatible: '兼容型（允许内联）',
      wordpress: 'WordPress 常见型',
    } as Record<CspPresetId, string>,
    presetRelaxations: {
      strict:
        "严格基线：仅允许同源脚本、样式、字体与接口请求，图片额外放宽 data:（适配常见内联 SVG/小图标）；禁止 'unsafe-inline'、'unsafe-eval'、外部域名、插件（object-src）与被 iframe 嵌入（frame-ancestors）。",
      compatible:
        "相对严格型放宽了：script-src 与 style-src 允许 'unsafe-inline'（兼容传统内联脚本与行内样式，但会明显削弱对 XSS 的防护）；img-src / font-src / connect-src 放宽至任意 https:（font-src 另含 data:）；frame-ancestors 放宽为 'self' 允许同源嵌入。",
      wordpress:
        "面向 WordPress（古腾堡编辑器、主题与常见插件）放宽了：在兼容型基础上对 script-src 增加 'unsafe-eval' 与 https:；style-src / font-src 放宽 Google Fonts 域名；img-src 增加 blob: 与 secure.gravatar.com；默认不勾选 HSTS。请务必先用 Report-Only 观察并按实际插件逐步收紧。",
    } as Record<CspPresetId, string>,
    presetComparisonTitle: '三组预设各自放宽了什么',
    reset: '重置',
    localOnlyBadge: '100% 本地生成 · 无上传',
    reportOnlyBannerTitle: '强烈建议：先使用 Content-Security-Policy-Report-Only 观察，再切为强制模式',
    reportOnlyBannerDesc:
      '请先以 Report-Only 响应头上线并通过浏览器开发者工具 Console / 违例上报观察实际拦截情况，确认业务脚本、样式与第三方接口无误后再启用强制模式。安全响应头仅属于纵深防御手段，不能单独保证站点必然安全。',
    cspModeLabel: 'CSP 生效模式',
    modeReportOnly: 'Report-Only（仅观察上报 · 推荐先用）',
    modeEnforce: 'Enforce（强制拦截）',
    directivesSection: 'CSP 指令配置',
    customSourcesPlaceholder: '自定义来源（空格分隔），如 https://cdn.example.com *.api.example.com',
    directiveHints: {
      'default-src': '未单独配置的资源类指令默认回退策略',
      'script-src': '允许加载与执行 JavaScript 的来源',
      'style-src': '允许加载 CSS 样式表的来源',
      'img-src': '允许加载图片与 favicon 的来源',
      'font-src': '允许加载 Web 字体（@font-face）的来源',
      'connect-src': '允许 fetch / XHR / WebSocket / EventSource 连接的目标',
      'frame-ancestors': '允许将本页面嵌入 iframe / frame 的父级来源',
      'base-uri': '限制 HTML <base> 标签可用的 URL',
      'form-action': '限制 HTML <form> 表单提交的目标 URL',
      'object-src': '限制插件元素（<object> / <embed>）的来源',
    } as Record<CspDirectiveName, string>,
    extraHeadersSection: '其他常用安全响应头（可选）',
    xContentTypeDesc: '禁止浏览器进行 MIME 类型嗅探，按服务端声明的 Content-Type 解析',
    referrerPolicyDesc: '控制跨站跳转或请求时携带 Referer 信息的粒度',
    xFrameOptionsDesc: '传统点击劫持防护头（用于兼容旧浏览器，可与 frame-ancestors 配合）',
    permissionsPolicyDesc: '限制页面对摄像头、麦克风、地理位置等浏览器权限的调用',
    permissionsPolicyPlaceholder: 'camera=(), microphone=(), geolocation=()',
    hstsDesc: '强制浏览器在指定秒数（max-age）内仅通过 HTTPS 访问',
    hstsMaxAgeLabel: 'max-age（秒）',
    hstsIncludeSubDomains: 'includeSubDomains（含子域名）',
    hstsPreload: 'preload（预加载列表）',
    outputTitle: '生成的安全响应头配置',
    formatLabels: {
      raw: '原始响应头',
      nginx: 'Nginx add_header',
      apache: 'Apache Header set',
      nextjs: 'Next.js headers',
    } as Record<CspOutputFormat, string>,
    copyOutput: '复制结果',
    statDirectives: '已启用指令',
    statHeaders: '输出响应头',
    statMode: 'CSP 模式',
    statModeReportOnly: '仅观察',
    statModeEnforce: '强制拦截',
    statModeNone: '未启用',
    errorTitle: '检测到非法配置，请修正以下标红项后再生成',
    warningTitle: '安全与上线提醒',
    breakdownTitle: '响应头明细拆解',
    headerNameCol: '响应头名称',
    headerValueCol: '响应头值',
    readyHint: '上线前请先在 Report-Only 模式下检查浏览器 Console 与 Network 面板。',
    errorMessages: {
      NO_HEADERS_ENABLED: '请至少启用一条 CSP 指令或一个附加安全响应头。',
      DIRECTIVE_EMPTY: '已启用的指令必须至少勾选或填写一个来源。',
      NONE_CONFLICT: "'none' 不能与同一指令中的其他来源同时使用。",
      SOURCE_CONTAINS_SEMICOLON: '来源中不能包含分号 ";"（指令间会自动以分号分隔）。',
      SOURCE_CONTAINS_COMMA: '来源中不能包含逗号 ","，多个自定义来源请用空格分隔。',
      SOURCE_CONTAINS_CONTROL_CHAR: '来源包含非法的控制字符或换行符。',
      SOURCE_UNQUOTED_KEYWORD: "CSP 关键字必须使用单引号包裹，例如 'self'、'none'、'unsafe-inline'。",
      SOURCE_UNSUPPORTED_SCHEME: '不支持或不安全的协议方案（请使用 https:、http:、data:、blob:、ws:、wss: 等）。',
      SOURCE_INVALID_PORT: '端口号无效（须为 * 或 1-65535 的整数）。',
      SOURCE_INVALID_FORMAT: '来源格式不合法（请使用有效域名、*.子域、协议方案或合法单引号关键字）。',
      PERMISSIONS_POLICY_EMPTY: '启用 Permissions-Policy 时内容不能为空。',
      PERMISSIONS_POLICY_INVALID: 'Permissions-Policy 不能包含分号或控制字符。',
      HSTS_MAX_AGE_INVALID: 'HSTS 的 max-age 必须为 0 到 315360000 之间的整数秒。',
    } as Record<CspErrorCode, string>,
    warningMessages: {
      ENFORCE_MODE_CAUTION:
        '当前为强制拦截模式（Content-Security-Policy）。建议先用 Content-Security-Policy-Report-Only 观察一段时间，确认无误后再切强制。',
      UNSAFE_INLINE_ENABLED:
        "已勾选 'unsafe-inline'：允许内联脚本或内联样式，会明显降低对 XSS 注入的防护能力。",
      UNSAFE_EVAL_ENABLED:
        "已勾选 'unsafe-eval'：允许 eval / new Function 等动态代码执行，会增加 XSS 风险。",
      HSTS_HTTPS_ONLY:
        'Strict-Transport-Security 仅在 HTTPS 下生效且会在 max-age 内锁定浏览器走 HTTPS，启用前请确认全站（及子域）证书正常。',
      HSTS_PRELOAD_REQUIREMENTS:
        'HSTS preload 要求 max-age 不少于 31536000（1 年）且同时勾选 includeSubDomains。',
    } as Record<CspWarningCode, string>,
  }
}

function formatErrorLine(err: CspValidationError, messages: Record<CspErrorCode, string>): string {
  const fieldPrefix =
    err.field === 'general'
      ? ''
      : err.field === 'permissions-policy'
        ? '[Permissions-Policy] '
        : err.field === 'hsts'
          ? '[Strict-Transport-Security] '
          : `[${err.field}] `
  const tokenPart = err.token ? ` "${err.token}" — ` : ''
  return `${fieldPrefix}${tokenPart}${messages[err.code]}`
}

export default function CspHeaderGenerator() {
  const { language } = useI18n()
  const ui = useMemo(() => getUiCopy(language), [language])

  const [activePreset, setActivePreset] = useState<CspPresetId | null>('strict')
  const [form, setForm] = useState<CspGeneratorInput>(() => ({
    ...DEFAULT_CSP_INPUT,
  }))

  const result = useMemo(() => generateCspHeaders(form), [form])

  const errorFields = useMemo(() => {
    const set = new Set<string>()
    for (const err of result.errors) {
      set.add(err.field)
    }
    return set
  }, [result.errors])

  const handleApplyPreset = useCallback((presetId: CspPresetId) => {
    setActivePreset(presetId)
    setForm(prev => createPresetInput(presetId, prev.outputFormat, prev.reportOnly))
  }, [])

  const handleReset = useCallback(() => {
    setActivePreset('strict')
    setForm(createPresetInput('strict', 'raw', true))
  }, [])

  const toggleDirectiveEnabled = useCallback((directive: CspDirectiveName, enabled: boolean) => {
    setActivePreset(null)
    setForm(prev => ({
      ...prev,
      directives: {
        ...prev.directives,
        [directive]: {
          ...prev.directives[directive],
          enabled,
        },
      },
    }))
  }, [])

  const toggleDirectiveSource = useCallback(
    (directive: CspDirectiveName, source: CspPresetSource) => {
      setActivePreset(null)
      setForm(prev => {
        const current = prev.directives[directive]
        const exists = current.sources.includes(source)
        let nextSources: CspPresetSource[]
        let nextCustom = current.customSources

        if (exists) {
          nextSources = current.sources.filter(s => s !== source)
        } else if (source === "'none'") {
          nextSources = ["'none'"]
          nextCustom = ''
        } else {
          nextSources = [...current.sources.filter(s => s !== "'none'"), source]
        }

        return {
          ...prev,
          directives: {
            ...prev.directives,
            [directive]: {
              ...current,
              enabled: true,
              sources: nextSources,
              customSources: nextCustom,
            },
          },
        }
      })
    },
    []
  )

  const updateDirectiveCustom = useCallback((directive: CspDirectiveName, value: string) => {
    setActivePreset(null)
    setForm(prev => ({
      ...prev,
      directives: {
        ...prev.directives,
        [directive]: {
          ...prev.directives[directive],
          customSources: value,
        },
      },
    }))
  }, [])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Top Presets & Reset Toolbar */}
        <div className="card p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 mr-1">
                <Sparkles className="w-3.5 h-3.5 text-brand-500" />
                {ui.presetsLabel}
              </span>
              {PRESET_IDS.map(presetId => {
                const isActive = activePreset === presetId
                return (
                  <button
                    key={presetId}
                    type="button"
                    onClick={() => handleApplyPreset(presetId)}
                    className={`btn-sm text-xs rounded-lg border transition-colors ${
                      isActive
                        ? 'bg-brand-600 text-white border-brand-600 hover:bg-brand-700'
                        : 'btn-ghost border-gray-200 dark:border-gray-700'
                    }`}
                  >
                    {ui.presetNames[presetId]}
                  </button>
                )
              })}
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                <Shield className="w-3.5 h-3.5" />
                {ui.localOnlyBadge}
              </span>
              <button
                type="button"
                onClick={handleReset}
                className="btn-ghost btn-sm inline-flex items-center gap-1.5 text-xs"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {ui.reset}
              </button>
            </div>
          </div>

          {activePreset && (
            <div className="text-xs text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-800 rounded-lg px-3 py-2 leading-relaxed">
              <span className="font-semibold text-gray-800 dark:text-gray-100 mr-1.5">
                {ui.presetNames[activePreset]}:
              </span>
              {ui.presetRelaxations[activePreset]}
            </div>
          )}
        </div>

        {/* Mandatory Report-Only & Non-Guarantee Safety Banner */}
        <div className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/30 p-4 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs sm:text-sm">
            <p className="font-semibold text-amber-900 dark:text-amber-200">
              {ui.reportOnlyBannerTitle}
            </p>
            <p className="text-amber-800 dark:text-amber-300/90 leading-relaxed">
              {ui.reportOnlyBannerDesc}
            </p>
          </div>
        </div>

        {/* Main Responsive Two-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Configuration Column */}
          <div className="lg:col-span-7 space-y-6">
            {/* CSP Mode & Directives Card */}
            <div className="card p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-gray-200 dark:border-gray-800">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-brand-500" />
                  <h2 className="text-base font-semibold">{ui.directivesSection}</h2>
                </div>

                {/* Report-Only vs Enforce Mode */}
                <div className="flex items-center gap-1.5 bg-gray-100 dark:bg-gray-900 p-1 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setForm(prev => ({ ...prev, reportOnly: true }))}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                      form.reportOnly
                        ? 'bg-white dark:bg-gray-800 text-emerald-700 dark:text-emerald-300 shadow-sm'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                    }`}
                  >
                    {ui.modeReportOnly}
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm(prev => ({ ...prev, reportOnly: false }))}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                      !form.reportOnly
                        ? 'bg-white dark:bg-gray-800 text-amber-700 dark:text-amber-300 shadow-sm'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                    }`}
                  >
                    {ui.modeEnforce}
                  </button>
                </div>
              </div>

              {/* Directive Rows */}
              <div className="space-y-4">
                {CSP_DIRECTIVE_ORDER.map(directive => {
                  const cfg = form.directives[directive]
                  const hasErr = errorFields.has(directive)
                  return (
                    <div
                      key={directive}
                      className={`p-3.5 rounded-xl border transition-colors space-y-2.5 ${
                        hasErr
                          ? 'border-red-400 dark:border-red-600 bg-red-50/40 dark:bg-red-950/20'
                          : cfg.enabled
                            ? 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950/30'
                            : 'border-gray-200/70 dark:border-gray-800/60 bg-gray-50/60 dark:bg-gray-900/30 opacity-75'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={cfg.enabled}
                            onChange={e => toggleDirectiveEnabled(directive, e.target.checked)}
                            className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                          />
                          <span className="font-mono text-sm font-semibold text-gray-900 dark:text-gray-100">
                            {directive}
                          </span>
                        </label>
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {ui.directiveHints[directive]}
                        </span>
                      </div>

                      {cfg.enabled && (
                        <>
                          <div className="flex flex-wrap gap-1.5">
                            {CSP_SOURCE_OPTIONS.map(src => {
                              const selected = cfg.sources.includes(src)
                              const isUnsafe = src === "'unsafe-inline'" || src === "'unsafe-eval'"
                              return (
                                <button
                                  key={src}
                                  type="button"
                                  onClick={() => toggleDirectiveSource(directive, src)}
                                  className={`px-2.5 py-1 rounded-md text-xs font-mono border transition-colors ${
                                    selected
                                      ? isUnsafe
                                        ? 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 border-amber-400 dark:border-amber-600 font-semibold'
                                        : 'bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 border-brand-400 dark:border-brand-600 font-semibold'
                                      : 'bg-gray-50 dark:bg-gray-900 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:border-gray-400 dark:hover:border-gray-500'
                                  }`}
                                >
                                  {src}
                                </button>
                              )
                            })}
                          </div>

                          <input
                            type="text"
                            value={cfg.customSources}
                            onChange={e => updateDirectiveCustom(directive, e.target.value)}
                            placeholder={ui.customSourcesPlaceholder}
                            className={`input w-full text-xs font-mono ${
                              hasErr ? 'border-red-400 dark:border-red-600 focus:ring-red-500' : ''
                            }`}
                          />
                        </>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Additional Security Headers Card */}
            <div className="card p-5 space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-gray-200 dark:border-gray-800">
                <Shield className="w-4 h-4 text-brand-500" />
                <h2 className="text-base font-semibold">{ui.extraHeadersSection}</h2>
              </div>

              {/* X-Content-Type-Options */}
              <div className="p-3 rounded-lg border border-gray-200 dark:border-gray-800 space-y-1">
                <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.extraHeaders.xContentTypeOptions}
                    onChange={e => {
                      setActivePreset(null)
                      setForm(prev => ({
                        ...prev,
                        extraHeaders: {
                          ...prev.extraHeaders,
                          xContentTypeOptions: e.target.checked,
                        },
                      }))
                    }}
                    className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span className="font-mono font-semibold">X-Content-Type-Options: nosniff</span>
                </label>
                <p className="text-xs text-gray-500 dark:text-gray-400 pl-6">
                  {ui.xContentTypeDesc}
                </p>
              </div>

              {/* Referrer-Policy */}
              <div className="p-3 rounded-lg border border-gray-200 dark:border-gray-800 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.extraHeaders.referrerPolicy.enabled}
                      onChange={e => {
                        setActivePreset(null)
                        setForm(prev => ({
                          ...prev,
                          extraHeaders: {
                            ...prev.extraHeaders,
                            referrerPolicy: {
                              ...prev.extraHeaders.referrerPolicy,
                              enabled: e.target.checked,
                            },
                          },
                        }))
                      }}
                      className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                    />
                    <span className="font-mono font-semibold">Referrer-Policy</span>
                  </label>
                  <select
                    disabled={!form.extraHeaders.referrerPolicy.enabled}
                    value={form.extraHeaders.referrerPolicy.value}
                    onChange={e => {
                      setActivePreset(null)
                      setForm(prev => ({
                        ...prev,
                        extraHeaders: {
                          ...prev.extraHeaders,
                          referrerPolicy: {
                            ...prev.extraHeaders.referrerPolicy,
                            value: e.target.value as ReferrerPolicyValue,
                          },
                        },
                      }))
                    }}
                    className="input text-xs font-mono py-1.5"
                  >
                    {REFERRER_POLICY_OPTIONS.map(opt => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 pl-6">
                  {ui.referrerPolicyDesc}
                </p>
              </div>

              {/* X-Frame-Options */}
              <div className="p-3 rounded-lg border border-gray-200 dark:border-gray-800 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.extraHeaders.xFrameOptions.enabled}
                      onChange={e => {
                        setActivePreset(null)
                        setForm(prev => ({
                          ...prev,
                          extraHeaders: {
                            ...prev.extraHeaders,
                            xFrameOptions: {
                              ...prev.extraHeaders.xFrameOptions,
                              enabled: e.target.checked,
                            },
                          },
                        }))
                      }}
                      className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                    />
                    <span className="font-mono font-semibold">X-Frame-Options</span>
                  </label>
                  <select
                    disabled={!form.extraHeaders.xFrameOptions.enabled}
                    value={form.extraHeaders.xFrameOptions.value}
                    onChange={e => {
                      setActivePreset(null)
                      setForm(prev => ({
                        ...prev,
                        extraHeaders: {
                          ...prev.extraHeaders,
                          xFrameOptions: {
                            ...prev.extraHeaders.xFrameOptions,
                            value: e.target.value as XFrameOptionsValue,
                          },
                        },
                      }))
                    }}
                    className="input text-xs font-mono py-1.5"
                  >
                    {X_FRAME_OPTIONS_VALUES.map(opt => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 pl-6">
                  {ui.xFrameOptionsDesc}
                </p>
              </div>

              {/* Permissions-Policy */}
              <div
                className={`p-3 rounded-lg border space-y-2 ${
                  errorFields.has('permissions-policy')
                    ? 'border-red-400 dark:border-red-600 bg-red-50/40 dark:bg-red-950/20'
                    : 'border-gray-200 dark:border-gray-800'
                }`}
              >
                <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.extraHeaders.permissionsPolicy.enabled}
                    onChange={e => {
                      setActivePreset(null)
                      setForm(prev => ({
                        ...prev,
                        extraHeaders: {
                          ...prev.extraHeaders,
                          permissionsPolicy: {
                            ...prev.extraHeaders.permissionsPolicy,
                            enabled: e.target.checked,
                          },
                        },
                      }))
                    }}
                    className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span className="font-mono font-semibold">Permissions-Policy</span>
                </label>
                <p className="text-xs text-gray-500 dark:text-gray-400 pl-6">
                  {ui.permissionsPolicyDesc}
                </p>
                {form.extraHeaders.permissionsPolicy.enabled && (
                  <input
                    type="text"
                    value={form.extraHeaders.permissionsPolicy.value}
                    onChange={e => {
                      setActivePreset(null)
                      setForm(prev => ({
                        ...prev,
                        extraHeaders: {
                          ...prev.extraHeaders,
                          permissionsPolicy: {
                            ...prev.extraHeaders.permissionsPolicy,
                            value: e.target.value,
                          },
                        },
                      }))
                    }}
                    placeholder={ui.permissionsPolicyPlaceholder}
                    className="input w-full text-xs font-mono"
                  />
                )}
              </div>

              {/* Strict-Transport-Security */}
              <div
                className={`p-3 rounded-lg border space-y-2.5 ${
                  errorFields.has('hsts')
                    ? 'border-red-400 dark:border-red-600 bg-red-50/40 dark:bg-red-950/20'
                    : 'border-gray-200 dark:border-gray-800'
                }`}
              >
                <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.extraHeaders.hsts.enabled}
                    onChange={e => {
                      setActivePreset(null)
                      setForm(prev => ({
                        ...prev,
                        extraHeaders: {
                          ...prev.extraHeaders,
                          hsts: {
                            ...prev.extraHeaders.hsts,
                            enabled: e.target.checked,
                          },
                        },
                      }))
                    }}
                    className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span className="font-mono font-semibold">Strict-Transport-Security (HSTS)</span>
                </label>
                <p className="text-xs text-gray-500 dark:text-gray-400 pl-6">{ui.hstsDesc}</p>
                {form.extraHeaders.hsts.enabled && (
                  <div className="pl-6 flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2">
                      <label className="text-xs text-gray-600 dark:text-gray-300">
                        {ui.hstsMaxAgeLabel}
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={form.extraHeaders.hsts.maxAge}
                        onChange={e => {
                          setActivePreset(null)
                          setForm(prev => ({
                            ...prev,
                            extraHeaders: {
                              ...prev.extraHeaders,
                              hsts: {
                                ...prev.extraHeaders.hsts,
                                maxAge: e.target.value,
                              },
                            },
                          }))
                        }}
                        className="input w-32 text-xs font-mono py-1.5"
                      />
                    </div>
                    <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.extraHeaders.hsts.includeSubDomains}
                        onChange={e => {
                          setActivePreset(null)
                          setForm(prev => ({
                            ...prev,
                            extraHeaders: {
                              ...prev.extraHeaders,
                              hsts: {
                                ...prev.extraHeaders.hsts,
                                includeSubDomains: e.target.checked,
                              },
                            },
                          }))
                        }}
                        className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                      />
                      <span className="font-mono">{ui.hstsIncludeSubDomains}</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.extraHeaders.hsts.preload}
                        onChange={e => {
                          setActivePreset(null)
                          setForm(prev => ({
                            ...prev,
                            extraHeaders: {
                              ...prev.extraHeaders,
                              hsts: {
                                ...prev.extraHeaders.hsts,
                                preload: e.target.checked,
                              },
                            },
                          }))
                        }}
                        className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                      />
                      <span className="font-mono">{ui.hstsPreload}</span>
                    </label>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Output Column */}
          <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-20">
            <div className="card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-200 dark:border-gray-800">
                <h2 className="text-base font-semibold">{ui.outputTitle}</h2>
                {result.valid && result.output && (
                  <CopyButton text={result.output} label={ui.copyOutput} />
                )}
              </div>

              {/* Output Format Selector */}
              <div className="grid grid-cols-2 gap-1.5 bg-gray-100 dark:bg-gray-900 p-1 rounded-lg">
                {OUTPUT_FORMATS.map(fmt => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setForm(prev => ({ ...prev, outputFormat: fmt }))}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                      form.outputFormat === fmt
                        ? 'bg-white dark:bg-gray-800 text-brand-600 dark:text-brand-400 shadow-sm'
                        : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                    }`}
                  >
                    {ui.formatLabels[fmt]}
                  </button>
                ))}
              </div>

              {/* Stats Row */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-lg bg-gray-50 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-800">
                  <div className="text-[11px] text-gray-500 dark:text-gray-400">
                    {ui.statDirectives}
                  </div>
                  <div className="text-sm font-semibold font-mono mt-0.5">
                    {result.stats.activeDirectives}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-gray-50 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-800">
                  <div className="text-[11px] text-gray-500 dark:text-gray-400">
                    {ui.statHeaders}
                  </div>
                  <div className="text-sm font-semibold font-mono mt-0.5">
                    {result.stats.totalHeaders}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-gray-50 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-800">
                  <div className="text-[11px] text-gray-500 dark:text-gray-400">{ui.statMode}</div>
                  <div
                    className={`text-sm font-semibold mt-0.5 ${
                      result.stats.activeDirectives === 0
                        ? 'text-gray-400'
                        : form.reportOnly
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {result.stats.activeDirectives === 0
                      ? ui.statModeNone
                      : form.reportOnly
                        ? ui.statModeReportOnly
                        : ui.statModeEnforce}
                  </div>
                </div>
              </div>

              {/* Validation Errors */}
              {!result.valid && (
                <div className="rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-red-700 dark:text-red-300">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{ui.errorTitle}</span>
                  </div>
                  <ul className="list-disc pl-5 space-y-1 text-xs text-red-700 dark:text-red-300 font-mono">
                    {result.errors.map((err, idx) => (
                      <li key={`${err.field}-${err.code}-${idx}`}>
                        {formatErrorLine(err, ui.errorMessages)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Generated Code Block */}
              {result.valid && (
                <>
                  <pre className="p-4 rounded-xl bg-gray-950 text-gray-100 text-xs font-mono overflow-x-auto leading-relaxed whitespace-pre-wrap break-all border border-gray-800">
                    {result.output}
                  </pre>

                  <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{ui.readyHint}</span>
                  </div>
                </>
              )}

              {/* Warnings */}
              {result.warnings.length > 0 && (
                <div className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/25 p-3.5 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>{ui.warningTitle}</span>
                  </div>
                  <ul className="list-disc pl-4 space-y-1 text-xs text-amber-800 dark:text-amber-300/90 leading-relaxed">
                    {result.warnings.map(code => (
                      <li key={code}>{ui.warningMessages[code]}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Header Breakdown Table */}
            {result.valid && result.headers.length > 0 && (
              <div className="card p-5 space-y-3">
                <h3 className="text-sm font-semibold">{ui.breakdownTitle}</h3>
                <div className="space-y-2">
                  {result.headers.map(h => (
                    <div
                      key={h.name}
                      className="p-2.5 rounded-lg bg-gray-50 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-800 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-brand-700 dark:text-brand-400">
                          {h.name}
                        </span>
                        <CopyButton text={`${h.name}: ${h.value}`} />
                      </div>
                      <p className="font-mono text-[11px] text-gray-600 dark:text-gray-300 break-all leading-relaxed">
                        {h.value}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Preset Relaxation Comparison Card */}
            <div className="card p-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Info className="w-4 h-4 text-brand-500" />
                <h3>{ui.presetComparisonTitle}</h3>
              </div>
              <div className="space-y-2.5 text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                {PRESET_IDS.map(id => (
                  <div
                    key={id}
                    className="p-2.5 rounded-lg bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-800"
                  >
                    <div className="font-semibold text-gray-800 dark:text-gray-100 mb-0.5">
                      {ui.presetNames[id]}
                    </div>
                    <p>{ui.presetRelaxations[id]}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
