import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileCode2,
  KeyRound,
  Lock,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  TimerOff,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import { ToolGuide } from '../../components/ToolGuide'
import {
  JwtLanguage,
  JwtSegmentName,
  STANDARD_CLAIM_META,
  createFakeSampleJwt,
  decodeJwtToken,
  formatDuration,
  formatJwtError,
  formatJwtTimestamp,
} from '../../lib/jwtDecoder'

const UI_TEXT: Record<
  JwtLanguage,
  {
    securityTitle: string
    securityBody: string
    loadSampleValid: string
    loadSampleExpired: string
    loadSampleNbf: string
    clearReset: string
    inputLabel: string
    inputPlaceholder: string
    segmentCountLabel: string
    errorTitle: string
    segmentBadge: Record<JwtSegmentName, string>
    statusValid: string
    statusExpired: string
    statusNotYetValid: string
    statusNoTimeClaims: string
    remainingLabel: string
    expiredForLabel: string
    validInLabel: string
    noExpiryLabel: string
    localClockNote: string
    signatureNotVerifiedBadge: string
    headerTitle: string
    payloadTitle: string
    signatureTitle: string
    copyHeader: string
    copyPayload: string
    copySignature: string
    standardClaimsTitle: string
    noStandardClaims: string
    claimColumn: string
    meaningColumn: string
    valueColumn: string
    invalidTimestampValue: string
    signatureNotice: string
    emptySignatureNotice: string
    algLabel: string
    typLabel: string
    kidLabel: string
  }
