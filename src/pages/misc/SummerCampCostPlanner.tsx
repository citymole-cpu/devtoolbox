import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  AGE_STAGE_ORDER,
  BUDGET_ALERT_THRESHOLD_PCT,
  BUDGET_HIGH_ALERT_THRESHOLD_PCT,
  CAMP_TYPE_ORDER,
  CITY_TIER_ORDER,
  MAX_CAMP_DAYS,
  MAX_CHILDREN,
  MIN_CAMP_DAYS,
  MIN_CHILDREN,
  PLANNER_PRESETS,
  getReferenceRates,
  parseAndCalculateSummerCamp,
  type BudgetAlertLevel,
  type CampTypeId,
  type ChildAgeStage,
  type CityTierId,
  type CostBreakdownItem,
  type DaysCurvePoint,
  type PlannerErrorCode,
  type PlannerPreset,
  type SummerCampRawInput,
} from '../../lib/summerCampCostPlanner'
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Compass,
  Info,
  MapPin,
  Percent,
  Plane,
  RotateCcw,
  Sparkles,
  Tent,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react'

const DEFAULT_PRESET = PLANNER_PRESETS[0]

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

interface UiCopy {
  presetsTitle: string
  presetLabels: Record<PlannerPreset['id'], { title: string; subtitle: string }>
  resetBtn: string
  clearBtn: string
  applyRefBtn: string
  copyReport: string
  baseSectionTitle: string
  childCountLabel: string
  childUnit: string
  ageStageLabel: string
  ageStages: Record<ChildAgeStage, { title: string; hint: string }>
  campDaysLabel: string
  daysUnit: string
  campTypeLabel: string
  campTypes: Record<CampTypeId, { title: string; desc: string; gainTip: string }>
  cityTierLabel: string
  cityTiers: Record<CityTierId, { title: string; desc: string }>
  feesSectionTitle: string
  feesSectionHint: string
  dailyCampFeeLabel: string
  dailyCampFeeHint: string
  transportLabel: string
  transportHint: string
  gearLabel: string
  gearHint: string
  pocketMoneyLabel: string
  pocketMoneyHint: string
  siblingDiscountLabel: string
  siblingDiscountDesc: string
  siblingYes: string
  siblingNo: string
  siblingRateLabel: string
  siblingSingleChildHint: string
  incomeLabel: string
  incomeHint: string
  alertBannerTitle: (pct: number, high: boolean) => string
  alertBannerBody: (totalCost: string, monthlyIncome: string) => string
  kpiTotalTitle: string
  kpiTotalSub: (grossFee: string, discountSaved: string) => string
  kpiDailyTitle: string
  kpiDailySub: (perChildTotal: string, days: number) => string
  kpiIncomeShareTitle: string
  kpiIncomeShareSub: (monthlyIncome: string) => string
  alertLabels: Record<BudgetAlertLevel, string>
  kpiSplitTitle: string
  kpiSplitSub: (campFee: string, extras: string) => string
  breakdownTitle: string
  breakdownLabels: Record<CostBreakdownItem['key'], string>
  comparisonTitle: string
  comparisonSubtitle: string
  compColType: string
  compColDailyRate: string
  compColTotal: string
  compColPerChildDaily: string
  compColShare: string
  compColDiff: string
  compColGain: string
  currentBadge: string
  perDayUnit: string
  curveTitle: string
  curveSubtitle: string
  curveYAxisLabel: string
  curveDayTick: (d: number) => string
  curveColDays: string
  curveColCampFee: string
  curveColExtras: string
  curveColTotal: string
  curveColDaily: string
  adviceTitle: string
  adviceAlert: (pct: number) => string
  adviceHealthy: (pct: number) => string
  adviceSafetyTip: string
  advicePackingTip: string
  disclaimer: string
  relatedToolsLabel: string
  extracurricularLink: string
  eduFundLink: string
  travelBudgetLink: string
  errors: Record<PlannerErrorCode, string>
  reportTitle: string
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    presetsTitle: '常见夏令营与研学预设方案',
    presetLabels: {
      local_day_balanced: { title: '本地日间营（7天）', subtitle: '1孩 · 一线城市 · 性价比高' },
      two_kids_domestic: { title: '二孩国内住宿营（10天）', subtitle: '2孩9折 · 新一线 · 易超预警' },
      overseas_immersion: { title: '海外研学营（14天）', subtitle: '1孩 · 一线 · 高预算体验' },
      zero_cost: { title: '零费用边界对照', subtitle: '全部费用清零校验' },
    },
    resetBtn: '恢复默认',
    clearBtn: '清空零费用',
    applyRefBtn: '套用当前档位参考价',
    copyReport: '复制规划报告',
    baseSectionTitle: '孩子信息、营期与营地类型',
    childCountLabel: '参加孩子数量（1–4）',
    childUnit: '个孩子',
    ageStageLabel: '孩子年龄段',
    ageStages: {
      preschool: { title: '3–6岁 学龄前', hint: '以本地半日/日间亲子营为主' },
      primary_low: { title: '7–9岁 小学低段', hint: '适合本地日间营或短途自然营' },
      primary_high: { title: '10–12岁 小学高段', hint: '独立过夜营与学科/体育专项黄金期' },
      middle_high: { title: '13–18岁 初高中', hint: '高阶学术科研或海外名校研学' },
    },
    campDaysLabel: '营期天数（3–30 天）',
    daysUnit: '天',
    campTypeLabel: '营地类型',
    campTypes: {
      local_day: {
        title: '本地日间营',
        desc: '早送晚接、无需住宿，适应期短',
        gainTip: '兼顾作息与安全感，培养基础独立性与社交能力，试错成本最低',
      },
      specialty_interest: {
        title: '兴趣专项营',
        desc: '编程/机器人/帆船/马术/艺术集训',
        gainTip: '高强度专项技能突破与作品产出，适合已有明确兴趣方向的孩子',
      },
      domestic_overnight: {
        title: '国内住宿营',
        desc: '跨省自然探索、军事拓展或研学营',
        gainTip: '脱离父母锻炼自理与团队协作，开阔地理人文视野、建立独立自信',
      },
      overseas_study: {
        title: '海外研学营',
        desc: '国际名校插班、语言沉浸与文化游学',
        gainTip: '全真外语环境与跨文化体验，提升独立应对陌生环境与国际视野',
      },
    },
    cityTierLabel: '所在城市档位（参考价基准）',
    cityTiers: {
      tier1: { title: '一线城市', desc: '北上广深参考价' },
      new_tier1: { title: '新一线·省会', desc: '杭成渝宁汉苏等' },
      tier2_3: { title: '二三线城市', desc: '区域机构参考价' },
    },
    feesSectionTitle: '费用明细与优惠设置（按单孩填写）',
    feesSectionHint: '切换营地类型或城市档位时会自动填入对应参考价，您也可以按实际机构报价自由修改',
    dailyCampFeeLabel: '营费单价（元/天/孩）',
    dailyCampFeeHint: '含课程、师资、场地及营期内食宿（按营期天数计算）',
    transportLabel: '往返交通费（元/期/孩）',
    transportHint: '市内通勤、高铁动车或国际往返机票及签证接驳',
    gearLabel: '装备与保险费（元/期/孩）',
    gearHint: '营服、户外鞋包、专项器材及高额意外/医疗保险',
    pocketMoneyLabel: '零花钱预算（元/期/孩）',
    pocketMoneyHint: '营期纪念品、加餐零食及应急零用钱',
    siblingDiscountLabel: '多孩同报折扣',
    siblingDiscountDesc: '2 个及以上孩子同报通常可享营费 8.5–9.5 折优惠（仅抵扣营费）',
    siblingYes: '享多孩折扣',
    siblingNo: '无折扣',
    siblingRateLabel: '营费折扣比例（%）',
    siblingSingleChildHint: '当前为 1 个孩子，多孩折扣仅在 2 个孩子及以上时生效。',
    incomeLabel: '家庭税后月收入（元）',
    incomeHint: `用于测算本次夏令营总花费占家庭月收入比例，超过 ${BUDGET_ALERT_THRESHOLD_PCT}% 触发预警（填 0 则不预警）`,
    alertBannerTitle: (pct, high) =>
      high
        ? `高预算预警：本次夏令营总花费已达家庭月收入的 ${pct}%（超过 ${BUDGET_HIGH_ALERT_THRESHOLD_PCT}% 单月收入红线）`
        : `预算偏高提醒：本次夏令营总花费已占家庭月收入的 ${pct}%（超过 ${BUDGET_ALERT_THRESHOLD_PCT}% 警戒线）`,
    alertBannerBody: (totalCost, monthlyIncome) =>
      `当前总花费 ${totalCost} 元，对比家庭月收入 ${monthlyIncome} 元占比较高。建议对比下方四种营地类型与不同天数曲线，合理权衡营期长度与档位。`,
    kpiTotalTitle: '夏令营总费用',
    kpiTotalSub: (grossFee, discountSaved) =>
      `折前营费 ${grossFee}${discountSaved !== '0.00' ? ` · 多孩已省 ${discountSaved}` : ''}`,
    kpiDailyTitle: '每个孩子日均费用',
    kpiDailySub: (perChildTotal, days) =>
      `单孩总费用 ${perChildTotal} · 共 ${days} 天`,
    kpiIncomeShareTitle: '占家庭月收入比',
    kpiIncomeShareSub: monthlyIncome =>
      monthlyIncome !== '0.00' ? `家庭月收入 ${monthlyIncome}` : '未填写家庭月收入',
    alertLabels: {
      zero: '零费用',
      healthy: `健康可控 (≤${BUDGET_ALERT_THRESHOLD_PCT}%)`,
      caution: `偏高预警 (${BUDGET_ALERT_THRESHOLD_PCT}%–${BUDGET_HIGH_ALERT_THRESHOLD_PCT}%)`,
      overspending: `超月薪预警 (>${BUDGET_HIGH_ALERT_THRESHOLD_PCT}%)`,
    },
    kpiSplitTitle: '营费 vs 配套杂费',
    kpiSplitSub: (campFee, extras) => `净营费 ${campFee} / 交通装备零花 ${extras}`,
    breakdownTitle: '总费用明细构成',
    breakdownLabels: {
      campFee: '营期学费（多孩折后）',
      transport: '往返交通费',
      gearAndInsurance: '装备与保险费',
      pocketMoney: '零花钱预算',
    },
    comparisonTitle: '四种营地类型横向对比',
    comparisonSubtitle: '按当前孩子数量、营期天数、城市档位与多孩折扣，横向对比四种营地的总价、日均价与成长收获',
    compColType: '营地类型',
    compColDailyRate: '营费单价/天',
    compColTotal: '总费用',
    compColPerChildDaily: '单孩日均',
    compColShare: '月收入占比',
    compColDiff: '与当前差额',
    compColGain: '核心收获提示',
    currentBadge: '当前方案',
    perDayUnit: '元/天',
    curveTitle: '不同天数下的费用变化曲线（3–30 天）',
    curveSubtitle: '固定单价与往返配套费用下，总费用随营期天数单调递增，单孩日均摊薄固定交通成本',
    curveYAxisLabel: '总费用（元）',
    curveDayTick: d => `${d}天`,
    curveColDays: '营期天数',
    curveColCampFee: '净营费',
    curveColExtras: '交通+装备+零花',
    curveColTotal: '总费用',
    curveColDaily: '单孩日均',
    adviceTitle: '规划建议与注意事项',
    adviceAlert: pct =>
      `本次夏令营预算占家庭月收入 ${pct}%（已触发 >${BUDGET_ALERT_THRESHOLD_PCT}% 预算预警）。如果同时还有常规兴趣班支出，建议优先选择性价比更高的本地/省内营，或缩短海外/高价营天数。`,
    adviceHealthy: pct =>
      `本次夏令营预算占家庭月收入 ${pct}%（处于 ≤${BUDGET_ALERT_THRESHOLD_PCT}% 安全区间），暑期现金流压力可控。`,
    adviceSafetyTip:
      '报名前重点核验：师生配比（低龄段建议 1:5 以内）、营地医疗急救预案、是否含高风险运动专项保险及退改签条款（尤其跨境机票与签证退费规则）。',
    advicePackingTip:
      '不要为短期营一次性购入过贵装备：如露营鞋包、滑雪服等可先用基础款或租赁，海外营需提前预留 10%–15% 汇率波动与突发医疗备用金。',
    disclaimer:
      '注：各城市及不同品牌夏令营/研学机构定价、住宿标准、航司淡旺季票价与多孩优惠政策差异较大，本工具测算结果仅供参考。',
    relatedToolsLabel: '相关家庭教育规划工具：',
    extracurricularLink: '孩子课外培训班年费规划器',
    eduFundLink: '子女教育金储备规划器',
    travelBudgetLink: '旅行预算计算器',
    errors: {
      INVALID_CHILD_COUNT: `孩子数量需为 ${MIN_CHILDREN}–${MAX_CHILDREN} 的整数。`,
      INVALID_CAMP_DAYS: `营期天数需为 ${MIN_CAMP_DAYS}–${MAX_CAMP_DAYS} 天的整数。`,
      INVALID_MONEY_INPUT: '费用金额需为大于或等于 0 的有效数字。',
      INVALID_DISCOUNT_RATE: '多孩折扣比例需在 0%–100% 之间。',
      INVALID_INCOME: '家庭月收入需为大于或等于 0 的有效数字。',
      OUT_OF_RANGE: '单项输入金额超出合理上限，请检查后重试。',
    },
    reportTitle: '夏令营与研学费用规划报告',
  },
  'en-US': {
    presetsTitle: 'Common Summer Camp & Study Tour Presets',
    presetLabels: {
      local_day_balanced: { title: 'Local Day Camp (7d)', subtitle: '1 child · Tier-1 · Budget-friendly' },
      two_kids_domestic: { title: '2 Kids Domestic Overnight (10d)', subtitle: '10% sibling off · New Tier-1' },
      overseas_immersion: { title: 'Overseas Study Tour (14d)', subtitle: '1 child · Tier-1 · Premium' },
      zero_cost: { title: 'Zero-Cost Boundary', subtitle: 'All expenses set to 0' },
    },
    resetBtn: 'Reset Default',
    clearBtn: 'Zero All Fees',
    applyRefBtn: 'Apply Tier Reference Rates',
    copyReport: 'Copy Plan Report',
    baseSectionTitle: 'Children, Duration & Camp Type',
    childCountLabel: 'Number of Children (1–4)',
    childUnit: 'child(ren)',
    ageStageLabel: 'Child Age Group',
    ageStages: {
      preschool: { title: '3–6 yrs Preschool', hint: 'Local half-day / parent-child camps' },
      primary_low: { title: '7–9 yrs Lower Primary', hint: 'Local day or short nature camps' },
      primary_high: { title: '10–12 yrs Upper Primary', hint: 'Overnight & specialty skill camps' },
      middle_high: { title: '13–18 yrs Teens', hint: 'Academic research & overseas study' },
    },
    campDaysLabel: 'Camp Duration (3–30 days)',
    daysUnit: 'days',
    campTypeLabel: 'Camp Type',
    campTypes: {
      local_day: {
        title: 'Local Day Camp',
        desc: 'Daily drop-off, sleep at home',
        gainTip: 'Low transition stress, builds routine & social skills at lowest cost',
      },
      specialty_interest: {
        title: 'Specialty Interest Camp',
        desc: 'Coding, robotics, sailing, arts intensive',
        gainTip: 'Focused skill breakthrough and tangible portfolio/project outcomes',
      },
      domestic_overnight: {
        title: 'Domestic Overnight Camp',
        desc: 'Cross-province nature, outdoor or study camp',
        gainTip: 'Builds independence, self-care, teamwork & broader cultural horizons',
      },
      overseas_study: {
        title: 'Overseas Study Tour',
        desc: 'International school immersion & travel',
        gainTip: 'Full language immersion, global perspective & cross-cultural adaptability',
      },
    },
    cityTierLabel: 'City Tier (Reference Benchmark)',
    cityTiers: {
      tier1: { title: 'Tier-1 City', desc: 'Beijing / Shanghai / GZ / SZ' },
      new_tier1: { title: 'New Tier-1 / Capital', desc: 'Hangzhou / Chengdu / Wuhan' },
      tier2_3: { title: 'Tier-2 / 3 City', desc: 'Regional local pricing' },
    },
    feesSectionTitle: 'Fee Details & Sibling Discount (Per Child)',
    feesSectionHint: 'Reference rates load automatically when switching camp type or city tier; adjust freely to match actual quotes',
    dailyCampFeeLabel: 'Daily Camp Fee (per child/day)',
    dailyCampFeeHint: 'Tuition, instructors, venue, and camp meals/lodging',
    transportLabel: 'Round-Trip Transport (per child)',
    transportHint: 'Local commute, high-speed rail, or international flights & visa',
    gearLabel: 'Gear & Insurance (per child)',
    gearHint: 'Uniforms, outdoor gear, equipment, and accident/medical insurance',
    pocketMoneyLabel: 'Pocket Money Budget (per child)',
    pocketMoneyHint: 'Souvenirs, snacks, and emergency spending',
    siblingDiscountLabel: 'Sibling Multi-Child Discount',
    siblingDiscountDesc: 'Usually 5%–15% off camp tuition when enrolling 2+ children together',
    siblingYes: 'Apply Discount',
    siblingNo: 'No Discount',
    siblingRateLabel: 'Camp Fee Discount (%)',
    siblingSingleChildHint: 'Currently 1 child; sibling discount applies only when enrolling 2+ children.',
    incomeLabel: 'Monthly Household Net Income',
    incomeHint: `Triggers alert if camp cost exceeds ${BUDGET_ALERT_THRESHOLD_PCT}% of monthly income (enter 0 to disable)`,
    alertBannerTitle: (pct, high) =>
      high
        ? `High Budget Alert: Total cost is ${pct}% of monthly income (above ${BUDGET_HIGH_ALERT_THRESHOLD_PCT}% threshold)`
        : `Budget Caution: Total cost is ${pct}% of monthly income (above ${BUDGET_ALERT_THRESHOLD_PCT}% threshold)`,
    alertBannerBody: (totalCost, monthlyIncome) =>
      `Total camp cost (${totalCost}) represents a significant share of monthly income (${monthlyIncome}). Compare the 4 camp types and duration curve below to optimize your budget.`,
    kpiTotalTitle: 'Total Camp Cost',
    kpiTotalSub: (grossFee, discountSaved) =>
      `Gross fee ${grossFee}${discountSaved !== '0.00' ? ` · Sibling saved ${discountSaved}` : ''}`,
    kpiDailyTitle: 'Daily Cost Per Child',
    kpiDailySub: (perChildTotal, days) =>
      `${perChildTotal} per child · ${days} days`,
    kpiIncomeShareTitle: 'Share of Monthly Income',
    kpiIncomeShareSub: monthlyIncome =>
      monthlyIncome !== '0.00' ? `Monthly income ${monthlyIncome}` : 'Income not set',
    alertLabels: {
      zero: 'Zero Cost',
      healthy: `Healthy (≤${BUDGET_ALERT_THRESHOLD_PCT}%)`,
      caution: `Caution (${BUDGET_ALERT_THRESHOLD_PCT}%–${BUDGET_HIGH_ALERT_THRESHOLD_PCT}%)`,
      overspending: `High Alert (>${BUDGET_HIGH_ALERT_THRESHOLD_PCT}%)`,
    },
    kpiSplitTitle: 'Camp Fee vs Extras',
    kpiSplitSub: (campFee, extras) => `Net fee ${campFee} / Extras ${extras}`,
    breakdownTitle: 'Cost Breakdown',
    breakdownLabels: {
      campFee: 'Camp Tuition (Net)',
      transport: 'Round-Trip Transport',
      gearAndInsurance: 'Gear & Insurance',
      pocketMoney: 'Pocket Money',
    },
    comparisonTitle: '4 Camp Types Comparison',
    comparisonSubtitle: 'Side-by-side comparison using current child count, duration, city tier & sibling discount',
    compColType: 'Camp Type',
    compColDailyRate: 'Fee / Day',
    compColTotal: 'Total Cost',
    compColPerChildDaily: 'Daily / Child',
    compColShare: 'Income Share',
    compColDiff: 'Diff vs Current',
    compColGain: 'Key Learning Takeaway',
    currentBadge: 'Current',
    perDayUnit: '/day',
    curveTitle: 'Cost Curve by Camp Duration (3–30 Days)',
    curveSubtitle: 'Total cost rises monotonically with days while fixed transport/gear costs dilute per-day average',
    curveYAxisLabel: 'Total Cost',
    curveDayTick: d => `${d}d`,
    curveColDays: 'Days',
    curveColCampFee: 'Net Camp Fee',
    curveColExtras: 'Extras',
    curveColTotal: 'Total Cost',
    curveColDaily: 'Daily / Child',
    adviceTitle: 'Planning Advice & Checklist',
    adviceAlert: pct =>
      `This camp budget equals ${pct}% of monthly income (above the ${BUDGET_ALERT_THRESHOLD_PCT}% guideline). Consider shortening duration or choosing a local/domestic camp if regular tutoring is also ongoing.`,
    adviceHealthy: pct =>
      `This camp budget is ${pct}% of monthly income (within the ≤${BUDGET_ALERT_THRESHOLD_PCT}% healthy zone), keeping seasonal cash flow manageable.`,
    adviceSafetyTip:
      'Before booking, verify instructor-to-child ratio (ideally ≤1:5 for younger kids), medical emergency protocols, activity-specific insurance, and cancellation/refund policies.',
    advicePackingTip:
      'Avoid overspending on one-off specialty gear for short camps—rent or buy entry-level basics, and keep a 10%–15% buffer for overseas FX or medical contingencies.',
    disclaimer:
      'Note: Prices vary significantly across camp providers, cities, accommodation tiers, and flight seasons. All estimates are for family budgeting reference only.',
    relatedToolsLabel: 'Related Family & Education Tools:',
    extracurricularLink: 'Extracurricular Tuition Planner',
    eduFundLink: 'Education Fund Planner',
    travelBudgetLink: 'Travel Budget Calculator',
    errors: {
      INVALID_CHILD_COUNT: `Children must be an integer between ${MIN_CHILDREN} and ${MAX_CHILDREN}.`,
      INVALID_CAMP_DAYS: `Camp duration must be an integer between ${MIN_CAMP_DAYS} and ${MAX_CAMP_DAYS} days.`,
      INVALID_MONEY_INPUT: 'Fee amounts must be non-negative numbers.',
      INVALID_DISCOUNT_RATE: 'Sibling discount rate must be between 0% and 100%.',
      INVALID_INCOME: 'Monthly income must be a non-negative number.',
      OUT_OF_RANGE: 'Input amount exceeds maximum allowed range.',
    },
    reportTitle: 'Summer Camp & Study Tour Budget Report',
  },
  'ja-JP': {
    presetsTitle: 'よく使われるサマーキャンプ・研修プリセット',
    presetLabels: {
      local_day_balanced: { title: '通い型デイキャンプ (7日)', subtitle: '1人 · 主要都市 · 高コスパ' },
      two_kids_domestic: { title: '2人国内宿泊キャンプ (10日)', subtitle: '兄弟10%割引 · 準主要都市' },
      overseas_immersion: { title: '海外語学・研修キャンプ (14日)', subtitle: '1人 · 主要都市 · 高予算' },
      zero_cost: { title: 'ゼロ費用境界テスト', subtitle: '全項目 0 で確認' },
    },
    resetBtn: '初期値に戻す',
    clearBtn: '費用をすべて0に',
    applyRefBtn: '都市ランク参考価格を適用',
    copyReport: '計画レポートをコピー',
    baseSectionTitle: '人数・期間・キャンプ種別',
    childCountLabel: '参加する子どもの人数（1–4）',
    childUnit: '人',
    ageStageLabel: '年齢層',
    ageStages: {
      preschool: { title: '3–6歳 未就学', hint: '近隣の通い型・親子参加向け' },
      primary_low: { title: '7–9歳 小学低学年', hint: '日帰りや短期自然体験向け' },
      primary_high: { title: '10–12歳 小学高学年', hint: '自立宿泊・専門スキル集中期' },
      middle_high: { title: '13–18歳 中高生', hint: '学術探究・海外研修向け' },
    },
    campDaysLabel: 'キャンプ日数（3–30 日）',
    daysUnit: '日',
    campTypeLabel: 'キャンプ種別',
    campTypes: {
      local_day: {
        title: '通い型デイキャンプ',
        desc: '朝送り夕方迎え・宿泊なし',
        gainTip: '生活リズムを崩さず安心感が高い。初めての一人参加や低予算に最適',
      },
      specialty_interest: {
        title: '専門・興味特化キャンプ',
        desc: 'プログラミング・ヨット・乗馬・芸術集中',
        gainTip: '特定分野の集中習得と作品・成果づくりに最適',
      },
      domestic_overnight: {
        title: '国内宿泊キャンプ',
        desc: '自然体験・アウトドア・国内研修宿泊',
        gainTip: '親元を離れた自立心、生活習慣、協調性、広い視野を養う',
      },
      overseas_study: {
        title: '海外サマースクール・研修',
        desc: '海外校体験・語学イマージョン・異文化研修',
        gainTip: 'リアルな語学環境と異文化対応力、国際感覚を大きく伸ばす',
      },
    },
    cityTierLabel: '都市ランク（参考単価基準）',
    cityTiers: {
      tier1: { title: '一線都市', desc: '大都市圏の相場基準' },
      new_tier1: { title: '準主要都市', desc: '省都・中核都市相場' },
      tier2_3: { title: '地方都市', desc: '地域密着型の相場' },
    },
    feesSectionTitle: '費用明細と兄弟割引（子ども1人あたり）',
    feesSectionHint: '種別や都市ランクを切り替えると参考単価が自動入力されます（自由に変更可能）',
    dailyCampFeeLabel: 'キャンプ参加費単価（1人1日あたり）',
    dailyCampFeeHint: '授業料・講師・施設・期間中の食事宿泊費など',
    transportLabel: '往復交通費（1人1回あたり）',
    transportHint: '市内送迎、新幹線・飛行機・ビザ手配費など',
    gearLabel: '装備・保険料（1人あたり）',
    gearHint: 'ユニフォーム、アウトドア用品、傷害・医療保険',
    pocketMoneyLabel: 'お小遣い予算（1人あたり）',
    pocketMoneyHint: 'お土産、軽食、緊急時の予備現金',
    siblingDiscountLabel: '兄弟同時申込割引',
    siblingDiscountDesc: '2人以上の同時申込でキャンプ参加費が 5%〜15% 割引される場合があります',
    siblingYes: '割引を適用',
    siblingNo: '割引なし',
    siblingRateLabel: '参加費割引率（%）',
    siblingSingleChildHint: '現在1人のため、兄弟割引は2人以上の場合のみ有効です。',
    incomeLabel: '世帯手取り月収',
    incomeHint: `総費用が月収の ${BUDGET_ALERT_THRESHOLD_PCT}% を超えると予算警告を表示（0 で無効）`,
    alertBannerTitle: (pct, high) =>
      high
        ? `高予算警告：総費用が世帯月収の ${pct}% に達しています（${BUDGET_HIGH_ALERT_THRESHOLD_PCT}% 超過）`
        : `予算注意：総費用が世帯月収の ${pct}% です（${BUDGET_ALERT_THRESHOLD_PCT}% 警戒ライン超過）`,
    alertBannerBody: (totalCost, monthlyIncome) =>
      `今回の総費用 ${totalCost} は世帯月収 ${monthlyIncome} に対して高い水準です。下の4種別比較や日数カーブを参考に期間やプランを調整してください。`,
    kpiTotalTitle: 'キャンプ総費用',
    kpiTotalSub: (grossFee, discountSaved) =>
      `割引前参加費 ${grossFee}${discountSaved !== '0.00' ? ` · 兄弟割引 -${discountSaved}` : ''}`,
    kpiDailyTitle: '子ども1人あたり1日平均',
    kpiDailySub: (perChildTotal, days) =>
      `1人合計 ${perChildTotal} · ${days} 日間`,
    kpiIncomeShareTitle: '世帯月収に対する割合',
    kpiIncomeShareSub: monthlyIncome =>
      monthlyIncome !== '0.00' ? `世帯月収 ${monthlyIncome}` : '月収未入力',
    alertLabels: {
      zero: '費用ゼロ',
      healthy: `健全範囲 (≤${BUDGET_ALERT_THRESHOLD_PCT}%)`,
      caution: `やや高め (${BUDGET_ALERT_THRESHOLD_PCT}%–${BUDGET_HIGH_ALERT_THRESHOLD_PCT}%)`,
      overspending: `月収超過警告 (>${BUDGET_HIGH_ALERT_THRESHOLD_PCT}%)`,
    },
    kpiSplitTitle: '参加費 vs 付帯費用',
    kpiSplitSub: (campFee, extras) => `純参加費 ${campFee} / 交通装備等 ${extras}`,
    breakdownTitle: '総費用内訳',
    breakdownLabels: {
      campFee: 'キャンプ参加費（割引後）',
      transport: '往復交通費',
      gearAndInsurance: '装備・保険料',
      pocketMoney: 'お小遣い予算',
    },
    comparisonTitle: '4つのキャンプ種別 横断比較',
    comparisonSubtitle: '現在の人数・日数・都市ランク・兄弟割引で、4種類の総費用・1日単価・成長メリットを比較',
    compColType: '種別',
    compColDailyRate: '参加費/日',
    compColTotal: '総費用',
    compColPerChildDaily: '1人日平均',
    compColShare: '月収比',
    compColDiff: '現在との差額',
    compColGain: '期待できる成長',
    currentBadge: '現在の選択',
    perDayUnit: '/日',
    curveTitle: '日数別の費用推移カーブ（3–30 日）',
    curveSubtitle: '日数が増えるほど総費用は単調増加し、固定の交通・装備費は1日あたりに薄まります',
    curveYAxisLabel: '総費用',
    curveDayTick: d => `${d}日`,
    curveColDays: '日数',
    curveColCampFee: '純参加費',
    curveColExtras: '交通・装備等',
    curveColTotal: '総費用',
    curveColDaily: '1人日平均',
    adviceTitle: '計画アドバイス・チェックリスト',
    adviceAlert: pct =>
      `総費用が世帯月収の ${pct}%（${BUDGET_ALERT_THRESHOLD_PCT}% 基準超過）です。通常の習い事と重なる場合は、日数の短縮や通い型・国内型の検討をおすすめします。`,
    adviceHealthy: pct =>
      `総費用は世帯月収の ${pct}%（≤${BUDGET_ALERT_THRESHOLD_PCT}%）で、季節支出として管理可能な水準です。`,
    adviceSafetyTip:
      '申込前に講師比率（低年齢は1:5以下推奨）、医療緊急体制、専門傷害保険の有無、キャンセル・航空券返金規定を必ず確認してください。',
    advicePackingTip:
      '短期キャンプ向けに高価な専用装備を買い揃えずレンタルや汎用で代用し、海外研修では為替変動や医療予備費として10%〜15%の余裕を見ておくと安心です。',
    disclaimer:
      '注：キャンプ料金は主催団体、都市、宿泊水準、航空券の時期、兄弟割引条件により大きく異なります。試算結果は家計計画の参考値としてご利用ください。',
    relatedToolsLabel: '関連する教育・家計ツール：',
    extracurricularLink: '習い事年間費用計画計算機',
    eduFundLink: '教育資金積立プランナー',
    travelBudgetLink: '旅行予算計算機',
    errors: {
      INVALID_CHILD_COUNT: `子どもの人数は ${MIN_CHILDREN}〜${MAX_CHILDREN} の整数で入力してください。`,
      INVALID_CAMP_DAYS: `日数は ${MIN_CAMP_DAYS}〜${MAX_CAMP_DAYS} 日の整数で入力してください。`,
      INVALID_MONEY_INPUT: '金額は 0 以上の有効な数値を入力してください。',
      INVALID_DISCOUNT_RATE: '割引率は 0%〜100% の間で入力してください。',
      INVALID_INCOME: '月収は 0 以上の有効な数値を入力してください。',
      OUT_OF_RANGE: '入力金額が許容上限を超えています。',
    },
    reportTitle: 'サマーキャンプ・研修費用計画レポート',
  },
}

