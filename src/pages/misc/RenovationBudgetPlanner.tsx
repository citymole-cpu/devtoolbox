import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  CITY_TIERS,
  RENOVATION_CATEGORIES,
  RENOVATION_PRESETS,
  RENOVATION_TIERS,
  getPresetAmountsForMode,
  parseAndCalculateRenovationBudget,
  type CityTier,
  type PaymentStageKey,
  type RenovationBudgetFailure,
  type RenovationBudgetResult,
  type RenovationBudgetSuccess,
  type RenovationCategoryKey,
  type RenovationErrorCode,
  type RenovationMode,
  type RenovationTier,
} from '../../lib/renovationBudgetPlanner'
import {
  AlertCircle,
  AlertTriangle,
  Armchair,
  Bath,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  Hammer,
  HardHat,
  Info,
  Layers,
  PieChart,
  RotateCcw,
  Scale,
  ShieldAlert,
  Sparkles,
  Trash2,
  Tv,
  Wallet,
} from 'lucide-react'

const DEFAULT_PRESET = RENOVATION_PRESETS[0]

const QUICK_AREAS = [0, 60, 90, 100, 120, 150, 200]

const CATEGORY_STYLES: Record<
  RenovationCategoryKey,
  { stroke: string; dot: string; bar: string; badge: string }
> = {
  hard: {
    stroke: '#3b82f6',
    dot: 'bg-blue-500',
    bar: 'bg-blue-500',
    badge: 'text-blue-600 dark:text-blue-400',
  },
  labor: {
    stroke: '#f59e0b',
    dot: 'bg-amber-500',
    bar: 'bg-amber-500',
    badge: 'text-amber-600 dark:text-amber-400',
  },
  kitchen_bath: {
    stroke: '#06b6d4',
    dot: 'bg-cyan-500',
    bar: 'bg-cyan-500',
    badge: 'text-cyan-600 dark:text-cyan-400',
  },
  appliances: {
    stroke: '#8b5cf6',
    dot: 'bg-violet-500',
    bar: 'bg-violet-500',
    badge: 'text-violet-600 dark:text-violet-400',
  },
  soft: {
    stroke: '#ec4899',
    dot: 'bg-pink-500',
    bar: 'bg-pink-500',
    badge: 'text-pink-600 dark:text-pink-400',
  },
  management: {
    stroke: '#64748b',
    dot: 'bg-slate-500',
    bar: 'bg-slate-500',
    badge: 'text-slate-600 dark:text-slate-400',
  },
}

