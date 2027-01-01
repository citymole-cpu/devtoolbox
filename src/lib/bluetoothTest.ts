export type BluetoothLocaleCode = 'zh-CN' | 'en-US' | 'ja-JP'

export type BluetoothSupportStatus =
  | 'supported'
  | 'unavailable'
  | 'insecure'
  | 'unsupported'

export type BluetoothConnectionState = 'disconnected' | 'connecting' | 'connected'

export type GattServiceCategory =
  | 'system'
  | 'health'
  | 'sensor'
  | 'audio'
  | 'input'
  | 'fitness'
  | 'mesh'
  | 'other'
  | 'custom'

export type BluetoothErrorKind =
  | 'cancelled'
  | 'permission-denied'
  | 'unsupported'
  | 'network'
  | 'invalid-state'
  | 'aborted'
  | 'invalid-input'
  | 'unknown'

export type BluetoothEventKind =
  | 'check'
  | 'scan-start'
  | 'device-selected'
  | 'scan-cancelled'
  | 'connecting'
  | 'connected'
  | 'disconnected'
  | 'services-read'
  | 'characteristics-read'
  | 'cleared'
  | 'error'

export interface BluetoothCharacteristicPropertiesLike {
  broadcast?: boolean
  read?: boolean
  writeWithoutResponse?: boolean
  write?: boolean
  notify?: boolean
  indicate?: boolean
  authenticatedSignedWrites?: boolean
  reliableWrite?: boolean
  writableAuxiliaries?: boolean
}

export interface BluetoothRemoteGATTCharacteristicLike {
  uuid?: string
  properties?: BluetoothCharacteristicPropertiesLike
}

export interface BluetoothRemoteGATTServiceLike {
  uuid?: string
  isPrimary?: boolean
  getCharacteristics?: () => Promise<BluetoothRemoteGATTCharacteristicLike[]>
}

export interface BluetoothRemoteGATTServerLike {
  connected?: boolean
  connect?: () => Promise<BluetoothRemoteGATTServerLike>
  disconnect?: () => void
  getPrimaryServices?: () => Promise<BluetoothRemoteGATTServiceLike[]>
}

export interface BluetoothDeviceLike {
  id?: string
  name?: string | null
  gatt?: BluetoothRemoteGATTServerLike | null
  addEventListener?: (type: string, listener: () => void) => void
  removeEventListener?: (type: string, listener: () => void) => void
}

export interface BluetoothScanFilterLike {
  services?: Array<string | number>
  namePrefix?: string
}

export interface BluetoothRequestDeviceOptionsLike {
  acceptAllDevices?: boolean
  filters?: BluetoothScanFilterLike[]
  optionalServices?: Array<string | number>
}

export interface BluetoothApiLike {
  getAvailability?: () => Promise<boolean>
  requestDevice?: (
    options?: BluetoothRequestDeviceOptionsLike
  ) => Promise<BluetoothDeviceLike>
}

export interface NavigatorWithBluetooth {
  bluetooth?: BluetoothApiLike | null
}

export interface BluetoothSupportCheck {
  status: 'supported' | 'insecure' | 'unsupported'
  hasApi: boolean
  hasGetAvailability: boolean
  isSecureContext: boolean
}

export interface BluetoothAvailabilityResult {
  status: BluetoothSupportStatus
  hasApi: boolean
  hasGetAvailability: boolean
  isSecureContext: boolean
  rawAvailability: boolean | null
  availabilityError: string | null
}

export interface NormalizedGattUuid {
  uuid128: string
  shortHex: string | null
  isStandardSig: boolean
}

export interface GattServiceDefinition {
  shortHex: string
  uuid128: string
  sigName: string
  category: Exclude<GattServiceCategory, 'custom'>
  names: Record<BluetoothLocaleCode, string>
  descriptions: Record<BluetoothLocaleCode, string>
}

export interface NormalizedGattService {
  uuid128: string
  shortHex: string | null
  isStandardSig: boolean
  isKnown: boolean
  isPrimary: boolean | null
  category: GattServiceCategory
  name: string
  sigName: string | null
  description: string
}

export interface NormalizedGattCharacteristic {
  uuid128: string
  shortHex: string | null
  isStandardSig: boolean
  properties: CharacteristicPropertyKey[]
}

export type CharacteristicPropertyKey =
  | 'read'
  | 'write'
  | 'writeWithoutResponse'
  | 'notify'
  | 'indicate'
  | 'broadcast'
  | 'authenticatedSignedWrites'
  | 'reliableWrite'
  | 'writableAuxiliaries'

export interface NormalizedBluetoothDevice {
  id: string | null
  name: string | null
  hasId: boolean
  hasCustomName: boolean
  displayId: string
  displayName: string
  hasGatt: boolean
  connectionState: BluetoothConnectionState
}

export interface GattServiceSummary {
  total: number
  standardCount: number
  customCount: number
  knownCount: number
  byCategory: Record<GattServiceCategory, number>
}

export interface ParsedOptionalServices {
  validUuids: string[]
  entries: NormalizedGattUuid[]
  invalidTokens: string[]
}

export interface BuildScanOptionsInput {
  mode: 'all' | 'filter'
  filterServiceUuids?: string[]
  namePrefix?: string
  optionalServiceUuids?: string[]
}

export type BuildScanOptionsResult =
  | { ok: true; options: BluetoothRequestDeviceOptionsLike }
  | { ok: false; errorKey: 'filter-required' | 'invalid-service-uuid' }

export interface BluetoothEventRecord {
  seq: number
  timestampMs: number
  kind: BluetoothEventKind
  detail: string
}

export interface BluetoothReportParams {
  locale: BluetoothLocaleCode
  timestampIso: string
  availability: BluetoothAvailabilityResult
  device: NormalizedBluetoothDevice | null
  services: NormalizedGattService[]
  queriedOptionalServices?: string[]
  userAgent?: string
}

export const BLUETOOTH_BASE_UUID_SUFFIX = '-0000-1000-8000-00805f9b34fb'
export const MAX_BLUETOOTH_EVENT_LOG = 30

