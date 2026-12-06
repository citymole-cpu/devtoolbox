import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  DESTINATION_TIER_ORDER,
  FAMILY_TRAVEL_PRESETS,
  INCOME_CAUTION_THRESHOLD_PCT,
  INCOME_HIGH_THRESHOLD_PCT,
  MAX_DAYS,
  MAX_TRIPS,
  MIN_DAYS,
  MIN_TRIPS,
  TIER_REFERENCE_BREAKDOWN,
  createDefaultTripPool,
  parseAndCalculateFamilyAnnualTravel,
  type DestinationTierId,
  type FamilyAnnualTravelRawInput,
  type FamilyTravelPreset,
  type FrequencyCurvePoint,
  type TravelPlannerErrorCode,
  type TripRawConfig,
} from '../../lib/familyAnnualTravelBudgetPlanner'
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Compass,
  Info,
  Luggage,
  Percent,
  Plane,
  RotateCcw,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react'

const DEFAULT_PRESET = FAMILY_TRAVEL_PRESETS[0]

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatSignedMoney(value: number): string {
  const prefix = value > 0.005 ? '+' : value < -0.005 ? '-' : ''
  return `${prefix}${formatMoney(Math.abs(value))}`
}

interface UiCopy {
  presetsTitle: string
  presetLabels: Record<FamilyTravelPreset['id'], { title: string; subtitle: string }>
  resetBtn: string
  copyFirstTripBtn: string
  copyReport: string
  globalSectionTitle: string
  tripCountLabel: string
  tripUnit: string
  childRatioLabel: string
  childRatioHint: string
  fixedCostLabel: string
  fixedCostHint: string
  annualIncomeLabel: string
  annualIncomeHint: string
  tripsConfigTitle: string
  tripLabel: (idx: number) => string
  tiers: Record<
    DestinationTierId,
    { title: string; badge: string; desc: string }
  >
  adultsLabel: string
  childrenLabel: string
  daysLabel: string
  dailyCostLabel: string
  useTierRefBtn: string
  dailyRefHint: (
    transport: number,
    accommodation: number,
    meals: number,
    tickets: number
  ) => string
  tripSubtotalBadge: string
  alertHealthyTitle: string
  alertHealthyDesc: (pct: string, total: string, income: string) => string
  alertCautionTitle: string
  alertCautionDesc: (pct: string, threshold5: string) => string
  alertHighTitle: string
  alertHighDesc: (pct: string, threshold10: string) => string
  alertNoIncomeTitle: string
  alertNoIncomeDesc: string
  kpiAnnualTotalTitle: string
  kpiAnnualTotalSub: (tripsCost: string, fixedCost: string) => string
  kpiPerPersonTitle: string
  kpiPerPersonSub: (headcount: number) => string
  kpiDailyAvgTitle: string
  kpiDailyAvgSub: (days: number, trips: number) => string
  kpiIncomeShareTitle: string
  kpiIncomeShareSub: (income: string) => string
  kpiIncomeNotSet: string
  tripTableTitle: string
  tripTableSubtitle: string
  colTrip: string
  colTier: string
  colTravelers: string
  colDays: string
  colAdultDaily: string
  colTripDailyAvg: string
  colTripTotal: string
  colShare: string
  travelersFmt: (adults: number, children: number) => string
  fixedCostRowTitle: string
  fixedCostRowDesc: string
  totalRowTitle: string
  tierComparisonTitle: string
  tierComparisonSubtitle: string
  colTierName: string
  colTierDailyRef: string
  colTierTripsCost: string
  colTierAnnualTotal: string
  colTierPerPerson: string
  colTierIncomePct: string
  colTierDiff: string
  curveTitle: string
  curveSubtitle: string
  curveTripLabel: (n: number) => string
  curveCurrentBadge: string
  curveThreshold5: string
  curveThreshold10: string
  disclaimerTitle: string
  disclaimerBody: string
  relatedToolsLabel: string
  singleTripLink: string
  savingsGoalLink: string
  errors: Record<TravelPlannerErrorCode, string>
  errorTripPrefix: (idx: number) => string
  reportTitle: string
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    presetsTitle: '常见家庭出行预设',
    presetLabels: {
      balanced_family: {
        title: '均衡度假家庭',
        subtitle: '3次/年 · 2大1小 · 2短途+1国内长线',
      },
      weekend_nearby: {
        title: '周边休闲家庭',
        subtitle: '4次/年 · 2大1小 · 周边短途为主',
      },
      multi_generation: {
        title: '三代同堂出游',
        subtitle: '2次/年 · 4大1小 · 兼顾长线与短途',
      },
      outbound_explorer: {
        title: '品质出境家庭',
        subtitle: '3次/年 · 2大1小 · 含周边及远途出境',
      },
    },
    resetBtn: '恢复默认',
    copyFirstTripBtn: '将第 1 次人数/档位应用到全部',
    copyReport: '复制年度规划',
    globalSectionTitle: '年度出行频次与家庭财务基准',
    tripCountLabel: '年度出行次数（1–6 次）',
    tripUnit: '次',
    childRatioLabel: '儿童每日花费折算比例（%）',
    childRatioHint: '相对成人每日花费的比例（含儿童票/餐食/加床，默认 50%）',
    fixedCostLabel: '年度固定旅游支出（年卡/会员/装备）',
    fixedCostHint: '如景区年卡、航司/酒店会员、户外及行李装备年度摊销',
    annualIncomeLabel: '家庭税后年收入',
    annualIncomeHint: '用于测算旅游预算占比：>5% 提示，>10% 偏高预警',
    tripsConfigTitle: '分次出行配置（每次可独立设置人数、天数、档位与日均花费）',
    tripLabel: idx => `第 ${idx} 次出行`,
    tiers: {
      nearby: {
        title: '周边短途',
        badge: '参考 ¥360/人/天',
        desc: '近郊自驾 / 周边 1–3 日微度假',
      },
      domestic_long: {
        title: '国内长线',
        badge: '参考 ¥850/人/天',
        desc: '跨省高铁 / 航班 4–8 日深度游',
      },
      outbound_short: {
        title: '周边出境',
        badge: '参考 ¥1,550/人/天',
        desc: '港澳 / 日韩 / 东南亚等短程出境',
      },
      outbound_long: {
        title: '远途出境',
        badge: '参考 ¥2,800/人/天',
        desc: '欧美澳等长程跨洲出境度假',
      },
    },
    adultsLabel: '成人数',
    childrenLabel: '儿童数',
    daysLabel: '出行天数（1–30）',
    dailyCostLabel: '成人每日参考花费',
    useTierRefBtn: '填入档位参考价',
    dailyRefHint: (t, a, m, tk) =>
      `参考构成：交通 ${t} + 住宿 ${a} + 餐饮 ${m} + 门票 ${tk}`,
    tripSubtotalBadge: '本次小计',
    alertHealthyTitle: '旅游预算占家庭年收入比例合理（≤ 5%）',
    alertHealthyDesc: (pct, total, income) =>
      `全年旅游预算 ${total}，占税后年收入 ${income} 的 ${pct}%，处于 5% 以内的稳健区间。`,
    alertCautionTitle: '预算提示：旅游支出已超过家庭年收入的 5%',
    alertCautionDesc: (pct, threshold5) =>
      `当前占比 ${pct}%（5% 参考线为 ${threshold5}），建议提前预留专项旅游基金或错峰出行控制旺季溢价。`,
    alertHighTitle: '偏高预警：旅游支出已超过家庭年收入的 10%',
    alertHighDesc: (pct, threshold10) =>
      `当前占比达 ${pct}%（已超 10% 警戒线 ${threshold10}），可能挤压家庭日常储蓄或应急备用金，建议减少长线频次或调低住宿交通档位。`,
    alertNoIncomeTitle: '未填写家庭税后年收入（当前为 0）',
    alertNoIncomeDesc:
      '输入大于 0 的税后年收入后，将自动计算年度旅游预算占比与 5% / 10% 预警提示。',
    kpiAnnualTotalTitle: '全年旅游总预算',
    kpiAnnualTotalSub: (tripsCost, fixedCost) =>
      `出行小计 ${tripsCost} + 固定支出 ${fixedCost}`,
    kpiPerPersonTitle: '人均年旅游花费',
    kpiPerPersonSub: headcount => `按家庭最大同行 ${headcount} 人均摊`,
    kpiDailyAvgTitle: '出行日均花费',
    kpiDailyAvgSub: (days, trips) => `共 ${trips} 次出行 · 累计 ${days} 天`,
    kpiIncomeShareTitle: '占家庭年收入比例',
    kpiIncomeShareSub: income => `家庭税后年收入 ${income}`,
    kpiIncomeNotSet: '未设置年收入',
    tripTableTitle: '全年旅游总费用明细（分次出行 + 固定支出）',
    tripTableSubtitle: '按每次出行的成人与儿童折算比例、出行天数汇总',
    colTrip: '出行批次',
    colTier: '目的地档位',
    colTravelers: '同行人数',
    colDays: '天数',
    colAdultDaily: '成人日均',
    colTripDailyAvg: '该次日均花费',
    colTripTotal: '本次费用',
    colShare: '占全年总计',
    travelersFmt: (adults, children) => `${adults} 大 ${children} 小`,
    fixedCostRowTitle: '年度固定旅游支出',
    fixedCostRowDesc: '年卡 / 会员 / 装备等年度固定开销',
    totalRowTitle: '全年总计',
    tierComparisonTitle: '四种目的地档位横向对比',
    tierComparisonSubtitle:
      '保持当前各次出行的人数与天数结构不变，切换全部行程至单一档位参考价后的年度费用对比',
    colTierName: '目的地档位',
    colTierDailyRef: '参考日均/成人',
    colTierTripsCost: '行程费用小计',
    colTierAnnualTotal: '全年总预算',
    colTierPerPerson: '人均年花费',
    colTierIncomePct: '占年收入比',
    colTierDiff: '较当前方案差额',
    curveTitle: '不同出行次数下的年度费用曲线（1–6 次）',
    curveSubtitle:
      '展示出行 1 至 6 次的年度累计预算变化（含固定支出；超出当前设定次数按平均单次费用推算）',
    curveTripLabel: n => `${n} 次`,
    curveCurrentBadge: '当前',
    curveThreshold5: '5% 提示线',
    curveThreshold10: '10% 预警线',
    disclaimerTitle: '结果仅供参考',
    disclaimerBody:
      '旅游交通（机票/高铁）、酒店住宿及景区门票价格因目的地城市、出行季节（寒暑假/节假日 vs 淡季）与提前预订时间差异较大，本工具测算结果仅供参考。',
    relatedToolsLabel: '相关工具：',
    singleTripLink: '单次旅行预算计算器',
    savingsGoalLink: '储蓄目标计算器',
    errors: {
      invalid_trip_count: `年度出行次数需为 ${MIN_TRIPS}–${MAX_TRIPS} 的整数。`,
      invalid_adults: '成人数需为 0–20 的整数。',
      invalid_children: '儿童数需为 0–20 的整数。',
      empty_travelers: '每次出行至少需要 1 位同行人员（成人或儿童）。',
      invalid_days: `每次出行天数需为 ${MIN_DAYS}–${MAX_DAYS} 的整数。`,
      invalid_daily_cost: '成人每日参考花费需为有效非负数字。',
      invalid_child_ratio: '儿童每日花费折算比例需在 0%–100% 之间。',
      invalid_fixed_cost: '年度固定旅游支出需为有效非负数字。',
      invalid_income: '家庭税后年收入需为有效非负数字。',
    },
    errorTripPrefix: idx => `第 ${idx} 次出行：`,
    reportTitle: '家庭年度旅游预算规划明细',
  },
  'en-US': {
    presetsTitle: 'Family Travel Presets',
    presetLabels: {
      balanced_family: {
        title: 'Balanced Family',
        subtitle: '3 trips/yr · 2 adults + 1 child · 2 nearby + 1 domestic',
      },
      weekend_nearby: {
        title: 'Weekend Explorer',
        subtitle: '4 trips/yr · 2 adults + 1 child · mostly nearby',
      },
      multi_generation: {
        title: 'Multi-Generation',
        subtitle: '2 trips/yr · 4 adults + 1 child · domestic + nearby',
      },
      outbound_explorer: {
        title: 'Global Outbound',
        subtitle: '3 trips/yr · 2 adults + 1 child · short & long outbound',
      },
    },
    resetBtn: 'Reset Defaults',
    copyFirstTripBtn: 'Apply Trip 1 Headcount & Tier to All',
    copyReport: 'Copy Budget Summary',
    globalSectionTitle: 'Annual Frequency & Household Financial Baseline',
    tripCountLabel: 'Annual Trips (1–6)',
    tripUnit: 'trips',
    childRatioLabel: 'Child Daily Cost Ratio (%)',
    childRatioHint:
      'Share of adult daily cost per child (tickets, meals, extra bed; default 50%)',
    fixedCostLabel: 'Annual Fixed Travel Costs (Passes / Memberships / Gear)',
    fixedCostHint:
      'Annual passes, airline/hotel memberships, luggage or outdoor gear',
    annualIncomeLabel: 'Household Annual After-Tax Income',
    annualIncomeHint:
      'Used for budget ratio alerts: >5% caution, >10% high-spend warning',
    tripsConfigTitle:
      'Per-Trip Configuration (Customize Travelers, Days, Tier & Daily Cost)',
    tripLabel: idx => `Trip ${idx}`,
    tiers: {
      nearby: {
        title: 'Nearby Short',
        badge: 'Ref 360/day',
        desc: 'Local road trips & 1–3 day weekend getaways',
      },
      domestic_long: {
        title: 'Domestic Long',
        badge: 'Ref 850/day',
        desc: 'Cross-region rail/flight 4–8 day vacations',
      },
      outbound_short: {
        title: 'Regional Outbound',
        badge: 'Ref 1,550/day',
        desc: 'Short-haul international trips',
      },
      outbound_long: {
        title: 'Long-Haul Outbound',
        badge: 'Ref 2,800/day',
        desc: 'Intercontinental long-haul family travel',
      },
    },
    adultsLabel: 'Adults',
    childrenLabel: 'Children',
    daysLabel: 'Days (1–30)',
    dailyCostLabel: 'Daily Cost / Adult',
    useTierRefBtn: 'Use Tier Ref',
    dailyRefHint: (t, a, m, tk) =>
      `Ref split: Transit ${t} + Stay ${a} + Meals ${m} + Tickets ${tk}`,
    tripSubtotalBadge: 'Trip Total',
    alertHealthyTitle: 'Healthy Travel Budget Ratio (≤ 5% of Income)',
    alertHealthyDesc: (pct, total, income) =>
      `Annual travel budget (${total}) is ${pct}% of your ${income} after-tax income, well within the 5% guideline.`,
    alertCautionTitle: 'Budget Notice: Travel Exceeds 5% of Annual Income',
    alertCautionDesc: (pct, threshold5) =>
      `Current share is ${pct}% (5% threshold: ${threshold5}). Consider setting aside a dedicated travel fund or traveling off-peak.`,
    alertHighTitle: 'High Budget Warning: Travel Exceeds 10% of Annual Income',
    alertHighDesc: (pct, threshold10) =>
      `Current share is ${pct}% (above 10% threshold ${threshold10}), which may squeeze annual savings. Consider fewer long-haul trips or lower-tier stays.`,
    alertNoIncomeTitle: 'Annual After-Tax Income Not Set (0)',
    alertNoIncomeDesc:
      'Enter an annual after-tax income above 0 to evaluate the 5% caution and 10% high-budget alert thresholds.',
    kpiAnnualTotalTitle: 'Total Annual Travel Budget',
    kpiAnnualTotalSub: (tripsCost, fixedCost) =>
      `Trips ${tripsCost} + Fixed ${fixedCost}`,
    kpiPerPersonTitle: 'Annual Cost Per Person',
    kpiPerPersonSub: headcount => `Divided by peak group size (${headcount})`,
    kpiDailyAvgTitle: 'Average Daily Trip Spend',
    kpiDailyAvgSub: (days, trips) => `${trips} trips · ${days} travel days`,
    kpiIncomeShareTitle: 'Share of Annual Income',
    kpiIncomeShareSub: income => `After-tax income ${income}`,
    kpiIncomeNotSet: 'Income not set',
    tripTableTitle: 'Annual Travel Cost Breakdown (By Trip + Fixed)',
    tripTableSubtitle:
      'Sum of each trip based on adult count, child conversion ratio, and duration',
    colTrip: 'Trip',
    colTier: 'Destination Tier',
    colTravelers: 'Travelers',
    colDays: 'Days',
    colAdultDaily: 'Adult/Day',
    colTripDailyAvg: 'Trip Daily Avg',
    colTripTotal: 'Trip Total',
    colShare: 'Share',
    travelersFmt: (adults, children) => `${adults}A + ${children}C`,
    fixedCostRowTitle: 'Annual Fixed Travel Costs',
    fixedCostRowDesc: 'Passes, memberships, and travel gear',
    totalRowTitle: 'Annual Grand Total',
    tierComparisonTitle: '4-Tier Destination Comparison',
    tierComparisonSubtitle:
      'Projected annual total if all configured trips used a single destination tier reference rate',
    colTierName: 'Destination Tier',
    colTierDailyRef: 'Ref / Adult / Day',
    colTierTripsCost: 'Trips Subtotal',
    colTierAnnualTotal: 'Annual Total',
    colTierPerPerson: 'Per Person / Yr',
    colTierIncomePct: 'Income %',
    colTierDiff: 'Diff vs Current',
    curveTitle: 'Annual Cost Curve by Trip Count (1–6 Trips)',
    curveSubtitle:
      'Shows cumulative annual travel spend from 1 to 6 trips (includes fixed costs; trips beyond current count use average trip cost)',
    curveTripLabel: n => `${n}x`,
    curveCurrentBadge: 'Current',
    curveThreshold5: '5% Notice',
    curveThreshold10: '10% Alert',
    disclaimerTitle: 'For Reference Only',
    disclaimerBody:
      'Actual airfare, rail, hotel, and attraction prices vary significantly by destination, season (school holidays vs off-peak), and booking window. Results are for reference only.',
    relatedToolsLabel: 'Related Tools:',
    singleTripLink: 'Single-Trip Budget Calculator',
    savingsGoalLink: 'Savings Goal Calculator',
    errors: {
      invalid_trip_count: `Annual trip count must be an integer between ${MIN_TRIPS} and ${MAX_TRIPS}.`,
      invalid_adults: 'Adults must be an integer between 0 and 20.',
      invalid_children: 'Children must be an integer between 0 and 20.',
      empty_travelers: 'Each trip must include at least 1 traveler.',
      invalid_days: `Days per trip must be an integer between ${MIN_DAYS} and ${MAX_DAYS}.`,
      invalid_daily_cost: 'Daily cost per adult must be a valid non-negative number.',
      invalid_child_ratio: 'Child cost ratio must be between 0% and 100%.',
      invalid_fixed_cost: 'Annual fixed travel cost must be a valid non-negative number.',
      invalid_income: 'Annual after-tax income must be a valid non-negative number.',
    },
    errorTripPrefix: idx => `Trip ${idx}: `,
    reportTitle: 'Family Annual Travel Budget Plan',
  },
  'ja-JP': {
    presetsTitle: '家族旅行プリセット',
    presetLabels: {
      balanced_family: {
        title: 'バランス家族プラン',
        subtitle: '年3回 · 大人2＋子供1 · 近場2回＋国内長距離1回',
      },
      weekend_nearby: {
        title: '近場週末プラン',
        subtitle: '年4回 · 大人2＋子供1 · 近郊ショート中心',
      },
      multi_generation: {
        title: '三世代ファミリー',
        subtitle: '年2回 · 大人4＋子供1 · 長距離＋近場',
      },
      outbound_explorer: {
        title: '海外旅行プラン',
        subtitle: '年3回 · 大人2＋子供1 · 近距離・長距離海外',
      },
    },
    resetBtn: '初期値に戻す',
    copyFirstTripBtn: '1回目の人数・ランクを全回に適用',
    copyReport: '計画明細をコピー',
    globalSectionTitle: '年間旅行回数・家計基準',
    tripCountLabel: '年間旅行回数（1–6 回）',
    tripUnit: '回',
    childRatioLabel: '子供の1日あたり費用換算率（%）',
    childRatioHint:
      '大人の1日あたり費用に対する割合（子供料金・食事等、初期値 50%）',
    fixedCostLabel: '年間固定旅行費（年パス・会員費・ギア）',
    fixedCostHint: '施設年パス、航空/ホテル会員費、スーツケースやアウトドア用品等',
    annualIncomeLabel: '世帯年間手取り収入',
    annualIncomeHint: '年収比率判定に使用：5%超で注意、10%超で高め警告',
    tripsConfigTitle:
      '各回の旅行設定（回数ごとに人数・日数・ランク・1日単価を調整可能）',
    tripLabel: idx => `第 ${idx} 回`,
    tiers: {
      nearby: {
        title: '近場ショート',
        badge: '目安 360/人/日',
        desc: '車での近郊旅行・1〜3日週末トリップ',
      },
      domestic_long: {
        title: '国内長距離',
        badge: '目安 850/人/日',
        desc: '新幹線・飛行機で行く4〜8日国内旅行',
      },
      outbound_short: {
        title: '近距離海外',
        badge: '目安 1,550/人/日',
        desc: 'アジア圏など短距離海外旅行',
      },
      outbound_long: {
        title: '遠距離海外',
        badge: '目安 2,800/人/日',
        desc: '欧米・オセアニアなど長距離海外旅行',
      },
    },
    adultsLabel: '大人',
    childrenLabel: '子供',
    daysLabel: '日数（1–30）',
    dailyCostLabel: '大人1人1日あたり費用',
    useTierRefBtn: 'ランク目安を反映',
    dailyRefHint: (t, a, m, tk) =>
      `目安内訳：交通 ${t} + 宿泊 ${a} + 食事 ${m} + 観光 ${tk}`,
    tripSubtotalBadge: 'この回の小計',
    alertHealthyTitle: '年収に対する旅行予算比率は適正範囲（5%以下）',
    alertHealthyDesc: (pct, total, income) =>
      `年間旅行予算 ${total} は手取り年収 ${income} の ${pct}% で、5% 以内の健全な水準です。`,
    alertCautionTitle: '予算注意：旅行費が世帯年収の 5% を超えています',
    alertCautionDesc: (pct, threshold5) =>
      `現在 ${pct}%（5% ラインは ${threshold5}）です。専用の旅行積立やオフシーズンの活用をご検討ください。`,
    alertHighTitle: '高め警告：旅行費が世帯年収の 10% を超えています',
    alertHighDesc: (pct, threshold10) =>
      `現在 ${pct}%（10% 警戒ライン ${threshold10} 超過）で、貯蓄を圧迫する可能性があります。回数や宿泊ランクの調整をおすすめします。`,
    alertNoIncomeTitle: '世帯手取り年収が未設定（0）です',
    alertNoIncomeDesc:
      '0 より大きい手取り年収を入力すると、年収比率と 5% / 10% 警告ラインが自動表示されます。',
    kpiAnnualTotalTitle: '年間旅行総予算',
    kpiAnnualTotalSub: (tripsCost, fixedCost) =>
      `旅行小計 ${tripsCost} + 固定費 ${fixedCost}`,
    kpiPerPersonTitle: '1人あたり年間旅行費',
    kpiPerPersonSub: headcount => `最大同行人数 ${headcount} 人で按分`,
    kpiDailyAvgTitle: '旅行1日あたり平均費用',
    kpiDailyAvgSub: (days, trips) => `計 ${trips} 回 · 合計 ${days} 日間`,
    kpiIncomeShareTitle: '手取り年収に占める割合',
    kpiIncomeShareSub: income => `世帯手取り年収 ${income}`,
    kpiIncomeNotSet: '年収未設定',
    tripTableTitle: '年間旅行費用の内訳明細（各回＋固定費）',
    tripTableSubtitle: '各回の大人・子供換算人数と日数をもとに集計',
    colTrip: '旅行回',
    colTier: '目的地ランク',
    colTravelers: '人数',
    colDays: '日数',
    colAdultDaily: '大人日額',
    colTripDailyAvg: '1日平均',
    colTripTotal: '今回合計',
    colShare: '年間構成比',
    travelersFmt: (adults, children) => `大人${adults}・子供${children}`,
    fixedCostRowTitle: '年間固定旅行費',
    fixedCostRowDesc: '年パス・会員費・旅行ギア等',
    totalRowTitle: '年間合計',
    tierComparisonTitle: '4つの目的地ランク別・年間予算比較',
    tierComparisonSubtitle:
      '現在の回数・人数・日数を維持したまま、全行程を各ランクの参考単価で統一した場合の試算比較',
    colTierName: '目的地ランク',
    colTierDailyRef: '目安日額/大人',
    colTierTripsCost: '旅行費小計',
    colTierAnnualTotal: '年間総額',
    colTierPerPerson: '1人あたり年額',
    colTierIncomePct: '年収比',
    colTierDiff: '現在プランとの差額',
    curveTitle: '旅行回数別の年間費用カーブ（1〜6回）',
    curveSubtitle:
      '1回から6回までの年間累計予算推移（固定費込み・設定回数を超える分は1回平均額で試算）',
    curveTripLabel: n => `${n}回`,
    curveCurrentBadge: '現在',
    curveThreshold5: '5% 注意ライン',
    curveThreshold10: '10% 警告ライン',
    disclaimerTitle: '結果は参考値です',
    disclaimerBody:
      '交通費・宿泊費・入場料は目的地やシーズン（大型連休・夏休み等）、予約時期によって大きく変動します。本試算結果は計画の参考目安としてご利用ください。',
    relatedToolsLabel: '関連ツール：',
    singleTripLink: '1回旅行予算計算機',
    savingsGoalLink: '貯蓄目標計算機',
    errors: {
      invalid_trip_count: `年間旅行回数は ${MIN_TRIPS}〜${MAX_TRIPS} の整数で入力してください。`,
      invalid_adults: '大人の人数は 0〜20 の整数で入力してください。',
      invalid_children: '子供の人数は 0〜20 の整数で入力してください。',
      empty_travelers: '各回の旅行には最低 1 名の旅行者が必要です。',
      invalid_days: `旅行日数は ${MIN_DAYS}〜${MAX_DAYS} の整数で入力してください。`,
      invalid_daily_cost: '大人1人1日あたり費用は 0 以上の有効な数値で入力してください。',
      invalid_child_ratio: '子供換算率は 0%〜100% の範囲で入力してください。',
      invalid_fixed_cost: '年間固定旅行費は 0 以上の有効な数値で入力してください。',
      invalid_income: '世帯手取り年収は 0 以上の有効な数値で入力してください。',
    },
    errorTripPrefix: idx => `第 ${idx} 回：`,
    reportTitle: '家族年間旅行予算プラン明細',
  },
}