const STAGE_COLORS: Record<PaymentStageKey, string> = {
  start: 'bg-blue-500',
  hydro_electric: 'bg-amber-500',
  carpentry_masonry: 'bg-cyan-500',
  painting: 'bg-violet-500',
  completion: 'bg-emerald-500',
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

function getCategoryIcon(key: RenovationCategoryKey) {
  switch (key) {
    case 'hard':
      return <Hammer className="w-3.5 h-3.5" />
    case 'labor':
      return <HardHat className="w-3.5 h-3.5" />
    case 'kitchen_bath':
      return <Bath className="w-3.5 h-3.5" />
    case 'appliances':
      return <Tv className="w-3.5 h-3.5" />
    case 'soft':
      return <Armchair className="w-3.5 h-3.5" />
    case 'management':
      return <ClipboardCheck className="w-3.5 h-3.5" />
  }
}

interface UiCopy {
  presetsTitle: string
  presetLabels: Record<string, { title: string; subtitle: string }>
  resetBtn: string
  clearBtn: string
  copyReport: string
  basicInputTitle: string
  areaLabel: string
  areaPlaceholder: string
  areaHint: string
  targetBudgetLabel: string
  targetBudgetPlaceholder: string
  targetBudgetHint: string
  tierLabel: string
  tiers: Record<RenovationTier, { name: string; desc: string }>
  cityLabel: string
  cities: Record<CityTier, { name: string; desc: string }>
  modeLabel: string
  modes: Record<RenovationMode, { name: string; desc: string; scope: string }>
  customSectionTitle: string
  customSectionHint: string
  clearCustomBtn: string
  fillPresetBtn: string
  presetRefTag: (amt: string) => string
  customBadge: string
  presetBadge: string
  categories: Record<RenovationCategoryKey, { name: string; desc: string; riskNote: string }>
  validationTitle: string
  errors: Record<RenovationErrorCode, string>
  zeroAreaNotice: string
  kpiTotalTitle: string
  kpiTotalOverTarget: (diff: string) => string
  kpiTotalWithinTarget: (diff: string) => string
  kpiTotalPresetBaseline: (preset: string) => string
  kpiUnitPriceTitle: string
  kpiUnitPriceSub: (presetUnit: string) => string
  kpiContingencyTitle: string
  kpiContingencySub: (totalWith: string) => string
  kpiSavingsTitle: string
  kpiSavingsSub: (pct: string) => string
  donutTitle: string
  donutCenterLabel: string
  donutEmptyNote: string
  tableTitle: string
  colCategory: string
  colSource: string
  colPreset: string
  colActual: string
  colShare: string
  colPerSqm: string
  colStatus: string
  statusOverrunProne: string
  statusOverPreset: (diff: string) => string
  statusNormal: string
  totalRowLabel: string
  contingencyRowLabel: string
  safeTotalRowLabel: string
  compareTitle: string
  compareActiveBadge: string
  compareFullLabel: string
  compareHalfLabel: string
  compareDiffLabel: string
  compareUnitLabel: (unit: string) => string
  compareSavingsText: (amt: string, pct: string) => string
  compareCustomNote: (fullEff: string, halfEff: string) => string
  paymentTitle: string
  paymentSubtitle: string
  colStage: string
  colStageRatio: string
  colStageAmount: string
  colStageCumulative: string
  colStageChecklist: string
  stages: Record<PaymentStageKey, { name: string; checklist: string }>
  adviceTitle: string
  budgetStatusOverTarget: (total: string, target: string, diff: string, pct: string) => string
  budgetStatusWithinTarget: (total: string, target: string, remain: string) => string
  budgetStatusOverPreset: (total: string, preset: string, diff: string) => string
  budgetStatusNormal: (total: string) => string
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
    unitPrice: string
    contingency: string
    safeTotal: string
    modeCompare: string
    breakdownTitle: string
    paymentTitle: string
    disclaimer: string
  }
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    presetsTitle: '常见装修场景预设（点击一键填入）',
    presetLabels: {
      mid_100_tier2_full: { title: '100㎡ 中档 · 二线城市 · 全包', subtitle: '参考约 ¥130,000（¥1,300/㎡）' },
      basic_60_tier3_half: { title: '60㎡ 简装 · 三线及以下 · 半包', subtitle: '经济实用 · 自购主材' },
      fine_120_new1_full: { title: '120㎡ 精装 · 新一线 · 全包', subtitle: '品质全屋定制参考' },
      luxury_200_tier1_full: { title: '200㎡ 豪装 · 一线城市 · 全包', subtitle: '高端大平层参考' },
    },
    resetBtn: '恢复默认',
    clearBtn: '清空',
    copyReport: '复制预算报告',
    basicInputTitle: '房屋面积、档次、城市系数与装修方式',
    areaLabel: '房屋建筑面积（㎡）',
    areaPlaceholder: '例如：100（支持输入 0）',
    areaHint: '按建筑面积或套内估算均可，支持 0 ㎡ 归零测试',
    targetBudgetLabel: '计划总预算上限（元，可选）',
    targetBudgetPlaceholder: '留空则与系统基准参考预算对比',
    targetBudgetHint: '填写心理预期上限后将自动判断是否超支',
    tierLabel: '装修档次（二线全包基准参考单价）',
    tiers: {
      basic: { name: '简装', desc: '¥800/㎡ 起 · 实用出租/过渡' },
      mid: { name: '中档', desc: '¥1,300/㎡ 起 · 刚需自住主流' },
      fine: { name: '精装', desc: '¥2,000/㎡ 起 · 品质环保定制' },
      luxury: { name: '豪装', desc: '¥3,200/㎡ 起 · 高端进口全配' },
    },
    cityLabel: '城市系数（人工与材料地域差异）',
    cities: {
      tier1: { name: '一线城市', desc: '1.25×（北上广深）' },
      new_tier1: { name: '新一线城市', desc: '1.10×（杭蓉宁汉等）' },
      tier2: { name: '二线城市', desc: '1.00×（基准参考）' },
      tier3_below: { name: '三线及以下', desc: '0.85×（地级市/县域）' },
    },
    modeLabel: '装修方式',
    modes: {
      full: {
        name: '全包（包工包料）',
        desc: '100% 基准 · 省心省时，含主材辅材人工管理',
        scope: '装修公司统筹施工人工、辅材、硬装主材与项目管理，业主主要负责验收及部分家电软装增配。',
      },
      half: {
        name: '半包（清工辅料 + 自购主材）',
        desc: '参考约省 10.7% · 业主自选主材控价更灵活',
        scope: '装修公司负责水电木瓦油施工人工与基础辅材，瓷砖地板门窗厨卫家电软装由业主自行比价采购。',
      },
    },
    customSectionTitle: '分项自定义金额（留空自动按预设计算，输入即覆盖预设）',
    customSectionHint: '支持对硬装、软装、家电、厨卫、人工、管理费单独填入实际报价以覆盖系统估算',
    clearCustomBtn: '清除自定义（全用预设）',
    fillPresetBtn: '把当前预设填入输入框',
    presetRefTag: amt => `预设参考: ¥${amt}`,
    customBadge: '自定义',
    presetBadge: '预设',
    categories: {
      hard: {
        name: '硬装工程（主材+辅材）',
        desc: '水电改造、防水、瓷砖地板、吊顶、墙面涂料与门窗',
        riskNote: '水电增项与拆改隐蔽工程极易超支',
      },
      labor: {
        name: '施工人工费',
        desc: '水电工、瓦工、木工、油漆工及拆旧搬运工费',
        riskNote: '工期延误或复杂造型会推高工费',
      },
      kitchen_bath: {
        name: '厨卫专项',
        desc: '整体橱柜、烟机灶具、卫浴洁具、五金花洒与集成吊顶',
        riskNote: '橱柜延米加项与五金升级常见超支',
      },
      appliances: {
        name: '全屋家电',
        desc: '空调/新风、冰箱、洗衣机、电视、净水与热水器',
        riskNote: '按能效与品牌档位弹性较大',
      },
      soft: {
        name: '软装家具',
        desc: '床/沙发/餐桌等成品家具、窗帘、灯具与装饰画',
        riskNote: '款式升级与定制软装常超出初期预估',
      },
      management: {
        name: '设计/管理/杂费',
        desc: '设计费、工程监理管理费、成品保护与垃圾清运',
        riskNote: '需在合同中明确清运费与上楼费口径',
      },
    },
    validationTitle: '输入参数有误，请检查后重试',
    errors: {
      empty_area: '请输入房屋面积（支持 0 到 10,000 ㎡）。',
      invalid_area: '房屋面积格式无效，请输入合法数字。',
      negative_area: '房屋面积不能为负数。',
      area_too_large: '房屋面积过大（最大支持 10,000 ㎡）。',
      invalid_target_budget: '目标总预算格式无效，请输入合法数字或留空。',
      negative_target_budget: '目标总预算不能为负数。',
      target_budget_too_large: '目标总预算超出上限（最大支持 1 亿元）。',
      invalid_category_amount: '分项自定义金额格式无效，请输入合法数字或留空。',
      negative_category_amount: '分项自定义金额不能为负数。',
      category_amount_too_large: '分项自定义金额超出上限（最大支持 1 亿元）。',
    },
    zeroAreaNotice: '当前房屋面积为 0 ㎡：系统参考预设金额均为 0 元，折合每平米单价按 0 元处理（若填写了分项自定义金额，总预算将汇总自定义项）。',
    kpiTotalTitle: '预计装修总预算',
    kpiTotalOverTarget: diff => `超出目标上限 ¥${diff}`,
    kpiTotalWithinTarget: diff => `距目标上限余 ¥${diff}`,
    kpiTotalPresetBaseline: preset => `系统参考基准 ¥${preset}`,
    kpiUnitPriceTitle: '折合每平米单价',
    kpiUnitPriceSub: presetUnit => `基准参考单价 ¥${presetUnit}/㎡`,
    kpiContingencyTitle: '建议预留不可预见费 (10%)',
    kpiContingencySub: totalWith => `含预留金安全总预算 ¥${totalWith}`,
    kpiSavingsTitle: '半包 vs 全包参考差额',
    kpiSavingsSub: pct => `半包相对全包约省 ${pct}%`,
    donutTitle: '分项预算构成占比图',
    donutCenterLabel: '预算合计',
    donutEmptyNote: '当前分项总预算为 0 元，暂无法绘制占比环形图。',
    tableTitle: '装修预算分项明细表',
    colCategory: '预算分项',
    colSource: '取值来源',
    colPreset: '参考预设 (元)',
    colActual: '采用金额 (元)',
    colShare: '占比',
    colPerSqm: '折合单价 (元/㎡)',
    colStatus: '提示/风险',
    statusOverrunProne: '易超支高风险项',
    statusOverPreset: diff => `较预设高 ¥${diff}`,
    statusNormal: '正常参考范围内',
    totalRowLabel: '分项预算合计',
    contingencyRowLabel: '+ 建议预留不可预见费 (10%)',
    safeTotalRowLabel: '含不可预见费安全总预算',
    compareTitle: '半包 vs 全包预算差额对比（基于当前面积、档次与城市系数）',
    compareActiveBadge: '当前选择',
    compareFullLabel: '全包参考总价',
    compareHalfLabel: '半包参考总价',
    compareDiffLabel: '两种方式差额',
    compareUnitLabel: unit => `约 ¥${unit}/㎡`,
    compareSavingsText: (amt, pct) => `半包比全包基准参考少 ¥${amt}（约省 ${pct}%）`,
    compareCustomNote: (fullEff, halfEff) =>
      `含当前自定义覆盖项后：全包口径 ¥${fullEff} vs 半包口径 ¥${halfEff}`,
    paymentTitle: '按装修阶段付款进度建议',
    paymentSubtitle: '遵循「先验收合格、后节点付款」原则，避免前期一次性付款过高带来履约风险',
    colStage: '装修阶段',
    colStageRatio: '建议比例',
    colStageAmount: '本期金额 (元)',
    colStageCumulative: '累计已付',
    colStageChecklist: '关键验收内容',
    stages: {
      start: {
        name: '1. 开工阶段',
        checklist: '签订闭口/明细合同、现场交底、办理物业施工许可、拆改及首批水电辅材进场',
      },
      hydro_electric: {
        name: '2. 水电验收',
        checklist: '强弱电分管测试、水管打压试验、厨卫防水闭水 48 小时验收合格后付款',
      },
      carpentry_masonry: {
        name: '3. 木瓦验收',
        checklist: '墙地砖空鼓率检查、坡度排水测试、吊顶龙骨与定制柜体基层尺寸核对',
      },
      painting: {
        name: '4. 油漆安装',
        checklist: '墙面平整度/阴阳角检查、乳胶漆涂刷完毕、室内门与开关面板安装就位',
      },
      completion: {
        name: '5. 竣工验收',
        checklist: '全屋保洁、厨卫洁具试水试电、空气质量检测及签署保修单后结清尾款',
      },
    },
    adviceTitle: '预算结论与避坑建议',
    budgetStatusOverTarget: (total, target, diff, pct) =>
      `预算超支预警：当前总预算 ¥${total} 已超出您设定的目标上限 ¥${target}，超支 ¥${diff}（+${pct}%）。建议适当精简复杂造型、对比半包自购主材或暂缓非必需软装升级。`,
    budgetStatusWithinTarget: (total, target, remain) =>
      `预算可控：当前总预算 ¥${total} 在您设定的目标上限 ¥${target} 以内，尚有 ¥${remain} 缓冲空间。`,
    budgetStatusOverPreset: (total, preset, diff) =>
      `自定义金额高于基准：当前总预算 ¥${total} 较系统基准参考 ¥${preset} 高出 ¥${diff}，请注意复核自定义大项报价是否包含重复计费。`,
    budgetStatusNormal: total =>
      `当前按系统参考模型测算总预算为 ¥${total}，结构分配整体均衡。`,
    overrunProneTitle: '最容易超支的分项提示',
    overrunProneIntro:
      '实际装修中「硬装工程（水电改造/拆改增项）」「厨卫专项（橱柜五金升级）」与「软装家具（款式临时加价）」最容易突破初期预算。',
    customOverrunTitle: '您当前自定义超出参考预设的分项：',
    customOverrunItem: (name, actual, preset, diff) =>
      `${name}：采用 ¥${actual}（高于预设 ¥${preset}，超出 ¥${diff}）`,
    topShareLabel: items => `当前占比最高前 3 项：${items}`,
    contingencyAdviceTitle: '预留 10% 不可预见费提示',
    contingencyAdviceBody: (reserve, safeTotal) =>
      `建议在 ¥${reserve} 左右（总预算的 10%）单独准备不可预见应急备用金，连同主预算共准备 ¥${safeTotal}，用于应对墙体拆改隐患、水电绕线增项、材料补货损耗及入住前零星五金采购。`,
    disclaimerTitle: '参考口径与免责说明',
    disclaimerBody:
      '本工具提供的每平米单价、城市系数及分项占比均为通用经验参考值，实际装修费用受房屋户型、拆改难度、材料品牌等级、工艺标准及当地工价波动影响较大。具体签单前请以当地装修公司或施工方的详细工程量清单报价为准，测算结果仅供参考。',
    report: {
      header: 'DevToolBox 装修预算规划报告',
      params: '基础参数',
      totalBudget: '预计装修总预算',
      unitPrice: '折合每平米单价',
      contingency: '建议预留 10% 不可预见费',
      safeTotal: '含备用金安全总预算',
      modeCompare: '半包 vs 全包基准对比',
      breakdownTitle: '分项明细',
      paymentTitle: '分阶段付款建议',
      disclaimer: '注：以上单价与比例为参考估算值，实际以当地报价为准，结果仅供参考。',
    },
  },
  'en-US': {
    presetsTitle: 'Common Renovation Presets (Click to Apply)',
    presetLabels: {
      mid_100_tier2_full: { title: '100㎡ Mid-Range · Tier-2 · Full', subtitle: 'Ref ~¥130,000 (¥1,300/㎡)' },
      basic_60_tier3_half: { title: '60㎡ Basic · Tier-3+ · Half', subtitle: 'Budget-friendly · Self-sourced materials' },
      fine_120_new1_full: { title: '120㎡ Fine · New Tier-1 · Full', subtitle: 'Quality custom cabinetry reference' },
      luxury_200_tier1_full: { title: '200㎡ Luxury · Tier-1 · Full', subtitle: 'High-end residence reference' },
    },
    resetBtn: 'Reset',
    clearBtn: 'Clear',
    copyReport: 'Copy Budget Report',
    basicInputTitle: 'Area, Finish Tier, City Factor & Contracting Mode',
    areaLabel: 'Floor Area (㎡)',
    areaPlaceholder: 'e.g. 100 (supports 0)',
    areaHint: 'Supports 0 to 10,000 ㎡ (including 0 ㎡ edge case)',
    targetBudgetLabel: 'Target Budget Cap (Optional)',
    targetBudgetPlaceholder: 'Leave blank to compare against preset baseline',
    targetBudgetHint: 'Set your upper budget limit to check for overruns',
    tierLabel: 'Finish Tier (Tier-2 Full-Package Baseline)',
    tiers: {
      basic: { name: 'Basic', desc: '¥800/㎡+ · Functional & economical' },
      mid: { name: 'Mid-Range', desc: '¥1,300/㎡+ · Mainstream home standard' },
      fine: { name: 'Fine', desc: '¥2,000/㎡+ · Upgraded eco materials' },
      luxury: { name: 'Luxury', desc: '¥3,200/㎡+ · Premium & smart home' },
    },
    cityLabel: 'City Tier Multiplier',
    cities: {
      tier1: { name: 'Tier-1 City', desc: '1.25× (Beijing/Shanghai/GZ/SZ)' },
      new_tier1: { name: 'New Tier-1', desc: '1.10× (Hangzhou/Chengdu/etc.)' },
      tier2: { name: 'Tier-2 City', desc: '1.00× (Baseline)' },
      tier3_below: { name: 'Tier-3 & Below', desc: '0.85× (Lower labor cost)' },
    },
    modeLabel: 'Contracting Mode',
    modes: {
      full: {
        name: 'Full Package (Turnkey)',
        desc: '100% baseline · Contractor supplies labor & main materials',
        scope: 'Contractor manages construction labor, auxiliary & main hard materials, and site supervision; owner handles final checks & extra appliances/decor.',
      },
      half: {
        name: 'Half Package (Labor + Auxiliary)',
        desc: '~10.7% lower ref · Owner sources main materials directly',
        scope: 'Contractor provides labor and rough/auxiliary materials; owner purchases tiles, flooring, doors, cabinetry, sanitary ware, appliances, and soft furnishings.',
      },
    },
    customSectionTitle: 'Category Overrides (Leave Blank to Use Preset)',
    customSectionHint: 'Enter actual quotes for any category to override the model estimate',
    clearCustomBtn: 'Clear Overrides',
    fillPresetBtn: 'Fill Presets into Inputs',
    presetRefTag: amt => `Preset: ¥${amt}`,
    customBadge: 'Custom',
    presetBadge: 'Preset',
    categories: {
      hard: {
        name: 'Hard Fit-out (Materials)',
        desc: 'Plumbing/wiring, waterproofing, tiles, flooring, ceilings, paint & doors',
        riskNote: 'MEP rewiring & hidden structural add-ons often exceed estimates',
      },
      labor: {
        name: 'Construction Labor',
        desc: 'Electrician, plumber, tiler, carpenter, painter & demolition labor',
        riskNote: 'Schedule delays or complex ceiling designs raise labor costs',
      },
      kitchen_bath: {
        name: 'Kitchen & Bath',
        desc: 'Custom cabinets, range hood/stove, sanitary fixtures & hardware',
        riskNote: 'Cabinet linear-meter add-ons & hardware upgrades overrun easily',
      },
      appliances: {
        name: 'Home Appliances',
        desc: 'HVAC, fridge, washer, TV, water purifier & water heater',
        riskNote: 'Varies widely by brand tier and energy rating',
      },
      soft: {
        name: 'Soft Furnishings',
        desc: 'Furniture, curtains, lighting fixtures & decorative accents',
        riskNote: 'Style upgrades toward the end often stretch the budget',
      },
      management: {
        name: 'Design & Management',
        desc: 'Design fee, project management, site protection & debris haulage',
        riskNote: 'Clarify waste disposal and stair-carry fees in the contract',
      },
    },
    validationTitle: 'Invalid Input',
    errors: {
      empty_area: 'Please enter floor area (0 to 10,000 ㎡).',
      invalid_area: 'Invalid floor area. Please enter a valid number.',
      negative_area: 'Floor area cannot be negative.',
      area_too_large: 'Floor area exceeds the 10,000 ㎡ limit.',
      invalid_target_budget: 'Invalid target budget format.',
      negative_target_budget: 'Target budget cannot be negative.',
      target_budget_too_large: 'Target budget exceeds the maximum allowed limit.',
      invalid_category_amount: 'Invalid custom category amount.',
      negative_category_amount: 'Custom category amount cannot be negative.',
      category_amount_too_large: 'Custom category amount exceeds the maximum allowed limit.',
    },
    zeroAreaNotice: 'Floor area is 0 ㎡: all preset category estimates are ¥0 and unit price per ㎡ is ¥0. Any custom overrides entered will still sum into the total budget.',
    kpiTotalTitle: 'Total Renovation Budget',
    kpiTotalOverTarget: diff => `Over target by ¥${diff}`,
    kpiTotalWithinTarget: diff => `¥${diff} under target`,
    kpiTotalPresetBaseline: preset => `Preset baseline: ¥${preset}`,
    kpiUnitPriceTitle: 'Effective Unit Price',
    kpiUnitPriceSub: presetUnit => `Preset unit price: ¥${presetUnit}/㎡`,
    kpiContingencyTitle: '10% Contingency Reserve',
    kpiContingencySub: totalWith => `Safe total w/ reserve: ¥${totalWith}`,
    kpiSavingsTitle: 'Half vs Full Package Savings',
    kpiSavingsSub: pct => `Half package saves ~${pct}%`,
    donutTitle: 'Budget Breakdown Chart',
    donutCenterLabel: 'Total Budget',
    donutEmptyNote: 'Total budget is ¥0; breakdown chart is unavailable.',
    tableTitle: 'Category Breakdown Table',
    colCategory: 'Category',
    colSource: 'Source',
    colPreset: 'Preset (¥)',
    colActual: 'Adopted (¥)',
    colShare: 'Share',
    colPerSqm: 'Per ㎡ (¥)',
    colStatus: 'Notes / Risk',
    statusOverrunProne: 'High overrun risk',
    statusOverPreset: diff => `+¥${diff} vs preset`,
    statusNormal: 'Within baseline',
    totalRowLabel: 'Total Renovation Budget',
    contingencyRowLabel: '+ Recommended 10% Contingency',
    safeTotalRowLabel: 'Total Including 10% Reserve',
    compareTitle: 'Half vs Full Package Comparison',
    compareActiveBadge: 'Selected',
    compareFullLabel: 'Full Package Baseline',
    compareHalfLabel: 'Half Package Baseline',
    compareDiffLabel: 'Mode Difference',
    compareUnitLabel: unit => `~¥${unit}/㎡`,
    compareSavingsText: (amt, pct) => `Half package saves ¥${amt} (~${pct}%) on baseline`,
    compareCustomNote: (fullEff, halfEff) =>
      `With your custom overrides: Full ¥${fullEff} vs Half ¥${halfEff}`,
    paymentTitle: 'Recommended Stage-by-Stage Payment Schedule',
    paymentSubtitle: 'Inspect each milestone before paying to reduce contractor performance risk',
    colStage: 'Stage',
    colStageRatio: 'Share',
    colStageAmount: 'Amount (¥)',
    colStageCumulative: 'Cumulative',
    colStageChecklist: 'Inspection Checklist',
    stages: {
      start: {
        name: '1. Kickoff',
        checklist: 'Itemized contract signed, site handoff, demolition & rough material delivery',
      },
      hydro_electric: {
        name: '2. Plumbing & Wiring',
        checklist: 'Circuit testing, pipe pressure test & 48h waterproofing flood test passed',
      },
      carpentry_masonry: {
        name: '3. Masonry & Carpentry',
        checklist: 'Tile hollowness & drainage slope check, ceiling framing & cabinet measurements',
      },
      painting: {
        name: '4. Painting & Trim',
        checklist: 'Wall flatness check, final paint coats, interior doors & switch plates installed',
      },
      completion: {
        name: '5. Final Handover',
        checklist: 'Deep cleaning, fixture/appliance testing, air check & warranty card signed',
      },
    },
    adviceTitle: 'Conclusions & Overrun Prevention Tips',
    budgetStatusOverTarget: (total, target, diff, pct) =>
      `Overrun Alert: Total budget ¥${total} exceeds your cap of ¥${target} by ¥${diff} (+${pct}%). Consider simplifying ceiling/wall moldings, switching to half-package sourcing, or phasing non-essential decor.`,
    budgetStatusWithinTarget: (total, target, remain) =>
      `On Track: Total budget ¥${total} stays within your ¥${target} cap, leaving ¥${remain} of headroom.`,
    budgetStatusOverPreset: (total, preset, diff) =>
      `Above Baseline: Total budget ¥${total} is ¥${diff} above the ¥${preset} baseline—double-check custom quotes for duplicate items.`,
    budgetStatusNormal: total =>
      `Estimated total budget is ¥${total} with a balanced category allocation.`,
    overrunProneTitle: 'Categories Most Prone to Overruns',
    overrunProneIntro:
      'In practice, Hard Fit-out (MEP rewiring & demolition add-ons), Kitchen & Bath (cabinet linear-meter extras & hardware), and Soft Furnishings most frequently exceed initial plans.',
    customOverrunTitle: 'Custom Overrides Above Preset Reference:',
    customOverrunItem: (name, actual, preset, diff) =>
      `${name}: ¥${actual} (¥${diff} above ¥${preset} preset)`,
    topShareLabel: items => `Top 3 categories by share: ${items}`,
    contingencyAdviceTitle: 'Reserve 10% Unforeseen Contingency',
    contingencyAdviceBody: (reserve, safeTotal) =>
      `Keep ~¥${reserve} (10% of total budget) as an emergency contingency buffer—bringing total cash readiness to ¥${safeTotal}—to cover hidden structural repairs, rewiring extras, and material wastage.`,
    disclaimerTitle: 'Reference Disclaimer',
    disclaimerBody:
      'Unit prices, city multipliers, and category ratios are empirical estimates only. Actual costs depend on floor plan complexity, material brands, craftsmanship, and local contractor quotes. Always verify against itemized local quotes.',
    report: {
      header: 'DevToolBox Renovation Budget Report',
      params: 'Parameters',
      totalBudget: 'Total Renovation Budget',
      unitPrice: 'Effective Unit Price',
      contingency: '10% Contingency Reserve',
      safeTotal: 'Total w/ Contingency',
      modeCompare: 'Half vs Full Package Baseline',
      breakdownTitle: 'Category Breakdown',
      paymentTitle: 'Stage Payment Schedule',
      disclaimer: 'Note: Estimates are for reference only; verify with local contractor quotes.',
    },
  },
  'ja-JP': {
    presetsTitle: 'よくあるリフォーム予算プリセット（クリックで入力）',
    presetLabels: {
      mid_100_tier2_full: { title: '100㎡ 標準 · 2線都市 · フル委託', subtitle: '目安 約 ¥130,000（¥1,300/㎡）' },
      basic_60_tier3_half: { title: '60㎡ ベーシック · 3線以下 · 施主支給', subtitle: 'コスト重視・建材自前手配' },
      fine_120_new1_full: { title: '120㎡ 上級 · 新1線 · フル委託', subtitle: '高品質造作・設備向け参考' },
      luxury_200_tier1_full: { title: '200㎡ ハイグレード · 1線都市 · フル委託', subtitle: '大型高級住宅向け参考' },
    },
    resetBtn: '初期化',
    clearBtn: 'クリア',
    copyReport: '予算レポートをコピー',
    basicInputTitle: '延床面積・グレード・地域係数・発注方式',
    areaLabel: '住宅面積（㎡）',
    areaPlaceholder: '例：100（0 ㎡ も入力可）',
    areaHint: '0〜10,000 ㎡ に対応（0 ㎡ テスト可）',
    targetBudgetLabel: '目標予算上限（任意）',
    targetBudgetPlaceholder: '空欄時はシステム基準予算と比較',
    targetBudgetHint: '上限額を入力すると予算超過を自動判定します',
    tierLabel: '仕上げグレード（2線都市フル委託基準単価）',
    tiers: {
      basic: { name: 'ベーシック', desc: '¥800/㎡〜 · 実用・賃貸向け' },
      mid: { name: 'ミドル（標準）', desc: '¥1,300/㎡〜 · 一般的な自宅向け' },
      fine: { name: 'ハイクオリティ', desc: '¥2,000/㎡〜 · 高品質・造作家具' },
      luxury: { name: 'ラグジュアリー', desc: '¥3,200/㎡〜 · 輸入建材・スマート設備' },
    },
    cityLabel: '地域係数（人件費・資材差）',
    cities: {
      tier1: { name: '1線都市', desc: '1.25×（大都市圏）' },
      new_tier1: { name: '新1線都市', desc: '1.10×（中核都市）' },
      tier2: { name: '2線都市', desc: '1.00×（基準）' },
      tier3_below: { name: '3線都市以下', desc: '0.85×（地方都市）' },
    },
    modeLabel: '発注方式',
    modes: {
      full: {
        name: 'フル委託（材工共一括）',
        desc: '100% 基準 · 施工会社が主要建材と工事を一括手配',
        scope: '施工会社が工事人件費・副資材・主要内装建材・現場管理を一括担当し、手間を最小化します。',
      },
      half: {
        name: '半委託（工事のみ＋施主支給）',
        desc: '目安 約 10.7% 節約 · 施主が主要建材を自由選定',
        scope: '施工会社は基礎工事と副資材を担当し、タイル・床材・水回り設備・家電・家具は施主が直接手配します。',
      },
    },
    customSectionTitle: '項目別カスタム金額（空欄はプリセット自動計算）',
    customSectionHint: '見積書がある項目のみ金額を入力してプリセット値を上書きできます',
    clearCustomBtn: 'カスタム入力をクリア',
    fillPresetBtn: 'プリセット値を入力欄へ反映',
    presetRefTag: amt => `基準: ¥${amt}`,
    customBadge: 'カスタム',
    presetBadge: '基準値',
    categories: {
      hard: {
        name: '内装・下地工事',
        desc: '電気配線・配管、防水、タイル・床材、天井、塗装、建具',
        riskNote: '解体後の配管追加工事で超過しやすい項目です',
      },
      labor: {
        name: '施工人件費',
        desc: '電気・水道・左官・大工・塗装・解体搬出作業費',
        riskNote: '工期延長や複雑な造作で人件費が増えやすくなります',
      },
      kitchen_bath: {
        name: 'キッチン・水回り',
        desc: 'システムキッチン、レンジフード、バス・トイレ・金具類',
        riskNote: 'オプション追加やグレードアップで予算超過しがちです',
      },
      appliances: {
        name: '住宅家電',
        desc: 'エアコン・換気、冷蔵庫、洗濯機、テレビ、給湯器',
        riskNote: '省エネ性能やブランドにより価格差が大きい項目です',
      },
      soft: {
        name: '家具・インテリア',
        desc: 'ベッド・ソファ・ダイニング家具、カーテン、照明器具',
        riskNote: '終盤のこだわり追加で予算を圧迫しやすい項目です',
      },
      management: {
        name: '設計・管理・諸経費',
        desc: '設計料、現場監理費、養生・廃材処分費',
        riskNote: '廃材処分費や搬入費が契約に含まれるか要確認です',
      },
    },
    validationTitle: '入力エラー',
    errors: {
      empty_area: '住宅面積を入力してください（0〜10,000 ㎡）。',
      invalid_area: '住宅面積の数値が不正です。',
      negative_area: '住宅面積に負の値は指定できません。',
      area_too_large: '住宅面積が大きすぎます（上限 10,000 ㎡）。',
      invalid_target_budget: '目標予算上限の数値が不正です。',
      negative_target_budget: '目標予算上限に負の値は指定できません。',
      target_budget_too_large: '目標予算上限が許容範囲を超えています。',
      invalid_category_amount: 'カスタム項目金額の数値が不正です。',
      negative_category_amount: 'カスタム項目金額に負の値は指定できません。',
      category_amount_too_large: 'カスタム項目金額が許容範囲を超えています。',
    },
    zeroAreaNotice: '面積が 0 ㎡ のため、基準プリセット額および ㎡ 単価は 0 となります（カスタム項目に入力がある場合は合計に反映されます）。',
    kpiTotalTitle: '想定リフォーム総予算',
    kpiTotalOverTarget: diff => `目標上限を ¥${diff} 超過`,
    kpiTotalWithinTarget: diff => `目標上限まで残り ¥${diff}`,
    kpiTotalPresetBaseline: preset => `基準モデル合計 ¥${preset}`,
    kpiUnitPriceTitle: '㎡ あたり実質単価',
    kpiUnitPriceSub: presetUnit => `基準参考単価 ¥${presetUnit}/㎡`,
    kpiContingencyTitle: '予備費目安 (10%)',
    kpiContingencySub: totalWith => `予備費込み総資金目安 ¥${totalWith}`,
    kpiSavingsTitle: '半委託 vs フル委託 差額',
    kpiSavingsSub: pct => `半委託は約 ${pct}% 節約目安`,
    donutTitle: '項目別予算構成チャート',
    donutCenterLabel: '予算合計',
    donutEmptyNote: '総予算が 0 のためグラフは表示されません。',
    tableTitle: '予算項目別内訳表',
    colCategory: '予算項目',
    colSource: '算出元',
    colPreset: '基準額',
    colActual: '採用額',
    colShare: '構成比',
    colPerSqm: '㎡単価',
    colStatus: '状態・注意点',
    statusOverrunProne: '超過リスク高',
    statusOverPreset: diff => `基準比 +¥${diff}`,
    statusNormal: '基準範囲内',
    totalRowLabel: '項目別予算合計',
    contingencyRowLabel: '+ 推奨予備費 (10%)',
    safeTotalRowLabel: '予備費込み安全総予算',
    compareTitle: '半委託（施主支給）vs フル委託 差額比較',
    compareActiveBadge: '選択中',
    compareFullLabel: 'フル委託 基準総額',
    compareHalfLabel: '半委託 基準総額',
    compareDiffLabel: '方式間差額',
    compareUnitLabel: unit => `約 ¥${unit}/㎡`,
    compareSavingsText: (amt, pct) => `半委託は基準比で ¥${amt}（約 ${pct}%）節約見込み`,
    compareCustomNote: (fullEff, halfEff) =>
      `カスタム値反映後：フル委託 ¥${fullEff} vs 半委託 ¥${halfEff}`,
    paymentTitle: '工事進捗別の支払いスケジュール目安',
    paymentSubtitle: '各工程の完了検査を確認してから支払うことでトラブルを防げます',
    colStage: '工事段階',
    colStageRatio: '支払比率',
    colStageAmount: '支払目安額',
    colStageCumulative: '累計支払',
    colStageChecklist: '主な検査ポイント',
    stages: {
      start: {
        name: '1. 着工時',
        checklist: '詳細見積契約、着工打ち合わせ、解体・初期資材搬入確認',
      },
      hydro_electric: {
        name: '2. 配管・配線完了',
        checklist: '通電確認、給排水水圧テスト、水回り防水48時間試験合格後',
      },
      carpentry_masonry: {
        name: '3. 木工・左官完了',
        checklist: 'タイル浮き・排水勾配検査、天井下地と造作家具寸法確認',
      },
      painting: {
        name: '4. 塗装・設備取付',
        checklist: '壁面平滑度・仕上げ塗装確認、建具およびスイッチプレート設置',
      },
      completion: {
        name: '5. 竣工引渡し',
        checklist: 'ハウスクリーニング、水回り・家電試運転、保証書受領後の残金精算',
      },
    },
    adviceTitle: '予算判定とコスト管理アドバイス',
    budgetStatusOverTarget: (total, target, diff, pct) =>
      `予算超過アラート：総予算 ¥${total} が目標上限 ¥${target} を ¥${diff}（+${pct}%）上回っています。造作の簡素化や施主支給の活用を検討してください。`,
    budgetStatusWithinTarget: (total, target, remain) =>
      `予算内：総予算 ¥${total} は目標上限 ¥${target} 以内（余裕 ¥${remain}）に収まっています。`,
    budgetStatusOverPreset: (total, preset, diff) =>
      `基準超過：総予算 ¥${total} が基準参考値 ¥${preset} より ¥${diff} 高くなっています。重複計上がないかご確認ください。`,
    budgetStatusNormal: total =>
      `基準モデルによる想定総予算は ¥${total} で、バランスの良い配分です。`,
    overrunProneTitle: '予算超過しやすい項目',
    overrunProneIntro:
      '実務上「内装・下地工事（解体後の追加工事）」「キッチン・水回り（設備アップグレード）」「家具・インテリア」の3項目が最も超過しやすい傾向にあります。',
    customOverrunTitle: '基準より高く設定されたカスタム項目：',
    customOverrunItem: (name, actual, preset, diff) =>
      `${name}：¥${actual}（基準 ¥${preset} より +¥${diff}）`,
    topShareLabel: items => `構成比上位 3 項目：${items}`,
    contingencyAdviceTitle: '10% の予備費確保のすすめ',
    contingencyAdviceBody: (reserve, safeTotal) =>
      `想定外の追加工事や資材ロスに備え、総予算の 10% にあたる約 ¥${reserve} を予備費として別途確保し、合計 ¥${safeTotal} の資金計画を立てることを推奨します。`,
    disclaimerTitle: '免責・参考基準について',
    disclaimerBody:
      '本ツールの単価および配分比率は一般的な参考目安であり、実際の費用は間取り、劣化状況、建材グレード、地域工賃により大きく変動します。最終判断は必ず現地の詳細見積書にてご確認ください。',
    report: {
      header: 'DevToolBox リフォーム予算計画レポート',
      params: '基本条件',
      totalBudget: '想定総予算',
      unitPrice: '実質㎡単価',
      contingency: '推奨予備費 (10%)',
      safeTotal: '予備費込み総資金',
      modeCompare: '半委託 vs フル委託 基準比較',
      breakdownTitle: '項目別内訳',
      paymentTitle: '工程別支払スケジュール',
      disclaimer: '※本試算は参考値です。実際の費用は現地見積書を基準としてください。',
    },
  },
}