const UUID_128_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const SHORT_HEX_RE = /^(?:0x)?([0-9a-f]{4}|[0-9a-f]{8})$/i
const STANDARD_BASE_PREFIX_RE = /^([0-9a-f]{8})-0000-1000-8000-00805f9b34fb$/i

const CHARACTERISTIC_PROPERTY_KEYS: readonly CharacteristicPropertyKey[] = [
  'read',
  'write',
  'writeWithoutResponse',
  'notify',
  'indicate',
  'broadcast',
  'authenticatedSignedWrites',
  'reliableWrite',
  'writableAuxiliaries',
] as const

const FALLBACK_LABELS: Record<
  BluetoothLocaleCode,
  { unnamedDevice: string; unknownId: string; unknownService: string; customService: string; customDesc: string; unknownSigDesc: string }
> = {
  'zh-CN': {
    unnamedDevice: '未命名设备',
    unknownId: '未知 ID',
    unknownService: '未收录的标准 SIG 服务',
    customService: '自定义 GATT 服务',
    customDesc: '厂商或应用自定义的 128 位 UUID 服务。',
    unknownSigDesc: '符合 Bluetooth SIG 基础 UUID 格式，但不在内置常见目录中。',
  },
  'en-US': {
    unnamedDevice: 'Unnamed Device',
    unknownId: 'Unknown ID',
    unknownService: 'Unlisted Standard SIG Service',
    customService: 'Custom GATT Service',
    customDesc: 'Vendor or application-specific 128-bit UUID service.',
    unknownSigDesc: 'Matches the Bluetooth SIG base UUID format, not in the built-in common catalog.',
  },
  'ja-JP': {
    unnamedDevice: '名称未設定デバイス',
    unknownId: 'ID 不明',
    unknownService: '未収録の標準 SIG サービス',
    customService: 'カスタム GATT サービス',
    customDesc: 'ベンダーまたはアプリ独自の 128 ビット UUID サービス。',
    unknownSigDesc: 'Bluetooth SIG ベース UUID 形式に一致しますが、内蔵の主要一覧にありません。',
  },
}

const SERVICE_ALIAS_TO_SHORT_HEX: Record<string, string> = {
  generic_access: '1800',
  generic_attribute: '1801',
  immediate_alert: '1802',
  link_loss: '1803',
  tx_power: '1804',
  current_time: '1805',
  reference_time_update: '1806',
  next_dst_change: '1807',
  glucose: '1808',
  health_thermometer: '1809',
  device_information: '180a',
  heart_rate: '180d',
  phone_alert_status: '180e',
  battery_service: '180f',
  blood_pressure: '1810',
  alert_notification: '1811',
  human_interface_device: '1812',
  scan_parameters: '1813',
  running_speed_and_cadence: '1814',
  automation_io: '1815',
  cycling_speed_and_cadence: '1816',
  cycling_power: '1818',
  location_and_navigation: '1819',
  environmental_sensing: '181a',
  body_composition: '181b',
  user_data: '181c',
  weight_scale: '181d',
  bond_management: '181e',
  continuous_glucose_monitoring: '181f',
  internet_protocol_support: '1820',
  indoor_positioning: '1821',
  pulse_oximeter: '1822',
  http_proxy: '1823',
  transport_discovery: '1824',
  object_transfer: '1825',
  fitness_machine: '1826',
  mesh_provisioning: '1827',
  mesh_proxy: '1828',
  volume_control: '1844',
  media_control: '1848',
  telephone_bearer: '184b',
  microphone_control: '184d',
  audio_stream_control: '184e',
  broadcast_audio_scan: '184f',
  published_audio_capabilities: '1850',
  common_audio: '1853',
  telephony_and_media_audio: '1855',
}

function makeSigService(
  shortHex: string,
  sigName: string,
  category: Exclude<GattServiceCategory, 'custom'>,
  zhName: string,
  jaName: string,
  zhDesc: string,
  enDesc: string,
  jaDesc: string
): GattServiceDefinition {
  const normalizedHex = shortHex.toLowerCase().padStart(4, '0')
  return {
    shortHex: normalizedHex,
    uuid128: `${normalizedHex.padStart(8, '0')}${BLUETOOTH_BASE_UUID_SUFFIX}`,
    sigName,
    category,
    names: {
      'zh-CN': zhName,
      'en-US': sigName,
      'ja-JP': jaName,
    },
    descriptions: {
      'zh-CN': zhDesc,
      'en-US': enDesc,
      'ja-JP': jaDesc,
    },
  }
}

