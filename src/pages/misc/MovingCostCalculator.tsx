import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  MAX_BOX_COUNT,
  MAX_CURRENCY,
  MAX_DISTANCE_KM,
  MAX_FLOOR,
  MAX_HOURS,
  MAX_INCLUDED_KM,
  MAX_LARGE_ITEMS,
  MAX_LEASE_MONTHS,
  MIN_FLOOR,
  MIN_LEASE_MONTHS,
  calculateMovingCosts,
  type MovingCostErrorCode,
  type MovingCostInput,
  type MovingCostResult,
  type MovingModeId,
  type PaybackModeSelection,
  type SeriesPoint,
} from '../../lib/movingCostCalculator'
import {
  AlertCircle,
  AlertTriangle,
  BarChart3,
  Building2,
  CheckCircle2,
  CheckSquare,
  Clock,
  Home,
  Info,
  Package,
  RotateCcw,
  Scale,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  Truck,
  Wallet,
} from 'lucide-react'

interface MovingPreset {
  id: string
  input: MovingCostInput
  label: Record<Language, string>
}

const DEFAULT_INPUT: MovingCostInput = {
  distanceKm: '10',
  boxCount: '15',
  largeItemCount: '1',
  needsDisassembly: false,
  originFloor: '4',
  originHasElevator: true,
  destFloor: '3',
  destHasElevator: true,

  diyRentalFee: '180',
  diyMealFee: '80',
  diyHours: '3',
  diyHourlyRate: '0',

  companyBasePrice: '300',
  companyIncludedKm: '10',
  companyExtraKmRate: '8',
  companyFloorFeeRate: '15',
  companyLargeItemRate: '60',
  companyDisassemblyFee: '120',

  platformBaseFreight: '88',
  platformIncludedKm: '5',
  platformExtraKmRate: '5',
  platformMovingBaseFee: '40',
  platformPerBoxFee: '4',
  platformLargeItemFee: '40',
  platformFloorFeeRate: '25',
  platformDisassemblyFee: '150',
  platformWaitingFee: '30',

  rentDiffMode: 'by_rents',
  oldMonthlyRent: '4000',
  newMonthlyRent: '3500',
  directMonthlyRentSavings: '500',
  newDeposit: '3500',
  agencyFee: '0',
  expectedLeaseMonths: '12',
  selectedModeForPayback: 'cheapest',
}

const PRESETS: MovingPreset[] = [
  {
    id: 'standard-platform-mid',
    input: DEFAULT_INPUT,
    label: {
      'zh-CN': '标准同城 (平台居中)',
      'en-US': 'Standard City (Platform Mid)',
      'ja-JP': '標準引越し (配送アプリ中間)',
    },
  },
  {
    id: 'light-diy-best',
    input: {
      ...DEFAULT_INPUT,
      distanceKm: '4',
      boxCount: '6',
      largeItemCount: '0',
      needsDisassembly: false,
      originFloor: '3',
      originHasElevator: true,
      destFloor: '2',
      destHasElevator: true,
      diyRentalFee: '100',
      diyMealFee: '40',
      diyHours: '2',
      platformWaitingFee: '20',
      oldMonthlyRent: '3200',
      newMonthlyRent: '2800',
      newDeposit: '2800',
    },
    label: {
      'zh-CN': '短途轻装 (自己搬最省)',
      'en-US': 'Short & Light (DIY Cheapest)',
      'ja-JP': '近距離・少荷物 (自力最安)',
    },
  },
  {
    id: 'small-walkup-company-wins',
    input: {
      ...DEFAULT_INPUT,
      distanceKm: '6',
      boxCount: '12',
      largeItemCount: '0',
      needsDisassembly: false,
      originFloor: '6',
      originHasElevator: false,
      destFloor: '5',
      destHasElevator: false,
      diyRentalFee: '180',
      diyMealFee: '220',
      diyHours: '5',
      companyBasePrice: '260',
      companyFloorFeeRate: '15',
      platformFloorFeeRate: '25',
      platformWaitingFee: '50',
    },
    label: {
      'zh-CN': '小件无电梯 (公司反超)',
      'en-US': 'Small Walk-Up (Company Wins)',
      'ja-JP': '小口階段 (業者逆転)',
    },
  },
  {
    id: 'heavy-no-elevator-company',
    input: {
      ...DEFAULT_INPUT,
      distanceKm: '15',
      boxCount: '25',
      largeItemCount: '4',
      needsDisassembly: true,
      originFloor: '5',
      originHasElevator: false,
      destFloor: '4',
      destHasElevator: false,
      diyRentalFee: '300',
      diyMealFee: '240',
      diyHours: '7',
      platformWaitingFee: '60',
    },
    label: {
      'zh-CN': '大件多无电梯 (请公司更稳)',
      'en-US': 'Heavy & Walk-Up (Company Safer)',
      'ja-JP': '大型家具・階段 (業者推奨)',
    },
  },
  {
    id: 'fast-rent-payback',
    input: {
      ...DEFAULT_INPUT,
      distanceKm: '8',
      boxCount: '10',
      largeItemCount: '0',
      diyRentalFee: '160',
      diyMealFee: '60',
      oldMonthlyRent: '4800',
      newMonthlyRent: '3600',
      newDeposit: '3600',
      agencyFee: '0',
      expectedLeaseMonths: '12',
    },
    label: {
      'zh-CN': '房租大降 (快速回本)',
      'en-US': 'Big Rent Drop (Fast Payback)',
      'ja-JP': '家賃大幅減 (早期回収)',
    },
  },
  {
    id: 'slow-payback-not-advised',
    input: {
      ...DEFAULT_INPUT,
      distanceKm: '12',
      boxCount: '20',
      largeItemCount: '2',
      diyRentalFee: '260',
      diyMealFee: '180',
      oldMonthlyRent: '3200',
      newMonthlyRent: '3000',
      newDeposit: '3000',
      agencyFee: '1500',
      expectedLeaseMonths: '6',
      selectedModeForPayback: 'company',
    },
    label: {
      'zh-CN': '回本超租期 (不建议搬)',
      'en-US': 'Payback > Lease (Skip Move)',
      'ja-JP': '回収期間超過 (非推奨)',
    },
  },
]

const EMPTY_INPUT: MovingCostInput = {
  distanceKm: '',
  boxCount: '',
  largeItemCount: '',
  needsDisassembly: false,
  originFloor: '',
  originHasElevator: true,
  destFloor: '',
  destHasElevator: true,
  diyRentalFee: '',
  diyMealFee: '',
  diyHours: '',
  diyHourlyRate: '0',
  companyBasePrice: '',
  companyIncludedKm: '10',
  companyExtraKmRate: '0',
  companyFloorFeeRate: '0',
  companyLargeItemRate: '0',
  companyDisassemblyFee: '0',
  platformBaseFreight: '',
  platformIncludedKm: '5',
  platformExtraKmRate: '0',
  platformMovingBaseFee: '0',
  platformPerBoxFee: '0',
  platformLargeItemFee: '0',
  platformFloorFeeRate: '0',
  platformDisassemblyFee: '0',
  platformWaitingFee: '0',
  rentDiffMode: 'by_rents',
  oldMonthlyRent: '',
  newMonthlyRent: '',
  directMonthlyRentSavings: '',
  newDeposit: '0',
  agencyFee: '0',
  expectedLeaseMonths: '12',
  selectedModeForPayback: 'cheapest',
}

interface ChecklistTip {
  id: string
  title: string
  detail: string
  savingHint: string
}

interface UiCopy {
  presetsTitle: string
  resetBtn: string
  clearBtn: string
  copyResult: string
  yuanUnit: string
  kmUnit: string
  boxUnit: string
  itemUnit: string
  floorUnit: string
  hoursUnit: string
  monthsUnit: string

  conditionsTitle: string
  distanceLabel: string
  boxCountLabel: string
  largeItemLabel: string
  disassemblyLabel: string
  originFloorLabel: string
  destFloorLabel: string
  hasElevatorLabel: string
  noElevatorLabel: string
  walkupSummary: (originStairs: number, destStairs: number, total: number) => string

  modeNames: Record<MovingModeId, string>
  diyCardTitle: string
  diyRentalLabel: string
  diyMealLabel: string
  diyHoursLabel: string
  diyHourlyRateLabel: string
  diyHourlyRateHint: string

  companyCardTitle: string
  companyBaseLabel: string
  companyIncludedKmLabel: string
  companyExtraKmRateLabel: string
  companyFloorRateLabel: string
  companyLargeRateLabel: string
  companyDisasmLabel: string

  platformCardTitle: string
  platformBaseFreightLabel: string
  platformIncludedKmLabel: string
  platformExtraKmRateLabel: string
  platformMovingBaseLabel: string
  platformPerBoxLabel: string
  platformLargeFeeLabel: string
  platformFloorRateLabel: string
  platformDisasmLabel: string
  platformWaitingLabel: string

  rentCardTitle: string
  rentModeByRents: string
  rentModeDirectDiff: string
  oldRentLabel: string
  newRentLabel: string
  directRentSavingsLabel: string
  directRentSavingsHint: string
  depositLabel: string
  agencyFeeLabel: string
  leaseMonthsLabel: string
  paybackModeLabel: string
  paybackModeCheapest: string

  validationTitle: string
  errors: Record<MovingCostErrorCode, string>

  badgeCheapest: string
  badgeMiddle: string
  badgeExpensive: string
  badgeRecommendedSafe: string

  conclusionTitle: string
  conclusionCheapestLine: (mode: string, cost: string, saveSecond: string) => string
  conclusionTieLine: (modes: string, cost: string) => string
  conclusionAdviceLightDiy: string
  conclusionAdviceHeavyCompany: string
  conclusionAdviceRentFast: (months: string, leaseMonths: number, netSavings: string) => string
  conclusionAdviceRentSlow: (months: string, leaseMonths: number) => string
  conclusionAdviceRentNoSavings: (diff: string) => string
  conclusionRefOnly: string

  subtotalLabel: string
  diyCashLabel: string
  diyTimeCostLabel: string
  diyHoursDisplay: (h: string) => string
  companyExtraKmLine: (km: string, fee: string) => string
  companyFloorLine: (floors: number, fee: string) => string
  companyLargeLine: (items: number, fee: string) => string
  companyDisasmLine: string
  platformFreightLine: (base: string, extra: string) => string
  platformMovingLine: (base: string, boxFee: string, floorFee: string, largeFee: string) => string
  platformWaitingLine: string

  paybackTitle: string
  kpiOneTimeOutlay: string
  kpiOneTimeOutlaySub: string
  kpiSunkCost: string
  kpiSunkCostSub: string
  kpiMonthlyRentDiff: string
  kpiPaybackSunk: string
  kpiPaybackWithDeposit: string
  kpiNetLeaseResult: string
  paybackImpossible: string
  paybackMonthsValue: (m: string) => string
  paybackVerdictWorth: string
  paybackVerdictCashflowWarn: string
  paybackVerdictNotWorth: string
  paybackVerdictNoSavings: string

  breakevenTitle: string
  breakevenTabBoxes: string
  breakevenTabDistance: string
  breakevenBoxCrossoverCompany: (threshold: number) => string
  breakevenBoxCrossoverDiy: (threshold: number) => string
  breakevenBoxNoCrossover: string
  breakevenDiyWarn: (limit: number) => string
  breakevenDistCrossover: (km: string, beforeMode: string, afterMode: string) => string
  breakevenDistNoCrossover: string
  chartXBoxes: string
  chartXDistance: string
  tableBoxesHeader: string
  tableDistHeader: string

  checklistTitle: string
  checklistProgress: (done: number, total: number) => string
  checklistItems: ChecklistTip[]

  disclaimerTitle: string
  disclaimerBullets: string[]

  copySummary: {
    header: string
    conditions: (km: string, boxes: number, large: number, stairs: number) => string
    modeLine: (name: string, cost: string, extra?: string) => string
    winnerLine: string
    outlayLine: (outlay: string, sunk: string) => string
    paybackLine: (monthlySave: string, months: string, lease: number) => string
    paybackImpossibleLine: (monthlySave: string) => string
    note: string
  }
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    presetsTitle: '常见搬家场景预设',
    resetBtn: '恢复默认',
    clearBtn: '清空',
    copyResult: '复制对比报告',
    yuanUnit: '元',
    kmUnit: 'km',
    boxUnit: '箱',
    itemUnit: '件',
    floorUnit: '层',
    hoursUnit: '小时',
    monthsUnit: '个月',

