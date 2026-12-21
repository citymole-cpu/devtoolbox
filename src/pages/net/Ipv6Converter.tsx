import { useMemo, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Info,
  Network,
  RotateCcw,
  Sparkles,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  type Ipv6AddressTypeId,
  type Ipv6CidrInfo,
  type Ipv6ValidationError,
  parseIpv6Address,
} from '../../lib/ipv6Converter'

type UiLang = 'zh-CN' | 'en-US' | 'ja-JP'

interface ExampleItem {
  id: string
  value: string
  label: Record<UiLang, string>
}

const EXAMPLES: ExampleItem[] = [
  {
    id: 'doc-full',
    value: '2001:0db8:0000:0000:0000:ff00:0042:8329',
    label: { 'zh-CN': '文档地址（展开）', 'en-US': 'Documentation (Full)', 'ja-JP': 'ドキュメント（展開）' },
  },
  {
    id: 'tie-break',
    value: '2001:db8:0:0:1:0:0:1',
    label: { 'zh-CN': '并列零段（取最左）', 'en-US': 'Tie Zero Runs', 'ja-JP': '同長ゼロ（最左優先）' },
  },
  {
    id: 'single-zero',
    value: '2001:db8:0:1:1:1:1:1',
    label: { 'zh-CN': '单组零（不压缩）', 'en-US': 'Single Zero (No ::)', 'ja-JP': '単一ゼロ（非圧縮）' },
  },
  {
    id: 'ipv4-mapped',
    value: '::ffff:192.0.2.1',
    label: { 'zh-CN': 'IPv4 映射', 'en-US': 'IPv4-Mapped', 'ja-JP': 'IPv4 射影' },
  },
  {
    id: 'link-local-cidr',
    value: 'fe80::1/64',
    label: { 'zh-CN': '链路本地 /64', 'en-US': 'Link-Local /64', 'ja-JP': 'リンクローカル /64' },
  },
  {
    id: 'ula-cidr',
    value: 'fd12:3456:789a::1/48',
    label: { 'zh-CN': '唯一本地 ULA /48', 'en-US': 'ULA /48', 'ja-JP': 'ULA /48' },
  },
  {
    id: 'multicast',
    value: 'ff02::1',
    label: { 'zh-CN': '多播地址', 'en-US': 'Multicast', 'ja-JP': 'マルチキャスト' },
  },
  {
    id: 'loopback',
    value: '::1',
    label: { 'zh-CN': '环回 ::1', 'en-US': 'Loopback ::1', 'ja-JP': 'ループバック ::1' },
  },
  {
    id: 'unspecified',
    value: '::',
    label: { 'zh-CN': '未指定 ::', 'en-US': 'Unspecified ::', 'ja-JP': '未指定 ::' },
  },
]

const UI_TEXT: Record<
  UiLang,
  {
    inputTitle: string
    inputPlaceholder: string
    inputHint: string
    examplesLabel: string
    reset: string
    useCompressed: string
    useExpanded: string
    validBadge: string
    invalidBadge: string
    errorAt: string
    compressedTitle: string
    compressedDesc: string
    expandedTitle: string
    expandedDesc: string
    moreFormatsTitle: string
    expandedUpperLabel: string
    noLeadingZerosLabel: string
    compressedMixedLabel: string
    bracketedLabel: string
    typeTitle: string
    rangeLabel: string
    rfcLabel: string
    embeddedIpv4Label: string
    multicastScopeLabel: string
    ulaScopeLabel: string
    ulaLocallyAssigned: string
    ulaReserved: string
    cidrTitle: string
    prefixLengthLabel: string
    hostBitsLabel: string
    addressCountLabel: string
    networkAddrLabel: string
    lastAddrLabel: string
    prefixRoleLabel: string
    techDetailsTitle: string
    reverseDnsLabel: string
    decimalLabel: string
    hex128Label: string
    binary128Label: string
    hextetTableTitle: string
    colGroup: string
    colPaddedHex: string
    colCompactHex: string
    colDecimal: string
    colBinary: string
    rfcRulesTitle: string
    rfcRules: string[]
    emptyStateTitle: string
    emptyStateDesc: string
  }