export const GATT_SERVICE_CATALOG: readonly GattServiceDefinition[] = [
  makeSigService('1800', 'Generic Access', 'system', '通用访问', 'ジェネリックアクセス', '设备名称、外观与连接参数等基础信息。', 'Core device name, appearance, and connection parameters.', 'デバイス名、外観、接続パラメータ等の基本情報。'),
  makeSigService('1801', 'Generic Attribute', 'system', '通用属性', 'ジェネリックアトリビュート', 'GATT 服务变更通知与属性协议元数据。', 'GATT service-changed indications and attribute metadata.', 'GATT サービス変更通知と属性メタデータ。'),
  makeSigService('1802', 'Immediate Alert', 'other', '即时警报', '即時アラート', '触发设备即时提醒或寻物提示音。', 'Triggers an immediate alert level on the device.', 'デバイスで即時アラートを発生させます。'),
  makeSigService('1803', 'Link Loss', 'other', '断连警报', 'リンクロス', '蓝牙连接断开时执行的警报级别设置。', 'Defines alert behavior when the Bluetooth link drops.', 'Bluetooth 接続切断時のアラート動作を定義します。'),
  makeSigService('1804', 'Tx Power', 'sensor', '发射功率', '送信電力', '读取设备当前的无线发射功率电平。', 'Reports the current transmit power level of the device.', 'デバイスの現在の送信電力レベルを報告します。'),
  makeSigService('1805', 'Current Time', 'system', '当前时间', '現在時刻', '设备与主机间的日期时间同步服务。', 'Exposes current date, time, and local time information.', '現在の日時・ローカル時刻情報を提供します。'),
  makeSigService('1806', 'Reference Time Update', 'system', '参考时间更新', '基準時刻更新', '控制外部参考时钟源的时间更新状态。', 'Controls updates from an external reference time source.', '外部基準クロックからの時刻更新を制御します。'),
  makeSigService('1807', 'Next DST Change', 'system', '夏令时切换', '次回夏時間変更', '提供下一次夏令时切换时间与偏移。', 'Provides the next daylight saving time transition.', '次回のサマータイム切替情報を提供します。'),
  makeSigService('1808', 'Glucose', 'health', '血糖监测', '血糖値', '传输血糖测量记录与传感器上下文信息。', 'Exposes blood glucose measurements and context records.', '血糖値の測定データとコンテキスト情報を提供します。'),
  makeSigService('1809', 'Health Thermometer', 'health', '健康体温计', '健康体温計', '读取体温测量值、类型与测量间隔。', 'Reports body temperature measurements and measurement interval.', '体温の測定値や測定間隔を報告します。'),
  makeSigService('180a', 'Device Information', 'system', '设备信息', 'デバイス情報', '制造商、型号、序列号及硬件/固件版本。', 'Manufacturer, model number, serial, and firmware/hardware revisions.', 'メーカー名、モデル番号、シリアル、ファームウェア情報。'),
  makeSigService('180d', 'Heart Rate', 'health', '心率服务', '心拍数', '实时心率测量、传感器位置与能耗数据。', 'Real-time heart rate measurements, sensor location, and energy expended.', 'リアルタイム心拍数、センサー位置、消費エネルギー。'),
  makeSigService('180e', 'Phone Alert Status', 'other', '来电提醒状态', '着信アラート状態', '同步电话响铃与静音提醒状态。', 'Exposes phone alert status such as ringing or mute.', '着信音やミュートなどのアラート状態を提供します。'),
  makeSigService('180f', 'Battery Service', 'system', '电池服务', 'バッテリーサービス', '读取设备剩余电量百分比与电量通知。', 'Reports battery level percentage and change notifications.', 'バッテリー残量（%）と変化通知を提供します。'),
  makeSigService('1810', 'Blood Pressure', 'health', '血压服务', '血圧', '传输收缩压、舒张压、平均动脉压与脉率。', 'Transmits blood pressure measurements and pulse rate.', '収縮期・拡張期血圧および脈拍数を送信します。'),
  makeSigService('1811', 'Alert Notification', 'other', '警报通知', 'アラート通知', '传递未读消息或系统提醒计数与类别。', 'Exposes unread alerts and notification categories.', '未読アラートや通知カテゴリを配信します。'),
  makeSigService('1812', 'Human Interface Device', 'input', '人机接口设备 (HID)', 'ヒューマンインターフェース (HID)', '键盘、鼠标、手柄等外设输入报告服务。', 'Input/output reports for keyboards, mice, and controllers.', 'キーボード、マウス、コントローラー等の入出力レポート。'),
  makeSigService('1813', 'Scan Parameters', 'system', '扫描参数', 'スキャンパラメータ', '交换低功耗扫描间隔与窗口参数。', 'Exchanges LE scan interval and scan window parameters.', 'LE スキャン間隔およびウィンドウ設定を交換します。'),
  makeSigService('1814', 'Running Speed and Cadence', 'fitness', '跑步速度与步频', 'ランニング速度・ケイデンス', '传输跑步配速、步频、步幅与总距离。', 'Provides running speed, cadence, stride length, and distance.', '走行速度、ケイデンス、ストライド長、距離を提供します。'),
  makeSigService('1815', 'Automation IO', 'input', '自动化 IO', 'オートメーション IO', '通用数字/模拟输入输出控制接口。', 'Generic digital and analog input/output control interface.', '汎用デジタル／アナログ入出力制御インターフェース。'),
  makeSigService('1816', 'Cycling Speed and Cadence', 'fitness', '骑行速度与踏频', 'サイクリング速度・ケイデンス', '读取车轮与曲柄累计转速与时间数据。', 'Reports wheel and crank revolution data for cycling.', '自転車のホイール・クランク回転数データを報告します。'),
  makeSigService('1818', 'Cycling Power', 'fitness', '骑行功率', 'サイクリングパワー', '实时功率输出、扭矩与踏频矢量数据。', 'Real-time cycling power output, torque, and balance data.', 'リアルタイムのパワー出力・トルク・バランスデータ。'),
  makeSigService('1819', 'Location and Navigation', 'sensor', '定位与导航', '位置情報・ナビゲーション', '提供经纬度、速度、航向与海拔信息。', 'Provides position, speed, heading, and elevation data.', '位置座標、速度、方位、標高データを提供します。'),
  makeSigService('181a', 'Environmental Sensing', 'sensor', '环境传感', '環境センサー', '温度、湿度、气压、光照与空气质量读数。', 'Exposes temperature, humidity, pressure, and air sensor data.', '温度、湿度、気圧、空気質等のセンサー値を提供します。'),
  makeSigService('181b', 'Body Composition', 'health', '体成分服务', '体組成', '传输体脂率、肌肉量与基础代谢等指标。', 'Transmits body fat, muscle mass, and basal metabolic metrics.', '体脂肪率、筋肉量、基礎代謝等の指標を送信します。'),
  makeSigService('181c', 'User Data', 'health', '用户数据', 'ユーザーデータ', '保存测量相关的身高、年龄等用户档案字段。', 'Stores profile fields such as height, weight, and age.', '身長・体重・年齢等のユーザープロフィール情報。'),
  makeSigService('181d', 'Weight Scale', 'health', '体重秤服务', '体重計', '读取体重测量值与时间戳记录。', 'Reports weight scale measurements and timestamps.', '体重の測定値とタイムスタンプを報告します。'),
  makeSigService('181e', 'Bond Management', 'system', '配对管理', 'ボンド管理', '管理设备保存的绑定与配对信息。', 'Manages stored bonding and pairing entries on the device.', 'デバイスに保存されたボンディング／ペアリング情報を管理します。'),
  makeSigService('181f', 'Continuous Glucose Monitoring', 'health', '连续血糖监测', '持続血糖モニタリング', '提供连续动态血糖会话与趋势数据。', 'Delivers continuous glucose monitoring session data.', '持続血糖モニタリングのセッション・推移データを提供します。'),
  makeSigService('1820', 'Internet Protocol Support', 'other', 'IP 支持服务', 'IP サポート', '支持通过低功耗蓝牙传输 IPv6 数据包。', 'Enables IPv6 packet transport over Bluetooth LE.', 'Bluetooth LE 上での IPv6 パケット通信を有効化します。'),
  makeSigService('1821', 'Indoor Positioning', 'sensor', '室内定位', '屋内測位', '广播楼层、坐标与室内信标位置信息。', 'Exposes indoor coordinates, floor number, and uncertainty.', '屋内座標やフロア情報等の測位メタデータを提供します。'),
  makeSigService('1822', 'Pulse Oximeter', 'health', '血氧仪服务', 'パルスオキシメーター', '传输血氧饱和度 (SpO2) 与脉搏波形数据。', 'Reports blood oxygen saturation (SpO2) and pulse rate.', '血中酸素飽和度（SpO2）と脈拍数を報告します。'),
  makeSigService('1823', 'HTTP Proxy', 'other', 'HTTP 代理', 'HTTP プロキシ', '允许低功耗设备经网关发起 HTTP 请求。', 'Allows LE peripherals to issue HTTP requests via a proxy.', 'LE 機器がプロキシ経由で HTTP リクエストを送信できます。'),
  makeSigService('1824', 'Transport Discovery', 'other', '传输发现', 'トランスポート検出', '发现设备支持的额外无线传输方式。', 'Advertises additional wireless transport capabilities.', 'デバイスが対応する他の無線方式を通知します。'),
  makeSigService('1825', 'Object Transfer', 'other', '对象传输', 'オブジェクト転送', '用于固件或大型二进制数据的读写传输。', 'Transfers structured objects or large binary payloads.', 'ファームウェアや大きなバイナリデータを転送します。'),
  makeSigService('1826', 'Fitness Machine', 'fitness', '健身器械', 'フィットネスマシン', '跑步机、动感单车、划船机等运动数据与控制。', 'Data and control for treadmills, indoor bikes, and rowers.', 'トレッドミルやインドアバイク等の計測・制御サービス。'),
  makeSigService('1827', 'Mesh Provisioning', 'mesh', 'Mesh 配网', 'Mesh プロビジョニング', '用于将节点加入蓝牙 Mesh 网络。', 'Provisions unprovisioned nodes into a Bluetooth Mesh network.', 'ノードを Bluetooth Mesh ネットワークへ追加します。'),
  makeSigService('1828', 'Mesh Proxy', 'mesh', 'Mesh 代理', 'Mesh プロキシ', '通过 GATT 连接转发蓝牙 Mesh 消息。', 'Relays Bluetooth Mesh messages over a GATT bearer.', 'GATT 接続を介して Bluetooth Mesh メッセージを中継します。'),
  makeSigService('1843', 'Audio Input Control', 'audio', '音频输入控制', 'オーディオ入力制御', '控制音频输入增益、静音与输入源类型。', 'Controls audio input gain, mute, and input source type.', '音声入力のゲイン、ミュート、入力種別を制御します。'),
  makeSigService('1844', 'Volume Control', 'audio', '音量控制', '音量制御', '管理 LE Audio 音量设置与静音状态。', 'Manages LE Audio volume level and mute state.', 'LE Audio の音量レベルとミュート状態を管理します。'),
  makeSigService('1845', 'Volume Offset Control', 'audio', '音量偏移控制', '音量オフセット制御', '微调多声道输出之间的音量偏移量。', 'Adjusts per-output volume offsets for multi-channel audio.', 'マルチチャネル出力ごとの音量オフセットを調整します。'),
  makeSigService('1848', 'Media Control', 'audio', '媒体控制', 'メディア制御', '播放、暂停、切歌与媒体元数据控制。', 'Playback control and metadata for LE Audio media players.', '再生・停止・曲送りやメディアメタデータを制御します。'),
  makeSigService('184b', 'Telephone Bearer', 'audio', '电话承载服务', '電話ベアラ', '管理通话状态、来电显示与接听控制。', 'Manages call state, caller info, and call control.', '通話状態や発信者情報、応答操作を管理します。'),
  makeSigService('184d', 'Microphone Control', 'audio', '麦克风控制', 'マイク制御', '控制音频设备的麦克风静音与状态。', 'Controls microphone mute status on audio devices.', 'オーディオ機器のマイクミュート状態を制御します。'),
  makeSigService('184e', 'Audio Stream Control', 'audio', '音频流控制', 'オーディオストリーム制御', '配置并启停 LE Audio 单播音频流端点。', 'Configures LE Audio unicast stream endpoints and states.', 'LE Audio ユニキャスト音声ストリームを制御します。'),
  makeSigService('184f', 'Broadcast Audio Scan', 'audio', '广播音频扫描', 'ブロードキャスト音声スキャン', '协助接收端扫描与同步广播音频源。', 'Assists receivers with scanning broadcast audio sources.', '受信機のブロードキャスト音声検索・同期を支援します。'),
  makeSigService('1850', 'Published Audio Capabilities', 'audio', '已发布音频能力', '公開オーディオ機能', '声明设备支持的音频编解码与声道配置。', 'Advertises supported audio codecs and channel configurations.', '対応音声コーデックやチャネル構成を通知します。'),
  makeSigService('1853', 'Common Audio', 'audio', '通用音频服务', '共通オーディオ', '协调 LE Audio 相关音频服务的组合能力。', 'Coordinates composite LE Audio service profiles.', 'LE Audio 関連サービスの組み合わせを協調管理します。'),
  makeSigService('1855', 'Telephony and Media Audio', 'audio', '通话与媒体音频', '通話・メディアオーディオ', '声明耳机/主机支持的通话与媒体音频角色。', 'Declares telephony and media audio profile roles.', '通話およびメディア音声プロファイルの役割を宣言します。'),
]