    conditionsTitle: '搬家基础条件与物品量',
    distanceLabel: '搬家距离（公里）',
    boxCountLabel: '普通纸箱 / 收纳箱数量',
    largeItemLabel: '大件家具 / 家电数量',
    disassemblyLabel: '需要家具拆装（床/衣柜等）',
    originFloorLabel: '搬出楼层',
    destFloorLabel: '搬入楼层',
    hasElevatorLabel: '有电梯',
    noElevatorLabel: '无电梯（走楼梯）',
    walkupSummary: (originStairs, destStairs, total) =>
      `无电梯计费爬楼层数：搬出 ${originStairs} 层 + 搬入 ${destStairs} 层 = 共 ${total} 层`,

    modeNames: {
      diy: '自己搬（DIY）',
      company: '请搬家公司',
      platform: '平台下单（货拉拉式）',
    },
    diyCardTitle: '方案一：自己搬报价',
    diyRentalLabel: '租车费（元）',
    diyMealLabel: '人工餐费 / 杂费（元）',
    diyHoursLabel: '预计耗时（小时）',
    diyHourlyRateLabel: '时间折算时薪（元/小时，可选）',
    diyHourlyRateHint: '填 0 表示仅对比现金支出；若填时薪则把耗时机会成本计入总对比。',

    companyCardTitle: '方案二：搬家公司报价',
    companyBaseLabel: '起步价（元）',
    companyIncludedKmLabel: '起步价含公里数（km）',
    companyExtraKmRateLabel: '超公里费单价（元/km）',
    companyFloorRateLabel: '楼层费单价（元/无电梯层）',
    companyLargeRateLabel: '大件费单价（元/件）',
    companyDisasmLabel: '拆装费（需拆装时计入，元）',

    platformCardTitle: '方案三：货拉拉式平台下单',
    platformBaseFreightLabel: '基础运费（元）',
    platformIncludedKmLabel: '运费含公里数（km）',
    platformExtraKmRateLabel: '超里程单价（元/km）',
    platformMovingBaseLabel: '基础搬运费（元）',
    platformPerBoxLabel: '按箱加收搬运费（元/箱）',
    platformLargeFeeLabel: '大件搬运费（元/件）',
    platformFloorRateLabel: '无电梯楼层加收（元/层）',
    platformDisasmLabel: '平台拆装费（元）',
    platformWaitingLabel: '等候费（元）',

    rentCardTitle: '新旧房租差额与押金中介费',
    rentModeByRents: '输入新旧月租',
    rentModeDirectDiff: '直接输入月租差额',
    oldRentLabel: '旧房月租（元/月）',
    newRentLabel: '新房月租（元/月）',
    directRentSavingsLabel: '每月省下房租（元/月，负数表示涨租）',
    directRentSavingsHint: '正数表示新房更便宜（可逐步回本），0 或负数表示未省房租。',
    depositLabel: '新房押金（元，可退但占现金流）',
    agencyFeeLabel: '中介费 / 换租违约金（元，沉没成本）',
    leaseMonthsLabel: '预期新房租期（月）',
    paybackModeLabel: '回本测算采用的搬家方案',
    paybackModeCheapest: '自动按最省钱方案',

    validationTitle: '请检查以下输入项',
    errors: {
      empty_distance: '请填写搬家距离。',
      invalid_distance: '搬家距离必须是有效数字。',
      distance_out_of_range: `搬家距离需大于 0 且不超过 ${MAX_DISTANCE_KM} 公里。`,
      empty_boxes: '请填写箱数（0 表示无箱子）。',
      invalid_boxes: '箱数必须是整数。',
      boxes_out_of_range: `箱数应在 0 到 ${MAX_BOX_COUNT} 之间。`,
      empty_large_items: '请填写大件数量（0 表示无大件）。',
      invalid_large_items: '大件数量必须是整数。',
      large_items_out_of_range: `大件数量应在 0 到 ${MAX_LARGE_ITEMS} 之间。`,
      empty_origin_floor: '请填写搬出楼层。',
      invalid_origin_floor: '搬出楼层必须是整数。',
      origin_floor_out_of_range: `搬出楼层应在 ${MIN_FLOOR} 到 ${MAX_FLOOR} 之间。`,
      empty_dest_floor: '请填写搬入楼层。',
      invalid_dest_floor: '搬入楼层必须是整数。',
      dest_floor_out_of_range: `搬入楼层应在 ${MIN_FLOOR} 到 ${MAX_FLOOR} 之间。`,
      invalid_diy_rental: '自己搬租车费必须是有效数字。',
      diy_rental_out_of_range: `自己搬租车费应在 0 到 ${MAX_CURRENCY.toLocaleString('zh-CN')} 之间。`,
      invalid_diy_meal: '人工餐费必须是有效数字。',
      diy_meal_out_of_range: `人工餐费应在 0 到 ${MAX_CURRENCY.toLocaleString('zh-CN')} 之间。`,
      empty_diy_hours: '请填写自己搬预计耗时。',
      invalid_diy_hours: '预计耗时必须是有效数字。',
      diy_hours_out_of_range: `预计耗时需大于 0 且不超过 ${MAX_HOURS} 小时。`,
      invalid_diy_hourly_rate: '时间折算时薪必须是有效数字。',
      diy_hourly_rate_out_of_range: `时间折算时薪应在 0 到 ${MAX_CURRENCY.toLocaleString('zh-CN')} 之间。`,
      invalid_company_base: '搬家公司起步价必须是有效数字。',
      company_base_out_of_range: `搬家公司起步价应在 0 到 ${MAX_CURRENCY.toLocaleString('zh-CN')} 之间。`,
      invalid_company_included_km: '起步含公里数必须是有效数字。',
      company_included_km_out_of_range: `起步含公里数应在 0 到 ${MAX_INCLUDED_KM} 之间。`,
      invalid_company_extra_km_rate: '搬家公司超公里费单价必须是有效数字。',
      company_extra_km_rate_out_of_range: '超公里费单价数值超出合理范围。',
      invalid_company_floor_rate: '搬家公司楼层费单价必须是有效数字。',
      company_floor_rate_out_of_range: '搬家公司楼层费单价超出合理范围。',
      invalid_company_large_rate: '搬家公司大件费单价必须是有效数字。',
      company_large_rate_out_of_range: '搬家公司大件费单价超出合理范围。',
      invalid_company_disassembly: '搬家公司拆装费必须是有效数字。',
      company_disassembly_out_of_range: '搬家公司拆装费超出合理范围。',
      invalid_platform_base_freight: '平台基础运费必须是有效数字。',
      platform_base_freight_out_of_range: '平台基础运费超出合理范围。',
      invalid_platform_included_km: '平台含公里数必须是有效数字。',
      platform_included_km_out_of_range: `平台含公里数应在 0 到 ${MAX_INCLUDED_KM} 之间。`,
      invalid_platform_extra_km_rate: '平台超里程单价必须是有效数字。',
      platform_extra_km_rate_out_of_range: '平台超里程单价超出合理范围。',
      invalid_platform_moving_base: '平台基础搬运费必须是有效数字。',
      platform_moving_base_out_of_range: '平台基础搬运费超出合理范围。',
      invalid_platform_per_box: '平台按箱搬运费必须是有效数字。',
      platform_per_box_out_of_range: '平台按箱搬运费超出合理范围。',
      invalid_platform_large_fee: '平台大件搬运费必须是有效数字。',
      platform_large_fee_out_of_range: '平台大件搬运费超出合理范围。',
      invalid_platform_floor_rate: '平台楼层搬运费必须是有效数字。',
      platform_floor_rate_out_of_range: '平台楼层搬运费超出合理范围。',
      invalid_platform_disassembly: '平台拆装费必须是有效数字。',
      platform_disassembly_out_of_range: '平台拆装费超出合理范围。',
      invalid_platform_waiting: '平台等候费必须是有效数字。',
      platform_waiting_out_of_range: '平台等候费超出合理范围。',
      empty_old_rent: '请填写旧房月租。',
      invalid_old_rent: '旧房月租必须是有效数字。',
      old_rent_out_of_range: '旧房月租超出合理范围。',
      empty_new_rent: '请填写新房月租。',
      invalid_new_rent: '新房月租必须是有效数字。',
      new_rent_out_of_range: '新房月租超出合理范围。',
      empty_direct_rent_diff: '请填写每月房租差额。',
      invalid_direct_rent_diff: '每月房租差额必须是有效数字。',
      direct_rent_diff_out_of_range: '每月房租差额超出合理范围。',
      invalid_deposit: '新房押金必须是有效数字。',
      deposit_out_of_range: '新房押金超出合理范围。',
      invalid_agency_fee: '中介费必须是有效数字。',
      agency_fee_out_of_range: '中介费超出合理范围。',
      empty_lease_months: '请填写预期租期月数。',
      invalid_lease_months: '预期租期月数必须是整数。',
      lease_months_out_of_range: `预期租期应在 ${MIN_LEASE_MONTHS} 到 ${MAX_LEASE_MONTHS} 个月之间。`,
    },

    badgeCheapest: '最划算',
    badgeMiddle: '居中',
    badgeExpensive: '最高',
    badgeRecommendedSafe: '稳妥推荐',

    conclusionTitle: '综合测算结论与决策建议',
    conclusionCheapestLine: (mode, cost, saveSecond) =>
      `成本最低方案：${mode}（¥${cost}），比第二名省 ¥${saveSecond}。`,
    conclusionTieLine: (modes, cost) =>
      `以下方案成本并列最低：${modes}（均为 ¥${cost}）。`,
    conclusionAdviceLightDiy: '物品少、距离近且基本有电梯时，自己搬最划算，省下服务溢价。',
    conclusionAdviceHeavyCompany:
      '大件家具较多、需要拆装或无电梯楼层较高时，请正规搬家公司更稳妥省心（含专业搬运、防磕碰与包干楼层计价）。',
    conclusionAdviceRentFast: (months, leaseMonths, netSavings) =>
      `房租差额约 ${months} 个月即可收回搬家沉没成本，远低于 ${leaseMonths} 个月租期，租期内预计净省 ¥${netSavings}，适合搬家。`,
    conclusionAdviceRentSlow: (months, leaseMonths) =>
      `房租差额需 ${months} 个月才能回本，已超过预期租期（${leaseMonths} 个月），单纯为省房租不建议折腾搬家。`,
    conclusionAdviceRentNoSavings: (diff) =>
      `新房月租未比旧房便宜（月差额 ¥${diff}），无法靠房租差额回本，若仅为省钱不建议搬家；如为改善通勤/居住品质则另行权衡。`,
    conclusionRefOnly: '注：所有计算结果及建议仅供参考，实际报价请以各搬家公司、货运平台实时下单页及租赁合同为准。',

    subtotalLabel: '总成本',
    diyCashLabel: '纯现金支出（租车+餐费）',
    diyTimeCostLabel: '时间折算成本',
    diyHoursDisplay: h => `预计耗时 ${h} 小时`,
    companyExtraKmLine: (km, fee) => `超公里费（超出 ${km} km）: ¥${fee}`,
    companyFloorLine: (floors, fee) => `楼层费（${floors} 无电梯层）: ¥${fee}`,
    companyLargeLine: (items, fee) => `大件费（${items} 件）: ¥${fee}`,
    companyDisasmLine: '拆装费',
    platformFreightLine: (base, extra) => `运费（基础 ¥${base} + 超里程 ¥${extra}）`,
    platformMovingLine: (base, boxFee, floorFee, largeFee) =>
      `搬运费（起步 ¥${base} + 箱子 ¥${boxFee} + 楼层 ¥${floorFee} + 大件 ¥${largeFee}）`,
    platformWaitingLine: '等候费',

    paybackTitle: '搬家一次性总支出与房租差额回本周期',
    kpiOneTimeOutlay: '搬家一次性总支出',
    kpiOneTimeOutlaySub: '搬家费 + 新房押金 + 中介费（含可退押金现金占用）',
    kpiSunkCost: '净沉没支出（不含押金）',
    kpiSunkCostSub: '搬家费 + 中介费（实际无法退回的成本）',
    kpiMonthlyRentDiff: '每月房租差额（省/月）',
    kpiPaybackSunk: '沉没成本回本周期',
    kpiPaybackWithDeposit: '含押金现金流回本周期',
    kpiNetLeaseResult: '预期租期内净收益',
    paybackImpossible: '无法靠房租回本',
    paybackMonthsValue: m => `${m} 个月`,
    paybackVerdictWorth: '回本快于租期，换租在经济上划算',
    paybackVerdictCashflowWarn: '沉没成本可回本，但前期垫付押金较多，回笼现金流慢于租期',
    paybackVerdictNotWorth: '回本周期超过预期租期，不建议仅为省房租搬家',
    paybackVerdictNoSavings: '新房房租不低于旧房，无房租节省收益',

