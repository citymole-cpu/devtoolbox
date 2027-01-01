import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Filter,
  Info,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Usb,
  XCircle,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  USB_BASE_CLASSES,
  appendUsbEventLog,
  buildUsbFilters,
  classifyUsbError,
  formatHexId,
  formatUsbReport,
  normalizeUsbDevices,
  probeUsbEnvironment,
  type NavigatorWithUsb,
  type NormalizedUsbDevice,
  type UsbConnectionEventLike,
  type UsbDeviceLike,
  type UsbErrorKind,
  type UsbEventKind,
  type UsbEventRecord,
  type UsbFilterField,
  type UsbSupportCheck,
  type UsbSupportStatus,
} from '../../lib/usbTest'

interface UsbLocale {
  privacyBadge: string
  privacyNote: string
  recheckBtn: string
  refreshBtn: string
  copyReportBtn: string
  clearBtn: string
  selectBtn: string
  selectingBtn: string
  statusTitles: Record<UsbSupportStatus, string>
  statusBodies: Record<UsbSupportStatus, string>
  compatTitle: string
  compatRows: Array<{ env: string; support: string; note: string; ok: boolean }>
  statApi: string
  statSecure: string
  statDevices: string
  statMode: string
  readOnlyValue: string
  yes: string
  no: string
  pickerTitle: string
  pickerDesc: string
  filterAll: string
  filterCustom: string
  vendorIdLabel: string
  vendorIdPlaceholder: string
  productIdLabel: string
  productIdPlaceholder: string
  classCodeLabel: string
  classCodeAll: string
  invalidFilterWarn: (fields: string[]) => string
  fieldNames: Record<UsbFilterField, string>
  gestureHint: string
  devicesTitle: string
  emptyTitle: string
  emptyHint: string
  unnamedBadge: string
  vidLabel: string
  pidLabel: string
  mfgLabel: string
  serialLabel: string
  showSerial: string
  hideSerial: string
  usbVerLabel: string
  devVerLabel: string
  classLabel: string
  subclassProtoLabel: string
  openedLabel: string
  configsCountLabel: string
  ifacesCountLabel: string
  endpointsCountLabel: string
  configsSectionTitle: string
  noConfigsText: string
  configItemLabel: (num: number | null) => string
  activeBadge: string
  interfaceLabel: (num: number | null) => string
  claimedBadge: string
  alternateLabel: (num: number | null) => string
  endpointsLabel: string
  noEndpointsText: string
  epNumber: string
  epDirection: string
  epType: string
  epPacketSize: string
  expandDetails: string
  collapseDetails: string
  errorTitles: Record<UsbErrorKind, string>
  errorBodies: Record<UsbErrorKind, string>
  eventLogTitle: string
  eventLogEmpty: string
  clearLogBtn: string
  eventLabels: Record<UsbEventKind, string>
  tipsTitle: string
  tips: string[]
}

