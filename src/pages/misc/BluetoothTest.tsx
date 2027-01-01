import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  Bluetooth,
  BluetoothConnected,
  BluetoothOff,
  BluetoothSearching,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Info,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Unplug,
  XCircle,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  DEFAULT_OPTIONAL_SERVICE_UUIDS,
  SERVICE_FILTER_PRESETS,
  appendBluetoothEventLog,
  buildRequestDeviceOptions,
  checkBluetoothAvailability,
  classifyBluetoothError,
  formatBluetoothReport,
  isBluetoothApiPresent,
  lookupGattService,
  normalizeBluetoothDevice,
  normalizeGattCharacteristic,
  normalizeGattServices,
  parseOptionalServiceInput,
  summarizeGattServices,
  type BluetoothAvailabilityResult,
  type BluetoothConnectionState,
  type BluetoothDeviceLike,
  type BluetoothErrorKind,
  type BluetoothEventKind,
  type BluetoothEventRecord,
  type BluetoothRemoteGATTServerLike,
  type BluetoothRemoteGATTServiceLike,
  type BluetoothSupportStatus,
  type CharacteristicPropertyKey,
  type GattServiceCategory,
  type NormalizedBluetoothDevice,
  type NormalizedGattCharacteristic,
  type NormalizedGattService,
} from '../../lib/bluetoothTest'

interface BluetoothLocale {
  privacyBadge: string
  privacyNote: string
  checkingText: string
  recheckBtn: string
  copyReportBtn: string
  statusTitles: Record<BluetoothSupportStatus, string>
  statusBodies: Record<BluetoothSupportStatus, string>
  compatTitle: string
  compatRows: Array<{ env: string; support: string; note: string; ok: boolean }>
  statApi: string
  statAdapter: string
  statSecure: string
  statServices: string
  yes: string
  no: string
  unknown: string
  supportedShort: string
  unsupportedShort: string
  unavailableShort: string
  insecureShort: string
  scanSectionTitle: string
  scanSectionDesc: string
  modeAll: string
  modeFilter: string
  filterServicesLabel: string
  namePrefixLabel: string
  namePrefixPlaceholder: string
  optionalServicesLabel: string
  optionalServicesHint: string
  optionalServicesPlaceholder: string
  invalidOptionalWarn: (tokens: string[]) => string
  useDefaultOptionalBtn: string
  clearOptionalBtn: string
  scanBtn: string
  scanningBtn: string
  deviceSectionTitle: string
  noDeviceTitle: string
  noDeviceHint: string
  deviceNameLabel: string
  deviceIdLabel: string
  deviceConnLabel: string
  unnamedHint: string
  connLabels: Record<BluetoothConnectionState, string>
  connectBtn: string
  connectingBtn: string
  disconnectBtn: string
  refreshServicesBtn: string
  clearDeviceBtn: string
  autoConnectHint: string
  servicesSectionTitle: string
  servicesEmptyTitle: string
  servicesEmptyHint: string
  servicesSearchPlaceholder: string
  filterAll: string
  filterStandard: string
  filterCustom: string
  summaryTotal: string
  summaryStandard: string
  summaryCustom: string
  primaryBadge: string
  secondaryBadge: string
  standardBadge: string
  customBadge: string
  readCharsBtn: string
  loadingCharsBtn: string
  hideCharsBtn: string
  noCharsText: string
  charsReadError: string
  categories: Record<GattServiceCategory, string>
  propLabels: Record<CharacteristicPropertyKey, string>
  errorTitles: Record<BluetoothErrorKind, string>
  errorBodies: Record<BluetoothErrorKind, string>
  filterRequiredError: string
  invalidServiceUuidError: string
  eventLogTitle: string
  eventLogSubtitle: (count: number) => string
  eventLogEmpty: string
  eventLabels: Record<BluetoothEventKind, string>
  guideTitle: string
  guideItems: string[]
  notesTitle: string
  notesItems: string[]
}