interface FrequencyCurveChartProps {
  points: FrequencyCurvePoint[]
  cautionThreshold: number
  highThreshold: number
  hasIncome: boolean
  ui: UiCopy
}

function FrequencyCurveChart({
  points,
  cautionThreshold,
  highThreshold,
  hasIncome,
  ui,
}: FrequencyCurveChartProps) {
  const width = 640
  const height = 240
  const padLeft = 58
  const padRight = 24
  const padTop = 28
  const padBottom = 42
  const plotW = width - padLeft - padRight
  const plotH = height - padTop - padBottom

  const maxCurve = Math.max(...points.map(p => p.annualTotal), 1)
  const maxVal = Math.max(
    maxCurve * 1.15,
    hasIncome && highThreshold > 0 && highThreshold <= maxCurve * 1.6
      ? highThreshold * 1.08
      : 0,
    1
  )

  const coords = points.map((pt, idx) => {
    const x =
      points.length === 1
        ? padLeft + plotW / 2
        : padLeft + (idx / (points.length - 1)) * plotW
    const y = padTop + plotH - (pt.annualTotal / maxVal) * plotH
    return { ...pt, x, y }
  })

  const polylinePoints = coords.map(c => `${c.x},${c.y}`).join(' ')
  const areaPath =
    coords.length > 0
      ? `M ${coords[0].x},${padTop + plotH} ` +
        coords.map(c => `L ${c.x},${c.y}`).join(' ') +
        ` L ${coords[coords.length - 1].x},${padTop + plotH} Z`
      : ''

  const cautionY =
    hasIncome && cautionThreshold > 0 && cautionThreshold <= maxVal
      ? padTop + plotH - (cautionThreshold / maxVal) * plotH
      : null
  const highY =
    hasIncome && highThreshold > 0 && highThreshold <= maxVal
      ? padTop + plotH - (highThreshold / maxVal) * plotH
      : null

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[480px] h-auto"
        role="img"
        aria-label={ui.curveTitle}
      >
        {/* Y grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map(ratio => {
          const y = padTop + plotH * (1 - ratio)
          const labelVal = Math.round(maxVal * ratio)
          return (
            <g key={ratio}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                className="stroke-gray-200 dark:stroke-gray-800"
                strokeDasharray={ratio === 0 ? undefined : '4 4'}
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-gray-500 dark:fill-gray-400 text-[10px] tabular-nums"
              >
                {labelVal.toLocaleString()}
              </text>
            </g>
          )
        })}

        {/* 5% caution line */}
        {cautionY !== null && (
          <g>
            <line
              x1={padLeft}
              y1={cautionY}
              x2={width - padRight}
              y2={cautionY}
              className="stroke-amber-500/80"
              strokeWidth={1.5}
              strokeDasharray="6 4"
            />
            <text
              x={width - padRight - 4}
              y={cautionY - 4}
              textAnchor="end"
              className="fill-amber-600 dark:fill-amber-400 text-[10px] font-medium"
            >
              {ui.curveThreshold5} ({Math.round(cautionThreshold).toLocaleString()})
            </text>
          </g>
        )}

        {/* 10% high line */}
        {highY !== null && (
          <g>
            <line
              x1={padLeft}
              y1={highY}
              x2={width - padRight}
              y2={highY}
              className="stroke-rose-500/85"
              strokeWidth={1.5}
              strokeDasharray="6 4"
            />
            <text
              x={width - padRight - 4}
              y={highY - 4}
              textAnchor="end"
              className="fill-rose-600 dark:fill-rose-400 text-[10px] font-medium"
            >
              {ui.curveThreshold10} ({Math.round(highThreshold).toLocaleString()})
            </text>
          </g>
        )}

        {/* Area & Line */}
        {areaPath && (
          <path d={areaPath} className="fill-sky-500/10 dark:fill-sky-400/15" />
        )}
        <polyline
          fill="none"
          points={polylinePoints}
          className="stroke-sky-600 dark:stroke-sky-400"
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Points */}
        {coords.map(pt => (
          <g key={pt.tripCount}>
            <circle
              cx={pt.x}
              cy={pt.y}
              r={pt.isCurrent ? 6 : 4}
              className={
                pt.isCurrent
                  ? 'fill-emerald-500 stroke-white dark:stroke-gray-900'
                  : 'fill-sky-600 dark:fill-sky-400 stroke-white dark:stroke-gray-900'
              }
              strokeWidth={2}
            />
            <text
              x={pt.x}
              y={pt.y - 10}
              textAnchor="middle"
              className={`text-[10px] font-semibold tabular-nums ${
                pt.isCurrent
                  ? 'fill-emerald-700 dark:fill-emerald-300'
                  : 'fill-gray-700 dark:fill-gray-300'
              }`}
            >
              {Math.round(pt.annualTotal).toLocaleString()}
            </text>
            <text
              x={pt.x}
              y={height - 16}
              textAnchor="middle"
              className={`text-[11px] font-medium ${
                pt.isCurrent
                  ? 'fill-emerald-700 dark:fill-emerald-300 font-bold'
                  : 'fill-gray-600 dark:fill-gray-400'
              }`}
            >
              {ui.curveTripLabel(pt.tripCount)}
              {pt.isCurrent ? ` (${ui.curveCurrentBadge})` : ''}
            </text>
          </g>
        ))}
      </svg>
    </div>
  )
}