> = {
  'zh-CN': {
    inputTitle: '输入 IPv6 地址（可选 /CIDR 前缀）',
    inputPlaceholder: '例如：2001:0db8::1、::ffff:192.0.2.1 或 fe80::1/64',
    inputHint: '支持完整/压缩/混合 IPv4 形式及可选 /0–/128 前缀长度，纯浏览器本地解析。',
    examplesLabel: '快捷示例',
    reset: '重置',
    useCompressed: '填入压缩形式',
    useExpanded: '填入展开形式',
    validBadge: '合法 IPv6',
    invalidBadge: '格式错误',
    errorAt: '错误定位（第 {pos} 个字符）',
    compressedTitle: '压缩形式（RFC 5952 规范）',
    compressedDesc: '最长连续零段（≥2 组）替换为 ::，并列取最左，小写且去前导零',
    expandedTitle: '展开形式（完整 8 组 × 4 位）',
    expandedDesc: '补齐 8 组 4 位小写十六进制，便于比对与日志检索',
    moreFormatsTitle: '其他常用表示',
    expandedUpperLabel: '展开形式（大写）',
    noLeadingZerosLabel: '去前导零（无 :: 压缩）',
    compressedMixedLabel: 'IPv4 混合压缩（RFC 5952 §5）',
    bracketedLabel: 'URL 方括号形式',
    typeTitle: '地址类型判定',
    rangeLabel: '所属网段',
    rfcLabel: '参考标准',
    embeddedIpv4Label: '嵌入的 IPv4 地址',
    multicastScopeLabel: '多播作用域',
    ulaScopeLabel: 'ULA 分配标志',
    ulaLocallyAssigned: 'fd00::/8（本地随机分配，L=1）',
    ulaReserved: 'fc00::/8（IANA 保留，L=0）',
    cidrTitle: 'CIDR 前缀长度说明',
    prefixLengthLabel: '前缀长度',
    hostBitsLabel: '主机位长度',
    addressCountLabel: '包含地址数',
    networkAddrLabel: '网络前缀地址',
    lastAddrLabel: '网段末地址',
    prefixRoleLabel: '常见用途说明',
    techDetailsTitle: '底层编码与反向解析',
    reverseDnsLabel: '反向 DNS (ip6.arpa)',
    decimalLabel: '128 位十进制整数',
    hex128Label: '128 位十六进制',
    binary128Label: '128 位二进制（按 16 位分组）',
    hextetTableTitle: '8 组 Hextet 位级拆解',
    colGroup: '分组',
    colPaddedHex: '完整十六进制',
    colCompactHex: '去前导零',
    colDecimal: '十进制',
    colBinary: '16 位二进制',
    rfcRulesTitle: 'RFC 5952 规范要点',
    rfcRules: [
      '前导零必须省略：每组 16 位十六进制数去掉前导 0，全零组写作单个 0（如 0db8 → db8，0000 → 0）。',
      '最长连续零段压缩为 ::：仅当连续零段长度 ≥ 2 组时才使用 ::，单组 0 不得压缩为 ::（§4.2.2）。',
      '并列最长取最左：当存在多段相同最大长度的连续零段时，只压缩最左侧的一段（§4.2.3）。',
      '十六进制字母小写：a–f 一律使用小写字母表示（§4.3）。',
    ],
    emptyStateTitle: '请输入 IPv6 地址开始解析',
    emptyStateDesc: '输入任意 IPv6 地址或点击上方快捷示例，即可实时校验、展开、按 RFC 5952 压缩并判定地址类型。',
  },
  'en-US': {
    inputTitle: 'IPv6 Address Input (Optional /CIDR Prefix)',
    inputPlaceholder: 'e.g. 2001:0db8::1, ::ffff:192.0.2.1, or fe80::1/64',
    inputHint: 'Supports full, compressed, IPv4-embedded forms and optional /0–/128 prefix. Runs 100% locally.',
    examplesLabel: 'Quick Examples',
    reset: 'Reset',
    useCompressed: 'Use Compressed',
    useExpanded: 'Use Expanded',
    validBadge: 'Valid IPv6',
    invalidBadge: 'Invalid',
    errorAt: 'Error at character #{pos}',
    compressedTitle: 'Compressed (RFC 5952 Canonical)',
    compressedDesc: 'Longest run of ≥2 zero hextets replaced by ::, leftmost tie-break, lowercase, no leading zeros',
    expandedTitle: 'Expanded (Full 8 × 4 Hex)',
    expandedDesc: 'All 8 hextets zero-padded to 4 lowercase hex digits',
    moreFormatsTitle: 'Additional Representations',
    expandedUpperLabel: 'Expanded (Uppercase)',
    noLeadingZerosLabel: 'No Leading Zeros (Uncompressed)',
    compressedMixedLabel: 'IPv4-Embedded Mixed (RFC 5952 §5)',
    bracketedLabel: 'URL Bracketed Form',
    typeTitle: 'Address Type Classification',
    rangeLabel: 'Address Block',
    rfcLabel: 'Standard',
    embeddedIpv4Label: 'Embedded IPv4 Address',
    multicastScopeLabel: 'Multicast Scope',
    ulaScopeLabel: 'ULA Assignment Bit',
    ulaLocallyAssigned: 'fd00::/8 (Locally Assigned, L=1)',
    ulaReserved: 'fc00::/8 (Reserved by IANA, L=0)',
    cidrTitle: 'CIDR Prefix Information',
    prefixLengthLabel: 'Prefix Length',
    hostBitsLabel: 'Host Bits',
    addressCountLabel: 'Total Addresses',
    networkAddrLabel: 'Network Prefix',
    lastAddrLabel: 'Last Address in Prefix',
    prefixRoleLabel: 'Typical Usage',
    techDetailsTitle: 'Low-Level Representations & PTR',
    reverseDnsLabel: 'Reverse DNS (ip6.arpa)',
    decimalLabel: '128-bit Decimal Integer',
    hex128Label: '128-bit Hex',
    binary128Label: '128-bit Binary (16-bit Groups)',
    hextetTableTitle: '8-Hextet Breakdown',
    colGroup: 'Group',
    colPaddedHex: 'Padded Hex',
    colCompactHex: 'Compact Hex',
    colDecimal: 'Decimal',
    colBinary: '16-bit Binary',
    rfcRulesTitle: 'RFC 5952 Canonical Rules',
    rfcRules: [
      'Suppress leading zeros in each 16-bit field; an all-zero field becomes a single 0 (e.g. 0db8 → db8).',
      'Shorten the longest consecutive run of zero fields to :: only when the run length is ≥ 2; never shorten a single 0 (§4.2.2).',
      'When multiple runs tie for longest, shorten the leftmost one (§4.2.3).',
      'Always use lowercase a–f hex characters (§4.3).',
    ],
    emptyStateTitle: 'Enter an IPv6 address to begin',
    emptyStateDesc: 'Type any IPv6 address or pick a quick example above to validate, expand, compress per RFC 5952, and classify its address type.',
  },
  'ja-JP': {
    inputTitle: 'IPv6 アドレス入力（任意で /CIDR プレフィックス対応）',
    inputPlaceholder: '例: 2001:0db8::1、::ffff:192.0.2.1、fe80::1/64',
    inputHint: '完全形式・省略形式・IPv4 埋め込み形式および /0〜/128 プレフィックスに対応。ブラウザ内でローカル解析します。',
    examplesLabel: 'クイック例',
    reset: 'リセット',
    useCompressed: '圧縮形式を入力欄へ',
    useExpanded: '展開形式を入力欄へ',
    validBadge: '有効な IPv6',
    invalidBadge: '形式エラー',
    errorAt: 'エラー位置（{pos} 文字目）',
    compressedTitle: '圧縮形式（RFC 5952 準拠）',
    compressedDesc: '2 グループ以上の最長連続ゼロを :: に置換（同長時は最左優先・小文字・先頭ゼロ省略）',
    expandedTitle: '展開形式（完全 8 グループ × 4 桁）',
    expandedDesc: '全 8 グループを 4 桁の小文字 16 進数でゼロ埋め表示',
    moreFormatsTitle: 'その他の表記',
    expandedUpperLabel: '展開形式（大文字）',
    noLeadingZerosLabel: '先頭ゼロ省略（:: なし）',
    compressedMixedLabel: 'IPv4 混在圧縮（RFC 5952 §5）',
    bracketedLabel: 'URL 角括弧形式',
    typeTitle: 'アドレス種別判定',
    rangeLabel: '該当ブロック',
    rfcLabel: '標準仕様',
    embeddedIpv4Label: '埋め込み IPv4 アドレス',
    multicastScopeLabel: 'マルチキャストスコープ',
    ulaScopeLabel: 'ULA 割り当てフラグ',
    ulaLocallyAssigned: 'fd00::/8（ローカルランダム割り当て, L=1）',
    ulaReserved: 'fc00::/8（IANA 予約, L=0）',
    cidrTitle: 'CIDR プレフィックス長情報',
    prefixLengthLabel: 'プレフィックス長',
    hostBitsLabel: 'ホスト部ビット数',
    addressCountLabel: '含まれるアドレス数',
    networkAddrLabel: 'ネットワークプレフィックス',
    lastAddrLabel: '範囲末尾アドレス',
    prefixRoleLabel: '一般的な用途',
    techDetailsTitle: '内部表現・逆引き DNS',
    reverseDnsLabel: '逆引き DNS (ip6.arpa)',
    decimalLabel: '128 ビット 10 進数',
    hex128Label: '128 ビット 16 進数',
    binary128Label: '128 ビット 2 進数（16 ビット区切り）',
    hextetTableTitle: '8 グループ Hextet 分解表',
    colGroup: 'グループ',
    colPaddedHex: '4 桁 16 進',
    colCompactHex: '短縮 16 進',
    colDecimal: '10 進数',
    colBinary: '16 ビット 2 進',
    rfcRulesTitle: 'RFC 5952 正規化ルール',
    rfcRules: [
      '各 16 ビットフィールドの先頭ゼロを省略します（例: 0db8 → db8、0000 → 0）。',
      '連続するゼロの最長区間が 2 グループ以上の場合のみ :: で圧縮します。単一の 0 は圧縮しません（§4.2.2）。',
      '最長のゼロ区間が複数ある場合は最も左側を圧縮します（§4.2.3）。',
      '16 進文字 a〜f は小文字を使用します（§4.3）。',
    ],
    emptyStateTitle: 'IPv6 アドレスを入力してください',
    emptyStateDesc: 'IPv6 アドレスを入力するか上の例を選ぶと、厳格な検証・展開・RFC 5952 圧縮・種別判定をリアルタイムで行います。',
  },
}