const LOCALES: Record<Language, BluetoothLocale> = {
  'zh-CN': {
    privacyBadge: '纯本地读取 · 零上传零保存',
    privacyNote:
      '本工具仅在你点击按钮授权后通过浏览器 Web Bluetooth API 读取所选设备的只读信息与 GATT 服务列表。不向设备写入数据，不上传任何信息，不写入 localStorage，关闭或刷新页面即清空。',
    checkingText: '正在检测当前浏览器 Web Bluetooth API 与蓝牙适配器状态…',
    recheckBtn: '重新检测',
    copyReportBtn: '复制报告',
    statusTitles: {
      supported: '当前环境支持 Web Bluetooth API',
      unavailable: '浏览器支持 Web Bluetooth，但蓝牙适配器当前不可用',
      insecure: '当前不是安全上下文（需要 HTTPS 或 localhost）',
      unsupported: '当前浏览器不支持 Web Bluetooth API',
    },
    statusBodies: {
      supported:
        '你可以点击下方“选择并连接蓝牙设备”按钮，在浏览器弹窗中手动授权一台附近的低功耗蓝牙（BLE）设备并查看其 GATT 服务。',
      unavailable:
        'navigator.bluetooth.getAvailability() 返回 false。请确认设备已配备并开启蓝牙硬件、系统未关闭浏览器蓝牙权限，然后点击“重新检测”。',
      insecure:
        '出于安全限制，Web Bluetooth 仅在 HTTPS 页面或本地 localhost / 127.0.0.1 环境下可用。请通过 HTTPS 访问本页面。',
      unsupported:
        '当前浏览器未提供 navigator.bluetooth 接口。Web Bluetooth 主要支持桌面端和安卓端的 Chromium 系浏览器（如 Chrome、Edge、Opera），iOS/iPadOS 与 Firefox 默认不支持。',
    },
    compatTitle: '平台与浏览器兼容性说明',
    compatRows: [
      { env: '桌面端 Chromium 系（Chrome / Edge 等）', support: '支持（需 HTTPS）', note: 'Windows、macOS、Linux、ChromeOS 可用', ok: true },
      { env: 'Android Chromium 系浏览器', support: '支持（需 HTTPS）', note: '部分系统需开启蓝牙与定位权限', ok: true },
      { env: 'iOS / iPadOS（含全部浏览器）', support: '不支持', note: '受系统内核限制，无法调用 Web Bluetooth', ok: false },
      { env: 'Firefox / Safari 桌面端', support: '默认不支持', note: '出于隐私与安全策略未默认开放该 API', ok: false },
    ],
    statApi: 'Web Bluetooth API',
    statAdapter: '蓝牙适配器可用性',
    statSecure: '安全上下文',
    statServices: '已发现 GATT 服务',
    yes: '是',
    no: '否',
    unknown: '未知 / 未报告',
    supportedShort: '可用',
    unsupportedShort: '不支持',
    unavailableShort: '不可用',
    insecureShort: '非 HTTPS',
    scanSectionTitle: '1. 扫描与授权蓝牙设备（需用户手势触发）',
    scanSectionDesc:
      '浏览器安全策略禁止网页静默扫描。必须由你主动点击按钮，并在系统弹窗中亲自选择要授权的设备。',
    modeAll: '显示全部附近设备',
    modeFilter: '按服务或名称前缀筛选',
    filterServicesLabel: '筛选常见 GATT 服务（可多选）',
    namePrefixLabel: '设备名称前缀（可选）',
    namePrefixPlaceholder: '例如：HR- 或 Sensor',
    optionalServicesLabel: '要查询的 optionalServices UUID（逗号或空格分隔）',
    optionalServicesHint:
      'Web Bluetooth 规定：连接后只能读取列在 filters 或 optionalServices 中的 GATT 服务。已预填常见标准服务，你也可追加 16 位（如 180f / 0x180a）或自定义 128 位 UUID。',
    optionalServicesPlaceholder: '0x180f, 0x180a, battery_service, 0000180d-0000-1000-8000-00805f9b34fb',
    invalidOptionalWarn: (tokens) => `已忽略无法识别的 UUID：${tokens.join('、')}`,
    useDefaultOptionalBtn: '恢复常见预设',
    clearOptionalBtn: '清空列表',
    scanBtn: '选择并连接蓝牙设备',
    scanningBtn: '等待选择设备…',
    deviceSectionTitle: '2. 已授权设备信息与连接状态',
    noDeviceTitle: '尚未选择蓝牙设备',
    noDeviceHint: '点击上方“选择并连接蓝牙设备”按钮，在浏览器弹窗中授权一台设备。',
    deviceNameLabel: '设备名称',
    deviceIdLabel: '设备 ID（浏览器随机标识）',
    deviceConnLabel: 'GATT 连接状态',
    unnamedHint: '该设备未广播名称或被浏览器隐藏，已用默认占位显示。',
    connLabels: {
      connected: '已连接',
      connecting: '连接中…',
      disconnected: '未连接',
    },
    connectBtn: '连接 GATT',
    connectingBtn: '连接中…',
    disconnectBtn: '断开连接',
    refreshServicesBtn: '重新读取服务',
    clearDeviceBtn: '清除当前视图',
    autoConnectHint: '选择设备后将尝试建立只读 GATT 连接并读取主要服务列表。',
    servicesSectionTitle: '3. GATT 主要服务与特征清单（只读）',
    servicesEmptyTitle: '暂无已发现的 GATT 服务',
    servicesEmptyHint:
      '连接设备后将在此展示其公开且位于 optionalServices 列表中的服务。若为空，可能是设备无 BLE GATT 服务或目标服务 UUID 未添加到上方列表。',
    servicesSearchPlaceholder: '按服务名称、UUID 或分类筛选…',
    filterAll: '全部',
    filterStandard: '标准 SIG',
    filterCustom: '自定义',
    summaryTotal: '总计',
    summaryStandard: '标准',
    summaryCustom: '自定义',
    primaryBadge: '主要服务',
    secondaryBadge: '次要服务',
    standardBadge: '标准 SIG',
    customBadge: '自定义',
    readCharsBtn: '查看特征（只读）',
    loadingCharsBtn: '读取中…',
    hideCharsBtn: '收起特征',
    noCharsText: '未返回任何特征',
    charsReadError: '读取特征失败（设备可能已断开或该服务无可读特征元数据）',
    categories: {
      system: '系统信息',
      health: '健康医疗',
      sensor: '传感器',
      audio: '音频媒体',
      input: '输入外设',
      fitness: '运动健身',
      mesh: 'Mesh 网络',
      other: '其他标准',
      custom: '自定义',
    },
    propLabels: {
      read: '读 (read)',
      write: '写 (write)',
      writeWithoutResponse: '无响应写',
      notify: '通知 (notify)',
      indicate: '指示 (indicate)',
      broadcast: '广播',
      authenticatedSignedWrites: '签名写',
      reliableWrite: '可靠写',
      writableAuxiliaries: '可写辅助',
    },
    errorTitles: {
      cancelled: '未选择设备或已取消',
      'permission-denied': '蓝牙权限被拒绝或受策略限制',
      unsupported: '当前设备或浏览器不支持此操作',
      network: 'GATT 连接失败或已断开',
      'invalid-state': '设备当前状态无法完成操作',
      aborted: '操作已中止',
      'invalid-input': '扫描参数格式无效',
      unknown: '操作遇到错误',
    },
    errorBodies: {
      cancelled: '你关闭了设备选择窗口，或附近没有匹配筛选条件的广播设备。可检查设备是否处于可发现模式后重试。',
      'permission-denied': '浏览器或系统阻止了蓝牙访问。请确认由点击触发操作、站点已获蓝牙权限且系统蓝牙已开启。',
      unsupported: '当前环境未实现所请求的 Web Bluetooth 能力。',
      network: '无法与目标设备建立或维持 GATT 连接。请靠近设备、确保未被其他应用占用后重试。',
      'invalid-state': 'GATT 服务未连接或设备已失效，请重新连接或重新选择设备。',
      aborted: '蓝牙请求被系统或浏览器中断。',
      'invalid-input': '请检查筛选条件与 optionalServices UUID 格式是否正确。',
      unknown: '发生未预期的蓝牙错误，详情见下方提示信息。',
    },
    filterRequiredError: '筛选模式下请至少选择一个常见服务，或填写设备名称前缀。',
    invalidServiceUuidError: '包含无法识别的 UUID，请修正后再发起扫描。',
    eventLogTitle: '本次会话操作记录（仅内存）',
    eventLogSubtitle: (count) => `共 ${count} 条，最多保留最近 30 条，刷新页面清空`,
    eventLogEmpty: '暂无操作记录',
    eventLabels: {
      check: '环境检测',
      'scan-start': '发起扫描',
      'device-selected': '已授权设备',
      'scan-cancelled': '取消/无设备',
      connecting: '正在连接',
      connected: '已连接',
      disconnected: '已断开',
      'services-read': '读取服务',
      'characteristics-read': '读取特征',
      cleared: '清除视图',
      error: '错误',
    },
    guideTitle: '使用说明',
    guideItems: [
      '先确认顶部兼容性提示为绿色可用状态，并确保电脑/手机已开启蓝牙。',
      '默认“显示全部附近设备”最方便排查；若知道设备提供心率、电池等服务，也可切换到筛选模式。',
      '点击“选择并连接蓝牙设备”并在浏览器弹窗中选中目标设备，工具会读取其只读标识与 GATT 服务列表。',
      '测试完毕后可点击“断开连接”释放连接，或点击“复制报告”导出文本摘要。',
    ],
    notesTitle: '注意事项与局限性',
    notesItems: [
      'Web Bluetooth 仅面向低功耗蓝牙（BLE / GATT），部分传统经典蓝牙音频设备可能不会出现在列表中。',
      '设备 ID 为浏览器生成的站点隔离随机值，不是真实硬件 MAC 地址，用于保护用户隐私。',
      '本工具不会读取或保存设备敏感数据，也不会向蓝牙设备发送任何写入指令。',
    ],
  },
  'en-US': {
    privacyBadge: 'Local Read Only · Zero Upload & Storage',
    privacyNote:
      'This tool only reads device metadata and GATT services via the Web Bluetooth API after you explicitly click to authorize a device. It never writes to devices, uploads data, or saves anything to localStorage. Refreshing clears everything.',
    checkingText: 'Checking Web Bluetooth API support and adapter availability…',
    recheckBtn: 'Re-check',
    copyReportBtn: 'Copy Report',
    statusTitles: {
      supported: 'Web Bluetooth API is supported in this environment',
      unavailable: 'Web Bluetooth API is present, but no Bluetooth adapter is available',
      insecure: 'Insecure context detected (HTTPS or localhost required)',
      unsupported: 'Web Bluetooth API is not supported in this browser',
    },
    statusBodies: {
      supported:
        'Click "Select & Connect Bluetooth Device" below to manually authorize a nearby Bluetooth Low Energy (BLE) device and inspect its GATT services.',
      unavailable:
        'navigator.bluetooth.getAvailability() returned false. Make sure Bluetooth hardware is enabled and allowed for this browser, then click "Re-check".',
      insecure:
        'Web Bluetooth requires a secure context (HTTPS or localhost / 127.0.0.1). Please open this page over HTTPS.',
      unsupported:
        'navigator.bluetooth is missing in this browser. Web Bluetooth is mainly supported on desktop and Android Chromium-based browsers. iOS/iPadOS and Firefox do not support it by default.',
    },
    compatTitle: 'Platform & Browser Compatibility',
    compatRows: [
      { env: 'Desktop Chromium browsers', support: 'Supported (HTTPS)', note: 'Works on Windows, macOS, Linux, and ChromeOS', ok: true },
      { env: 'Android Chromium browsers', support: 'Supported (HTTPS)', note: 'May require system Bluetooth & location permission', ok: true },
      { env: 'iOS / iPadOS (all browsers)', support: 'Not supported', note: 'System web engine does not expose Web Bluetooth', ok: false },
      { env: 'Firefox / desktop Safari', support: 'Not supported by default', note: 'Restricted by default privacy/security policy', ok: false },
    ],
    statApi: 'Web Bluetooth API',
    statAdapter: 'Adapter Availability',
    statSecure: 'Secure Context',
    statServices: 'GATT Services Found',
    yes: 'Yes',
    no: 'No',
    unknown: 'Unknown / Unreported',
    supportedShort: 'Available',
    unsupportedShort: 'Unsupported',
    unavailableShort: 'Unavailable',
    insecureShort: 'Non-HTTPS',
    scanSectionTitle: '1. Scan & Authorize Bluetooth Device (User Gesture Required)',
    scanSectionDesc:
      'Browser security forbids silent scanning. You must click the button and choose a device in the browser prompt.',
    modeAll: 'Show all nearby devices',
    modeFilter: 'Filter by service or name prefix',
    filterServicesLabel: 'Filter common GATT services (multi-select)',
    namePrefixLabel: 'Device name prefix (optional)',
    namePrefixPlaceholder: 'e.g. HR- or Sensor',
    optionalServicesLabel: 'optionalServices UUIDs to inspect (comma or space separated)',
    optionalServicesHint:
      'Per the Web Bluetooth spec, only services listed in filters or optionalServices can be inspected after connecting. Common SIG services are prefilled; you may add 16-bit (e.g. 180f / 0x180a) or custom 128-bit UUIDs.',
    optionalServicesPlaceholder: '0x180f, 0x180a, battery_service, 0000180d-0000-1000-8000-00805f9b34fb',
    invalidOptionalWarn: (tokens) => `Ignored unrecognized UUID(s): ${tokens.join(', ')}`,
    useDefaultOptionalBtn: 'Reset Presets',
    clearOptionalBtn: 'Clear List',
    scanBtn: 'Select & Connect Bluetooth Device',
    scanningBtn: 'Waiting for selection…',
    deviceSectionTitle: '2. Authorized Device Info & Connection State',
    noDeviceTitle: 'No Bluetooth device selected yet',
    noDeviceHint: 'Click "Select & Connect Bluetooth Device" above to authorize a device in the browser prompt.',
    deviceNameLabel: 'Device Name',
    deviceIdLabel: 'Device ID (browser-randomized)',
    deviceConnLabel: 'GATT Connection State',
    unnamedHint: 'This device did not advertise a name (or it is hidden by the browser), so a fallback label is shown.',
    connLabels: {
      connected: 'Connected',
      connecting: 'Connecting…',
      disconnected: 'Disconnected',
    },
    connectBtn: 'Connect GATT',
    connectingBtn: 'Connecting…',
    disconnectBtn: 'Disconnect',
    refreshServicesBtn: 'Re-read Services',
    clearDeviceBtn: 'Clear View',
    autoConnectHint: 'After selection, a read-only GATT connection will be opened to list primary services.',
    servicesSectionTitle: '3. GATT Primary Services & Characteristics (Read-Only)',
    servicesEmptyTitle: 'No GATT services discovered',
    servicesEmptyHint:
      'Services that are both exposed by the device and listed in optionalServices appear here. If empty, the device may have no matching BLE services.',
    servicesSearchPlaceholder: 'Filter by service name, UUID, or category…',
    filterAll: 'All',
    filterStandard: 'Standard SIG',
    filterCustom: 'Custom',
    summaryTotal: 'Total',
    summaryStandard: 'Standard',
    summaryCustom: 'Custom',
    primaryBadge: 'Primary',
    secondaryBadge: 'Secondary',
    standardBadge: 'Standard SIG',
    customBadge: 'Custom',
    readCharsBtn: 'Inspect Characteristics (Read-Only)',
    loadingCharsBtn: 'Loading…',
    hideCharsBtn: 'Hide Characteristics',
    noCharsText: 'No characteristics returned',
    charsReadError: 'Could not read characteristics (device disconnected or metadata unavailable).',
    categories: {
      system: 'System',
      health: 'Health',
      sensor: 'Sensor',
      audio: 'Audio',
      input: 'Input',
      fitness: 'Fitness',
      mesh: 'Mesh',
      other: 'Other SIG',
      custom: 'Custom',
    },
    propLabels: {
      read: 'read',
      write: 'write',
      writeWithoutResponse: 'writeWithoutResponse',
      notify: 'notify',
      indicate: 'indicate',
      broadcast: 'broadcast',
      authenticatedSignedWrites: 'signedWrites',
      reliableWrite: 'reliableWrite',
      writableAuxiliaries: 'writableAux',
    },
    errorTitles: {
      cancelled: 'Selection cancelled or no device found',
      'permission-denied': 'Bluetooth permission denied or blocked',
      unsupported: 'Operation not supported',
      network: 'GATT connection failed or dropped',
      'invalid-state': 'Invalid device connection state',
      aborted: 'Operation aborted',
      'invalid-input': 'Invalid scan parameters',
      unknown: 'Unexpected Bluetooth error',
    },
    errorBodies: {
      cancelled: 'You closed the device picker or no matching advertising device was nearby. Confirm the device is discoverable and try again.',
      'permission-denied': 'The browser or OS blocked Bluetooth access. Make sure the action was triggered by a click, site permission is granted, and Bluetooth is enabled.',
      unsupported: 'This environment does not implement the requested Web Bluetooth feature.',
      network: 'Failed to connect or keep the GATT link alive. Move closer to the device and ensure another app is not holding it.',
      'invalid-state': 'The GATT server is disconnected or unavailable. Reconnect or select the device again.',
      aborted: 'The Bluetooth request was aborted by the browser or OS.',
      'invalid-input': 'Check your scan filters and optionalServices UUIDs.',
      unknown: 'An unexpected error occurred. See details below.',
    },
    filterRequiredError: 'Select at least one service filter or enter a device name prefix in filter mode.',
    invalidServiceUuidError: 'One or more service UUIDs are invalid. Please fix them before scanning.',
    eventLogTitle: 'Session Event Log (In-Memory Only)',
    eventLogSubtitle: (count) => `${count} entries (keeps latest 30, cleared on reload)`,
    eventLogEmpty: 'No events recorded yet',
    eventLabels: {
      check: 'Support Check',
      'scan-start': 'Scan Started',
      'device-selected': 'Device Authorized',
      'scan-cancelled': 'Cancelled / Empty',
      connecting: 'Connecting',
      connected: 'Connected',
      disconnected: 'Disconnected',
      'services-read': 'Services Read',
      'characteristics-read': 'Characteristics Read',
      cleared: 'View Cleared',
      error: 'Error',
    },
    guideTitle: 'How to Use',
    guideItems: [
      'Confirm the compatibility banner at the top is green and Bluetooth is turned on.',
      'Keep "Show all nearby devices" for quick checks, or switch to filter mode if targeting a specific service.',
      'Click "Select & Connect Bluetooth Device" and pick a device in the browser dialog to inspect its metadata and GATT services.',
      'Click "Disconnect" when finished, or "Copy Report" to save a plain-text summary.',
    ],
    notesTitle: 'Notes & Limitations',
    notesItems: [
      'Web Bluetooth only targets Bluetooth Low Energy (BLE / GATT). Many classic Bluetooth audio devices will not appear.',
      'The device ID is randomized per origin by the browser — it is not the real hardware MAC address.',
      'This tool never persists device info and never writes any data back to connected devices.',
    ],
  },
  'ja-JP': {
    privacyBadge: 'ローカル読取のみ · 送信・保存なし',
    privacyNote:
      '本ツールはボタン操作で明示的に許可されたデバイスについて、Web Bluetooth API 経由で読取専用の情報と GATT サービス一覧のみを表示します。書き込み・外部送信・localStorage 保存は一切行いません。',
    checkingText: 'Web Bluetooth API の対応状況とアダプタ状態を確認しています…',
    recheckBtn: '再確認',
    copyReportBtn: 'レポートをコピー',
    statusTitles: {
      supported: 'この環境は Web Bluetooth API に対応しています',
      unavailable: 'Web Bluetooth API はありますが、アダプタが利用できません',
      insecure: 'セキュアコンテキストではありません（HTTPS または localhost が必要）',
      unsupported: 'このブラウザは Web Bluetooth API に非対応です',
    },
    statusBodies: {
      supported:
        '下の「Bluetooth デバイスを選択して接続」ボタンを押して、近くの BLE デバイスを手動で許可し、GATT サービスを確認できます。',
      unavailable:
        'navigator.bluetooth.getAvailability() が false を返しました。端末の Bluetooth がオンでブラウザに許可されていることを確認し、「再確認」してください。',
      insecure:
        'Web Bluetooth は HTTPS または localhost / 127.0.0.1 環境でのみ動作します。HTTPS でページを開いてください。',
      unsupported:
        'このブラウザには navigator.bluetooth がありません。主にデスクトップおよび Android の Chromium 系ブラウザで対応し、iOS/iPadOS と Firefox は標準で非対応です。',
    },
    compatTitle: 'プラットフォーム・ブラウザ互換性',
    compatRows: [
      { env: 'デスクトップ Chromium 系ブラウザ', support: '対応（HTTPS 必須）', note: 'Windows / macOS / Linux / ChromeOS で利用可能', ok: true },
      { env: 'Android Chromium 系ブラウザ', support: '対応（HTTPS 必須）', note: '端末の Bluetooth・位置情報許可が必要な場合があります', ok: true },
      { env: 'iOS / iPadOS（全ブラウザ）', support: '非対応', note: 'OS の制限により Web Bluetooth を利用できません', ok: false },
      { env: 'Firefox / デスクトップ Safari', support: '標準非対応', note: 'プライバシー・セキュリティ方針により未公開', ok: false },
    ],
    statApi: 'Web Bluetooth API',
    statAdapter: 'アダプタ利用可否',
    statSecure: 'セキュア環境',
    statServices: '検出 GATT サービス',
    yes: 'はい',
    no: 'いいえ',
    unknown: '不明 / 未報告',
    supportedShort: '利用可能',
    unsupportedShort: '非対応',
    unavailableShort: '利用不可',
    insecureShort: '非 HTTPS',
    scanSectionTitle: '1. デバイススキャンと許可（ユーザー操作が必須）',
    scanSectionDesc:
      'ブラウザの仕様により自動スキャンは禁止されています。ボタンを押してダイアログからデバイスを選択してください。',
    modeAll: '近くのすべてのデバイスを表示',
    modeFilter: 'サービスまたは名前プレフィックスで絞り込み',
    filterServicesLabel: '主要 GATT サービスで絞り込み（複数選択可）',
    namePrefixLabel: 'デバイス名の先頭文字（任意）',
    namePrefixPlaceholder: '例：HR- または Sensor',
    optionalServicesLabel: '取得対象の optionalServices UUID（カンマまたは空白区切り）',
    optionalServicesHint:
      'Web Bluetooth では filters または optionalServices に指定したサービスのみ接続後に読取可能です。主要 SIG サービスは入力済みです。',
    optionalServicesPlaceholder: '0x180f, 0x180a, battery_service, 0000180d-0000-1000-8000-00805f9b34fb',
    invalidOptionalWarn: (tokens) => `認識できない UUID を無視しました：${tokens.join('、')}`,
    useDefaultOptionalBtn: '初期プリセットに戻す',
    clearOptionalBtn: 'クリア',
    scanBtn: 'Bluetooth デバイスを選択して接続',
    scanningBtn: '選択待機中…',
    deviceSectionTitle: '2. 許可済みデバイス情報と接続状態',
    noDeviceTitle: 'デバイスはまだ選択されていません',
    noDeviceHint: '上の「Bluetooth デバイスを選択して接続」ボタンから許可してください。',
    deviceNameLabel: 'デバイス名',
    deviceIdLabel: 'デバイス ID（ブラウザ生成ランダム値）',
    deviceConnLabel: 'GATT 接続状態',
    unnamedHint: 'デバイス名が広告されていないかブラウザにより非表示のため、代替名を表示しています。',
    connLabels: {
      connected: '接続済み',
      connecting: '接続中…',
      disconnected: '未接続',
    },
    connectBtn: 'GATT 接続',
    connectingBtn: '接続中…',
    disconnectBtn: '切断',
    refreshServicesBtn: 'サービス再取得',
    clearDeviceBtn: '表示をクリア',
    autoConnectHint: '選択後、読取専用の GATT 接続を開いて主要サービスを取得します。',
    servicesSectionTitle: '3. GATT 主要サービス・キャラクタリスティック（読取専用）',
    servicesEmptyTitle: '検出された GATT サービスはありません',
    servicesEmptyHint:
      '接続済みで optionalServices に含まれるサービスがここに表示されます。空の場合は対象サービスが未指定の可能性があります。',
    servicesSearchPlaceholder: 'サービス名・UUID・カテゴリで検索…',
    filterAll: 'すべて',
    filterStandard: '標準 SIG',
    filterCustom: 'カスタム',
    summaryTotal: '合計',
    summaryStandard: '標準',
    summaryCustom: 'カスタム',
    primaryBadge: 'プライマリ',
    secondaryBadge: 'セカンダリ',
    standardBadge: '標準 SIG',
    customBadge: 'カスタム',
    readCharsBtn: '特徴を確認（読取専用）',
    loadingCharsBtn: '読込中…',
    hideCharsBtn: '特徴を閉じる',
    noCharsText: 'キャラクタリスティックはありません',
    charsReadError: 'キャラクタリスティックの取得に失敗しました（切断または非対応）。',
    categories: {
      system: 'システム',
      health: 'ヘルス',
      sensor: 'センサー',
      audio: 'オーディオ',
      input: '入力機器',
      fitness: 'フィットネス',
      mesh: 'Mesh',
      other: 'その他標準',
      custom: 'カスタム',
    },
    propLabels: {
      read: '読取 (read)',
      write: '書込 (write)',
      writeWithoutResponse: '応答なし書込',
      notify: '通知 (notify)',
      indicate: '指示 (indicate)',
      broadcast: 'ブロードキャスト',
      authenticatedSignedWrites: '署名書込',
      reliableWrite: '高信頼書込',
      writableAuxiliaries: '書込可能補助',
    },
    errorTitles: {
      cancelled: '選択がキャンセルされたかデバイスが見つかりませんでした',
      'permission-denied': 'Bluetooth 権限が拒否または制限されました',
      unsupported: 'この操作には対応していません',
      network: 'GATT 接続に失敗または切断されました',
      'invalid-state': 'デバイスの状態が無効です',
      aborted: '操作が中断されました',
      'invalid-input': 'スキャン設定が無効です',
      unknown: 'Bluetooth エラーが発生しました',
    },
    errorBodies: {
      cancelled: 'ダイアログが閉じられたか、条件に合う機器が周囲に見つかりませんでした。ペアリング/広告状態を確認してください。',
      'permission-denied': 'ブラウザまたは OS がアクセスを拒否しました。ボタンクリック操作と Bluetooth 権限を確認してください。',
      unsupported: 'この環境は要求された Web Bluetooth 機能を実装していません。',
      network: 'GATT 接続を確立または維持できませんでした。機器に近づけて他アプリを閉じて再試行してください。',
      'invalid-state': 'GATT サーバーが切断されています。再接続またはデバイスを再選択してください。',
      aborted: 'Bluetooth リクエストが中断されました。',
      'invalid-input': 'フィルター条件と optionalServices UUID を確認してください。',
      unknown: '予期しないエラーが発生しました。下の詳細を確認してください。',
    },
    filterRequiredError: '絞り込みモードでは、サービスを1つ以上選択するか名前の先頭文字を入力してください。',
    invalidServiceUuidError: '無効な UUID が含まれています。修正してからスキャンしてください。',
    eventLogTitle: 'セッション操作ログ（メモリ内のみ）',
    eventLogSubtitle: (count) => `全 ${count} 件（最新 30 件まで保持、再読込で消去）`,
    eventLogEmpty: '操作ログはまだありません',
    eventLabels: {
      check: '環境確認',
      'scan-start': 'スキャン開始',
      'device-selected': 'デバイス許可',
      'scan-cancelled': 'キャンセル/該当なし',
      connecting: '接続中',
      connected: '接続済み',
      disconnected: '切断',
      'services-read': 'サービス取得',
      'characteristics-read': '特徴取得',
      cleared: '表示クリア',
      error: 'エラー',
    },
    guideTitle: '使い方',
    guideItems: [
      '上部の互換性バナーが緑色（利用可能）であることと、端末の Bluetooth がオンであることを確認します。',
      '通常は「近くのすべてのデバイスを表示」が便利です。特定のサービスが分かっている場合は絞り込みも使えます。',
      '「Bluetooth デバイスを選択して接続」をクリックし、ダイアログで対象機器を選ぶと情報と GATT サービスを読み取ります。',
      '終了時は「切断」をクリックし、必要なら「レポートをコピー」でテキストを保存できます。',
    ],
    notesTitle: '注意事項・制限',
    notesItems: [
      'Web Bluetooth は BLE（低消費電力 Bluetooth / GATT）専用のため、従来のクラシック音声機器は表示されない場合があります。',
      'デバイス ID はオリジンごとにランダム化された識別子であり、実際の MAC アドレスではありません。',
      'デバイス情報の保存や機器へのデータ書き込みは一切行いません。',
    ],
  },
}