const LOCALES: Record<Language, UsbLocale> = {
  'zh-CN': {
    privacyBadge: '只读检测 · 不发送数据 · 零持久化 · 不上传',
    privacyNote:
      '本工具仅读取用户主动授权设备的只读描述符信息（VID/PID、名称、配置与接口清单），绝不打开设备通信、不向设备发送任何数据、不写入 localStorage、不上传任何信息。',
    recheckBtn: '重新检测环境',
    refreshBtn: '刷新已授权设备',
    copyReportBtn: '复制报告',
    clearBtn: '清空视图列表',
    selectBtn: '选择 USB 设备',
    selectingBtn: '等待用户选择…',
    statusTitles: {
      supported: '当前环境支持 WebUSB',
      insecure: '当前不是安全上下文（需要 HTTPS 或 localhost）',
      unsupported: '当前浏览器不支持 WebUSB API',
    },
    statusBodies: {
      supported:
        '已检测到 navigator.usb 接口。请点击下方「选择 USB 设备」按钮（必须由用户手势触发）以授权并查看只读设备信息。',
      insecure:
        'WebUSB 仅在 HTTPS 安全上下文或 localhost 中可用，当前页面无法发起设备选择请求。请通过 HTTPS 访问。',
      unsupported:
        '未检测到 navigator.usb。WebUSB 目前主要支持桌面端及 Android 的 Chromium 系浏览器（Chrome、Edge 等），Firefox、Safari 与 iOS 暂不支持。',
    },
    compatTitle: '浏览器兼容性说明',
    compatRows: [
      { env: '桌面 Chrome / Edge / Chromium (HTTPS)', support: '支持', note: '推荐；支持 requestDevice 与 getDevices', ok: true },
      { env: 'Android Chrome (HTTPS)', support: '支持', note: '需 OTG 转接且系统未独占驱动', ok: true },
      { env: 'Firefox / Safari / iOS 浏览器', support: '不支持', note: '浏览器未实现 navigator.usb', ok: false },
      { env: '系统保留接口（键鼠 HID / U 盘等）', support: '受限', note: '可能被浏览器隐藏或由系统驱动接管', ok: false },
    ],
    statApi: 'WebUSB API',
    statSecure: 'HTTPS 安全上下文',
    statDevices: '已授权设备',
    statMode: '访问模式',
    readOnlyValue: '仅只读',
    yes: '是',
    no: '否',
    pickerTitle: '授权选择设备（必须由用户点击触发）',
    pickerDesc: '选择「全部设备」将列出浏览器允许访问的 USB 设备；也可按厂商 ID（VID）、产品 ID（PID）或设备类代码筛选。',
    filterAll: '全部设备',
    filterCustom: '按条件筛选',
    vendorIdLabel: '厂商 ID（VID，十六进制）',
    vendorIdPlaceholder: '例如 0x046D 或 046D',
    productIdLabel: '产品 ID（PID，十六进制）',
    productIdPlaceholder: '例如 0xC52B 或 C52B',
    classCodeLabel: '设备类代码（Class）',
    classCodeAll: '不限类代码',
    invalidFilterWarn: (fields) => `筛选参数格式无效（需为合法十六进制值）：${fields.join('、')}`,
    fieldNames: {
      vendorId: 'VID',
      productId: 'PID',
      classCode: 'Class',
    },
    gestureHint: '浏览器要求设备选择对话框必须由用户主动点击触发；本页面不会自动弹窗。',
    devicesTitle: '已授权 USB 设备清单（只读）',
    emptyTitle: '暂无已授权设备',
    emptyHint: '点击上方「选择 USB 设备」并在浏览器弹窗中选取设备；若取消弹窗或系统无可用设备，可参考下方排查提示。',
    unnamedBadge: '未命名兜底',
    vidLabel: '厂商 ID（VID）',
    pidLabel: '产品 ID（PID）',
    mfgLabel: '制造商',
    serialLabel: '序列号',
    showSerial: '显示序列号',
    hideSerial: '隐藏序列号',
    usbVerLabel: 'USB 协议版本',
    devVerLabel: '设备版本',
    classLabel: '设备类',
    subclassProtoLabel: '子类 / 协议',
    openedLabel: '已打开通信',
    configsCountLabel: '配置数',
    ifacesCountLabel: '接口数',
    endpointsCountLabel: '端点数',
    configsSectionTitle: '配置、接口与端点清单（只读描述符）',
    noConfigsText: '设备未提供配置描述符信息。',
    configItemLabel: (num) => `配置 #${num ?? '—'}`,
    activeBadge: '当前激活',
    interfaceLabel: (num) => `接口 #${num ?? '—'}`,
    claimedBadge: '已占用',
    alternateLabel: (num) => `备选设置 #${num ?? '—'}`,
    endpointsLabel: '端点列表',
    noEndpointsText: '无端点描述符（仅控制端点 0）。',
    epNumber: '端点号',
    epDirection: '方向',
    epType: '传输类型',
    epPacketSize: '最大包大小',
    expandDetails: '展开配置与接口详情',
    collapseDetails: '收起配置与接口详情',
    errorTitles: {
      cancelled: '未选择设备或已取消授权',
      'permission-denied': '权限被拒绝或受限',
      unsupported: '当前环境不支持此操作',
      'invalid-input': '筛选条件无效',
      'invalid-state': '设备或接口状态异常',
      network: '设备访问异常',
      unknown: '操作未完成',
    },
    errorBodies: {
      cancelled: '你关闭了设备选择框，或当前筛选条件下未找到可访问的 USB 设备。可切换为「全部设备」后重试。',
      'permission-denied': '浏览器或操作系统拒绝了访问权限（请确认通过用户点击触发，且设备未被系统安全策略拦截）。',
      unsupported: '当前浏览器不支持 WebUSB 或所需接口。请改用桌面端 Chrome / Edge 并通过 HTTPS 访问。',
      'invalid-input': '请检查 VID / PID（0x0000–0xFFFF）与 Class（0x00–0xFF）输入是否为合法十六进制。',
      'invalid-state': '浏览器报告当前状态不可用，请尝试重新插拔设备后重试。',
      network: '读取设备信息时出现连接错误，请确认线缆连接正常。',
      unknown: '未能完成 USB 设备读取，请确认浏览器权限及设备连接状态。',
    },
    eventLogTitle: '本次会话事件日志（仅内存）',
    eventLogEmpty: '暂无事件记录。',
    clearLogBtn: '清空日志',
    eventLabels: {
      check: '环境检测',
      'request-start': '打开设备选择器',
      'device-selected': '已授权设备',
      'request-cancelled': '已取消/未选择',
      'devices-refreshed': '已刷新列表',
      'device-connected': '检测到设备接入',
      'device-disconnected': '检测到设备断开',
      cleared: '已清空视图列表',
      error: '操作异常',
    },
    tipsTitle: '使用说明与常见排查',
    tips: [
      '「清空视图列表」仅清除当前页面内存中的展示记录；如需撤销浏览器已授予的站点 USB 权限，请在地址栏站点设置中手动移除。',
      '部分设备（如鼠标、键盘、U 盘、网卡）属于操作系统受保护或已绑定驱动的类，浏览器可能不会在选择器中列出，这是正常的安全机制。',
      '在 Windows 上，某些自定义 USB 设备可能需要 WinUSB 驱动；在 Linux 上，可能需要配置对应的 udev 规则才能被浏览器读取。',
      '本工具全程不调用 open()、claimInterface() 或任何写入/传输指令，确保不对设备产生副作用。',
    ],
  },
  'en-US': {
    privacyBadge: 'Read-Only · Zero Data Sent · Zero Persistence · No Upload',
    privacyNote:
      'This tool only reads descriptor metadata of USB devices you explicitly authorize (VID/PID, names, configurations, and interfaces). It never opens a device session, sends any data to devices, writes to localStorage, or uploads anything.',
    recheckBtn: 'Recheck Environment',
    refreshBtn: 'Refresh Authorized',
    copyReportBtn: 'Copy Report',
    clearBtn: 'Clear View List',
    selectBtn: 'Select USB Device',
    selectingBtn: 'Waiting for picker…',
    statusTitles: {
      supported: 'WebUSB is supported in this environment',
      insecure: 'Insecure context (HTTPS or localhost required)',
      unsupported: 'WebUSB API is not supported in this browser',
    },
    statusBodies: {
      supported:
        'navigator.usb is available. Click "Select USB Device" below (must be triggered by a user gesture) to authorize a device and inspect its read-only descriptors.',
      insecure:
        'WebUSB only works in secure contexts (HTTPS or localhost). Open this page over HTTPS to request a USB device.',
      unsupported:
        'navigator.usb was not detected. WebUSB is primarily supported in Chromium-based browsers (Chrome, Edge) on desktop and Android. Firefox, Safari, and iOS do not support it.',
    },
    compatTitle: 'Browser Compatibility',
    compatRows: [
      { env: 'Desktop Chrome / Edge / Chromium (HTTPS)', support: 'Supported', note: 'Recommended; supports requestDevice & getDevices', ok: true },
      { env: 'Android Chrome (HTTPS)', support: 'Supported', note: 'Requires OTG adapter and unclaimed driver', ok: true },
      { env: 'Firefox / Safari / iOS Browsers', support: 'Unsupported', note: 'navigator.usb is not implemented', ok: false },
      { env: 'OS-protected classes (HID / Mass Storage)', support: 'Restricted', note: 'May be hidden or claimed by OS drivers', ok: false },
    ],
    statApi: 'WebUSB API',
    statSecure: 'Secure Context (HTTPS)',
    statDevices: 'Authorized Devices',
    statMode: 'Access Mode',
    readOnlyValue: 'Read-Only',
    yes: 'Yes',
    no: 'No',
    pickerTitle: 'Authorize a Device (User Gesture Required)',
    pickerDesc: 'Choose "All Devices" to list browser-accessible USB devices, or filter by Vendor ID (VID), Product ID (PID), or Class code.',
    filterAll: 'All Devices',
    filterCustom: 'Filter',
    vendorIdLabel: 'Vendor ID (VID, hex)',
    vendorIdPlaceholder: 'e.g. 0x046D or 046D',
    productIdLabel: 'Product ID (PID, hex)',
    productIdPlaceholder: 'e.g. 0xC52B or C52B',
    classCodeLabel: 'Device Class Code',
    classCodeAll: 'Any Class',
    invalidFilterWarn: (fields) => `Invalid hexadecimal filter value(s): ${fields.join(', ')}`,
    fieldNames: {
      vendorId: 'VID',
      productId: 'PID',
      classCode: 'Class',
    },
    gestureHint: 'Browsers require the USB chooser dialog to be opened directly from a user click. This page never auto-prompts.',
    devicesTitle: 'Authorized USB Devices (Read-Only)',
    emptyTitle: 'No authorized devices yet',
    emptyHint: 'Click "Select USB Device" above and choose a device in the browser dialog. If you cancel or see no devices, check the troubleshooting notes below.',
    unnamedBadge: 'Fallback name',
    vidLabel: 'Vendor ID (VID)',
    pidLabel: 'Product ID (PID)',
    mfgLabel: 'Manufacturer',
    serialLabel: 'Serial Number',
    showSerial: 'Show serial',
    hideSerial: 'Hide serial',
    usbVerLabel: 'USB Spec Version',
    devVerLabel: 'Device Version',
    classLabel: 'Device Class',
    subclassProtoLabel: 'Subclass / Protocol',
    openedLabel: 'Session Opened',
    configsCountLabel: 'Configs',
    ifacesCountLabel: 'Interfaces',
    endpointsCountLabel: 'Endpoints',
    configsSectionTitle: 'Configurations, Interfaces & Endpoints (Read-Only)',
    noConfigsText: 'No configuration descriptors reported.',
    configItemLabel: (num) => `Configuration #${num ?? '—'}`,
    activeBadge: 'Active',
    interfaceLabel: (num) => `Interface #${num ?? '—'}`,
    claimedBadge: 'Claimed',
    alternateLabel: (num) => `Alternate #${num ?? '—'}`,
    endpointsLabel: 'Endpoints',
    noEndpointsText: 'No endpoint descriptors (control endpoint 0 only).',
    epNumber: 'Number',
    epDirection: 'Direction',
    epType: 'Type',
    epPacketSize: 'Max Packet Size',
    expandDetails: 'Show configuration & interface details',
    collapseDetails: 'Hide configuration & interface details',
    errorTitles: {
      cancelled: 'Selection cancelled or no device chosen',
      'permission-denied': 'Permission denied or restricted',
      unsupported: 'Operation not supported',
      'invalid-input': 'Invalid filter input',
      'invalid-state': 'Invalid device state',
      network: 'Device access error',
      unknown: 'Operation did not complete',
    },
    errorBodies: {
      cancelled: 'The device chooser was dismissed, or no matching USB devices were found. Try switching to "All Devices" and retry.',
      'permission-denied': 'The browser or OS blocked access. Ensure this was triggered by a direct click and is not blocked by system policy.',
      unsupported: 'WebUSB is not supported here. Please use desktop Chrome or Edge over HTTPS.',
      'invalid-input': 'Check that VID / PID (0x0000–0xFFFF) and Class (0x00–0xFF) are valid hexadecimal values.',
      'invalid-state': 'The browser reported an invalid state. Try reconnecting the USB device and retrying.',
      network: 'A communication error occurred while reading device info. Check the cable connection.',
      unknown: 'Could not read USB device details. Please verify browser permissions and connection.',
    },
    eventLogTitle: 'Session Event Log (In-Memory Only)',
    eventLogEmpty: 'No events yet.',
    clearLogBtn: 'Clear Log',
    eventLabels: {
      check: 'Environment check',
      'request-start': 'Opened device picker',
      'device-selected': 'Device authorized',
      'request-cancelled': 'Picker cancelled',
      'devices-refreshed': 'List refreshed',
      'device-connected': 'Device connected',
      'device-disconnected': 'Device disconnected',
      cleared: 'View list cleared',
      error: 'Error',
    },
    tipsTitle: 'Usage & Troubleshooting',
    tips: [
      '"Clear View List" only clears the in-memory list on this page. To revoke site USB permissions permanently, remove them from your browser address bar site settings.',
      'Protected or OS-bound classes (keyboards, mice, mass storage drives, network adapters) may be intentionally hidden by browser security policies.',
      'On Windows, custom USB devices may require a WinUSB driver; on Linux, appropriate udev rules may be needed for browser access.',
      'This tool never calls open(), claimInterface(), or any write/transfer method, so it cannot alter device state.',
    ],
  },
  'ja-JP': {
    privacyBadge: '読取専用 · データ送信なし · 保存なし · アップロードなし',
    privacyNote:
      '本ツールはユーザーが許可した USB デバイスの読取専用記述子（VID/PID、名称、構成、インタフェース一覧）のみを表示します。デバイスの open、データ送信、localStorage 保存、外部送信は一切行いません。',
    recheckBtn: '環境を再確認',
    refreshBtn: '許可済み一覧を更新',
    copyReportBtn: 'レポートをコピー',
    clearBtn: '表示リストを消去',
    selectBtn: 'USB デバイスを選択',
    selectingBtn: '選択ダイアログ待機中…',
    statusTitles: {
      supported: '現在の環境は WebUSB に対応しています',
      insecure: 'セキュア環境ではありません（HTTPS または localhost が必要）',
      unsupported: 'このブラウザは WebUSB API に非対応です',
    },
    statusBodies: {
      supported:
        'navigator.usb を検出しました。下の「USB デバイスを選択」ボタンをクリックして（ユーザー操作必須）、デバイスを許可し読取専用情報を確認できます。',
      insecure:
        'WebUSB は HTTPS または localhost のセキュア環境でのみ利用できます。HTTPS 経由でアクセスしてください。',
      unsupported:
        'navigator.usb が見つかりません。WebUSB は主にデスクトップおよび Android の Chromium 系ブラウザ（Chrome、Edge など）で動作し、Firefox・Safari・iOS は非対応です。',
    },
    compatTitle: 'ブラウザ互換性',
    compatRows: [
      { env: 'デスクトップ Chrome / Edge / Chromium (HTTPS)', support: '対応', note: '推奨（requestDevice / getDevices 対応）', ok: true },
      { env: 'Android Chrome (HTTPS)', support: '対応', note: 'OTG 変換が必要、OS 専有ドライバ除く', ok: true },
      { env: 'Firefox / Safari / iOS ブラウザ', support: '非対応', note: 'navigator.usb 未実装', ok: false },
      { env: 'OS 保護クラス（HID / マスストレージ等）', support: '制限あり', note: 'ブラウザで非表示または OS 制御', ok: false },
    ],
    statApi: 'WebUSB API',
    statSecure: 'セキュア環境（HTTPS）',
    statDevices: '許可済みデバイス',
    statMode: 'アクセスモード',
    readOnlyValue: '読取専用',
    yes: 'はい',
    no: 'いいえ',
    pickerTitle: 'デバイスを許可して選択（ボタン操作必須）',
    pickerDesc: '「すべてのデバイス」はブラウザが許可する USB デバイスを表示します。VID / PID / クラスコードでの絞り込みも可能です。',
    filterAll: 'すべてのデバイス',
    filterCustom: '条件で絞り込む',
    vendorIdLabel: 'ベンダー ID（VID・16進）',
    vendorIdPlaceholder: '例: 0x046D または 046D',
    productIdLabel: 'プロダクト ID（PID・16進）',
    productIdPlaceholder: '例: 0xC52B または C52B',
    classCodeLabel: 'デバイスクラスコード',
    classCodeAll: '指定なし',
    invalidFilterWarn: (fields) => `無効な 16 進フィルター値: ${fields.join('、')}`,
    fieldNames: {
      vendorId: 'VID',
      productId: 'PID',
      classCode: 'Class',
    },
    gestureHint: 'ブラウザの仕様上、選択ダイアログはユーザー操作によってのみ開けます。自動では表示されません。',
    devicesTitle: '許可済み USB デバイス一覧（読取専用）',
    emptyTitle: '許可済みデバイスがありません',
    emptyHint: '上の「USB デバイスを選択」を押してダイアログから選択してください。キャンセルした場合や表示されない場合は下の案内を確認してください。',
    unnamedBadge: '代替名称',
    vidLabel: 'ベンダー ID（VID）',
    pidLabel: 'プロダクト ID（PID）',
    mfgLabel: 'メーカー',
    serialLabel: 'シリアル番号',
    showSerial: 'シリアル表示',
    hideSerial: 'シリアル非表示',
    usbVerLabel: 'USB 規格バージョン',
    devVerLabel: 'デバイスバージョン',
    classLabel: 'デバイスクラス',
    subclassProtoLabel: 'サブクラス / プロトコル',
    openedLabel: '通信オープン状態',
    configsCountLabel: '構成数',
    ifacesCountLabel: 'インタフェース数',
    endpointsCountLabel: 'エンドポイント数',
    configsSectionTitle: '構成・インタフェース・エンドポイント（読取専用）',
    noConfigsText: '構成記述子はありません。',
    configItemLabel: (num) => `構成 #${num ?? '—'}`,
    activeBadge: 'アクティブ',
    interfaceLabel: (num) => `インタフェース #${num ?? '—'}`,
    claimedBadge: '使用中',
    alternateLabel: (num) => `代替設定 #${num ?? '—'}`,
    endpointsLabel: 'エンドポイント',
    noEndpointsText: 'エンドポイント記述子はありません（制御エンドポイント 0 のみ）。',
    epNumber: '番号',
    epDirection: '方向',
    epType: '転送種別',
    epPacketSize: '最大パケット長',
    expandDetails: '構成・インタフェース詳細を展開',
    collapseDetails: '構成・インタフェース詳細を折りたたむ',
    errorTitles: {
      cancelled: '選択がキャンセルされたか未選択です',
      'permission-denied': '権限が拒否・制限されました',
      unsupported: 'この操作は非対応です',
      'invalid-input': 'フィルター値が無効です',
      'invalid-state': 'デバイス状態が無効です',
      network: 'アクセスエラー',
      unknown: '操作を完了できませんでした',
    },
    errorBodies: {
      cancelled: '選択ダイアログが閉じられたか、条件に一致する USB デバイスが見つかりませんでした。「すべてのデバイス」でお試しください。',
      'permission-denied': 'ブラウザまたは OS がアクセスを拒否しました。ボタン操作で開き、システムポリシー制限をご確認ください。',
      unsupported: 'WebUSB に対応していません。デスクトップ Chrome / Edge で HTTPS 経由にてご利用ください。',
      'invalid-input': 'VID / PID（0x0000〜0xFFFF）および Class（0x00〜0xFF）に有効な 16 進値を入力してください。',
      'invalid-state': 'ブラウザが無効な状態を報告しました。USB デバイスを挿し直してからお試しください。',
      network: 'デバイス情報取得中にエラーが発生しました。接続状態を確認してください。',
      unknown: 'USB デバイス情報を取得できませんでした。権限と接続状態をご確認ください。',
    },
    eventLogTitle: 'セッションイベントログ（メモリのみ）',
    eventLogEmpty: 'イベントはまだありません。',
    clearLogBtn: 'ログを消去',
    eventLabels: {
      check: '環境チェック',
      'request-start': '選択ダイアログを起動',
      'device-selected': 'デバイスを許可',
      'request-cancelled': 'キャンセル／未選択',
      'devices-refreshed': '一覧を更新',
      'device-connected': '接続を検出',
      'device-disconnected': '切断を検出',
      cleared: '表示リストを消去',
      error: 'エラー',
    },
    tipsTitle: '使い方とトラブルシューティング',
    tips: [
      '「表示リストを消去」は画面内のメモリ表示のみを消去します。ブラウザのサイト許可を取り消す場合はアドレスバーのサイト設定から削除してください。',
      'キーボード・マウス・ストレージなど OS が保護・制御するクラスはセキュリティ上、選択一覧に表示されないことがあります。',
      'Windows ではカスタム USB デバイスに WinUSB ドライバ、Linux では udev ルールの設定が必要になる場合があります。',
      '本ツールは open() や claimInterface()、書込転送を一切呼ばないため、デバイス状態を変更しません。',
    ],
  },
}