const GATT_SERVICE_MAP = new Map<string, GattServiceDefinition>(
  GATT_SERVICE_CATALOG.map((entry) => [entry.uuid128, entry])
)

export const DEFAULT_OPTIONAL_SERVICE_UUIDS: readonly string[] = [
  '1800',
  '1801',
  '180a',
  '180f',
  '180d',
  '1809',
  '1812',
  '181a',
  '1816',
  '1818',
  '1826',
  '1805',
  '1804',
  '1802',
  '1803',
  '1810',
  '181b',
  '181d',
  '1822',
  '1844',
].map((hex) => `${hex.padStart(8, '0')}${BLUETOOTH_BASE_UUID_SUFFIX}`)

export const SERVICE_FILTER_PRESETS: readonly string[] = [
  '180f',
  '180a',
  '180d',
  '1809',
  '1812',
  '181a',
  '1816',
  '1826',
  '1805',
].map((hex) => `${hex.padStart(8, '0')}${BLUETOOTH_BASE_UUID_SUFFIX}`)

/**
 * Check whether navigator exposes a usable Web Bluetooth API object.
 */
export function isBluetoothApiPresent(
  nav: unknown
): nav is NavigatorWithBluetooth & {
  bluetooth: BluetoothApiLike & {
    requestDevice: NonNullable<BluetoothApiLike['requestDevice']>
  }
} {
  if (typeof nav !== 'object' || nav === null) return false
  const bt = (nav as NavigatorWithBluetooth).bluetooth
  return typeof bt === 'object' && bt !== null && typeof bt.requestDevice === 'function'
}