const ADDRESS_TYPE_LABELS: Record<
  Ipv6AddressTypeId,
  { name: Record<UiLang, string>; desc: Record<UiLang, string>; badgeClass: string }
> = {
  unspecified: {
    name: { 'zh-CN': '未指定地址 (Unspecified)', 'en-US': 'Unspecified Address', 'ja-JP': '未指定アドレス' },
    desc: {
      'zh-CN': '表示地址缺失或监听所有接口（类似 IPv4 的 0.0.0.0），不可作为目标地址路由。',
      'en-US': 'Indicates absence of an address or bind-all socket (like IPv4 0.0.0.0); never routable.',
      'ja-JP': 'アドレス不在または全インターフェース待受（IPv4 の 0.0.0.0 相当）を表します。',
    },
    badgeClass: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
  },
  loopback: {
    name: { 'zh-CN': '环回地址 (Loopback)', 'en-US': 'Loopback Address', 'ja-JP': 'ループバックアドレス' },
    desc: {
      'zh-CN': '本机回环通信地址（对应 IPv4 的 127.0.0.1），数据包不会离开本机。',
      'en-US': 'Local host loopback address (equivalent to IPv4 127.0.0.1); never leaves the host.',
      'ja-JP': 'ローカルホスト自身のループバックアドレス（IPv4 の 127.0.0.1 相当）です。',
    },
    badgeClass: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
  },
  ipv4_mapped: {
    name: { 'zh-CN': 'IPv4 映射地址 (IPv4-Mapped)', 'en-US': 'IPv4-Mapped IPv6 Address', 'ja-JP': 'IPv4 射影 IPv6 アドレス' },
    desc: {
      'zh-CN': '用于在 IPv6 双栈套接字中表示 IPv4 地址（::ffff:0:0/96）。',
      'en-US': 'Represents an IPv4 address inside an IPv6 dual-stack socket (::ffff:0:0/96).',
      'ja-JP': 'デュアルスタックの IPv6 ソケット内で IPv4 アドレスを表現するために使用されます。',
    },
    badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  },
  ipv4_translated: {
    name: { 'zh-CN': 'IPv4 转换地址 (IPv4-Translated)', 'en-US': 'IPv4-Translated Address', 'ja-JP': 'IPv4 変換アドレス' },
    desc: {
      'zh-CN': '无状态 IP/ICMP 翻译算法（SIIT）使用的地址段（::ffff:0:0:0/96）。',
      'en-US': 'Used by Stateless IP/ICMP Translation (SIIT) under ::ffff:0:0:0/96.',
      'ja-JP': 'ステートレス IP/ICMP 変換（SIIT）で使用されるアドレスブロックです。',
    },
    badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  },
  nat64_well_known: {
    name: { 'zh-CN': 'NAT64 知名转换前缀 (Well-Known)', 'en-US': 'NAT64 Well-Known Prefix', 'ja-JP': 'NAT64 ウェルノウンプレフィックス' },
    desc: {
      'zh-CN': 'RFC 6052 定义的 IPv4/IPv6 NAT64 转换标准前缀（64:ff9b::/96），低 32 位嵌入 IPv4 地址。',
      'en-US': 'RFC 6052 well-known NAT64 translation prefix (64:ff9b::/96) embedding an IPv4 address.',
      'ja-JP': 'RFC 6052 で定義された NAT64 変換用プレフィックス（64:ff9b::/96）です。',
    },
    badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  },
  nat64_local: {
    name: { 'zh-CN': 'NAT64 本地使用前缀', 'en-US': 'NAT64 Local-Use Prefix', 'ja-JP': 'NAT64 ローカル利用プレフィックス' },
    desc: {
      'zh-CN': 'RFC 8215 定义的私有/本地网络 NAT64 转换前缀（64:ff9b:1::/48）。',
      'en-US': 'RFC 8215 local-use NAT64 translation prefix (64:ff9b:1::/48).',
      'ja-JP': 'RFC 8215 で定義されたローカルネットワーク向け NAT64 プレフィックスです。',
    },
    badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
  },
  discard_only: {
    name: { 'zh-CN': '仅丢弃地址块 (Discard-Only)', 'en-US': 'Discard-Only Address Block', 'ja-JP': '破棄専用アドレスブロック' },
    desc: {
      'zh-CN': '用于黑洞路由与流量丢弃测试（100::/64）。',
      'en-US': 'Reserved for blackhole routing and discard-only traffic (100::/64).',
      'ja-JP': 'ブラックホールルーティングおよび破棄テスト用に予約されています（100::/64）。',
    },
    badgeClass: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
  },
  ipv4_compatible_deprecated: {
    name: { 'zh-CN': 'IPv4 兼容地址（已废弃）', 'en-US': 'IPv4-Compatible (Deprecated)', 'ja-JP': 'IPv4 互換アドレス（非推奨）' },
    desc: {
      'zh-CN': '早期隧道过渡使用的 ::/96 IPv4 兼容地址，已在 RFC 4291 中废弃。',
      'en-US': 'Legacy ::/96 IPv4-compatible tunneling format, deprecated by RFC 4291.',
      'ja-JP': '初期のトンネル移行用 ::/96 形式で、RFC 4291 により廃止されました。',
    },
    badgeClass: 'bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300',
  },
  teredo: {
    name: { 'zh-CN': 'Teredo 隧道地址', 'en-US': 'Teredo Tunneling Address', 'ja-JP': 'Teredo トンネリングアドレス' },
    desc: {
      'zh-CN': '用于穿越 IPv4 NAT 的 Teredo 隧道地址（2001::/32）。',
      'en-US': 'Used for Teredo IPv6-over-UDP-IPv4 NAT traversal (2001::/32).',
      'ja-JP': 'IPv4 NAT 越えのための Teredo トンネルアドレス（2001::/32）です。',
    },
    badgeClass: 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
  },
  benchmarking: {
    name: { 'zh-CN': '基准测试地址 (Benchmarking)', 'en-US': 'Benchmarking Address', 'ja-JP': 'ベンチマーク用アドレス' },
    desc: {
      'zh-CN': '专用于网络设备性能基准测试（2001:2::/48），不应出现在公网路由。',
      'en-US': 'Reserved for network device benchmarking tests (2001:2::/48); not globally routable.',
      'ja-JP': 'ネットワーク機器のベンチマーク計測用に予約されています（2001:2::/48）。',
    },
    badgeClass: 'bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300',
  },
  documentation: {
    name: { 'zh-CN': '文档示例地址 (Documentation)', 'en-US': 'Documentation Address', 'ja-JP': 'ドキュメント用アドレス' },
    desc: {
      'zh-CN': '专用于技术文档、教程与示例（2001:db8::/32、3fff::/20），不可用于实际公网路由。',
      'en-US': 'Reserved exclusively for documentation and examples (2001:db8::/32, 3fff::/20); never routed on the public Internet.',
      'ja-JP': '技術文書やサンプル専用に予約されたアドレス（2001:db8::/32、3fff::/20）です。',
    },
    badgeClass: 'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300',
  },
  '6to4': {
    name: { 'zh-CN': '6to4 过渡地址', 'en-US': '6to4 Transition Address', 'ja-JP': '6to4 移行アドレス' },
    desc: {
      'zh-CN': '通过 IPv4 网络封装传输 IPv6 的 6to4 过渡地址（2002::/16，历史过渡机制）。',
      'en-US': '6to4 IPv6-in-IPv4 transition address (2002::/16, historic mechanism).',
      'ja-JP': 'IPv4 網上で IPv6 をカプセル化する 6to4 移行用アドレス（2002::/16）です。',
    },
    badgeClass: 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
  },
  link_local: {
    name: { 'zh-CN': '链路本地单播 (Link-Local)', 'en-US': 'Link-Local Unicast', 'ja-JP': 'リンクローカルユニキャスト' },
    desc: {
      'zh-CN': '仅在单个物理/逻辑链路内有效（fe80::/10），路由器不会转发，常用于邻居发现（NDP）与 SLAAC。',
      'en-US': 'Valid only on a single network link (fe80::/10); never forwarded by routers, used by NDP and SLAAC.',
      'ja-JP': '同一リンク内のみで有効（fe80::/10）。ルーターは転送せず、NDP や SLAAC に使用されます。',
    },
    badgeClass: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300',
  },
  unique_local: {
    name: { 'zh-CN': '唯一本地地址 (Unique Local / ULA)', 'en-US': 'Unique Local Address (ULA)', 'ja-JP': 'ユニークローカルアドレス (ULA)' },
    desc: {
      'zh-CN': '私有内网通信地址（fc00::/7，实际本地分配使用 fd00::/8），类似 IPv4 RFC 1918 私网段，不在公网路由。',
      'en-US': 'Private internal network address (fc00::/7; fd00::/8 locally assigned), analogous to IPv4 RFC 1918 private space.',
      'ja-JP': 'プライベートネットワーク向けアドレス（fc00::/7、ローカル割り当ては fd00::/8）。IPv4 プライベート空間に相当します。',
    },
    badgeClass: 'bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300',
  },
  multicast: {
    name: { 'zh-CN': '多播地址 (Multicast)', 'en-US': 'Multicast Address', 'ja-JP': 'マルチキャストアドレス' },
    desc: {
      'zh-CN': '一对多组播通信地址（ff00::/8），替代了 IPv4 中的广播机制。',
      'en-US': 'One-to-many multicast address (ff00::/8), replacing IPv4 broadcast.',
      'ja-JP': '1 対多のマルチキャスト通信用アドレス（ff00::/8）で、IPv4 のブロードキャストを代替します。',
    },
    badgeClass: 'bg-pink-100 text-pink-700 dark:bg-pink-950/60 dark:text-pink-300',
  },
  global_unicast: {
    name: { 'zh-CN': '全球单播地址 (Global Unicast)', 'en-US': 'Global Unicast Address', 'ja-JP': 'グローバルユニキャストアドレス' },
    desc: {
      'zh-CN': '可在公网互联网全局路由的 IPv6 单播地址（2000::/3）。',
      'en-US': 'Globally routable public Internet IPv6 unicast address (2000::/3).',
      'ja-JP': 'インターネット上でグローバルにルーティング可能なユニキャストアドレス（2000::/3）です。',
    },
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
  },
  reserved: {
    name: { 'zh-CN': 'IANA 保留/未分配地址', 'en-US': 'IANA Reserved / Unassigned', 'ja-JP': 'IANA 予約・未割り当て' },
    desc: {
      'zh-CN': '位于当前未分配或 IANA 保留区间内的地址，不建议在公网使用。',
      'en-US': 'Falls inside an IANA reserved or unassigned range; not allocated for public routing.',
      'ja-JP': 'IANA により予約または未割り当ての範囲にあるアドレスです。',
    },
    badgeClass: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
  },
}