function cloneRawInput(src: FamilyAnnualTravelRawInput): FamilyAnnualTravelRawInput {
  return {
    ...src,
    trips: createDefaultTripPool(src.trips.map(t => ({ ...t }))),
  }
}

export default function FamilyAnnualTravelBudgetPlanner() {
  const { language } = useI18n()
  const ui = UI_COPY[language]

  const [rawInput, setRawInput] = useState<FamilyAnnualTravelRawInput>(() =>
    cloneRawInput(DEFAULT_PRESET.input)
  )
  const [activePreset, setActivePreset] = useState<
    FamilyTravelPreset['id'] | null
  >(DEFAULT_PRESET.id)

  const parsed = useMemo(
    () => parseAndCalculateFamilyAnnualTravel(rawInput),
    [rawInput]
  )
  const result = 'data' in parsed ? parsed.data : null
  const errorCode = 'error' in parsed ? parsed.error : null
  const errorTripIndex = 'errorTripIndex' in parsed ? parsed.errorTripIndex : undefined

  const applyPreset = (preset: FamilyTravelPreset) => {
    setActivePreset(preset.id)
    setRawInput(cloneRawInput(preset.input))
  }

  const updateTripCount = (count: number) => {
    setActivePreset(null)
    setRawInput(prev => ({
      ...prev,
      tripCount: String(count),
      trips: createDefaultTripPool(prev.trips),
    }))
  }

  const updateTripField = (
    idx: number,
    patch: Partial<TripRawConfig>
  ) => {
    setActivePreset(null)
    setRawInput(prev => {
      const nextTrips = createDefaultTripPool(prev.trips)
      nextTrips[idx] = { ...nextTrips[idx], ...patch }
      return { ...prev, trips: nextTrips }
    })
  }

  const handleSelectTripTier = (idx: number, tier: DestinationTierId) => {
    const ref = TIER_REFERENCE_BREAKDOWN[tier]
    updateTripField(idx, {
      tier,
      dailyCostPerAdult: String(ref.dailyTotal),
    })
  }

  const applyFirstTripToAll = () => {
    setActivePreset(null)
    setRawInput(prev => {
      const pool = createDefaultTripPool(prev.trips)
      const first = pool[0]
      const nextTrips = pool.map(() => ({ ...first }))
      return { ...prev, trips: nextTrips }
    })
  }

  const currentTripCountNum = Math.min(
    MAX_TRIPS,
    Math.max(MIN_TRIPS, Number(rawInput.tripCount) || 1)
  )

  const copyReportText = useMemo(() => {
    if (!result) return ''
    const lines = [
      `=== ${ui.reportTitle} ===`,
      `${ui.tripCountLabel}: ${result.tripCount} | ${ui.kpiAnnualTotalTitle}: ${formatMoney(result.annualTotal)}`,
      `${ui.kpiAnnualTotalSub(formatMoney(result.tripsSubtotal), formatMoney(result.annualFixedCost))}`,
      `${ui.kpiPerPersonTitle}: ${formatMoney(result.perPersonAnnualCost)} | ${ui.kpiDailyAvgTitle}: ${formatMoney(result.overallTripDailyAverage)}`,
      result.incomeSharePct !== null
        ? `${ui.kpiIncomeShareTitle}: ${result.incomeSharePct.toFixed(2)}% (${ui.kpiIncomeShareSub(formatMoney(result.annualNetIncome))})`
        : `${ui.kpiIncomeShareTitle}: ${ui.kpiIncomeNotSet}`,
      '',
      `--- ${ui.tripTableTitle} ---`,
      ...result.tripBreakdowns.map(
        t =>
          `- ${ui.tripLabel(t.tripIndex)} [${ui.tiers[t.tier].title}] ${ui.travelersFmt(t.adults, t.children)} · ${t.days}d · ${formatMoney(t.dailyCostPerAdult)}/d => ${formatMoney(t.tripTotal)} (${t.shareOfAnnualPct.toFixed(1)}%)`
      ),
      `- ${ui.fixedCostRowTitle}: ${formatMoney(result.annualFixedCost)}`,
      '',
      `--- ${ui.tierComparisonTitle} ---`,
      ...result.tierComparison.map(
        row =>
          `- ${ui.tiers[row.tier].title}: ${formatMoney(row.annualTotal)} (${ui.colTierDiff}: ${formatSignedMoney(row.diffFromCurrent)})`
      ),
      '',
      ui.disclaimerBody,
    ]
    return lines.join('\n')
  }, [result, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Presets & Quick Actions */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <Sparkles className="w-4 h-4 text-sky-500" />
              <span>{ui.presetsTitle}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={applyFirstTripToAll}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                {ui.copyFirstTripBtn}
              </button>
              <button
                type="button"
                onClick={() => applyPreset(DEFAULT_PRESET)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {ui.resetBtn}
              </button>
              {result && <CopyButton text={copyReportText} label={ui.copyReport} />}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {FAMILY_TRAVEL_PRESETS.map(preset => {
              const active = activePreset === preset.id
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`text-left p-3 rounded-lg border transition-colors ${
                    active
                      ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                >
                  <div
                    className={`text-xs font-semibold ${
                      active
                        ? 'text-sky-700 dark:text-sky-300'
                        : 'text-gray-900 dark:text-gray-100'
                    }`}
                  >
                    {ui.presetLabels[preset.id].title}
                  </div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.presetLabels[preset.id].subtitle}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Global Trip Frequency & Financial Baseline */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-sky-500" />
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {ui.globalSectionTitle}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
              {ui.tripCountLabel}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {[1, 2, 3, 4, 5, 6].map(n => (
                <button
                  key={n}
                  type="button"
                  onClick={() => updateTripCount(n)}
                  className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${
                    rawInput.tripCount === String(n)
                      ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 font-semibold'
                      : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                >
                  {n} {ui.tripUnit}
                </button>
              ))}
            </div>
            <input
              type="number"
              min={MIN_TRIPS}
              max={MAX_TRIPS}
              step={1}
              value={rawInput.tripCount}
              onChange={e => {
                const v = Number(e.target.value)
                if (Number.isInteger(v) && v >= MIN_TRIPS && v <= MAX_TRIPS) {
                  updateTripCount(v)
                } else {
                  setActivePreset(null)
                  setRawInput(prev => ({ ...prev, tripCount: e.target.value }))
                }
              }}
              className="w-20 px-2.5 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
              aria-label={ui.tripCountLabel}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-medium text-gray-700 dark:text-gray-300">
                <Percent className="w-3.5 h-3.5 text-sky-500" />
                <span>{ui.childRatioLabel}</span>
              </label>
              <input
                type="number"
                min={0}
                max={100}
                step={5}
                value={rawInput.childCostRatioPct}
                onChange={e => {
                  setActivePreset(null)
                  setRawInput(prev => ({
                    ...prev,
                    childCostRatioPct: e.target.value,
                  }))
                }}
                className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
              />
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                {ui.childRatioHint}
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-medium text-gray-700 dark:text-gray-300">
                <Luggage className="w-3.5 h-3.5 text-sky-500" />
                <span>{ui.fixedCostLabel}</span>
              </label>
              <input
                type="number"
                min={0}
                step={100}
                value={rawInput.annualFixedCost}
                onChange={e => {
                  setActivePreset(null)
                  setRawInput(prev => ({
                    ...prev,
                    annualFixedCost: e.target.value,
                  }))
                }}
                className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
              />
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                {ui.fixedCostHint}
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-medium text-gray-700 dark:text-gray-300">
                <Wallet className="w-3.5 h-3.5 text-sky-500" />
                <span>{ui.annualIncomeLabel}</span>
              </label>
              <input
                type="number"
                min={0}
                step={10000}
                value={rawInput.annualNetIncome}
                onChange={e => {
                  setActivePreset(null)
                  setRawInput(prev => ({
                    ...prev,
                    annualNetIncome: e.target.value,
                  }))
                }}
                className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
              />
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                {ui.annualIncomeHint}
              </p>
            </div>
          </div>
        </div>

        {/* Per-Trip Cards */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Plane className="w-4 h-4 text-sky-500" />
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {ui.tripsConfigTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {Array.from({ length: currentTripCountNum }, (_, idx) => {
              const tripCfg =
                rawInput.trips[idx] ?? createDefaultTripPool()[idx]
              const refInfo = TIER_REFERENCE_BREAKDOWN[tripCfg.tier]
              const computedTrip = result?.tripBreakdowns[idx]

              return (
                <div
                  key={idx}
                  className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {ui.tripLabel(idx + 1)}
                    </span>
                    {computedTrip && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 tabular-nums">
                        {ui.tripSubtotalBadge}: {formatMoney(computedTrip.tripTotal)}
                      </span>
                    )}
                  </div>

                  {/* Tier selector */}
                  <div className="grid grid-cols-2 gap-1.5">
                    {DESTINATION_TIER_ORDER.map(tier => {
                      const active = tripCfg.tier === tier
                      return (
                        <button
                          key={tier}
                          type="button"
                          onClick={() => handleSelectTripTier(idx, tier)}
                          className={`px-2.5 py-2 rounded-lg border text-left transition-colors ${
                            active
                              ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300'
                              : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-semibold">
                              {ui.tiers[tier].title}
                            </span>
                            <span className="text-[10px] text-gray-500 dark:text-gray-400">
                              {ui.tiers[tier].badge}
                            </span>
                          </div>
                          <div className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5 truncate">
                            {ui.tiers[tier].desc}
                          </div>
                        </button>
                      )
                    })}
                  </div>

                  {/* Numeric inputs */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="space-y-1">
                      <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400">
                        {ui.adultsLabel}
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={20}
                        step={1}
                        value={tripCfg.adults}
                        onChange={e =>
                          updateTripField(idx, { adults: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400">
                        {ui.childrenLabel}
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={20}
                        step={1}
                        value={tripCfg.children}
                        onChange={e =>
                          updateTripField(idx, { children: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400">
                        {ui.daysLabel}
                      </label>
                      <input
                        type="number"
                        min={MIN_DAYS}
                        max={MAX_DAYS}
                        step={1}
                        value={tripCfg.days}
                        onChange={e =>
                          updateTripField(idx, { days: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400">
                        {ui.dailyCostLabel}
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={50}
                        value={tripCfg.dailyCostPerAdult}
                        onChange={e =>
                          updateTripField(idx, {
                            dailyCostPerAdult: e.target.value,
                          })
                        }
                        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-sky-500/40"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-500 dark:text-gray-400">
                    <span>
                      {ui.dailyRefHint(
                        refInfo.transport,
                        refInfo.accommodation,
                        refInfo.meals,
                        refInfo.tickets
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateTripField(idx, {
                          dailyCostPerAdult: String(refInfo.dailyTotal),
                        })
                      }
                      className="text-sky-600 dark:text-sky-400 hover:underline font-medium"
                    >
                      {ui.useTierRefBtn} ({refInfo.dailyTotal})
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Validation Error */}
        {errorCode && (
          <div className="flex items-start gap-2.5 p-4 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-sm">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <span>
              {errorTripIndex ? ui.errorTripPrefix(errorTripIndex) : ''}
              {ui.errors[errorCode]}
            </span>
          </div>
        )}

        {/* Results */}
        {result && (
          <>
            {/* Income Ratio Alert */}
            {result.incomeAlertLevel === 'high' && (
              <div className="flex items-start gap-3 p-4 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200">
                <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <div className="text-sm font-semibold">{ui.alertHighTitle}</div>
                  <p className="text-xs leading-relaxed">
                    {ui.alertHighDesc(
                      (result.incomeSharePct ?? 0).toFixed(2),
                      formatMoney(result.highThresholdAmount)
                    )}
                  </p>
                </div>
              </div>
            )}

            {result.incomeAlertLevel === 'caution' && (
              <div className="flex items-start gap-3 p-4 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200">
                <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <div className="text-sm font-semibold">
                    {ui.alertCautionTitle}
                  </div>
                  <p className="text-xs leading-relaxed">
                    {ui.alertCautionDesc(
                      (result.incomeSharePct ?? 0).toFixed(2),
                      formatMoney(result.cautionThresholdAmount)
                    )}
                  </p>
                </div>
              </div>
            )}

            {result.incomeAlertLevel === 'healthy' && (
              <div className="flex items-start gap-3 p-4 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <div className="text-sm font-semibold">
                    {ui.alertHealthyTitle}
                  </div>
                  <p className="text-xs leading-relaxed">
                    {ui.alertHealthyDesc(
                      (result.incomeSharePct ?? 0).toFixed(2),
                      formatMoney(result.annualTotal),
                      formatMoney(result.annualNetIncome)
                    )}
                  </p>
                </div>
              </div>
            )}

            {result.incomeAlertLevel === 'no_income' && (
              <div className="flex items-start gap-3 p-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 text-gray-700 dark:text-gray-300">
                <Info className="w-5 h-5 text-gray-500 flex-shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <div className="text-sm font-semibold">
                    {ui.alertNoIncomeTitle}
                  </div>
                  <p className="text-xs leading-relaxed">
                    {ui.alertNoIncomeDesc}
                  </p>
                </div>
              </div>
            )}

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1">
                <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                  <Wallet className="w-3.5 h-3.5 text-sky-500" />
                  <span>{ui.kpiAnnualTotalTitle}</span>
                </div>
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100 tabular-nums">
                  {formatMoney(result.annualTotal)}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiAnnualTotalSub(
                    formatMoney(result.tripsSubtotal),
                    formatMoney(result.annualFixedCost)
                  )}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1">
                <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                  <Users className="w-3.5 h-3.5 text-emerald-500" />
                  <span>{ui.kpiPerPersonTitle}</span>
                </div>
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100 tabular-nums">
                  {formatMoney(result.perPersonAnnualCost)}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiPerPersonSub(result.maxFamilyHeadcount)}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1">
                <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                  <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                  <span>{ui.kpiDailyAvgTitle}</span>
                </div>
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100 tabular-nums">
                  {formatMoney(result.overallTripDailyAverage)}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiDailyAvgSub(result.totalTravelDays, result.tripCount)}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1">
                <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                  <Percent className="w-3.5 h-3.5 text-amber-500" />
                  <span>{ui.kpiIncomeShareTitle}</span>
                </div>
                <div
                  className={`text-2xl font-bold tabular-nums ${
                    result.incomeAlertLevel === 'high'
                      ? 'text-rose-600 dark:text-rose-400'
                      : result.incomeAlertLevel === 'caution'
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {result.incomeSharePct !== null
                    ? `${result.incomeSharePct.toFixed(2)}%`
                    : ui.kpiIncomeNotSet}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {result.incomeSharePct !== null
                    ? ui.kpiIncomeShareSub(formatMoney(result.annualNetIncome))
                    : `${INCOME_CAUTION_THRESHOLD_PCT}% / ${INCOME_HIGH_THRESHOLD_PCT}%`}
                </div>
              </div>
            </div>

            {/* Per-Trip Breakdown Table */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
              <div>
                <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {ui.tripTableTitle}
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.tripTableSubtitle}
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-3 font-medium">{ui.colTrip}</th>
                      <th className="py-2 px-3 font-medium">{ui.colTier}</th>
                      <th className="py-2 px-3 font-medium">
                        {ui.colTravelers}
                      </th>
                      <th className="py-2 px-3 font-medium text-right">
                        {ui.colDays}
                      </th>
                      <th className="py-2 px-3 font-medium text-right">
                        {ui.colAdultDaily}
                      </th>
                      <th className="py-2 px-3 font-medium text-right">
                        {ui.colTripDailyAvg}
                      </th>
                      <th className="py-2 px-3 font-medium text-right">
                        {ui.colTripTotal}
                      </th>
                      <th className="py-2 pl-3 font-medium text-right">
                        {ui.colShare}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                    {result.tripBreakdowns.map(item => (
                      <tr
                        key={item.tripIndex}
                        className="text-gray-800 dark:text-gray-200"
                      >
                        <td className="py-2.5 pr-3 font-medium">
                          {ui.tripLabel(item.tripIndex)}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-[11px]">
                            {ui.tiers[item.tier].title}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          {ui.travelersFmt(item.adults, item.children)}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums">
                          {item.days}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums">
                          {formatMoney(item.dailyCostPerAdult)}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums">
                          {formatMoney(item.dailyAverage)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                          {formatMoney(item.tripTotal)}
                        </td>
                        <td className="py-2.5 pl-3 text-right text-gray-500 dark:text-gray-400 tabular-nums">
                          {item.shareOfAnnualPct.toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                    <tr className="text-gray-700 dark:text-gray-300 bg-gray-50/50 dark:bg-gray-800/30">
                      <td className="py-2.5 pr-3 font-medium">
                        {ui.fixedCostRowTitle}
                      </td>
                      <td className="py-2.5 px-3 text-gray-500 dark:text-gray-400" colSpan={5}>
                        {ui.fixedCostRowDesc}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                        {formatMoney(result.annualFixedCost)}
                      </td>
                      <td className="py-2.5 pl-3 text-right text-gray-500 dark:text-gray-400 tabular-nums">
                        {result.annualTotal > 0
                          ? (
                              (result.annualFixedCost / result.annualTotal) *
                              100
                            ).toFixed(1)
                          : '0.0'}
                        %
                      </td>
                    </tr>
                    <tr className="font-semibold text-gray-900 dark:text-gray-100 bg-sky-50/60 dark:bg-sky-950/30">
                      <td className="py-2.5 pr-3" colSpan={3}>
                        {ui.totalRowTitle}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums">
                        {result.totalTravelDays}
                      </td>
                      <td className="py-2.5 px-3 text-right">-</td>
                      <td className="py-2.5 px-3 text-right tabular-nums">
                        {formatMoney(result.overallTripDailyAverage)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-sky-700 dark:text-sky-300 tabular-nums">
                        {formatMoney(result.annualTotal)}
                      </td>
                      <td className="py-2.5 pl-3 text-right tabular-nums">
                        {result.annualTotal > 0 ? '100.0%' : '0.0%'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* 4-Tier Destination Comparison */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
              <div>
                <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {ui.tierComparisonTitle}
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.tierComparisonSubtitle}
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-3 font-medium">
                        {ui.colTierName}
                      </th>
                      <th className="py-2 px-3 font-medium text-right">
                        {ui.colTierDailyRef}
                      </th>
                      <th className="py-2 px-3 font-medium text-right">
                        {ui.colTierTripsCost}
                      </th>
                      <th className="py-2 px-3 font-medium text-right">
                        {ui.colTierAnnualTotal}
                      </th>
                      <th className="py-2 px-3 font-medium text-right">
                        {ui.colTierPerPerson}
                      </th>
                      <th className="py-2 px-3 font-medium text-right">
                        {ui.colTierIncomePct}
                      </th>
                      <th className="py-2 pl-3 font-medium text-right">
                        {ui.colTierDiff}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                    {result.tierComparison.map(row => (
                      <tr
                        key={row.tier}
                        className="text-gray-800 dark:text-gray-200"
                      >
                        <td className="py-2.5 pr-3">
                          <div className="font-semibold">
                            {ui.tiers[row.tier].title}
                          </div>
                          <div className="text-[11px] text-gray-500 dark:text-gray-400">
                            {ui.tiers[row.tier].desc}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums">
                          {formatMoney(row.referenceDailyPerAdult)}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums">
                          {formatMoney(row.tripsSubtotal)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                          {formatMoney(row.annualTotal)}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums">
                          {formatMoney(row.perPersonAnnual)}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums">
                          {row.incomeSharePct !== null
                            ? `${row.incomeSharePct.toFixed(2)}%`
                            : '-'}
                        </td>
                        <td
                          className={`py-2.5 pl-3 text-right font-medium tabular-nums ${
                            row.diffFromCurrent > 0.005
                              ? 'text-rose-600 dark:text-rose-400'
                              : row.diffFromCurrent < -0.005
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-gray-500'
                          }`}
                        >
                          {formatSignedMoney(row.diffFromCurrent)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 1-6 Trip Frequency Curve */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-sky-500" />
                <div>
                  <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.curveTitle}
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {ui.curveSubtitle}
                  </p>
                </div>
              </div>

              <FrequencyCurveChart
                points={result.frequencyCurve}
                cautionThreshold={result.cautionThresholdAmount}
                highThreshold={result.highThresholdAmount}
                hasIncome={result.annualNetIncome > 0}
                ui={ui}
              />
            </div>
          </>
        )}

        {/* Disclaimer & Related Links */}
        <div className="bg-gray-50 dark:bg-gray-900/70 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-2.5 text-xs text-gray-600 dark:text-gray-400">
          <div className="flex items-start gap-2">
            <Info className="w-4 h-4 text-sky-500 flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-gray-800 dark:text-gray-200">
                {ui.disclaimerTitle}：
              </span>
              <span>{ui.disclaimerBody}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <span className="text-gray-500 dark:text-gray-400">
              {ui.relatedToolsLabel}
            </span>
            <Link
              to="/misc/travel-budget-calculator"
              className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 hover:underline font-medium"
            >
              <span>{ui.singleTripLink}</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
            <Link
              to="/misc/savings-goal-calculator"
              className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 hover:underline font-medium"
            >
              <span>{ui.savingsGoalLink}</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
