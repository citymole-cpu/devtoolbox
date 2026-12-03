import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  CITY_TIERS,
  GUESTS_PER_TABLE,
  WEDDING_CATEGORIES,
  WEDDING_PRESETS,
  WEDDING_STYLES,
  WEDDING_TIERS,
  getEffectiveTableUnitPrice,
  getPresetCategoryAmounts,
  parseAndCalculateWeddingBudget,
  resolveGuestMetrics,
  type CityTier,
  type GuestInputMode,
  type WeddingBudgetFailure,
  type WeddingBudgetResult,
  type WeddingBudgetSuccess,
  type WeddingCategoryKey,
  type WeddingErrorCode,
  type WeddingStyle,
  type WeddingTier,
} from '../../lib/weddingBudgetPlanner'
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  Calculator,
  Camera,
  Car,
  CheckCircle2,
  Coins,
  Flower2,
  Gift,
  Heart,
  Info,
  PieChart,
  Plane,
  RotateCcw,
  Scale,
  ShieldAlert,
  Shirt,
  Sparkles,
  Trash2,
  Users,
  Utensils,
  Wallet,
} from 'lucide-react'

const DEFAULT_PRESET = WEDDING_PRESETS[0]

const QUICK_TABLES = [0, 10, 15, 20, 30, 50]
const QUICK_GUESTS = [0, 100, 150, 200, 300, 500]
const QUICK_GIFTS = [300, 500, 800, 1000]

const CATEGORY_STYLES: Record<
  WeddingCategoryKey,
  { stroke: string; dot: string; badge: string }
> = {
  banquet: {
    stroke: '#f43f5e',
    dot: 'bg-rose-500',
    badge: 'text-rose-600 dark:text-rose-400',
  },
  decor: {
    stroke: '#ec4899',
    dot: 'bg-pink-500',
    badge: 'text-pink-600 dark:text-pink-400',
  },
  photo: {
    stroke: '#8b5cf6',
    dot: 'bg-violet-500',
    badge: 'text-violet-600 dark:text-violet-400',
  },
  attire: {
    stroke: '#f59e0b',
    dot: 'bg-amber-500',
    badge: 'text-amber-600 dark:text-amber-400',
  },
  car: {
    stroke: '#3b82f6',
    dot: 'bg-blue-500',
    badge: 'text-blue-600 dark:text-blue-400',
  },
  favors: {
    stroke: '#10b981',
    dot: 'bg-emerald-500',
    badge: 'text-emerald-600 dark:text-emerald-400',
  },
  honeymoon: {
    stroke: '#06b6d4',
    dot: 'bg-cyan-500',
    badge: 'text-cyan-600 dark:text-cyan-400',
  },
}

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatSignedMoney(value: number): string {
  const abs = formatMoney(Math.abs(value))
  if (value > 0.005) return `+${abs}`
  if (value < -0.005) return `-${abs}`
  return formatMoney(0)
}

function getCategoryIcon(key: WeddingCategoryKey) {
  switch (key) {
    case 'banquet':
      return <Utensils className="w-3.5 h-3.5" />
    case 'decor':
      return <Flower2 className="w-3.5 h-3.5" />
    case 'photo':
      return <Camera className="w-3.5 h-3.5" />
    case 'attire':
      return <Shirt className="w-3.5 h-3.5" />
    case 'car':
      return <Car className="w-3.5 h-3.5" />
    case 'favors':
      return <Gift className="w-3.5 h-3.5" />
    case 'honeymoon':
      return <Plane className="w-3.5 h-3.5" />
  }
}