const MULTICAST_SCOPES: Record<number, Record<UiLang, string>> = {
  0x1: { 'zh-CN': '0x1 接口本地 (Interface-Local)', 'en-US': '0x1 Interface-Local', 'ja-JP': '0x1 インターフェースローカル' },
  0x2: { 'zh-CN': '0x2 链路本地 (Link-Local)', 'en-US': '0x2 Link-Local', 'ja-JP': '0x2 リンクローカル' },
  0x3: { 'zh-CN': '0x3 领域本地 (Realm-Local)', 'en-US': '0x3 Realm-Local', 'ja-JP': '0x3 レルムローカル' },
  0x4: { 'zh-CN': '0x4 管理本地 (Admin-Local)', 'en-US': '0x4 Admin-Local', 'ja-JP': '0x4 管理ローカル' },
  0x5: { 'zh-CN': '0x5 站点本地 (Site-Local)', 'en-US': '0x5 Site-Local', 'ja-JP': '0x5 サイトローカル' },
  0x8: { 'zh-CN': '0x8 组织本地 (Organization-Local)', 'en-US': '0x8 Organization-Local', 'ja-JP': '0x8 組織ローカル' },
  0xe: { 'zh-CN': '0xE 全局作用域 (Global)', 'en-US': '0xE Global', 'ja-JP': '0xE グローバル' },
}

