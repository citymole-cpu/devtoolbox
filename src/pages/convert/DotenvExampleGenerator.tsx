import { useCallback, useMemo, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileCode2,
  Info,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  DEFAULT_DOTENV_OPTIONS,
  DOTENV_PRESETS,
  generateDotenvExample,
  type DotenvErrorCode,
  type DotenvOptions,
  type DotenvReplacementMode,
  type SecretReason,
} from '../../lib/dotenvExampleGenerator'

function getUiCopy(language: Language) {
  if (language === 'en-US') {
    return {
      presetsLabel: 'Presets',
      presetNames: {
        'fullstack-app': 'Full-stack App (Typed)',
        'docker-export': 'Shell Export (Placeholder)',
        'minimal-empty': 'Minimal Service (Empty)',
      } as Record<string, string>,
      reset: 'Reset',
      clear: 'Clear',
      optionsTitle: 'Sanitization Options',
      modeLabel: 'Value Replacement Mode',
      modes: {
        empty: {
          title: 'Clear to Empty',
          desc: 'Emit KEY= for all variables',
        },
        placeholder: {
          title: 'Placeholder',
          desc: 'Use your_<key>_here (secrets always cleared)',
        },
        typed: {
          title: 'Typed Examples',
          desc: 'Keep numbers/booleans & URL host (strip credentials)',
        },
      } as Record<DotenvReplacementMode, { title: string; desc: string }>,
      preserveInlineComments: 'Keep inline comments (# ...)',
      preserveExportPrefix: 'Keep export prefix',
      preserveQuotes: 'Keep quotes on non-empty values',
      inputTitle: '.env Input',
      inputPlaceholder:
        'Paste your .env content here (runs 100% locally in your browser, never uploaded)...',
      outputTitle: '.env.example Output',
      copyOutput: 'Copy',
      downloadOutput: 'Download .env.example',
      statEntries: 'Variables',
      statComments: 'Comments / Blanks',
      statCleared: 'Secrets Cleared',
      statTyped: 'Typed Kept',
      statErrors: 'Invalid Lines',
      localOnlyBadge: '100% Local · Zero Upload',
      clearedSecretsTitle: 'Cleared / Redacted Secret Keys',
      clearedSecretsHint:
        'The following keys were detected as suspected secrets or URLs containing credentials and were forcibly sanitized:',
      linePrefix: 'Line',
      secretReasons: {
        'known-prefix': 'Known secret prefix',
        'high-entropy': 'Long random / high-entropy string',
        'sensitive-key': 'Sensitive key name',
        'url-credentials': 'URL credentials stripped',
      } as Record<SecretReason, string>,
      errorTitle: 'Invalid .env lines detected (not silently discarded)',
      errorHint: 'Fix or comment out the following lines to generate .env.example:',
      errorMessages: {
        MISSING_EQUALS: 'Missing "=" separator (non-comment line)',
        INVALID_KEY: 'Invalid environment variable key name',
        UNCLOSED_QUOTE: 'Unclosed quote or unexpected trailing characters after quote',
      } as Record<DotenvErrorCode, string>,
      readyHint: 'Safe to commit as .env.example.',
      emptyHint: 'Paste .env content on the left or pick a preset above.',
      rulesTitle: 'Sanitization & Typed Mode Rules',
      rulesItems: [
        'Comments (# ...) and blank lines are preserved verbatim; supports export prefix, quoted values (\' / " / `), and values containing = or #.',
        'Suspected secrets (known prefixes like sk-, sk_live_, ghp_, AKIA, AIza, xoxb-, JWT, PEM; long high-entropy/hex strings; sensitive key names such as *_SECRET, *_TOKEN, *_PASSWORD, *_API_KEY) are ALWAYS cleared to empty regardless of mode and listed above.',
        'Typed Examples mode: numbers (e.g. 3000) and booleans (true/false) are preserved; URLs keep scheme, host, port, path, and safe query params while stripping user:pass@ credentials and sensitive query params (token/password/key/secret); emails become user@example.com; other strings become your_<key>_here.',
        'Invalid lines (missing = on non-comment lines, invalid key names, or unclosed quotes) are reported with exact line numbers instead of being silently dropped.',
      ],
    }
  }

  if (language === 'ja-JP') {
    return {
      presetsLabel: 'サンプル',
      presetNames: {
        'fullstack-app': 'フルスタック（型別保持）',
        'docker-export': 'export 付き（プレースホルダー）',
        'minimal-empty': '最小構成（空値）',
      } as Record<string, string>,
      reset: 'リセット',
      clear: 'クリア',
      optionsTitle: 'マスク・変換オプション',
      modeLabel: '値の置換モード',
      modes: {
        empty: {
          title: '空値にする',
          desc: 'すべての変数を KEY= に置換',
        },
        placeholder: {
          title: 'プレースホルダー',
          desc: 'your_<key>_here に置換（機密値は強制クリア）',
        },
        typed: {
          title: '型別サンプル保持',
          desc: '数値・真偽値と URL 構造を保持（認証情報は削除）',
        },
      } as Record<DotenvReplacementMode, { title: string; desc: string }>,
      preserveInlineComments: '行末コメント（# ...）を保持',
      preserveExportPrefix: 'export 接頭辞を保持',
      preserveQuotes: '非空値の引用符を保持',
      inputTitle: '.env 入力',
      inputPlaceholder:
        '.env の内容を貼り付けてください（ブラウザ内で完結し、サーバーへ送信されません）...',
      outputTitle: '.env.example 出力',
      copyOutput: 'コピー',
      downloadOutput: '.env.example を保存',
      statEntries: '変数数',
      statComments: 'コメント / 空行',
      statCleared: 'クリア済み機密キー',
      statTyped: '型別保持',
      statErrors: '不正行',
      localOnlyBadge: 'ローカル完結・送信なし',
      clearedSecretsTitle: '機密値としてクリア・マスクされたキー一覧',
      clearedSecretsHint:
        '以下のキーはシークレットまたは認証情報付き URL と判定され、安全のためクリアまたは認証情報を除去しました：',
      linePrefix: '行',
      secretReasons: {
        'known-prefix': '既知のシークレット接頭辞',
        'high-entropy': '高エントロピー・長ランダム文字列',
        'sensitive-key': '機密キー名',
        'url-credentials': 'URL 内の認証情報を除去',
      } as Record<SecretReason, string>,
      errorTitle: '不正な行が検出されました（自動破棄しません）',
      errorHint: '以下の行を修正またはコメントアウトすると .env.example を生成できます：',
      errorMessages: {
        MISSING_EQUALS: 'コメント行ではないのに "=" が含まれていません',
        INVALID_KEY: '環境変数キー名が不正です',
        UNCLOSED_QUOTE: '引用符が閉じられていないか、閉じ引用符の後に不正な文字があります',
      } as Record<DotenvErrorCode, string>,
      readyHint: '.env.example としてリポジトリに安全にコミットできます。',
      emptyHint: '左側に .env を貼り付けるか、上のサンプルを選択してください。',
      rulesTitle: '変換・型別保持ルール',
      rulesItems: [
        'コメント行（# ...）と空行はそのまま保持します。export 接頭辞、引用符（\' / " / `）、値の中の = や # に対応しています。',
        '機密値と疑われる値（sk- / ghp_ / AKIA / AIza / xoxb- / JWT / PEM 等の接頭辞、高エントロピー長ランダム文字列、*_SECRET / *_TOKEN / *_PASSWORD / *_API_KEY 等のキー名）はモードに関係なく強制的に空にし、上記一覧に警告表示します。',
        '型別サンプル保持モード：数値（例: 3000）と真偽値（true/false）はそのまま保持。URL はスキーム・ホスト・ポート・パスと安全なクエリを残し、user:pass@ 認証部と機密クエリ値（token/password/key 等）を除去。メールアドレスは user@example.com に置換。その他は your_<key>_here に置換します。',
        '不正行（= がない非コメント行、不正なキー名、閉じられていない引用符）は黙って捨てず、行番号付きで明示します。',
      ],
    }
  }

  return {
    presetsLabel: '快捷示例',
    presetNames: {
      'fullstack-app': '全栈应用（按类型保留）',
      'docker-export': 'Shell export（占位符）',
      'minimal-empty': '极简服务（值清空）',
    } as Record<string, string>,
    reset: '重置',
    clear: '清空',
    optionsTitle: '脱敏与格式选项',
    modeLabel: '值替换方式',
    modes: {
      empty: {
        title: '替换为空',
        desc: '所有变量统一输出 KEY=',
      },
      placeholder: {
        title: '占位符',
        desc: '替换为 your_<key>_here（疑似密钥强制清空）',
      },
      typed: {
        title: '按类型保留示例',
        desc: '保留数字/布尔与 URL 域名结构（清空凭据段）',
      },
    } as Record<DotenvReplacementMode, { title: string; desc: string }>,
    preserveInlineComments: '保留行尾注释（# ...）',
    preserveExportPrefix: '保留 export 前缀',
    preserveQuotes: '非空值保留原引号风格',
    inputTitle: '.env 原文输入',
    inputPlaceholder: '粘贴 .env 文件内容（纯浏览器本地处理，绝不上传服务器）...',
    outputTitle: '.env.example 输出结果',
    copyOutput: '复制结果',
    downloadOutput: '下载 .env.example',
    statEntries: '变量数',
    statComments: '注释 / 空行',
    statCleared: '已清空密钥',
    statTyped: '按类型保留',
    statErrors: '非法行',
    localOnlyBadge: '纯本地运行 · 零上传',
    clearedSecretsTitle: '已清空 / 脱敏的疑似密钥键名清单',
    clearedSecretsHint:
      '以下键名检测到疑似密钥或含凭据的 URL，已强制清空值或剔除凭据段，提交前请再次确认：',
    linePrefix: '第',
    secretReasons: {
      'known-prefix': '命中常见密钥前缀',
      'high-entropy': '高熵长随机串',
      'sensitive-key': '敏感键名',
      'url-credentials': '已清空 URL 凭据段',
    } as Record<SecretReason, string>,
    errorTitle: '检测到非法行（已阻止静默丢弃）',
    errorHint: '请修正或注释以下行后再生成 .env.example：',
    errorMessages: {
      MISSING_EQUALS: '非注释行缺少 "=" 分隔符',
      INVALID_KEY: '环境变量键名不合法',
      UNCLOSED_QUOTE: '引号未闭合或闭合引号后存在非注释字符',
    } as Record<DotenvErrorCode, string>,
    readyHint: '已脱敏完成，可安全提交为 .env.example。',
    emptyHint: '在左侧粘贴 .env 内容，或点击上方快捷示例体验。',
    rulesTitle: '解析与脱敏口径说明',
    rulesItems: [
      '逐行解析 KEY=VALUE：完整支持 export 前缀、单引号/双引号/反引号包裹值、值中包含 = 与 #（如颜色值 #3b82f6 或查询串），注释行（# ...）与空行原样保留。',
      '疑似密钥强制清空：命中常见密钥前缀（sk-、sk_live_、ghp_、AKIA、AIza、xoxb-、JWT、PEM 私钥等）、高熵长随机串/32位以上十六进制串，或敏感键名（*_SECRET、*_TOKEN、*_PASSWORD、*_API_KEY 等）的值，无论选择哪种模式均强制清空并在上方列出提醒清单。',
      '按类型保留示例口径：纯数字（如 3000）与布尔值（true/false）原样保留；URL 保留协议、域名、端口、路径与普通查询参数，但强制清空 user:pass@ 凭据段及敏感查询参数值（password/token/secret/key 等）；邮箱统一脱敏为 user@example.com；其他普通字符串替换为 your_<key>_here。',
      '非法行校验：无 = 且非注释的行、非法键名、未闭合引号均会明确提示并指出具体行号，绝不静默丢弃。',
    ],
  }
}