    breakevenTitle: '按物品量 / 距离变化的方案优劣临界点',
    breakevenTabBoxes: '按箱数变化（物品量）',
    breakevenTabDistance: '按搬家距离变化（km）',
    breakevenBoxCrossoverCompany: threshold =>
      `物品量临界点：当箱数达到 ${threshold} 箱及以上时，平台按箱累加的搬运费将超过搬家公司起步价，搬家公司反超平台下单！`,
    breakevenBoxCrossoverDiy: threshold =>
      `自己搬 vs 平台临界点：约 ${threshold} 箱起，平台搬运费将高于自己搬现金支出。`,
    breakevenBoxNoCrossover: '在当前单价下，0–500 箱区间内平台与搬家公司未出现费用交叉拐点。',
    breakevenDiyWarn: limit =>
      `提示：超过 ${limit} 箱时单靠自己搬往往需要跑多趟或增派人手，实际隐性成本会明显上升。`,
    breakevenDistCrossover: (km, beforeMode, afterMode) =>
      `距离 ${km} km 临界点：小于 ${km} km 时 ${beforeMode} 更便宜，超过 ${km} km 后 ${afterMode} 反超。`,
    breakevenDistNoCrossover: '在 0–100 km 常见同城距离内，各方案成本排名保持一致（未发生交叉）。',
    chartXBoxes: '箱数 (箱)',
    chartXDistance: '距离 (km)',
    tableBoxesHeader: '箱数',
    tableDistHeader: '距离',

    checklistTitle: '搬家 Checklist 省钱提示',
    checklistProgress: (done, total) => `已勾选 ${done} / ${total} 项`,
    checklistItems: [
      {
        id: 'off-peak',
        title: '错峰预约搬家时段',
        detail: '避开周六日与月底/月初租房到期高峰，选择工作日白天搬家。',
        savingHint: '通常可省 10%–20% 运费/人工加价',
      },
      {
        id: 'pre-pack',
        title: '提前完成打包封箱与贴标',
        detail: '司机/师傅到达前全部装箱封口并集中放到门口，避免现场打包产生计时等候费。',
        savingHint: '可省 30–100 元等候费',
      },
      {
        id: 'declutter',
        title: '搬前断舍离、闲鱼出清低频物品',
        detail: '卖掉或送走不常用的重物与纸箱，直接减少箱数和车型升级概率。',
        savingHint: '每少 5 箱可省 20–50 元并回血现金',
      },
      {
        id: 'self-disasm',
        title: '简单家具提前自助拆装',
        detail: '宜家书桌、简易衣架等提前用内六角扳手拆好包好，只把复杂大件留给师傅。',
        savingHint: '可省 80–150 元拆装费',
      },
      {
        id: 'deposit-check',
        title: '旧房退租留证与水电燃气结清',
        detail: '退房前拍照录像、核对家电与押金扣款明细，避免无故被扣押金。',
        savingHint: '守住数千元押金退还',
      },
      {
        id: 'access-check',
        title: '提前核实货车限高、电梯与物业时段',
        detail: '确认新旧小区地库限高、可否进货车及电梯预约，防止额外长距离平推费。',
        savingHint: '避免 50–200 元二次进场/平推费',
      },
    ],

    disclaimerTitle: '口径说明与免责声明',
    disclaimerBullets: [
      '无电梯楼层费按「搬出楼层 - 1 + 搬入楼层 - 1」计算实际爬楼层数（1 楼不计爬楼）。',
      '搬家公司与平台下单的实际收费常受高峰溢价、超长平推距离（车停不到楼下）、电梯大小及特殊贵重物品影响。',
      '本工具所有测算结果与省钱建议仅供参考，请以实际下单前与服务商确认的书面/平台报价为准。',
    ],

