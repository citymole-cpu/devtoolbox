import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  Code2,
  Contact,
  Download,
  FileText,
  Globe,
  QrCode as QrIcon,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Wifi,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { ToolGuide } from '../../components/ToolGuide'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  QR_ERROR_LEVELS,
  QR_EXAMPLES,
  QR_SIZES,
  generateQrCode,
  renderQrToCanvas,
  type QrContentType,
  type QrErrorLevel,
  type QrSize,
  type QrValidationErrorCode,
  type VCardConfig,
  type WifiConfig,
  type WifiEncryption,
} from '../../lib/qrCodeGenerator'

interface UiCopy {
  examplesTitle: string
  exampleLabels: Record<'website' | 'wifi' | 'vcard' | 'text', string>
  contentTypeLabel: string
  typeLabels: Record<QrContentType, string>
  urlLabel: string
  urlPlaceholder: string
  textLabel: string
  textPlaceholder: string
  wifiSsidLabel: string
  wifiSsidPlaceholder: string
  wifiEncLabel: string
  wifiEncOptions: Record<WifiEncryption, string>
  wifiPassLabel: string
  wifiPassPlaceholder: string
  wifiHiddenLabel: string
  vcardNameLabel: string
  vcardNamePlaceholder: string
  vcardPhoneLabel: string
  vcardPhonePlaceholder: string
  vcardEmailLabel: string
  vcardEmailPlaceholder: string
  optionsTitle: string
  errorLevelLabel: string
  errorLevelDescs: Record<QrErrorLevel, string>
  sizeLabel: string
  fgColorLabel: string
  bgColorLabel: string
  resetColorsBtn: string
  logoPlaceholderLabel: string
  logoPlaceholderHint: string
  logoLowEccWarning: string
  previewTitle: string
  previewSubtitle: string
  emptyPreviewText: string
  downloadPngBtn: string
  copySvgBtn: string
  downloadSvgBtn: string
  payloadTitle: string
  svgCodeTitle: string
  showSvgCode: string
  hideSvgCode: string
  metaVersion: string
  metaMatrix: string
  metaEcc: string
  metaPixels: string
  errors: Record<QrValidationErrorCode, string>
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    examplesTitle: '快速示例（一键填入）',
    exampleLabels: {
      website: '官网链接',
      wifi: 'Wi-Fi 联网',
      vcard: '电子名片',
      text: '纯文本',
    },
    contentTypeLabel: '内容类型',
    typeLabels: {
      url: '网址链接',
      text: '纯文本',
      wifi: 'Wi-Fi 网络',
      vcard: '电子名片 (vCard)',
    },
    urlLabel: '网址 URL（需含 http:// 或 https://）',
    urlPlaceholder: 'https://zapbits.xyz/tools',
    textLabel: '纯文本内容',
    textPlaceholder: '输入要编码为二维码的任意文本、备注或说明...',
    wifiSsidLabel: 'Wi-Fi 名称 (SSID)',
    wifiSsidPlaceholder: '例如：MyHome-5G',
    wifiEncLabel: '加密方式',
    wifiEncOptions: {
      WPA: 'WPA / WPA2 / WPA3',
      WEP: 'WEP',
      nopass: '无密码（开放网络）',
    },
    wifiPassLabel: 'Wi-Fi 密码',
    wifiPassPlaceholder: '输入无线网络密码',
    wifiHiddenLabel: '隐藏网络 (Hidden SSID)',
    vcardNameLabel: '姓名',
    vcardNamePlaceholder: '例如：林知行',
    vcardPhoneLabel: '电话',
    vcardPhonePlaceholder: '例如：+86 138-0013-8000',
    vcardEmailLabel: '邮箱',
    vcardEmailPlaceholder: '例如：name@example.com',
    optionsTitle: '样式与编码参数',
    errorLevelLabel: '纠错等级',
    errorLevelDescs: {
      L: 'L — 约 7% 容错（密度最低）',
      M: 'M — 约 15% 容错（推荐默认）',
      Q: 'Q — 约 25% 容错（适合印刷）',
      H: 'H — 约 30% 容错（适合中心遮挡）',
    },
    sizeLabel: '导出尺寸',
    fgColorLabel: '前景色（码点）',
    bgColorLabel: '背景色',
    resetColorsBtn: '恢复黑白',
    logoPlaceholderLabel: '在二维码中心添加 Logo 占位区（纯色圆角方块）',
    logoPlaceholderHint: '仅绘制纯色圆角方块，不嵌入任何外部图片。',
    logoLowEccWarning: '开启中心占位区时，建议将纠错等级设为 M、Q 或 H 以保证扫码识别率。',
    previewTitle: '实时二维码预览',
    previewSubtitle: '纯前端 Canvas 绘制，数据不离开浏览器',
    emptyPreviewText: '修正上方输入或校验提示后将在此实时显示二维码',
    downloadPngBtn: '下载 PNG',
    copySvgBtn: '复制 SVG 代码',
    downloadSvgBtn: '下载 SVG',
    payloadTitle: '编码载荷内容',
    svgCodeTitle: 'SVG 矢量代码',
    showSvgCode: '展开 SVG 代码',
    hideSvgCode: '收起 SVG 代码',
    metaVersion: '版本',
    metaMatrix: '矩阵',
    metaEcc: '纠错',
    metaPixels: '导出尺寸',
    errors: {
      EMPTY_URL: '请输入网址链接（例如 https://zapbits.xyz/tools）。',
      INVALID_URL: '网址格式不合法，请以 http:// 或 https:// 开头并包含有效域名。',
      EMPTY_TEXT: '请输入要生成二维码的文本内容。',
      EMPTY_WIFI_SSID: '请输入 Wi-Fi 网络名称（SSID）。',
      MISSING_WIFI_PASSWORD: '当前加密方式需要填写 Wi-Fi 密码；若为开放网络请切换为“无密码”。',
      EMPTY_VCARD_NAME: '请输入名片联系人姓名。',
      INVALID_EMAIL: '电子邮箱格式不正确，请检查后再试。',
      INVALID_FG_COLOR: '前景色格式不合法，请输入有效的十六进制颜色（如 #000000）。',
      INVALID_BG_COLOR: '背景色格式不合法，请输入有效的十六进制颜色（如 #FFFFFF）。',
      ENCODE_FAILED: '内容过长或无法编码，请精简内容后重试。',
    },
  },
  'en-US': {
    examplesTitle: 'Quick Examples',
    exampleLabels: {
      website: 'Website URL',
      wifi: 'Wi-Fi Network',
      vcard: 'vCard Contact',
      text: 'Plain Text',
    },
    contentTypeLabel: 'Content Type',
    typeLabels: {
      url: 'Website URL',
      text: 'Plain Text',
      wifi: 'Wi-Fi',
      vcard: 'vCard',
    },
    urlLabel: 'URL (must start with http:// or https://)',
    urlPlaceholder: 'https://zapbits.xyz/tools',
    textLabel: 'Plain Text Content',
    textPlaceholder: 'Enter any text, note, or message to encode...',
    wifiSsidLabel: 'Network Name (SSID)',
    wifiSsidPlaceholder: 'e.g. Office-Guest-5G',
    wifiEncLabel: 'Encryption',
    wifiEncOptions: {
      WPA: 'WPA / WPA2 / WPA3',
      WEP: 'WEP',
      nopass: 'None (Open Network)',
    },
    wifiPassLabel: 'Wi-Fi Password',
    wifiPassPlaceholder: 'Enter Wi-Fi password',
    wifiHiddenLabel: 'Hidden SSID',
    vcardNameLabel: 'Full Name',
    vcardNamePlaceholder: 'e.g. Alex Morgan',
    vcardPhoneLabel: 'Phone',
    vcardPhonePlaceholder: 'e.g. +1 415-555-0192',
    vcardEmailLabel: 'Email',
    vcardEmailPlaceholder: 'e.g. alex@example.com',
    optionsTitle: 'QR Options & Appearance',
    errorLevelLabel: 'Error Correction',
    errorLevelDescs: {
      L: 'L — ~7% recovery (compact)',
      M: 'M — ~15% recovery (recommended)',
      Q: 'Q — ~25% recovery (print ready)',
      H: 'H — ~30% recovery (best for center logo)',
    },
    sizeLabel: 'Output Size',
    fgColorLabel: 'Foreground Color',
    bgColorLabel: 'Background Color',
    resetColorsBtn: 'Reset B/W',
    logoPlaceholderLabel: 'Add center logo placeholder (solid rounded square)',
    logoPlaceholderHint: 'Draws a pure solid rounded square in the center without external images.',
    logoLowEccWarning: 'Use error correction M, Q, or H when enabling the center placeholder for reliable scanning.',
    previewTitle: 'Live QR Code Preview',
    previewSubtitle: 'Rendered locally via Canvas — nothing leaves your browser',
    emptyPreviewText: 'Enter valid content to preview your QR code here',
    downloadPngBtn: 'Download PNG',
    copySvgBtn: 'Copy SVG Code',
    downloadSvgBtn: 'Download SVG',
    payloadTitle: 'Encoded Payload',
    svgCodeTitle: 'SVG Source Code',
    showSvgCode: 'Show SVG Code',
    hideSvgCode: 'Hide SVG Code',
    metaVersion: 'Version',
    metaMatrix: 'Matrix',
    metaEcc: 'ECC',
    metaPixels: 'Export',
    errors: {
      EMPTY_URL: 'Please enter a website URL (e.g. https://zapbits.xyz/tools).',
      INVALID_URL: 'Invalid URL format. Please include http:// or https:// and a valid domain.',
      EMPTY_TEXT: 'Please enter some text to encode.',
      EMPTY_WIFI_SSID: 'Please enter the Wi-Fi network name (SSID).',
      MISSING_WIFI_PASSWORD: 'Wi-Fi password is required for WPA/WEP networks. Choose "None" for open networks.',
      EMPTY_VCARD_NAME: 'Please enter a contact name for the vCard.',
      INVALID_EMAIL: 'Invalid email address format.',
      INVALID_FG_COLOR: 'Invalid foreground color. Use a valid hex color such as #000000.',
      INVALID_BG_COLOR: 'Invalid background color. Use a valid hex color such as #FFFFFF.',
      ENCODE_FAILED: 'Content exceeds QR code capacity or failed to encode.',
    },
  },
  'ja-JP': {
    examplesTitle: 'クイックサンプル',
    exampleLabels: {
      website: '公式サイト URL',
      wifi: 'Wi-Fi 接続',
      vcard: '電子名刺 (vCard)',
      text: 'テキスト',
    },
    contentTypeLabel: 'コンテンツ種別',
    typeLabels: {
      url: 'URL',
      text: 'テキスト',
      wifi: 'Wi-Fi',
      vcard: '電子名刺 (vCard)',
    },
    urlLabel: 'URL（http:// または https:// で始まる形式）',
    urlPlaceholder: 'https://zapbits.xyz/tools',
    textLabel: 'テキスト内容',
    textPlaceholder: 'QRコード化するテキストやメモを入力...',
    wifiSsidLabel: 'ネットワーク名 (SSID)',
    wifiSsidPlaceholder: '例：Home-WiFi-5G',
    wifiEncLabel: '暗号化方式',
    wifiEncOptions: {
      WPA: 'WPA / WPA2 / WPA3',
      WEP: 'WEP',
      nopass: 'なし（オープンネットワーク）',
    },
    wifiPassLabel: 'Wi-Fi パスワード',
    wifiPassPlaceholder: 'Wi-Fi パスワードを入力',
    wifiHiddenLabel: 'ステルス SSID（非公開ネットワーク）',
    vcardNameLabel: '氏名',
    vcardNamePlaceholder: '例：佐藤 健太',
    vcardPhoneLabel: '電話番号',
    vcardPhonePlaceholder: '例：+81 90-1234-5678',
    vcardEmailLabel: 'メールアドレス',
    vcardEmailPlaceholder: '例：kenta@example.com',
    optionsTitle: 'QR 設定・デザイン',
    errorLevelLabel: '誤り訂正レベル',
    errorLevelDescs: {
      L: 'L — 約 7% 復元（最小密度）',
      M: 'M — 約 15% 復元（標準推奨）',
      Q: 'Q — 約 25% 復元（印刷向け）',
      H: 'H — 約 30% 復元（中央ロゴ配置向け）',
    },
    sizeLabel: '出力サイズ',
    fgColorLabel: '前景色（ドット色）',
    bgColorLabel: '背景色',
    resetColorsBtn: '白黒に戻す',
    logoPlaceholderLabel: '中央にロゴ用プレースホルダーを追加（単色角丸スクエア）',
    logoPlaceholderHint: '外部画像を使わず、中央に単色の角丸四角形を描画します。',
    logoLowEccWarning: '中央プレースホルダーを有効にする場合、読み取り安定性のため誤り訂正レベル M / Q / H を推奨します。',
    previewTitle: 'リアルタイム QR プレビュー',
    previewSubtitle: 'ブラウザ上の Canvas でローカル生成（外部送信なし）',
    emptyPreviewText: '有効な入力内容を設定するとここに QR コードが表示されます',
    downloadPngBtn: 'PNG をダウンロード',
    copySvgBtn: 'SVG コードをコピー',
    downloadSvgBtn: 'SVG を保存',
    payloadTitle: 'エンコード文字列',
    svgCodeTitle: 'SVG コード',
    showSvgCode: 'SVG コードを表示',
    hideSvgCode: 'SVG コードを隠す',
    metaVersion: 'バージョン',
    metaMatrix: 'マトリクス',
    metaEcc: '誤り訂正',
    metaPixels: '出力サイズ',
    errors: {
      EMPTY_URL: 'URL を入力してください（例：https://zapbits.xyz/tools）。',
      INVALID_URL: 'URL の形式が正しくありません。http:// または https:// と有効なドメインを含めてください。',
      EMPTY_TEXT: 'QR コードに変換するテキストを入力してください。',
      EMPTY_WIFI_SSID: 'Wi-Fi の SSID を入力してください。',
      MISSING_WIFI_PASSWORD: 'WPA/WEP 暗号化では Wi-Fi パスワードが必要です。オープンネットワークの場合は「なし」を選択してください。',
      EMPTY_VCARD_NAME: 'vCard の氏名を入力してください。',
      INVALID_EMAIL: 'メールアドレスの形式が正しくありません。',
      INVALID_FG_COLOR: '前景色の HEX 形式が正しくありません（例：#000000）。',
      INVALID_BG_COLOR: '背景色の HEX 形式が正しくありません（例：#FFFFFF）。',
      ENCODE_FAILED: 'データ量が上限を超えているか、エンコードに失敗しました。',
    },
  },
}