const CIDR_ROLE_TEXT: Record<Ipv6CidrInfo['prefixRole'], Record<UiLang, string>> = {
  default_route: {
    'zh-CN': '/0 默认路由（匹配全部 IPv6 地址空间）',
    'en-US': '/0 Default route (matches the entire IPv6 address space)',
    'ja-JP': '/0 デフォルトルート（全 IPv6 アドレス空間に一致）',
  },
  isp_allocation: {
    'zh-CN': '/32 常见 ISP 运营商级最小分配前缀（可划 65,536 个 /48 站点）',
    'en-US': '/32 Typical ISP minimum allocation (65,536 /48 sites)',
    'ja-JP': '/32 一般的な ISP 向け最小割り当て（/48 を 65,536 個収容可能）',
  },
  site_allocation: {
    'zh-CN': '/48 标准企业/机构站点前缀（可划 65,536 个 /64 标准子网）',
    'en-US': '/48 Standard site allocation (65,536 /64 subnets)',
    'ja-JP': '/48 標準的な組織・サイト割り当て（/64 を 65,536 個収容可能）',
  },
  small_site: {
    'zh-CN': '/56 常见家庭宽带或小型站点前缀（可划 256 个 /64 子网）',
    'en-US': '/56 Typical residential / small-site allocation (256 /64 subnets)',
    'ja-JP': '/56 一般的な家庭・小規模サイト割り当て（/64 を 256 個収容可能）',
  },
  standard_subnet: {
    'zh-CN': '/64 标准单子网前缀（SLAAC 无状态自动配置要求，含 2^64 个接口地址）',
    'en-US': '/64 Standard single subnet prefix (required for SLAAC; 2^64 interface addresses)',
    'ja-JP': '/64 標準サブネット（SLAAC の必須サイズ、2^64 個のアドレス）',
  },
  point_to_point: {
    'zh-CN': '/127 点对点路由器互联链路（RFC 6164，含 2 个地址）',
    'en-US': '/127 Point-to-point router link (RFC 6164; 2 addresses)',
    'ja-JP': '/127 ポイントツーポイントルーター間リンク（RFC 6164、2 アドレス）',
  },
  single_host: {
    'zh-CN': '/128 单个主机地址（精确匹配 1 个 IPv6 地址，常用于环回或防火墙白名单）',
    'en-US': '/128 Single host address (exact match for 1 IPv6 address)',
    'ja-JP': '/128 単一ホストアドレス（1 つの IPv6 アドレスに完全一致）',
  },
  custom: {
    'zh-CN': '自定义前缀长度（非典型边界，路由汇总或细分时使用）',
    'en-US': 'Custom prefix length (used for aggregation or specialized subnetting)',
    'ja-JP': 'カスタムプレフィックス長（集約や特殊なサブネット分割に使用）',
  },
}