function buildReportText(result: RenovationBudgetResult, ui: UiCopy): string {
  const lines: string[] = [
    ui.report.header,
    '='.repeat(36),
    `${ui.report.params}: ${result.areaSqm}㎡ | ${ui.tiers[result.tier].name} | ${ui.cities[result.cityTier].name} (${result.cityCoefficient}×) | ${ui.modes[result.mode].name}`,
    `${ui.report.totalBudget}: ¥${formatMoney(result.totalBudget)}`,
    `${ui.report.unitPrice}: ¥${formatMoney(result.effectiveUnitPricePerSqm)}/㎡ (${ui.kpiUnitPriceSub(formatMoney(result.presetUnitPricePerSqm))})`,
    `${ui.report.contingency}: ¥${formatMoney(result.contingencyReserve)}`,
    `${ui.report.safeTotal}: ¥${formatMoney(result.totalWithContingency)}`,
    `${ui.report.modeCompare}: ${ui.compareFullLabel} ¥${formatMoney(result.modeComparison.fullPresetTotal)} vs ${ui.compareHalfLabel} ¥${formatMoney(result.modeComparison.halfPresetTotal)}`,
    '',
    ui.report.breakdownTitle + ':',
    ...result.categories.map(
      cat =>
        `- ${ui.categories[cat.key].name} [${cat.isCustom ? ui.customBadge : ui.presetBadge}]: ¥${formatMoney(cat.actualAmount)} (${cat.sharePct.toFixed(1)}%)`
    ),
    '',
    ui.report.paymentTitle + ':',
    ...result.paymentSchedule.map(
      st => `- ${ui.stages[st.key].name} (${st.ratioPct}%): ¥${formatMoney(st.amount)}`
    ),
    '',
    ui.report.disclaimer,
  ]
  return lines.join('\n')
}