export default function QrCodeGenerator() {
  const { language } = useI18n()
  const ui = UI_COPY[language]

  const [contentType, setContentType] = useState<QrContentType>('url')
  const [url, setUrl] = useState('https://zapbits.xyz/tools')
  const [text, setText] = useState('')
  const [wifi, setWifi] = useState<WifiConfig>({
    ssid: '',
    encryption: 'WPA',
    password: '',
    hidden: false,
  })
  const [vcard, setVcard] = useState<VCardConfig>({
    name: '',
    phone: '',
    email: '',
  })

  const [errorLevel, setErrorLevel] = useState<QrErrorLevel>('M')
  const [size, setSize] = useState<QrSize>(512)
  const [fgColor, setFgColor] = useState('#111827')
  const [bgColor, setBgColor] = useState('#FFFFFF')
  const [includeLogoPlaceholder, setIncludeLogoPlaceholder] = useState(false)
  const [showSvgCode, setShowSvgCode] = useState(false)

  const canvasRef = useRef<HTMLCanvasElement>(null)

  const result = useMemo(
    () =>
      generateQrCode({
        type: contentType,
        url,
        text,
        wifi,
        vcard,
        errorLevel,
        size,
        fgColor,
        bgColor,
        includeLogoPlaceholder,
      }),
    [contentType, url, text, wifi, vcard, errorLevel, size, fgColor, bgColor, includeLogoPlaceholder]
  )

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    if (result.ok) {
      renderQrToCanvas(canvas, result)
    } else {
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height)
      }
    }
  }, [result])

  const applyExample = (presetId: 'website' | 'wifi' | 'vcard' | 'text') => {
    const preset = QR_EXAMPLES.find(item => item.id === presetId)
    if (!preset) return
    setContentType(preset.type)
    if (preset.type === 'url' && preset.url) {
      setUrl(preset.url)
    } else if (preset.type === 'wifi' && preset.wifi) {
      setWifi({ ...preset.wifi })
    } else if (preset.type === 'vcard' && preset.vcard) {
      setVcard({ ...preset.vcard[language] })
    } else if (preset.type === 'text' && preset.text) {
      setText(preset.text[language])
    }
  }

  const handleDownloadPng = () => {
    if (!result.ok || !canvasRef.current) return
    const dataUrl = canvasRef.current.toDataURL('image/png')
    const link = document.createElement('a')
    link.href = dataUrl
    link.download = `qrcode-${contentType}-${size}px.png`
    link.click()
  }

  const handleDownloadSvg = () => {
    if (!result.ok) return
    const blob = new Blob([result.svg], { type: 'image/svg+xml;charset=utf-8' })
    const objectUrl = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = objectUrl
    link.download = `qrcode-${contentType}-${size}px.svg`
    link.click()
    URL.revokeObjectURL(objectUrl)
  }

  const typeTabs: Array<{ id: QrContentType; icon: typeof Globe }> = [
    { id: 'url', icon: Globe },
    { id: 'text', icon: FileText },
    { id: 'wifi', icon: Wifi },
    { id: 'vcard', icon: Contact },
  ]

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* Quick Examples */}
        <div className="card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
            <Sparkles className="w-4 h-4 text-brand-500" />
            <span>{ui.examplesTitle}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {QR_EXAMPLES.map(example => (
              <button
                key={example.id}
                type="button"
                onClick={() => applyExample(example.id)}
                className="btn-secondary btn-sm"
              >
                {ui.exampleLabels[example.id]}
              </button>
            ))}
          </div>
        </div>

        {/* Main Responsive Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Panel: Inputs & Options */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            {/* Content Type & Fields */}
            <div className="card p-5 sm:p-6 flex flex-col gap-5">
              <div>
                <span className="label">{ui.contentTypeLabel}</span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-1.5">
                  {typeTabs.map(tab => {
                    const Icon = tab.icon
                    const active = contentType === tab.id
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setContentType(tab.id)}
                        className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border text-sm font-medium transition-colors ${
                          active
                            ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                            : 'bg-gray-50 dark:bg-gray-800/70 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{ui.typeLabels[tab.id]}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {contentType === 'url' && (
                <div>
                  <label htmlFor="qr-url-input" className="label">
                    {ui.urlLabel}
                  </label>
                  <input
                    id="qr-url-input"
                    type="url"
                    value={url}
                    onChange={e => setUrl(e.target.value)}
                    placeholder={ui.urlPlaceholder}
                    className="input-field font-mono"
                  />
                </div>
              )}

              {contentType === 'text' && (
                <div>
                  <label htmlFor="qr-text-input" className="label">
                    {ui.textLabel}
                  </label>
                  <textarea
                    id="qr-text-input"
                    value={text}
                    onChange={e => setText(e.target.value)}
                    placeholder={ui.textPlaceholder}
                    rows={5}
                    className="editor-area min-h-[140px]"
                  />
                </div>
              )}

              {contentType === 'wifi' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label htmlFor="qr-wifi-ssid" className="label">
                      {ui.wifiSsidLabel}
                    </label>
                    <input
                      id="qr-wifi-ssid"
                      type="text"
                      value={wifi.ssid}
                      onChange={e => setWifi(prev => ({ ...prev, ssid: e.target.value }))}
                      placeholder={ui.wifiSsidPlaceholder}
                      className="input-field"
                    />
                  </div>

                  <div>
                    <label htmlFor="qr-wifi-enc" className="label">
                      {ui.wifiEncLabel}
                    </label>
                    <select
                      id="qr-wifi-enc"
                      value={wifi.encryption}
                      onChange={e =>
                        setWifi(prev => ({
                          ...prev,
                          encryption: e.target.value as WifiEncryption,
                        }))
                      }
                      className="select-field w-full"
                    >
                      {(['WPA', 'WEP', 'nopass'] as const).map(enc => (
                        <option key={enc} value={enc}>
                          {ui.wifiEncOptions[enc]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="qr-wifi-pass" className="label">
                      {ui.wifiPassLabel}
                    </label>
                    <input
                      id="qr-wifi-pass"
                      type="text"
                      value={wifi.password}
                      disabled={wifi.encryption === 'nopass'}
                      onChange={e => setWifi(prev => ({ ...prev, password: e.target.value }))}
                      placeholder={ui.wifiPassPlaceholder}
                      className="input-field font-mono disabled:opacity-50"
                    />
                  </div>

                  <label className="sm:col-span-2 inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={Boolean(wifi.hidden)}
                      onChange={e => setWifi(prev => ({ ...prev, hidden: e.target.checked }))}
                      className="rounded border-gray-300 dark:border-gray-700 text-brand-600 focus:ring-brand-500"
                    />
                    <span>{ui.wifiHiddenLabel}</span>
                  </label>
                </div>
              )}

              {contentType === 'vcard' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label htmlFor="qr-vcard-name" className="label">
                      {ui.vcardNameLabel}
                    </label>
                    <input
                      id="qr-vcard-name"
                      type="text"
                      value={vcard.name}
                      onChange={e => setVcard(prev => ({ ...prev, name: e.target.value }))}
                      placeholder={ui.vcardNamePlaceholder}
                      className="input-field"
                    />
                  </div>

                  <div>
                    <label htmlFor="qr-vcard-phone" className="label">
                      {ui.vcardPhoneLabel}
                    </label>
                    <input
                      id="qr-vcard-phone"
                      type="tel"
                      value={vcard.phone}
                      onChange={e => setVcard(prev => ({ ...prev, phone: e.target.value }))}
                      placeholder={ui.vcardPhonePlaceholder}
                      className="input-field font-mono"
                    />
                  </div>

                  <div>
                    <label htmlFor="qr-vcard-email" className="label">
                      {ui.vcardEmailLabel}
                    </label>
                    <input
                      id="qr-vcard-email"
                      type="email"
                      value={vcard.email}
                      onChange={e => setVcard(prev => ({ ...prev, email: e.target.value }))}
                      placeholder={ui.vcardEmailPlaceholder}
                      className="input-field font-mono"
                    />
                  </div>
                </div>
              )}

              {/* Validation Error Banner */}
              {'error' in result && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-sm"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{ui.errors[result.error]}</span>
                </div>
              )}
            </div>

            {/* Parameters & Colors */}
            <div className="card p-5 sm:p-6 flex flex-col gap-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-brand-500" />
                  <span>{ui.optionsTitle}</span>
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setFgColor('#000000')
                    setBgColor('#FFFFFF')
                  }}
                  className="btn-ghost btn-sm"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{ui.resetColorsBtn}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="qr-error-level" className="label">
                    {ui.errorLevelLabel}
                  </label>
                  <select
                    id="qr-error-level"
                    value={errorLevel}
                    onChange={e => setErrorLevel(e.target.value as QrErrorLevel)}
                    className="select-field w-full"
                  >
                    {QR_ERROR_LEVELS.map(level => (
                      <option key={level} value={level}>
                        {ui.errorLevelDescs[level]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="label">{ui.sizeLabel}</span>
                  <div className="grid grid-cols-3 gap-2">
                    {QR_SIZES.map(s => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSize(s)}
                        className={`px-3 py-2 rounded-lg border text-xs sm:text-sm font-mono font-medium transition-colors ${
                          size === s
                            ? 'bg-brand-600 text-white border-brand-600'
                            : 'bg-gray-50 dark:bg-gray-800/70 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
                        }`}
                      >
                        {s}px
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="qr-fg-color" className="label">
                    {ui.fgColorLabel}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      aria-label={ui.fgColorLabel}
                      value={/^#([0-9a-fA-F]{6})$/.test(fgColor) ? fgColor : '#000000'}
                      onChange={e => setFgColor(e.target.value.toUpperCase())}
                      className="w-10 h-9 rounded-lg cursor-pointer border p-0.5 bg-transparent shrink-0"
                    />
                    <input
                      id="qr-fg-color"
                      type="text"
                      value={fgColor}
                      onChange={e => setFgColor(e.target.value)}
                      className="input-field font-mono uppercase"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="qr-bg-color" className="label">
                    {ui.bgColorLabel}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      aria-label={ui.bgColorLabel}
                      value={/^#([0-9a-fA-F]{6})$/.test(bgColor) ? bgColor : '#FFFFFF'}
                      onChange={e => setBgColor(e.target.value.toUpperCase())}
                      className="w-10 h-9 rounded-lg cursor-pointer border p-0.5 bg-transparent shrink-0"
                    />
                    <input
                      id="qr-bg-color"
                      type="text"
                      value={bgColor}
                      onChange={e => setBgColor(e.target.value)}
                      className="input-field font-mono uppercase"
                    />
                  </div>
                </div>
              </div>

              {/* Center Logo Placeholder */}
              <div className="pt-2 border-t flex flex-col gap-2">
                <label className="inline-flex items-center gap-2.5 text-sm font-medium text-gray-800 dark:text-gray-200 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={includeLogoPlaceholder}
                    onChange={e => setIncludeLogoPlaceholder(e.target.checked)}
                    className="rounded border-gray-300 dark:border-gray-700 text-brand-600 focus:ring-brand-500"
                  />
                  <span>{ui.logoPlaceholderLabel}</span>
                </label>
                <p className="text-xs text-gray-500 dark:text-gray-400 pl-6">
                  {ui.logoPlaceholderHint}
                </p>
                {includeLogoPlaceholder && errorLevel === 'L' && (
                  <p className="text-xs text-amber-600 dark:text-amber-400 pl-6">
                    {ui.logoLowEccWarning}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Right Panel: Canvas Preview & Export */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <div className="card p-5 sm:p-6 flex flex-col items-center gap-4">
              <div className="w-full text-center">
                <h2 className="text-base font-semibold">{ui.previewTitle}</h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.previewSubtitle}
                </p>
              </div>

              <div className="w-full flex items-center justify-center min-h-[280px] p-4 rounded-xl border bg-gray-50 dark:bg-gray-950/60">
                <canvas
                  ref={canvasRef}
                  className={`rounded-lg shadow-sm border max-w-full h-auto ${
                    result.ok ? 'block' : 'hidden'
                  }`}
                  style={{ width: '256px', height: '256px' }}
                />
                {!result.ok && (
                  <div className="flex flex-col items-center justify-center text-center text-gray-400 gap-2.5 px-4">
                    <QrIcon className="w-12 h-12 stroke-[1.25]" />
                    <span className="text-sm">{ui.emptyPreviewText}</span>
                  </div>
                )}
              </div>

              {result.ok && (
                <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                  <div className="p-2 rounded-lg bg-gray-50 dark:bg-gray-800/70 border">
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">
                      {ui.metaVersion}
                    </div>
                    <div className="text-xs font-mono font-semibold mt-0.5">v{result.version}</div>
                  </div>
                  <div className="p-2 rounded-lg bg-gray-50 dark:bg-gray-800/70 border">
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">
                      {ui.metaMatrix}
                    </div>
                    <div className="text-xs font-mono font-semibold mt-0.5">
                      {result.moduleCount}×{result.moduleCount}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-gray-50 dark:bg-gray-800/70 border">
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">
                      {ui.metaEcc}
                    </div>
                    <div className="text-xs font-mono font-semibold mt-0.5">
                      {result.errorLevel}
                    </div>
                  </div>
                  <div className="p-2 rounded-lg bg-gray-50 dark:bg-gray-800/70 border">
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">
                      {ui.metaPixels}
                    </div>
                    <div className="text-xs font-mono font-semibold mt-0.5">
                      {result.size}×{result.size}
                    </div>
                  </div>
                </div>
              )}

              <div className="w-full flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  disabled={!result.ok}
                  className="btn-primary flex-1"
                >
                  <Download className="w-4 h-4" />
                  <span>
                    {ui.downloadPngBtn} ({size}×{size})
                  </span>
                </button>

                <CopyButton
                  text={result.ok ? result.svg : ''}
                  label={ui.copySvgBtn}
                  className="btn-secondary !px-3.5 !py-2 justify-center"
                />
              </div>

              <div className="w-full flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowSvgCode(v => !v)}
                  disabled={!result.ok}
                  className="btn-ghost btn-sm"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>{showSvgCode ? ui.hideSvgCode : ui.showSvgCode}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadSvg}
                  disabled={!result.ok}
                  className="btn-ghost btn-sm"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{ui.downloadSvgBtn}</span>
                </button>
              </div>
            </div>

            {result.ok && (
              <div className="card p-4 sm:p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    {ui.payloadTitle}
                  </span>
                  <CopyButton text={result.payload} />
                </div>
                <pre className="p-3 rounded-lg bg-gray-50 dark:bg-gray-950/70 border font-mono text-xs whitespace-pre-wrap break-all max-h-40 overflow-y-auto text-gray-800 dark:text-gray-200">
                  {result.payload}
                </pre>

                {showSvgCode && (
                  <div className="flex flex-col gap-2 pt-2 border-t">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        {ui.svgCodeTitle}
                      </span>
                      <CopyButton text={result.svg} />
                    </div>
                    <pre className="p-3 rounded-lg bg-gray-50 dark:bg-gray-950/70 border font-mono text-xs whitespace-pre-wrap break-all max-h-48 overflow-y-auto text-gray-800 dark:text-gray-200">
                      {result.svg}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      <ToolGuide toolId="qr-code-generator" />
    </ToolPage>
  )
}