const DEFAULT_OPTIONAL_TEXT = DEFAULT_OPTIONAL_SERVICE_UUIDS.map((u) => `0x${u.slice(4, 8)}`).join(', ')

function formatTime(ms: number): string {
  const d = new Date(ms)
  return d.toLocaleTimeString(undefined, { hour12: false })
}

export default function BluetoothTest() {
  const { language } = useI18n()
  const ui = LOCALES[language] ?? LOCALES['zh-CN']

  const [checking, setChecking] = useState(true)
  const [availability, setAvailability] = useState<BluetoothAvailabilityResult>({
    status: 'unsupported',
    hasApi: false,
    hasGetAvailability: false,
    isSecureContext: true,
    rawAvailability: null,
    availabilityError: null,
  })

  const [scanMode, setScanMode] = useState<'all' | 'filter'>('all')
  const [selectedFilterUuids, setSelectedFilterUuids] = useState<string[]>([
    SERVICE_FILTER_PRESETS[0],
  ])
  const [namePrefix, setNamePrefix] = useState('')
  const [optionalInput, setOptionalInput] = useState(DEFAULT_OPTIONAL_TEXT)
  const [lastQueriedOptional, setLastQueriedOptional] = useState<string[]>([])

  const [scanning, setScanning] = useState(false)
  const [connState, setConnState] = useState<BluetoothConnectionState>('disconnected')
  const [loadingServices, setLoadingServices] = useState(false)
  const [rawDeviceRefState, setRawDeviceRefState] = useState<BluetoothDeviceLike | null>(null)
  const [rawServices, setRawServices] = useState<BluetoothRemoteGATTServiceLike[]>([])
  const [expandedServiceUuids, setExpandedServiceUuids] = useState<Record<string, boolean>>({})
  const [charsByService, setCharsByService] = useState<
    Record<string, { loading: boolean; error: string | null; items: NormalizedGattCharacteristic[] }>
  >({})

  const [serviceQuery, setServiceQuery] = useState('')
  const [serviceTypeFilter, setServiceTypeFilter] = useState<'all' | 'standard' | 'custom'>('all')

  const [errorState, setErrorState] = useState<{
    kind: BluetoothErrorKind
    detail: string
  } | null>(null)
  const [eventLog, setEventLog] = useState<BluetoothEventRecord[]>([])
  const seqRef = useRef(0)

  const deviceRef = useRef<BluetoothDeviceLike | null>(null)
  const disconnectListenerRef = useRef<(() => void) | null>(null)
  const mountedRef = useRef(true)

  const logEvent = useCallback((kind: BluetoothEventKind, detail: string) => {
    seqRef.current += 1
    const record: BluetoothEventRecord = {
      seq: seqRef.current,
      timestampMs: Date.now(),
      kind,
      detail,
    }
    setEventLog((prev) => appendBluetoothEventLog(prev, record))
  }, [])

  const detachDisconnectListener = useCallback(() => {
    const dev = deviceRef.current
    const listener = disconnectListenerRef.current
    if (dev && listener && typeof dev.removeEventListener === 'function') {
      try {
        dev.removeEventListener('gattserverdisconnected', listener)
      } catch {
        // Ignore listener cleanup errors on detached device objects.
      }
    }
    disconnectListenerRef.current = null
  }, [])

  const runSupportCheck = useCallback(async () => {
    setChecking(true)
    const result = await checkBluetoothAvailability(
      typeof navigator !== 'undefined' ? navigator : undefined,
      {
        isSecureContext:
          typeof window !== 'undefined' ? window.isSecureContext : undefined,
      }
    )
    if (!mountedRef.current) return
    setAvailability(result)
    setChecking(false)
    logEvent('check', result.status)
  }, [logEvent])

  useEffect(() => {
    mountedRef.current = true
    void runSupportCheck()
    return () => {
      mountedRef.current = false
      detachDisconnectListener()
      const dev = deviceRef.current
      if (dev?.gatt?.connected && typeof dev.gatt.disconnect === 'function') {
        try {
          dev.gatt.disconnect()
        } catch {
          // Ignore disconnect errors during unmount.
        }
      }
    }
  }, [detachDisconnectListener, runSupportCheck])

  const parsedOptional = useMemo(
    () => parseOptionalServiceInput(optionalInput),
    [optionalInput]
  )

  const normalizedDevice: NormalizedBluetoothDevice | null = useMemo(
    () => normalizeBluetoothDevice(rawDeviceRefState, language, connState),
    [rawDeviceRefState, language, connState]
  )

  const normalizedServices: NormalizedGattService[] = useMemo(
    () => normalizeGattServices(rawServices, language),
    [rawServices, language]
  )

  const serviceSummary = useMemo(
    () => summarizeGattServices(normalizedServices),
    [normalizedServices]
  )

  const filteredServices = useMemo(() => {
    const q = serviceQuery.trim().toLowerCase()
    return normalizedServices.filter((svc) => {
      if (serviceTypeFilter === 'standard' && !svc.isStandardSig) return false
      if (serviceTypeFilter === 'custom' && svc.isStandardSig) return false
      if (!q) return true
      return (
        svc.name.toLowerCase().includes(q) ||
        svc.uuid128.toLowerCase().includes(q) ||
        (svc.shortHex?.toLowerCase().includes(q) ?? false) ||
        (svc.sigName?.toLowerCase().includes(q) ?? false) ||
        ui.categories[svc.category].toLowerCase().includes(q)
      )
    })
  }, [normalizedServices, serviceQuery, serviceTypeFilter, ui.categories])

  const reportText = useMemo(
    () =>
      formatBluetoothReport({
        locale: language,
        timestampIso: new Date().toISOString(),
        availability,
        device: normalizedDevice,
        services: normalizedServices,
        queriedOptionalServices: lastQueriedOptional,
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
      }),
    [language, availability, normalizedDevice, normalizedServices, lastQueriedOptional]
  )

  const readPrimaryServicesFromServer = useCallback(
    async (server: BluetoothRemoteGATTServerLike) => {
      if (typeof server.getPrimaryServices !== 'function') {
        setRawServices([])
        return
      }
      setLoadingServices(true)
      try {
        const list = await server.getPrimaryServices()
        if (!mountedRef.current) return
        const arr = Array.isArray(list) ? list : []
        setRawServices(arr)
        setExpandedServiceUuids({})
        setCharsByService({})
        logEvent('services-read', `${arr.length}`)
      } catch (err) {
        if (!mountedRef.current) return
        const kind = classifyBluetoothError(err)
        const msg = err instanceof Error ? err.message : String(err)
        setErrorState({ kind, detail: msg })
        setRawServices([])
        logEvent('error', `services: ${msg}`)
      } finally {
        if (mountedRef.current) setLoadingServices(false)
      }
    },
    [logEvent]
  )

  const connectToDevice = useCallback(
    async (dev: BluetoothDeviceLike) => {
      if (!dev.gatt || typeof dev.gatt.connect !== 'function') {
        setConnState('disconnected')
        return
      }
      setErrorState(null)
      setConnState('connecting')
      logEvent('connecting', dev.name?.trim() || dev.id || 'device')
      try {
        const server = await dev.gatt.connect()
        if (!mountedRef.current) return
        setConnState(server?.connected === false ? 'disconnected' : 'connected')
        logEvent('connected', dev.name?.trim() || dev.id || 'device')
        await readPrimaryServicesFromServer(server)
      } catch (err) {
        if (!mountedRef.current) return
        const kind = classifyBluetoothError(err)
        const msg = err instanceof Error ? err.message : String(err)
        setConnState('disconnected')
        setErrorState({ kind, detail: msg })
        logEvent('error', msg)
      }
    },
    [logEvent, readPrimaryServicesFromServer]
  )

  const handleScan = useCallback(async () => {
    setErrorState(null)
    if (typeof navigator === 'undefined' || !isBluetoothApiPresent(navigator)) {
      setErrorState({ kind: 'unsupported', detail: 'navigator.bluetooth is unavailable' })
      return
    }

    if (parsedOptional.invalidTokens.length > 0) {
      setErrorState({
        kind: 'invalid-input',
        detail: ui.invalidServiceUuidError,
      })
      return
    }

    const built = buildRequestDeviceOptions({
      mode: scanMode,
      filterServiceUuids: selectedFilterUuids,
      namePrefix,
      optionalServiceUuids: parsedOptional.validUuids,
    })

    if ('errorKey' in built) {
      setErrorState({
        kind: 'invalid-input',
        detail:
          built.errorKey === 'filter-required'
            ? ui.filterRequiredError
            : ui.invalidServiceUuidError,
      })
      return
    }

    const options = built.options
    const queriedOpt = Array.isArray(options.optionalServices)
      ? options.optionalServices.map(String)
      : []

    setScanning(true)
    logEvent('scan-start', scanMode)
    try {
      const device = await navigator.bluetooth.requestDevice(options)
      if (!mountedRef.current) return

      // Clean up any previous device connection & listener.
      detachDisconnectListener()
      const prevDev = deviceRef.current
      if (prevDev && prevDev !== device && prevDev.gatt?.connected) {
        try {
          prevDev.gatt.disconnect?.()
        } catch {
          // Ignore errors closing prior device.
        }
      }

      deviceRef.current = device
      setRawDeviceRefState(device)
      setRawServices([])
      setExpandedServiceUuids({})
      setCharsByService({})
      setLastQueriedOptional(queriedOpt)

      if (typeof device.addEventListener === 'function') {
        const onDisconnect = () => {
          if (!mountedRef.current) return
          setConnState('disconnected')
          logEvent('disconnected', device.name?.trim() || device.id || 'device')
        }
        disconnectListenerRef.current = onDisconnect
        device.addEventListener('gattserverdisconnected', onDisconnect)
      }

      const norm = normalizeBluetoothDevice(device, language)
      logEvent('device-selected', norm?.displayName || 'device')
      await connectToDevice(device)
    } catch (err) {
      if (!mountedRef.current) return
      const kind = classifyBluetoothError(err)
      const msg = err instanceof Error ? err.message : String(err)
      setErrorState({ kind, detail: msg })
      logEvent(kind === 'cancelled' ? 'scan-cancelled' : 'error', msg)
    } finally {
      if (mountedRef.current) setScanning(false)
    }
  }, [
    connectToDevice,
    detachDisconnectListener,
    language,
    logEvent,
    namePrefix,
    parsedOptional.invalidTokens.length,
    parsedOptional.validUuids,
    scanMode,
    selectedFilterUuids,
    ui.filterRequiredError,
    ui.invalidServiceUuidError,
  ])

  const handleReconnect = useCallback(() => {
    const dev = deviceRef.current
    if (!dev) return
    void connectToDevice(dev)
  }, [connectToDevice])

  const handleDisconnect = useCallback(() => {
    const dev = deviceRef.current
    if (dev?.gatt?.connected && typeof dev.gatt.disconnect === 'function') {
      try {
        dev.gatt.disconnect()
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        setErrorState({ kind: classifyBluetoothError(err), detail: msg })
      }
    }
    setConnState('disconnected')
    logEvent('disconnected', dev?.name?.trim() || dev?.id || 'device')
  }, [logEvent])

  const handleRefreshServices = useCallback(() => {
    const dev = deviceRef.current
    if (!dev?.gatt?.connected) {
      setErrorState({ kind: 'invalid-state', detail: '' })
      return
    }
    setErrorState(null)
    void readPrimaryServicesFromServer(dev.gatt)
  }, [readPrimaryServicesFromServer])

  const handleClearView = useCallback(() => {
    detachDisconnectListener()
    const dev = deviceRef.current
    if (dev?.gatt?.connected && typeof dev.gatt.disconnect === 'function') {
      try {
        dev.gatt.disconnect()
      } catch {
        // Ignore disconnect error on clear.
      }
    }
    deviceRef.current = null
    setRawDeviceRefState(null)
    setRawServices([])
    setExpandedServiceUuids({})
    setCharsByService({})
    setConnState('disconnected')
    setErrorState(null)
    setLastQueriedOptional([])
    logEvent('cleared', 'in-memory view reset')
  }, [detachDisconnectListener, logEvent])

  const handleToggleCharacteristics = useCallback(
    async (uuid128: string) => {
      const nextExpanded = !expandedServiceUuids[uuid128]
      setExpandedServiceUuids((prev) => ({ ...prev, [uuid128]: nextExpanded }))
      if (!nextExpanded || charsByService[uuid128]) return

      const rawSvc = rawServices.find((s) => {
        const n = normalizeGattServices([s], language)[0]
        return n?.uuid128 === uuid128
      })
      if (!rawSvc || typeof rawSvc.getCharacteristics !== 'function') {
        setCharsByService((prev) => ({
          ...prev,
          [uuid128]: { loading: false, error: ui.charsReadError, items: [] },
        }))
        return
      }

      setCharsByService((prev) => ({
        ...prev,
        [uuid128]: { loading: true, error: null, items: [] },
      }))

      try {
        const rawChars = await rawSvc.getCharacteristics()
        if (!mountedRef.current) return
        const items = Array.isArray(rawChars)
          ? rawChars
              .map((c) => normalizeGattCharacteristic(c))
              .filter((c): c is NormalizedGattCharacteristic => c !== null)
          : []
        setCharsByService((prev) => ({
          ...prev,
          [uuid128]: { loading: false, error: null, items },
        }))
        logEvent('characteristics-read', `${uuid128} (${items.length})`)
      } catch (err) {
        if (!mountedRef.current) return
        const msg = err instanceof Error ? err.message : ui.charsReadError
        setCharsByService((prev) => ({
          ...prev,
          [uuid128]: { loading: false, error: msg, items: [] },
        }))
        logEvent('error', `characteristics: ${msg}`)
      }
    },
    [charsByService, expandedServiceUuids, language, logEvent, rawServices, ui.charsReadError]
  )

  const toggleFilterService = (uuid: string) => {
    setSelectedFilterUuids((prev) =>
      prev.includes(uuid) ? prev.filter((item) => item !== uuid) : [...prev, uuid]
    )
  }

  const canScan = availability.hasApi && availability.isSecureContext && !checking

  const bannerClasses =
    availability.status === 'supported'
      ? 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/80 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
      : availability.status === 'unavailable'
        ? 'border-amber-200 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200'
        : 'border-rose-200 dark:border-rose-800/70 bg-rose-50/80 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200'

  const statusBadgeText =
    availability.status === 'supported'
      ? ui.supportedShort
      : availability.status === 'unavailable'
        ? ui.unavailableShort
        : availability.status === 'insecure'
          ? ui.insecureShort
          : ui.unsupportedShort

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* Privacy & zero-persistence badge */}
        <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-blue-200/80 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/25 px-4 py-3">
          <div className="flex items-start gap-2.5 text-sm text-blue-900 dark:text-blue-200">
            <ShieldCheck className="w-4 h-4 mt-0.5 flex-shrink-0 text-blue-600 dark:text-blue-400" />
            <div>
              <span className="font-semibold mr-2">{ui.privacyBadge}</span>
              <span className="text-blue-800/90 dark:text-blue-300/90">{ui.privacyNote}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={() => void runSupportCheck()}
              disabled={checking}
              className="btn-ghost btn-sm inline-flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} />
              <span>{ui.recheckBtn}</span>
            </button>
            <CopyButton text={reportText} label={ui.copyReportBtn} />
          </div>
        </div>

        {/* Compatibility banner */}
        <div className={`rounded-xl border px-4 py-4 ${bannerClasses}`}>
          <div className="flex items-start gap-3">
            {availability.status === 'supported' ? (
              <Bluetooth className="w-5 h-5 mt-0.5 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : availability.status === 'unavailable' ? (
              <AlertTriangle className="w-5 h-5 mt-0.5 flex-shrink-0 text-amber-600 dark:text-amber-400" />
            ) : (
              <BluetoothOff className="w-5 h-5 mt-0.5 flex-shrink-0 text-rose-600 dark:text-rose-400" />
            )}
            <div className="min-w-0">
              <div className="font-semibold text-base">
                {checking ? ui.checkingText : ui.statusTitles[availability.status]}
              </div>
              {!checking && (
                <p className="mt-1 text-sm opacity-90">
                  {ui.statusBodies[availability.status]}
                </p>
              )}
              {!checking && availability.availabilityError && (
                <p className="mt-1.5 text-xs font-mono opacity-80">
                  getAvailability(): {availability.availabilityError}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Summary KPI cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
            <div className="text-xs text-gray-500 dark:text-gray-400">{ui.statApi}</div>
            <div className="mt-1.5 text-lg font-semibold flex items-center gap-2">
              {availability.hasApi ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              ) : (
                <XCircle className="w-4 h-4 text-rose-500" />
              )}
              <span>{checking ? '…' : statusBadgeText}</span>
            </div>
          </div>
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
            <div className="text-xs text-gray-500 dark:text-gray-400">{ui.statAdapter}</div>
            <div className="mt-1.5 text-lg font-semibold">
              {checking
                ? '…'
                : availability.rawAvailability === true
                  ? ui.yes
                  : availability.rawAvailability === false
                    ? ui.no
                    : ui.unknown}
            </div>
          </div>
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
            <div className="text-xs text-gray-500 dark:text-gray-400">{ui.statSecure}</div>
            <div className="mt-1.5 text-lg font-semibold">
              {availability.isSecureContext ? ui.yes : ui.no}
            </div>
          </div>
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
            <div className="text-xs text-gray-500 dark:text-gray-400">{ui.statServices}</div>
            <div className="mt-1.5 text-lg font-semibold">{serviceSummary.total}</div>
          </div>
        </div>

        {/* Step 1: Scan & authorize */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 flex flex-col gap-4">
          <div>
            <h2 className="text-base font-semibold flex items-center gap-2">
              <BluetoothSearching className="w-4 h-4 text-brand-500" />
              <span>{ui.scanSectionTitle}</span>
            </h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{ui.scanSectionDesc}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setScanMode('all')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                scanMode === 'all'
                  ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                  : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
              }`}
            >
              {ui.modeAll}
            </button>
            <button
              type="button"
              onClick={() => setScanMode('filter')}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                scanMode === 'filter'
                  ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                  : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
              }`}
            >
              {ui.modeFilter}
            </button>
          </div>

          {scanMode === 'filter' && (
            <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-950/40 p-4 flex flex-col gap-3">
              <div>
                <div className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-2">
                  {ui.filterServicesLabel}
                </div>
                <div className="flex flex-wrap gap-2">
                  {SERVICE_FILTER_PRESETS.map((uuid) => {
                    const def = lookupGattService(uuid)
                    const active = selectedFilterUuids.includes(uuid)
                    return (
                      <button
                        key={uuid}
                        type="button"
                        onClick={() => toggleFilterService(uuid)}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                          active
                            ? 'border-brand-500 bg-brand-500 text-white'
                            : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 hover:border-brand-400'
                        }`}
                      >
                        {def ? `${def.names[language]} (0x${def.shortHex.toUpperCase()})` : uuid}
                      </button>
                    )
                  })}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {ui.namePrefixLabel}
                </label>
                <input
                  type="text"
                  value={namePrefix}
                  onChange={(e) => setNamePrefix(e.target.value)}
                  placeholder={ui.namePrefixPlaceholder}
                  className="w-full sm:max-w-xs rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>
          )}

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.optionalServicesLabel}
              </label>
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setOptionalInput(DEFAULT_OPTIONAL_TEXT)}
                  className="text-brand-600 dark:text-brand-400 hover:underline"
                >
                  {ui.useDefaultOptionalBtn}
                </button>
                <span className="text-gray-300 dark:text-gray-700">|</span>
                <button
                  type="button"
                  onClick={() => setOptionalInput('')}
                  className="text-gray-500 hover:underline"
                >
                  {ui.clearOptionalBtn}
                </button>
              </div>
            </div>
            <textarea
              rows={2}
              value={optionalInput}
              onChange={(e) => setOptionalInput(e.target.value)}
              placeholder={ui.optionalServicesPlaceholder}
              className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{ui.optionalServicesHint}</p>
            {parsedOptional.invalidTokens.length > 0 && (
              <p className="mt-1.5 text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                <span>{ui.invalidOptionalWarn(parsedOptional.invalidTokens)}</span>
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void handleScan()}
              disabled={!canScan || scanning}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-600 hover:bg-brand-700 disabled:bg-gray-300 dark:disabled:bg-gray-800 disabled:text-gray-500 text-white px-4 py-2 text-sm font-medium transition-colors"
            >
              <Bluetooth className={`w-4 h-4 ${scanning ? 'animate-pulse' : ''}`} />
              <span>{scanning ? ui.scanningBtn : ui.scanBtn}</span>
            </button>
            <span className="text-xs text-gray-500 dark:text-gray-400">{ui.autoConnectHint}</span>
          </div>

          {errorState && (
            <div className="rounded-lg border border-amber-200 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/30 px-4 py-3 text-sm text-amber-900 dark:text-amber-200">
              <div className="font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>{ui.errorTitles[errorState.kind]}</span>
              </div>
              <p className="mt-1 text-xs opacity-90">{ui.errorBodies[errorState.kind]}</p>
              {errorState.detail && (
                <p className="mt-1 text-xs font-mono opacity-75 break-all">{errorState.detail}</p>
              )}
            </div>
          )}
        </section>

        {/* Step 2: Authorized Device Card */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold flex items-center gap-2">
              {connState === 'connected' ? (
                <BluetoothConnected className="w-4 h-4 text-emerald-500" />
              ) : (
                <Bluetooth className="w-4 h-4 text-gray-400" />
              )}
              <span>{ui.deviceSectionTitle}</span>
            </h2>
            {normalizedDevice && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  connState === 'connected'
                    ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300'
                    : connState === 'connecting'
                      ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    connState === 'connected'
                      ? 'bg-emerald-500'
                      : connState === 'connecting'
                        ? 'bg-blue-500 animate-pulse'
                        : 'bg-gray-400'
                  }`}
                />
                {ui.connLabels[connState]}
              </span>
            )}
          </div>

          {!normalizedDevice ? (
            <div className="rounded-lg border border-dashed border-gray-300 dark:border-gray-700 py-8 px-4 text-center">
              <Bluetooth className="w-8 h-8 mx-auto text-gray-300 dark:text-gray-600" />
              <div className="mt-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                {ui.noDeviceTitle}
              </div>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{ui.noDeviceHint}</p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-950/40 p-3">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{ui.deviceNameLabel}</div>
                  <div className="mt-1 font-semibold text-sm break-all">
                    {normalizedDevice.displayName}
                  </div>
                  {!normalizedDevice.hasCustomName && (
                    <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                      {ui.unnamedHint}
                    </div>
                  )}
                </div>
                <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-950/40 p-3">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{ui.deviceIdLabel}</div>
                  <div className="mt-1 font-mono text-xs break-all">
                    {normalizedDevice.displayId}
                  </div>
                </div>
                <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-950/40 p-3">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{ui.deviceConnLabel}</div>
                  <div className="mt-1 font-semibold text-sm">
                    {ui.connLabels[normalizedDevice.connectionState]}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {connState !== 'connected' ? (
                  <button
                    type="button"
                    onClick={handleReconnect}
                    disabled={connState === 'connecting' || !normalizedDevice.hasGatt}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 dark:disabled:bg-gray-800 text-white px-3 py-1.5 text-sm font-medium transition-colors"
                  >
                    <BluetoothConnected className="w-4 h-4" />
                    <span>{connState === 'connecting' ? ui.connectingBtn : ui.connectBtn}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleDisconnect}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/60 px-3 py-1.5 text-sm font-medium transition-colors"
                  >
                    <Unplug className="w-4 h-4" />
                    <span>{ui.disconnectBtn}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleRefreshServices}
                  disabled={connState !== 'connected' || loadingServices}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 px-3 py-1.5 text-sm font-medium transition-colors"
                >
                  <RefreshCw className={`w-4 h-4 ${loadingServices ? 'animate-spin' : ''}`} />
                  <span>{ui.refreshServicesBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={handleClearView}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 px-3 py-1.5 text-sm font-medium transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{ui.clearDeviceBtn}</span>
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Step 3: GATT Services List */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold">{ui.servicesSectionTitle}</h2>
            <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
              <span>{ui.summaryTotal}: {serviceSummary.total}</span>
              <span>·</span>
              <span>{ui.summaryStandard}: {serviceSummary.standardCount}</span>
              <span>·</span>
              <span>{ui.summaryCustom}: {serviceSummary.customCount}</span>
            </div>
          </div>

          {normalizedServices.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={serviceQuery}
                  onChange={(e) => setServiceQuery(e.target.value)}
                  placeholder={ui.servicesSearchPlaceholder}
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 pl-8 pr-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
              <div className="flex items-center gap-1">
                {(['all', 'standard', 'custom'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setServiceTypeFilter(mode)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      serviceTypeFilter === mode
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    {mode === 'all' ? ui.filterAll : mode === 'standard' ? ui.filterStandard : ui.filterCustom}
                  </button>
                ))}
              </div>
            </div>
          )}

          {filteredServices.length === 0 ? (
            <div className="rounded-lg border border-dashed border-gray-300 dark:border-gray-700 py-8 px-4 text-center">
              <div className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {ui.servicesEmptyTitle}
              </div>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 max-w-xl mx-auto">
                {ui.servicesEmptyHint}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {filteredServices.map((svc) => {
                const expanded = !!expandedServiceUuids[svc.uuid128]
                const charState = charsByService[svc.uuid128]
                return (
                  <div
                    key={svc.uuid128}
                    className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-950/30 p-3.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-sm">{svc.name}</span>
                          <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-gray-200/80 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                            {ui.categories[svc.category]}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                              svc.isStandardSig
                                ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300'
                                : 'bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300'
                            }`}
                          >
                            {svc.isStandardSig ? ui.standardBadge : ui.customBadge}
                          </span>
                          {svc.isPrimary !== null && (
                            <span className="px-2 py-0.5 rounded text-[11px] bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300">
                              {svc.isPrimary ? ui.primaryBadge : ui.secondaryBadge}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{svc.description}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs font-mono text-gray-600 dark:text-gray-400">
                          {svc.shortHex && <span>0x{svc.shortHex.toUpperCase()}</span>}
                          <span className="break-all">{svc.uuid128}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleToggleCharacteristics(svc.uuid128)}
                        disabled={connState !== 'connected'}
                        className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 dark:text-brand-400 hover:underline disabled:opacity-40 flex-shrink-0"
                      >
                        {expanded ? (
                          <ChevronDown className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {charState?.loading
                            ? ui.loadingCharsBtn
                            : expanded
                              ? ui.hideCharsBtn
                              : ui.readCharsBtn}
                        </span>
                      </button>
                    </div>

                    {expanded && (
                      <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-800">
                        {charState?.loading && (
                          <div className="text-xs text-gray-500">{ui.loadingCharsBtn}</div>
                        )}
                        {charState?.error && (
                          <div className="text-xs text-amber-600 dark:text-amber-400">{charState.error}</div>
                        )}
                        {!charState?.loading && !charState?.error && charState?.items.length === 0 && (
                          <div className="text-xs text-gray-500">{ui.noCharsText}</div>
                        )}
                        {charState && charState.items.length > 0 && (
                          <div className="flex flex-col gap-2">
                            {charState.items.map((ch) => (
                              <div
                                key={ch.uuid128}
                                className="rounded border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-3 py-2 flex flex-wrap items-center justify-between gap-2"
                              >
                                <div className="font-mono text-xs text-gray-700 dark:text-gray-300 break-all">
                                  {ch.shortHex ? `0x${ch.shortHex.toUpperCase()} · ` : ''}
                                  {ch.uuid128}
                                </div>
                                <div className="flex flex-wrap gap-1">
                                  {ch.properties.map((p) => (
                                    <span
                                      key={p}
                                      className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300"
                                    >
                                      {ui.propLabels[p]}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </section>

        {/* Session event log */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <Activity className="w-4 h-4 text-gray-500" />
              <span>{ui.eventLogTitle}</span>
            </h2>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {ui.eventLogSubtitle(eventLog.length)}
            </span>
          </div>
          {eventLog.length === 0 ? (
            <div className="text-xs text-gray-500 dark:text-gray-400">{ui.eventLogEmpty}</div>
          ) : (
            <div className="max-h-56 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-800 text-xs">
              {eventLog.map((ev) => (
                <div key={ev.seq} className="py-1.5 flex items-center gap-3">
                  <span className="font-mono text-gray-400 flex-shrink-0">
                    {formatTime(ev.timestampMs)}
                  </span>
                  <span className="font-medium text-gray-700 dark:text-gray-300 flex-shrink-0">
                    {ui.eventLabels[ev.kind]}
                  </span>
                  <span className="text-gray-500 dark:text-gray-400 truncate">{ev.detail}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Compatibility Matrix */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5">
          <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
            <Info className="w-4 h-4 text-gray-500" />
            <span>{ui.compatTitle}</span>
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <tbody>
                {ui.compatRows.map((row) => (
                  <tr key={row.env} className="border-t first:border-t-0 border-gray-100 dark:border-gray-800">
                    <td className="py-2 pr-4 font-medium">{row.env}</td>
                    <td className="py-2 pr-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${
                          row.ok
                            ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300'
                            : 'bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {row.ok ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                        {row.support}
                      </span>
                    </td>
                    <td className="py-2 text-xs text-gray-500 dark:text-gray-400">{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Guide & Notes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5">
            <h2 className="text-sm font-semibold mb-2">{ui.guideTitle}</h2>
            <ol className="list-decimal list-inside space-y-1.5 text-xs text-gray-600 dark:text-gray-400">
              {ui.guideItems.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
          </section>
          <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5">
            <h2 className="text-sm font-semibold mb-2">{ui.notesTitle}</h2>
            <ul className="list-disc list-inside space-y-1.5 text-xs text-gray-600 dark:text-gray-400">
              {ui.notesItems.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </ToolPage>
  )
}