/**
 * Resolve secure context flag safely for browser and test environments.
 */
export function resolveIsSecureContext(explicit?: unknown): boolean {
  if (typeof explicit === 'boolean') return explicit
  if (typeof globalThis === 'object' && globalThis !== null) {
    const flag = (globalThis as { isSecureContext?: unknown }).isSecureContext
    if (typeof flag === 'boolean') return flag
  }
  return true
}

/**
 * Synchronous detection of Web Bluetooth API availability and secure context.
 */
export function detectBluetoothSupport(
  nav: unknown,
  options?: { isSecureContext?: boolean }
): BluetoothSupportCheck {
  const secure = resolveIsSecureContext(options?.isSecureContext)
  const hasApi = isBluetoothApiPresent(nav)
  const hasGetAvailability =
    hasApi && typeof nav.bluetooth.getAvailability === 'function'

  if (!secure) {
    return {
      status: 'insecure',
      hasApi,
      hasGetAvailability,
      isSecureContext: false,
    }
  }
  if (!hasApi) {
    return {
      status: 'unsupported',
      hasApi: false,
      hasGetAvailability: false,
      isSecureContext: true,
    }
  }
  return {
    status: 'supported',
    hasApi: true,
    hasGetAvailability,
    isSecureContext: true,
  }
}

/**
 * Asynchronously check Web Bluetooth support and adapter availability (getAvailability).
 */
export async function checkBluetoothAvailability(
  nav: unknown,
  options?: { isSecureContext?: boolean }
): Promise<BluetoothAvailabilityResult> {
  const base = detectBluetoothSupport(nav, options)
  if (base.status !== 'supported' || !isBluetoothApiPresent(nav)) {
    return {
      status: base.status,
      hasApi: base.hasApi,
      hasGetAvailability: base.hasGetAvailability,
      isSecureContext: base.isSecureContext,
      rawAvailability: null,
      availabilityError: null,
    }
  }

  if (!base.hasGetAvailability || !nav.bluetooth.getAvailability) {
    return {
      status: 'supported',
      hasApi: true,
      hasGetAvailability: false,
      isSecureContext: true,
      rawAvailability: null,
      availabilityError: null,
    }
  }

  try {
    const available = await nav.bluetooth.getAvailability()
    if (typeof available !== 'boolean') {
      return {
        status: 'supported',
        hasApi: true,
        hasGetAvailability: true,
        isSecureContext: true,
        rawAvailability: null,
        availabilityError: 'Invalid non-boolean value from getAvailability()',
      }
    }
    return {
      status: available ? 'supported' : 'unavailable',
      hasApi: true,
      hasGetAvailability: true,
      isSecureContext: true,
      rawAvailability: available,
      availabilityError: null,
    }
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : typeof err === 'string'
          ? err
          : 'getAvailability() failed'
    return {
      status: 'supported',
      hasApi: true,
      hasGetAvailability: true,
      isSecureContext: true,
      rawAvailability: null,
      availabilityError: message,
    }
  }
}

/**
 * Normalize a GATT UUID (16/32-bit number, 4/8-char hex, known W3C alias, or 128-bit UUID).
 * Returns null for invalid inputs.
 */
export function normalizeGattServiceUuid(rawUuid: unknown): NormalizedGattUuid | null {
  if (typeof rawUuid === 'number') {
    if (!Number.isInteger(rawUuid) || rawUuid < 0 || rawUuid > 0xffffffff) {
      return null
    }
    const hex8 = rawUuid.toString(16).padStart(8, '0')
    const shortHex = rawUuid <= 0xffff ? rawUuid.toString(16).padStart(4, '0') : hex8
    return {
      uuid128: `${hex8}${BLUETOOTH_BASE_UUID_SUFFIX}`,
      shortHex,
      isStandardSig: true,
    }
  }

  if (typeof rawUuid !== 'string') return null
  const trimmed = rawUuid.trim().toLowerCase()
  if (!trimmed) return null

  const aliasHex = SERVICE_ALIAS_TO_SHORT_HEX[trimmed]
  if (aliasHex) {
    return {
      uuid128: `${aliasHex.padStart(8, '0')}${BLUETOOTH_BASE_UUID_SUFFIX}`,
      shortHex: aliasHex,
      isStandardSig: true,
    }
  }

  const shortMatch = SHORT_HEX_RE.exec(trimmed)
  if (shortMatch) {
    const rawHex = shortMatch[1]
    const hex8 = rawHex.padStart(8, '0')
    const shortHex = hex8.startsWith('0000') ? hex8.slice(4) : hex8
    return {
      uuid128: `${hex8}${BLUETOOTH_BASE_UUID_SUFFIX}`,
      shortHex,
      isStandardSig: true,
    }
  }

  if (UUID_128_RE.test(trimmed)) {
    const baseMatch = STANDARD_BASE_PREFIX_RE.exec(trimmed)
    if (baseMatch) {
      const hex8 = baseMatch[1]
      const shortHex = hex8.startsWith('0000') ? hex8.slice(4) : hex8
      return {
        uuid128: trimmed,
        shortHex,
        isStandardSig: true,
      }
    }
    return {
      uuid128: trimmed,
      shortHex: null,
      isStandardSig: false,
    }
  }

  return null
}