function getTimeLabel(): string {
  const d = new Date()
  return d.toTimeString().slice(0, 8)
}

function getEnv(): { nav: NavigatorWithUsb | undefined; secure: boolean } {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return { nav: undefined, secure: false }
  }
  return {
    nav: navigator as unknown as NavigatorWithUsb,
    secure: window.isSecureContext === true,
  }
}

export function UsbTest() {
  const { language } = useI18n()
  const locale = LOCALES[language] ?? LOCALES['zh-CN']

  const [support, setSupport] = useState<UsbSupportCheck>({
    status: 'unsupported',
    hasApi: false,
    hasGetDevices: false,
    hasRequestDevice: false,
    isSecureContext: false,
  })
  const [rawDevices, setRawDevices] = useState<UsbDeviceLike[]>([])
  const [isSelecting, setIsSelecting] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [filterMode, setFilterMode] = useState<'all' | 'custom'>('all')
  const [vendorInput, setVendorInput] = useState('')
  const [productInput, setProductInput] = useState('')
  const [classInput, setClassInput] = useState('')
  const [lastError, setLastError] = useState<{ kind: UsbErrorKind; detail: string } | null>(null)
  const [expandedKeys, setExpandedKeys] = useState<Record<string, boolean>>({})
  const [showSerialKeys, setShowSerialKeys] = useState<Record<string, boolean>>({})
  const [events, setEvents] = useState<UsbEventRecord[]>([])

  const eventSeqRef = useRef(1)

  const pushEvent = useCallback((kind: UsbEventKind, detail: string) => {
    const id = eventSeqRef.current++
    setEvents((prev) => appendUsbEventLog(prev, { id, time: getTimeLabel(), kind, detail }, 30))
  }, [])

  const devices = useMemo<NormalizedUsbDevice[]>(
    () => normalizeUsbDevices(rawDevices, language),
    [rawDevices, language]
  )

  const filterCheck = useMemo(
    () =>
      filterMode === 'custom'
        ? buildUsbFilters({
            vendorId: vendorInput,
            productId: productInput,
            classCode: classInput,
          })
        : { filters: [], invalidFields: [] as UsbFilterField[], isEmpty: true },
    [filterMode, vendorInput, productInput, classInput]
  )

  const runProbe = useCallback(
    async (recordEvent = true) => {
      const { nav, secure } = getEnv()
      setIsRefreshing(true)
      try {
        const result = await probeUsbEnvironment(nav, secure)
        setSupport({
          status: result.status,
          hasApi: result.hasApi,
          hasGetDevices: result.hasGetDevices,
          hasRequestDevice: result.hasRequestDevice,
          isSecureContext: result.isSecureContext,
        })
        if (result.status === 'supported' && result.hasGetDevices && !result.getDevicesError) {
          setRawDevices(result.devices)
        }
        if (recordEvent) {
          pushEvent('check', `${result.status} (${result.devices.length})`)
        }
      } finally {
        setIsRefreshing(false)
      }
    },
    [pushEvent]
  )

  useEffect(() => {
    void runProbe(true)
  }, [runProbe])

  useEffect(() => {
    const { nav, secure } = getEnv()
    if (!secure || !nav?.usb || typeof nav.usb.addEventListener !== 'function') return
    const usb = nav.usb

    const onConnect = (evt: UsbConnectionEventLike) => {
      const dev = evt?.device
      if (!dev) return
      setRawDevices((prev) => (prev.includes(dev) ? prev : [...prev, dev]))
      const vid = formatHexId(dev.vendorId, 4) ?? '—'
      const pid = formatHexId(dev.productId, 4) ?? '—'
      pushEvent('device-connected', `${vid}:${pid}`)
    }

    const onDisconnect = (evt: UsbConnectionEventLike) => {
      const dev = evt?.device
      if (!dev) return
      setRawDevices((prev) => prev.filter((item) => item !== dev))
      const vid = formatHexId(dev.vendorId, 4) ?? '—'
      const pid = formatHexId(dev.productId, 4) ?? '—'
      pushEvent('device-disconnected', `${vid}:${pid}`)
    }

    usb.addEventListener('connect', onConnect)
    usb.addEventListener('disconnect', onDisconnect)
    return () => {
      usb.removeEventListener?.('connect', onConnect)
      usb.removeEventListener?.('disconnect', onDisconnect)
    }
  }, [support.status, pushEvent])

  const handleRefreshAuthorized = useCallback(async () => {
    const { nav, secure } = getEnv()
    if (!secure || !nav?.usb || typeof nav.usb.getDevices !== 'function') return
    setIsRefreshing(true)
    setLastError(null)
    try {
      const list = await nav.usb.getDevices()
      const valid = Array.isArray(list) ? list : []
      setRawDevices(valid)
      pushEvent('devices-refreshed', `${valid.length}`)
    } catch (err) {
      const kind = classifyUsbError(err)
      const detail = err instanceof Error ? err.message : String(err ?? '')
      setLastError({ kind, detail })
      pushEvent('error', `${kind}: ${detail}`)
    } finally {
      setIsRefreshing(false)
    }
  }, [pushEvent])

  const handleSelectDevice = useCallback(async () => {
    const { nav, secure } = getEnv()
    setLastError(null)

    if (!secure) {
      setLastError({ kind: 'unsupported', detail: 'insecure context' })
      pushEvent('error', 'insecure context')
      return
    }
    if (!nav?.usb || typeof nav.usb.requestDevice !== 'function') {
      setLastError({ kind: 'unsupported', detail: 'navigator.usb.requestDevice missing' })
      pushEvent('error', 'navigator.usb.requestDevice missing')
      return
    }
    if (filterMode === 'custom' && filterCheck.invalidFields.length > 0) {
      setLastError({ kind: 'invalid-input', detail: filterCheck.invalidFields.join(', ') })
      pushEvent('error', `invalid filter: ${filterCheck.invalidFields.join(', ')}`)
      return
    }

    setIsSelecting(true)
    pushEvent('request-start', filterMode === 'custom' ? 'filtered' : 'all')
    try {
      const selected = await nav.usb.requestDevice({ filters: filterCheck.filters })
      if (selected && typeof selected === 'object') {
        setRawDevices((prev) => (prev.includes(selected) ? prev : [selected, ...prev]))
        const vid = formatHexId(selected.vendorId, 4) ?? '—'
        const pid = formatHexId(selected.productId, 4) ?? '—'
        const name = typeof selected.productName === 'string' && selected.productName.trim()
          ? selected.productName.trim()
          : `${vid}:${pid}`
        pushEvent('device-selected', `${name} (${vid}:${pid})`)
      }
    } catch (err) {
      const kind = classifyUsbError(err)
      const detail = err instanceof Error ? err.message : String(err ?? '')
      setLastError({ kind, detail })
      if (kind === 'cancelled') {
        pushEvent('request-cancelled', detail || 'cancelled')
      } else {
        pushEvent('error', `${kind}: ${detail}`)
      }
    } finally {
      setIsSelecting(false)
    }
  }, [filterCheck, filterMode, pushEvent])

  const handleClearList = useCallback(() => {
    setRawDevices([])
    setExpandedKeys({})
    setShowSerialKeys({})
    setLastError(null)
    pushEvent('cleared', '0')
  }, [pushEvent])

  const toggleExpand = useCallback((key: string) => {
    setExpandedKeys((prev) => ({ ...prev, [key]: !prev[key] }))
  }, [])

  const toggleSerial = useCallback((key: string) => {
    setShowSerialKeys((prev) => ({ ...prev, [key]: !prev[key] }))
  }, [])

  const reportText = useMemo(
    () =>
      formatUsbReport({
        locale: language,
        timestamp: new Date().toISOString(),
        support,
        devices,
        includeSerial: false,
      }),
    [language, support, devices]
  )

  const bannerTone =
    support.status === 'supported'
      ? 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/80 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
      : support.status === 'insecure'
        ? 'border-amber-200 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200'
        : 'border-rose-200 dark:border-rose-800/70 bg-rose-50/80 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200'

  const StatusIcon =
    support.status === 'supported'
      ? CheckCircle2
      : support.status === 'insecure'
        ? AlertTriangle
        : XCircle

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* Privacy & Read-Only Banner */}
        <div className="rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/30 px-4 py-3 flex flex-col gap-1.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-blue-800 dark:text-blue-200">
            <ShieldCheck className="w-4 h-4 flex-shrink-0" />
            <span>{locale.privacyBadge}</span>
          </div>
          <p className="text-xs leading-relaxed text-blue-700/90 dark:text-blue-300/90">
            {locale.privacyNote}
          </p>
        </div>

        {/* Compatibility Banner */}
        <div className={`rounded-xl border px-4 py-4 flex flex-col gap-3 ${bannerTone}`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <StatusIcon className="w-5 h-5 mt-0.5 flex-shrink-0" />
              <div className="min-w-0">
                <h2 className="text-sm font-semibold">{locale.statusTitles[support.status]}</h2>
                <p className="text-xs leading-relaxed mt-1 opacity-90">
                  {locale.statusBodies[support.status]}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                type="button"
                onClick={() => void runProbe(true)}
                disabled={isRefreshing}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-current/20 bg-white/70 dark:bg-gray-900/60 hover:bg-white dark:hover:bg-gray-900 text-xs font-medium transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>{locale.recheckBtn}</span>
              </button>
              <CopyButton text={reportText} label={locale.copyReportBtn} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-1">
            {locale.compatRows.map((row) => (
              <div
                key={row.env}
                className="rounded-lg border border-black/5 dark:border-white/10 bg-white/60 dark:bg-gray-900/40 px-3 py-2 text-xs"
              >
                <div className="flex items-center justify-between gap-2 font-medium">
                  <span className="truncate">{row.env}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[11px] flex-shrink-0 ${
                      row.ok
                        ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300'
                        : 'bg-gray-200 dark:bg-gray-800 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    {row.support}
                  </span>
                </div>
                <p className="mt-1 opacity-80 leading-snug">{row.note}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Summary KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
            <div className="text-xs text-gray-500 dark:text-gray-400">{locale.statApi}</div>
            <div className="mt-1 text-lg font-semibold flex items-center gap-1.5">
              {support.hasRequestDevice ? (
                <span className="text-emerald-600 dark:text-emerald-400">{locale.yes}</span>
              ) : (
                <span className="text-rose-600 dark:text-rose-400">{locale.no}</span>
              )}
            </div>
          </div>
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
            <div className="text-xs text-gray-500 dark:text-gray-400">{locale.statSecure}</div>
            <div className="mt-1 text-lg font-semibold">
              {support.isSecureContext ? (
                <span className="text-emerald-600 dark:text-emerald-400">{locale.yes}</span>
              ) : (
                <span className="text-amber-600 dark:text-amber-400">{locale.no}</span>
              )}
            </div>
          </div>
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
            <div className="text-xs text-gray-500 dark:text-gray-400">{locale.statDevices}</div>
            <div className="mt-1 text-lg font-semibold font-mono">{devices.length}</div>
          </div>
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
            <div className="text-xs text-gray-500 dark:text-gray-400">{locale.statMode}</div>
            <div className="mt-1 text-lg font-semibold text-blue-600 dark:text-blue-400">
              {locale.readOnlyValue}
            </div>
          </div>
        </div>

        {/* Device Picker Controls */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold flex items-center gap-2">
                <Usb className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                <span>{locale.pickerTitle}</span>
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{locale.pickerDesc}</p>
            </div>
            <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 p-0.5 bg-gray-50 dark:bg-gray-950">
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  filterMode === 'all'
                    ? 'bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 shadow-sm'
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                }`}
              >
                {locale.filterAll}
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('custom')}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  filterMode === 'custom'
                    ? 'bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 shadow-sm'
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                }`}
              >
                <Filter className="w-3 h-3" />
                <span>{locale.filterCustom}</span>
              </button>
            </div>
          </div>

          {filterMode === 'custom' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
              <label className="flex flex-col gap-1 text-xs">
                <span className="text-gray-600 dark:text-gray-300 font-medium">
                  {locale.vendorIdLabel}
                </span>
                <input
                  type="text"
                  value={vendorInput}
                  onChange={(e) => setVendorInput(e.target.value)}
                  placeholder={locale.vendorIdPlaceholder}
                  className="input-field font-mono text-xs"
                  spellCheck={false}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs">
                <span className="text-gray-600 dark:text-gray-300 font-medium">
                  {locale.productIdLabel}
                </span>
                <input
                  type="text"
                  value={productInput}
                  onChange={(e) => setProductInput(e.target.value)}
                  placeholder={locale.productIdPlaceholder}
                  className="input-field font-mono text-xs"
                  spellCheck={false}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs">
                <span className="text-gray-600 dark:text-gray-300 font-medium">
                  {locale.classCodeLabel}
                </span>
                <select
                  value={classInput}
                  onChange={(e) => setClassInput(e.target.value)}
                  className="select-field w-full text-xs"
                >
                  <option value="">{locale.classCodeAll}</option>
                  {USB_BASE_CLASSES.map((c) => {
                    const hex = formatHexId(c.code, 2) ?? ''
                    return (
                      <option key={c.code} value={hex}>
                        {hex} — {c.labels[language] ?? c.labels['zh-CN']}
                      </option>
                    )
                  })}
                </select>
              </label>
            </div>
          )}

          {filterMode === 'custom' && filterCheck.invalidFields.length > 0 && (
            <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>
                {locale.invalidFilterWarn(
                  filterCheck.invalidFields.map((f) => locale.fieldNames[f])
                )}
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void handleSelectDevice()}
              disabled={support.status !== 'supported' || isSelecting}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 disabled:bg-gray-300 dark:disabled:bg-gray-700 text-white disabled:text-gray-500 dark:disabled:text-gray-400 text-sm font-medium transition-colors"
            >
              <Usb className={`w-4 h-4 ${isSelecting ? 'animate-pulse' : ''}`} />
              <span>{isSelecting ? locale.selectingBtn : locale.selectBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleRefreshAuthorized()}
              disabled={support.status !== 'supported' || !support.hasGetDevices || isRefreshing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 text-sm font-medium transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>{locale.refreshBtn}</span>
            </button>

            {devices.length > 0 && (
              <button
                type="button"
                onClick={handleClearList}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-200 dark:hover:border-rose-800 text-sm font-medium transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                <span>{locale.clearBtn}</span>
              </button>
            )}
          </div>

          <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 flex-shrink-0" />
            <span>{locale.gestureHint}</span>
          </p>

          {lastError && (
            <div
              className={`rounded-lg border px-3.5 py-3 text-xs flex items-start gap-2.5 ${
                lastError.kind === 'cancelled'
                  ? 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 text-gray-700 dark:text-gray-300'
                  : 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
              }`}
            >
              {lastError.kind === 'cancelled' ? (
                <Info className="w-4 h-4 mt-0.5 flex-shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              )}
              <div className="min-w-0">
                <div className="font-semibold">{locale.errorTitles[lastError.kind]}</div>
                <p className="mt-0.5 leading-relaxed">{locale.errorBodies[lastError.kind]}</p>
                {lastError.detail && (
                  <p className="mt-1 font-mono text-[11px] opacity-75 break-all">
                    {lastError.detail}
                  </p>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Authorized Devices List */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold">{locale.devicesTitle}</h2>
            <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
              {devices.length}
            </span>
          </div>

          {devices.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-300 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-900/40 px-6 py-10 text-center">
              <Usb className="w-8 h-8 mx-auto text-gray-400 dark:text-gray-500" />
              <p className="mt-3 text-sm font-medium text-gray-700 dark:text-gray-300">
                {locale.emptyTitle}
              </p>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 max-w-xl mx-auto leading-relaxed">
                {locale.emptyHint}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {devices.map((dev) => {
                const expanded = expandedKeys[dev.key] ?? true
                const showSerial = showSerialKeys[dev.key] === true
                return (
                  <article
                    key={dev.key}
                    className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden"
                  >
                    <div className="p-5 flex flex-col gap-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-semibold break-words">
                              {dev.productName}
                            </h3>
                            {dev.isUnnamed && (
                              <span className="px-2 py-0.5 rounded text-[11px] bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300">
                                {locale.unnamedBadge}
                              </span>
                            )}
                            <span className="px-2 py-0.5 rounded font-mono text-[11px] bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                              {dev.vendorIdHex} : {dev.productIdHex}
                            </span>
                          </div>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                            {locale.mfgLabel}: {dev.manufacturerName}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 text-xs">
                          <span className="px-2 py-1 rounded-md bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                            {locale.configsCountLabel}: <strong className="font-mono">{dev.configurationCount}</strong>
                          </span>
                          <span className="px-2 py-1 rounded-md bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                            {locale.ifacesCountLabel}: <strong className="font-mono">{dev.interfaceCount}</strong>
                          </span>
                          <span className="px-2 py-1 rounded-md bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                            {locale.endpointsCountLabel}: <strong className="font-mono">{dev.endpointCount}</strong>
                          </span>
                        </div>
                      </div>

                      {/* Metadata Grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
                        <div className="rounded-lg bg-gray-50 dark:bg-gray-950 px-3 py-2">
                          <div className="text-gray-500 dark:text-gray-400">{locale.vidLabel}</div>
                          <div className="font-mono font-semibold mt-0.5">{dev.vendorIdHex}</div>
                        </div>
                        <div className="rounded-lg bg-gray-50 dark:bg-gray-950 px-3 py-2">
                          <div className="text-gray-500 dark:text-gray-400">{locale.pidLabel}</div>
                          <div className="font-mono font-semibold mt-0.5">{dev.productIdHex}</div>
                        </div>
                        <div className="rounded-lg bg-gray-50 dark:bg-gray-950 px-3 py-2">
                          <div className="text-gray-500 dark:text-gray-400">{locale.usbVerLabel}</div>
                          <div className="font-mono font-semibold mt-0.5">{dev.usbVersion ?? '—'}</div>
                        </div>
                        <div className="rounded-lg bg-gray-50 dark:bg-gray-950 px-3 py-2">
                          <div className="text-gray-500 dark:text-gray-400">{locale.devVerLabel}</div>
                          <div className="font-mono font-semibold mt-0.5">{dev.deviceVersion ?? '—'}</div>
                        </div>
                        <div className="rounded-lg bg-gray-50 dark:bg-gray-950 px-3 py-2">
                          <div className="text-gray-500 dark:text-gray-400">{locale.subclassProtoLabel}</div>
                          <div className="font-mono font-semibold mt-0.5">
                            {dev.deviceSubclassHex} / {dev.deviceProtocolHex}
                          </div>
                        </div>
                        <div className="rounded-lg bg-gray-50 dark:bg-gray-950 px-3 py-2">
                          <div className="text-gray-500 dark:text-gray-400">{locale.openedLabel}</div>
                          <div className="font-semibold mt-0.5">
                            {dev.opened ? locale.yes : locale.no}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-gray-500 dark:text-gray-400">{locale.classLabel}:</span>
                          <span className="px-2 py-0.5 rounded bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 font-medium">
                            <span className="font-mono mr-1">{dev.deviceClass.hex}</span>
                            {dev.deviceClass.label}
                          </span>
                        </div>

                        {dev.serialNumberRaw && (
                          <div className="flex items-center gap-1.5 text-gray-600 dark:text-gray-300">
                            <span className="text-gray-500 dark:text-gray-400">{locale.serialLabel}:</span>
                            <span className="font-mono">
                              {showSerial ? dev.serialNumberRaw : dev.serialNumberMasked}
                            </span>
                            <button
                              type="button"
                              onClick={() => toggleSerial(dev.key)}
                              title={showSerial ? locale.hideSerial : locale.showSerial}
                              className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500"
                            >
                              {showSerial ? (
                                <EyeOff className="w-3.5 h-3.5" />
                              ) : (
                                <Eye className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Toggle Configurations & Interfaces */}
                      <button
                        type="button"
                        onClick={() => toggleExpand(dev.key)}
                        className="inline-flex items-center gap-1.5 self-start text-xs font-medium text-brand-600 dark:text-brand-400 hover:underline"
                      >
                        {expanded ? (
                          <ChevronDown className="w-4 h-4" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )}
                        <span>{expanded ? locale.collapseDetails : locale.expandDetails}</span>
                      </button>
                    </div>

                    {expanded && (
                      <div className="border-t border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-950/60 p-5 flex flex-col gap-4">
                        <h4 className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                          {locale.configsSectionTitle}
                        </h4>

                        {dev.configurations.length === 0 ? (
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            {locale.noConfigsText}
                          </p>
                        ) : (
                          <div className="flex flex-col gap-3">
                            {dev.configurations.map((cfg, cfgIdx) => (
                              <div
                                key={`${dev.key}-cfg-${cfg.configurationValue ?? cfgIdx}`}
                                className="rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-col gap-3"
                              >
                                <div className="flex flex-wrap items-center gap-2 text-sm font-medium">
                                  <span>{locale.configItemLabel(cfg.configurationValue)}</span>
                                  {cfg.configurationName && (
                                    <span className="text-xs text-gray-500 dark:text-gray-400">
                                      ({cfg.configurationName})
                                    </span>
                                  )}
                                  {cfg.isActive && (
                                    <span className="px-2 py-0.5 rounded text-[11px] bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300">
                                      {locale.activeBadge}
                                    </span>
                                  )}
                                </div>

                                <div className="flex flex-col gap-2.5">
                                  {cfg.interfaces.map((iface, ifIdx) => (
                                    <div
                                      key={`${dev.key}-if-${cfgIdx}-${iface.interfaceNumber ?? ifIdx}`}
                                      className="rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-950/60 p-3 flex flex-col gap-2"
                                    >
                                      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                                        <span>{locale.interfaceLabel(iface.interfaceNumber)}</span>
                                        {iface.claimed && (
                                          <span className="px-1.5 py-0.5 rounded text-[11px] bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300">
                                            {locale.claimedBadge}
                                          </span>
                                        )}
                                      </div>

                                      {iface.alternates.map((alt, altIdx) => (
                                        <div
                                          key={`${dev.key}-alt-${cfgIdx}-${ifIdx}-${alt.alternateSetting ?? altIdx}`}
                                          className="flex flex-col gap-2 text-xs pl-2 border-l-2 border-brand-200 dark:border-brand-800"
                                        >
                                          <div className="flex flex-wrap items-center gap-2">
                                            <span className="font-medium">
                                              {locale.alternateLabel(alt.alternateSetting)}
                                            </span>
                                            <span className="px-1.5 py-0.5 rounded bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 font-mono">
                                              {alt.interfaceClassHex}
                                            </span>
                                            <span className="text-gray-700 dark:text-gray-300">
                                              {alt.interfaceClassLabel}
                                            </span>
                                            <span className="text-gray-400 font-mono">
                                              ({alt.interfaceSubclassHex} / {alt.interfaceProtocolHex})
                                            </span>
                                            {alt.interfaceName && (
                                              <span className="text-gray-500 dark:text-gray-400">
                                                — {alt.interfaceName}
                                              </span>
                                            )}
                                          </div>

                                          {alt.endpoints.length === 0 ? (
                                            <p className="text-[11px] text-gray-500 dark:text-gray-400">
                                              {locale.noEndpointsText}
                                            </p>
                                          ) : (
                                            <div className="overflow-x-auto">
                                              <table className="w-full text-left text-[11px] border-collapse">
                                                <thead>
                                                  <tr className="text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-gray-800">
                                                    <th className="py-1 pr-3 font-medium">{locale.epNumber}</th>
                                                    <th className="py-1 pr-3 font-medium">{locale.epDirection}</th>
                                                    <th className="py-1 pr-3 font-medium">{locale.epType}</th>
                                                    <th className="py-1 pr-3 font-medium">{locale.epPacketSize}</th>
                                                  </tr>
                                                </thead>
                                                <tbody className="font-mono">
                                                  {alt.endpoints.map((ep, epIdx) => (
                                                    <tr
                                                      key={`${epIdx}-${ep.endpointNumber ?? epIdx}`}
                                                      className="border-b border-gray-100 dark:border-gray-800/60 last:border-0"
                                                    >
                                                      <td className="py-1 pr-3">
                                                        {ep.endpointNumber ?? '—'}
                                                      </td>
                                                      <td className="py-1 pr-3 uppercase">
                                                        {ep.direction}
                                                      </td>
                                                      <td className="py-1 pr-3">{ep.type}</td>
                                                      <td className="py-1 pr-3">
                                                        {ep.packetSize !== null
                                                          ? `${ep.packetSize} B`
                                                          : '—'}
                                                      </td>
                                                    </tr>
                                                  ))}
                                                </tbody>
                                              </table>
                                            </div>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                )
              })}
            </div>
          )}
        </section>

        {/* Session Event Log & Tips */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <Activity className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                <span>{locale.eventLogTitle}</span>
              </h2>
              {events.length > 0 && (
                <button
                  type="button"
                  onClick={() => setEvents([])}
                  className="text-xs text-gray-500 hover:text-gray-800 dark:hover:text-gray-200"
                >
                  {locale.clearLogBtn}
                </button>
              )}
            </div>
            {events.length === 0 ? (
              <p className="text-xs text-gray-500 dark:text-gray-400">{locale.eventLogEmpty}</p>
            ) : (
              <ul className="flex flex-col gap-1.5 max-h-56 overflow-y-auto text-xs">
                {events.map((ev) => (
                  <li
                    key={ev.id}
                    className="flex items-start gap-2 rounded-md bg-gray-50 dark:bg-gray-950 px-2.5 py-1.5"
                  >
                    <span className="font-mono text-gray-400 flex-shrink-0">{ev.time}</span>
                    <span className="font-medium text-gray-700 dark:text-gray-200 flex-shrink-0">
                      {locale.eventLabels[ev.kind]}
                    </span>
                    <span className="text-gray-500 dark:text-gray-400 break-all">{ev.detail}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 flex flex-col gap-3">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <Info className="w-4 h-4 text-brand-600 dark:text-brand-400" />
              <span>{locale.tipsTitle}</span>
            </h2>
            <ul className="flex flex-col gap-2 text-xs text-gray-600 dark:text-gray-300 leading-relaxed list-disc pl-4">
              {locale.tips.map((tip, i) => (
                <li key={i}>{tip}</li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </ToolPage>
  )
}

export default UsbTest