interface UiCopy {
  presetsTitle: string
  presetLabels: Record<string, { title: string; subtitle: string }>
  resetBtn: string
  clearBtn: string
  copyReport: string
  basicInputTitle: string
  guestModeLabel: string
  modeTables: string
  modeGuests: string
  tablesInputLabel: string
  guestsInputLabel: string
  tablesPlaceholder: string
  guestsPlaceholder: string
  guestConversionHint: (tables: number, guests: number) => string
  giftPerGuestLabel: string
  giftPerGuestPlaceholder: string
  giftPerGuestHint: string
  targetBudgetLabel: string
  targetBudgetPlaceholder: string
  targetBudgetHint: string
  tierLabel: string
  tiers: Record<WeddingTier, { name: string; desc: string }>
  tablePriceTag: (price: string) => string
  cityLabel: string
  cities: Record<CityTier, { name: string; desc: string }>
  styleLabel: string
  styles: Record<WeddingStyle, { name: string; desc: string }>
  customSectionTitle: string
  customSectionHint: string
  clearCustomBtn: string
  fillPresetBtn: string
  presetRefTag: (amt: string) => string
  customBadge: string
  presetBadge: string
  categories: Record<WeddingCategoryKey, { name: string; desc: string; riskNote: string }>
  validationTitle: string
  errors: Record<WeddingErrorCode, string>
  zeroGuestsNotice: string
  kpiTotalTitle: string
  kpiTotalOverTarget: (diff: string) => string
  kpiTotalWithinTarget: (diff: string) => string
  kpiTotalPresetBaseline: (preset: string) => string
  kpiPerGuestTitle: string
  kpiPerGuestSub: (perTable: string) => string
  kpiGiftTitle: string
  kpiGiftSubCovered: (surplus: string, pct: string) => string
  kpiGiftSubNet: (net: string, pct: string) => string
  kpiContingencyTitle: string
  kpiContingencySub: (totalWith: string) => string
  donutTitle: string
  donutCenterLabel: string
  donutEmptyNote: string
  tableTitle: string
  colCategory: string
  colSource: string
  colPreset: string
  colActual: string
  colShare: string
  colPerGuest: string
  colStatus: string
  statusOverrunProne: string
  statusOverPreset: (diff: string) => string
  statusNormal: string
  totalRowLabel: string
  contingencyRowLabel: string
  safeTotalRowLabel: string
  giftIncomeRowLabel: string
  netSpendRowLabel: string
  netSurplusLabel: (amt: string) => string
  tierCompareTitle: string
  tierCompareActiveBadge: string
  tierCompareTablePrice: (price: string) => string
  tierComparePresetLabel: string
  tierCompareEffectiveLabel: string
  tierComparePerGuestLabel: string
  tierCompareNetSpendLabel: string
  tierCompareCustomNote: string
  adviceTitle: string
  budgetStatusOverTarget: (total: string, target: string, diff: string, pct: string) => string
  budgetStatusWithinTarget: (total: string, target: string, remain: string) => string
  budgetStatusOverPreset: (total: string, preset: string, diff: string) => string
  budgetStatusNormal: (total: string) => string
  giftAdviceCovered: (gifts: string, total: string, surplus: string) => string
  giftAdvicePartial: (gifts: string, pct: string, net: string, netWithContingency: string) => string
  giftAdviceZero: string
  overrunProneTitle: string
  overrunProneIntro: string
  customOverrunTitle: string
  customOverrunItem: (name: string, actual: string, preset: string, diff: string) => string
  topShareLabel: (items: string) => string
  contingencyAdviceTitle: string
  contingencyAdviceBody: (reserve: string, safeTotal: string) => string
  disclaimerTitle: string
  disclaimerBody: string
  report: {
    header: string
    params: string
    totalBudget: string
    perGuest: string
    giftIncome: string
    netSpend: string
    contingency: string
    safeTotal: string
    breakdownTitle: string
    tierCompareTitle: string
    disclaimer: string
  }
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    presetsTitle: '常见婚礼场景预设（点击一键填入）',
    presetLabels: {
      mid_20_tier2_indoor: {
        title: '20 桌 · 中档 · 二线 · 室内宴会厅',
        subtitle: '200 人 · 参考餐标 ¥3,800/桌',
      },
      simple_10_tier3_indoor: {
        title: '10 桌 · 简约 · 三线及以下 · 室内',
        subtitle: '100 人 · 温馨精简婚礼',
      },
      upscale_25_new1_lawn: {
        title: '25 桌 · 高档 · 新一线 · 户外草坪',
        subtitle: '250 人 · 仪式感户外花艺',
      },
      luxury_50_tier1_hotel: {
        title: '50 桌 · 豪华 · 一线 · 星级酒店',
        subtitle: '500 人 · 盛大高端宴席',
      },
    },
    resetBtn: '恢复默认',
    clearBtn: '清空',
    copyReport: '复制预算报告',
    basicInputTitle: '婚礼规模、档次、城市等级与婚礼形式',
    guestModeLabel: '宾客输入口径',
    modeTables: '按桌数估算',
    modeGuests: '按人数估算',
    tablesInputLabel: '预计宴席桌数（桌）',
    guestsInputLabel: '预计宾客人数（人）',
    tablesPlaceholder: '例如：20（支持输入 0）',
    guestsPlaceholder: '例如：200（支持输入 0）',
    guestConversionHint: (tables, guests) =>
      `当前按每桌 ${GUESTS_PER_TABLE} 人折算：约 ${tables} 桌 / ${guests} 位宾客`,
    giftPerGuestLabel: '预计人均礼金（元/人，可选）',
    giftPerGuestPlaceholder: '例如：500（留空按 0 计算）',
    giftPerGuestHint: '用于预估婚礼总礼金收入与净自付金额',
    targetBudgetLabel: '计划总预算上限（元，可选）',
    targetBudgetPlaceholder: '留空则与系统基准参考预算对比',
    targetBudgetHint: '填写心理预期上限后将自动标出超支差额',
    tierLabel: '婚礼档次（含当前城市与形式折算后每桌参考价）',
    tiers: {
      simple: { name: '简约型', desc: '二线基准 ¥2,200/桌 · 轻布置重温馨' },
      mid: { name: '中档型', desc: '二线基准 ¥3,800/桌 · 主流品质婚宴' },
      upscale: { name: '高档型', desc: '二线基准 ¥6,000/桌 · 定制舞美双机位' },
      luxury: { name: '豪华型', desc: '二线基准 ¥9,800/桌 · 高端酒店与高定礼服' },
    },
    tablePriceTag: price => `约 ¥${price}/桌`,
    cityLabel: '城市消费等级',
    cities: {
      tier1: { name: '一线城市', desc: '系数 1.35×（北上广深等）' },
      new_tier1: { name: '新一线城市', desc: '系数 1.15×（杭蓉宁苏等）' },
      tier2: { name: '二线城市', desc: '系数 1.00×（基准参考）' },
      tier3_below: { name: '三线及以下', desc: '系数 0.80×（性价比高）' },
    },
    styleLabel: '婚礼形式',
    styles: {
      indoor: { name: '室内宴会厅', desc: '经典厅堂 · 流程可控性高' },
      lawn: { name: '户外草坪', desc: '布置与花艺占比提升约 25%' },
      hotel: { name: '星级酒店', desc: '餐标与服务费上浮约 20%' },
      destination: { name: '目的地婚礼', desc: '旅拍与蜜月差旅预算提高' },
    },
    customSectionTitle: '7 大分项预算明细（支持自定义金额覆盖预设）',
    customSectionHint: '留空自动使用系统参考预算；填写任意正数或 0 将覆盖对应分项预设',
    clearCustomBtn: '清空自定义',
    fillPresetBtn: '填入预设参考',
    presetRefTag: amt => `参考: ¥${amt}`,
    customBadge: '自定义',
    presetBadge: '预设',
    categories: {
      banquet: {
        name: '婚宴酒席',
        desc: '菜品桌费、酒水饮料、茶歇及酒店服务费',
        riskNote: '易因临时加桌、酒水升级及开瓶/服务费产生额外支出',
      },
      decor: {
        name: '婚庆布置',
        desc: '司仪主持、灯光舞美、鲜花花艺、舞台搭建与督导',
        riskNote: '真花升级、大型花艺与定制舞美灯光最容易超预算',
      },
      photo: {
        name: '摄影摄像',
        desc: '婚纱照、婚礼当天双机位摄影/摄像与快剪后期',
        riskNote: '增配航拍、同日快剪或精修入册会带来附加费用',
      },
      attire: {
        name: '婚纱礼服',
        desc: '主纱、秀禾/龙凤褂、敬酒服、新郎西装及妆造试纱',
        riskNote: '高定品牌租借、增配礼服及跟妆老师加价较常见',
      },
      car: {
        name: '婚车接亲',
        desc: '头车、跟随车队租赁、车头花装饰及司机红包',
        riskNote: '节假日或豪华车队跨区调度可能收取超时费',
      },
      favors: {
        name: '喜糖请柬',
        desc: '伴手礼盒、喜糖、纸质/电子请柬与签到台小礼品',
        riskNote: '伴手礼单价或数量增加会同步放大总开支',
      },
      honeymoon: {
        name: '蜜月旅行',
        desc: '往返机票交通、度假酒店、餐饮门票与当地体验',
        riskNote: '旺季机酒价格浮动、升房及购物容易突破原定计划',
      },
    },
    validationTitle: '输入参数有误，已拦截异常计算',
    errors: {
      empty_guest_count: '请输入预计宾客桌数或人数（可输入 0）。',
      invalid_guest_count: '宾客桌数/人数必须是有效数字。',
      negative_guest_count: '宾客桌数/人数不能为负数。',
      guest_count_too_large: '输入的宾客规模过大（最多支持 500 桌 / 5,000 人）。',
      invalid_gift_per_guest: '人均礼金必须是有效数字。',
      negative_gift_per_guest: '人均礼金不能为负数。',
      gift_per_guest_too_large: '人均礼金输入过大（上限 100,000 元）。',
      invalid_target_budget: '计划总预算上限必须是有效数字。',
      negative_target_budget: '计划总预算上限不能为负数。',
      target_budget_too_large: '计划总预算上限过大（上限 1 亿元）。',
      invalid_category_amount: '分项自定义金额必须是有效数字。',
      negative_category_amount: '分项自定义金额不能为负数。',
      category_amount_too_large: '单个分项自定义金额过大（上限 1 亿元）。',
    },
    zeroGuestsNotice:
      '当前宾客数为 0：婚宴酒席与喜糖请柬预设自动计为 ¥0.00，预估礼金与人均成本均按 ¥0.00 显示（仍可自由调整仪式布置、旅拍或蜜月等分项）。',
    kpiTotalTitle: '婚礼总预算',
    kpiTotalOverTarget: diff => `超出计划上限 ¥${diff}`,
    kpiTotalWithinTarget: diff => `距计划上限尚余 ¥${diff}`,
    kpiTotalPresetBaseline: preset => `系统参考基准 ¥${preset}`,
    kpiPerGuestTitle: '人均 / 每桌成本',
    kpiPerGuestSub: perTable => `折合每桌 ¥${perTable}`,
    kpiGiftTitle: '预估礼金与净支出',
    kpiGiftSubCovered: (surplus, pct) => `可覆盖预算（覆盖率 ${pct}% · 结余 ¥${surplus}）`,
    kpiGiftSubNet: (net, pct) => `需自付净支出 ¥${net}（覆盖率 ${pct}%）`,
    kpiContingencyTitle: '10% 不可预见预备金',
    kpiContingencySub: totalWith => `建议总资金池 ¥${totalWith}`,
    donutTitle: '7 大分项预算占比环形图',
    donutCenterLabel: '预算总额',
    donutEmptyNote: '当前总预算为 ¥0.00，暂无可绘制的占比分项。',
    tableTitle: '婚礼预算分项明细表',
    colCategory: '预算分项',
    colSource: '来源',
    colPreset: '参考预设 (¥)',
    colActual: '当前预算 (¥)',
    colShare: '占比',
    colPerGuest: '人均分摊 (¥)',
    colStatus: '风险与状态',
    statusOverrunProne: '易超支项',
    statusOverPreset: diff => `高于预设 +¥${diff}`,
    statusNormal: '正常可控',
    totalRowLabel: '预算合计（不含预备金）',
    contingencyRowLabel: '+ 建议预留 10% 不可预见费',
    safeTotalRowLabel: '含预备金安全总预算',
    giftIncomeRowLabel: '- 预估宾客礼金收入',
    netSpendRowLabel: '预估净自付支出（不含预备金）',
    netSurplusLabel: amt => `预计结余 ¥${amt}`,
    tierCompareTitle: '同规模不同婚礼档次预算对比',
    tierCompareActiveBadge: '当前所选',
    tierCompareTablePrice: price => `参考餐标 ¥${price}/桌`,
    tierComparePresetLabel: '参考预算',
    tierCompareEffectiveLabel: '含自定义后',
    tierComparePerGuestLabel: '人均成本',
    tierCompareNetSpendLabel: '预估净支出',
    tierCompareCustomNote: '注：已包含您填写的分项自定义覆盖金额。',
    adviceTitle: '预算分析与防超支建议',
    budgetStatusOverTarget: (total, target, diff, pct) =>
      `当前估算总预算 ¥${total} 已超出计划上限 ¥${target} 约 ¥${diff}（+${pct}%），建议适当精简桌数、控制花艺舞美升级或重新分配分项金额。`,
    budgetStatusWithinTarget: (total, target, remain) =>
      `当前估算总预算 ¥${total} 控制在计划上限 ¥${target} 以内，尚有 ¥${remain} 缓冲空间。`,
    budgetStatusOverPreset: (total, preset, diff) =>
      `当前预算总额 ¥${total} 较系统基准 ¥${preset} 高出 ¥${diff}，主要源于自定义上调项。`,
    budgetStatusNormal: total =>
      `当前估算总预算为 ¥${total}，整体结构处于该档次与城市等级的常规区间。`,
    giftAdviceCovered: (gifts, total, surplus) =>
      `礼金覆盖判断：按当前人数与人均礼金，预计可收回礼金 ¥${gifts}，足以覆盖全部预算 ¥${total}（预计净结余 ¥${surplus}）；仍建议先备足前期定金与尾款现金流。`,
    giftAdvicePartial: (gifts, pct, net, netWithContingency) =>
      `礼金覆盖判断：预计可收回礼金 ¥${gifts}，约覆盖总预算的 ${pct}%，仍需自筹净支出 ¥${net}（若计入 10% 预备金则需自筹 ¥${netWithContingency}）。`,
    giftAdviceZero:
      '礼金覆盖判断：当前预估礼金收入为 ¥0.00，婚礼预算将全部由自有资金承担。',
    overrunProneTitle: '最容易超支的重点分项提醒',
    overrunProneIntro:
      '实际备婚中，婚宴酒席（临时加桌/酒水升级）、婚庆布置（鲜花/舞美加项）、婚纱礼服与蜜月旅行最容易超支，建议签约前锁定清单与服务费口径：',
    customOverrunTitle: '您自定义上调高于参考预设的分项：',
    customOverrunItem: (name, actual, preset, diff) =>
      `${name}：当前 ¥${actual}（高于参考 ¥${preset}，上浮 +¥${diff}）`,
    topShareLabel: items => `当前占比最高的前 3 项：${items}`,
    contingencyAdviceTitle: '建议预留 10% 不可预见费',
    contingencyAdviceBody: (reserve, safeTotal) =>
      `婚礼当天常出现临时加菜、超时费、工作人员红包及伴手礼补单等弹性开支，建议额外预留 ¥${reserve}（10% 不可预见费），将安全总资金池备至 ¥${safeTotal}。`,
    disclaimerTitle: '参考说明',
    disclaimerBody:
      '以上单价、分项比例及人均礼金均为行业常见区间参考估算值，实际费用因城市商圈、酒店档期（旺季/吉日）、品牌套餐及个人选择差异较大，具体请以当地酒店、婚庆及供应商实际报价为准，计算结果仅供参考。',
    report: {
      header: 'DevToolBox 婚礼预算规划报告',
      params: '基础参数',
      totalBudget: '婚礼总预算',
      perGuest: '人均成本',
      giftIncome: '预估礼金收入',
      netSpend: '预估净自付支出',
      contingency: '10% 不可预见预备金',
      safeTotal: '含预备金安全总预算',
      breakdownTitle: '分项明细',
      tierCompareTitle: '各档次参考对比',
      disclaimer: '说明：以上单价与估算均为参考值，实际以当地商家报价为准，结果仅供参考。',
    },
  },
  'en-US': {
    presetsTitle: 'Wedding Scenario Presets (Click to Apply)',
    presetLabels: {
      mid_20_tier2_indoor: {
        title: '20 Tables · Mid-range · Tier-2 · Indoor',
        subtitle: '200 Guests · Ref ¥3,800/table',
      },
      simple_10_tier3_indoor: {
        title: '10 Tables · Simple · Tier-3+ · Indoor',
        subtitle: '100 Guests · Intimate & Budget-friendly',
      },
      upscale_25_new1_lawn: {
        title: '25 Tables · Upscale · New Tier-1 · Lawn',
        subtitle: '250 Guests · Outdoor Floral Ceremony',
      },
      luxury_50_tier1_hotel: {
        title: '50 Tables · Luxury · Tier-1 · Star Hotel',
        subtitle: '500 Guests · Grand Ballroom Banquet',
      },
    },
    resetBtn: 'Reset',
    clearBtn: 'Clear',
    copyReport: 'Copy Report',
    basicInputTitle: 'Scale, Tier, City Level & Wedding Style',
    guestModeLabel: 'Guest Count Mode',
    modeTables: 'By Tables',
    modeGuests: 'By Guests',
    tablesInputLabel: 'Estimated Banquet Tables',
    guestsInputLabel: 'Estimated Guest Count',
    tablesPlaceholder: 'e.g. 20 (supports 0)',
    guestsPlaceholder: 'e.g. 200 (supports 0)',
    guestConversionHint: (tables, guests) =>
      `Converted at ${GUESTS_PER_TABLE} guests/table: ~${tables} tables / ${guests} guests`,
    giftPerGuestLabel: 'Estimated Gift per Guest (CNY, optional)',
    giftPerGuestPlaceholder: 'e.g. 500 (blank = 0)',
    giftPerGuestHint: 'Used to estimate total cash gift income and net out-of-pocket cost',
    targetBudgetLabel: 'Target Budget Cap (CNY, optional)',
    targetBudgetPlaceholder: 'Leave blank to compare against baseline',
    targetBudgetHint: 'Highlights overrun if total exceeds your budget cap',
    tierLabel: 'Wedding Tier (with City & Style Adjusted Table Price)',
    tiers: {
      simple: { name: 'Simple', desc: 'Base ¥2,200/table · Minimalist & warm' },
      mid: { name: 'Mid-range', desc: 'Base ¥3,800/table · Classic mainstream' },
      upscale: { name: 'Upscale', desc: 'Base ¥6,000/table · Custom stage & dual cam' },
      luxury: { name: 'Luxury', desc: 'Base ¥9,800/table · Premium hotel & couture' },
    },
    tablePriceTag: price => `~¥${price}/table`,
    cityLabel: 'City Cost Tier',
    cities: {
      tier1: { name: 'Tier-1 City', desc: '1.35× multiplier' },
      new_tier1: { name: 'New Tier-1', desc: '1.15× multiplier' },
      tier2: { name: 'Tier-2 City', desc: '1.00× baseline' },
      tier3_below: { name: 'Tier-3 & Below', desc: '0.80× multiplier' },
    },
    styleLabel: 'Wedding Style',
    styles: {
      indoor: { name: 'Indoor Banquet Hall', desc: 'Classic hall · predictable pricing' },
      lawn: { name: 'Outdoor Lawn', desc: '~25% higher decor & floral cost' },
      hotel: { name: 'Star Hotel', desc: '~20% higher banquet & service fee' },
      destination: { name: 'Destination Wedding', desc: 'Higher photo & honeymoon travel cost' },
    },
    customSectionTitle: '7-Category Breakdown (Optional Custom Overrides)',
    customSectionHint: 'Leave blank to use preset estimate; enter any value >= 0 to override',
    clearCustomBtn: 'Clear Custom',
    fillPresetBtn: 'Fill Presets',
    presetRefTag: amt => `Ref: ¥${amt}`,
    customBadge: 'Custom',
    presetBadge: 'Preset',
    categories: {
      banquet: {
        name: 'Banquet & Catering',
        desc: 'Tables, dishes, beverages, tea breaks & hotel service fee',
        riskNote: 'Extra tables, upgraded drinks & corkage/service fees often add up',
      },
      decor: {
        name: 'Decor & Planning',
        desc: 'MC, lighting & stage, floral arrangements, setup & coordinator',
        riskNote: 'Fresh flower upgrades and custom lighting easily push costs up',
      },
      photo: {
        name: 'Photo & Video',
        desc: 'Pre-wedding shoot, wedding day dual-cam photo/video & same-day edit',
        riskNote: 'Drone footage, same-day edits, or extra retouched prints add cost',
      },
      attire: {
        name: 'Attire & Makeup',
        desc: 'Wedding gown, traditional attire, evening dress, suit & stylist',
        riskNote: 'Couture rentals, extra outfit changes & trial/senior makeup fees',
      },
      car: {
        name: 'Wedding Cars',
        desc: 'Lead car, convoy rental, car florals & driver gratuities',
        riskNote: 'Peak dates or luxury convoy overtime fees',
      },
      favors: {
        name: 'Favors & Invites',
        desc: 'Guest gift boxes, candies, printed/digital invites & table gifts',
        riskNote: 'Per-guest upgrades scale directly with total guest count',
      },
      honeymoon: {
        name: 'Honeymoon',
        desc: 'Flights, resort accommodation, dining, tickets & experiences',
        riskNote: 'Peak-season flight/hotel swings and room upgrades',
      },
    },
    validationTitle: 'Invalid Input Detected',
    errors: {
      empty_guest_count: 'Please enter the number of tables or guests (0 is allowed).',
      invalid_guest_count: 'Tables / guests must be a valid number.',
      negative_guest_count: 'Tables / guests cannot be negative.',
      guest_count_too_large: 'Guest count exceeds limit (max 500 tables / 5,000 guests).',
      invalid_gift_per_guest: 'Gift per guest must be a valid number.',
      negative_gift_per_guest: 'Gift per guest cannot be negative.',
      gift_per_guest_too_large: 'Gift per guest exceeds limit (max ¥100,000).',
      invalid_target_budget: 'Target budget cap must be a valid number.',
      negative_target_budget: 'Target budget cap cannot be negative.',
      target_budget_too_large: 'Target budget cap exceeds limit (max ¥100,000,000).',
      invalid_category_amount: 'Custom category amount must be a valid number.',
      negative_category_amount: 'Custom category amount cannot be negative.',
      category_amount_too_large: 'Custom category amount exceeds limit (max ¥100,000,000).',
    },
    zeroGuestsNotice:
      'Guest count is 0: Banquet and Favors presets are automatically set to ¥0.00, with ¥0.00 gift income and per-guest cost. You can still adjust ceremony decor, photo, attire, or honeymoon items.',
    kpiTotalTitle: 'Total Wedding Budget',
    kpiTotalOverTarget: diff => `Over target by ¥${diff}`,
    kpiTotalWithinTarget: diff => `¥${diff} under target`,
    kpiTotalPresetBaseline: preset => `Preset baseline ¥${preset}`,
    kpiPerGuestTitle: 'Cost per Guest / Table',
    kpiPerGuestSub: perTable => `¥${perTable} per table`,
    kpiGiftTitle: 'Est. Gifts & Net Spend',
    kpiGiftSubCovered: (surplus, pct) => `Covered (${pct}% · +¥${surplus} surplus)`,
    kpiGiftSubNet: (net, pct) => `Net spend ¥${net} (${pct}% covered)`,
    kpiContingencyTitle: '10% Contingency Reserve',
    kpiContingencySub: totalWith => `Safe total pool ¥${totalWith}`,
    donutTitle: '7-Category Budget Breakdown Chart',
    donutCenterLabel: 'Total Budget',
    donutEmptyNote: 'Total budget is ¥0.00; no chart segments to display.',
    tableTitle: 'Detailed Wedding Budget Breakdown',
    colCategory: 'Category',
    colSource: 'Source',
    colPreset: 'Preset (¥)',
    colActual: 'Current (¥)',
    colShare: 'Share',
    colPerGuest: 'Per Guest (¥)',
    colStatus: 'Status / Risk',
    statusOverrunProne: 'Overrun-prone',
    statusOverPreset: diff => `+¥${diff} vs preset`,
    statusNormal: 'On track',
    totalRowLabel: 'Total Budget (excl. contingency)',
    contingencyRowLabel: '+ Recommended 10% Contingency',
    safeTotalRowLabel: 'Safe Total Budget',
    giftIncomeRowLabel: '- Estimated Guest Cash Gifts',
    netSpendRowLabel: 'Estimated Net Out-of-Pocket',
    netSurplusLabel: amt => `Est. Surplus ¥${amt}`,
    tierCompareTitle: 'Budget Comparison Across Wedding Tiers',
    tierCompareActiveBadge: 'Selected',
    tierCompareTablePrice: price => `Ref ¥${price}/table`,
    tierComparePresetLabel: 'Preset Total',
    tierCompareEffectiveLabel: 'With Overrides',
    tierComparePerGuestLabel: 'Per Guest',
    tierCompareNetSpendLabel: 'Net Spend',
    tierCompareCustomNote: 'Note: Includes your custom category overrides where provided.',
    adviceTitle: 'Budget Insights & Overrun Warnings',
    budgetStatusOverTarget: (total, target, diff, pct) =>
      `Estimated total ¥${total} exceeds your target ¥${target} by ¥${diff} (+${pct}%). Consider trimming table count, simplifying floral/stage upgrades, or rebalancing categories.`,
    budgetStatusWithinTarget: (total, target, remain) =>
      `Estimated total ¥${total} stays within your target cap of ¥${target}, leaving ¥${remain} headroom.`,
    budgetStatusOverPreset: (total, preset, diff) =>
      `Current total ¥${total} is ¥${diff} above the preset baseline ¥${preset} due to custom upward adjustments.`,
    budgetStatusNormal: total =>
      `Estimated total budget is ¥${total}, aligned with typical benchmarks for the selected tier and city.`,
    giftAdviceCovered: (gifts, total, surplus) =>
      `Gift Coverage: Estimated cash gifts of ¥${gifts} can fully cover the ¥${total} budget (estimated surplus ¥${surplus}). Keep upfront deposits ready in cash before the wedding day.`,
    giftAdvicePartial: (gifts, pct, net, netWithContingency) =>
      `Gift Coverage: Estimated gifts of ¥${gifts} cover ~${pct}% of the budget, leaving ¥${net} in net self-funding (or ¥${netWithContingency} including the 10% contingency reserve).`,
    giftAdviceZero:
      'Gift Coverage: Estimated gift income is ¥0.00, so the entire budget will be self-funded.',
    overrunProneTitle: 'High-Risk Overrun Categories',
    overrunProneIntro:
      'Banquet catering (extra tables/drinks), Decor & florals, Attire upgrades, and Honeymoon travel are the top sources of wedding cost overruns. Lock itemized quotes before signing:',
    customOverrunTitle: 'Custom categories exceeding preset estimates:',
    customOverrunItem: (name, actual, preset, diff) =>
      `${name}: ¥${actual} (preset ¥${preset}, +¥${diff})`,
    topShareLabel: items => `Top 3 categories by share: ${items}`,
    contingencyAdviceTitle: 'Reserve a 10% Contingency Buffer',
    contingencyAdviceBody: (reserve, safeTotal) =>
      `Unexpected day-of expenses (extra tables, overtime fees, gratuities, backup favors) are common. Keep ¥${reserve} (10%) in reserve for a safe total fund of ¥${safeTotal}.`,
    disclaimerTitle: 'Reference Disclaimer',
    disclaimerBody:
      'All unit prices, category shares, and gift estimates are reference benchmarks only. Actual wedding costs vary significantly by venue, season, peak dates, and vendor packages. Always verify against local quotes.',
    report: {
      header: 'DevToolBox Wedding Budget Plan Report',
      params: 'Parameters',
      totalBudget: 'Total Budget',
      perGuest: 'Cost per Guest',
      giftIncome: 'Est. Gift Income',
      netSpend: 'Est. Net Spend',
      contingency: '10% Contingency',
      safeTotal: 'Safe Total Budget',
      breakdownTitle: 'Category Breakdown',
      tierCompareTitle: 'Tier Comparison',
      disclaimer: 'Note: Figures are reference estimates only; actual local vendor quotes apply.',
    },
  },
  'ja-JP': {
    presetsTitle: 'よくある結婚式シナリオ（クリックで自動入力）',
    presetLabels: {
      mid_20_tier2_indoor: {
        title: '20卓 · スタンダード · 二線都市 · 屋内会場',
        subtitle: '200名 · 目安 ¥3,800/卓',
      },
      simple_10_tier3_indoor: {
        title: '10卓 · シンプル · 地方都市 · 屋内',
        subtitle: '100名 · アットホーム小規模婚',
      },
      upscale_25_new1_lawn: {
        title: '25卓 · ハイクラス · 新一線 · ガーデン',
        subtitle: '250名 · 屋外フラワー装飾',
      },
      luxury_50_tier1_hotel: {
        title: '50卓 · ラグジュアリー · 一線都市 · 高級ホテル',
        subtitle: '500名 · 大規模バンケット',
      },
    },
    resetBtn: '初期値に戻す',
    clearBtn: 'クリア',
    copyReport: 'レポートをコピー',
    basicInputTitle: '規模・グレード・都市ランク・挙式スタイル',
    guestModeLabel: 'ゲスト入力方式',
    modeTables: '卓数で入力',
    modeGuests: '人数で入力',
    tablesInputLabel: '予定テーブル数（卓）',
    guestsInputLabel: '予定ゲスト人数（名）',
    tablesPlaceholder: '例：20（0も可）',
    guestsPlaceholder: '例：200（0も可）',
    guestConversionHint: (tables, guests) =>
      `1卓 ${GUESTS_PER_TABLE}名換算：約 ${tables} 卓 / ${guests} 名`,
    giftPerGuestLabel: '1人あたり予想ご祝儀（元・任意）',
    giftPerGuestPlaceholder: '例：500（空欄は 0）',
    giftPerGuestHint: 'ご祝儀総額と実質自己負担額の試算に使用します',
    targetBudgetLabel: '予算上限（元・任意）',
    targetBudgetPlaceholder: '空欄時は基準予算と比較',
    targetBudgetHint: '上限を入力すると超過額を自動判定します',
    tierLabel: '結婚式グレード（都市・形式反映後の1卓参考単価）',
    tiers: {
      simple: { name: 'シンプル', desc: '基準 ¥2,200/卓 · 簡素で温かみ重視' },
      mid: { name: 'スタンダード', desc: '基準 ¥3,800/卓 · 標準的な披露宴' },
      upscale: { name: 'ハイクラス', desc: '基準 ¥6,000/卓 · 装花・2カメ撮影充実' },
      luxury: { name: 'ラグジュアリー', desc: '基準 ¥9,800/卓 · 高級ホテル・オーダー衣装' },
    },
    tablePriceTag: price => `約 ¥${price}/卓`,
    cityLabel: '都市物価ランク',
    cities: {
      tier1: { name: '一線都市', desc: '係数 1.35×' },
      new_tier1: { name: '新一線都市', desc: '係数 1.15×' },
      tier2: { name: '二線都市', desc: '係数 1.00×（基準）' },
      tier3_below: { name: '三線以下', desc: '係数 0.80×' },
    },
    styleLabel: '挙式・披露宴スタイル',
    styles: {
      indoor: { name: '屋内バンケット', desc: '定番スタイル · 費用が安定' },
      lawn: { name: 'ガーデン・屋外', desc: '装花・演出費が約 25% 増' },
      hotel: { name: '星付きホテル', desc: '料理・サービス料が約 20% 増' },
      destination: { name: 'リゾート・目的地婚', desc: '撮影・ハネムーン旅費が増加' },
    },
    customSectionTitle: '7大費目別内訳（カスタム金額で上書き可能）',
    customSectionHint: '空欄は参考プリセットを使用。0以上の数値入力で個別上書きできます',
    clearCustomBtn: 'カスタム解除',
    fillPresetBtn: '参考値を反映',
    presetRefTag: amt => `参考: ¥${amt}`,
    customBadge: 'カスタム',
    presetBadge: 'プリセット',
    categories: {
      banquet: {
        name: '披露宴・料理',
        desc: 'コース料理、ドリンク、引菓子、会場サービス料',
        riskNote: '直前の卓数追加やドリンクランクアップで増えやすい項目です',
      },
      decor: {
        name: '装花・会場演出',
        desc: '司会、照明音響、生花装飾、ステージ設営、プランナー',
        riskNote: '生花ボリューム増や特注照明で予算超過が起きやすい項目です',
      },
      photo: {
        name: '写真・映像撮影',
        desc: '前撮り、当日スナップ・ムービー・エンドロール編集',
        riskNote: 'ドローン撮影や当日編集、アルバム追加で費用が上がります',
      },
      attire: {
        name: '衣装・ヘアメイク',
        desc: 'ウェディングドレス、和装/中装、お色直し、タキシード、美容',
        riskNote: 'ブランド衣装や点数追加、リハーサルメイクで増額しがちです',
      },
      car: {
        name: '送迎・ブライダルカー',
        desc: 'メインカー・随行車手配、装花、ドライバー心付け',
        riskNote: '繁忙期や延長料金で追加費用が発生する場合があります',
      },
      favors: {
        name: '引出物・招待状',
        desc: 'ギフトボックス、プチギフト、招待状、受付グッズ',
        riskNote: '単価アップと人数増がそのまま総額に直結します',
      },
      honeymoon: {
        name: 'ハネムーン',
        desc: '航空券、宿泊ホテル、現地食事・観光費用',
        riskNote: '繁忙期の航空券・宿泊費高騰や客室アップグレードに注意',
      },
    },
    validationTitle: '入力値エラーのため計算を停止しました',
    errors: {
      empty_guest_count: '予定卓数またはゲスト人数を入力してください（0も入力可）。',
      invalid_guest_count: '卓数・人数は有効な数値で入力してください。',
      negative_guest_count: '卓数・人数に負の値は指定できません。',
      guest_count_too_large: '規模が大きすぎます（上限 500卓 / 5,000名）。',
      invalid_gift_per_guest: '1人あたりご祝儀は有効な数値で入力してください。',
      negative_gift_per_guest: 'ご祝儀単価に負の値は指定できません。',
      gift_per_guest_too_large: 'ご祝儀単価が大きすぎます（上限 ¥100,000）。',
      invalid_target_budget: '予算上限は有効な数値で入力してください。',
      negative_target_budget: '予算上限に負の値は指定できません。',
      target_budget_too_large: '予算上限が大きすぎます（上限 1億元）。',
      invalid_category_amount: '費目カスタム金額は有効な数値で入力してください。',
      negative_category_amount: '費目カスタム金額に負の値は指定できません。',
      category_amount_too_large: '単一費目の金額が大きすぎます（上限 1億元）。',
    },
    zeroGuestsNotice:
      'ゲスト数 0名：披露宴・料理および引出物・招待状の参考値は ¥0.00、ご祝儀収入・1人あたりコストも ¥0.00 として算出します（挙式演出・撮影・衣装・ハネムーン等は調整可能）。',
    kpiTotalTitle: '結婚式総予算',
    kpiTotalOverTarget: diff => `予算上限を ¥${diff} 超過`,
    kpiTotalWithinTarget: diff => `予算上限まで残り ¥${diff}`,
    kpiTotalPresetBaseline: preset => `参考基準 ¥${preset}`,
    kpiPerGuestTitle: '1人あたり / 1卓あたり',
    kpiPerGuestSub: perTable => `1卓あたり ¥${perTable}`,
    kpiGiftTitle: '予想ご祝儀と実質負担',
    kpiGiftSubCovered: (surplus, pct) => `予算をカバー（カバー率 ${pct}% · 余剰 ¥${surplus}）`,
    kpiGiftSubNet: (net, pct) => `実質自己負担 ¥${net}（カバー率 ${pct}%）`,
    kpiContingencyTitle: '10% 予備費目安',
    kpiContingencySub: totalWith => `推奨総資金 ¥${totalWith}`,
    donutTitle: '7大費目構成比ドーナツグラフ',
    donutCenterLabel: '総予算',
    donutEmptyNote: '総予算が ¥0.00 のためグラフは表示されません。',
    tableTitle: '結婚式費目別明細テーブル',
    colCategory: '費目',
    colSource: '種別',
    colPreset: '参考値 (¥)',
    colActual: '現在予算 (¥)',
    colShare: '構成比',
    colPerGuest: '1人あたり (¥)',
    colStatus: 'リスク・状態',
    statusOverrunProne: '超過注意',
    statusOverPreset: diff => `参考比 +¥${diff}`,
    statusNormal: '適正範囲',
    totalRowLabel: '予算合計（予備費除く）',
    contingencyRowLabel: '+ 推奨 10% 予備費',
    safeTotalRowLabel: '予備費込み安全総予算',
    giftIncomeRowLabel: '- 予想ご祝儀収入',
    netSpendRowLabel: '実質自己負担額（予備費除く）',
    netSurplusLabel: amt => `予想黒字 ¥${amt}`,
    tierCompareTitle: '同規模・各グレード別予算比較',
    tierCompareActiveBadge: '選択中',
    tierCompareTablePrice: price => `参考 ¥${price}/卓`,
    tierComparePresetLabel: '参考合計',
    tierCompareEffectiveLabel: 'カスタム反映後',
    tierComparePerGuestLabel: '1人あたり',
    tierCompareNetSpendLabel: '実質負担',
    tierCompareCustomNote: '※ 入力済みのカスタム上書き金額を反映しています。',
    adviceTitle: '予算分析と超過防止アドバイス',
    budgetStatusOverTarget: (total, target, diff, pct) =>
      `現在の総予算 ¥${total} は目標上限 ¥${target} を ¥${diff}（+${pct}%）上回っています。卓数や演出グレードの見直しをご検討ください。`,
    budgetStatusWithinTarget: (total, target, remain) =>
      `現在の総予算 ¥${total} は目標上限 ¥${target} 以内に収まっており、¥${remain} の余裕があります。`,
    budgetStatusOverPreset: (total, preset, diff) =>
      `カスタム増額により、現在の総予算 ¥${total} は基準参考額 ¥${preset} より ¥${diff} 高くなっています。`,
    budgetStatusNormal: total =>
      `現在の試算総予算は ¥${total} で、選択したグレード・都市の標準的な水準です。`,
    giftAdviceCovered: (gifts, total, surplus) =>
      `ご祝儀カバー判定：予想ご祝儀 ¥${gifts} で総予算 ¥${total} をカバー可能（予想余剰 ¥${surplus}）です。ただし契約時の手付金・中間金用の現金は事前に確保してください。`,
    giftAdvicePartial: (gifts, pct, net, netWithContingency) =>
      `ご祝儀カバー判定：予想ご祝儀 ¥${gifts} は総予算の約 ${pct}% をカバーし、実質自己負担は ¥${net}（10% 予備費込みで ¥${netWithContingency}）となります。`,
    giftAdviceZero:
      'ご祝儀カバー判定：ご祝儀収入が ¥0.00 のため、全額自己資金での準備となります。',
    overrunProneTitle: '予算超過しやすい主要費目への注意',
    overrunProneIntro:
      '実際の準備では、披露宴料理（追加卓・飲物）、装花・演出、衣装ランクアップ、ハネムーン費用が膨らみやすいため、契約前に明細とサービス料条件を確認しましょう：',
    customOverrunTitle: '参考値より上乗せされているカスタム費目：',
    customOverrunItem: (name, actual, preset, diff) =>
      `${name}：¥${actual}（参考 ¥${preset} 比 +¥${diff}）`,
    topShareLabel: items => `構成比上位 3 費目：${items}`,
    contingencyAdviceTitle: '10% 予備費の確保をおすすめします',
    contingencyAdviceBody: (reserve, safeTotal) =>
      `当日の追加注文・延長料金・心付け・予備ギフト等に備え、¥${reserve}（10% 予備費）を含めた ¥${safeTotal} を準備しておくと安心です。`,
    disclaimerTitle: 'ご注意（参考値）',
    disclaimerBody:
      '表示される単価・割合・ご祝儀目安は一般的な参考値であり、実際の費用は会場・日程（吉日・繁忙期）・プラン内容により大きく異なります。必ず各会場・業者の正式見積りをご確認ください。',
    report: {
      header: 'DevToolBox 結婚式予算プランレポート',
      params: '基本条件',
      totalBudget: '結婚式総予算',
      perGuest: '1人あたりコスト',
      giftIncome: '予想ご祝儀収入',
      netSpend: '実質自己負担額',
      contingency: '10% 予備費',
      safeTotal: '予備費込み安全総予算',
      breakdownTitle: '費目別内訳',
      tierCompareTitle: 'グレード別比較',
      disclaimer: '※ 本試算は参考値です。実際の費用は現地の正式見積りに準じます。',
    },
  },
}