    copySummary: {
      header: '搬家成本对比与回本报告',
      conditions: (km, boxes, large, stairs) =>
        `搬家条件：${km} km | ${boxes} 箱 | ${large} 件大件 | 无电梯共 ${stairs} 层`,
      modeLine: (name, cost, extra) =>
        extra ? `${name}：¥${cost}（${extra}）` : `${name}：¥${cost}`,
      winnerLine: '最省钱方案',
      outlayLine: (outlay, sunk) =>
        `一次性总支出（含押金中介费）：¥${outlay} | 净沉没成本：¥${sunk}`,
      paybackLine: (monthlySave, months, lease) =>
        `月省房租 ¥${monthlySave}，沉没成本约 ${months} 个月回本（预期租期 ${lease} 个月）`,
      paybackImpossibleLine: monthlySave =>
        `月房租差额 ¥${monthlySave}，无法通过房租差额回本`,
      note: '注：结果仅供参考，请以实际搬家报价与租房合同为准。',
    },
  },
  'en-US': {
    presetsTitle: 'Common Moving Scenarios',
    resetBtn: 'Reset',
    clearBtn: 'Clear',
    copyResult: 'Copy Report',
    yuanUnit: '¥',
    kmUnit: 'km',
    boxUnit: 'boxes',
    itemUnit: 'items',
    floorUnit: 'fl',
    hoursUnit: 'hrs',
    monthsUnit: 'mos',

    conditionsTitle: 'Move Distance, Volume & Floors',
    distanceLabel: 'Moving Distance (km)',
    boxCountLabel: 'Standard Boxes / Bins',
    largeItemLabel: 'Large Furniture / Appliances',
    disassemblyLabel: 'Needs Furniture Disassembly',
    originFloorLabel: 'Origin Floor',
    destFloorLabel: 'Destination Floor',
    hasElevatorLabel: 'Elevator',
    noElevatorLabel: 'Walk-Up (No Elevator)',
    walkupSummary: (originStairs, destStairs, total) =>
      `Billable walk-up flights: Origin ${originStairs} + Dest ${destStairs} = ${total} flights`,

    modeNames: {
      diy: 'DIY Move',
      company: 'Moving Company',
      platform: 'On-Demand Truck Platform',
    },
    diyCardTitle: 'Option 1: DIY Quote',
    diyRentalLabel: 'Van / Truck Rental (¥)',
    diyMealLabel: 'Helper Meals & Supplies (¥)',
    diyHoursLabel: 'Estimated Time (hours)',
    diyHourlyRateLabel: 'Time Value Rate (¥/hr, optional)',
    diyHourlyRateHint: 'Set 0 to compare pure cash cost; enter >0 to include time opportunity cost.',

    companyCardTitle: 'Option 2: Moving Company Quote',
    companyBaseLabel: 'Base Fee (¥)',
    companyIncludedKmLabel: 'Included Distance (km)',
    companyExtraKmRateLabel: 'Extra Distance Rate (¥/km)',
    companyFloorRateLabel: 'Walk-Up Floor Fee (¥/flight)',
    companyLargeRateLabel: 'Large Item Fee (¥/item)',
    companyDisasmLabel: 'Disassembly Fee (¥, if checked)',

    platformCardTitle: 'Option 3: On-Demand Platform (e.g., Lalamove)',
    platformBaseFreightLabel: 'Base Freight (¥)',
    platformIncludedKmLabel: 'Included Distance (km)',
    platformExtraKmRateLabel: 'Extra Distance Rate (¥/km)',
    platformMovingBaseLabel: 'Base Carrying Fee (¥)',
    platformPerBoxLabel: 'Per-Box Carrying Fee (¥/box)',
    platformLargeFeeLabel: 'Large Item Carrying Fee (¥/item)',
    platformFloorRateLabel: 'Walk-Up Carrying Fee (¥/flight)',
    platformDisasmLabel: 'Platform Disassembly Fee (¥)',
    platformWaitingLabel: 'Waiting Fee (¥)',

    rentCardTitle: 'Rent Difference, Deposit & Agency Fee',
    rentModeByRents: 'Enter Old & New Rent',
    rentModeDirectDiff: 'Enter Monthly Savings Directly',
    oldRentLabel: 'Old Monthly Rent (¥/mo)',
    newRentLabel: 'New Monthly Rent (¥/mo)',
    directRentSavingsLabel: 'Monthly Rent Savings (¥/mo, negative = higher rent)',
    directRentSavingsHint: 'Positive means lower new rent; 0 or negative means no rent savings.',
    depositLabel: 'New Security Deposit (¥, refundable)',
    agencyFeeLabel: 'Agency / Break-Lease Fee (¥, sunk)',
    leaseMonthsLabel: 'Expected Lease Term (months)',
    paybackModeLabel: 'Moving Option Used for Payback',
    paybackModeCheapest: 'Auto-Use Cheapest Option',

    validationTitle: 'Please check the following inputs',
    errors: {
      empty_distance: 'Please enter the moving distance.',
      invalid_distance: 'Moving distance must be a valid number.',
      distance_out_of_range: `Moving distance must be > 0 and <= ${MAX_DISTANCE_KM} km.`,
      empty_boxes: 'Please enter the box count (0 allowed).',
      invalid_boxes: 'Box count must be an integer.',
      boxes_out_of_range: `Box count must be between 0 and ${MAX_BOX_COUNT}.`,
      empty_large_items: 'Please enter large item count (0 allowed).',
      invalid_large_items: 'Large item count must be an integer.',
      large_items_out_of_range: `Large item count must be between 0 and ${MAX_LARGE_ITEMS}.`,
      empty_origin_floor: 'Please enter the origin floor.',
      invalid_origin_floor: 'Origin floor must be an integer.',
      origin_floor_out_of_range: `Origin floor must be between ${MIN_FLOOR} and ${MAX_FLOOR}.`,
      empty_dest_floor: 'Please enter the destination floor.',
      invalid_dest_floor: 'Destination floor must be an integer.',
      dest_floor_out_of_range: `Destination floor must be between ${MIN_FLOOR} and ${MAX_FLOOR}.`,
      invalid_diy_rental: 'DIY rental fee must be a valid number.',
      diy_rental_out_of_range: `DIY rental fee must be between 0 and ${MAX_CURRENCY.toLocaleString('en-US')}.`,
      invalid_diy_meal: 'DIY meal/supplies cost must be a valid number.',
      diy_meal_out_of_range: 'DIY meal/supplies cost is out of range.',
      empty_diy_hours: 'Please enter estimated DIY hours.',
      invalid_diy_hours: 'DIY hours must be a valid number.',
      diy_hours_out_of_range: `DIY hours must be > 0 and <= ${MAX_HOURS}.`,
      invalid_diy_hourly_rate: 'Time value rate must be a valid number.',
      diy_hourly_rate_out_of_range: 'Time value rate is out of range.',
      invalid_company_base: 'Company base fee must be a valid number.',
      company_base_out_of_range: 'Company base fee is out of range.',
      invalid_company_included_km: 'Company included km must be a valid number.',
      company_included_km_out_of_range: `Included km must be between 0 and ${MAX_INCLUDED_KM}.`,
      invalid_company_extra_km_rate: 'Company extra km rate must be a valid number.',
      company_extra_km_rate_out_of_range: 'Company extra km rate is out of range.',
      invalid_company_floor_rate: 'Company floor fee rate must be a valid number.',
      company_floor_rate_out_of_range: 'Company floor fee rate is out of range.',
      invalid_company_large_rate: 'Company large item rate must be a valid number.',
      company_large_rate_out_of_range: 'Company large item rate is out of range.',
      invalid_company_disassembly: 'Company disassembly fee must be a valid number.',
      company_disassembly_out_of_range: 'Company disassembly fee is out of range.',
      invalid_platform_base_freight: 'Platform base freight must be a valid number.',
      platform_base_freight_out_of_range: 'Platform base freight is out of range.',
      invalid_platform_included_km: 'Platform included km must be a valid number.',
      platform_included_km_out_of_range: `Included km must be between 0 and ${MAX_INCLUDED_KM}.`,
      invalid_platform_extra_km_rate: 'Platform extra km rate must be a valid number.',
      platform_extra_km_rate_out_of_range: 'Platform extra km rate is out of range.',
      invalid_platform_moving_base: 'Platform base carrying fee must be a valid number.',
      platform_moving_base_out_of_range: 'Platform base carrying fee is out of range.',
      invalid_platform_per_box: 'Platform per-box fee must be a valid number.',
      platform_per_box_out_of_range: 'Platform per-box fee is out of range.',
      invalid_platform_large_fee: 'Platform large item fee must be a valid number.',
      platform_large_fee_out_of_range: 'Platform large item fee is out of range.',
      invalid_platform_floor_rate: 'Platform floor fee rate must be a valid number.',
      platform_floor_rate_out_of_range: 'Platform floor fee rate is out of range.',
      invalid_platform_disassembly: 'Platform disassembly fee must be a valid number.',
      platform_disassembly_out_of_range: 'Platform disassembly fee is out of range.',
      invalid_platform_waiting: 'Platform waiting fee must be a valid number.',
      platform_waiting_out_of_range: 'Platform waiting fee is out of range.',
      empty_old_rent: 'Please enter old monthly rent.',
      invalid_old_rent: 'Old monthly rent must be a valid number.',
      old_rent_out_of_range: 'Old monthly rent is out of range.',
      empty_new_rent: 'Please enter new monthly rent.',
      invalid_new_rent: 'New monthly rent must be a valid number.',
      new_rent_out_of_range: 'New monthly rent is out of range.',
      empty_direct_rent_diff: 'Please enter monthly rent savings.',
      invalid_direct_rent_diff: 'Monthly rent savings must be a valid number.',
      direct_rent_diff_out_of_range: 'Monthly rent savings is out of range.',
      invalid_deposit: 'New deposit must be a valid number.',
      deposit_out_of_range: 'New deposit is out of range.',
      invalid_agency_fee: 'Agency fee must be a valid number.',
      agency_fee_out_of_range: 'Agency fee is out of range.',
      empty_lease_months: 'Please enter expected lease term.',
      invalid_lease_months: 'Lease term must be an integer.',
      lease_months_out_of_range: `Lease term must be between ${MIN_LEASE_MONTHS} and ${MAX_LEASE_MONTHS} months.`,
    },

    badgeCheapest: 'Cheapest',
    badgeMiddle: 'Mid-Range',
    badgeExpensive: 'Highest',
    badgeRecommendedSafe: 'Safer Pick',

    conclusionTitle: 'Decision Summary & Recommendations',
    conclusionCheapestLine: (mode, cost, saveSecond) =>
      `Cheapest Option: ${mode} (¥${cost}), saving ¥${saveSecond} vs. the runner-up.`,
    conclusionTieLine: (modes, cost) =>
      `Tied Lowest Cost: ${modes} (both ¥${cost}).`,
    conclusionAdviceLightDiy:
      'With few boxes, short distance, and elevator access, moving yourself (DIY) gives the best value.',
    conclusionAdviceHeavyCompany:
      'With multiple large items, disassembly, or high walk-up floors, hiring a professional moving company is safer and more reliable.',
    conclusionAdviceRentFast: (months, leaseMonths, netSavings) =>
      `Rent savings recover sunk moving costs in ~${months} months (well within your ${leaseMonths}-month lease), saving ¥${netSavings} net over the term.`,
    conclusionAdviceRentSlow: (months, leaseMonths) =>
      `Payback takes ${months} months—longer than your ${leaseMonths}-month lease. Moving solely to save on rent is not recommended.`,
    conclusionAdviceRentNoSavings: diff =>
      `New rent is not lower than old rent (monthly diff ¥${diff}), so rent difference will not pay back moving costs.`,
    conclusionRefOnly:
      'Note: All figures and suggestions are estimates for reference only; verify actual quotes and lease contracts.',

    subtotalLabel: 'Total Cost',
    diyCashLabel: 'Cash Outlay (Rental + Meals)',
    diyTimeCostLabel: 'Time Value Cost',
    diyHoursDisplay: h => `Est. ${h} hrs`,
    companyExtraKmLine: (km, fee) => `Extra distance (> ${km} km): ¥${fee}`,
    companyFloorLine: (floors, fee) => `Walk-up fee (${floors} flights): ¥${fee}`,
    companyLargeLine: (items, fee) => `Large items (${items}): ¥${fee}`,
    companyDisasmLine: 'Disassembly',
    platformFreightLine: (base, extra) => `Freight (Base ¥${base} + Extra km ¥${extra})`,
    platformMovingLine: (base, boxFee, floorFee, largeFee) =>
      `Carrying (Base ¥${base} + Boxes ¥${boxFee} + Stairs ¥${floorFee} + Large ¥${largeFee})`,
    platformWaitingLine: 'Waiting fee',

    paybackTitle: 'Upfront Outlay & Rent Payback Period',
    kpiOneTimeOutlay: 'One-Time Total Outlay',
    kpiOneTimeOutlaySub: 'Moving + New Deposit + Agency Fee (incl. refundable deposit)',
    kpiSunkCost: 'Net Sunk Cost (Excl. Deposit)',
    kpiSunkCostSub: 'Moving Fee + Agency Fee (non-recoverable cost)',
    kpiMonthlyRentDiff: 'Monthly Rent Savings',
    kpiPaybackSunk: 'Payback (Sunk Cost)',
    kpiPaybackWithDeposit: 'Cashflow Payback (Incl. Deposit)',
    kpiNetLeaseResult: 'Net Savings Over Lease',
    paybackImpossible: 'No Rent Payback',
    paybackMonthsValue: m => `${m} mos`,
    paybackVerdictWorth: 'Fast payback within lease term—financially worthwhile',
    paybackVerdictCashflowWarn:
      'Sunk cost pays back in time, though upfront deposit ties up cash longer than the lease',
    paybackVerdictNotWorth: 'Payback exceeds lease term—not worth moving just for rent',
    paybackVerdictNoSavings: 'No monthly rent reduction to offset moving costs',

    breakevenTitle: 'Breakeven Thresholds by Volume & Distance',
    breakevenTabBoxes: 'By Box Count (Volume)',
    breakevenTabDistance: 'By Distance (km)',
    breakevenBoxCrossoverCompany: threshold =>
      `Volume Threshold: At ${threshold}+ boxes, platform per-box carrying fees exceed the moving company base package—Company becomes cheaper than Platform.`,
    breakevenBoxCrossoverDiy: threshold =>
      `DIY vs. Platform Threshold: From ${threshold} boxes up, platform carrying fees exceed DIY cash costs.`,
    breakevenBoxNoCrossover:
      'No cost crossover between Platform and Company across 0–500 boxes at current rates.',
    breakevenDiyWarn: limit =>
      `Heads-up: Beyond ${limit} boxes, DIY usually requires multiple trips or extra paid helpers.`,
    breakevenDistCrossover: (km, beforeMode, afterMode) =>
      `Distance ${km} km threshold: Below ${km} km, ${beforeMode} is cheaper; above ${km} km, ${afterMode} overtakes.`,
    breakevenDistNoCrossover:
      'Cost ranking stays consistent across 0–100 km with no distance crossover.',
    chartXBoxes: 'Boxes',
    chartXDistance: 'Distance (km)',
    tableBoxesHeader: 'Boxes',
    tableDistHeader: 'Distance',

    checklistTitle: 'Money-Saving Moving Checklist',
    checklistProgress: (done, total) => `${done} / ${total} checked`,
    checklistItems: [
      {
        id: 'off-peak',
        title: 'Book an off-peak weekday slot',
        detail: 'Avoid weekends and month-end/start lease turnover spikes.',
        savingHint: 'Saves ~10%–20% on surge pricing',
      },
      {
        id: 'pre-pack',
        title: 'Pre-pack and seal all boxes before pickup',
        detail: 'Stage sealed boxes near the door to avoid driver waiting fees.',
        savingHint: 'Saves ¥30–100 waiting charges',
      },
      {
        id: 'declutter',
        title: 'Declutter & sell unused items beforehand',
        detail: 'Donate or sell bulky low-use items to cut box count and truck size.',
        savingHint: 'Saves ¥20–50 per 5 fewer boxes',
      },
      {
        id: 'self-disasm',
        title: 'Disassemble simple furniture yourself',
        detail: 'Take apart simple desks or shelves ahead of time; leave heavy beds to pros.',
        savingHint: 'Saves ¥80–150 assembly fees',
      },
      {
        id: 'deposit-check',
        title: 'Document old unit & settle utilities cleanly',
        detail: 'Take timestamped photos and verify meter readings to protect your old deposit.',
        savingHint: 'Protects full deposit refund',
      },
      {
        id: 'access-check',
        title: 'Confirm truck height limits & elevator booking',
        detail: 'Check garage clearance and loading dock rules to prevent long-carry fees.',
        savingHint: 'Avoids ¥50–200 extra carry fees',
      },
    ],

    disclaimerTitle: 'Notes & Assumptions',
    disclaimerBullets: [
      'Billable walk-up flights are calculated as (Origin Floor - 1) + (Dest Floor - 1) when an elevator is absent.',
      'Real quotes may vary due to peak-hour demand, long-carry parking distances, elevator size, and fragile items.',
      'Results and recommendations are for reference only—confirm final pricing with your mover/platform and landlord.',
    ],

    copySummary: {
      header: 'Moving Cost & Payback Report',
      conditions: (km, boxes, large, stairs) =>
        `Move: ${km} km | ${boxes} boxes | ${large} large items | ${stairs} walk-up flights`,
      modeLine: (name, cost, extra) =>
        extra ? `${name}: ¥${cost} (${extra})` : `${name}: ¥${cost}`,
      winnerLine: 'Lowest Cost',
      outlayLine: (outlay, sunk) =>
        `One-time outlay (incl. deposit & agency): ¥${outlay} | Net sunk cost: ¥${sunk}`,
      paybackLine: (monthlySave, months, lease) =>
        `Saves ¥${monthlySave}/mo rent — sunk payback ~${months} mos (lease: ${lease} mos)`,
      paybackImpossibleLine: monthlySave =>
        `Monthly rent diff ¥${monthlySave} — cannot pay back via rent savings`,
      note: 'Note: Estimates for reference only.',
    },
  },
  'ja-JP': {
    presetsTitle: '引越しシナリオプリセット',
    resetBtn: '初期値に戻す',
    clearBtn: 'クリア',
    copyResult: 'レポートをコピー',
    yuanUnit: '元',
    kmUnit: 'km',
    boxUnit: '箱',
    itemUnit: '点',
    floorUnit: '階',
    hoursUnit: '時間',
    monthsUnit: 'ヶ月',

    conditionsTitle: '引越し距離・荷物量・階数',
    distanceLabel: '引越し距離（km）',
    boxCountLabel: '段ボール・収納箱数',
    largeItemLabel: '大型家具・家電の数',
    disassemblyLabel: '家具の分解・組立が必要',
    originFloorLabel: '搬出元の階数',
    destFloorLabel: '搬入先の階数',
    hasElevatorLabel: 'エレベーターあり',
    noElevatorLabel: 'エレベーターなし（階段）',
    walkupSummary: (originStairs, destStairs, total) =>
      `階段作業の対象階数：搬出 ${originStairs} 階分 + 搬入 ${destStairs} 階分 = 計 ${total} 階分`,

    modeNames: {
      diy: '自力で引越し (DIY)',
      company: '引越し業者に依頼',
      platform: '配送アプリ手配',
    },
    diyCardTitle: 'プラン1：自力引越し見積り',
    diyRentalLabel: 'レンタカー代（元）',
    diyMealLabel: '手伝い謝礼・食事・資材費（元）',
    diyHoursLabel: '所要時間（時間）',
    diyHourlyRateLabel: '時間単価換算（元/時・任意）',
    diyHourlyRateHint: '0 の場合は現金支出のみで比較。数値を入力すると時間コストも合算します。',

    companyCardTitle: 'プラン2：引越し業者見積り',
    companyBaseLabel: '基本料金（元）',
    companyIncludedKmLabel: '基本料金内の距離（km）',
    companyExtraKmRateLabel: '超過距離単価（元/km）',
    companyFloorRateLabel: '階段料金単価（元/階）',
    companyLargeRateLabel: '大型荷物単価（元/点）',
    companyDisasmLabel: '分解・組立費（必要時加算・元）',

    platformCardTitle: 'プラン3：配送マッチングアプリ',
    platformBaseFreightLabel: '基本配送料（元）',
    platformIncludedKmLabel: '基本距離（km）',
    platformExtraKmRateLabel: '距離超過単価（元/km）',
    platformMovingBaseLabel: '基本搬入出費（元）',
    platformPerBoxLabel: '箱あたり搬入費（元/箱）',
    platformLargeFeeLabel: '大型品搬入費（元/点）',
    platformFloorRateLabel: '階段加算（元/階）',
    platformDisasmLabel: '分解・組立オプション（元）',
    platformWaitingLabel: '待機料金（元）',

    rentCardTitle: '家賃差額・敷金・仲介手数料',
    rentModeByRents: '新旧家賃を入力',
    rentModeDirectDiff: '月額差額を直接入力',
    oldRentLabel: '旧居の月額家賃（元/月）',
    newRentLabel: '新居の月額家賃（元/月）',
    directRentSavingsLabel: '月間の家賃節約額（元/月・負数は値上がり）',
    directRentSavingsHint: 'プラスなら新居が安く回収可能、0以下は家賃差額での回収不可。',
    depositLabel: '新居の敷金・保証金（元・原則返還）',
    agencyFeeLabel: '仲介手数料・違約金（元・埋没費用）',
    leaseMonthsLabel: '予定居住期間（ヶ月）',
    paybackModeLabel: '回収試算に使う引越しプラン',
    paybackModeCheapest: '最安プランを自動選択',

    validationTitle: '入力内容を確認してください',
    errors: {
      empty_distance: '引越し距離を入力してください。',
      invalid_distance: '引越し距離は有効な数値で入力してください。',
      distance_out_of_range: `引越し距離は 0 超〜${MAX_DISTANCE_KM} km 以下にしてください。`,
      empty_boxes: '箱数を入力してください（0 も可）。',
      invalid_boxes: '箱数は整数で入力してください。',
      boxes_out_of_range: `箱数は 0〜${MAX_BOX_COUNT} の範囲で入力してください。`,
      empty_large_items: '大型荷物数を入力してください（0 も可）。',
      invalid_large_items: '大型荷物数は整数で入力してください。',
      large_items_out_of_range: `大型荷物数は 0〜${MAX_LARGE_ITEMS} の範囲で入力してください。`,
      empty_origin_floor: '搬出元の階数を入力してください。',
      invalid_origin_floor: '搬出元の階数は整数で入力してください。',
      origin_floor_out_of_range: `搬出元の階数は ${MIN_FLOOR}〜${MAX_FLOOR} にしてください。`,
      empty_dest_floor: '搬入先の階数を入力してください。',
      invalid_dest_floor: '搬入先の階数は整数で入力してください。',
      dest_floor_out_of_range: `搬入先の階数は ${MIN_FLOOR}〜${MAX_FLOOR} にしてください。`,
      invalid_diy_rental: 'レンタカー代は有効な数値で入力してください。',
      diy_rental_out_of_range: 'レンタカー代が範囲外です。',
      invalid_diy_meal: '食事・資材費は有効な数値で入力してください。',
      diy_meal_out_of_range: '食事・資材費が範囲外です。',
      empty_diy_hours: '所要時間を入力してください。',
      invalid_diy_hours: '所要時間は有効な数値で入力してください。',
      diy_hours_out_of_range: `所要時間は 0 超〜${MAX_HOURS} 時間以内にしてください。`,
      invalid_diy_hourly_rate: '時間単価は有効な数値で入力してください。',
      diy_hourly_rate_out_of_range: '時間単価が範囲外です。',
      invalid_company_base: '業者基本料金は有効な数値で入力してください。',
      company_base_out_of_range: '業者基本料金が範囲外です。',
      invalid_company_included_km: '基本料金内の距離は有効な数値で入力してください。',
      company_included_km_out_of_range: '基本料金内の距離が範囲外です。',
      invalid_company_extra_km_rate: '超過距離単価は有効な数値で入力してください。',
      company_extra_km_rate_out_of_range: '超過距離単価が範囲外です。',
      invalid_company_floor_rate: '階段料金単価は有効な数値で入力してください。',
      company_floor_rate_out_of_range: '階段料金単価が範囲外です。',
      invalid_company_large_rate: '大型荷物単価は有効な数値で入力してください。',
      company_large_rate_out_of_range: '大型荷物単価が範囲外です。',
      invalid_company_disassembly: '分解・組立費は有効な数値で入力してください。',
      company_disassembly_out_of_range: '分解・組立費が範囲外です。',
      invalid_platform_base_freight: '基本配送料は有効な数値で入力してください。',
      platform_base_freight_out_of_range: '基本配送料が範囲外です。',
      invalid_platform_included_km: '基本距離は有効な数値で入力してください。',
      platform_included_km_out_of_range: '基本距離が範囲外です。',
      invalid_platform_extra_km_rate: '距離超過単価は有効な数値で入力してください。',
      platform_extra_km_rate_out_of_range: '距離超過単価が範囲外です。',
      invalid_platform_moving_base: '基本搬入出費は有効な数値で入力してください。',
      platform_moving_base_out_of_range: '基本搬入出費が範囲外です。',
      invalid_platform_per_box: '箱あたり搬入費は有効な数値で入力してください。',
      platform_per_box_out_of_range: '箱あたり搬入費が範囲外です。',
      invalid_platform_large_fee: '大型品搬入費は有効な数値で入力してください。',
      platform_large_fee_out_of_range: '大型品搬入費が範囲外です。',
      invalid_platform_floor_rate: '階段加算単価は有効な数値で入力してください。',
      platform_floor_rate_out_of_range: '階段加算単価が範囲外です。',
      invalid_platform_disassembly: '分解・組立費は有効な数値で入力してください。',
      platform_disassembly_out_of_range: '分解・組立費が範囲外です。',
      invalid_platform_waiting: '待機料金は有効な数値で入力してください。',
      platform_waiting_out_of_range: '待機料金が範囲外です。',
      empty_old_rent: '旧居の家賃を入力してください。',
      invalid_old_rent: '旧居の家賃は有効な数値で入力してください。',
      old_rent_out_of_range: '旧居の家賃が範囲外です。',
      empty_new_rent: '新居の家賃を入力してください。',
      invalid_new_rent: '新居の家賃は有効な数値で入力してください。',
      new_rent_out_of_range: '新居の家賃が範囲外です。',
      empty_direct_rent_diff: '家賃差額を入力してください。',
      invalid_direct_rent_diff: '家賃差額は有効な数値で入力してください。',
      direct_rent_diff_out_of_range: '家賃差額が範囲外です。',
      invalid_deposit: '敷金は有効な数値で入力してください。',
      deposit_out_of_range: '敷金が範囲外です。',
      invalid_agency_fee: '仲介手数料は有効な数値で入力してください。',
      agency_fee_out_of_range: '仲介手数料が範囲外です。',
      empty_lease_months: '予定居住期間を入力してください。',
      invalid_lease_months: '予定居住期間は整数で入力してください。',
      lease_months_out_of_range: `予定居住期間は ${MIN_LEASE_MONTHS}〜${MAX_LEASE_MONTHS} ヶ月の範囲で入力してください。`,
    },

    badgeCheapest: '最安',
    badgeMiddle: '中間',
    badgeExpensive: '最高',
    badgeRecommendedSafe: '安心推奨',

    conclusionTitle: '総合判定とおすすめアドバイス',
    conclusionCheapestLine: (mode, cost, saveSecond) =>
      `最安プラン：${mode}（¥${cost}）、次点より ¥${saveSecond} お得です。`,
    conclusionTieLine: (modes, cost) =>
      `同率最安プラン：${modes}（いずれも ¥${cost}）。`,
    conclusionAdviceLightDiy:
      '荷物が少なく近距離でエレベーターがある場合、自力引越し（DIY）が最も経済的です。',
    conclusionAdviceHeavyCompany:
      '大型家具が多い・分解組立が必要・エレベーターなしの階段階数が多い場合は、安心感のある引越し業者への依頼をおすすめします。',
    conclusionAdviceRentFast: (months, leaseMonths, netSavings) =>
      `家賃差額により約 ${months} ヶ月で埋没費用を回収でき、${leaseMonths} ヶ月の予定居住期間内に ¥${netSavings} の純節約になります。`,
    conclusionAdviceRentSlow: (months, leaseMonths) =>
      `回収に ${months} ヶ月かかり、予定居住期間（${leaseMonths} ヶ月）を超過するため、家賃節約目的のみの引越しはおすすめしません。`,
    conclusionAdviceRentNoSavings: diff =>
      `新居の家賃が旧居より安くなっていないため（月差額 ¥${diff}）、家賃差額での回収はできません。`,
    conclusionRefOnly: '※ 算出結果およびアドバイスは目安です。実際の見積りと契約条件をご確認ください。',

    subtotalLabel: '合計コスト',
    diyCashLabel: '現金支出（車+食事）',
    diyTimeCostLabel: '時間コスト換算',
    diyHoursDisplay: h => `目安 ${h} 時間`,
    companyExtraKmLine: (km, fee) => `超過距離料金（${km} km超）: ¥${fee}`,
    companyFloorLine: (floors, fee) => `階段料金（${floors} 階分）: ¥${fee}`,
    companyLargeLine: (items, fee) => `大型荷物（${items} 点）: ¥${fee}`,
    companyDisasmLine: '分解・組立費',
    platformFreightLine: (base, extra) => `配送料（基本 ¥${base} + 超過 ¥${extra}）`,
    platformMovingLine: (base, boxFee, floorFee, largeFee) =>
      `搬入費（基本 ¥${base} + 箱 ¥${boxFee} + 階段 ¥${floorFee} + 大型 ¥${largeFee}）`,
    platformWaitingLine: '待機料金',

    paybackTitle: '初期総支出と家賃差額の回収期間',
    kpiOneTimeOutlay: '引越し一時総支出',
    kpiOneTimeOutlaySub: '引越し費用 + 敷金 + 仲介手数料（敷金含むキャッシュ支出）',
    kpiSunkCost: '実質埋没コスト（敷金除く）',
    kpiSunkCostSub: '引越し費用 + 仲介手数料（返還されない純コスト）',
    kpiMonthlyRentDiff: '月間の家賃節約額',
    kpiPaybackSunk: '埋没コスト回収期間',
    kpiPaybackWithDeposit: '敷金込みキャッシュ回収期間',
    kpiNetLeaseResult: '居住期間内の純収支',
    paybackImpossible: '家賃差額での回収不可',
    paybackMonthsValue: m => `${m} ヶ月`,
    paybackVerdictWorth: '居住期間内に十分回収でき、経済的メリットあり',
    paybackVerdictCashflowWarn: '純コストは回収可能ですが、敷金の一時負担が大きめです',
    paybackVerdictNotWorth: '回収期間が居住期間を超えるため、節約目的の引越しは非推奨',
    paybackVerdictNoSavings: '家賃が下がらないため家賃差額による回収は発生しません',

    breakevenTitle: '荷物量・距離によるプラン優劣の分岐点',
    breakevenTabBoxes: '箱数（荷物量）による推移',
    breakevenTabDistance: '距離（km）による推移',
    breakevenBoxCrossoverCompany: threshold =>
      `荷物量の分岐点：${threshold} 箱以上になると、箱数連動の搬入費が業者の基本料金を上回り、引越し業者が逆転して割安になります。`,
    breakevenBoxCrossoverDiy: threshold =>
      `自力 vs アプリ分岐点：約 ${threshold} 箱以上でアプリ搬入費が自力の現金支出を上回ります。`,
    breakevenBoxNoCrossover: '0〜500 箱の範囲では、アプリと業者のコスト逆転は発生しません。',
    breakevenDiyWarn: limit =>
      `注意：${limit} 箱を超えると自力引越しでは複数往復や追加の人手が必要になりやすいです。`,
    breakevenDistCrossover: (km, beforeMode, afterMode) =>
      `距離 ${km} km が分岐点：${km} km 未満では ${beforeMode} が安く、${km} km を超えると ${afterMode} が逆転します。`,
    breakevenDistNoCrossover: '0〜100 km の範囲ではプラン間の順位逆転はありません。',
    chartXBoxes: '箱数 (箱)',
    chartXDistance: '距離 (km)',
    tableBoxesHeader: '箱数',
    tableDistHeader: '距離',

    checklistTitle: '引越し節約チェックリスト',
    checklistProgress: (done, total) => `${done} / ${total} 完了`,
    checklistItems: [
      {
        id: 'off-peak',
        title: '平日のオフピーク時間帯を予約',
        detail: '土日祝や月末・月初を避け、平日の日中を選ぶと割増料金を回避できます。',
        savingHint: '10%〜20% 節約できることが多い',
      },
      {
        id: 'pre-pack',
        title: '到着前に梱包・封緘を完了しておく',
        detail: '玄関付近にまとめておくことで作業員の待機時間課金を防げます。',
        savingHint: '待機料 30〜100 元節約',
      },
      {
        id: 'declutter',
        title: '引越し前の断捨離・不用品売却',
        detail: '使わない荷物を減らすことで箱数削減とトラックサイズアップを回避。',
        savingHint: '5 箱減ごとに 20〜50 元節約',
      },
      {
        id: 'self-disasm',
        title: '簡単な家具は事前に自分で分解',
        detail: '小型ラックやデスクを事前に分解し、大型ベッド等のみ業者に任せる。',
        savingHint: '分解費 80〜150 元節約',
      },
      {
        id: 'deposit-check',
        title: '退去時の写真記録と光熱費精算',
        detail: '原状回復トラブルを防ぎ、旧居の敷金返還をしっかり守ります。',
        savingHint: '敷金返還ロスを防止',
      },
      {
        id: 'access-check',
        title: 'トラック車高制限とエレベーター養生確認',
        detail: '駐車場の高さ制限や搬入時間帯を管理会社に事前確認し追加手運びを回避。',
        savingHint: '横持ち追加費 50〜200 元回避',
      },
    ],

    disclaimerTitle: '試算前提とご注意',
    disclaimerBullets: [
      '階段料金はエレベーターなしの場合「（搬出階−1）＋（搬入階−1）」で算出しています（1階は階段作業なし）。',
      '繁忙期料金、トラック駐車位置からの長距離横持ち、特殊大型品などは別途割増となる場合があります。',
      '本ツールの算出結果は参考値です。実際の金額は各社見積り・賃貸契約書をご確認ください。',
    ],

    copySummary: {
      header: '引越しコスト比較・回収レポート',
      conditions: (km, boxes, large, stairs) =>
        `条件：${km} km | ${boxes} 箱 | 大型 ${large} 点 | 階段計 ${stairs} 階分`,
      modeLine: (name, cost, extra) =>
        extra ? `${name}：¥${cost}（${extra}）` : `${name}：¥${cost}`,
      winnerLine: '最安プラン',
      outlayLine: (outlay, sunk) =>
        `一時総支出（敷金・仲介込）：¥${outlay} | 実質埋没コスト：¥${sunk}`,
      paybackLine: (monthlySave, months, lease) =>
        `月家賃節約 ¥${monthlySave}、埋没コスト約 ${months} ヶ月で回収（予定居住 ${lease} ヶ月）`,
      paybackImpossibleLine: monthlySave =>
        `月家賃差額 ¥${monthlySave} のため家賃差額での回収不可`,
      note: '※ 算出結果は目安です。',
    },
  },
}