/**
 * Look up a known standard Bluetooth SIG GATT service definition by any accepted UUID format.
 */
export function lookupGattService(rawUuid: unknown): GattServiceDefinition | null {
  const normalized = normalizeGattServiceUuid(rawUuid)
  if (!normalized) return null
  return GATT_SERVICE_MAP.get(normalized.uuid128) ?? null
}

/**
 * Normalize a single GATT service object or UUID string with localized label & category.
 */
export function normalizeGattService(
  rawService: unknown,
  locale: BluetoothLocaleCode = 'zh-CN'
): NormalizedGattService | null {
  const labels = FALLBACK_LABELS[locale] ?? FALLBACK_LABELS['zh-CN']
  let rawUuid: unknown = null
  let isPrimary: boolean | null = null

  if (typeof rawService === 'string' || typeof rawService === 'number') {
    rawUuid = rawService
  } else if (typeof rawService === 'object' && rawService !== null) {
    const obj = rawService as BluetoothRemoteGATTServiceLike
    rawUuid = obj.uuid
    isPrimary = typeof obj.isPrimary === 'boolean' ? obj.isPrimary : null
  } else {
    return null
  }

  const normalizedUuid = normalizeGattServiceUuid(rawUuid)
  if (!normalizedUuid) return null

  const known = GATT_SERVICE_MAP.get(normalizedUuid.uuid128) ?? null
  if (known) {
    return {
      uuid128: normalizedUuid.uuid128,
      shortHex: known.shortHex,
      isStandardSig: true,
      isKnown: true,
      isPrimary,
      category: known.category,
      name: known.names[locale] ?? known.sigName,
      sigName: known.sigName,
      description: known.descriptions[locale] ?? known.descriptions['en-US'],
    }
  }

  if (normalizedUuid.isStandardSig) {
    return {
      uuid128: normalizedUuid.uuid128,
      shortHex: normalizedUuid.shortHex,
      isStandardSig: true,
      isKnown: false,
      isPrimary,
      category: 'other',
      name: labels.unknownService,
      sigName: null,
      description: labels.unknownSigDesc,
    }
  }

  return {
    uuid128: normalizedUuid.uuid128,
    shortHex: null,
    isStandardSig: false,
    isKnown: false,
    isPrimary,
    category: 'custom',
    name: labels.customService,
    sigName: null,
    description: labels.customDesc,
  }
}

/**
 * Normalize, deduplicate, and sort a list of GATT services.
 */
export function normalizeGattServices(
  rawServices: unknown,
  locale: BluetoothLocaleCode = 'zh-CN'
): NormalizedGattService[] {
  if (!Array.isArray(rawServices)) return []
  const byUuid = new Map<string, NormalizedGattService>()
  for (const item of rawServices) {
    const normalized = normalizeGattService(item, locale)
    if (!normalized) continue
    if (!byUuid.has(normalized.uuid128)) {
      byUuid.set(normalized.uuid128, normalized)
    }
  }

  return [...byUuid.values()].sort((a, b) => {
    if (a.isStandardSig !== b.isStandardSig) return a.isStandardSig ? -1 : 1
    if (a.shortHex && b.shortHex) return a.shortHex.localeCompare(b.shortHex)
    return a.uuid128.localeCompare(b.uuid128)
  })
}

/**
 * Compute counts by standard/custom/known status and category for normalized GATT services.
 */
export function summarizeGattServices(
  services: readonly NormalizedGattService[]
): GattServiceSummary {
  const byCategory: Record<GattServiceCategory, number> = {
    system: 0,
    health: 0,
    sensor: 0,
    audio: 0,
    input: 0,
    fitness: 0,
    mesh: 0,
    other: 0,
    custom: 0,
  }
  let standardCount = 0
  let customCount = 0
  let knownCount = 0

  for (const svc of services) {
    if (svc.isStandardSig) {
      standardCount += 1
    } else {
      customCount += 1
    }
    if (svc.isKnown) knownCount += 1
    byCategory[svc.category] = (byCategory[svc.category] ?? 0) + 1
  }

  return {
    total: services.length,
    standardCount,
    customCount,
    knownCount,
    byCategory,
  }
}

/**
 * Parse comma/semicolon/whitespace separated optional service UUIDs.
 */
export function parseOptionalServiceInput(input: unknown): ParsedOptionalServices {
  if (typeof input !== 'string') {
    return { validUuids: [], entries: [], invalidTokens: [] }
  }
  const tokens = input
    .split(/[\s,;]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0)

  const seen = new Set<string>()
  const entries: NormalizedGattUuid[] = []
  const invalidTokens: string[] = []

  for (const token of tokens) {
    const normalized = normalizeGattServiceUuid(token)
    if (!normalized) {
      invalidTokens.push(token)
      continue
    }
    if (!seen.has(normalized.uuid128)) {
      seen.add(normalized.uuid128)
      entries.push(normalized)
    }
  }

  return {
    validUuids: entries.map((e) => e.uuid128),
    entries,
    invalidTokens,
  }
}

/**
 * Normalize a BluetoothDevice-like object safely with fallbacks for empty/missing name or ID.
 */
export function normalizeBluetoothDevice(
  rawDevice: unknown,
  locale: BluetoothLocaleCode = 'zh-CN',
  overrideState?: BluetoothConnectionState
): NormalizedBluetoothDevice | null {
  if (typeof rawDevice !== 'object' || rawDevice === null) return null
  const dev = rawDevice as BluetoothDeviceLike
  const labels = FALLBACK_LABELS[locale] ?? FALLBACK_LABELS['zh-CN']

  const rawId = typeof dev.id === 'string' ? dev.id.trim() : ''
  const rawName = typeof dev.name === 'string' ? dev.name.trim() : ''
  const hasGatt = typeof dev.gatt === 'object' && dev.gatt !== null

  const connectedFromDevice = hasGatt && dev.gatt?.connected === true
  const connectionState: BluetoothConnectionState =
    overrideState ?? (connectedFromDevice ? 'connected' : 'disconnected')

  return {
    id: rawId || null,
    name: rawName || null,
    hasId: rawId.length > 0,
    hasCustomName: rawName.length > 0,
    displayId: rawId || labels.unknownId,
    displayName: rawName || labels.unnamedDevice,
    hasGatt,
    connectionState,
  }
}