function formatErrorMessage(err: Ipv6ValidationError, lang: UiLang): string {
  const tok = err.token ?? ''
  const groups = err.actualGroups ?? 0
  switch (err.code) {
    case 'empty':
      return lang === 'zh-CN'
        ? '请输入 IPv6 地址。'
        : lang === 'ja-JP'
          ? 'IPv6 アドレスを入力してください。'
          : 'Please enter an IPv6 address.'
    case 'multiple_slashes':
      return lang === 'zh-CN'
        ? 'CIDR 前缀分隔符 "/" 只能出现一次。'
        : lang === 'ja-JP'
          ? 'CIDR 区切り文字 "/" は 1 回のみ指定できます。'
          : 'CIDR slash "/" may appear at most once.'
    case 'invalid_prefix':
      return lang === 'zh-CN'
        ? `无效的 CIDR 前缀长度 "${tok}"：必须为 0 到 128 之间的整数（不含前导零）。`
        : lang === 'ja-JP'
          ? `無効な CIDR プレフィックス長 "${tok}"：0〜128 の整数（先頭ゼロなし）を指定してください。`
          : `Invalid CIDR prefix length "${tok}": must be an integer between 0 and 128 without leading zeros.`
    case 'empty_address':
      return lang === 'zh-CN'
        ? '斜杠 "/" 前缺少 IPv6 地址部分。'
        : lang === 'ja-JP'
          ? '"/" の前に IPv6 アドレス本体がありません。'
          : 'Missing IPv6 address before "/".'
    case 'zone_id_not_supported':
      return lang === 'zh-CN'
        ? `检测到作用域后缀 "${tok}"：请移除 "%zone" 后再进行标准 IPv6 展开/压缩。`
        : lang === 'ja-JP'
          ? `ゾーン識別子 "${tok}" が含まれています："%zone" を除いて入力してください。`
          : `Zone identifier "${tok}" is not supported; remove "%zone" for standard IPv6 parsing.`
    case 'triple_colon':
      return lang === 'zh-CN'
        ? '出现非法连续三个及以上冒号 ":::"。'
        : lang === 'ja-JP'
          ? '不正な 3 つ以上の連続コロン ":::" が含まれています。'
          : 'Invalid triple (or more) colon ":::" found.'
    case 'multiple_double_colon':
      return lang === 'zh-CN'
        ? '检测到多处 "::"：一个 IPv6 地址中最多只能出现一次 "::" 压缩。'
        : lang === 'ja-JP'
          ? '"::" が複数回出現しています。IPv6 アドレス内で "::" は 1 回までです。'
          : 'Multiple "::" sequences found: "::" may appear at most once in an IPv6 address.'
    case 'leading_or_trailing_colon':
      return lang === 'zh-CN'
        ? 'IPv6 地址不能以单个 ":" 开头或结尾（允许双冒号 "::"）。'
        : lang === 'ja-JP'
          ? 'IPv6 アドレスは単一の ":" で開始または終了できません（"::" は可）。'
          : 'IPv6 address cannot start or end with a single ":" (double colon "::" is allowed).'
    case 'ipv4_not_at_end':
      return lang === 'zh-CN'
        ? `嵌入的 IPv4 段 "${tok}" 只能出现在 IPv6 地址的最末尾。`
        : lang === 'ja-JP'
          ? `IPv4 埋め込み部分 "${tok}" はアドレスの末尾にのみ配置できます。`
          : `Embedded IPv4 segment "${tok}" may only appear at the end of the address.`
    case 'invalid_ipv4_embedded':
      return lang === 'zh-CN'
        ? `无效的嵌入 IPv4 地址 "${tok}"：需为 4 段 0–255 十进制整数且无前导零。`
        : lang === 'ja-JP'
          ? `無効な埋め込み IPv4 アドレス "${tok}"：先頭ゼロなしの 0〜255 の 4 オクテットが必要です。`
          : `Invalid embedded IPv4 address "${tok}": expected 4 decimal octets (0–255) without leading zeros.`
    case 'group_too_long':
      return lang === 'zh-CN'
        ? `分组 "${tok}" 超过 4 位十六进制字符上限。`
        : lang === 'ja-JP'
          ? `グループ "${tok}" が 4 桁の 16 進上限を超えています。`
          : `Hextet "${tok}" exceeds the maximum length of 4 hex digits.`
    case 'invalid_hex_group':
      return lang === 'zh-CN'
        ? `分组 "${tok}" 包含非法字符：仅允许十六进制字符 0–9、a–f、A–F。`
        : lang === 'ja-JP'
          ? `グループ "${tok}" に不正な文字が含まれています（0–9, a–f, A–F のみ有効）。`
          : `Hextet "${tok}" contains invalid characters; only hex digits 0–9, a–f, A–F are allowed.`
    case 'too_few_groups':
      return lang === 'zh-CN'
        ? `分组数不足：未使用 "::" 时必须正好为 8 组（当前仅 ${groups} 组）。`
        : lang === 'ja-JP'
          ? `グループ数が不足しています："::" なしでは 8 グループ必要です（現在 ${groups} グループ）。`
          : `Too few groups: without "::", exactly 8 hextets are required (found ${groups}).`
    case 'too_many_groups':
      return lang === 'zh-CN'
        ? `分组数过多：IPv6 地址最多 8 组，含 "::" 时显式分组不能超过 7 组（当前 ${groups} 组）。`
        : lang === 'ja-JP'
          ? `グループ数が多すぎます：IPv6 は最大 8 グループ、"::" を含む場合は明示 7 グループ以下です（現在 ${groups} グループ）。`
          : `Too many groups: IPv6 allows 8 hextets (at most 7 explicit when "::" is used; found ${groups}).`
  }
}