const BREAKDOWN_COLORS: Record<CostBreakdownItem['key'], string> = {
  campFee: 'bg-orange-500',
  transport: 'bg-sky-500',
  gearAndInsurance: 'bg-emerald-500',
  pocketMoney: 'bg-amber-400',
}

function DaysCostCurveChart({
  points,
  yAxisLabel,
  dayTick,
}: {
  points: DaysCurvePoint[]
  yAxisLabel: string
  dayTick: (d: number) => string
}) {
  const width = 620
  const height = 220
  const padLeft = 64
  const padRight = 24
  const padTop = 20
  const padBottom = 34
  const innerW = width - padLeft - padRight
  const innerH = height - padTop - padBottom

  const maxVal = Math.max(...points.map(p => p.totalCost), 100)
  const yMax = Math.ceil((maxVal * 1.12) / 100) * 100

  const minDay = MIN_CAMP_DAYS
  const maxDay = MAX_CAMP_DAYS

  const toX = (d: number) => padLeft + ((d - minDay) / (maxDay - minDay)) * innerW
  const toY = (v: number) => padTop + ((yMax - v) / yMax) * innerH

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map(r => Math.round(r * yMax))

  const polyPoints = points
    .map(p => `${toX(p.days).toFixed(1)},${toY(p.totalCost).toFixed(1)}`)
    .join(' ')

  const areaPoints = [
    `${toX(points[0].days).toFixed(1)},${toY(0).toFixed(1)}`,
    ...points.map(p => `${toX(p.days).toFixed(1)},${toY(p.totalCost).toFixed(1)}`),
    `${toX(points[points.length - 1].days).toFixed(1)},${toY(0).toFixed(1)}`,
  ].join(' ')

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full min-w-[360px] h-auto select-none"
        role="img"
        aria-label={yAxisLabel}
      >
        {yTicks.map((val, idx) => {
          const y = toY(val)
          return (
            <g key={idx}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="currentColor"
                className="text-gray-200 dark:text-gray-800"
                strokeDasharray={idx === 0 ? undefined : '3 3'}
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-gray-400 dark:fill-gray-500 text-[10px] font-mono"
              >
                {val.toLocaleString('en-US')}
              </text>
            </g>
          )
        })}

        {points.map(p => (
          <text
            key={p.days}
            x={toX(p.days)}
            y={height - 10}
            textAnchor="middle"
            className={`text-[10px] font-mono ${
              p.isCurrent
                ? 'fill-orange-600 dark:fill-orange-400 font-bold'
                : 'fill-gray-400 dark:fill-gray-500'
            }`}
          >
            {dayTick(p.days)}
          </text>
        ))}

        <polygon points={areaPoints} fill="rgb(249 115 22 / 0.12)" />

        <polyline
          fill="none"
          stroke="#f97316"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={polyPoints}
        />

        {points.map(p => {
          const cx = toX(p.days)
          const cy = toY(p.totalCost)
          return (
            <g key={p.days}>
              {p.isCurrent && (
                <line
                  x1={cx}
                  y1={cy}
                  x2={cx}
                  y2={toY(0)}
                  stroke="#f97316"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
              )}
              <circle
                cx={cx}
                cy={cy}
                r={p.isCurrent ? 5.5 : 3.5}
                fill={p.isCurrent ? '#ea580c' : '#f97316'}
                stroke={p.isCurrent ? '#ffffff' : 'none'}
                strokeWidth={p.isCurrent ? 2 : 0}
              />
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export default function SummerCampCostPlanner() {
  const { language } = useI18n()
  const ui = UI_COPY[language] ?? UI_COPY['zh-CN']

  const [rawInput, setRawInput] = useState<SummerCampRawInput>(DEFAULT_PRESET.input)
  const [activePreset, setActivePreset] = useState<PlannerPreset['id'] | null>(
    DEFAULT_PRESET.id
  )

  const parsed = useMemo(() => parseAndCalculateSummerCamp(rawInput), [rawInput])
  const result = parsed.ok ? parsed.data : null
  const errorCode = 'error' in parsed ? parsed.error : null

  const applyPreset = (preset: PlannerPreset) => {
    setActivePreset(preset.id)
    setRawInput(preset.input)
  }

  const applyReferenceFor = (campType: CampTypeId, cityTier: CityTierId) => {
    const ref = getReferenceRates(campType, cityTier)
    setActivePreset(null)
    setRawInput(prev => ({
      ...prev,
      campType,
      cityTier,
      dailyCampFeePerChild: String(ref.dailyCampFeePerChild),
      transportPerChild: String(ref.transportPerChild),
      gearAndInsurancePerChild: String(ref.gearAndInsurancePerChild),
      pocketMoneyPerChild: String(ref.pocketMoneyPerChild),
    }))
  }

  const copyReportText = useMemo(() => {
    if (!result) return ''
    const lines = [
      `=== ${ui.reportTitle} ===`,
      `${ui.childCountLabel}: ${result.childCount} | ${ui.campDaysLabel}: ${result.campDays} ${ui.daysUnit}`,
      `${ui.campTypeLabel}: ${ui.campTypes[result.campType].title} | ${ui.cityTierLabel}: ${ui.cityTiers[result.cityTier].title}`,
      `${ui.kpiTotalTitle}: ${formatMoney(result.totalCost)} (${ui.kpiDailyTitle}: ${formatMoney(result.perChildDailyCost)})`,
      `${ui.kpiIncomeShareTitle}: ${result.incomeSharePct}% (${ui.alertLabels[result.budgetAlertLevel]})`,
      '',
      `--- ${ui.breakdownTitle} ---`,
      ...result.breakdown.map(
        b => `- ${ui.breakdownLabels[b.key]}: ${formatMoney(b.amount)} (${b.sharePct}%)`
      ),
      '',
      `--- ${ui.comparisonTitle} ---`,
      ...result.campComparison.map(
        c =>
          `- ${ui.campTypes[c.campType].title}${c.isCurrent ? ` [${ui.currentBadge}]` : ''}: ${formatMoney(c.totalCost)} (${ui.compColPerChildDaily}: ${formatMoney(c.perChildDailyCost)})`
      ),
      '',
      ui.disclaimer,
    ]
    return lines.join('\n')
  }, [result, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Presets & Actions */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <Sparkles className="w-4 h-4 text-orange-500" />
              <span>{ui.presetsTitle}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => applyPreset(DEFAULT_PRESET)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {ui.resetBtn}
              </button>
              <button
                type="button"
                onClick={() => applyPreset(PLANNER_PRESETS[3])}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {ui.clearBtn}
              </button>
              {result && <CopyButton text={copyReportText} label={ui.copyReport} />}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {PLANNER_PRESETS.map(preset => {
              const active = activePreset === preset.id
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`text-left p-3 rounded-lg border transition-colors ${
                    active
                      ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                >
                  <div
                    className={`text-xs font-semibold ${
                      active
                        ? 'text-orange-600 dark:text-orange-400'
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

        {/* Inputs: Children, Days, Camp Type & City Tier */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-5">
          <div className="flex items-center gap-2">
            <Tent className="w-4 h-4 text-orange-500" />
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {ui.baseSectionTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Child Count */}
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.childCountLabel}
              </label>
              <div className="flex gap-1.5 mb-2">
                {[1, 2, 3, 4].map(n => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      setActivePreset(null)
                      setRawInput(prev => ({ ...prev, childCount: String(n) }))
                    }}
                    className={`flex-1 py-1.5 text-xs rounded-lg border transition-colors ${
                      rawInput.childCount === String(n)
                        ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 font-medium'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    {n} {ui.childUnit}
                  </button>
                ))}
              </div>
              <input
                type="number"
                min={MIN_CHILDREN}
                max={MAX_CHILDREN}
                step={1}
                value={rawInput.childCount}
                onChange={e => {
                  setActivePreset(null)
                  setRawInput(prev => ({ ...prev, childCount: e.target.value }))
                }}
                className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
              />
            </div>

            {/* Age Stage */}
            <div className="lg:col-span-2">
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.ageStageLabel}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {AGE_STAGE_ORDER.map(stage => {
                  const active = rawInput.ageStage === stage
                  return (
                    <button
                      key={stage}
                      type="button"
                      onClick={() => {
                        setActivePreset(null)
                        setRawInput(prev => ({ ...prev, ageStage: stage }))
                      }}
                      className={`text-left p-2.5 rounded-lg border transition-colors ${
                        active
                          ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40'
                          : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                      }`}
                    >
                      <div
                        className={`text-xs font-semibold ${
                          active
                            ? 'text-orange-600 dark:text-orange-400'
                            : 'text-gray-900 dark:text-gray-100'
                        }`}
                      >
                        {ui.ageStages[stage].title}
                      </div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                        {ui.ageStages[stage].hint}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Camp Days */}
          <div className="pt-2 border-t border-gray-100 dark:border-gray-800 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                <CalendarDays className="w-3.5 h-3.5 text-orange-500" />
                {ui.campDaysLabel}
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                {[3, 5, 7, 10, 14, 21, 30].map(d => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      setActivePreset(null)
                      setRawInput(prev => ({ ...prev, campDays: String(d) }))
                    }}
                    className={`px-2.5 py-1 text-xs rounded-md border transition-colors ${
                      rawInput.campDays === String(d)
                        ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 font-medium'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    {d} {ui.daysUnit}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min={MIN_CAMP_DAYS}
                max={MAX_CAMP_DAYS}
                step={1}
                value={Math.min(MAX_CAMP_DAYS, Math.max(MIN_CAMP_DAYS, Number(rawInput.campDays) || 7))}
                onChange={e => {
                  setActivePreset(null)
                  setRawInput(prev => ({ ...prev, campDays: e.target.value }))
                }}
                className="flex-1 accent-orange-500"
              />
              <input
                type="number"
                min={MIN_CAMP_DAYS}
                max={MAX_CAMP_DAYS}
                step={1}
                value={rawInput.campDays}
                onChange={e => {
                  setActivePreset(null)
                  setRawInput(prev => ({ ...prev, campDays: e.target.value }))
                }}
                className="w-24 px-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-right tabular-nums focus:outline-none focus:ring-2 focus:ring-orange-500/40"
              />
            </div>
          </div>

          {/* Camp Type */}
          <div className="pt-2 border-t border-gray-100 dark:border-gray-800 space-y-2">
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
              {ui.campTypeLabel}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {CAMP_TYPE_ORDER.map(typeId => {
                const active = rawInput.campType === typeId
                const ref = getReferenceRates(typeId, rawInput.cityTier)
                return (
                  <button
                    key={typeId}
                    type="button"
                    onClick={() => applyReferenceFor(typeId, rawInput.cityTier)}
                    className={`text-left p-3 rounded-lg border transition-colors ${
                      active
                        ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40'
                        : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`text-xs font-semibold ${
                          active
                            ? 'text-orange-600 dark:text-orange-400'
                            : 'text-gray-900 dark:text-gray-100'
                        }`}
                      >
                        {ui.campTypes[typeId].title}
                      </span>
                      <span className="text-[11px] font-mono text-gray-500 dark:text-gray-400">
                        {ref.dailyCampFeePerChild}
                        {ui.perDayUnit}
                      </span>
                    </div>
                    <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                      {ui.campTypes[typeId].desc}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* City Tier */}
          <div className="pt-2 border-t border-gray-100 dark:border-gray-800 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-orange-500" />
                {ui.cityTierLabel}
              </label>
              <button
                type="button"
                onClick={() => applyReferenceFor(rawInput.campType, rawInput.cityTier)}
                className="text-xs font-medium text-orange-600 dark:text-orange-400 hover:underline"
              >
                {ui.applyRefBtn}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {CITY_TIER_ORDER.map(tierId => {
                const active = rawInput.cityTier === tierId
                return (
                  <button
                    key={tierId}
                    type="button"
                    onClick={() => applyReferenceFor(rawInput.campType, tierId)}
                    className={`text-left p-2.5 rounded-lg border transition-colors ${
                      active
                        ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40'
                        : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                    }`}
                  >
                    <div
                      className={`text-xs font-semibold ${
                        active
                          ? 'text-orange-600 dark:text-orange-400'
                          : 'text-gray-900 dark:text-gray-100'
                      }`}
                    >
                      {ui.cityTiers[tierId].title}
                    </div>
                    <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                      {ui.cityTiers[tierId].desc}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Inputs: Fees, Discount & Income */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-5">
          <div>
            <div className="flex items-center gap-2">
              <Wallet className="w-4 h-4 text-orange-500" />
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.feesSectionTitle}
              </h2>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              {ui.feesSectionHint}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                {ui.dailyCampFeeLabel}
              </label>
              <input
                type="number"
                min={0}
                step={10}
                value={rawInput.dailyCampFeePerChild}
                onChange={e => {
                  setActivePreset(null)
                  setRawInput(prev => ({ ...prev, dailyCampFeePerChild: e.target.value }))
                }}
                className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-orange-500/40"
              />
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                {ui.dailyCampFeeHint}
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                {ui.transportLabel}
              </label>
              <input
                type="number"
                min={0}
                step={50}
                value={rawInput.transportPerChild}
                onChange={e => {
                  setActivePreset(null)
                  setRawInput(prev => ({ ...prev, transportPerChild: e.target.value }))
                }}
                className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-orange-500/40"
              />
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                {ui.transportHint}
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                {ui.gearLabel}
              </label>
              <input
                type="number"
                min={0}
                step={50}
                value={rawInput.gearAndInsurancePerChild}
                onChange={e => {
                  setActivePreset(null)
                  setRawInput(prev => ({ ...prev, gearAndInsurancePerChild: e.target.value }))
                }}
                className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-orange-500/40"
              />
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                {ui.gearHint}
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                {ui.pocketMoneyLabel}
              </label>
              <input
                type="number"
                min={0}
                step={50}
                value={rawInput.pocketMoneyPerChild}
                onChange={e => {
                  setActivePreset(null)
                  setRawInput(prev => ({ ...prev, pocketMoneyPerChild: e.target.value }))
                }}
                className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-orange-500/40"
              />
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                {ui.pocketMoneyHint}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-gray-100 dark:border-gray-800">
            {/* Sibling Discount */}
            <div className="p-3.5 rounded-lg bg-gray-50 dark:bg-gray-800/50 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-orange-500" />
                    {ui.siblingDiscountLabel}
                  </div>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.siblingDiscountDesc}
                  </p>
                </div>
                <div className="flex gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setActivePreset(null)
                      setRawInput(prev => ({ ...prev, siblingDiscountEnabled: true }))
                    }}
                    className={`px-2.5 py-1 text-xs rounded-md border transition-colors ${
                      rawInput.siblingDiscountEnabled
                        ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 font-medium'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    {ui.siblingYes}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActivePreset(null)
                      setRawInput(prev => ({ ...prev, siblingDiscountEnabled: false }))
                    }}
                    className={`px-2.5 py-1 text-xs rounded-md border transition-colors ${
                      !rawInput.siblingDiscountEnabled
                        ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 font-medium'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    {ui.siblingNo}
                  </button>
                </div>
              </div>

              {rawInput.siblingDiscountEnabled && (
                <div className="flex items-center gap-3">
                  <label className="text-xs text-gray-600 dark:text-gray-300 shrink-0">
                    {ui.siblingRateLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={1}
                    value={rawInput.siblingDiscountRatePct}
                    onChange={e => {
                      setActivePreset(null)
                      setRawInput(prev => ({ ...prev, siblingDiscountRatePct: e.target.value }))
                    }}
                    className="w-24 px-2.5 py-1 text-xs rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 tabular-nums"
                  />
                  {Number(rawInput.childCount) < 2 && (
                    <span className="text-[11px] text-amber-600 dark:text-amber-400">
                      {ui.siblingSingleChildHint}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Household Monthly Income */}
            <div className="p-3.5 rounded-lg bg-gray-50 dark:bg-gray-800/50 space-y-2">
              <label className="block text-xs font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
                <Percent className="w-3.5 h-3.5 text-orange-500" />
                {ui.incomeLabel}
              </label>
              <input
                type="number"
                min={0}
                step={1000}
                value={rawInput.householdMonthlyIncome}
                onChange={e => {
                  setActivePreset(null)
                  setRawInput(prev => ({ ...prev, householdMonthlyIncome: e.target.value }))
                }}
                className="w-full px-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-orange-500/40"
              />
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                {ui.incomeHint}
              </p>
            </div>
          </div>
        </div>

        {/* Error Display */}
        {errorCode && (
          <div className="flex items-center gap-2.5 p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 text-sm text-red-700 dark:text-red-300">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{ui.errors[errorCode]}</span>
          </div>
        )}

        {/* Results */}
        {result && (
          <>
            {/* Budget Alert Banner */}
            {result.isBudgetAlert && (
              <div
                className={`flex items-start gap-3 p-4 rounded-xl border ${
                  result.budgetAlertLevel === 'overspending'
                    ? 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200'
                    : 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                }`}
              >
                <AlertTriangle
                  className={`w-5 h-5 shrink-0 mt-0.5 ${
                    result.budgetAlertLevel === 'overspending'
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                />
                <div className="space-y-1 text-xs">
                  <div className="font-semibold text-sm">
                    {ui.alertBannerTitle(
                      result.incomeSharePct,
                      result.budgetAlertLevel === 'overspending'
                    )}
                  </div>
                  <p className="leading-relaxed">
                    {ui.alertBannerBody(
                      formatMoney(result.totalCost),
                      formatMoney(result.householdMonthlyIncome)
                    )}
                  </p>
                </div>
              </div>
            )}

            {/* 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.kpiTotalTitle}</div>
                <div className="text-2xl font-bold text-orange-600 dark:text-orange-400 tabular-nums">
                  {formatMoney(result.totalCost)}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiTotalSub(
                    formatMoney(result.campFeeGrossTotal),
                    formatMoney(result.siblingDiscountAmount)
                  )}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.kpiDailyTitle}</div>
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100 tabular-nums">
                  {formatMoney(result.perChildDailyCost)}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiDailySub(formatMoney(result.perChildTotalCost), result.campDays)}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {ui.kpiIncomeShareTitle}
                  </span>
                  <span
                    className={`px-2 py-0.5 text-[10px] font-medium rounded-full ${
                      result.budgetAlertLevel === 'overspending'
                        ? 'bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300'
                        : result.budgetAlertLevel === 'caution'
                          ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                          : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    {ui.alertLabels[result.budgetAlertLevel]}
                  </span>
                </div>
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100 tabular-nums">
                  {result.incomeSharePct}%
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiIncomeShareSub(formatMoney(result.householdMonthlyIncome))}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.kpiSplitTitle}</div>
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100 tabular-nums">
                  {result.totalCost > 0
                    ? `${Math.round((result.campFeeNetTotal / result.totalCost) * 100)}%`
                    : '0%'}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiSplitSub(
                    formatMoney(result.campFeeNetTotal),
                    formatMoney(result.extrasTotal)
                  )}
                </div>
              </div>
            </div>

            {/* Breakdown */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.breakdownTitle}
              </h3>

              <div className="w-full h-3 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden flex">
                {result.breakdown.map(item =>
                  item.sharePct > 0 ? (
                    <div
                      key={item.key}
                      className={BREAKDOWN_COLORS[item.key]}
                      style={{ width: `${item.sharePct}%` }}
                      title={`${ui.breakdownLabels[item.key]}: ${formatMoney(item.amount)} (${item.sharePct}%)`}
                    />
                  ) : null
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {result.breakdown.map(item => (
                  <div
                    key={item.key}
                    className="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-2.5 h-2.5 rounded-full shrink-0 ${BREAKDOWN_COLORS[item.key]}`}
                      />
                      <span className="text-xs text-gray-700 dark:text-gray-300 truncate">
                        {ui.breakdownLabels[item.key]}
                      </span>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-semibold text-gray-900 dark:text-gray-100 tabular-nums">
                        {formatMoney(item.amount)}
                      </div>
                      <div className="text-[10px] text-gray-500 dark:text-gray-400 tabular-nums">
                        {item.sharePct}%
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 4 Camp Types Horizontal Comparison */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
              <div>
                <div className="flex items-center gap-2">
                  <Compass className="w-4 h-4 text-orange-500" />
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.comparisonTitle}
                  </h3>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.comparisonSubtitle}
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-3 font-medium">{ui.compColType}</th>
                      <th className="py-2 px-2 text-right font-medium">{ui.compColDailyRate}</th>
                      <th className="py-2 px-2 text-right font-medium">{ui.compColTotal}</th>
                      <th className="py-2 px-2 text-right font-medium">
                        {ui.compColPerChildDaily}
                      </th>
                      <th className="py-2 px-2 text-right font-medium">{ui.compColShare}</th>
                      <th className="py-2 px-2 text-right font-medium">{ui.compColDiff}</th>
                      <th className="py-2 pl-3 font-medium">{ui.compColGain}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {result.campComparison.map(row => (
                      <tr
                        key={row.campType}
                        className={
                          row.isCurrent
                            ? 'bg-orange-50/70 dark:bg-orange-950/25'
                            : 'hover:bg-gray-50/60 dark:hover:bg-gray-800/30'
                        }
                      >
                        <td className="py-3 pr-3">
                          <div className="flex items-center gap-1.5 font-semibold text-gray-900 dark:text-gray-100">
                            <span>{ui.campTypes[row.campType].title}</span>
                            {row.isCurrent && (
                              <span className="px-1.5 py-0.5 text-[10px] rounded bg-orange-500 text-white">
                                {ui.currentBadge}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-2 text-right tabular-nums text-gray-600 dark:text-gray-300">
                          {formatMoney(row.dailyCampFeePerChild)}
                        </td>
                        <td className="py-3 px-2 text-right tabular-nums font-bold text-gray-900 dark:text-gray-100">
                          {formatMoney(row.totalCost)}
                        </td>
                        <td className="py-3 px-2 text-right tabular-nums text-orange-600 dark:text-orange-400 font-semibold">
                          {formatMoney(row.perChildDailyCost)}
                        </td>
                        <td className="py-3 px-2 text-right tabular-nums text-gray-600 dark:text-gray-300">
                          {row.incomeSharePct}%
                        </td>
                        <td className="py-3 px-2 text-right tabular-nums">
                          {row.isCurrent ? (
                            <span className="text-gray-400">—</span>
                          ) : (
                            <span
                              className={
                                row.diffVsCurrent > 0
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-emerald-600 dark:text-emerald-400'
                              }
                            >
                              {row.diffVsCurrent > 0 ? '+' : ''}
                              {formatMoney(row.diffVsCurrent)}
                            </span>
                          )}
                        </td>
                        <td className="py-3 pl-3 text-gray-600 dark:text-gray-300 max-w-[260px]">
                          {ui.campTypes[row.campType].gainTip}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Days Cost Curve */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
              <div>
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-orange-500" />
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.curveTitle}
                  </h3>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.curveSubtitle}
                </p>
              </div>

              <DaysCostCurveChart
                points={result.daysCurve}
                yAxisLabel={ui.curveYAxisLabel}
                dayTick={ui.curveDayTick}
              />

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-2 font-medium">{ui.curveColDays}</th>
                      <th className="py-2 px-2 text-right font-medium">{ui.curveColCampFee}</th>
                      <th className="py-2 px-2 text-right font-medium">{ui.curveColExtras}</th>
                      <th className="py-2 px-2 text-right font-medium">{ui.curveColTotal}</th>
                      <th className="py-2 pl-2 text-right font-medium">{ui.curveColDaily}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {result.daysCurve.map(pt => (
                      <tr
                        key={pt.days}
                        className={
                          pt.isCurrent ? 'bg-orange-50/70 dark:bg-orange-950/25 font-semibold' : ''
                        }
                      >
                        <td className="py-2 pr-2 text-gray-900 dark:text-gray-100">
                          {pt.days} {ui.daysUnit}
                          {pt.isCurrent && (
                            <span className="ml-2 px-1.5 py-0.5 text-[10px] rounded bg-orange-500 text-white font-medium">
                              {ui.currentBadge}
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-2 text-right tabular-nums text-gray-600 dark:text-gray-300">
                          {formatMoney(pt.campFeeNetTotal)}
                        </td>
                        <td className="py-2 px-2 text-right tabular-nums text-gray-600 dark:text-gray-300">
                          {formatMoney(pt.extrasTotal)}
                        </td>
                        <td className="py-2 px-2 text-right tabular-nums text-orange-600 dark:text-orange-400">
                          {formatMoney(pt.totalCost)}
                        </td>
                        <td className="py-2 pl-2 text-right tabular-nums text-gray-700 dark:text-gray-300">
                          {formatMoney(pt.perChildDailyCost)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Conclusions & Disclaimer */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-orange-500" />
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {ui.adviceTitle}
                </h3>
              </div>

              <div
                className={`flex items-start gap-2.5 p-3 rounded-lg text-xs leading-relaxed border ${
                  result.isBudgetAlert
                    ? 'bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 border-amber-200 dark:border-amber-900/50'
                    : 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200 border-emerald-200 dark:border-emerald-900/50'
                }`}
              >
                {result.isBudgetAlert ? (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-500" />
                )}
                <span>
                  {result.isBudgetAlert
                    ? ui.adviceAlert(result.incomeSharePct)
                    : ui.adviceHealthy(result.incomeSharePct)}
                </span>
              </div>

              <div className="flex items-start gap-2.5 p-3 rounded-lg text-xs leading-relaxed bg-gray-50 dark:bg-gray-800/60 text-gray-700 dark:text-gray-300">
                <CheckCircle2 className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                <span>{ui.adviceSafetyTip}</span>
              </div>

              <div className="flex items-start gap-2.5 p-3 rounded-lg text-xs leading-relaxed bg-gray-50 dark:bg-gray-800/60 text-gray-700 dark:text-gray-300">
                <Plane className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
                <span>{ui.advicePackingTip}</span>
              </div>

              <p className="text-[11px] text-gray-500 dark:text-gray-400 pt-1">
                {ui.disclaimer}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-gray-100 dark:border-gray-800 text-xs">
                <span className="text-gray-500 dark:text-gray-400">
                  {ui.relatedToolsLabel}
                </span>
                <Link
                  to="/misc/extracurricular-tuition-planner"
                  className="inline-flex items-center gap-1 text-orange-600 dark:text-orange-400 hover:underline font-medium"
                >
                  {ui.extracurricularLink}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  to="/misc/education-fund-planner"
                  className="inline-flex items-center gap-1 text-orange-600 dark:text-orange-400 hover:underline font-medium"
                >
                  {ui.eduFundLink}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  to="/misc/travel-budget-calculator"
                  className="inline-flex items-center gap-1 text-orange-600 dark:text-orange-400 hover:underline font-medium"
                >
                  {ui.travelBudgetLink}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </>
        )}
      </div>
    </ToolPage>
  )
}