export default function WeddingBudgetPlanner() {
  const { language } = useI18n()
  const ui = UI_COPY[language]

  const [guestMode, setGuestMode] = useState<GuestInputMode>(DEFAULT_PRESET.guestMode)
  const [guestCountValue, setGuestCountValue] = useState<string>(DEFAULT_PRESET.guestCountValue)
  const [tier, setTier] = useState<WeddingTier>(DEFAULT_PRESET.tier)
  const [cityTier, setCityTier] = useState<CityTier>(DEFAULT_PRESET.cityTier)
  const [style, setStyle] = useState<WeddingStyle>(DEFAULT_PRESET.style)
  const [giftPerGuest, setGiftPerGuest] = useState<string>(DEFAULT_PRESET.giftPerGuest)
  const [targetBudget, setTargetBudget] = useState<string>(DEFAULT_PRESET.targetBudget)
  const [customCategories, setCustomCategories] = useState<Record<WeddingCategoryKey, string>>({
    banquet: '',
    decor: '',
    photo: '',
    attire: '',
    car: '',
    favors: '',
    honeymoon: '',
  })

  const response = useMemo(() => {
    return parseAndCalculateWeddingBudget({
      guestMode,
      guestCountValue,
      tier,
      cityTier,
      style,
      giftPerGuest,
      targetBudget,
      customCategories,
    })
  }, [guestMode, guestCountValue, tier, cityTier, style, giftPerGuest, targetBudget, customCategories])

  const livePresets = useMemo(() => {
    const num = Number(guestCountValue.trim())
    const validGuestNum = Number.isFinite(num) && num >= 0 ? num : 0
    const { effectiveTables, effectiveGuests } = resolveGuestMetrics(guestMode, validGuestNum)
    return getPresetCategoryAmounts(effectiveTables, effectiveGuests, tier, cityTier, style)
  }, [guestMode, guestCountValue, tier, cityTier, style])

  const liveConversion = useMemo(() => {
    const num = Number(guestCountValue.trim())
    if (!Number.isFinite(num) || num < 0) {
      return { tables: 0, guests: 0 }
    }
    const { effectiveTables, effectiveGuests } = resolveGuestMetrics(guestMode, num)
    return { tables: effectiveTables, guests: effectiveGuests }
  }, [guestMode, guestCountValue])

  const donutData = useMemo(() => {
    if (!response.ok) return null
    const res = response.result
    const total = res.totalBudget
    const segments = res.categories.map(cat => ({
      key: cat.key,
      label: ui.categories[cat.key].name,
      amount: cat.actualAmount,
      ratio: total > 0 ? cat.actualAmount / total : 0,
      isCustom: cat.isCustom,
      ...CATEGORY_STYLES[cat.key],
    }))
    return { total, segments }
  }, [response, ui])

  const reportText = useMemo(() => {
    if (!response.ok) return ''
    const r: WeddingBudgetResult = response.result
    const lines = [
      ui.report.header,
      `${ui.report.params}: ${r.effectiveTables} tables / ${r.effectiveGuests} guests | ${ui.tiers[r.tier].name} | ${ui.cities[r.cityTier].name} | ${ui.styles[r.style].name}`,
      `${ui.report.totalBudget}: ¥${formatMoney(r.totalBudget)}`,
      `${ui.report.perGuest}: ¥${formatMoney(r.costPerGuest)}`,
      `${ui.report.giftIncome}: ¥${formatMoney(r.estimatedGiftIncome)} (${r.giftCoveragePct.toFixed(1)}%)`,
      `${ui.report.netSpend}: ¥${formatMoney(r.netSpend)}`,
      `${ui.report.contingency}: ¥${formatMoney(r.contingencyReserve)}`,
      `${ui.report.safeTotal}: ¥${formatMoney(r.totalWithContingency)}`,
      '',
      ui.report.breakdownTitle + ':',
      ...r.categories.map(
        c =>
          `- ${ui.categories[c.key].name}: ¥${formatMoney(c.actualAmount)} (${c.sharePct.toFixed(1)}%, ${c.isCustom ? ui.customBadge : ui.presetBadge})`
      ),
      '',
      ui.report.tierCompareTitle + ':',
      ...r.tierComparison.map(
        t =>
          `- ${ui.tiers[t.tier].name}: ¥${formatMoney(t.effectiveTotal)} (¥${formatMoney(t.tableUnitPrice)}/table)`
      ),
      '',
      ui.report.disclaimer,
    ]
    return lines.join('\n')
  }, [response, ui])

  const handleApplyPreset = (presetId: string) => {
    const p = WEDDING_PRESETS.find(item => item.id === presetId)
    if (!p) return
    setGuestMode(p.guestMode)
    setGuestCountValue(p.guestCountValue)
    setTier(p.tier)
    setCityTier(p.cityTier)
    setStyle(p.style)
    setGiftPerGuest(p.giftPerGuest)
    setTargetBudget(p.targetBudget)
    setCustomCategories({
      banquet: '',
      decor: '',
      photo: '',
      attire: '',
      car: '',
      favors: '',
      honeymoon: '',
    })
  }

  const handleReset = () => {
    handleApplyPreset(DEFAULT_PRESET.id)
  }

  const handleClear = () => {
    setGuestCountValue('')
    setGiftPerGuest('')
    setTargetBudget('')
    setCustomCategories({
      banquet: '',
      decor: '',
      photo: '',
      attire: '',
      car: '',
      favors: '',
      honeymoon: '',
    })
  }

  const handleClearCustom = () => {
    setCustomCategories({
      banquet: '',
      decor: '',
      photo: '',
      attire: '',
      car: '',
      favors: '',
      honeymoon: '',
    })
  }

  const handleFillPreset = () => {
    setCustomCategories({
      banquet: String(livePresets.banquet),
      decor: String(livePresets.decor),
      photo: String(livePresets.photo),
      attire: String(livePresets.attire),
      car: String(livePresets.car),
      favors: String(livePresets.favors),
      honeymoon: String(livePresets.honeymoon),
    })
  }

  const handleSwitchGuestMode = (nextMode: GuestInputMode) => {
    if (nextMode === guestMode) return
    const parsed = Number(guestCountValue.trim())
    if (Number.isFinite(parsed) && parsed >= 0) {
      if (nextMode === 'guests') {
        setGuestCountValue(String(Math.round(parsed * GUESTS_PER_TABLE)))
      } else {
        setGuestCountValue(String(parsed === 0 ? 0 : Math.ceil(parsed / GUESTS_PER_TABLE)))
      }
    }
    setGuestMode(nextMode)
  }

  const failure: WeddingBudgetFailure | null = response.ok
    ? null
    : (response as WeddingBudgetFailure)
  const okResult: WeddingBudgetSuccess['result'] | null = response.ok
    ? (response as WeddingBudgetSuccess).result
    : null

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* Presets & Actions */}
        <div className="card p-4 sm:p-5 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-200">
              <Sparkles className="w-4 h-4 text-rose-500" />
              <span>{ui.presetsTitle}</span>
            </div>
            <div className="flex items-center gap-2">
              {okResult && <CopyButton text={reportText} label={ui.copyReport} />}
              <button
                type="button"
                onClick={handleReset}
                className="btn-secondary text-xs inline-flex items-center gap-1.5 px-3 py-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {ui.resetBtn}
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="btn-secondary text-xs inline-flex items-center gap-1.5 px-3 py-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {ui.clearBtn}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {WEDDING_PRESETS.map(p => {
              const info = ui.presetLabels[p.id]
              const isSelected =
                guestMode === p.guestMode &&
                guestCountValue === p.guestCountValue &&
                tier === p.tier &&
                cityTier === p.cityTier &&
                style === p.style &&
                giftPerGuest === p.giftPerGuest
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleApplyPreset(p.id)}
                  className={`text-left p-3 rounded-xl border transition-all ${
                    isSelected
                      ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/30 ring-1 ring-rose-500/30'
                      : 'border-gray-200 dark:border-gray-800 hover:border-rose-300 dark:hover:border-rose-700 bg-white dark:bg-gray-900'
                  }`}
                >
                  <div className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                    {info.title}
                  </div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                    {info.subtitle}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Basic Parameters */}
        <div className="card p-5 flex flex-col gap-5">
          <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100">
            <Heart className="w-4 h-4 text-rose-500" />
            <h2>{ui.basicInputTitle}</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Guest Mode + Count */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  {guestMode === 'tables' ? ui.tablesInputLabel : ui.guestsInputLabel}
                </label>
                <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 p-0.5">
                  <button
                    type="button"
                    onClick={() => handleSwitchGuestMode('tables')}
                    className={`px-2 py-0.5 text-[11px] font-medium rounded-md transition-colors ${
                      guestMode === 'tables'
                        ? 'bg-white dark:bg-gray-800 text-rose-600 dark:text-rose-400 shadow-sm'
                        : 'text-gray-500 dark:text-gray-400'
                    }`}
                  >
                    {ui.modeTables}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchGuestMode('guests')}
                    className={`px-2 py-0.5 text-[11px] font-medium rounded-md transition-colors ${
                      guestMode === 'guests'
                        ? 'bg-white dark:bg-gray-800 text-rose-600 dark:text-rose-400 shadow-sm'
                        : 'text-gray-500 dark:text-gray-400'
                    }`}
                  >
                    {ui.modeGuests}
                  </button>
                </div>
              </div>
              <input
                type="text"
                inputMode="decimal"
                value={guestCountValue}
                onChange={e => setGuestCountValue(e.target.value)}
                placeholder={guestMode === 'tables' ? ui.tablesPlaceholder : ui.guestsPlaceholder}
                className={`input font-mono ${
                  failure?.errorField === 'guestCountValue'
                    ? 'border-rose-500 focus:ring-rose-500'
                    : ''
                }`}
              />
              <div className="flex flex-wrap gap-1.5 mt-0.5">
                {(guestMode === 'tables' ? QUICK_TABLES : QUICK_GUESTS).map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setGuestCountValue(String(v))}
                    className={`px-2 py-0.5 text-xs rounded-md border font-mono transition-colors ${
                      guestCountValue.trim() === String(v)
                        ? 'border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                        : 'border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {ui.guestConversionHint(liveConversion.tables, liveConversion.guests)}
              </span>
            </div>

            {/* Gift per Guest */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {ui.giftPerGuestLabel}
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={giftPerGuest}
                onChange={e => setGiftPerGuest(e.target.value)}
                placeholder={ui.giftPerGuestPlaceholder}
                className={`input font-mono ${
                  failure?.errorField === 'giftPerGuest'
                    ? 'border-rose-500 focus:ring-rose-500'
                    : ''
                }`}
              />
              <div className="flex flex-wrap gap-1.5 mt-0.5">
                {QUICK_GIFTS.map(v => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setGiftPerGuest(String(v))}
                    className={`px-2 py-0.5 text-xs rounded-md border font-mono transition-colors ${
                      giftPerGuest.trim() === String(v)
                        ? 'border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                        : 'border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    ¥{v}
                  </button>
                ))}
              </div>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {ui.giftPerGuestHint}
              </span>
            </div>

            {/* Target Budget Cap */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {ui.targetBudgetLabel}
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={targetBudget}
                onChange={e => setTargetBudget(e.target.value)}
                placeholder={ui.targetBudgetPlaceholder}
                className={`input font-mono ${
                  failure?.errorField === 'targetBudget'
                    ? 'border-rose-500 focus:ring-rose-500'
                    : ''
                }`}
              />
              <span className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {ui.targetBudgetHint}
              </span>
            </div>
          </div>

          {/* Tier Selection */}
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              {ui.tierLabel}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {WEDDING_TIERS.map(t => {
                const active = tier === t.key
                const effectivePrice = getEffectiveTableUnitPrice(t.key, cityTier, style)
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setTier(t.key)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      active
                        ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/30 ring-1 ring-rose-500/30'
                        : 'border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {ui.tiers[t.key].name}
                      </span>
                      <span className="text-xs font-mono font-bold text-rose-600 dark:text-rose-400">
                        {ui.tablePriceTag(formatMoney(effectivePrice))}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      {ui.tiers[t.key].desc}
                    </p>
                  </button>
                )
              })}
            </div>
          </div>

          {/* City Tier & Wedding Style */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {ui.cityLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {CITY_TIERS.map(c => {
                  const active = cityTier === c.key
                  return (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => setCityTier(c.key)}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        active
                          ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/30 ring-1 ring-rose-500/30'
                          : 'border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700'
                      }`}
                    >
                      <div className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                        {ui.cities[c.key].name}
                      </div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                        {ui.cities[c.key].desc}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {ui.styleLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {WEDDING_STYLES.map(s => {
                  const active = style === s.key
                  return (
                    <button
                      key={s.key}
                      type="button"
                      onClick={() => setStyle(s.key)}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        active
                          ? 'border-rose-500 bg-rose-50/70 dark:bg-rose-950/30 ring-1 ring-rose-500/30'
                          : 'border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-900 dark:text-gray-100">
                        <Building2 className="w-3.5 h-3.5 text-rose-500 flex-shrink-0" />
                        <span>{ui.styles[s.key].name}</span>
                      </div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                        {ui.styles[s.key].desc}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        {/* 7-Category Custom Overrides */}
        <div className="card p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100">
                <Calculator className="w-4 h-4 text-rose-500" />
                <h3>{ui.customSectionTitle}</h3>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {ui.customSectionHint}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleFillPreset}
                className="btn-secondary text-xs px-3 py-1.5"
              >
                {ui.fillPresetBtn}
              </button>
              <button
                type="button"
                onClick={handleClearCustom}
                className="btn-secondary text-xs px-3 py-1.5"
              >
                {ui.clearCustomBtn}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
            {WEDDING_CATEGORIES.map(cat => {
              const valueStr = customCategories[cat.key]
              const isCustom = valueStr.trim() !== ''
              const hasErr = failure?.errorField === cat.key
              const presetVal = livePresets[cat.key]
              return (
                <div
                  key={cat.key}
                  className={`p-3.5 rounded-xl border flex flex-col gap-2 ${
                    hasErr
                      ? 'border-rose-500 bg-rose-50/40 dark:bg-rose-950/20'
                      : isCustom
                        ? 'border-rose-300 dark:border-rose-700 bg-rose-50/30 dark:bg-rose-950/15'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-gray-900 dark:text-gray-100">
                      <span className={CATEGORY_STYLES[cat.key].badge}>
                        {getCategoryIcon(cat.key)}
                      </span>
                      <span>{ui.categories[cat.key].name}</span>
                    </div>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                        isCustom
                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300'
                          : 'bg-gray-200/80 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                      }`}
                    >
                      {isCustom ? ui.customBadge : ui.presetBadge}
                    </span>
                  </div>

                  <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed min-h-[2rem]">
                    {ui.categories[cat.key].desc}
                  </p>

                  <input
                    type="text"
                    inputMode="decimal"
                    value={valueStr}
                    onChange={e =>
                      setCustomCategories(prev => ({ ...prev, [cat.key]: e.target.value }))
                    }
                    placeholder={String(presetVal)}
                    className="input font-mono text-sm"
                  />

                  <div className="flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400 font-mono">
                    <span>{ui.presetRefTag(formatMoney(presetVal))}</span>
                    {cat.overrunProne && (
                      <span className="font-sans text-amber-600 dark:text-amber-400">
                        {ui.statusOverrunProne}
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Validation Error */}
        {failure && (
          <div className="card p-4 border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-semibold text-rose-800 dark:text-rose-300">
                {ui.validationTitle}
              </div>
              <p className="text-sm text-rose-700 dark:text-rose-400 mt-0.5">
                {ui.errors[failure.error]}
              </p>
            </div>
          </div>
        )}

        {/* Results */}
        {okResult && (
          <>
            {okResult.isZeroGuests && (
              <div className="card p-4 border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-amber-800 dark:text-amber-300">
                  {ui.zeroGuestsNotice}
                </p>
              </div>
            )}

            {/* 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Total Budget */}
              <div
                className={`card p-4 flex flex-col gap-1.5 ${
                  okResult.isOverTarget
                    ? 'border-rose-300 dark:border-rose-800 bg-rose-50/30 dark:bg-rose-950/20'
                    : ''
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {ui.kpiTotalTitle}
                  </span>
                  <Wallet className="w-4 h-4 text-rose-500" />
                </div>
                <div
                  className={`text-2xl font-extrabold font-mono ${
                    okResult.isOverTarget
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-gray-900 dark:text-gray-100'
                  }`}
                >
                  ¥{formatMoney(okResult.totalBudget)}
                </div>
                <span
                  className={`text-xs ${
                    okResult.isOverTarget
                      ? 'text-rose-600 dark:text-rose-400 font-medium'
                      : 'text-gray-500 dark:text-gray-400'
                  }`}
                >
                  {okResult.targetBudget !== null && okResult.overrunVsTarget !== null
                    ? okResult.overrunVsTarget > 0.005
                      ? ui.kpiTotalOverTarget(formatMoney(okResult.overrunVsTarget))
                      : ui.kpiTotalWithinTarget(formatMoney(Math.abs(okResult.overrunVsTarget)))
                    : ui.kpiTotalPresetBaseline(formatMoney(okResult.presetTotal))}
                </span>
              </div>

              {/* Cost Per Guest / Table */}
              <div className="card p-4 flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {ui.kpiPerGuestTitle}
                  </span>
                  <Users className="w-4 h-4 text-blue-500" />
                </div>
                <div className="text-2xl font-extrabold font-mono text-gray-900 dark:text-gray-100">
                  ¥{formatMoney(okResult.costPerGuest)}
                </div>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiPerGuestSub(formatMoney(okResult.costPerTable))}
                </span>
              </div>

              {/* Gift Income & Net Spend */}
              <div className="card p-4 flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {ui.kpiGiftTitle}
                  </span>
                  <Coins className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="text-2xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400">
                  ¥{formatMoney(okResult.estimatedGiftIncome)}
                </div>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {okResult.netSpend <= 0
                    ? ui.kpiGiftSubCovered(
                        formatMoney(Math.abs(okResult.netSpend)),
                        okResult.giftCoveragePct.toFixed(1)
                      )
                    : ui.kpiGiftSubNet(
                        formatMoney(okResult.netSpend),
                        okResult.giftCoveragePct.toFixed(1)
                      )}
                </span>
              </div>

              {/* 10% Contingency */}
              <div className="card p-4 flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {ui.kpiContingencyTitle}
                  </span>
                  <ShieldAlert className="w-4 h-4 text-amber-500" />
                </div>
                <div className="text-2xl font-extrabold font-mono text-amber-600 dark:text-amber-400">
                  ¥{formatMoney(okResult.contingencyReserve)}
                </div>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiContingencySub(formatMoney(okResult.totalWithContingency))}
                </span>
              </div>
            </div>

            {/* Donut Chart */}
            <div className="card p-5 flex flex-col gap-4">
              <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100">
                <PieChart className="w-4 h-4 text-rose-500" />
                <h3>{ui.donutTitle}</h3>
              </div>

              {donutData && donutData.total <= 0 ? (
                <p className="text-sm text-gray-500 dark:text-gray-400 py-6 text-center">
                  {ui.donutEmptyNote}
                </p>
              ) : (
                donutData && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                    <div className="lg:col-span-4 flex items-center justify-center">
                      <div className="relative w-52 h-52">
                        <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
                          <circle
                            cx="70"
                            cy="70"
                            r="54"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="18"
                            className="text-gray-100 dark:text-gray-800"
                          />
                          {(() => {
                            const circumference = 2 * Math.PI * 54
                            let offset = 0
                            return donutData.segments
                              .filter(seg => seg.ratio > 0)
                              .map(seg => {
                                const segLen = circumference * seg.ratio
                                const dashArray = `${segLen} ${Math.max(0, circumference - segLen)}`
                                const dashOffset = -offset
                                offset += segLen
                                return (
                                  <circle
                                    key={seg.key}
                                    cx="70"
                                    cy="70"
                                    r="54"
                                    fill="none"
                                    stroke={seg.stroke}
                                    strokeWidth="18"
                                    strokeDasharray={dashArray}
                                    strokeDashoffset={dashOffset}
                                  />
                                )
                              })
                          })()}
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
                          <span className="text-[11px] text-gray-500 dark:text-gray-400">
                            {ui.donutCenterLabel}
                          </span>
                          <span className="text-sm font-extrabold font-mono text-gray-900 dark:text-gray-100 mt-0.5">
                            ¥{formatMoney(donutData.total)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {donutData.segments.map(seg => (
                        <div
                          key={seg.key}
                          className="flex items-center justify-between gap-2 p-3 rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${seg.dot}`} />
                            <span className="text-xs font-medium text-gray-700 dark:text-gray-300 truncate">
                              {seg.label}
                            </span>
                            {seg.isCustom && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300 flex-shrink-0">
                                {ui.customBadge}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 font-mono text-xs flex-shrink-0">
                            <span className="font-semibold text-gray-900 dark:text-gray-100">
                              ¥{formatMoney(seg.amount)}
                            </span>
                            <span className="text-gray-500 dark:text-gray-400 w-12 text-right">
                              {(seg.ratio * 100).toFixed(1)}%
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              )}
            </div>

            {/* Breakdown Table */}
            <div className="card p-5 flex flex-col gap-3">
              <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.tableTitle}
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2.5 px-3 text-left font-medium">{ui.colCategory}</th>
                      <th className="py-2.5 px-3 text-center font-medium">{ui.colSource}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colPreset}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colActual}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colShare}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colPerGuest}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colStatus}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                    {okResult.categories.map(cat => (
                      <tr
                        key={cat.key}
                        className={
                          cat.isOverPreset
                            ? 'bg-rose-50/50 dark:bg-rose-950/20'
                            : 'hover:bg-gray-50/70 dark:hover:bg-gray-900/40'
                        }
                      >
                        <td className="py-2.5 px-3 font-medium text-gray-900 dark:text-gray-100">
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-2 h-2 rounded-full flex-shrink-0 ${CATEGORY_STYLES[cat.key].dot}`}
                            />
                            <span>{ui.categories[cat.key].name}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span
                            className={`text-[11px] px-2 py-0.5 rounded font-medium ${
                              cat.isCustom
                                ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-300'
                                : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                            }`}
                          >
                            {cat.isCustom ? ui.customBadge : ui.presetBadge}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-gray-600 dark:text-gray-400">
                          {formatMoney(cat.presetAmount)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold text-gray-900 dark:text-gray-100">
                          {formatMoney(cat.actualAmount)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-gray-700 dark:text-gray-300">
                          {cat.sharePct.toFixed(1)}%
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-gray-600 dark:text-gray-400">
                          {formatMoney(cat.perGuest)}
                        </td>
                        <td className="py-2.5 px-3 text-right text-xs">
                          {cat.isOverPreset ? (
                            <span className="text-rose-600 dark:text-rose-400 font-medium">
                              {ui.statusOverPreset(formatMoney(cat.diffFromPreset))}
                            </span>
                          ) : cat.overrunProne ? (
                            <span className="text-amber-600 dark:text-amber-400 font-medium">
                              {ui.statusOverrunProne}
                            </span>
                          ) : (
                            <span className="text-gray-500 dark:text-gray-400">
                              {ui.statusNormal}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="border-t-2 border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/40 font-mono text-sm">
                    <tr>
                      <td
                        colSpan={2}
                        className="py-2.5 px-3 font-sans font-semibold text-gray-900 dark:text-gray-100"
                      >
                        {ui.totalRowLabel}
                      </td>
                      <td className="py-2.5 px-3 text-right text-gray-600 dark:text-gray-400">
                        {formatMoney(okResult.presetTotal)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-gray-900 dark:text-gray-100">
                        {formatMoney(okResult.totalBudget)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold text-gray-700 dark:text-gray-300">
                        {okResult.totalBudget > 0 ? '100.0%' : '0.0%'}
                      </td>
                      <td className="py-2.5 px-3 text-right text-gray-700 dark:text-gray-300">
                        {formatMoney(okResult.costPerGuest)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-sans text-xs text-gray-500 dark:text-gray-400">
                        {formatSignedMoney(okResult.overrunVsPreset)}
                      </td>
                    </tr>
                    <tr>
                      <td
                        colSpan={3}
                        className="py-2 px-3 font-sans text-xs text-amber-700 dark:text-amber-400"
                      >
                        {ui.contingencyRowLabel}
                      </td>
                      <td className="py-2 px-3 text-right text-xs font-semibold text-amber-700 dark:text-amber-400">
                        {formatMoney(okResult.contingencyReserve)}
                      </td>
                      <td colSpan={3} />
                    </tr>
                    <tr>
                      <td
                        colSpan={3}
                        className="py-2 px-3 font-sans font-semibold text-gray-800 dark:text-gray-200"
                      >
                        {ui.safeTotalRowLabel}
                      </td>
                      <td className="py-2 px-3 text-right font-bold text-gray-900 dark:text-gray-100">
                        {formatMoney(okResult.totalWithContingency)}
                      </td>
                      <td colSpan={3} />
                    </tr>
                    <tr>
                      <td
                        colSpan={3}
                        className="py-2 px-3 font-sans text-xs text-emerald-700 dark:text-emerald-400"
                      >
                        {ui.giftIncomeRowLabel}
                      </td>
                      <td className="py-2 px-3 text-right text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        -{formatMoney(okResult.estimatedGiftIncome)}
                      </td>
                      <td colSpan={3} className="py-2 px-3 text-right font-sans text-xs text-emerald-600 dark:text-emerald-400">
                        {okResult.giftCoveragePct.toFixed(1)}%
                      </td>
                    </tr>
                    <tr>
                      <td
                        colSpan={3}
                        className="py-2.5 px-3 font-sans font-semibold text-rose-700 dark:text-rose-400"
                      >
                        {ui.netSpendRowLabel}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-bold ${
                          okResult.netSpend <= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {okResult.netSpend <= 0
                          ? ui.netSurplusLabel(formatMoney(Math.abs(okResult.netSpend)))
                          : formatMoney(okResult.netSpend)}
                      </td>
                      <td colSpan={3} />
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {/* Tier Comparison Card */}
            <div className="card p-5 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100">
                  <Scale className="w-4 h-4 text-rose-500" />
                  <h3>{ui.tierCompareTitle}</h3>
                </div>
                {okResult.customOverrideCount > 0 && (
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {ui.tierCompareCustomNote}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {okResult.tierComparison.map(item => (
                  <div
                    key={item.tier}
                    className={`p-4 rounded-xl border flex flex-col gap-2 ${
                      item.isActive
                        ? 'border-rose-500 bg-rose-50/40 dark:bg-rose-950/20'
                        : 'border-gray-200 dark:border-gray-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {ui.tiers[item.tier].name}
                      </span>
                      {item.isActive && (
                        <span className="badge bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300">
                          {ui.tierCompareActiveBadge}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                      {ui.tierCompareTablePrice(formatMoney(item.tableUnitPrice))}
                    </div>
                    <div className="text-xl font-extrabold font-mono text-gray-900 dark:text-gray-100">
                      ¥{formatMoney(item.effectiveTotal)}
                    </div>
                    <div className="flex flex-col gap-1 text-xs border-t border-gray-100 dark:border-gray-800 pt-2">
                      <div className="flex justify-between text-gray-500 dark:text-gray-400">
                        <span>{ui.tierComparePresetLabel}</span>
                        <span className="font-mono">¥{formatMoney(item.presetTotal)}</span>
                      </div>
                      <div className="flex justify-between text-gray-500 dark:text-gray-400">
                        <span>{ui.tierComparePerGuestLabel}</span>
                        <span className="font-mono">¥{formatMoney(item.costPerGuest)}</span>
                      </div>
                      <div className="flex justify-between text-gray-600 dark:text-gray-300">
                        <span>{ui.tierCompareNetSpendLabel}</span>
                        <span
                          className={`font-mono font-medium ${
                            item.netSpend <= 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {item.netSpend <= 0
                            ? `+¥${formatMoney(Math.abs(item.netSpend))}`
                            : `¥${formatMoney(item.netSpend)}`}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Conclusions & Advice */}
            <div className="card p-5 flex flex-col gap-4">
              <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100">
                <Info className="w-4 h-4 text-rose-500" />
                <h3>{ui.adviceTitle}</h3>
              </div>

              {/* Target / Baseline Status */}
              <div
                className={`p-3.5 rounded-xl border flex items-start gap-2.5 text-sm ${
                  okResult.isOverBudget
                    ? 'border-rose-200 dark:border-rose-800/70 bg-rose-50/50 dark:bg-rose-950/20 text-rose-800 dark:text-rose-300'
                    : 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300'
                }`}
              >
                {okResult.isOverBudget ? (
                  <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
                )}
                <span>
                  {okResult.targetBudget !== null && okResult.overrunVsTarget !== null
                    ? okResult.overrunVsTarget > 0.005
                      ? ui.budgetStatusOverTarget(
                          formatMoney(okResult.totalBudget),
                          formatMoney(okResult.targetBudget),
                          formatMoney(okResult.overrunVsTarget),
                          (okResult.overrunVsTargetPct ?? 0).toFixed(1)
                        )
                      : ui.budgetStatusWithinTarget(
                          formatMoney(okResult.totalBudget),
                          formatMoney(okResult.targetBudget),
                          formatMoney(Math.abs(okResult.overrunVsTarget))
                        )
                    : okResult.isOverPreset
                      ? ui.budgetStatusOverPreset(
                          formatMoney(okResult.totalBudget),
                          formatMoney(okResult.presetTotal),
                          formatMoney(okResult.overrunVsPreset)
                        )
                      : ui.budgetStatusNormal(formatMoney(okResult.totalBudget))}
                </span>
              </div>

              {/* Gift Coverage Judgment */}
              <div className="p-3.5 rounded-xl border border-blue-200 dark:border-blue-800/70 bg-blue-50/40 dark:bg-blue-950/20 flex items-start gap-2.5 text-sm text-blue-900 dark:text-blue-200">
                <Coins className="w-4 h-4 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                <span>
                  {okResult.estimatedGiftIncome <= 0
                    ? ui.giftAdviceZero
                    : okResult.canGiftsCoverBudget
                      ? ui.giftAdviceCovered(
                          formatMoney(okResult.estimatedGiftIncome),
                          formatMoney(okResult.totalBudget),
                          formatMoney(Math.abs(okResult.netSpend))
                        )
                      : ui.giftAdvicePartial(
                          formatMoney(okResult.estimatedGiftIncome),
                          okResult.giftCoveragePct.toFixed(1),
                          formatMoney(okResult.netSpend),
                          formatMoney(okResult.netSpendWithContingency)
                        )}
                </span>
              </div>

              {/* Overrun-prone items & Contingency */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/20 flex flex-col gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-amber-800 dark:text-amber-300">
                    <AlertTriangle className="w-4 h-4" />
                    <span>{ui.overrunProneTitle}</span>
                  </div>
                  <p className="text-xs text-amber-800/90 dark:text-amber-300/90 leading-relaxed">
                    {ui.overrunProneIntro}
                  </p>
                  <ul className="text-xs text-gray-700 dark:text-gray-300 space-y-1.5 list-disc pl-4">
                    {okResult.categories
                      .filter(c => c.overrunProne)
                      .map(c => (
                        <li key={c.key}>
                          <span className="font-semibold">{ui.categories[c.key].name}</span>：
                          {ui.categories[c.key].riskNote}
                        </li>
                      ))}
                  </ul>
                  {okResult.overPresetCategories.length > 0 && (
                    <div className="mt-1 pt-2 border-t border-amber-200/70 dark:border-amber-800/60 text-xs text-rose-700 dark:text-rose-300">
                      <div className="font-semibold mb-1">{ui.customOverrunTitle}</div>
                      <ul className="space-y-1 list-disc pl-4">
                        {okResult.overPresetCategories.map(c => (
                          <li key={c.key}>
                            {ui.customOverrunItem(
                              ui.categories[c.key].name,
                              formatMoney(c.actualAmount),
                              formatMoney(c.presetAmount),
                              formatMoney(c.diffFromPreset)
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {okResult.highShareCategories.length > 0 && (
                    <div className="text-xs text-gray-600 dark:text-gray-400 pt-1">
                      {ui.topShareLabel(
                        okResult.highShareCategories
                          .map(c => `${ui.categories[c.key].name} (${c.sharePct.toFixed(1)}%)`)
                          .join('、')
                      )}
                    </div>
                  )}
                </div>

                <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40 flex flex-col gap-3 justify-between">
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                      <ShieldAlert className="w-4 h-4 text-amber-500" />
                      <span>{ui.contingencyAdviceTitle}</span>
                    </div>
                    <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                      {ui.contingencyAdviceBody(
                        formatMoney(okResult.contingencyReserve),
                        formatMoney(okResult.totalWithContingency)
                      )}
                    </p>
                  </div>

                  <div className="p-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                    <span className="font-semibold text-gray-700 dark:text-gray-300">
                      {ui.disclaimerTitle}：
                    </span>
                    {ui.disclaimerBody}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </ToolPage>
  )
}
