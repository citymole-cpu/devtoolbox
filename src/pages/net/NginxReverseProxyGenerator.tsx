import { useCallback, useMemo, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileCode2,
  Info,
  RotateCcw,
  Server,
  Shield,
  Sparkles,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  DEFAULT_NGINX_INPUT,
  NGINX_PRESETS,
  generateNginxReverseProxyConfig,
  type NginxErrorCode,
  type NginxFieldName,
  type NginxReverseProxyInput,
} from '../../lib/nginxReverseProxyGenerator'

function getUiCopy(language: Language) {
  if (language === 'en-US') {
    return {
      presetsLabel: 'Presets',
      presetNames: {
        'node-http': 'Node / Go HTTP (Port 80)',
        'https-websocket': 'HTTPS + Redirect + WebSocket',
        'spa-api-unix': 'SPA Static + /api/ Unix Socket',
      } as Record<string, string>,
      reset: 'Reset',
      formTitle: 'Server Configuration',
      basicSection: 'Domain & Listen Ports',
      serverNameLabel: 'server_name',
      serverNamePlaceholder: 'example.com',
      serverNameHint: 'Single domain, wildcard (*.example.com), IPv4, or _. No spaces or semicolons.',
      enableHttpLabel: 'Enable HTTP',
      httpPortLabel: 'HTTP Port',
      enableHttpsLabel: 'Enable HTTPS (SSL / HTTP2)',
      httpsPortLabel: 'HTTPS Port',
      redirectLabel: 'Redirect HTTP → HTTPS (301)',
      sslCertLabel: 'ssl_certificate (placeholder path)',
      sslKeyLabel: 'ssl_certificate_key (placeholder path)',
      upstreamSection: 'Upstream & Location',
      upstreamLabel: 'Upstream Address (host:port or unix socket)',
      upstreamPlaceholder: '127.0.0.1:3000 or unix:/run/app.sock',
      locationLabel: 'location Path',
      locationPlaceholder: '/ or /api/',
      staticRootLabel: 'Static Files Root (optional)',
      staticRootPlaceholder: '/var/www/example.com/dist (leave empty to omit)',
      optionsSection: 'Proxy Features & Limits',
      websocketLabel: 'WebSocket Support (Upgrade / Connection)',
      realIpLabel: 'Real IP Headers (X-Real-IP / X-Forwarded-For / X-Forwarded-Proto)',
      gzipLabel: 'Enable Gzip Compression',
      bodySizeLabel: 'client_max_body_size',
      bodySizePlaceholder: '10m',
      connectTimeoutLabel: 'proxy_connect_timeout (s)',
      sendTimeoutLabel: 'proxy_send_timeout (s)',
      readTimeoutLabel: 'proxy_read_timeout (s)',
      outputTitle: 'Generated Nginx server Block',
      copyOutput: 'Copy',
      downloadOutput: 'Download .conf',
      localOnlyBadge: '100% Local · Snippet Only',
      statBlocks: 'Server Blocks',
      statPorts: 'Listen Ports',
      statUpstream: 'Upstream',
      statErrors: 'Validation Errors',
      errorTitle: 'Invalid input detected — no partial configuration generated',
      errorHint: 'Fix the fields below to generate a valid Nginx server snippet:',
      readyHint: 'Run nginx -t before reloading Nginx to verify syntax in your target environment.',
      disclaimerTitle: 'Notice: Configuration Snippet Only',
      disclaimerItems: [
        'This tool generates a standalone Nginx server { ... } configuration snippet for reference and local editing — it does not deploy or guarantee production readiness out of the box.',
        'You must prepare your own DNS records, valid TLS/SSL certificates (e.g., Let’s Encrypt / Certbot), firewall rules, and upstream process before enabling this config.',
        'Always validate with `nginx -t` and review security headers, rate limits, and logging according to your server environment before reloading.',
      ],
      errorMessages: {
        SERVER_NAME_EMPTY: 'server_name cannot be empty (e.g. example.com or _)',
        SERVER_NAME_CONTAINS_SPACE: 'server_name cannot contain spaces or newlines',
        SERVER_NAME_CONTAINS_SEMICOLON: 'server_name cannot contain semicolons ";"',
        SERVER_NAME_INVALID: 'Invalid server_name format (use domain, *.example.com, IPv4, or _)',
        NO_LISTEN_PORT_ENABLED: 'Enable at least one of HTTP or HTTPS listen ports',
        HTTP_PORT_OUT_OF_RANGE: 'HTTP port must be an integer between 1 and 65535',
        HTTPS_PORT_OUT_OF_RANGE: 'HTTPS port must be an integer between 1 and 65535',
        DUPLICATE_LISTEN_PORTS: 'HTTP and HTTPS listen ports cannot be the same',
        SSL_CERT_PATH_INVALID: 'ssl_certificate must be an absolute path starting with / without spaces or semicolons',
        SSL_KEY_PATH_INVALID: 'ssl_certificate_key must be an absolute path starting with / without spaces or semicolons',
        UPSTREAM_EMPTY: 'Upstream address cannot be empty (e.g. 127.0.0.1:3000 or unix:/run/app.sock)',
        UPSTREAM_INVALID: 'Invalid upstream format (use host:port, http(s)://host:port, or unix:/path.sock)',
        UPSTREAM_PORT_OUT_OF_RANGE: 'Upstream port must be an integer between 1 and 65535',
        LOCATION_EMPTY: 'location path cannot be empty (e.g. / or /api/)',
        LOCATION_MUST_START_WITH_SLASH: 'location path must start with "/"',
        LOCATION_INVALID: 'location path cannot contain spaces, semicolons, or braces',
        CLIENT_MAX_BODY_SIZE_INVALID: 'Invalid client_max_body_size (e.g. 10m, 50M, 1g, 512k, or 0)',
        PROXY_TIMEOUT_INVALID: 'Proxy timeout must be an integer between 1 and 86400 seconds',
        STATIC_ROOT_MUST_START_WITH_SLASH: 'Static root directory must start with "/"',
        STATIC_ROOT_INVALID: 'Static root directory cannot contain spaces, semicolons, or braces',
      } as Record<NginxErrorCode, string>,
    }
  }

  if (language === 'ja-JP') {
    return {
      presetsLabel: 'プリセット',
      presetNames: {
        'node-http': 'Node / Go HTTP（80番ポート）',
        'https-websocket': 'HTTPS + リダイレクト + WebSocket',
        'spa-api-unix': 'SPA 静的配信 + /api/ Unix Socket',
      } as Record<string, string>,
      reset: 'リセット',
      formTitle: 'サーバー設定フォーム',
      basicSection: 'ドメインと待ち受けポート',
      serverNameLabel: 'server_name',
      serverNamePlaceholder: 'example.com',
      serverNameHint: 'ドメイン、ワイルドカード（*.example.com）、IPv4 または _。空白・セミコロン不可。',
      enableHttpLabel: 'HTTP を有効化',
      httpPortLabel: 'HTTP ポート',
      enableHttpsLabel: 'HTTPS（SSL / HTTP2）を有効化',
      httpsPortLabel: 'HTTPS ポート',
      redirectLabel: 'HTTP → HTTPS へ 301 リダイレクト',
      sslCertLabel: 'ssl_certificate（証明書パス仮置き）',
      sslKeyLabel: 'ssl_certificate_key（秘密鍵パス仮置き）',
      upstreamSection: 'アップストリームと location',
      upstreamLabel: 'アップストリーム（host:port または unix socket）',
      upstreamPlaceholder: '127.0.0.1:3000 または unix:/run/app.sock',
      locationLabel: 'location パス',
      locationPlaceholder: '/ または /api/',
      staticRootLabel: '静的ファイルルート（任意）',
      staticRootPlaceholder: '/var/www/example.com/dist（空欄で省略）',
      optionsSection: 'プロキシ機能・制限',
      websocketLabel: 'WebSocket 対応（Upgrade / Connection）',
      realIpLabel: '実 IP ヘッダー（X-Real-IP / X-Forwarded-For / X-Forwarded-Proto）',
      gzipLabel: 'Gzip 圧縮を有効化',
      bodySizeLabel: 'client_max_body_size',
      bodySizePlaceholder: '10m',
      connectTimeoutLabel: 'proxy_connect_timeout（秒）',
      sendTimeoutLabel: 'proxy_send_timeout（秒）',
      readTimeoutLabel: 'proxy_read_timeout（秒）',
      outputTitle: '生成された Nginx server ブロック',
      copyOutput: 'コピー',
      downloadOutput: '.conf を保存',
      localOnlyBadge: 'ローカル完結・設定スニペット',
      statBlocks: 'server ブロック数',
      statPorts: '待ち受けポート',
      statUpstream: 'アップストリーム',
      statErrors: '入力エラー',
      errorTitle: '不正な入力が検出されたため設定を生成していません',
      errorHint: '以下の項目を修正すると Nginx 設定スニペットが生成されます：',
      readyHint: '適用前に必ず `nginx -t` で構文チェックを行ってください。',
      disclaimerTitle: 'ご注意：設定スニペットの生成ツールです',
      disclaimerItems: [
        '本ツールが出力するのは参考用の Nginx server ブロック設定スニペットであり、そのまま本番公開できることを保証するものではありません。',
        'ドメインの DNS 設定、SSL/TLS 証明書（Let’s Encrypt 等）、ファイアウォール設定、バックエンド起動は利用者側で別途ご用意ください。',
        '本番反映前に必ず `nginx -t` で構文検証を行い、環境に合わせてセキュリティヘッダーやログ設定を調整してください。',
      ],
      errorMessages: {
        SERVER_NAME_EMPTY: 'server_name を入力してください（例：example.com または _）',
        SERVER_NAME_CONTAINS_SPACE: 'server_name に空白や改行を含めることはできません',
        SERVER_NAME_CONTAINS_SEMICOLON: 'server_name にセミコロン ";" を含めることはできません',
        SERVER_NAME_INVALID: 'server_name の形式が不正です（ドメイン、*.example.com、IPv4 または _）',
        NO_LISTEN_PORT_ENABLED: 'HTTP または HTTPS のいずれか一方以上を有効にしてください',
        HTTP_PORT_OUT_OF_RANGE: 'HTTP ポートは 1〜65535 の整数で指定してください',
        HTTPS_PORT_OUT_OF_RANGE: 'HTTPS ポートは 1〜65535 の整数で指定してください',
        DUPLICATE_LISTEN_PORTS: 'HTTP と HTTPS に同じポート番号は指定できません',
        SSL_CERT_PATH_INVALID: 'ssl_certificate は / で始まる絶対パスを指定してください（空白・セミコロン不可）',
        SSL_KEY_PATH_INVALID: 'ssl_certificate_key は / で始まる絶対パスを指定してください（空白・セミコロン不可）',
        UPSTREAM_EMPTY: 'アップストリームを入力してください（例：127.0.0.1:3000 または unix:/run/app.sock）',
        UPSTREAM_INVALID: 'アップストリームの形式が不正です（host:port、http(s)://host:port、unix:/path.sock）',
        UPSTREAM_PORT_OUT_OF_RANGE: 'アップストリームのポートは 1〜65535 の整数で指定してください',
        LOCATION_EMPTY: 'location パスを入力してください（例：/ または /api/）',
        LOCATION_MUST_START_WITH_SLASH: 'location パスは "/" で始める必要があります',
        LOCATION_INVALID: 'location パスに空白・セミコロン・波括弧を含めることはできません',
        CLIENT_MAX_BODY_SIZE_INVALID: 'client_max_body_size の形式が不正です（例：10m、50M、1g、512k、0）',
        PROXY_TIMEOUT_INVALID: 'プロキシタイムアウトは 1〜86400 の整数（秒）で指定してください',
        STATIC_ROOT_MUST_START_WITH_SLASH: '静的ファイルルートは "/" で始める必要があります',
        STATIC_ROOT_INVALID: '静的ファイルルートに空白・セミコロン・波括弧を含めることはできません',
      } as Record<NginxErrorCode, string>,
    }
  }

  return {
    presetsLabel: '快捷预设',
    presetNames: {
      'node-http': 'Node / Go 常规 HTTP（80 端口）',
      'https-websocket': 'HTTPS + 跳转 + WebSocket',
      'spa-api-unix': '静态前端 + /api/ Unix Socket',
    } as Record<string, string>,
    reset: '重置',
    formTitle: '反代配置参数',
    basicSection: '域名与监听端口',
    serverNameLabel: 'server_name（域名）',
    serverNamePlaceholder: 'example.com',
    serverNameHint: '支持单域名、通配符域名（*.example.com）、IPv4 或 _；禁止空格与分号。',
    enableHttpLabel: '启用 HTTP 监听',
    httpPortLabel: 'HTTP 端口',
    enableHttpsLabel: '启用 HTTPS 监听（SSL / HTTP2）',
    httpsPortLabel: 'HTTPS 端口',
    redirectLabel: '自动将 HTTP 301 重定向到 HTTPS',
    sslCertLabel: 'ssl_certificate（证书路径占位）',
    sslKeyLabel: 'ssl_certificate_key（私钥路径占位）',
    upstreamSection: '上游服务与路径',
    upstreamLabel: '上游地址（host:port 或 unix socket）',
    upstreamPlaceholder: '127.0.0.1:3000 或 unix:/run/app.sock',
    locationLabel: 'location 路径',
    locationPlaceholder: '/ 或 /api/',
    staticRootLabel: '静态文件根目录（可选）',
    staticRootPlaceholder: '/var/www/example.com/dist（留空则不生成）',
    optionsSection: '代理特性与超时限制',
    websocketLabel: '启用 WebSocket 支持（Upgrade / Connection）',
    realIpLabel: '透传真实 IP 头（X-Real-IP / X-Forwarded-For / X-Forwarded-Proto）',
    gzipLabel: '启用 Gzip 压缩',
    bodySizeLabel: 'client_max_body_size',
    bodySizePlaceholder: '10m',
    connectTimeoutLabel: 'proxy_connect_timeout（秒）',
    sendTimeoutLabel: 'proxy_send_timeout（秒）',
    readTimeoutLabel: 'proxy_read_timeout（秒）',
    outputTitle: '生成的 Nginx server 配置片段',
    copyOutput: '复制配置',
    downloadOutput: '下载 .conf',
    localOnlyBadge: '纯本地生成 · 仅配置片段',
    statBlocks: 'server 块数',
    statPorts: '监听端口',
    statUpstream: '上游目标',
    statErrors: '校验错误',
    errorTitle: '输入存在错误，已阻止生成半成品配置',
    errorHint: '请修正以下字段后自动生成完整 server 配置：',
    readyHint: '部署前请先执行 nginx -t 检查语法，再 reload Nginx。',
    disclaimerTitle: '使用说明：本工具仅生成配置片段',
    disclaimerItems: [
      '生成结果仅为 Nginx server { ... } 配置片段，便于参考与二次编辑，不能保证复制到服务器后即可直接上线。',
      'SSL/TLS 证书（如 Let’s Encrypt / Certbot 签发）、域名 DNS 解析、防火墙端口放行及后端服务进程均需自行准备。',
      '启用配置前请务必执行 `nginx -t` 校验语法，并结合实际环境补充日志路径、安全响应头与限流策略。',
    ],
    errorMessages: {
      SERVER_NAME_EMPTY: 'server_name 不能为空（示例：example.com 或 _）',
      SERVER_NAME_CONTAINS_SPACE: 'server_name 不能包含空格或换行符',
      SERVER_NAME_CONTAINS_SEMICOLON: 'server_name 不能包含分号 ";"',
      SERVER_NAME_INVALID: 'server_name 格式不合法（请填写有效域名、*.example.com、IPv4 或 _）',
      NO_LISTEN_PORT_ENABLED: '请至少启用 HTTP 或 HTTPS 监听端口之一',
      HTTP_PORT_OUT_OF_RANGE: 'HTTP 监听端口必须是 1–65535 之间的整数',
      HTTPS_PORT_OUT_OF_RANGE: 'HTTPS 监听端口必须是 1–65535 之间的整数',
      DUPLICATE_LISTEN_PORTS: 'HTTP 与 HTTPS 监听端口不能相同',
      SSL_CERT_PATH_INVALID: 'ssl_certificate 必须为以 / 开头的绝对路径，且不能包含空格或分号',
      SSL_KEY_PATH_INVALID: 'ssl_certificate_key 必须为以 / 开头的绝对路径，且不能包含空格或分号',
      UPSTREAM_EMPTY: '上游地址不能为空（示例：127.0.0.1:3000 或 unix:/run/app.sock）',
      UPSTREAM_INVALID: '上游地址格式错误（支持 host:port、http(s)://host:port 或 unix:/path.sock）',
      UPSTREAM_PORT_OUT_OF_RANGE: '上游端口必须是 1–65535 之间的整数',
      LOCATION_EMPTY: 'location 路径不能为空（示例：/ 或 /api/）',
      LOCATION_MUST_START_WITH_SLASH: 'location 路径必须以 "/" 开头（例如 / 或 /api/）',
      LOCATION_INVALID: 'location 路径不能包含空格、分号或花括号',
      CLIENT_MAX_BODY_SIZE_INVALID: 'client_max_body_size 格式不合法（示例：10m、50M、1g、512k 或 0）',
      PROXY_TIMEOUT_INVALID: 'proxy 超时时间必须是 1–86400 之间的整数（秒）',
      STATIC_ROOT_MUST_START_WITH_SLASH: '静态文件根目录必须以 "/" 开头（例如 /var/www/html）',
      STATIC_ROOT_INVALID: '静态文件根目录不能包含空格、分号或花括号',
    } as Record<NginxErrorCode, string>,
  }
}