/**
 * Build sanitized requestDevice() options for either "all devices" or filtered scan modes.
 */
export function buildRequestDeviceOptions(
  input: BuildScanOptionsInput
): BuildScanOptionsResult {
  const optionalSeen = new Set<string>()
  const optionalList: string[] = []

  for (const raw of input.optionalServiceUuids ?? []) {
    const parsed = normalizeGattServiceUuid(raw)
    if (!parsed) {
      return { ok: false, errorKey: 'invalid-service-uuid' }
    }
    if (!optionalSeen.has(parsed.uuid128)) {
      optionalSeen.add(parsed.uuid128)
      optionalList.push(parsed.uuid128)
    }
  }

  if (input.mode === 'all') {
    const options: BluetoothRequestDeviceOptionsLike = {
      acceptAllDevices: true,
    }
    if (optionalList.length > 0) {
      options.optionalServices = optionalList
    }
    return { ok: true, options }
  }

  const filterServicesSeen = new Set<string>()
  const filterServices: string[] = []
  for (const raw of input.filterServiceUuids ?? []) {
    const parsed = normalizeGattServiceUuid(raw)
    if (!parsed) {
      return { ok: false, errorKey: 'invalid-service-uuid' }
    }
    if (!filterServicesSeen.has(parsed.uuid128)) {
      filterServicesSeen.add(parsed.uuid128)
      filterServices.push(parsed.uuid128)
    }
  }

  const namePrefix =
    typeof input.namePrefix === 'string' ? input.namePrefix.trim() : ''

  if (filterServices.length === 0 && namePrefix.length === 0) {
    return { ok: false, errorKey: 'filter-required' }
  }

  const filter: BluetoothScanFilterLike = {}
  if (filterServices.length > 0) {
    filter.services = filterServices
  }
  if (namePrefix.length > 0) {
    filter.namePrefix = namePrefix
  }

  // Ensure filtered services are also readable via optionalServices if extra ones exist.
  for (const svc of filterServices) {
    if (!optionalSeen.has(svc)) {
      optionalSeen.add(svc)
      optionalList.push(svc)
    }
  }

  const options: BluetoothRequestDeviceOptionsLike = {
    filters: [filter],
  }
  if (optionalList.length > 0) {
    options.optionalServices = optionalList
  }
  return { ok: true, options }
}

/**
 * Extract active boolean property names from a GATT characteristic properties object.
 */
export function extractCharacteristicProperties(
  rawProps: unknown
): CharacteristicPropertyKey[] {
  if (typeof rawProps !== 'object' || rawProps === null) return []
  const props = rawProps as Record<string, unknown>
  return CHARACTERISTIC_PROPERTY_KEYS.filter((key) => props[key] === true)
}

/**
 * Normalize a single GATT characteristic entry (read-only metadata).
 */
export function normalizeGattCharacteristic(
  rawChar: unknown
): NormalizedGattCharacteristic | null {
  if (typeof rawChar !== 'object' || rawChar === null) return null
  const ch = rawChar as BluetoothRemoteGATTCharacteristicLike
  const normalizedUuid = normalizeGattServiceUuid(ch.uuid)
  if (!normalizedUuid) return null

  return {
    uuid128: normalizedUuid.uuid128,
    shortHex: normalizedUuid.shortHex,
    isStandardSig: normalizedUuid.isStandardSig,
    properties: extractCharacteristicProperties(ch.properties),
  }
}

/**
 * Classify a Web Bluetooth error into a predictable category for friendly UI messages.
 */
export function classifyBluetoothError(err: unknown): BluetoothErrorKind {
  if (!err) return 'unknown'
  let name = ''
  let message = ''

  if (typeof err === 'object') {
    const obj = err as { name?: unknown; message?: unknown }
    if (typeof obj.name === 'string') name = obj.name.trim()
    if (typeof obj.message === 'string') message = obj.message.trim().toLowerCase()
  } else if (typeof err === 'string') {
    message = err.trim().toLowerCase()
  }

  if (name === 'NotFoundError') return 'cancelled'
  if (name === 'SecurityError') return 'permission-denied'
  if (name === 'NotSupportedError') return 'unsupported'
  if (name === 'NetworkError') return 'network'
  if (name === 'InvalidStateError') return 'invalid-state'
  if (name === 'AbortError') return 'aborted'
  if (name === 'TypeError') return 'invalid-input'

  if (message.includes('cancel') || message.includes('no device selected')) {
    return 'cancelled'
  }
  if (message.includes('permission') || message.includes('denied') || message.includes('blocked')) {
    return 'permission-denied'
  }
  if (message.includes('not supported') || message.includes('unavailable')) {
    return 'unsupported'
  }
  if (message.includes('disconnect') || message.includes('network') || message.includes('gatt')) {
    return 'network'
  }
  return 'unknown'
}

/**
 * Append an event log record immutably, keeping the newest entries up to maxEntries.
 */
export function appendBluetoothEventLog(
  log: readonly BluetoothEventRecord[],
  record: BluetoothEventRecord,
  maxEntries = MAX_BLUETOOTH_EVENT_LOG
): BluetoothEventRecord[] {
  const safeMax =
    typeof maxEntries === 'number' && Number.isInteger(maxEntries) && maxEntries > 0
      ? maxEntries
      : MAX_BLUETOOTH_EVENT_LOG
  return [record, ...log].slice(0, safeMax)
}

/**
 * Format a shareable plain-text Bluetooth inspection report (no sensitive storage, copy-only).
 */