const MODE_COLORS: Record<MovingModeId, string> = {
  diy: '#10b981', // emerald
  company: '#6366f1', // indigo
  platform: '#f59e0b', // amber
}

function formatMoney(n: number): string {
  return n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
}

function BreakevenSvgChart({
  series,
  currentX,
  xUnit,
  modeNames,
}: {
  series: SeriesPoint[]
  currentX: number
  xUnit: string
  modeNames: Record<MovingModeId, string>
}) {
  if (series.length < 2) return null

  const width = 640
  const height = 240
  const pad = { top: 20, right: 24, bottom: 36, left: 56 }
  const innerW = width - pad.left - pad.right
  const innerH = height - pad.top - pad.bottom

  const minX = series[0].x
  const maxX = Math.max(minX + 1, series[series.length - 1].x)
  const allY = series.flatMap(p => [p.diy, p.company, p.platform])
  const maxY = Math.max(100, ...allY) * 1.1

  const toX = (x: number) => pad.left + ((x - minX) / (maxX - minX)) * innerW
  const toY = (y: number) => pad.top + innerH - (y / maxY) * innerH

  const buildPath = (key: MovingModeId) =>
    series.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${toX(p.x).toFixed(1)} ${toY(p[key]).toFixed(1)}`).join(' ')

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map(r => Math.round(maxY * r))

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[460px] h-auto select-none">
        {yTicks.map((val, idx) => {
          const y = toY(val)
          return (
            <g key={idx}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={y}
                y2={y}
                stroke="currentColor"
                className="text-gray-200 dark:text-gray-800"
                strokeDasharray="3 3"
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-gray-500 dark:fill-gray-400 text-[11px]"
              >
                ¥{val}
              </text>
            </g>
          )
        })}

        {/* Current input vertical marker */}
        {currentX >= minX && currentX <= maxX && (
          <line
            x1={toX(currentX)}
            x2={toX(currentX)}
            y1={pad.top}
            y2={height - pad.bottom}
            stroke="currentColor"
            className="text-brand-500/60"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
        )}

        {(['diy', 'company', 'platform'] as MovingModeId[]).map(mode => (
          <g key={mode}>
            <path
              d={buildPath(mode)}
              fill="none"
              stroke={MODE_COLORS[mode]}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {series.map((pt, i) => (
              <circle
                key={i}
                cx={toX(pt.x)}
                cy={toY(pt[mode])}
                r={pt.x === currentX ? 4.5 : 3}
                fill={MODE_COLORS[mode]}
              />
            ))}
          </g>
        ))}

        {series.map((pt, idx) => (
          <text
            key={idx}
            x={toX(pt.x)}
            y={height - 12}
            textAnchor="middle"
            className={`text-[11px] ${
              pt.x === currentX
                ? 'fill-brand-600 dark:fill-brand-400 font-semibold'
                : 'fill-gray-500 dark:fill-gray-400'
            }`}
          >
            {pt.x}
            {idx === series.length - 1 ? ` ${xUnit}` : ''}
          </text>
        ))}
      </svg>

      <div className="flex flex-wrap items-center justify-center gap-4 mt-2 text-xs text-gray-600 dark:text-gray-300">
        {(['diy', 'company', 'platform'] as MovingModeId[]).map(mode => (
          <span key={mode} className="inline-flex items-center gap-1.5">
            <span
              className="w-3 h-1.5 rounded-full inline-block"
              style={{ backgroundColor: MODE_COLORS[mode] }}
            />
            {modeNames[mode]}
          </span>
        ))}
      </div>
    </div>
  )
}

function buildCopyText(result: MovingCostResult, copy: UiCopy): string {
  const { diy, company, platform, payback, cheapestModes, totalNoElevatorFloors } = result
  const winners = cheapestModes.map(m => copy.modeNames[m]).join(' / ')
  const lines = [
    `【${copy.copySummary.header}】`,
    copy.copySummary.conditions(
      String(result.distanceKm),
      result.boxCount,
      result.largeItemCount,
      totalNoElevatorFloors
    ),
    copy.copySummary.modeLine(
      copy.modeNames.diy,
      formatMoney(diy.effectiveTotal),
      copy.diyHoursDisplay(String(diy.hours))
    ),
    copy.copySummary.modeLine(copy.modeNames.company, formatMoney(company.total)),
    copy.copySummary.modeLine(copy.modeNames.platform, formatMoney(platform.total)),
    `${copy.copySummary.winnerLine}: ${winners} (¥${formatMoney(result.costsByMode[cheapestModes[0]])})`,
    copy.copySummary.outlayLine(formatMoney(payback.oneTimeTotalOutlay), formatMoney(payback.sunkMovingCost)),
    payback.paybackMonthsSunk !== null
      ? copy.copySummary.paybackLine(
          formatMoney(payback.monthlyRentSavings),
          String(payback.paybackMonthsSunk),
          payback.expectedLeaseMonths
        )
      : copy.copySummary.paybackImpossibleLine(formatMoney(payback.monthlyRentSavings)),
    copy.copySummary.note,
  ]
  return lines.join('\n')
}

export default function MovingCostCalculator() {
  const { language } = useI18n()
  const copy = UI_COPY[language] ?? UI_COPY['zh-CN']

  const [input, setInput] = useState<MovingCostInput>(DEFAULT_INPUT)
  const [activePresetId, setActivePresetId] = useState<string>(PRESETS[0].id)
  const [breakevenTab, setBreakevenTab] = useState<'boxes' | 'distance'>('boxes')
  const [checkedTips, setCheckedTips] = useState<Record<string, boolean>>({})

  const updateField = <K extends keyof MovingCostInput>(key: K, value: MovingCostInput[K]) => {
    setActivePresetId('')
    setInput(prev => ({ ...prev, [key]: value }))
  }

  const applyPreset = (preset: MovingPreset) => {
    setInput(preset.input)
    setActivePresetId(preset.id)
  }

  const handleReset = () => {
    setInput(DEFAULT_INPUT)
    setActivePresetId(PRESETS[0].id)
  }

  const handleClear = () => {
    setInput(EMPTY_INPUT)
    setActivePresetId('')
  }

  const toggleTip = (id: string) => {
    setCheckedTips(prev => ({ ...prev, [id]: !prev[id] }))
  }

  const outcome = useMemo(() => calculateMovingCosts(input), [input])

  const checkedCount = copy.checklistItems.filter(item => checkedTips[item.id]).length
  const copyText = outcome.ok ? buildCopyText(outcome.data, copy) : ''

  const inputClass =
    'w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500'
  const cardClass =
    'rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/70 p-4 sm:p-5 shadow-sm'

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* Presets & Actions */}
        <div className={cardClass}>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-200">
              <Sparkles className="w-4 h-4 text-brand-500" />
              <span>{copy.presetsTitle}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {copy.resetBtn}
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {copy.clearBtn}
              </button>
              {outcome.ok && <CopyButton text={copyText} label={copy.copyResult} />}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {PRESETS.map(preset => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                  activePresetId === preset.id
                    ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                    : 'border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-800/50 text-gray-700 dark:text-gray-300 hover:border-brand-400'
                }`}
              >
                {preset.label[language] ?? preset.label['zh-CN']}
              </button>
            ))}
          </div>
        </div>

        {/* Base Conditions Card */}
        <div className={cardClass}>
          <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100 mb-4">
            <Package className="w-5 h-5 text-brand-500" />
            <span>{copy.conditionsTitle}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                {copy.distanceLabel}
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={input.distanceKm}
                onChange={e => updateField('distanceKm', e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                {copy.boxCountLabel}
              </label>
              <input
                type="number"
                step="1"
                min="0"
                value={input.boxCount}
                onChange={e => updateField('boxCount', e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                {copy.largeItemLabel}
              </label>
              <input
                type="number"
                step="1"
                min="0"
                value={input.largeItemCount}
                onChange={e => updateField('largeItemCount', e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="flex items-end pb-1.5">
              <label className="inline-flex items-center gap-2 cursor-pointer select-none text-sm text-gray-700 dark:text-gray-300">
                <input
                  type="checkbox"
                  checked={input.needsDisassembly}
                  onChange={e => updateField('needsDisassembly', e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                />
                <span>{copy.disassemblyLabel}</span>
              </label>
            </div>
          </div>

          {/* Origin & Destination Floors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 pt-4 border-t border-gray-100 dark:border-gray-800">
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-[120px]">
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {copy.originFloorLabel}
                </label>
                <input
                  type="number"
                  step="1"
                  min={MIN_FLOOR}
                  max={MAX_FLOOR}
                  value={input.originFloor}
                  onChange={e => updateField('originFloor', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-xs">
                <button
                  type="button"
                  onClick={() => updateField('originHasElevator', true)}
                  className={`px-3 py-2 font-medium transition-colors ${
                    input.originHasElevator
                      ? 'bg-brand-500 text-white'
                      : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400'
                  }`}
                >
                  {copy.hasElevatorLabel}
                </button>
                <button
                  type="button"
                  onClick={() => updateField('originHasElevator', false)}
                  className={`px-3 py-2 font-medium transition-colors ${
                    !input.originHasElevator
                      ? 'bg-amber-500 text-white'
                      : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400'
                  }`}
                >
                  {copy.noElevatorLabel}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-[120px]">
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                  {copy.destFloorLabel}
                </label>
                <input
                  type="number"
                  step="1"
                  min={MIN_FLOOR}
                  max={MAX_FLOOR}
                  value={input.destFloor}
                  onChange={e => updateField('destFloor', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-xs">
                <button
                  type="button"
                  onClick={() => updateField('destHasElevator', true)}
                  className={`px-3 py-2 font-medium transition-colors ${
                    input.destHasElevator
                      ? 'bg-brand-500 text-white'
                      : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400'
                  }`}
                >
                  {copy.hasElevatorLabel}
                </button>
                <button
                  type="button"
                  onClick={() => updateField('destHasElevator', false)}
                  className={`px-3 py-2 font-medium transition-colors ${
                    !input.destHasElevator
                      ? 'bg-amber-500 text-white'
                      : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400'
                  }`}
                >
                  {copy.noElevatorLabel}
                </button>
              </div>
            </div>
          </div>

          {outcome.ok && (
            <p className="mt-3 text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-brand-500 flex-shrink-0" />
              <span>
                {copy.walkupSummary(
                  outcome.data.noElevatorOriginFloors,
                  outcome.data.noElevatorDestFloors,
                  outcome.data.totalNoElevatorFloors
                )}
              </span>
            </p>
          )}
        </div>

        {/* 3 Mode Quotes */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Mode 1: DIY */}
          <div className={cardClass}>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                <Clock className="w-4 h-4" />
                <span>{copy.diyCardTitle}</span>
              </div>
              {outcome.ok && (
                <span className="text-sm font-bold text-gray-900 dark:text-gray-100">
                  ¥{formatMoney(outcome.data.diy.effectiveTotal)}
                </span>
              )}
            </div>
            <div className="flex flex-col gap-3">
              <div>
                <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                  {copy.diyRentalLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  value={input.diyRentalFee}
                  onChange={e => updateField('diyRentalFee', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                  {copy.diyMealLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  value={input.diyMealFee}
                  onChange={e => updateField('diyMealFee', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                  {copy.diyHoursLabel}
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={input.diyHours}
                  onChange={e => updateField('diyHours', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                  {copy.diyHourlyRateLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  value={input.diyHourlyRate}
                  onChange={e => updateField('diyHourlyRate', e.target.value)}
                  className={inputClass}
                />
                <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">{copy.diyHourlyRateHint}</p>
              </div>
            </div>
          </div>

          {/* Mode 2: Moving Company */}
          <div className={cardClass}>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-indigo-700 dark:text-indigo-400">
                <Building2 className="w-4 h-4" />
                <span>{copy.companyCardTitle}</span>
              </div>
              {outcome.ok && (
                <span className="text-sm font-bold text-gray-900 dark:text-gray-100">
                  ¥{formatMoney(outcome.data.company.total)}
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                  {copy.companyBaseLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  value={input.companyBasePrice}
                  onChange={e => updateField('companyBasePrice', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                  {copy.companyIncludedKmLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  value={input.companyIncludedKm}
                  onChange={e => updateField('companyIncludedKm', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                  {copy.companyExtraKmRateLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  value={input.companyExtraKmRate}
                  onChange={e => updateField('companyExtraKmRate', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                  {copy.companyFloorRateLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  value={input.companyFloorFeeRate}
                  onChange={e => updateField('companyFloorFeeRate', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                  {copy.companyLargeRateLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  value={input.companyLargeItemRate}
                  onChange={e => updateField('companyLargeItemRate', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                  {copy.companyDisasmLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  value={input.companyDisassemblyFee}
                  onChange={e => updateField('companyDisassemblyFee', e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* Mode 3: Platform Order */}
          <div className={cardClass}>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-700 dark:text-amber-400">
                <Truck className="w-4 h-4" />
                <span>{copy.platformCardTitle}</span>
              </div>
              {outcome.ok && (
                <span className="text-sm font-bold text-gray-900 dark:text-gray-100">
                  ¥{formatMoney(outcome.data.platform.total)}
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                  {copy.platformBaseFreightLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  value={input.platformBaseFreight}
                  onChange={e => updateField('platformBaseFreight', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                  {copy.platformIncludedKmLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  value={input.platformIncludedKm}
                  onChange={e => updateField('platformIncludedKm', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                  {copy.platformExtraKmRateLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  value={input.platformExtraKmRate}
                  onChange={e => updateField('platformExtraKmRate', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                  {copy.platformMovingBaseLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  value={input.platformMovingBaseFee}
                  onChange={e => updateField('platformMovingBaseFee', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                  {copy.platformPerBoxLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  value={input.platformPerBoxFee}
                  onChange={e => updateField('platformPerBoxFee', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                  {copy.platformLargeFeeLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  value={input.platformLargeItemFee}
                  onChange={e => updateField('platformLargeItemFee', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                  {copy.platformFloorRateLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  value={input.platformFloorFeeRate}
                  onChange={e => updateField('platformFloorFeeRate', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                  {copy.platformDisasmLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  value={input.platformDisassemblyFee}
                  onChange={e => updateField('platformDisassemblyFee', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="col-span-2">
                <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                  {copy.platformWaitingLabel}
                </label>
                <input
                  type="number"
                  min="0"
                  value={input.platformWaitingFee}
                  onChange={e => updateField('platformWaitingFee', e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Rent Difference, Deposit & Agency Fee */}
        <div className={cardClass}>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100">
              <Home className="w-5 h-5 text-brand-500" />
              <span>{copy.rentCardTitle}</span>
            </div>
            <div className="flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-xs">
              <button
                type="button"
                onClick={() => updateField('rentDiffMode', 'by_rents')}
                className={`px-3 py-1.5 font-medium transition-colors ${
                  input.rentDiffMode === 'by_rents'
                    ? 'bg-brand-500 text-white'
                    : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400'
                }`}
              >
                {copy.rentModeByRents}
              </button>
              <button
                type="button"
                onClick={() => updateField('rentDiffMode', 'direct_diff')}
                className={`px-3 py-1.5 font-medium transition-colors ${
                  input.rentDiffMode === 'direct_diff'
                    ? 'bg-brand-500 text-white'
                    : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400'
                }`}
              >
                {copy.rentModeDirectDiff}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {input.rentDiffMode === 'by_rents' ? (
              <>
                <div>
                  <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                    {copy.oldRentLabel}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={input.oldMonthlyRent}
                    onChange={e => updateField('oldMonthlyRent', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                    {copy.newRentLabel}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={input.newMonthlyRent}
                    onChange={e => updateField('newMonthlyRent', e.target.value)}
                    className={inputClass}
                  />
                </div>
              </>
            ) : (
              <div className="sm:col-span-2">
                <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                  {copy.directRentSavingsLabel}
                </label>
                <input
                  type="number"
                  value={input.directMonthlyRentSavings}
                  onChange={e => updateField('directMonthlyRentSavings', e.target.value)}
                  className={inputClass}
                />
                <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                  {copy.directRentSavingsHint}
                </p>
              </div>
            )}

            <div>
              <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                {copy.depositLabel}
              </label>
              <input
                type="number"
                min="0"
                value={input.newDeposit}
                onChange={e => updateField('newDeposit', e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                {copy.agencyFeeLabel}
              </label>
              <input
                type="number"
                min="0"
                value={input.agencyFee}
                onChange={e => updateField('agencyFee', e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                {copy.leaseMonthsLabel}
              </label>
              <input
                type="number"
                step="1"
                min={MIN_LEASE_MONTHS}
                max={MAX_LEASE_MONTHS}
                value={input.expectedLeaseMonths}
                onChange={e => updateField('expectedLeaseMonths', e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-800 flex flex-wrap items-center gap-3">
            <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
              {copy.paybackModeLabel}:
            </span>
            {(
              [
                ['cheapest', copy.paybackModeCheapest],
                ['diy', copy.modeNames.diy],
                ['company', copy.modeNames.company],
                ['platform', copy.modeNames.platform],
              ] as Array<[PaybackModeSelection, string]>
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => updateField('selectedModeForPayback', val)}
                className={`px-2.5 py-1 text-xs rounded-md border transition-colors ${
                  input.selectedModeForPayback === val
                    ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300 font-medium'
                    : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Validation Errors */}
        {'errors' in outcome && (
          <div className="rounded-xl border border-red-200 dark:border-red-800/70 bg-red-50 dark:bg-red-950/30 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-red-700 dark:text-red-400 mb-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{copy.validationTitle}</span>
            </div>
            <ul className="list-disc pl-5 text-sm text-red-600 dark:text-red-300 space-y-1">
              {outcome.errors.map((err, idx) => (
                <li key={`${err.code}-${idx}`}>{copy.errors[err.code]}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Output Results */}
        {outcome.ok && (
          <>
            {/* Conclusion Banner */}
            <div className="rounded-xl border border-brand-200 dark:border-brand-800/60 bg-brand-50/70 dark:bg-brand-950/30 p-4 sm:p-5">
              <div className="flex items-center gap-2 text-base font-semibold text-brand-800 dark:text-brand-200 mb-3">
                <Scale className="w-5 h-5 text-brand-600 dark:text-brand-400" />
                <span>{copy.conclusionTitle}</span>
              </div>
              <div className="flex flex-col gap-2 text-sm text-gray-800 dark:text-gray-200">
                <p className="font-semibold">
                  {outcome.data.cheapestModes.length === 1
                    ? copy.conclusionCheapestLine(
                        copy.modeNames[outcome.data.cheapestModes[0]],
                        formatMoney(outcome.data.costsByMode[outcome.data.cheapestModes[0]]),
                        formatMoney(outcome.data.savingsVsSecondBest)
                      )
                    : copy.conclusionTieLine(
                        outcome.data.cheapestModes.map(m => copy.modeNames[m]).join(' / '),
                        formatMoney(outcome.data.costsByMode[outcome.data.cheapestModes[0]])
                      )}
                </p>

                {outcome.data.lightShortDiyFriendly && (
                  <p className="flex items-start gap-2 text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>{copy.conclusionAdviceLightDiy}</span>
                  </p>
                )}

                {outcome.data.heavyOrNoElevator && (
                  <p className="flex items-start gap-2 text-indigo-700 dark:text-indigo-300">
                    <ShieldCheck className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>{copy.conclusionAdviceHeavyCompany}</span>
                  </p>
                )}

                {outcome.data.payback.monthlyRentSavings <= 0 ? (
                  <p className="flex items-start gap-2 text-amber-700 dark:text-amber-300">
                    <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>{copy.conclusionAdviceRentNoSavings(formatMoney(outcome.data.payback.monthlyRentSavings))}</span>
                  </p>
                ) : outcome.data.payback.worthMovingByRent ? (
                  <p className="flex items-start gap-2 text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>
                      {copy.conclusionAdviceRentFast(
                        String(outcome.data.payback.paybackMonthsSunk),
                        outcome.data.payback.expectedLeaseMonths,
                        formatMoney(outcome.data.payback.netLeaseSavings)
                      )}
                    </span>
                  </p>
                ) : (
                  <p className="flex items-start gap-2 text-red-700 dark:text-red-300">
                    <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>
                      {copy.conclusionAdviceRentSlow(
                        String(outcome.data.payback.paybackMonthsSunk),
                        outcome.data.payback.expectedLeaseMonths
                      )}
                    </span>
                  </p>
                )}

                <p className="text-xs text-gray-500 dark:text-gray-400 pt-1">{copy.conclusionRefOnly}</p>
              </div>
            </div>

            {/* 3-Mode Comparison Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {(['diy', 'company', 'platform'] as MovingModeId[]).map(mode => {
                const isCheapest = outcome.data.cheapestModes.includes(mode)
                const isMiddle = outcome.data.middleMode === mode
                const isExpensive = !isCheapest && outcome.data.mostExpensiveModes.includes(mode)
                const isRecommendedSafe =
                  outcome.data.heavyOrNoElevator && mode === 'company' && !isCheapest

                const total = outcome.data.costsByMode[mode]
                return (
                  <div
                    key={mode}
                    className={`rounded-xl border p-4 sm:p-5 flex flex-col justify-between gap-3 ${
                      isCheapest
                        ? 'border-emerald-400 dark:border-emerald-700 bg-emerald-50/40 dark:bg-emerald-950/20'
                        : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/70'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="font-semibold text-sm text-gray-900 dark:text-gray-100">
                          {copy.modeNames[mode]}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {isCheapest && (
                            <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300">
                              {copy.badgeCheapest}
                            </span>
                          )}
                          {isMiddle && (
                            <span className="px-2 py-0.5 text-[11px] font-medium rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300">
                              {copy.badgeMiddle}
                            </span>
                          )}
                          {isExpensive && (
                            <span className="px-2 py-0.5 text-[11px] font-medium rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400">
                              {copy.badgeExpensive}
                            </span>
                          )}
                          {isRecommendedSafe && (
                            <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300">
                              {copy.badgeRecommendedSafe}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-3">
                        ¥{formatMoney(total)}
                      </div>

                      {mode === 'diy' && (
                        <ul className="text-xs text-gray-600 dark:text-gray-400 space-y-1.5">
                          <li>
                            {copy.diyCashLabel}: ¥{formatMoney(outcome.data.diy.cashTotal)}
                          </li>
                          {outcome.data.diy.timeOpportunityCost > 0 && (
                            <li>
                              {copy.diyTimeCostLabel}: ¥{formatMoney(outcome.data.diy.timeOpportunityCost)}
                            </li>
                          )}
                          <li className="text-emerald-700 dark:text-emerald-400 font-medium">
                            {copy.diyHoursDisplay(String(outcome.data.diy.hours))}
                          </li>
                        </ul>
                      )}

                      {mode === 'company' && (
                        <ul className="text-xs text-gray-600 dark:text-gray-400 space-y-1.5">
                          <li>
                            {copy.companyBaseLabel}: ¥{formatMoney(outcome.data.company.basePrice)}
                          </li>
                          <li>
                            {copy.companyExtraKmLine(
                              String(outcome.data.company.includedKm),
                              formatMoney(outcome.data.company.extraKmFee)
                            )}
                          </li>
                          <li>
                            {copy.companyFloorLine(
                              outcome.data.totalNoElevatorFloors,
                              formatMoney(outcome.data.company.floorFee)
                            )}
                          </li>
                          <li>
                            {copy.companyLargeLine(
                              outcome.data.largeItemCount,
                              formatMoney(outcome.data.company.largeItemFee)
                            )}
                          </li>
                          {outcome.data.needsDisassembly && (
                            <li>
                              {copy.companyDisasmLine}: ¥{formatMoney(outcome.data.company.disassemblyFee)}
                            </li>
                          )}
                        </ul>
                      )}

                      {mode === 'platform' && (
                        <ul className="text-xs text-gray-600 dark:text-gray-400 space-y-1.5">
                          <li>
                            {copy.platformFreightLine(
                              formatMoney(outcome.data.platform.baseFreight),
                              formatMoney(outcome.data.platform.extraKmFee)
                            )}
                          </li>
                          <li>
                            {copy.platformMovingLine(
                              formatMoney(outcome.data.platform.movingBaseFee),
                              formatMoney(outcome.data.platform.movingBoxFee),
                              formatMoney(outcome.data.platform.movingFloorFee),
                              formatMoney(outcome.data.platform.movingLargeItemFee)
                            )}
                          </li>
                          {outcome.data.needsDisassembly && (
                            <li>
                              {copy.platformDisasmLabel}: ¥
                              {formatMoney(outcome.data.platform.movingDisassemblyFee)}
                            </li>
                          )}
                          <li>
                            {copy.platformWaitingLine}: ¥{formatMoney(outcome.data.platform.waitingFee)}
                          </li>
                        </ul>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Rent Difference Payback & One-time Outlay */}
            <div className={cardClass}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100">
                  <Wallet className="w-5 h-5 text-brand-500" />
                  <span>{copy.paybackTitle}</span>
                </div>
                <span className="text-xs px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                  {copy.modeNames[outcome.data.payback.usedMode]} (¥
                  {formatMoney(outcome.data.payback.movingCost)})
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="p-3.5 rounded-lg bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{copy.kpiOneTimeOutlay}</div>
                  <div className="text-xl font-bold text-gray-900 dark:text-gray-100 mt-1">
                    ¥{formatMoney(outcome.data.payback.oneTimeTotalOutlay)}
                  </div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                    {copy.kpiOneTimeOutlaySub}
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{copy.kpiSunkCost}</div>
                  <div className="text-xl font-bold text-gray-900 dark:text-gray-100 mt-1">
                    ¥{formatMoney(outcome.data.payback.sunkMovingCost)}
                  </div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">{copy.kpiSunkCostSub}</div>
                </div>

                <div className="p-3.5 rounded-lg bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{copy.kpiMonthlyRentDiff}</div>
                  <div
                    className={`text-xl font-bold mt-1 ${
                      outcome.data.payback.monthlyRentSavings > 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {outcome.data.payback.monthlyRentSavings >= 0 ? '+' : ''}¥
                    {formatMoney(outcome.data.payback.monthlyRentSavings)}
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{copy.kpiPaybackSunk}</div>
                  <div className="text-xl font-bold text-gray-900 dark:text-gray-100 mt-1">
                    {outcome.data.payback.paybackMonthsSunk !== null
                      ? copy.paybackMonthsValue(String(outcome.data.payback.paybackMonthsSunk))
                      : copy.paybackImpossible}
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{copy.kpiPaybackWithDeposit}</div>
                  <div className="text-xl font-bold text-gray-900 dark:text-gray-100 mt-1">
                    {outcome.data.payback.paybackMonthsWithDeposit !== null
                      ? copy.paybackMonthsValue(String(outcome.data.payback.paybackMonthsWithDeposit))
                      : copy.paybackImpossible}
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800">
                  <div className="text-xs text-gray-500 dark:text-gray-400">{copy.kpiNetLeaseResult}</div>
                  <div
                    className={`text-xl font-bold mt-1 ${
                      outcome.data.payback.netLeaseSavings >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {outcome.data.payback.netLeaseSavings >= 0 ? '+' : ''}¥
                    {formatMoney(outcome.data.payback.netLeaseSavings)}
                  </div>
                </div>
              </div>

              <div className="mt-3 text-xs font-medium">
                {outcome.data.payback.monthlyRentSavings <= 0 ? (
                  <span className="text-amber-600 dark:text-amber-400">{copy.paybackVerdictNoSavings}</span>
                ) : !outcome.data.payback.worthMovingByRent ? (
                  <span className="text-red-600 dark:text-red-400">{copy.paybackVerdictNotWorth}</span>
                ) : outcome.data.payback.cashflowExceedsLease ? (
                  <span className="text-amber-600 dark:text-amber-400">{copy.paybackVerdictCashflowWarn}</span>
                ) : (
                  <span className="text-emerald-600 dark:text-emerald-400">{copy.paybackVerdictWorth}</span>
                )}
              </div>
            </div>

            {/* Breakeven Thresholds & Chart */}
            <div className={cardClass}>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100">
                  <BarChart3 className="w-5 h-5 text-brand-500" />
                  <span>{copy.breakevenTitle}</span>
                </div>
                <div className="flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-xs">
                  <button
                    type="button"
                    onClick={() => setBreakevenTab('boxes')}
                    className={`px-3 py-1.5 font-medium transition-colors ${
                      breakevenTab === 'boxes'
                        ? 'bg-brand-500 text-white'
                        : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    {copy.breakevenTabBoxes}
                  </button>
                  <button
                    type="button"
                    onClick={() => setBreakevenTab('distance')}
                    className={`px-3 py-1.5 font-medium transition-colors ${
                      breakevenTab === 'distance'
                        ? 'bg-brand-500 text-white'
                        : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    {copy.breakevenTabDistance}
                  </button>
                </div>
              </div>

              {breakevenTab === 'boxes' ? (
                <div className="flex flex-col gap-4">
                  <div className="text-xs sm:text-sm space-y-1.5 text-gray-700 dark:text-gray-300">
                    {outcome.data.breakeven.platformVsCompanyBoxes ? (
                      <p className="text-indigo-700 dark:text-indigo-300 font-medium">
                        {copy.breakevenBoxCrossoverCompany(
                          outcome.data.breakeven.platformVsCompanyBoxes.threshold
                        )}
                      </p>
                    ) : (
                      <p>{copy.breakevenBoxNoCrossover}</p>
                    )}
                    {outcome.data.breakeven.platformVsDiyBoxes && (
                      <p className="text-emerald-700 dark:text-emerald-300">
                        {copy.breakevenBoxCrossoverDiy(outcome.data.breakeven.platformVsDiyBoxes.threshold)}
                      </p>
                    )}
                    <p className="text-gray-500 dark:text-gray-400">{copy.breakevenDiyWarn(15)}</p>
                  </div>

                  <BreakevenSvgChart
                    series={outcome.data.breakeven.boxSeries}
                    currentX={outcome.data.boxCount}
                    xUnit={copy.boxUnit}
                    modeNames={copy.modeNames}
                  />

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left border-collapse">
                      <thead>
                        <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                          <th className="py-2 pr-3">{copy.tableBoxesHeader}</th>
                          <th className="py-2 px-3">{copy.modeNames.diy}</th>
                          <th className="py-2 px-3">{copy.modeNames.company}</th>
                          <th className="py-2 pl-3">{copy.modeNames.platform}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {outcome.data.breakeven.boxSeries.map(pt => (
                          <tr
                            key={pt.x}
                            className={`border-b border-gray-100 dark:border-gray-800/60 ${
                              pt.x === outcome.data.boxCount
                                ? 'bg-brand-50/50 dark:bg-brand-950/20 font-semibold'
                                : ''
                            }`}
                          >
                            <td className="py-2 pr-3">
                              {pt.x} {copy.boxUnit}
                            </td>
                            <td className="py-2 px-3">¥{formatMoney(pt.diy)}</td>
                            <td className="py-2 px-3">¥{formatMoney(pt.company)}</td>
                            <td className="py-2 pl-3">¥{formatMoney(pt.platform)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  <div className="text-xs sm:text-sm space-y-1.5 text-gray-700 dark:text-gray-300">
                    {outcome.data.breakeven.distanceCrossovers.length > 0 ? (
                      outcome.data.breakeven.distanceCrossovers.map((c, idx) => (
                        <p key={idx} className="font-medium text-brand-700 dark:text-brand-300">
                          {copy.breakevenDistCrossover(
                            String(c.distanceKm),
                            copy.modeNames[c.beforeCheaper],
                            copy.modeNames[c.afterCheaper]
                          )}
                        </p>
                      ))
                    ) : (
                      <p>{copy.breakevenDistNoCrossover}</p>
                    )}
                  </div>

                  <BreakevenSvgChart
                    series={outcome.data.breakeven.distanceSeries}
                    currentX={outcome.data.distanceKm}
                    xUnit={copy.kmUnit}
                    modeNames={copy.modeNames}
                  />

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left border-collapse">
                      <thead>
                        <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                          <th className="py-2 pr-3">{copy.tableDistHeader}</th>
                          <th className="py-2 px-3">{copy.modeNames.diy}</th>
                          <th className="py-2 px-3">{copy.modeNames.company}</th>
                          <th className="py-2 pl-3">{copy.modeNames.platform}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {outcome.data.breakeven.distanceSeries.map(pt => (
                          <tr
                            key={pt.x}
                            className={`border-b border-gray-100 dark:border-gray-800/60 ${
                              pt.x === outcome.data.distanceKm
                                ? 'bg-brand-50/50 dark:bg-brand-950/20 font-semibold'
                                : ''
                            }`}
                          >
                            <td className="py-2 pr-3">
                              {pt.x} {copy.kmUnit}
                            </td>
                            <td className="py-2 px-3">¥{formatMoney(pt.diy)}</td>
                            <td className="py-2 px-3">¥{formatMoney(pt.company)}</td>
                            <td className="py-2 pl-3">¥{formatMoney(pt.platform)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* Money-Saving Checklist */}
        <div className={cardClass}>
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100">
              <CheckSquare className="w-5 h-5 text-brand-500" />
              <span>{copy.checklistTitle}</span>
            </div>
            <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
              {copy.checklistProgress(checkedCount, copy.checklistItems.length)}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {copy.checklistItems.map(item => {
              const checked = !!checkedTips[item.id]
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleTip(item.id)}
                  className={`text-left p-3.5 rounded-lg border transition-colors flex items-start gap-3 ${
                    checked
                      ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20'
                      : 'border-gray-200 dark:border-gray-800 hover:border-brand-300 dark:hover:border-brand-700'
                  }`}
                >
                  {checked ? (
                    <CheckSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 flex-shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`text-sm font-medium ${
                          checked
                            ? 'line-through text-gray-500 dark:text-gray-400'
                            : 'text-gray-900 dark:text-gray-100'
                        }`}
                      >
                        {item.title}
                      </span>
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300">
                        {item.savingHint}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{item.detail}</p>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Disclaimer */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/40 p-4 text-xs text-gray-600 dark:text-gray-400">
          <div className="font-semibold text-gray-700 dark:text-gray-300 mb-1.5 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-gray-500" />
            <span>{copy.disclaimerTitle}</span>
          </div>
          <ul className="list-disc pl-4 space-y-1">
            {copy.disclaimerBullets.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </div>
      </div>
    </ToolPage>
  )
}