> = {
  'zh-CN': {
    securityTitle: '安全提示：请勿粘贴生产环境真实令牌或敏感密钥',
    securityBody:
      '本工具全部解码与时间计算均在您的浏览器本地完成，不会向任何服务器上传数据。本工具仅做 Base64URL 解码与声明展示，不验证签名有效性。',
    loadSampleValid: '加载假示例（有效）',
    loadSampleExpired: '假示例（已过期）',
    loadSampleNbf: '假示例（未生效 nbf）',
    clearReset: '清空 / 重置',
    inputLabel: 'JWT Token（Header.Payload.Signature）',
    inputPlaceholder: '请粘贴 JWT Token（三段以英文点号 . 分隔）...',
    segmentCountLabel: '当前段数',
    errorTitle: '解析失败',
    segmentBadge: {
      token: '整体结构',
      header: 'Header 段',
      payload: 'Payload 段',
      signature: 'Signature 段',
    },
    statusValid: '有效',
    statusExpired: '已过期',
    statusNotYetValid: '未生效 (nbf)',
    statusNoTimeClaims: '未包含时间声明',
    remainingLabel: '剩余有效期',
    expiredForLabel: '已过期时长',
    validInLabel: '距离生效还有',
    noExpiryLabel: '未设置 exp 过期时间',
    localClockNote: '时间检查以本机系统时钟为准，且不验证签名真伪。',
    signatureNotVerifiedBadge: '未验证签名',
    headerTitle: 'Header（头部）',
    payloadTitle: 'Payload（载荷）',
    signatureTitle: 'Signature（签名）',
    copyHeader: '复制 Header',
    copyPayload: '复制 Payload',
    copySignature: '复制 Signature',
    standardClaimsTitle: '标准声明解析（RFC 7519）',
    noStandardClaims: '当前 Payload 未包含标准声明（iss / sub / aud / exp / nbf / iat / jti）。',
    claimColumn: '声明',
    meaningColumn: '含义说明',
    valueColumn: '解析值',
    invalidTimestampValue: '非有效数字时间戳',
    signatureNotice: '注意：验证 JWT 签名需要对应密钥或公钥，本工具仅做本地解码展示，明确不验证签名。',
    emptySignatureNotice: '当前 Signature 段为空（例如 alg: "none" 的无签名令牌），本工具不验证签名。',
    algLabel: '算法',
    typLabel: '类型',
    kidLabel: '密钥 ID',
  },
  'en-US': {
    securityTitle: 'Security Notice: Do not paste production tokens or secrets',
    securityBody:
      'All decoding and time checks run 100% locally in your browser—nothing is uploaded. This tool decodes Base64URL segments and inspects claims only; it does NOT verify signatures.',
    loadSampleValid: 'Load Fake Sample (Valid)',
    loadSampleExpired: 'Fake Sample (Expired)',
    loadSampleNbf: 'Fake Sample (Not Yet Valid)',
    clearReset: 'Clear / Reset',
    inputLabel: 'JWT Token (Header.Payload.Signature)',
    inputPlaceholder: 'Paste a JWT token (3 dot-separated Base64URL segments)...',
    segmentCountLabel: 'Segments',
    errorTitle: 'Decode Error',
    segmentBadge: {
      token: 'Token Structure',
      header: 'Header Segment',
      payload: 'Payload Segment',
      signature: 'Signature Segment',
    },
    statusValid: 'Valid',
    statusExpired: 'Expired',
    statusNotYetValid: 'Not Yet Valid (nbf)',
    statusNoTimeClaims: 'No Time Claims',
    remainingLabel: 'Time remaining',
    expiredForLabel: 'Expired for',
    validInLabel: 'Valid in',
    noExpiryLabel: 'No exp claim set',
    localClockNote: 'Time checks are based on your local device clock. Signature is NOT verified.',
    signatureNotVerifiedBadge: 'Signature Not Verified',
    headerTitle: 'Header',
    payloadTitle: 'Payload',
    signatureTitle: 'Signature',
    copyHeader: 'Copy Header',
    copyPayload: 'Copy Payload',
    copySignature: 'Copy Signature',
    standardClaimsTitle: 'Standard Claims (RFC 7519)',
    noStandardClaims: 'No standard claims (iss / sub / aud / exp / nbf / iat / jti) found in payload.',
    claimColumn: 'Claim',
    meaningColumn: 'Description',
    valueColumn: 'Value',
    invalidTimestampValue: 'Invalid numeric timestamp',
    signatureNotice:
      'Note: Verifying a JWT signature requires the secret or public key. This decoder runs locally and explicitly does NOT verify signatures.',
    emptySignatureNotice:
      'Signature segment is empty (e.g. an unsigned alg: "none" token). This tool does NOT verify signatures.',
    algLabel: 'Algorithm',
    typLabel: 'Type',
    kidLabel: 'Key ID',
  },
  'ja-JP': {
    securityTitle: 'セキュリティ注意：本番トークンや秘密鍵を貼り付けないでください',
    securityBody:
      'すべてのデコードと時刻チェックはブラウザ内でローカル実行され、外部送信されません。本ツールは Base64URL デコードとクレーム表示のみを行い、署名検証は行いません。',
    loadSampleValid: 'ダミー例（有効）',
    loadSampleExpired: 'ダミー例（期限切れ）',
    loadSampleNbf: 'ダミー例（未発効 nbf）',
    clearReset: 'クリア / リセット',
    inputLabel: 'JWT トークン（Header.Payload.Signature）',
    inputPlaceholder: 'JWT トークン（ドット . 区切りの 3 セグメント）を貼り付けてください...',
    segmentCountLabel: 'セグメント数',
    errorTitle: '解析エラー',
    segmentBadge: {
      token: 'トークン全体',
      header: 'Header 部',
      payload: 'Payload 部',
      signature: 'Signature 部',
    },
    statusValid: '有効',
    statusExpired: '期限切れ',
    statusNotYetValid: '未発効 (nbf)',
    statusNoTimeClaims: '時刻クレームなし',
    remainingLabel: '残り有効時間',
    expiredForLabel: '期限超過時間',
    validInLabel: '有効開始まで',
    noExpiryLabel: 'exp クレーム未設定',
    localClockNote: '時刻判定は端末のローカル時計を基準にしています。署名の検証は行いません。',
    signatureNotVerifiedBadge: '署名未検証',
    headerTitle: 'Header（ヘッダー）',
    payloadTitle: 'Payload（ペイロード）',
    signatureTitle: 'Signature（署名）',
    copyHeader: 'Header をコピー',
    copyPayload: 'Payload をコピー',
    copySignature: 'Signature をコピー',
    standardClaimsTitle: '標準クレーム解析（RFC 7519）',
    noStandardClaims: '標準クレーム（iss / sub / aud / exp / nbf / iat / jti）は含まれていません。',
    claimColumn: 'クレーム',
    meaningColumn: '意味・説明',
    valueColumn: '値',
    invalidTimestampValue: '無効な数値タイムスタンプ',
    signatureNotice:
      '注意：JWT の署名検証には秘密鍵または公開鍵が必要です。本ツールはローカルデコード表示専用で、署名は検証しません。',
    emptySignatureNotice:
      'Signature セグメントが空です（alg: "none" など）。本ツールは署名の検証を行いません。',
    algLabel: 'アルゴリズム',
    typLabel: 'タイプ',
    kidLabel: 'キー ID',
  },
}