export default function NginxReverseProxyGenerator() {
  const { language } = useI18n()
  const ui = useMemo(() => getUiCopy(language), [language])

  const [form, setForm] = useState<NginxReverseProxyInput>(() => ({ ...DEFAULT_NGINX_INPUT }))

  const result = useMemo(() => generateNginxReverseProxyConfig(form), [form])

  const errorFields = useMemo(() => {
    const set = new Set<NginxFieldName>()
    for (const err of result.errors) {
      set.add(err.field)
    }
    return set
  }, [result.errors])

  const updateField = useCallback(
    <K extends keyof NginxReverseProxyInput>(key: K, value: NginxReverseProxyInput[K]) => {
      setForm(prev => ({ ...prev, [key]: value }))
    },
    []
  )

  const handleApplyPreset = useCallback((presetId: string) => {
    const preset = NGINX_PRESETS.find(item => item.id === presetId)
    if (preset) {
      setForm({ ...preset.input })
    }
  }, [])

  const handleReset = useCallback(() => {
    setForm({ ...DEFAULT_NGINX_INPUT })
  }, [])

  const handleDownload = useCallback(() => {
    if (!result.ok || !result.config) return
    const safeName = form.serverName.trim().replace(/[^a-zA-Z0-9._-]/g, '_') || 'reverse-proxy'
    const blob = new Blob([result.config], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${safeName}.conf`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }, [result.ok, result.config, form.serverName])

  const inputClass = (field: NginxFieldName) =>
    `input w-full text-sm font-mono ${
      errorFields.has(field)
        ? 'border-red-400 dark:border-red-600 focus:ring-red-500'
        : ''
    }`

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Presets & Reset Toolbar */}
        <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-brand-500" />
              {ui.presetsLabel}
            </span>
            {NGINX_PRESETS.map(preset => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleApplyPreset(preset.id)}
                className="btn-ghost btn-sm text-xs border border-gray-200 dark:border-gray-700"
              >
                {ui.presetNames[preset.id] || preset.id}
              </button>
            ))}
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

        {/* Main Responsive Two-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Form Card */}
          <div className="lg:col-span-6 card p-5 space-y-6">
            <div className="flex items-center gap-2 pb-3 border-b border-gray-200 dark:border-gray-800">
              <Server className="w-4 h-4 text-brand-500" />
              <h2 className="text-base font-semibold">{ui.formTitle}</h2>
            </div>

            {/* Section 1: Domain & Ports */}
            <div className="space-y-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                {ui.basicSection}
              </h3>

              <div>
                <label className="block text-sm font-medium mb-1.5">{ui.serverNameLabel}</label>
                <input
                  type="text"
                  value={form.serverName}
                  onChange={e => updateField('serverName', e.target.value)}
                  placeholder={ui.serverNamePlaceholder}
                  className={inputClass('serverName')}
                />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{ui.serverNameHint}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3 rounded-lg border border-gray-200 dark:border-gray-800 space-y-2.5">
                  <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.enableHttp}
                      onChange={e => updateField('enableHttp', e.target.checked)}
                      className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                    />
                    <span>{ui.enableHttpLabel}</span>
                  </label>
                  <div>
                    <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                      {ui.httpPortLabel}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={65535}
                      disabled={!form.enableHttp}
                      value={form.httpPort}
                      onChange={e => updateField('httpPort', e.target.value)}
                      className={inputClass('httpPort')}
                    />
                  </div>
                </div>

                <div className="p-3 rounded-lg border border-gray-200 dark:border-gray-800 space-y-2.5">
                  <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.enableHttps}
                      onChange={e => updateField('enableHttps', e.target.checked)}
                      className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                    />
                    <span>{ui.enableHttpsLabel}</span>
                  </label>
                  <div>
                    <label className="block text-xs text-gray-500 dark:text-gray-400 mb-1">
                      {ui.httpsPortLabel}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={65535}
                      disabled={!form.enableHttps}
                      value={form.httpsPort}
                      onChange={e => updateField('httpsPort', e.target.value)}
                      className={inputClass('httpsPort')}
                    />
                  </div>
                </div>
              </div>

              {form.enableHttp && form.enableHttps && (
                <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.redirectHttpToHttps}
                    onChange={e => updateField('redirectHttpToHttps', e.target.checked)}
                    className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span>{ui.redirectLabel}</span>
                </label>
              )}

              {form.enableHttps && (
                <div className="grid grid-cols-1 gap-3 pt-1">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
                      {ui.sslCertLabel}
                    </label>
                    <input
                      type="text"
                      value={form.sslCertificate}
                      onChange={e => updateField('sslCertificate', e.target.value)}
                      className={inputClass('sslCertificate')}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
                      {ui.sslKeyLabel}
                    </label>
                    <input
                      type="text"
                      value={form.sslCertificateKey}
                      onChange={e => updateField('sslCertificateKey', e.target.value)}
                      className={inputClass('sslCertificateKey')}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Section 2: Upstream & Location */}
            <div className="space-y-4 pt-4 border-t border-gray-200 dark:border-gray-800">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                {ui.upstreamSection}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium mb-1.5">{ui.upstreamLabel}</label>
                  <input
                    type="text"
                    value={form.upstream}
                    onChange={e => updateField('upstream', e.target.value)}
                    placeholder={ui.upstreamPlaceholder}
                    className={inputClass('upstream')}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5">{ui.locationLabel}</label>
                  <input
                    type="text"
                    value={form.locationPath}
                    onChange={e => updateField('locationPath', e.target.value)}
                    placeholder={ui.locationPlaceholder}
                    className={inputClass('locationPath')}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5">{ui.staticRootLabel}</label>
                <input
                  type="text"
                  value={form.staticRoot}
                  onChange={e => updateField('staticRoot', e.target.value)}
                  placeholder={ui.staticRootPlaceholder}
                  className={inputClass('staticRoot')}
                />
              </div>
            </div>

            {/* Section 3: Proxy Features & Limits */}
            <div className="space-y-4 pt-4 border-t border-gray-200 dark:border-gray-800">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                {ui.optionsSection}
              </h3>

              <div className="space-y-2.5">
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.enableWebSocket}
                    onChange={e => updateField('enableWebSocket', e.target.checked)}
                    className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span>{ui.websocketLabel}</span>
                </label>

                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.enableRealIpHeaders}
                    onChange={e => updateField('enableRealIpHeaders', e.target.checked)}
                    className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span>{ui.realIpLabel}</span>
                </label>

                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.enableGzip}
                    onChange={e => updateField('enableGzip', e.target.checked)}
                    className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span>{ui.gzipLabel}</span>
                </label>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
                    {ui.bodySizeLabel}
                  </label>
                  <input
                    type="text"
                    value={form.clientMaxBodySize}
                    onChange={e => updateField('clientMaxBodySize', e.target.value)}
                    placeholder={ui.bodySizePlaceholder}
                    className={inputClass('clientMaxBodySize')}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
                    {ui.connectTimeoutLabel}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={86400}
                    value={form.proxyConnectTimeout}
                    onChange={e => updateField('proxyConnectTimeout', e.target.value)}
                    className={inputClass('proxyConnectTimeout')}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
                    {ui.sendTimeoutLabel}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={86400}
                    value={form.proxySendTimeout}
                    onChange={e => updateField('proxySendTimeout', e.target.value)}
                    className={inputClass('proxySendTimeout')}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
                    {ui.readTimeoutLabel}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={86400}
                    value={form.proxyReadTimeout}
                    onChange={e => updateField('proxyReadTimeout', e.target.value)}
                    className={inputClass('proxyReadTimeout')}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right Output Card */}
          <div className="lg:col-span-6 space-y-4">
            {/* Summary Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="card p-3">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.statBlocks}</div>
                <div className="mt-1 text-lg font-semibold font-mono">
                  {result.ok ? result.summary.serverBlocks : 0}
                </div>
              </div>
              <div className="card p-3">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.statPorts}</div>
                <div className="mt-1 text-sm font-semibold font-mono truncate">
                  {result.ok ? result.summary.listenPorts.join(', ') : '—'}
                </div>
              </div>
              <div className="card p-3">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.statUpstream}</div>
                <div
                  className="mt-1 text-xs font-semibold font-mono truncate"
                  title={result.summary.upstreamTarget}
                >
                  {result.ok ? result.summary.upstreamTarget : '—'}
                </div>
              </div>
              <div className="card p-3">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.statErrors}</div>
                <div
                  className={`mt-1 text-lg font-semibold font-mono ${
                    result.errors.length > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {result.errors.length}
                </div>
              </div>
            </div>

            {/* Output / Error Card */}
            <div className="card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-200 dark:border-gray-800">
                <div className="flex items-center gap-2">
                  <FileCode2 className="w-4 h-4 text-brand-500" />
                  <h2 className="text-base font-semibold">{ui.outputTitle}</h2>
                </div>
                <div className="flex items-center gap-2">
                  <CopyButton text={result.ok ? result.config : ''} label={ui.copyOutput} />
                  <button
                    type="button"
                    disabled={!result.ok || !result.config}
                    onClick={handleDownload}
                    className="btn-ghost btn-sm inline-flex items-center gap-1.5 border border-gray-200 dark:border-gray-700 disabled:opacity-40"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{ui.downloadOutput}</span>
                  </button>
                </div>
              </div>

              {!result.ok ? (
                <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 p-4 space-y-3">
                  <div className="flex items-start gap-2.5 text-red-700 dark:text-red-300">
                    <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-sm">{ui.errorTitle}</div>
                      <p className="text-xs mt-0.5 opacity-90">{ui.errorHint}</p>
                    </div>
                  </div>
                  <ul className="space-y-1.5 pl-7 list-disc text-xs text-red-700 dark:text-red-300">
                    {result.errors.map((err, idx) => (
                      <li key={`${err.code}-${err.field}-${idx}`}>
                        <span className="font-mono font-semibold mr-1.5">[{err.code}]</span>
                        <span>{ui.errorMessages[err.code] || err.message}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <>
                  <pre className="p-4 rounded-lg bg-gray-950 text-gray-100 text-xs sm:text-sm font-mono overflow-x-auto leading-relaxed">
                    <code>{result.config}</code>
                  </pre>
                  <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                    <span>{ui.readyHint}</span>
                  </div>
                </>
              )}
            </div>

            {/* Disclaimer Card */}
            <div className="card p-4 bg-amber-50/60 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/50 space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-800 dark:text-amber-300">
                <Info className="w-4 h-4 flex-shrink-0" />
                <span>{ui.disclaimerTitle}</span>
              </div>
              <ul className="space-y-1.5 pl-5 list-disc text-xs text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
                {ui.disclaimerItems.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