export default function Ipv6Converter() {
  const { language } = useI18n()
  const lang: UiLang = language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const text = UI_TEXT[lang]

  const [input, setInput] = useState('2001:0db8:0000:0000:0000:ff00:0042:8329')

  const outcome = useMemo(() => parseIpv6Address(input), [input])
  const trimmed = input.trim()
  const parseError = 'error' in outcome ? outcome.error : null

  const handleReset = () => setInput('')

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Input Card */}
        <section className="card p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="ipv6-input"
              className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2"
            >
              <Network className="w-4 h-4 text-brand-500" />
              <span>{text.inputTitle}</span>
            </label>
            <div className="flex items-center gap-2">
              {trimmed && (
                outcome.ok ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {text.validBadge}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {text.invalidBadge}
                  </span>
                )
              )}
              {outcome.ok && (
                <>
                  <button
                    type="button"
                    onClick={() => setInput(outcome.compressedWithCidr)}
                    className="btn-ghost btn-sm text-xs"
                  >
                    {text.useCompressed}
                  </button>
                  <button
                    type="button"
                    onClick={() => setInput(outcome.expandedWithCidr)}
                    className="btn-ghost btn-sm text-xs"
                  >
                    {text.useExpanded}
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={handleReset}
                className="btn-ghost btn-sm inline-flex items-center gap-1 text-xs"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{text.reset}</span>
              </button>
            </div>
          </div>

          <input
            id="ipv6-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={text.inputPlaceholder}
            spellCheck={false}
            autoComplete="off"
            className="input font-mono text-base"
          />

          <p className="text-xs text-gray-500 dark:text-gray-400">{text.inputHint}</p>

          {/* Quick Examples */}
          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-gray-100 dark:border-gray-800">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 inline-flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-brand-500" />
              {text.examplesLabel}:
            </span>
            {EXAMPLES.map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => setInput(ex.value)}
                className={`px-2.5 py-1 rounded-md text-xs border transition-colors ${
                  trimmed === ex.value
                    ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-950/50 dark:text-brand-300'
                    : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-700 dark:text-gray-300 hover:border-brand-400'
                }`}
                title={ex.value}
              >
                {ex.label[lang]}
              </button>
            ))}
          </div>
        </section>

        {/* Empty State */}
        {!trimmed && (
          <section className="card p-8 text-center flex flex-col items-center gap-2 text-gray-500 dark:text-gray-400">
            <Network className="w-8 h-8 text-gray-400 dark:text-gray-500" />
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300">{text.emptyStateTitle}</p>
            <p className="text-xs max-w-md">{text.emptyStateDesc}</p>
          </section>
        )}

        {/* Validation Error Box */}
        {trimmed && parseError && (
          <section className="card p-5 border-red-200 dark:border-red-900/70 bg-red-50/60 dark:bg-red-950/20 flex flex-col gap-3">
            <div className="flex items-start gap-2.5 text-red-700 dark:text-red-300">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <div className="flex flex-col gap-1 min-w-0">
                <p className="text-sm font-semibold">{formatErrorMessage(parseError, lang)}</p>
                {typeof parseError.position === 'number' && (
                  <p className="text-xs text-red-600/90 dark:text-red-400">
                    {text.errorAt.replace('{pos}', String(parseError.position + 1))}
                  </p>
                )}
              </div>
            </div>
            {typeof parseError.position === 'number' && (
              <pre className="p-3 rounded-lg bg-white dark:bg-gray-900 border border-red-200/80 dark:border-red-900/50 font-mono text-xs overflow-x-auto text-gray-800 dark:text-gray-200">
                {trimmed}
                {'\n'}
                {' '.repeat(Math.min(parseError.position, trimmed.length))}^
              </pre>
            )}
          </section>
        )}

        {/* Parsed Result */}
        {outcome.ok && (
          <>
            {/* Primary Outputs: Compressed + Expanded */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <section className="card p-5 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {text.compressedTitle}
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      {text.compressedDesc}
                    </p>
                  </div>
                  <CopyButton text={outcome.compressedWithCidr} />
                </div>
                <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 font-mono text-base font-semibold text-brand-600 dark:text-brand-400 break-all select-all">
                  {outcome.compressedWithCidr}
                </div>
              </section>

              <section className="card p-5 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {text.expandedTitle}
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      {text.expandedDesc}
                    </p>
                  </div>
                  <CopyButton text={outcome.expandedWithCidr} />
                </div>
                <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 font-mono text-sm font-semibold text-gray-900 dark:text-gray-100 break-all select-all">
                  {outcome.expandedWithCidr}
                </div>
              </section>
            </div>

            {/* Address Type Classification + Additional Formats */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Address Type Card */}
              <section className="card p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {text.typeTitle}
                  </h2>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      ADDRESS_TYPE_LABELS[outcome.addressType.id].badgeClass
                    }`}
                  >
                    {ADDRESS_TYPE_LABELS[outcome.addressType.id].name[lang]}
                  </span>
                </div>
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
                  {ADDRESS_TYPE_LABELS[outcome.addressType.id].desc[lang]}
                </p>
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-100 dark:border-gray-800 text-xs">
                  <div className="p-2.5 rounded-lg bg-gray-50 dark:bg-gray-900">
                    <div className="text-gray-500 dark:text-gray-400">{text.rangeLabel}</div>
                    <div className="font-mono font-medium text-gray-900 dark:text-gray-100 mt-0.5">
                      {outcome.addressType.cidrRange}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-gray-50 dark:bg-gray-900">
                    <div className="text-gray-500 dark:text-gray-400">{text.rfcLabel}</div>
                    <div className="font-mono font-medium text-gray-900 dark:text-gray-100 mt-0.5">
                      {outcome.addressType.rfc}
                    </div>
                  </div>
                  {outcome.embeddedIpv4 && (
                    <div className="col-span-2 p-2.5 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/50 flex items-center justify-between gap-2">
                      <div>
                        <div className="text-amber-700 dark:text-amber-300">{text.embeddedIpv4Label}</div>
                        <div className="font-mono font-semibold text-gray-900 dark:text-gray-100 mt-0.5">
                          {outcome.embeddedIpv4}
                        </div>
                      </div>
                      <CopyButton text={outcome.embeddedIpv4} />
                    </div>
                  )}
                  {typeof outcome.addressType.multicastScope === 'number' && (
                    <div className="col-span-2 p-2.5 rounded-lg bg-gray-50 dark:bg-gray-900">
                      <div className="text-gray-500 dark:text-gray-400">{text.multicastScopeLabel}</div>
                      <div className="font-mono font-medium text-gray-900 dark:text-gray-100 mt-0.5">
                        {MULTICAST_SCOPES[outcome.addressType.multicastScope]?.[lang] ??
                          `0x${outcome.addressType.multicastScope.toString(16).toUpperCase()}`}
                      </div>
                    </div>
                  )}
                  {typeof outcome.addressType.ulaLocallyAssigned === 'boolean' && (
                    <div className="col-span-2 p-2.5 rounded-lg bg-gray-50 dark:bg-gray-900">
                      <div className="text-gray-500 dark:text-gray-400">{text.ulaScopeLabel}</div>
                      <div className="font-medium text-gray-900 dark:text-gray-100 mt-0.5">
                        {outcome.addressType.ulaLocallyAssigned
                          ? text.ulaLocallyAssigned
                          : text.ulaReserved}
                      </div>
                    </div>
                  )}
                </div>
              </section>

              {/* Additional Formats Card */}
              <section className="card p-5 flex flex-col gap-3">
                <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {text.moreFormatsTitle}
                </h2>
                <div className="flex flex-col gap-2">
                  {[
                    { label: text.expandedUpperLabel, value: outcome.expandedUpper },
                    { label: text.noLeadingZerosLabel, value: outcome.noLeadingZeros },
                    ...(outcome.compressedMixed
                      ? [{ label: text.compressedMixedLabel, value: outcome.compressedMixed }]
                      : []),
                    { label: text.bracketedLabel, value: outcome.bracketed },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800"
                    >
                      <div className="min-w-0">
                        <div className="text-xs text-gray-500 dark:text-gray-400">{row.label}</div>
                        <div className="font-mono text-xs sm:text-sm text-gray-900 dark:text-gray-100 break-all mt-0.5">
                          {row.value}
                        </div>
                      </div>
                      <CopyButton text={row.value} className="flex-shrink-0" />
                    </div>
                  ))}
                </div>
              </section>
            </div>

            {/* Optional CIDR Prefix Card */}
            {outcome.cidr && (
              <section className="card p-5 flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {text.cidrTitle}
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-medium bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                    /{outcome.cidr.prefixLength}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800">
                    <div className="text-gray-500 dark:text-gray-400">{text.prefixLengthLabel}</div>
                    <div className="font-mono text-base font-semibold text-gray-900 dark:text-gray-100 mt-0.5">
                      {outcome.cidr.prefixLength} bits
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800">
                    <div className="text-gray-500 dark:text-gray-400">{text.hostBitsLabel}</div>
                    <div className="font-mono text-base font-semibold text-gray-900 dark:text-gray-100 mt-0.5">
                      {outcome.cidr.hostBits} bits
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800">
                    <div className="text-gray-500 dark:text-gray-400">{text.addressCountLabel}</div>
                    <div className="font-mono text-base font-semibold text-gray-900 dark:text-gray-100 mt-0.5">
                      {outcome.cidr.addressCountDisplay}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs text-gray-500 dark:text-gray-400">{text.networkAddrLabel}</div>
                      <div className="font-mono text-sm font-medium text-gray-900 dark:text-gray-100 break-all mt-0.5">
                        {outcome.cidr.networkCompressed}/{outcome.cidr.prefixLength}
                      </div>
                      <div className="font-mono text-xs text-gray-500 dark:text-gray-400 break-all mt-0.5">
                        {outcome.cidr.networkExpanded}
                      </div>
                    </div>
                    <CopyButton
                      text={`${outcome.cidr.networkCompressed}/${outcome.cidr.prefixLength}`}
                      className="flex-shrink-0"
                    />
                  </div>
                  <div className="p-3 rounded-lg bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs text-gray-500 dark:text-gray-400">{text.lastAddrLabel}</div>
                      <div className="font-mono text-sm font-medium text-gray-900 dark:text-gray-100 break-all mt-0.5">
                        {outcome.cidr.lastCompressed}
                      </div>
                      <div className="font-mono text-xs text-gray-500 dark:text-gray-400 break-all mt-0.5">
                        {outcome.cidr.lastExpanded}
                      </div>
                    </div>
                    <CopyButton text={outcome.cidr.lastCompressed} className="flex-shrink-0" />
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-brand-50/60 dark:bg-brand-950/20 border border-brand-200/60 dark:border-brand-900/40 text-xs text-gray-700 dark:text-gray-300">
                  <span className="font-semibold text-gray-900 dark:text-gray-100">
                    {text.prefixRoleLabel}:{' '}
                  </span>
                  {CIDR_ROLE_TEXT[outcome.cidr.prefixRole][lang]}
                </div>
              </section>
            )}

            {/* Low-Level Details & Reverse DNS */}
            <section className="card p-5 flex flex-col gap-3">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {text.techDetailsTitle}
              </h2>
              <div className="flex flex-col gap-2">
                {[
                  { label: text.reverseDnsLabel, value: outcome.reverseDns },
                  { label: text.decimalLabel, value: outcome.decimal },
                  { label: text.hex128Label, value: outcome.hex128 },
                  { label: text.binary128Label, value: outcome.binary128 },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800"
                  >
                    <div className="min-w-0">
                      <div className="text-xs text-gray-500 dark:text-gray-400">{row.label}</div>
                      <div className="font-mono text-xs text-gray-900 dark:text-gray-100 break-all mt-0.5">
                        {row.value}
                      </div>
                    </div>
                    <CopyButton text={row.value} className="flex-shrink-0" />
                  </div>
                ))}
              </div>
            </section>

            {/* 8-Hextet Breakdown Table */}
            <section className="card p-5 flex flex-col gap-3">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {text.hextetTableTitle}
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-3 font-medium">{text.colGroup}</th>
                      <th className="py-2 pr-3 font-medium">{text.colPaddedHex}</th>
                      <th className="py-2 pr-3 font-medium">{text.colCompactHex}</th>
                      <th className="py-2 pr-3 font-medium">{text.colDecimal}</th>
                      <th className="py-2 font-medium">{text.colBinary}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70 font-mono">
                    {outcome.hextetDetails.map((h) => (
                      <tr key={h.index} className="text-gray-900 dark:text-gray-100">
                        <td className="py-2 pr-3 text-gray-500 dark:text-gray-400">#{h.index + 1}</td>
                        <td className="py-2 pr-3 font-semibold">{h.hexPadded}</td>
                        <td className="py-2 pr-3">{h.hexCompact}</td>
                        <td className="py-2 pr-3">{h.value}</td>
                        <td className="py-2 tracking-wider">{h.binary}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        {/* RFC 5952 Reference Card */}
        <section className="card p-5 flex flex-col gap-2.5">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
            <Info className="w-4 h-4 text-brand-500" />
            <span>{text.rfcRulesTitle}</span>
          </h2>
          <ul className="list-disc pl-5 flex flex-col gap-1.5 text-xs text-gray-600 dark:text-gray-300 leading-relaxed">
            {text.rfcRules.map((rule, idx) => (
              <li key={idx}>{rule}</li>
            ))}
          </ul>
        </section>
      </div>
    </ToolPage>
  )
}