function formatClaimDisplayValue(rawValue: unknown): string {
  if (typeof rawValue === 'string') return rawValue
  if (typeof rawValue === 'number' || typeof rawValue === 'boolean') return String(rawValue)
  if (Array.isArray(rawValue)) return rawValue.map((item) => String(item)).join(', ')
  try {
    return JSON.stringify(rawValue)
  } catch {
    return String(rawValue)
  }
}

export default function Jwt() {
  const { language } = useI18n()
  const lang: JwtLanguage =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const text = UI_TEXT[lang]

  const [input, setInput] = useState('')
  const [nowMs, setNowMs] = useState(() => Date.now())

  const trimmed = input.trim()
  const segmentCount = trimmed ? trimmed.split('.').length : 0

  const decodeResult = useMemo(() => {
    if (!trimmed) return null
    return decodeJwtToken(trimmed, nowMs)
  }, [trimmed, nowMs])

  // Keep remaining / expired duration updated every second when time claims exist
  const timeClaimsKey =
    decodeResult && 'data' in decodeResult
      ? `${decodeResult.data.timeStatus.expSeconds ?? ''}:${decodeResult.data.timeStatus.nbfSeconds ?? ''}`
      : ''

  useEffect(() => {
    if (!decodeResult || !('data' in decodeResult)) return
    const { expSeconds, nbfSeconds } = decodeResult.data.timeStatus
    if (expSeconds === null && nbfSeconds === null) return
    const timer = window.setInterval(() => {
      setNowMs(Date.now())
    }, 1000)
    return () => window.clearInterval(timer)
  }, [Boolean(decodeResult && 'data' in decodeResult), timeClaimsKey])

  const handleLoadSample = (variant: 'valid' | 'expired' | 'not_yet_valid') => {
    const current = Date.now()
    setNowMs(current)
    setInput(createFakeSampleJwt(variant, current))
  }

  const handleReset = () => {
    setInput('')
    setNowMs(Date.now())
  }

  return (
    <ToolPage
      title="JWT 解析"
      description="纯前端本地解析 JSON Web Token，查看 Header、Payload、标准声明与有效期状态（不验证签名）"
    >
      <div className="flex flex-col gap-5">
        {/* Prominent local-only & security notice */}
        <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-800/80 bg-amber-50/90 dark:bg-amber-950/30 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
          <div className="text-sm space-y-1">
            <p className="font-semibold text-amber-900 dark:text-amber-200">{text.securityTitle}</p>
            <p className="text-amber-800/90 dark:text-amber-300/90 leading-relaxed">{text.securityBody}</p>
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleLoadSample('valid')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg bg-brand-600 text-white hover:bg-brand-700 transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            <span>{text.loadSampleValid}</span>
          </button>
          <button
            type="button"
            onClick={() => handleLoadSample('expired')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            <TimerOff className="w-4 h-4 text-red-500" />
            <span>{text.loadSampleExpired}</span>
          </button>
          <button
            type="button"
            onClick={() => handleLoadSample('not_yet_valid')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            <Clock className="w-4 h-4 text-amber-500" />
            <span>{text.loadSampleNbf}</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            disabled={!input}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{text.clearReset}</span>
          </button>
        </div>

        {/* JWT Input */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="jwt-token-input"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300"
            >
              {text.inputLabel}
            </label>
            {trimmed && (
              <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                {text.segmentCountLabel}: {segmentCount}
              </span>
            )}
          </div>
          <textarea
            id="jwt-token-input"
            value={input}
            onChange={(e) => {
              setNowMs(Date.now())
              setInput(e.target.value)
            }}
            placeholder={text.inputPlaceholder}
            spellCheck={false}
            className="w-full h-28 px-4 py-3 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 font-mono text-sm break-all resize-y focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
          />
        </div>

        {/* Segment-specific Error Box */}
        {decodeResult && 'error' in decodeResult && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 flex items-start gap-3"
          >
            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
            <div className="space-y-1.5 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-red-800 dark:text-red-300">{text.errorTitle}</span>
                <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 dark:bg-red-900/60 text-red-700 dark:text-red-300">
                  {text.segmentBadge[decodeResult.error.segment]}
                </span>
              </div>
              <p className="text-red-700 dark:text-red-300 leading-relaxed">
                {formatJwtError(decodeResult.error, lang)}
              </p>
            </div>
          </div>
        )}

        {/* Decoded Output */}
        {decodeResult && 'data' in decodeResult && (
          <div className="flex flex-col gap-5">
            {/* Time Status Summary Card */}
            {(() => {
              const { timeStatus } = decodeResult.data
              const styleMap = {
                valid: {
                  container:
                    'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800',
                  badge:
                    'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300',
                  icon: <CheckCircle2 className="w-4 h-4" />,
                  label: text.statusValid,
                },
                expired: {
                  container: 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800',
                  badge: 'bg-red-100 dark:bg-red-900/60 text-red-800 dark:text-red-300',
                  icon: <TimerOff className="w-4 h-4" />,
                  label: text.statusExpired,
                },
                not_yet_valid: {
                  container:
                    'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800',
                  badge: 'bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300',
                  icon: <Clock className="w-4 h-4" />,
                  label: text.statusNotYetValid,
                },
                no_time_claims: {
                  container:
                    'bg-gray-50 dark:bg-gray-900 border-gray-200 dark:border-gray-800',
                  badge: 'bg-gray-200 dark:bg-gray-800 text-gray-700 dark:text-gray-300',
                  icon: <Clock className="w-4 h-4" />,
                  label: text.statusNoTimeClaims,
                },
              } as const

              const style = styleMap[timeStatus.status]

              return (
                <div className={`p-4 rounded-xl border ${style.container} space-y-2.5`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-semibold ${style.badge}`}
                      >
                        {style.icon}
                        <span>{style.label}</span>
                      </span>

                      {timeStatus.status === 'valid' && timeStatus.remainingSeconds !== null && (
                        <span className="text-sm font-medium text-emerald-800 dark:text-emerald-300">
                          {text.remainingLabel}: {formatDuration(timeStatus.remainingSeconds, lang)}
                        </span>
                      )}

                      {timeStatus.status === 'valid' && timeStatus.remainingSeconds === null && (
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          {text.noExpiryLabel}
                        </span>
                      )}

                      {timeStatus.status === 'expired' && timeStatus.expiredForSeconds !== null && (
                        <span className="text-sm font-medium text-red-800 dark:text-red-300">
                          {text.expiredForLabel}: {formatDuration(timeStatus.expiredForSeconds, lang)}
                        </span>
                      )}

                      {timeStatus.status === 'not_yet_valid' && timeStatus.validInSeconds !== null && (
                        <span className="text-sm font-medium text-amber-800 dark:text-amber-300">
                          {text.validInLabel}: {formatDuration(timeStatus.validInSeconds, lang)}
                        </span>
                      )}
                    </div>

                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-200/80 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                      <Lock className="w-3.5 h-3.5" />
                      <span>{text.signatureNotVerifiedBadge}</span>
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-gray-600 dark:text-gray-400">
                    {timeStatus.nbfSeconds !== null && (
                      <span>
                        nbf: <strong className="font-mono">{formatJwtTimestamp(timeStatus.nbfSeconds, lang)}</strong>
                      </span>
                    )}
                    {timeStatus.expSeconds !== null && (
                      <span>
                        exp: <strong className="font-mono">{formatJwtTimestamp(timeStatus.expSeconds, lang)}</strong>
                      </span>
                    )}
                    {timeStatus.iatSeconds !== null && (
                      <span>
                        iat: <strong className="font-mono">{formatJwtTimestamp(timeStatus.iatSeconds, lang)}</strong>
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-gray-500 dark:text-gray-400">{text.localClockNote}</p>
                </div>
              )
            })()}

            {/* Header & Payload Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Header */}
              <div className="rounded-xl border border-blue-200 dark:border-blue-800/80 overflow-hidden bg-white dark:bg-gray-900 flex flex-col">
                <div className="flex items-center justify-between px-4 py-2.5 bg-blue-50 dark:bg-blue-950/40 border-b border-blue-200 dark:border-blue-800/80">
                  <div className="flex items-center gap-2">
                    <FileCode2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <span className="text-sm font-semibold text-blue-800 dark:text-blue-300">
                      {text.headerTitle}
                    </span>
                  </div>
                  <CopyButton text={decodeResult.data.headerJson} label={text.copyHeader} />
                </div>
                <pre className="p-4 text-sm font-mono text-blue-900 dark:text-blue-200 overflow-x-auto flex-1">
                  {decodeResult.data.headerJson}
                </pre>
                {(decodeResult.data.headerObj.alg !== undefined ||
                  decodeResult.data.headerObj.typ !== undefined ||
                  decodeResult.data.headerObj.kid !== undefined) && (
                  <div className="px-4 py-2.5 bg-gray-50 dark:bg-gray-900/70 border-t border-blue-100 dark:border-blue-900/50 flex flex-wrap gap-2 text-xs text-gray-600 dark:text-gray-400">
                    {decodeResult.data.headerObj.alg !== undefined && (
                      <span className="px-2 py-0.5 rounded bg-blue-100/70 dark:bg-blue-900/40 text-blue-800 dark:text-blue-300 font-mono">
                        {text.algLabel} (alg): {String(decodeResult.data.headerObj.alg)}
                      </span>
                    )}
                    {decodeResult.data.headerObj.typ !== undefined && (
                      <span className="px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800 font-mono">
                        {text.typLabel} (typ): {String(decodeResult.data.headerObj.typ)}
                      </span>
                    )}
                    {decodeResult.data.headerObj.kid !== undefined && (
                      <span className="px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800 font-mono">
                        {text.kidLabel} (kid): {String(decodeResult.data.headerObj.kid)}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Payload */}
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/80 overflow-hidden bg-white dark:bg-gray-900 flex flex-col">
                <div className="flex items-center justify-between px-4 py-2.5 bg-emerald-50 dark:bg-emerald-950/40 border-b border-emerald-200 dark:border-emerald-800/80">
                  <div className="flex items-center gap-2">
                    <FileCode2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                      {text.payloadTitle}
                    </span>
                  </div>
                  <CopyButton text={decodeResult.data.payloadJson} label={text.copyPayload} />
                </div>
                <pre className="p-4 text-sm font-mono text-emerald-900 dark:text-emerald-200 overflow-x-auto flex-1">
                  {decodeResult.data.payloadJson}
                </pre>
              </div>
            </div>

            {/* Standard Claims Table */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden bg-white dark:bg-gray-900">
              <div className="px-4 py-2.5 bg-gray-50 dark:bg-gray-800/60 border-b border-gray-200 dark:border-gray-800">
                <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  {text.standardClaimsTitle}
                </h2>
              </div>
              {decodeResult.data.standardClaims.length === 0 ? (
                <p className="p-4 text-sm text-gray-500 dark:text-gray-400">
                  {text.noStandardClaims}
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs uppercase bg-gray-50/80 dark:bg-gray-800/40 text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-gray-800">
                      <tr>
                        <th className="px-4 py-2.5 font-medium whitespace-nowrap">{text.claimColumn}</th>
                        <th className="px-4 py-2.5 font-medium">{text.meaningColumn}</th>
                        <th className="px-4 py-2.5 font-medium">{text.valueColumn}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      {decodeResult.data.standardClaims.map((claim) => {
                        const meta = STANDARD_CLAIM_META[claim.key]
                        return (
                          <tr key={claim.key} className="align-top">
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div className="font-mono font-semibold text-gray-900 dark:text-gray-100">
                                {claim.key}
                              </div>
                              <div className="text-xs text-gray-500 dark:text-gray-400">
                                {meta.label[lang]}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-gray-600 dark:text-gray-300 text-xs sm:text-sm">
                              {meta.description[lang]}
                            </td>
                            <td className="px-4 py-3 font-mono text-xs sm:text-sm text-gray-900 dark:text-gray-100 break-all">
                              {claim.isTimestamp ? (
                                claim.isValidTimestamp && claim.timestampSeconds !== null ? (
                                  <div className="space-y-0.5">
                                    <div>{formatJwtTimestamp(claim.timestampSeconds, lang)}</div>
                                    <div className="text-xs text-gray-500 dark:text-gray-400">
                                      Unix: {claim.timestampSeconds}
                                    </div>
                                  </div>
                                ) : (
                                  <div className="text-red-600 dark:text-red-400">
                                    {formatClaimDisplayValue(claim.rawValue)} ({text.invalidTimestampValue})
                                  </div>
                                )
                              ) : (
                                formatClaimDisplayValue(claim.rawValue)
                              )}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Signature */}
            <div className="rounded-xl border border-rose-200 dark:border-rose-800/80 overflow-hidden bg-white dark:bg-gray-900">
              <div className="flex items-center justify-between px-4 py-2.5 bg-rose-50 dark:bg-rose-950/40 border-b border-rose-200 dark:border-rose-800/80">
                <div className="flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                  <span className="text-sm font-semibold text-rose-800 dark:text-rose-300">
                    {text.signatureTitle}
                  </span>
                </div>
                <CopyButton text={decodeResult.data.rawSignature} label={text.copySignature} />
              </div>
              <pre className="p-4 text-sm font-mono text-rose-900 dark:text-rose-200 overflow-x-auto break-all">
                {decodeResult.data.hasSignature ? decodeResult.data.rawSignature : '""'}
              </pre>
              <div className="px-4 py-2.5 bg-gray-50 dark:bg-gray-900/70 border-t border-rose-100 dark:border-rose-900/50">
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  {decodeResult.data.hasSignature ? text.signatureNotice : text.emptySignatureNotice}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
      <ToolGuide toolId="jwt" />
    </ToolPage>
  )
}
