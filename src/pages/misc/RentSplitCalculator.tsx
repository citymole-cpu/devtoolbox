import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  MAX_ROOMS,
  MIN_ROOMS,
  calculateRentSplit,
  type RentSplitError,
  type RoomInput,
  type UtilityItemInput,
} from '../../lib/rentSplitCalculator'
import {
  AlertCircle,
  CheckCircle2,
  DoorOpen,
  Home,
  Info,
  Plus,
  Receipt,
  Scale,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react'

interface RentPreset {
  id: string
  totalRent: string
  utilities: Array<{ name: Record<Language, string>; amount: string }>
  rooms: Array<{ name: Record<Language, string>; area: string; occupants: string }>
  label: Record<Language, string>
}

const RENT_PRESETS: RentPreset[] = [
  {
    id: '2br',
    totalRent: '5200',
    utilities: [
      { name: { 'zh-CN': '水电燃气费', 'en-US': 'Water/Elec/Gas', 'ja-JP': '水道・光熱費' }, amount: '260' },
      { name: { 'zh-CN': '宽带费', 'en-US': 'Internet', 'ja-JP': 'ネット回線' }, amount: '100' },
    ],
    rooms: [
      { name: { 'zh-CN': '主卧（带独卫）', 'en-US': 'Master Bedroom', 'ja-JP': '主寝室' }, area: '22', occupants: '2' },
      { name: { 'zh-CN': '次卧', 'en-US': 'Secondary Bedroom', 'ja-JP': '個室' }, area: '14', occupants: '1' },
    ],
    label: {
      'zh-CN': '两居室合租 (5,200元 · 2间)',
      'en-US': '2-Room Flat (¥5,200 · 2 rooms)',
      'ja-JP': '2部屋シェア (¥5,200 · 2室)',
    },
  },
  {
    id: '3br',
    totalRent: '6800',
    utilities: [
      { name: { 'zh-CN': '水费', 'en-US': 'Water', 'ja-JP': '水道代' }, amount: '90' },
      { name: { 'zh-CN': '电费', 'en-US': 'Electricity', 'ja-JP': '電気代' }, amount: '240' },
      { name: { 'zh-CN': '燃气费', 'en-US': 'Gas', 'ja-JP': 'ガス代' }, amount: '85' },
      { name: { 'zh-CN': '宽带物业', 'en-US': 'Internet & HOA', 'ja-JP': 'ネット・管理費' }, amount: '185' },
    ],
    rooms: [
      { name: { 'zh-CN': '主卧', 'en-US': 'Master Room', 'ja-JP': '部屋1（広め）' }, area: '24', occupants: '2' },
      { name: { 'zh-CN': '南向次卧', 'en-US': 'South Room', 'ja-JP': '部屋2（南向き）' }, area: '15', occupants: '1' },
      { name: { 'zh-CN': '北向小次卧', 'en-US': 'North Room', 'ja-JP': '部屋3（北向き）' }, area: '11', occupants: '1' },
    ],
    label: {
      'zh-CN': '三居室合租 (6,800元 · 3间)',
      'en-US': '3-Room Flat (¥6,800 · 3 rooms)',
      'ja-JP': '3部屋シェア (¥6,800 · 3室)',
    },
  },
  {
    id: '4br',
    totalRent: '8800',
    utilities: [
      { name: { 'zh-CN': '水电燃气合计', 'en-US': 'Utilities Total', 'ja-JP': '水道・光熱費' }, amount: '480' },
      { name: { 'zh-CN': '宽带保洁', 'en-US': 'Internet & Cleaning', 'ja-JP': 'ネット・清掃費' }, amount: '220' },
    ],
    rooms: [
      { name: { 'zh-CN': '主卧', 'en-US': 'Room 1 (Master)', 'ja-JP': '部屋1（主寝室）' }, area: '25', occupants: '2' },
      { name: { 'zh-CN': '次卧 A', 'en-US': 'Room 2', 'ja-JP': '部屋2' }, area: '16', occupants: '1' },
      { name: { 'zh-CN': '次卧 B', 'en-US': 'Room 3', 'ja-JP': '部屋3' }, area: '14', occupants: '1' },
      { name: { 'zh-CN': '书房改卧室', 'en-US': 'Room 4 (Study)', 'ja-JP': '部屋4（書斎）' }, area: '10', occupants: '1' },
    ],
    label: {
      'zh-CN': '四居室合租 (8,800元 · 4间)',
      'en-US': '4-Room Flat (¥8,800 · 4 rooms)',
      'ja-JP': '4部屋シェア (¥8,800 · 4室)',
    },
  },
]

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatSignedMoney(value: number): string {
  if (Math.abs(value) < 0.005) return '¥0.00'
  return value > 0 ? `+¥${formatMoney(value)}` : `-¥${formatMoney(Math.abs(value))}`
}

function formatNumberTrim(value: number): string {
  if (!Number.isFinite(value)) return '0'
  return Number.isInteger(value) ? String(value) : Number(value.toFixed(2)).toString()
}

let nextIdSeq = 100
function createId(prefix: string): string {
  nextIdSeq += 1
  return `${prefix}-${nextIdSeq}`
}

function buildDefaultState(lang: Language) {
  const preset = RENT_PRESETS[1]
  return {
    totalRent: preset.totalRent,
    utilities: preset.utilities.map((u, i) => ({
      id: `u-init-${i}`,
      name: u.name[lang],
      amount: u.amount,
    })),
    rooms: preset.rooms.map((r, i) => ({
      id: `r-init-${i}`,
      name: r.name[lang],
      area: r.area,
      occupants: r.occupants,
    })),
  }
}

export default function RentSplitCalculator() {
  const { language } = useI18n()

  const initial = useMemo(() => buildDefaultState(language), [])
  const [totalRent, setTotalRent] = useState<string>(initial.totalRent)
  const [utilities, setUtilities] = useState<UtilityItemInput[]>(initial.utilities)
  const [rooms, setRooms] = useState<RoomInput[]>(initial.rooms)

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        presetsTitle: 'Quick Presets',
        copyResult: 'Copy Result',
        clear: 'Clear',
        rentSectionTitle: 'Rent & Shared Utilities',
        totalRentLabel: 'Monthly Total Rent (CNY)',
        totalRentPlaceholder: 'e.g. 6800',
        utilitiesTitle: 'Shared Public Expenses (Optional, Cumulative)',
        addUtility: 'Add Expense Item',
        utilityNamePlaceholder: 'Item name (e.g. Water, Power, Wi-Fi)',
        utilityAmountPlaceholder: 'Amount (0 if none)',
        noUtilitiesHint: 'No public utility items added. Click "Add Expense Item" if needed.',
        utilitiesSumLabel: 'Utilities Subtotal',
        totalExpenseLabel: 'Total to Split (Rent + Utilities)',
        roomsSectionTitle: 'Rooms Configuration',
        roomCountBadge: (count: number) => `${count} / ${MAX_ROOMS} rooms`,
        addRoom: 'Add Room',
        roomDefaultName: (idx: number) => `Room ${idx + 1}`,
        roomNamePlaceholder: 'Room name',
        areaLabel: 'Area (m²)',
        areaPlaceholder: 'e.g. 18',
        occupantsLabel: 'Occupants',
        occupantsPlaceholder: 'e.g. 1',
        removeRoomTitle: 'Remove room',
        removeUtilityTitle: 'Remove expense item',
        emptyHint:
          'Enter total rent and each room’s area & occupants (2–6 rooms) to compare splitting by area vs. by headcount in real time.',
        kpiTotalExpense: 'Total Expense',
        kpiRentPlusUtil: (rent: string, util: string) => `Rent ¥${rent} + Utilities ¥${util}`,
        kpiTotalArea: 'Total Room Area',
        kpiAvgPriceSqm: (price: string) => `Avg ¥${price} / m²`,
        kpiTotalOccupants: 'Total Occupants',
        kpiAvgPerPerson: (per: string) => `Avg ¥${per} / person`,
        roundingExact:
          'Total split matches input amount exactly (both methods sum to the exact total).',
        roundingNoteTitle: 'Rounding Reconciliation (Total Matches Input Exactly)',
        roundingMethodLine: (method: string, roomName: string, adj: string) =>
          `${method}: rounding discrepancy (${adj}) assigned to the largest room (${roomName}).`,
        methodAreaShort: 'Split by Area',
        methodHeadcountShort: 'Split by Headcount',
        methodAreaTitle: 'Method A: Split by Room Area',
        methodAreaSubtitle: 'Each room pays Total × (Room Area / Total Area)',
        methodHeadcountTitle: 'Method B: Split by Headcount',
        methodHeadcountSubtitle: 'Each room pays Total × (Room Occupants / Total Occupants)',
        totalVerifiedBadge: (total: string) => `Sum: ¥${total}`,
        roundingBadge: (adj: string) => `Rounding ${adj} included`,
        labelSplitAmount: 'Split Amount',
        labelPricePerSqm: 'Unit Price',
        labelPerPerson: 'Per Person',
        unitSqmPrice: 'CNY/m²',
        unitPerPerson: 'CNY/person',
        notApplicable: '—',
        shareBadge: (pct: string) => `${pct}% share`,
        tableTitle: 'Side-by-Side Comparison Details',
        colRoom: 'Room',
        colArea: 'Area',
        colOccupants: 'People',
        colAreaSplit: 'By Area (Amount / ¥/m² / Per Person)',
        colHeadcountSplit: 'By Headcount (Amount / ¥/m² / Per Person)',
        colDiff: 'Difference (Area − Headcount)',
        diffMoreArea: 'Higher by area',
        diffMoreHead: 'Higher by headcount',
        diffEqual: 'Equal',
        rowTotal: 'Total',
        disclaimer:
          'Tip: Public expenses (water, electricity, gas, broadband, property fee) are summed with rent before splitting. Under rounding to 0.01 CNY, any residual cent difference is absorbed by the largest room so the sum always equals the total input.',
        defaultUtilityName: 'Shared Utility',
        formatError: (err: RentSplitError): string => {
          const roomTag = err.roomName ? `Room "${err.roomName}"` : `Room #${(err.roomIndex ?? 0) + 1}`
          const utilTag = err.utilityName
            ? `Expense "${err.utilityName}"`
            : `Expense #${(err.utilityIndex ?? 0) + 1}`
          switch (err.code) {
            case 'rooms_count_out_of_range':
              return `Number of rooms must be between ${MIN_ROOMS} and ${MAX_ROOMS}.`
            case 'invalid_total_rent':
              return 'Total rent must be a valid number.'
            case 'negative_total_rent':
              return 'Total rent cannot be negative.'
            case 'zero_total_rent':
              return 'Total rent must be greater than 0.'
            case 'total_rent_out_of_range':
              return 'Total rent exceeds the supported maximum.'
            case 'invalid_utility_amount':
              return `${utilTag} amount must be a valid number.`
            case 'negative_utility_amount':
              return `${utilTag} amount cannot be negative.`
            case 'utility_amount_out_of_range':
              return 'Public utility amount exceeds the supported maximum.'
            case 'invalid_room_area':
              return `${roomTag} area must be a valid number.`
            case 'negative_room_area':
              return `${roomTag} area cannot be negative.`
            case 'zero_room_area':
              return `${roomTag} area must be greater than 0.`
            case 'room_area_out_of_range':
              return `${roomTag} area exceeds the supported maximum.`
            case 'invalid_room_occupants':
              return `${roomTag} occupants must be a valid number.`
            case 'negative_room_occupants':
              return `${roomTag} occupants cannot be negative.`
            case 'non_integer_room_occupants':
              return `${roomTag} occupants must be a whole integer.`
            case 'room_occupants_out_of_range':
              return `${roomTag} occupants exceeds the supported maximum.`
            case 'total_occupants_zero':
              return 'Total occupants across all rooms must be at least 1 for headcount splitting.'
          }
        },
        copySummary: (
          totalExpense: string,
          totalRentStr: string,
          utilStr: string,
          totalAreaStr: string,
          totalOcc: number,
          lines: string[],
          roundingLines: string[]
        ) =>
          [
            'Shared Rent Split Summary',
            `Total Expense: ¥${totalExpense} (Rent ¥${totalRentStr} + Utilities ¥${utilStr})`,
            `Total Area: ${totalAreaStr} m² | Total Occupants: ${totalOcc}`,
            ...lines,
            ...roundingLines,
          ].join('\n'),
      }
    }

    if (language === 'ja-JP') {
      return {
        presetsTitle: 'よく使うプリセット',
        copyResult: '結果をコピー',
        clear: 'クリア',
        rentSectionTitle: '家賃・共用費（水道・光熱・ネット等）',
        totalRentLabel: '月額家賃合計（元 / CNY）',
        totalRentPlaceholder: '例: 6800',
        utilitiesTitle: '共用費項目（任意・複数合算）',
        addUtility: '共用費を追加',
        utilityNamePlaceholder: '項目名（例: 水道代・電気代・ネット）',
        utilityAmountPlaceholder: '金額（0 可）',
        noUtilitiesHint: '共用費項目はありません。必要に応じて「共用費を追加」を押してください。',
        utilitiesSumLabel: '共用費合計',
        totalExpenseLabel: '分担総額（家賃 + 共用費）',
        roomsSectionTitle: '部屋ごとの設定',
        roomCountBadge: (count: number) => `${count} / ${MAX_ROOMS} 室`,
        addRoom: '部屋を追加',
        roomDefaultName: (idx: number) => `部屋 ${idx + 1}`,
        roomNamePlaceholder: '部屋名',
        areaLabel: '面積 (㎡)',
        areaPlaceholder: '例: 18',
        occupantsLabel: '入居人数（人）',
        occupantsPlaceholder: '例: 1',
        removeRoomTitle: '部屋を削除',
        removeUtilityTitle: '項目を削除',
        emptyHint:
          '家賃合計と 2〜6 室の面積・入居人数を入力すると、面積按分と人数按分の比較結果がリアルタイム表示されます。',
        kpiTotalExpense: '分担総額',
        kpiRentPlusUtil: (rent: string, util: string) => `家賃 ¥${rent} + 共用費 ¥${util}`,
        kpiTotalArea: '総面積',
        kpiAvgPriceSqm: (price: string) => `平均 ¥${price} / ㎡`,
        kpiTotalOccupants: '総入居人数',
        kpiAvgPerPerson: (per: string) => `平均 ¥${per} / 人`,
        roundingExact: '端数差額なし：両方式とも合計額が入力総額と完全に一致しています。',
        roundingNoteTitle: '端数調整の明細（合計額と完全一致）',
        roundingMethodLine: (method: string, roomName: string, adj: string) =>
          `${method}：四捨五入の端数差額（${adj}）は最大面積の部屋（${roomName}）に含めています。`,
        methodAreaShort: '面積按分',
        methodHeadcountShort: '人数按分',
        methodAreaTitle: '方式 A：面積按分',
        methodAreaSubtitle: '総額 ×（各部屋の面積 ÷ 総面積）で算出',
        methodHeadcountTitle: '方式 B：人数按分（頭割り）',
        methodHeadcountSubtitle: '総額 ×（各部屋の人数 ÷ 総入居人数）で算出',
        totalVerifiedBadge: (total: string) => `合計: ¥${total}`,
        roundingBadge: (adj: string) => `端数調整 ${adj}`,
        labelSplitAmount: '負担額',
        labelPricePerSqm: '㎡単価',
        labelPerPerson: '1人あたり',
        unitSqmPrice: '元/㎡',
        unitPerPerson: '元/人',
        notApplicable: '—',
        shareBadge: (pct: string) => `割合 ${pct}%`,
        tableTitle: '2方式の並列比較明細',
        colRoom: '部屋',
        colArea: '面積',
        colOccupants: '人数',
        colAreaSplit: '面積按分（負担額 / 単価 / 1人あたり）',
        colHeadcountSplit: '人数按分（負担額 / 単価 / 1人あたり）',
        colDiff: '方式差額（面積 − 人数）',
        diffMoreArea: '面積按分が高め',
        diffMoreHead: '人数按分が高め',
        diffEqual: '同額',
        rowTotal: '合計',
        disclaimer:
          '※ 共用費（水道・電気・ガス・ネット・管理費など）は家賃と合算したうえで按分します。小数第2位で四捨五入した際の端数差額は、最大の部屋に加減算して入力総額と一致させます。',
        defaultUtilityName: '共用費',
        formatError: (err: RentSplitError): string => {
          const roomTag = err.roomName ? `「${err.roomName}」` : `部屋 #${(err.roomIndex ?? 0) + 1}`
          const utilTag = err.utilityName
            ? `共用費「${err.utilityName}」`
            : `共用費 #${(err.utilityIndex ?? 0) + 1}`
          switch (err.code) {
            case 'rooms_count_out_of_range':
              return `部屋数は ${MIN_ROOMS}〜${MAX_ROOMS} 室の範囲で設定してください。`
            case 'invalid_total_rent':
              return '家賃合計は有効な数値を入力してください。'
            case 'negative_total_rent':
              return '家賃合計に負の値は指定できません。'
            case 'zero_total_rent':
              return '家賃合計は 0 より大きい値を入力してください。'
            case 'total_rent_out_of_range':
              return '家賃合計が上限を超えています。'
            case 'invalid_utility_amount':
              return `${utilTag} の金額は有効な数値を入力してください。`
            case 'negative_utility_amount':
              return `${utilTag} の金額に負の値は指定できません。`
            case 'utility_amount_out_of_range':
              return '共用費の金額が上限を超えています。'
            case 'invalid_room_area':
              return `${roomTag} の面積は有効な数値を入力してください。`
            case 'negative_room_area':
              return `${roomTag} の面積に負の値は指定できません。`
            case 'zero_room_area':
              return `${roomTag} の面積は 0 より大きい値を入力してください。`
            case 'room_area_out_of_range':
              return `${roomTag} の面積が上限を超えています。`
            case 'invalid_room_occupants':
              return `${roomTag} の人数は有効な数値を入力してください。`
            case 'negative_room_occupants':
              return `${roomTag} の人数に負の値は指定できません。`
            case 'non_integer_room_occupants':
              return `${roomTag} の人数は整数で入力してください。`
            case 'room_occupants_out_of_range':
              return `${roomTag} の人数が上限を超えています。`
            case 'total_occupants_zero':
              return '人数按分の計算には全室の合計人数が 1 人以上必要です。'
          }
        },
        copySummary: (
          totalExpense: string,
          totalRentStr: string,
          utilStr: string,
          totalAreaStr: string,
          totalOcc: number,
          lines: string[],
          roundingLines: string[]
        ) =>
          [
            'シェアハウス家賃按分結果',
            `分担総額: ¥${totalExpense}（家賃 ¥${totalRentStr} + 共用費 ¥${utilStr}）`,
            `総面積: ${totalAreaStr} ㎡ | 総人数: ${totalOcc} 人`,
            ...lines,
            ...roundingLines,
          ].join('\n'),
      }
    }

    return {
      presetsTitle: '快捷场景预设',
      copyResult: '一键复制结果',
      clear: '清空',
      rentSectionTitle: '总房租与公共费用',
      totalRentLabel: '月总房租（元）',
      totalRentPlaceholder: '例如 6800',
      utilitiesTitle: '公共费用（水电网燃气等，可多项累加）',
      addUtility: '添加公共费用',
      utilityNamePlaceholder: '费用名称（如水费/电费/网费）',
      utilityAmountPlaceholder: '金额（可留空为 0）',
      noUtilitiesHint: '暂无公共费用项，如需分摊水电网燃气等可点击「添加公共费用」。',
      utilitiesSumLabel: '公共费用小计',
      totalExpenseLabel: '待分摊总额（房租 + 公共费用）',
      roomsSectionTitle: '房间信息（2–6 间）',
      roomCountBadge: (count: number) => `${count} / ${MAX_ROOMS} 间`,
      addRoom: '添加房间',
      roomDefaultName: (idx: number) => `房间 ${idx + 1}`,
      roomNamePlaceholder: '房间名称',
      areaLabel: '面积 (㎡)',
      areaPlaceholder: '例如 18',
      occupantsLabel: '入住人数（人）',
      occupantsPlaceholder: '例如 1',
      removeRoomTitle: '删除房间',
      removeUtilityTitle: '删除该项费用',
      emptyHint:
        '请输入总房租与 2–6 间房间的面积、入住人数，系统将实时并排对比按面积分摊与按人头分摊的结果。',
      kpiTotalExpense: '分摊总额',
      kpiRentPlusUtil: (rent: string, util: string) => `房租 ¥${rent} + 公共 ¥${util}`,
      kpiTotalArea: '房间总面积',
      kpiAvgPriceSqm: (price: string) => `均价 ¥${price} / ㎡`,
      kpiTotalOccupants: '入住总人数',
      kpiAvgPerPerson: (per: string) => `人均 ¥${per} / 人`,
      roundingExact: '分摊总额与输入完全一致（无分位舍入差额）。',
      roundingNoteTitle: '舍入差额说明（总分摊金额与输入总额一致）',
      roundingMethodLine: (method: string, roomName: string, adj: string) =>
        `${method}：分位四舍五入差额（${adj}）已归入最大房间（${roomName}）。`,
      methodAreaShort: '按面积分摊',
      methodHeadcountShort: '按人头分摊',
      methodAreaTitle: '方案一：按面积分摊',
      methodAreaSubtitle: '每间承担总费用 ×（该间面积 ÷ 总面积）',
      methodHeadcountTitle: '方案二：按人头分摊',
      methodHeadcountSubtitle: '每间承担总费用 ×（该间人数 ÷ 总人数）',
      totalVerifiedBadge: (total: string) => `合计: ¥${total}`,
      roundingBadge: (adj: string) => `含舍入差额 ${adj}`,
      labelSplitAmount: '分摊金额',
      labelPricePerSqm: '折合单价',
      labelPerPerson: '人均费用',
      unitSqmPrice: '元/㎡',
      unitPerPerson: '元/人',
      notApplicable: '—',
      shareBadge: (pct: string) => `占比 ${pct}%`,
      tableTitle: '两种分摊方式并排对比明细表',
      colRoom: '房间',
      colArea: '面积',
      colOccupants: '人数',
      colAreaSplit: '按面积分摊（金额 / 单价 / 人均）',
      colHeadcountSplit: '按人头分摊（金额 / 单价 / 人均）',
      colDiff: '两种方式差额（面积 − 人头）',
      diffMoreArea: '按面积更贵',
      diffMoreHead: '按人头更贵',
      diffEqual: '两者相等',
      rowTotal: '合计',
      disclaimer:
        '提示：公共费用（水、电、燃气、宽带、物业等）累加后与房租一并分摊；精确到分（0.01 元）四舍五入后若存在微额差额，将归入最大房间，确保分摊总额与输入总额完全一致。',
      defaultUtilityName: '公共费用',
      formatError: (err: RentSplitError): string => {
        const roomTag = err.roomName ? `房间「${err.roomName}」` : `第 ${(err.roomIndex ?? 0) + 1} 间房`
        const utilTag = err.utilityName
          ? `公共费用「${err.utilityName}」`
          : `第 ${(err.utilityIndex ?? 0) + 1} 项公共费用`
        switch (err.code) {
          case 'rooms_count_out_of_range':
            return `房间数量需保持在 ${MIN_ROOMS} 到 ${MAX_ROOMS} 间之间。`
          case 'invalid_total_rent':
            return '总房租必须是有效的数字。'
          case 'negative_total_rent':
            return '总房租不能为负数。'
          case 'zero_total_rent':
            return '总房租必须大于 0。'
          case 'total_rent_out_of_range':
            return '总房租超出支持的最大范围。'
          case 'invalid_utility_amount':
            return `${utilTag} 金额必须是有效的数字。`
          case 'negative_utility_amount':
            return `${utilTag} 金额不能为负数。`
          case 'utility_amount_out_of_range':
            return '公共费用金额超出支持的最大范围。'
          case 'invalid_room_area':
            return `${roomTag} 的面积必须是有效的数字。`
          case 'negative_room_area':
            return `${roomTag} 的面积不能为负数。`
          case 'zero_room_area':
            return `${roomTag} 的面积必须大于 0。`
          case 'room_area_out_of_range':
            return `${roomTag} 的面积超出支持的最大范围。`
          case 'invalid_room_occupants':
            return `${roomTag} 的入住人数必须是有效的数字。`
          case 'negative_room_occupants':
            return `${roomTag} 的入住人数不能为负数。`
          case 'non_integer_room_occupants':
            return `${roomTag} 的入住人数必须为整数。`
          case 'room_occupants_out_of_range':
            return `${roomTag} 的入住人数超出支持的最大范围。`
          case 'total_occupants_zero':
            return '按人头分摊要求所有房间入住总人数至少为 1 人。'
        }
      },
      copySummary: (
        totalExpense: string,
        totalRentStr: string,
        utilStr: string,
        totalAreaStr: string,
        totalOcc: number,
        lines: string[],
        roundingLines: string[]
      ) =>
        [
          '合租房租分摊结果',
          `分摊总额：¥${totalExpense}（总房租 ¥${totalRentStr} + 公共费用 ¥${utilStr}）`,
          `总面积：${totalAreaStr} ㎡ | 总人数：${totalOcc} 人`,
          ...lines,
          ...roundingLines,
        ].join('\n'),
    }
  }, [language])

  const outcome = useMemo(
    () =>
      calculateRentSplit({
        totalRent,
        utilities,
        rooms,
      }),
    [totalRent, utilities, rooms]
  )

  const hasAnyInput = useMemo(() => {
    if (totalRent.trim() !== '') return true
    if (utilities.some(u => u.amount.trim() !== '')) return true
    return rooms.some(r => r.area.trim() !== '' || r.occupants.trim() !== '')
  }, [totalRent, utilities, rooms])

  const utilitiesPreviewSum = useMemo(() => {
    let sum = 0
    for (const item of utilities) {
      const n = Number(item.amount.trim() || '0')
      if (Number.isFinite(n) && n >= 0) sum += n
    }
    return sum
  }, [utilities])

  const applyPreset = (preset: RentPreset) => {
    setTotalRent(preset.totalRent)
    setUtilities(
      preset.utilities.map((u, idx) => ({
        id: createId(`u-${preset.id}-${idx}`),
        name: u.name[language],
        amount: u.amount,
      }))
    )
    setRooms(
      preset.rooms.map((r, idx) => ({
        id: createId(`r-${preset.id}-${idx}`),
        name: r.name[language],
        area: r.area,
        occupants: r.occupants,
      }))
    )
  }

  const handleClear = () => {
    setTotalRent('')
    setUtilities([
      { id: createId('u'), name: language === 'en-US' ? 'Water & Power' : language === 'ja-JP' ? '水道光熱費' : '水电燃气费', amount: '' },
    ])
    setRooms([
      { id: createId('r'), name: ui.roomDefaultName(0), area: '', occupants: '' },
      { id: createId('r'), name: ui.roomDefaultName(1), area: '', occupants: '' },
    ])
  }

  const handleAddUtility = () => {
    setUtilities(prev => [
      ...prev,
      { id: createId('u'), name: `${ui.defaultUtilityName} ${prev.length + 1}`, amount: '' },
    ])
  }

  const handleRemoveUtility = (id: string) => {
    setUtilities(prev => prev.filter(u => u.id !== id))
  }

  const handleUtilityChange = (id: string, field: 'name' | 'amount', value: string) => {
    setUtilities(prev => prev.map(u => (u.id === id ? { ...u, [field]: value } : u)))
  }

  const handleAddRoom = () => {
    setRooms(prev => {
      if (prev.length >= MAX_ROOMS) return prev
      return [
        ...prev,
        {
          id: createId('r'),
          name: ui.roomDefaultName(prev.length),
          area: '12',
          occupants: '1',
        },
      ]
    })
  }

  const handleRemoveRoom = (id: string) => {
    setRooms(prev => {
      if (prev.length <= MIN_ROOMS) return prev
      return prev.filter(r => r.id !== id)
    })
  }

  const handleRoomChange = (id: string, field: 'name' | 'area' | 'occupants', value: string) => {
    setRooms(prev => prev.map(r => (r.id === id ? { ...r, [field]: value } : r)))
  }

  const copyText = useMemo(() => {
    if (!outcome.ok) return ''
    const d = outcome.data
    const lines = d.rooms.map(r => {
      const areaPer =
        r.areaSplit.perPerson !== null ? `¥${formatMoney(r.areaSplit.perPerson)}` : ui.notApplicable
      const headPer =
        r.headcountSplit.perPerson !== null
          ? `¥${formatMoney(r.headcountSplit.perPerson)}`
          : ui.notApplicable
      return `${r.name} (${formatNumberTrim(r.area)}㎡, ${r.occupants}p) | ${ui.methodAreaShort}: ¥${formatMoney(r.areaSplit.amount)} (${formatMoney(r.areaSplit.pricePerSqm)}/㎡, ${areaPer}/p) | ${ui.methodHeadcountShort}: ¥${formatMoney(r.headcountSplit.amount)} (${headPer}/p) | Δ: ${formatSignedMoney(r.difference)}`
    })
    const roundingLines: string[] = []
    if (d.areaRounding.adjustmentAmount !== 0) {
      roundingLines.push(
        ui.roundingMethodLine(
          ui.methodAreaShort,
          d.areaRounding.adjustedRoomName,
          formatSignedMoney(d.areaRounding.adjustmentAmount)
        )
      )
    }
    if (d.headcountRounding.adjustmentAmount !== 0) {
      roundingLines.push(
        ui.roundingMethodLine(
          ui.methodHeadcountShort,
          d.headcountRounding.adjustedRoomName,
          formatSignedMoney(d.headcountRounding.adjustmentAmount)
        )
      )
    }
    if (roundingLines.length === 0) {
      roundingLines.push(ui.roundingExact)
    }
    return ui.copySummary(
      formatMoney(d.totalExpense),
      formatMoney(d.totalRent),
      formatMoney(d.utilitiesTotal),
      formatNumberTrim(d.totalArea),
      d.totalOccupants,
      lines,
      roundingLines
    )
  }, [outcome, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Top Action Bar: Presets + Copy & Clear */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-brand-500" />
              {ui.presetsTitle}:
            </span>
            {RENT_PRESETS.map(preset => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className="px-2.5 py-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 text-xs font-medium text-gray-700 dark:text-gray-200 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
              >
                {preset.label[language]}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <CopyButton
              text={copyText}
              label={ui.copyResult}
              className="border border-gray-200 dark:border-gray-700"
            />
            <button
              type="button"
              onClick={handleClear}
              className="btn-ghost btn-sm inline-flex items-center gap-1.5 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{ui.clear}</span>
            </button>
          </div>
        </div>

        {/* Inputs Grid: Rent/Utilities + Rooms */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Left: Total Rent & Shared Utilities */}
          <div className="xl:col-span-5 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-5">
            <div className="flex items-center gap-2">
              <Receipt className="w-4 h-4 text-brand-500" />
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.rentSectionTitle}
              </h2>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.totalRentLabel}
              </label>
              <input
                type="number"
                inputMode="decimal"
                step="100"
                min="0"
                value={totalRent}
                onChange={e => setTotalRent(e.target.value)}
                placeholder={ui.totalRentPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-base font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500"
              />
            </div>

            <div className="space-y-3 pt-2 border-t border-gray-100 dark:border-gray-800">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                  {ui.utilitiesTitle}
                </span>
                <button
                  type="button"
                  onClick={handleAddUtility}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800 hover:bg-brand-100 dark:hover:bg-brand-900/50 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{ui.addUtility}</span>
                </button>
              </div>

              {utilities.length === 0 ? (
                <p className="text-xs text-gray-500 dark:text-gray-400 py-2">
                  {ui.noUtilitiesHint}
                </p>
              ) : (
                <div className="space-y-2">
                  {utilities.map(item => (
                    <div key={item.id} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={item.name}
                        onChange={e => handleUtilityChange(item.id, 'name', e.target.value)}
                        placeholder={ui.utilityNamePlaceholder}
                        className="flex-1 min-w-0 px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500"
                      />
                      <input
                        type="number"
                        inputMode="decimal"
                        step="10"
                        min="0"
                        value={item.amount}
                        onChange={e => handleUtilityChange(item.id, 'amount', e.target.value)}
                        placeholder={ui.utilityAmountPlaceholder}
                        className="w-28 sm:w-32 px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveUtility(item.id)}
                        title={ui.removeUtilityTitle}
                        aria-label={ui.removeUtilityTitle}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/50 border border-gray-200/80 dark:border-gray-700/70 px-3.5 py-2.5 flex items-center justify-between text-xs">
                <span className="text-gray-500 dark:text-gray-400">{ui.utilitiesSumLabel}</span>
                <span className="font-mono font-semibold text-gray-900 dark:text-gray-100">
                  ¥{formatMoney(outcome.ok ? outcome.data.utilitiesTotal : utilitiesPreviewSum)}
                </span>
              </div>

              {outcome.ok && (
                <div className="rounded-lg bg-brand-50/70 dark:bg-brand-950/30 border border-brand-200 dark:border-brand-900/60 px-3.5 py-2.5 flex items-center justify-between text-xs sm:text-sm">
                  <span className="font-medium text-brand-800 dark:text-brand-300">
                    {ui.totalExpenseLabel}
                  </span>
                  <span className="font-mono font-bold text-brand-700 dark:text-brand-300">
                    ¥{formatMoney(outcome.data.totalExpense)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Right: 2-6 Rooms Config */}
          <div className="xl:col-span-7 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <DoorOpen className="w-4 h-4 text-brand-500" />
                <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {ui.roomsSectionTitle}
                </h2>
                <span className="badge bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 font-mono">
                  {ui.roomCountBadge(rooms.length)}
                </span>
              </div>

              <button
                type="button"
                onClick={handleAddRoom}
                disabled={rooms.length >= MAX_ROOMS}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{ui.addRoom}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {rooms.map((room, idx) => (
                <div
                  key={room.id}
                  className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-950/60 p-3.5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={room.name}
                      onChange={e => handleRoomChange(room.id, 'name', e.target.value)}
                      placeholder={ui.roomDefaultName(idx)}
                      className="flex-1 min-w-0 px-2.5 py-1 rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveRoom(room.id)}
                      disabled={rooms.length <= MIN_ROOMS}
                      title={ui.removeRoomTitle}
                      aria-label={ui.removeRoomTitle}
                      className="p-1.5 rounded-md text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-medium text-gray-500 dark:text-gray-400 mb-1">
                        {ui.areaLabel}
                      </label>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.5"
                        min="0"
                        value={room.area}
                        onChange={e => handleRoomChange(room.id, 'area', e.target.value)}
                        placeholder={ui.areaPlaceholder}
                        className="w-full px-2.5 py-1.5 rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-gray-500 dark:text-gray-400 mb-1">
                        {ui.occupantsLabel}
                      </label>
                      <input
                        type="number"
                        inputMode="numeric"
                        step="1"
                        min="0"
                        value={room.occupants}
                        onChange={e => handleRoomChange(room.id, 'occupants', e.target.value)}
                        placeholder={ui.occupantsPlaceholder}
                        className="w-full px-2.5 py-1.5 rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Validation Errors */}
        {'errors' in outcome && hasAnyInput && (
          <div className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-4 text-sm text-red-700 dark:text-red-300 space-y-1.5">
            {outcome.errors.map((err, i) => (
              <div
                key={`${err.code}-${err.roomIndex ?? 'x'}-${err.utilityIndex ?? 'x'}-${i}`}
                className="flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>{ui.formatError(err)}</span>
              </div>
            ))}
          </div>
        )}

        {/* Results Section */}
        {outcome.ok ? (
          <div className="space-y-5">
            {/* Summary KPI Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                  <Receipt className="w-3.5 h-3.5 text-brand-500" />
                  <span>{ui.kpiTotalExpense}</span>
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  ¥{formatMoney(outcome.data.totalExpense)}
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 font-mono">
                  {ui.kpiRentPlusUtil(
                    formatMoney(outcome.data.totalRent),
                    formatMoney(outcome.data.utilitiesTotal)
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                  <Home className="w-3.5 h-3.5 text-emerald-500" />
                  <span>{ui.kpiTotalArea}</span>
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  {formatNumberTrim(outcome.data.totalArea)} ㎡
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 font-mono">
                  {ui.kpiAvgPriceSqm(formatMoney(outcome.data.averagePricePerSqm))}
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-blue-500" />
                  <span>{ui.kpiTotalOccupants}</span>
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  {outcome.data.totalOccupants}
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 font-mono">
                  {ui.kpiAvgPerPerson(formatMoney(outcome.data.averagePerPerson))}
                </div>
              </div>
            </div>

            {/* Rounding Reconciliation Banner */}
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/25 p-4 text-xs sm:text-sm text-emerald-800 dark:text-emerald-200 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
              <div className="space-y-1">
                {outcome.data.areaRounding.adjustmentAmount === 0 &&
                outcome.data.headcountRounding.adjustmentAmount === 0 ? (
                  <div>{ui.roundingExact}</div>
                ) : (
                  <>
                    <div className="font-semibold">{ui.roundingNoteTitle}</div>
                    {outcome.data.areaRounding.adjustmentAmount !== 0 && (
                      <div>
                        {ui.roundingMethodLine(
                          ui.methodAreaShort,
                          outcome.data.areaRounding.adjustedRoomName,
                          formatSignedMoney(outcome.data.areaRounding.adjustmentAmount)
                        )}
                      </div>
                    )}
                    {outcome.data.headcountRounding.adjustmentAmount !== 0 && (
                      <div>
                        {ui.roundingMethodLine(
                          ui.methodHeadcountShort,
                          outcome.data.headcountRounding.adjustedRoomName,
                          formatSignedMoney(outcome.data.headcountRounding.adjustmentAmount)
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Side-by-Side Method Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Method A: Split by Area */}
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-gray-900 dark:text-gray-100">
                      {ui.methodAreaTitle}
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      {ui.methodAreaSubtitle}
                    </p>
                  </div>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold font-mono bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                    {ui.totalVerifiedBadge(formatMoney(outcome.data.areaMethodTotal))}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {outcome.data.rooms.map(room => (
                    <div
                      key={`area-${room.id}`}
                      className="rounded-lg border border-gray-200/80 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-950/60 p-3.5 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-semibold text-sm text-gray-900 dark:text-gray-100 truncate">
                            {room.name}
                          </span>
                          <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                            {formatNumberTrim(room.area)} ㎡ ({ui.shareBadge(formatNumberTrim(room.areaSplit.ratioPercent))})
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          {room.areaSplit.roundingAdjustment !== 0 && (
                            <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300">
                              {ui.roundingBadge(formatSignedMoney(room.areaSplit.roundingAdjustment))}
                            </span>
                          )}
                          <span className="text-lg font-bold font-mono text-emerald-700 dark:text-emerald-300">
                            ¥{formatMoney(room.areaSplit.amount)}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-gray-600 dark:text-gray-400">
                        <span>
                          {ui.labelPricePerSqm}:{' '}
                          <strong className="font-mono text-gray-900 dark:text-gray-200">
                            ¥{formatMoney(room.areaSplit.pricePerSqm)}
                          </strong>{' '}
                          {ui.unitSqmPrice}
                        </span>
                        <span>
                          {ui.labelPerPerson}:{' '}
                          <strong className="font-mono text-gray-900 dark:text-gray-200">
                            {room.areaSplit.perPerson !== null
                              ? `¥${formatMoney(room.areaSplit.perPerson)}`
                              : ui.notApplicable}
                          </strong>{' '}
                          {room.areaSplit.perPerson !== null ? ui.unitPerPerson : ''}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Method B: Split by Headcount */}
              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-gray-900 dark:text-gray-100">
                      {ui.methodHeadcountTitle}
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      {ui.methodHeadcountSubtitle}
                    </p>
                  </div>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold font-mono bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
                    {ui.totalVerifiedBadge(formatMoney(outcome.data.headcountMethodTotal))}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {outcome.data.rooms.map(room => (
                    <div
                      key={`head-${room.id}`}
                      className="rounded-lg border border-gray-200/80 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-950/60 p-3.5 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-semibold text-sm text-gray-900 dark:text-gray-100 truncate">
                            {room.name}
                          </span>
                          <span className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                            {room.occupants}p ({ui.shareBadge(formatNumberTrim(room.headcountSplit.ratioPercent))})
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          {room.headcountSplit.roundingAdjustment !== 0 && (
                            <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300">
                              {ui.roundingBadge(
                                formatSignedMoney(room.headcountSplit.roundingAdjustment)
                              )}
                            </span>
                          )}
                          <span className="text-lg font-bold font-mono text-blue-700 dark:text-blue-300">
                            ¥{formatMoney(room.headcountSplit.amount)}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-gray-600 dark:text-gray-400">
                        <span>
                          {ui.labelPricePerSqm}:{' '}
                          <strong className="font-mono text-gray-900 dark:text-gray-200">
                            ¥{formatMoney(room.headcountSplit.pricePerSqm)}
                          </strong>{' '}
                          {ui.unitSqmPrice}
                        </span>
                        <span>
                          {ui.labelPerPerson}:{' '}
                          <strong className="font-mono text-gray-900 dark:text-gray-200">
                            {room.headcountSplit.perPerson !== null
                              ? `¥${formatMoney(room.headcountSplit.perPerson)}`
                              : ui.notApplicable}
                          </strong>{' '}
                          {room.headcountSplit.perPerson !== null ? ui.unitPerPerson : ''}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Full Side-by-Side Comparison Table */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Scale className="w-4 h-4 text-brand-500" />
                <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {ui.tableTitle}
                </h2>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-left text-gray-500 dark:text-gray-400">
                      <th className="py-2.5 pr-3 font-medium">{ui.colRoom}</th>
                      <th className="py-2.5 px-3 font-medium text-right">{ui.colArea}</th>
                      <th className="py-2.5 px-3 font-medium text-right">{ui.colOccupants}</th>
                      <th className="py-2.5 px-3 font-medium text-right">{ui.colAreaSplit}</th>
                      <th className="py-2.5 px-3 font-medium text-right">{ui.colHeadcountSplit}</th>
                      <th className="py-2.5 pl-3 font-medium text-right">{ui.colDiff}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {outcome.data.rooms.map(room => (
                      <tr key={`row-${room.id}`}>
                        <td className="py-3 pr-3 font-medium text-gray-900 dark:text-gray-100 whitespace-nowrap">
                          {room.name}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-gray-700 dark:text-gray-300 whitespace-nowrap">
                          <div>{formatNumberTrim(room.area)} ㎡</div>
                          <div className="text-[11px] text-gray-400">
                            {formatNumberTrim(room.areaSplit.ratioPercent)}%
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-gray-700 dark:text-gray-300 whitespace-nowrap">
                          <div>{room.occupants}</div>
                          <div className="text-[11px] text-gray-400">
                            {formatNumberTrim(room.headcountSplit.ratioPercent)}%
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono whitespace-nowrap">
                          <div className="font-semibold text-emerald-700 dark:text-emerald-300">
                            ¥{formatMoney(room.areaSplit.amount)}
                          </div>
                          <div className="text-[11px] text-gray-500 dark:text-gray-400">
                            ¥{formatMoney(room.areaSplit.pricePerSqm)}/㎡ ·{' '}
                            {room.areaSplit.perPerson !== null
                              ? `¥${formatMoney(room.areaSplit.perPerson)}/p`
                              : ui.notApplicable}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono whitespace-nowrap">
                          <div className="font-semibold text-blue-700 dark:text-blue-300">
                            ¥{formatMoney(room.headcountSplit.amount)}
                          </div>
                          <div className="text-[11px] text-gray-500 dark:text-gray-400">
                            ¥{formatMoney(room.headcountSplit.pricePerSqm)}/㎡ ·{' '}
                            {room.headcountSplit.perPerson !== null
                              ? `¥${formatMoney(room.headcountSplit.perPerson)}/p`
                              : ui.notApplicable}
                          </div>
                        </td>
                        <td className="py-3 pl-3 text-right font-mono whitespace-nowrap">
                          <div
                            className={`font-semibold ${
                              Math.abs(room.difference) < 0.005
                                ? 'text-gray-500 dark:text-gray-400'
                                : room.difference > 0
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-indigo-600 dark:text-indigo-400'
                            }`}
                          >
                            {formatSignedMoney(room.difference)}
                          </div>
                          <div className="text-[11px] text-gray-400">
                            {Math.abs(room.difference) < 0.005
                              ? ui.diffEqual
                              : room.difference > 0
                                ? ui.diffMoreArea
                                : ui.diffMoreHead}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-gray-200 dark:border-gray-700 font-semibold text-gray-900 dark:text-gray-100">
                      <td className="py-2.5 pr-3">{ui.rowTotal}</td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        {formatNumberTrim(outcome.data.totalArea)} ㎡
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        {outcome.data.totalOccupants}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-emerald-700 dark:text-emerald-300">
                        ¥{formatMoney(outcome.data.areaMethodTotal)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-blue-700 dark:text-blue-300">
                        ¥{formatMoney(outcome.data.headcountMethodTotal)}
                      </td>
                      <td className="py-2.5 pl-3 text-right font-mono text-gray-500 dark:text-gray-400">
                        ¥0.00
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </div>
        ) : (
          !hasAnyInput && (
            <div className="rounded-xl border border-dashed border-gray-300 dark:border-gray-700 p-8 text-center text-sm text-gray-500 dark:text-gray-400">
              {ui.emptyHint}
            </div>
          )
        )}

        {/* Disclaimer */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50 p-4 text-xs text-gray-500 dark:text-gray-400 flex items-start gap-2.5">
          <Info className="w-4 h-4 mt-0.5 flex-shrink-0 text-gray-400" />
          <span>{ui.disclaimer}</span>
        </div>
      </div>
    </ToolPage>
  )
}