export function formatBluetoothReport(params: BluetoothReportParams): string {
  const {
    locale,
    timestampIso,
    availability,
    device,
    services,
    queriedOptionalServices = [],
    userAgent,
  } = params

  const headers: Record<
    BluetoothLocaleCode,
    {
      title: string
      time: string
      status: string
      secure: string
      getAvail: string
      ua: string
      deviceSection: string
      deviceName: string
      deviceId: string
      connState: string
      noDevice: string
      servicesSection: string
      noServices: string
      optionalCount: string
      privacy: string
      yes: string
      no: string
      unknown: string
      statusMap: Record<BluetoothSupportStatus, string>
      connMap: Record<BluetoothConnectionState, string>
      stdLabel: string
      customLabel: string
    }
  > = {
    'zh-CN': {
      title: 'DevToolBox 蓝牙测试报告（Web Bluetooth）',
      time: '生成时间',
      status: 'API 状态',
      secure: '安全上下文（HTTPS/localhost）',
      getAvail: 'getAvailability() 支持',
      ua: '浏览器标识',
      deviceSection: '已授权设备',
      deviceName: '设备名称',
      deviceId: '设备 ID',
      connState: '连接状态',
      noDevice: '尚未授权或选择设备',
      servicesSection: '已发现的 GATT 服务',
      noServices: '未发现服务（可能尚未连接或目标服务未加入 optionalServices）',
      optionalCount: '本次请求的 optionalServices 数量',
      privacy: '隐私说明：仅在浏览器本地读取，零上传、零保存（不写入 localStorage）。',
      yes: '是',
      no: '否',
      unknown: '未知',
      statusMap: {
        supported: '可用（支持 Web Bluetooth）',
        unavailable: 'API 存在，但当前设备蓝牙适配器不可用',
        insecure: '当前不是安全上下文（需 HTTPS 或 localhost）',
        unsupported: '当前浏览器不支持 Web Bluetooth API',
      },
      connMap: {
        connected: '已连接',
        connecting: '连接中',
        disconnected: '未连接',
      },
      stdLabel: '标准 SIG',
      customLabel: '自定义',
    },
    'en-US': {
      title: 'DevToolBox Bluetooth Test Report (Web Bluetooth)',
      time: 'Generated At',
      status: 'API Status',
      secure: 'Secure Context (HTTPS/localhost)',
      getAvail: 'getAvailability() Supported',
      ua: 'User Agent',
      deviceSection: 'Authorized Device',
      deviceName: 'Device Name',
      deviceId: 'Device ID',
      connState: 'Connection State',
      noDevice: 'No device authorized or selected',
      servicesSection: 'Discovered GATT Services',
      noServices: 'No services discovered (not connected or service UUIDs not in optionalServices)',
      optionalCount: 'Requested optionalServices Count',
      privacy: 'Privacy: Local browser read only. Zero uploads, zero localStorage persistence.',
      yes: 'Yes',
      no: 'No',
      unknown: 'Unknown',
      statusMap: {
        supported: 'Available (Web Bluetooth supported)',
        unavailable: 'API present, but Bluetooth adapter is unavailable',
        insecure: 'Insecure context (HTTPS or localhost required)',
        unsupported: 'Web Bluetooth API is not supported in this browser',
      },
      connMap: {
        connected: 'Connected',
        connecting: 'Connecting',
        disconnected: 'Disconnected',
      },
      stdLabel: 'Standard SIG',
      customLabel: 'Custom',
    },
    'ja-JP': {
      title: 'DevToolBox Bluetooth テストレポート（Web Bluetooth）',
      time: '生成日時',
      status: 'API 状態',
      secure: 'セキュアコンテキスト（HTTPS/localhost）',
      getAvail: 'getAvailability() 対応',
      ua: 'ユーザーエージェント',
      deviceSection: '許可済みデバイス',
      deviceName: 'デバイス名',
      deviceId: 'デバイス ID',
      connState: '接続状態',
      noDevice: 'デバイスはまだ許可・選択されていません',
      servicesSection: '検出された GATT サービス',
      noServices: 'サービスが見つかりません（未接続、または optionalServices 未指定）',
      optionalCount: '指定した optionalServices 件数',
      privacy: 'プライバシー：ブラウザ内ローカル取得のみ。送信・保存（localStorage）は一切行いません。',
      yes: 'はい',
      no: 'いいえ',
      unknown: '不明',
      statusMap: {
        supported: '利用可能（Web Bluetooth 対応）',
        unavailable: 'API は存在しますが、Bluetooth アダプタが利用できません',
        insecure: '非セキュア環境（HTTPS または localhost が必要）',
        unsupported: 'このブラウザは Web Bluetooth API に非対応です',
      },
      connMap: {
        connected: '接続済み',
        connecting: '接続中',
        disconnected: '未接続',
      },
      stdLabel: '標準 SIG',
      customLabel: 'カスタム',
    },
  }

  const h = headers[locale] ?? headers['zh-CN']
  const lines: string[] = [
    h.title,
    '='.repeat(48),
    `${h.time}: ${timestampIso}`,
    `${h.status}: ${h.statusMap[availability.status]}`,
    `${h.secure}: ${availability.isSecureContext ? h.yes : h.no}`,
    `${h.getAvail}: ${availability.hasGetAvailability ? h.yes : h.no}`,
  ]

  if (availability.rawAvailability !== null) {
    lines.push(
      `getAvailability(): ${availability.rawAvailability ? h.yes : h.no}`
    )
  }
  if (userAgent) {
    lines.push(`${h.ua}: ${userAgent}`)
  }

  lines.push('', `[${h.deviceSection}]`)
  if (!device) {
    lines.push(h.noDevice)
  } else {
    lines.push(`${h.deviceName}: ${device.displayName}`)
    lines.push(`${h.deviceId}: ${device.displayId}`)
    lines.push(`${h.connState}: ${h.connMap[device.connectionState]}`)
  }

  lines.push('', `[${h.servicesSection}] (${services.length})`)
  lines.push(`${h.optionalCount}: ${queriedOptionalServices.length}`)
  if (services.length === 0) {
    lines.push(h.noServices)
  } else {
    for (const svc of services) {
      const code = svc.shortHex ? `0x${svc.shortHex.toUpperCase()}` : svc.uuid128
      const tag = svc.isStandardSig ? h.stdLabel : h.customLabel
      lines.push(`- ${svc.name} [${tag}] (${code}) — ${svc.uuid128}`)
    }
  }

  lines.push('', h.privacy)
  return lines.join('\n')
}