export default function DotenvExampleGenerator() {
  const { language } = useI18n()
  const copy = useMemo(() => getUiCopy(language), [language])

  const [input, setInput] = useState<string>(DOTENV_PRESETS[0].content)
  const [options, setOptions] = useState<DotenvOptions>(DEFAULT_DOTENV_OPTIONS)

  const result = useMemo(() => generateDotenvExample(input, options), [input, options])

  const handleSelectPreset = useCallback((presetId: string) => {
    const preset = DOTENV_PRESETS.find(item => item.id === presetId)
    if (!preset) return
    setInput(preset.content)
    setOptions(prev => ({ ...prev, mode: preset.mode }))
  }, [])

  const handleReset = useCallback(() => {
    setInput(DOTENV_PRESETS[0].content)
    setOptions(DEFAULT_DOTENV_OPTIONS)
  }, [])

  const handleClear = useCallback(() => {
    setInput('')
  }, [])

  const handleDownload = useCallback(() => {
    if (!result.ok || !result.output) return
    const blob = new Blob([result.output], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = '.env.example'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }, [result.ok, result.output])

  const formatLineLabel = (line: number) =>
    language === 'zh-CN' ? `${copy.linePrefix} ${line} 行` : `${copy.linePrefix} ${line}`

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Presets & Actions Bar */}
        <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-brand-500" />
              {copy.presetsLabel}:
            </span>
            {DOTENV_PRESETS.map(preset => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset.id)}
                className="btn-ghost btn-sm text-xs border border-gray-200 dark:border-gray-700"
              >
                {copy.presetNames[preset.id] ?? preset.id}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              <ShieldCheck className="w-3.5 h-3.5" />
              {copy.localOnlyBadge}
            </span>
            <button
              type="button"
              onClick={handleReset}
              className="btn-ghost btn-sm inline-flex items-center gap-1.5 text-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {copy.reset}
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="btn-ghost btn-sm inline-flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {copy.clear}
            </button>
          </div>
        </div>

        {/* Options Card */}
        <div className="card p-4 flex flex-col gap-4">
          <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
            {copy.optionsTitle}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {(['empty', 'placeholder', 'typed'] as DotenvReplacementMode[]).map(mode => {
              const active = options.mode === mode
              const info = copy.modes[mode]
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setOptions(prev => ({ ...prev, mode }))}
                  className={`text-left p-3 rounded-lg border transition-all ${
                    active
                      ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/30 ring-1 ring-brand-500'
                      : 'border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700 bg-white dark:bg-gray-900/50'
                  }`}
                >
                  <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {info.title}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {info.desc}
                  </div>
                </button>
              )
            })}
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-sm text-gray-700 dark:text-gray-300">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={options.preserveInlineComments}
                onChange={e =>
                  setOptions(prev => ({ ...prev, preserveInlineComments: e.target.checked }))
                }
                className="rounded border-gray-300 dark:border-gray-700 text-brand-600 focus:ring-brand-500"
              />
              <span>{copy.preserveInlineComments}</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={options.preserveExportPrefix}
                onChange={e =>
                  setOptions(prev => ({ ...prev, preserveExportPrefix: e.target.checked }))
                }
                className="rounded border-gray-300 dark:border-gray-700 text-brand-600 focus:ring-brand-500"
              />
              <span>{copy.preserveExportPrefix}</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={options.preserveQuotes}
                onChange={e =>
                  setOptions(prev => ({ ...prev, preserveQuotes: e.target.checked }))
                }
                className="rounded border-gray-300 dark:border-gray-700 text-brand-600 focus:ring-brand-500"
              />
              <span>{copy.preserveQuotes}</span>
            </label>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="card p-3">
            <div className="text-xs text-gray-500 dark:text-gray-400">{copy.statEntries}</div>
            <div className="text-lg font-bold font-mono text-gray-900 dark:text-gray-100 mt-0.5">
              {result.stats.entryCount}
            </div>
          </div>
          <div className="card p-3">
            <div className="text-xs text-gray-500 dark:text-gray-400">{copy.statComments}</div>
            <div className="text-lg font-bold font-mono text-gray-900 dark:text-gray-100 mt-0.5">
              {result.stats.commentCount + result.stats.blankCount}
            </div>
          </div>
          <div className="card p-3">
            <div className="text-xs text-gray-500 dark:text-gray-400">{copy.statCleared}</div>
            <div className="text-lg font-bold font-mono text-amber-600 dark:text-amber-400 mt-0.5">
              {result.stats.clearedSecretCount}
            </div>
          </div>
          <div className="card p-3">
            <div className="text-xs text-gray-500 dark:text-gray-400">{copy.statTyped}</div>
            <div className="text-lg font-bold font-mono text-brand-600 dark:text-brand-400 mt-0.5">
              {result.stats.preservedTypedCount}
            </div>
          </div>
          <div className="card p-3 col-span-2 sm:col-span-1">
            <div className="text-xs text-gray-500 dark:text-gray-400">{copy.statErrors}</div>
            <div
              className={`text-lg font-bold font-mono mt-0.5 ${
                result.stats.errorCount > 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {result.stats.errorCount}
            </div>
          </div>
        </div>

        {/* Invalid Lines Alert */}
        {result.errors.length > 0 && (
          <div className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 p-4 flex flex-col gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-rose-700 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{copy.errorTitle}</span>
            </div>
            <p className="text-xs text-rose-600 dark:text-rose-400">{copy.errorHint}</p>
            <ul className="space-y-1.5 mt-1">
              {result.errors.map(err => (
                <li
                  key={`${err.line}-${err.code}`}
                  className="text-xs font-mono bg-white/80 dark:bg-gray-900/70 border border-rose-200 dark:border-rose-900 rounded-lg px-3 py-2 flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3"
                >
                  <span className="font-semibold text-rose-700 dark:text-rose-300 whitespace-nowrap">
                    {formatLineLabel(err.line)}
                  </span>
                  <span className="text-rose-600 dark:text-rose-400">
                    {copy.errorMessages[err.code]}
                  </span>
                  <code className="text-gray-700 dark:text-gray-300 truncate bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded">
                    {err.raw}
                  </code>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Cleared Secrets Reminder List */}
        {result.clearedSecrets.length > 0 && (
          <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4 flex flex-col gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-800 dark:text-amber-300">
              <ShieldAlert className="w-4 h-4 flex-shrink-0" />
              <span>
                {copy.clearedSecretsTitle} ({result.clearedSecrets.length})
              </span>
            </div>
            <p className="text-xs text-amber-700 dark:text-amber-400">{copy.clearedSecretsHint}</p>
            <div className="flex flex-wrap gap-2 mt-1">
              {result.clearedSecrets.map(item => (
                <div
                  key={`${item.line}-${item.key}`}
                  className="inline-flex items-center gap-1.5 text-xs bg-white/90 dark:bg-gray-900/70 border border-amber-200 dark:border-amber-800 rounded-lg px-2.5 py-1.5"
                >
                  <code className="font-mono font-semibold text-amber-900 dark:text-amber-200">
                    {item.key}
                  </code>
                  <span className="text-gray-400">·</span>
                  <span className="text-gray-600 dark:text-gray-400">
                    {formatLineLabel(item.line)}
                  </span>
                  <span className="text-gray-400">·</span>
                  <span className="text-amber-700 dark:text-amber-300">
                    {copy.secretReasons[item.reason]}
                    {item.prefixMatched ? ` (${item.prefixMatched})` : ''}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Dual Editor */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Input Panel */}
          <div className="card p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                <FileCode2 className="w-4 h-4 text-brand-500" />
                <span>{copy.inputTitle}</span>
              </div>
              <span className="text-xs font-mono text-gray-400">
                {result.stats.totalLines} L
              </span>
            </div>
            <textarea
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder={copy.inputPlaceholder}
              spellCheck={false}
              className="w-full min-h-[360px] font-mono text-xs sm:text-sm leading-relaxed p-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500 resize-y"
            />
          </div>

          {/* Output Panel */}
          <div className="card p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <span>{copy.outputTitle}</span>
              </div>
              <div className="flex items-center gap-2">
                <CopyButton text={result.output} label={copy.copyOutput} />
                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={!result.ok || !result.output}
                  className="btn-primary btn-sm inline-flex items-center gap-1.5 text-xs disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{copy.downloadOutput}</span>
                </button>
              </div>
            </div>
            <textarea
              value={result.output}
              readOnly
              placeholder={result.errors.length > 0 ? copy.errorHint : copy.emptyHint}
              spellCheck={false}
              className="w-full min-h-[360px] font-mono text-xs sm:text-sm leading-relaxed p-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 focus:outline-none resize-y"
            />
            {result.ok && result.output && (
              <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{copy.readyHint}</span>
              </div>
            )}
          </div>
        </div>

        {/* Rules & Explanation Card */}
        <div className="card p-4 flex flex-col gap-2.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
            <Info className="w-4 h-4 text-brand-500" />
            <span>{copy.rulesTitle}</span>
          </div>
          <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-gray-600 dark:text-gray-400">
            {copy.rulesItems.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </ToolPage>
  )
}