export default function RenovationBudgetPlanner() {
  const { language } = useI18n()
  const ui = UI_COPY[language]

  const [areaSqm, setAreaSqm] = useState<string>(String(DEFAULT_PRESET.areaSqm))
  const [tier, setTier] = useState<RenovationTier>(DEFAULT_PRESET.tier)
  const [cityTier, setCityTier] = useState<CityTier>(DEFAULT_PRESET.cityTier)
  const [mode, setMode] = useState<RenovationMode>(DEFAULT_PRESET.mode)
  const [targetBudget, setTargetBudget] = useState<string>(DEFAULT_PRESET.targetBudget)
  const [customCategories, setCustomCategories] = useState<Record<RenovationCategoryKey, string>>({
    hard: '',
    labor: '',
    kitchen_bath: '',
    appliances: '',
    soft: '',
    management: '',
  })

  const livePresetPreview = useMemo(() => {
    const parsedArea = Number(areaSqm.trim())
    const safeArea = Number.isFinite(parsedArea) && parsedArea >= 0 ? parsedArea : 0
    return getPresetAmountsForMode(safeArea, tier, cityTier, mode)
  }, [areaSqm, tier, cityTier, mode])

  const response = useMemo(
    () =>
      parseAndCalculateRenovationBudget({
        areaSqm,
        tier,
        cityTier,
        mode,
        targetBudget,
        customCategories,
      }),
    [areaSqm, tier, cityTier, mode, targetBudget, customCategories]
  )

  const failure = response.ok ? null : (response as RenovationBudgetFailure)
  const success = response.ok ? (response as RenovationBudgetSuccess) : null

  const donutData = useMemo(() => {
    if (!success) return null
    const { result } = success
    if (result.totalBudget <= 0) {
      return { total: 0, segments: [] }
    }
    return {
      total: result.totalBudget,
      segments: result.categories.map(cat => ({
        key: cat.key,
        label: ui.categories[cat.key].name,
        amount: cat.actualAmount,
        ratio: cat.actualAmount / result.totalBudget,
        stroke: CATEGORY_STYLES[cat.key].stroke,
        dot: CATEGORY_STYLES[cat.key].dot,
        isCustom: cat.isCustom,
      })),
    }
  }, [success, ui])

  const reportText = useMemo(() => {
    if (!success) return ''
    return buildReportText(success.result, ui)
  }, [success, ui])

  const handleApplyPreset = (presetId: string) => {
    const found = RENOVATION_PRESETS.find(p => p.id === presetId)
    if (!found) return
    setAreaSqm(String(found.areaSqm))
    setTier(found.tier)
    setCityTier(found.cityTier)
    setMode(found.mode)
    setTargetBudget(found.targetBudget)
    setCustomCategories({
      hard: found.customCategories?.hard ?? '',
      labor: found.customCategories?.labor ?? '',
      kitchen_bath: found.customCategories?.kitchen_bath ?? '',
      appliances: found.customCategories?.appliances ?? '',
      soft: found.customCategories?.soft ?? '',
      management: found.customCategories?.management ?? '',
    })
  }

  const handleReset = () => {
    handleApplyPreset(DEFAULT_PRESET.id)
  }

  const handleClear = () => {
    setAreaSqm('')
    setTargetBudget('')
    setCustomCategories({
      hard: '',
      labor: '',
      kitchen_bath: '',
      appliances: '',
      soft: '',
      management: '',
    })
  }

  const handleClearCustomOnly = () => {
    setCustomCategories({
      hard: '',
      labor: '',
      kitchen_bath: '',
      appliances: '',
      soft: '',
      management: '',
    })
  }

  const handleFillPresetsIntoCustom = () => {
    setCustomCategories({
      hard: String(livePresetPreview.hard),
      labor: String(livePresetPreview.labor),
      kitchen_bath: String(livePresetPreview.kitchen_bath),
      appliances: String(livePresetPreview.appliances),
      soft: String(livePresetPreview.soft),
      management: String(livePresetPreview.management),
    })
  }

  const handleCustomChange = (key: RenovationCategoryKey, val: string) => {
    setCustomCategories(prev => ({ ...prev, [key]: val }))
  }

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* Presets & Action Bar */}
        <div className="card p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <Sparkles className="w-4 h-4 text-brand-500" />
              <span>{ui.presetsTitle}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {response.ok && (
                <CopyButton text={reportText} label={ui.copyReport} />
              )}
              <button
                type="button"
                onClick={handleReset}
                className="btn-secondary btn-sm"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{ui.resetBtn}</span>
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="btn-ghost btn-sm text-gray-500 hover:text-rose-600 dark:hover:text-rose-400"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{ui.clearBtn}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {RENOVATION_PRESETS.map(preset => {
              const label = ui.presetLabels[preset.id]
              const isSelected =
                areaSqm.trim() === String(preset.areaSqm) &&
                tier === preset.tier &&
                cityTier === preset.cityTier &&
                mode === preset.mode &&
                targetBudget.trim() === preset.targetBudget
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleApplyPreset(preset.id)}
                  className={`text-left p-3 rounded-xl border transition-all ${
                    isSelected
                      ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/30 ring-1 ring-brand-500/30'
                      : 'border-gray-200 dark:border-gray-800 hover:border-brand-300 dark:hover:border-brand-700 bg-gray-50/40 dark:bg-gray-900/40'
                  }`}
                >
                  <div className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                    {label?.title}
                  </div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                    {label?.subtitle}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Basic Parameters Card */}
        <div className="card p-5 flex flex-col gap-5">
          <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100">
            <Calculator className="w-4 h-4 text-brand-500" />
            <h2>{ui.basicInputTitle}</h2>
          </div>

          {/* Area & Target Budget */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="label mb-0" htmlFor="reno-area">
                {ui.areaLabel}
              </label>
              <input
                id="reno-area"
                type="number"
                min={0}
                step="0.5"
                value={areaSqm}
                onChange={e => setAreaSqm(e.target.value)}
                placeholder={ui.areaPlaceholder}
                className={`input-field font-mono ${
                  failure?.errorField === 'areaSqm'
                    ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/30'
                    : ''
                }`}
              />
              <div className="flex flex-wrap gap-1.5 mt-1">
                {QUICK_AREAS.map(val => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setAreaSqm(String(val))}
                    className={`px-2 py-0.5 text-xs rounded-md border font-mono transition-colors ${
                      areaSqm.trim() === String(val)
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 font-semibold'
                        : 'border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-700'
                    }`}
                  >
                    {val}㎡
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">{ui.areaHint}</p>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="label mb-0" htmlFor="reno-target-budget">
                {ui.targetBudgetLabel}
              </label>
              <input
                id="reno-target-budget"
                type="number"
                min={0}
                step="1000"
                value={targetBudget}
                onChange={e => setTargetBudget(e.target.value)}
                placeholder={ui.targetBudgetPlaceholder}
                className={`input-field font-mono ${
                  failure?.errorField === 'targetBudget'
                    ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/30'
                    : ''
                }`}
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {ui.targetBudgetHint}
              </p>
            </div>
          </div>

          {/* Finish Tier */}
          <div className="flex flex-col gap-2">
            <span className="label mb-0">{ui.tierLabel}</span>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
              {RENOVATION_TIERS.map(tCfg => {
                const active = tier === tCfg.key
                const copy = ui.tiers[tCfg.key]
                return (
                  <button
                    key={tCfg.key}
                    type="button"
                    onClick={() => setTier(tCfg.key)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      active
                        ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/30 ring-1 ring-brand-500/30'
                        : 'border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {copy.name}
                      </span>
                      <span className="text-xs font-mono font-semibold text-brand-600 dark:text-brand-400">
                        ¥{tCfg.baseUnitPricePerSqm}/㎡
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      {copy.desc}
                    </p>
                  </button>
                )
              })}
            </div>
          </div>

          {/* City Tier & Contracting Mode */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 flex flex-col gap-2">
              <span className="label mb-0">{ui.cityLabel}</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {CITY_TIERS.map(cCfg => {
                  const active = cityTier === cCfg.key
                  const copy = ui.cities[cCfg.key]
                  return (
                    <button
                      key={cCfg.key}
                      type="button"
                      onClick={() => setCityTier(cCfg.key)}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        active
                          ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/30 ring-1 ring-brand-500/30'
                          : 'border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700'
                      }`}
                    >
                      <div className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                        {copy.name}
                      </div>
                      <div className="text-[11px] font-mono text-gray-500 dark:text-gray-400 mt-0.5">
                        {copy.desc}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col gap-2">
              <span className="label mb-0">{ui.modeLabel}</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(['full', 'half'] as RenovationMode[]).map(m => {
                  const active = mode === m
                  const copy = ui.modes[m]
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMode(m)}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        active
                          ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/30 ring-1 ring-brand-500/30'
                          : 'border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700'
                      }`}
                    >
                      <div className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                        {copy.name}
                      </div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                        {copy.desc}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Custom Category Overrides Card */}
        <div className="card p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100">
                <Layers className="w-4 h-4 text-brand-500" />
                <h2>{ui.customSectionTitle}</h2>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {ui.customSectionHint}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleFillPresetsIntoCustom}
                className="btn-secondary btn-sm"
              >
                {ui.fillPresetBtn}
              </button>
              <button
                type="button"
                onClick={handleClearCustomOnly}
                className="btn-ghost btn-sm"
              >
                {ui.clearCustomBtn}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {RENOVATION_CATEGORIES.map(cat => {
              const rawVal = customCategories[cat.key]
              const hasCustom = rawVal.trim() !== ''
              const hasError = failure?.errorField === cat.key
              const presetAmt = livePresetPreview[cat.key]
              const catCopy = ui.categories[cat.key]
              return (
                <div
                  key={cat.key}
                  className={`p-3.5 rounded-xl border transition-colors flex flex-col gap-2 ${
                    hasError
                      ? 'border-rose-500 bg-rose-50/40 dark:bg-rose-950/20'
                      : hasCustom
                        ? 'border-brand-400 dark:border-brand-600 bg-brand-50/30 dark:bg-brand-950/20'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/40 dark:bg-gray-900/30'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${CATEGORY_STYLES[cat.key].dot}`} />
                      <span className={`flex-shrink-0 ${CATEGORY_STYLES[cat.key].badge}`}>
                        {getCategoryIcon(cat.key)}
                      </span>
                      <span className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">
                        {catCopy.name}
                      </span>
                    </div>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded font-medium flex-shrink-0 ${
                        hasCustom
                          ? 'bg-brand-100 text-brand-700 dark:bg-brand-900/50 dark:text-brand-300'
                          : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                      }`}
                    >
                      {hasCustom ? ui.customBadge : ui.presetBadge}
                    </span>
                  </div>

                  <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed">
                    {catCopy.desc}
                  </p>

                  <input
                    type="number"
                    min={0}
                    step="500"
                    value={rawVal}
                    onChange={e => handleCustomChange(cat.key, e.target.value)}
                    placeholder={formatMoney(presetAmt)}
                    aria-label={catCopy.name}
                    className={`input-field font-mono text-sm py-1.5 ${
                      hasError
                        ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/30'
                        : ''
                    }`}
                  />

                  <div className="flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400">
                    <span>{ui.presetRefTag(formatMoney(presetAmt))}</span>
                    {cat.overrunProne && (
                      <span className="text-amber-600 dark:text-amber-400 font-medium">
                        {ui.statusOverrunProne}
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Validation Error Alert */}
        {failure && (
          <div className="card p-4 border-rose-300 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
            <div className="flex flex-col gap-1">
              <div className="text-sm font-semibold text-rose-700 dark:text-rose-300">
                {ui.validationTitle}
              </div>
              <div className="text-sm text-rose-600 dark:text-rose-400">
                {ui.errors[failure.error]}
              </div>
            </div>
          </div>
        )}

        {/* Results */}
        {response.ok && (
          <>
            {response.result.isZeroArea && (
              <div className="card p-4 border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 flex items-start gap-3">
                <Info className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-amber-800 dark:text-amber-300">
                  {ui.zeroAreaNotice}
                </p>
              </div>
            )}

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Total Budget */}
              <div className="card p-4 flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {ui.kpiTotalTitle}
                  </span>
                  <Wallet className="w-4 h-4 text-brand-500" />
                </div>
                <div
                  className={`text-2xl font-extrabold font-mono ${
                    response.result.isOverTarget
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-gray-900 dark:text-gray-100'
                  }`}
                >
                  ¥{formatMoney(response.result.totalBudget)}
                </div>
                <span
                  className={`text-xs font-medium ${
                    response.result.isOverTarget
                      ? 'text-rose-600 dark:text-rose-400'
                      : response.result.targetBudget !== null
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-gray-500 dark:text-gray-400'
                  }`}
                >
                  {response.result.targetBudget !== null && response.result.overrunVsTarget !== null
                    ? response.result.isOverTarget
                      ? ui.kpiTotalOverTarget(formatMoney(response.result.overrunVsTarget))
                      : ui.kpiTotalWithinTarget(
                          formatMoney(Math.abs(response.result.overrunVsTarget))
                        )
                    : ui.kpiTotalPresetBaseline(formatMoney(response.result.presetTotal))}
                </span>
              </div>

              {/* Unit Price per Sqm */}
              <div className="card p-4 flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {ui.kpiUnitPriceTitle}
                  </span>
                  <Calculator className="w-4 h-4 text-blue-500" />
                </div>
                <div className="text-2xl font-extrabold font-mono text-gray-900 dark:text-gray-100">
                  ¥{formatMoney(response.result.effectiveUnitPricePerSqm)}
                  <span className="text-xs font-normal text-gray-500 dark:text-gray-400">/㎡</span>
                </div>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiUnitPriceSub(formatMoney(response.result.presetUnitPricePerSqm))}
                </span>
              </div>

              {/* 10% Contingency Reserve */}
              <div className="card p-4 flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {ui.kpiContingencyTitle}
                  </span>
                  <ShieldAlert className="w-4 h-4 text-amber-500" />
                </div>
                <div className="text-2xl font-extrabold font-mono text-amber-600 dark:text-amber-400">
                  ¥{formatMoney(response.result.contingencyReserve)}
                </div>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiContingencySub(formatMoney(response.result.totalWithContingency))}
                </span>
              </div>

              {/* Half vs Full Savings */}
              <div className="card p-4 flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {ui.kpiSavingsTitle}
                  </span>
                  <Scale className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="text-2xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400">
                  ¥{formatMoney(response.result.modeComparison.presetSavingsAmount)}
                </div>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiSavingsSub(response.result.modeComparison.presetSavingsPct.toFixed(1))}
                </span>
              </div>
            </div>

            {/* Donut Chart Card */}
            <div className="card p-5 flex flex-col gap-4">
              <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100">
                <PieChart className="w-4 h-4 text-brand-500" />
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
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-100 text-brand-700 dark:bg-brand-900/50 dark:text-brand-300 flex-shrink-0">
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
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colPerSqm}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colStatus}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                    {response.result.categories.map(cat => (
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
                            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${CATEGORY_STYLES[cat.key].dot}`} />
                            <span>{ui.categories[cat.key].name}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span
                            className={`text-[11px] px-2 py-0.5 rounded font-medium ${
                              cat.isCustom
                                ? 'bg-brand-100 text-brand-700 dark:bg-brand-900/50 dark:text-brand-300'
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
                          {formatMoney(cat.perSqm)}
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
                      <td colSpan={2} className="py-2.5 px-3 font-sans font-semibold text-gray-900 dark:text-gray-100">
                        {ui.totalRowLabel}
                      </td>
                      <td className="py-2.5 px-3 text-right text-gray-600 dark:text-gray-400">
                        {formatMoney(response.result.presetTotal)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-gray-900 dark:text-gray-100">
                        {formatMoney(response.result.totalBudget)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold text-gray-700 dark:text-gray-300">
                        {response.result.totalBudget > 0 ? '100.0%' : '0.0%'}
                      </td>
                      <td className="py-2.5 px-3 text-right text-gray-700 dark:text-gray-300">
                        {formatMoney(response.result.effectiveUnitPricePerSqm)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-sans text-xs text-gray-500 dark:text-gray-400">
                        {formatSignedMoney(response.result.overrunVsPreset)}
                      </td>
                    </tr>
                    <tr>
                      <td colSpan={3} className="py-2 px-3 font-sans text-xs text-amber-700 dark:text-amber-400">
                        {ui.contingencyRowLabel}
                      </td>
                      <td className="py-2 px-3 text-right text-xs font-semibold text-amber-700 dark:text-amber-400">
                        {formatMoney(response.result.contingencyReserve)}
                      </td>
                      <td colSpan={3} />
                    </tr>
                    <tr>
                      <td colSpan={3} className="py-2.5 px-3 font-sans font-semibold text-emerald-700 dark:text-emerald-400">
                        {ui.safeTotalRowLabel}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-emerald-700 dark:text-emerald-400">
                        {formatMoney(response.result.totalWithContingency)}
                      </td>
                      <td colSpan={3} />
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {/* Half vs Full Package Comparison */}
            <div className="card p-5 flex flex-col gap-4">
              <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100">
                <Scale className="w-4 h-4 text-brand-500" />
                <h3>{ui.compareTitle}</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div
                  className={`p-4 rounded-xl border flex flex-col gap-2 ${
                    response.result.mode === 'full'
                      ? 'border-brand-500 bg-brand-50/40 dark:bg-brand-950/20'
                      : 'border-gray-200 dark:border-gray-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {ui.compareFullLabel}
                    </span>
                    {response.result.mode === 'full' && (
                      <span className="badge bg-brand-100 text-brand-700 dark:bg-brand-900/60 dark:text-brand-300">
                        {ui.compareActiveBadge}
                      </span>
                    )}
                  </div>
                  <div className="text-xl font-extrabold font-mono text-gray-900 dark:text-gray-100">
                    ¥{formatMoney(response.result.modeComparison.fullPresetTotal)}
                  </div>
                  <div className="text-xs font-mono text-gray-500 dark:text-gray-400">
                    {ui.compareUnitLabel(formatMoney(response.result.modeComparison.fullPresetUnitPrice))}
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed mt-1">
                    {ui.modes.full.scope}
                  </p>
                </div>

                <div
                  className={`p-4 rounded-xl border flex flex-col gap-2 ${
                    response.result.mode === 'half'
                      ? 'border-brand-500 bg-brand-50/40 dark:bg-brand-950/20'
                      : 'border-gray-200 dark:border-gray-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {ui.compareHalfLabel}
                    </span>
                    {response.result.mode === 'half' && (
                      <span className="badge bg-brand-100 text-brand-700 dark:bg-brand-900/60 dark:text-brand-300">
                        {ui.compareActiveBadge}
                      </span>
                    )}
                  </div>
                  <div className="text-xl font-extrabold font-mono text-gray-900 dark:text-gray-100">
                    ¥{formatMoney(response.result.modeComparison.halfPresetTotal)}
                  </div>
                  <div className="text-xs font-mono text-gray-500 dark:text-gray-400">
                    {ui.compareUnitLabel(formatMoney(response.result.modeComparison.halfPresetUnitPrice))}
                  </div>
                  <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed mt-1">
                    {ui.modes.half.scope}
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 flex flex-col gap-2 justify-center">
                  <span className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                    {ui.compareDiffLabel}
                  </span>
                  <div className="text-xl font-extrabold font-mono text-emerald-700 dark:text-emerald-400">
                    ¥{formatMoney(response.result.modeComparison.presetSavingsAmount)}
                  </div>
                  <p className="text-xs text-emerald-700 dark:text-emerald-300 leading-relaxed">
                    {ui.compareSavingsText(
                      formatMoney(response.result.modeComparison.presetSavingsAmount),
                      response.result.modeComparison.presetSavingsPct.toFixed(1)
                    )}
                  </p>
                  {response.result.customOverrideCount > 0 && (
                    <p className="text-[11px] font-mono text-gray-600 dark:text-gray-400 pt-1 border-t border-emerald-200/70 dark:border-emerald-800/60">
                      {ui.compareCustomNote(
                        formatMoney(response.result.modeComparison.fullEffectiveTotal),
                        formatMoney(response.result.modeComparison.halfEffectiveTotal)
                      )}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Stage-by-Stage Payment Schedule */}
            <div className="card p-5 flex flex-col gap-4">
              <div>
                <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100">
                  <ClipboardCheck className="w-4 h-4 text-brand-500" />
                  <h3>{ui.paymentTitle}</h3>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.paymentSubtitle}
                </p>
              </div>

              {/* Stacked Progress Bar */}
              <div className="h-3 w-full rounded-full overflow-hidden flex bg-gray-100 dark:bg-gray-800">
                {response.result.paymentSchedule.map(st => (
                  <div
                    key={st.key}
                    className={`h-full ${STAGE_COLORS[st.key]} border-r border-white/40 dark:border-gray-900/40 last:border-r-0`}
                    style={{ width: `${st.ratioPct}%` }}
                    title={`${ui.stages[st.key].name}: ${st.ratioPct}%`}
                  />
                ))}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2.5 px-3 text-left font-medium">{ui.colStage}</th>
                      <th className="py-2.5 px-3 text-center font-medium">{ui.colStageRatio}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colStageAmount}</th>
                      <th className="py-2.5 px-3 text-right font-medium">{ui.colStageCumulative}</th>
                      <th className="py-2.5 px-3 text-left font-medium">{ui.colStageChecklist}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                    {response.result.paymentSchedule.map(st => (
                      <tr key={st.key} className="hover:bg-gray-50/70 dark:hover:bg-gray-900/40">
                        <td className="py-2.5 px-3 font-medium text-gray-900 dark:text-gray-100 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span className={`w-2.5 h-2.5 rounded-full ${STAGE_COLORS[st.key]}`} />
                            <span>{ui.stages[st.key].name}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono font-semibold text-gray-700 dark:text-gray-300">
                          {st.ratioPct}%
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold text-gray-900 dark:text-gray-100">
                          ¥{formatMoney(st.amount)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs text-gray-500 dark:text-gray-400">
                          ¥{formatMoney(st.cumulativeAmount)} ({st.cumulativePct}%)
                        </td>
                        <td className="py-2.5 px-3 text-xs text-gray-600 dark:text-gray-400 min-w-[240px]">
                          {ui.stages[st.key].checklist}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Conclusions & Advice */}
            <div className="card p-5 flex flex-col gap-4">
              <div className="flex items-center gap-2 text-base font-semibold text-gray-900 dark:text-gray-100">
                <Info className="w-4 h-4 text-brand-500" />
                <h3>{ui.adviceTitle}</h3>
              </div>

              {/* Budget Status */}
              {response.result.targetBudget !== null && response.result.overrunVsTarget !== null ? (
                <div
                  className={`p-3.5 rounded-xl border flex items-start gap-2.5 ${
                    response.result.isOverTarget
                      ? 'border-rose-300 dark:border-rose-800 bg-rose-50/60 dark:bg-rose-950/25 text-rose-800 dark:text-rose-300'
                      : 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/25 text-emerald-800 dark:text-emerald-300'
                  }`}
                >
                  {response.result.isOverTarget ? (
                    <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  )}
                  <p className="text-sm leading-relaxed">
                    {response.result.isOverTarget
                      ? ui.budgetStatusOverTarget(
                          formatMoney(response.result.totalBudget),
                          formatMoney(response.result.targetBudget),
                          formatMoney(response.result.overrunVsTarget),
                          (response.result.overrunVsTargetPct ?? 0).toFixed(1)
                        )
                      : ui.budgetStatusWithinTarget(
                          formatMoney(response.result.totalBudget),
                          formatMoney(response.result.targetBudget),
                          formatMoney(Math.abs(response.result.overrunVsTarget))
                        )}
                  </p>
                </div>
              ) : (
                <div
                  className={`p-3.5 rounded-xl border flex items-start gap-2.5 ${
                    response.result.isOverPreset
                      ? 'border-amber-300 dark:border-amber-800 bg-amber-50/60 dark:bg-amber-950/25 text-amber-800 dark:text-amber-300'
                      : 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/25 text-emerald-800 dark:text-emerald-300'
                  }`}
                >
                  {response.result.isOverPreset ? (
                    <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  )}
                  <p className="text-sm leading-relaxed">
                    {response.result.isOverPreset
                      ? ui.budgetStatusOverPreset(
                          formatMoney(response.result.totalBudget),
                          formatMoney(response.result.presetTotal),
                          formatMoney(response.result.overrunVsPreset)
                        )
                      : ui.budgetStatusNormal(formatMoney(response.result.totalBudget))}
                  </p>
                </div>
              )}

              {/* Overrun-prone & Contingency */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/20 flex flex-col gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-amber-800 dark:text-amber-300">
                    <AlertTriangle className="w-4 h-4" />
                    <span>{ui.overrunProneTitle}</span>
                  </div>
                  <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed">
                    {ui.overrunProneIntro}
                  </p>
                  {response.result.highShareCategories.length > 0 && (
                    <p className="text-xs font-medium text-gray-800 dark:text-gray-200">
                      {ui.topShareLabel(
                        response.result.highShareCategories
                          .map(c => `${ui.categories[c.key].name} (${c.sharePct.toFixed(1)}%)`)
                          .join(' · ')
                      )}
                    </p>
                  )}
                  {response.result.overPresetCategories.length > 0 && (
                    <div className="mt-1 pt-2 border-t border-amber-200/70 dark:border-amber-800/50">
                      <div className="text-xs font-semibold text-rose-700 dark:text-rose-400 mb-1">
                        {ui.customOverrunTitle}
                      </div>
                      <ul className="space-y-1 text-xs text-rose-700 dark:text-rose-300">
                        {response.result.overPresetCategories.map(c => (
                          <li key={c.key}>
                            •{' '}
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
                </div>

                <div className="p-4 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/40 dark:bg-blue-950/20 flex flex-col gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-blue-800 dark:text-blue-300">
                    <ShieldAlert className="w-4 h-4" />
                    <span>{ui.contingencyAdviceTitle}</span>
                  </div>
                  <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed">
                    {ui.contingencyAdviceBody(
                      formatMoney(response.result.contingencyReserve),
                      formatMoney(response.result.totalWithContingency)
                    )}
                  </p>
                </div>
              </div>

              {/* Disclaimer */}
              <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                <span className="font-semibold text-gray-700 dark:text-gray-300">
                  {ui.disclaimerTitle}：
                </span>
                {ui.disclaimerBody}
              </div>
            </div>
          </>
        )}
      </div>
    </ToolPage>
  )
}
