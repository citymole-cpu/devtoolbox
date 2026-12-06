import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  AGE_STAGE_ORDER,
  INSURANCE_PLAN_ORDER,
  MAX_GROWTH_RATE_PCT,
  MAX_MONEY_INPUT,
  PET_MEDICAL_PRESETS,
  PET_SIZE_ORDER,
  PET_TYPE_ORDER,
  RISK_TIER_ORDER,
  buildInputFromProfile,
  getReferenceProfile,
  parseAndCalculatePetMedicalInsurance,
  type AgeStage,
  type IncidentalRiskTier,
  type InsurancePlanId,
  type PetMedicalPreset,
  type PetMedicalRawInput,
  type PetSize,
  type PetType,
  type PlannerErrorCode,
} from '../../lib/petMedicalInsuranceCostPlanner'
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Cat,
  CheckCircle2,
  Dog,
  HeartPulse,
  Info,
  PawPrint,
  RotateCcw,
  Scale,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  TrendingUp,
} from 'lucide-react'

const DEFAULT_PRESET = PET_MEDICAL_PRESETS[1] // adult_medium_dog

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatCompactMoney(value: number): string {
  if (Math.abs(value) >= 1000) {
    return `${(value / 1000).toFixed(1)}k`
  }
  return String(Math.round(value))
}

interface UiCopy {
  presetsTitle: string
  presetLabels: Record<PetMedicalPreset['id'], { title: string; subtitle: string }>
  resetBtn: string
  applyRefBtn: string
  copyReport: string
  profileSectionTitle: string
  petTypeLabel: string
  petTypes: Record<PetType, { title: string; hint: string }>
  petSizeLabel: string
  petSizes: Record<PetSize, { title: string; hint: string }>
  ageStageLabel: string
  ageStages: Record<AgeStage, { title: string; hint: string; growthHint: string }>
  medicalSectionTitle: string
  routineGroupTitle: string
  routineSubtotalLabel: string
  vaccineLabel: string
  dewormingLabel: string
  checkupLabel: string
  incidentalGroupTitle: string
  riskTierLabel: string
  riskTiers: Record<IncidentalRiskTier, { title: string; desc: string }>
  incidentalInputLabel: string
  incidentalZeroBtn: string
  incidentalInputHint: string
  oneTimeGroupTitle: string
  oneTimeSubtotalLabel: string
  sterilizationLabel: string
  dentalLabel: string
  insuranceSectionTitle: string
  selectedPlanLabel: string
  plans: Record<InsurancePlanId, { title: string; desc: string }>
  premiumLabel: string
  deductibleLabel: string
  payoutRatioLabel: string
  breakevenInlineLabel: string
  unreachableLabel: string
  growthRateLabel: string
  growthRateHint: string
  yuanUnit: string
  pctUnit: string
  validationTitle: string
  errors: Record<PlannerErrorCode, string>
  kpiGrossTitle: string
  kpiGrossSub: (routine: string, incidental: string, oneTime: string) => string
  kpiSelectedNetTitle: (planTitle: string) => string
  kpiSelectedSaveSub: (amount: string) => string
  kpiSelectedMoreSub: (amount: string) => string
  kpiSelectedSelfPaySub: string
  kpiBestPlanTitle: string
  kpiBestSaveSub: (amount: string) => string
  kpiBestSelfPaySub: string
  kpiBreakevenTitle: string
  kpiBreakevenSub: (basicBe: string, compBe: string) => string
  formulaBanner: (
    routine: string,
    oneTime: string,
    premium: string,
    incidental: string,
    reimbursed: string,
    net: string
  ) => string
  breakdownTitle: string
  breakdownRoutine: string
  breakdownIncidental: string
  breakdownOneTime: string
  comparisonTitle: string
  comparisonSubtitle: string
  colPlan: string
  colPremium: string
  colDeductible: string
  colPayoutRatio: string
  colReimbursed: string
  colOutOfPocketInc: string
  colTotalNet: string
  colDiffSelfPay: string
  colBreakeven: string
  cheapestBadge: string
  selectedBadge: string
  savesTag: (amt: string) => string
  costsMoreTag: (amt: string) => string
  baselineTag: string
  curveTitle: string
  curveSubtitle: string
  curveXAxis: string
  curveCurrentMarker: string
  projectionTitle: string
  projectionSubtitle: (ratePct: number, isSenior: boolean) => string
  seniorHighlightNote: string
  nonSeniorNote: string
  yearLabel: (y: 1 | 2 | 3) => string
  colYear: string
  colFactor: string
  colProjRoutine: string
  colProjIncidental: string
  colProjOneTime: string
  colProjRecurringGross: string
  colProjSelfPayNet: string
  colProjSelectedNet: string
  colProjCompNet: string
  colProjDelta: string
  chartSelfPayLegend: string
  chartSelectedLegend: string
  chartCompLegend: string
  disclaimerTitle: string
  disclaimerBody: string
  relatedToolsLabel: string
  petCostLink: string
  insuranceBudgetLink: string
  reportTitle: string
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    presetsTitle: '常见宠物医疗场景预设（点击一键填入）',
    presetLabels: {
      young_cat_starter: { title: '幼年家猫·首年免疫绝育', subtitle: '低偶发风险 · 含绝育 · 基础保险' },
      adult_medium_dog: { title: '成年中型犬·日常均衡', subtitle: '中偶发风险 · 无一次性 · 基础保险' },
      senior_cat_care: { title: '老年猫·重点慢性病筛查', subtitle: '高偶发风险 · 含牙科 · 全面保险' },
      senior_large_dog: { title: '老年大型犬·高医疗保障', subtitle: '高偶发风险 · 含牙科 · 全面保险' },
    },
    resetBtn: '恢复默认',
    applyRefBtn: '按当前宠物重填参考值',
    copyReport: '复制测算报告',
    profileSectionTitle: '宠物基础档案',
    petTypeLabel: '宠物类型',
    petTypes: {
      cat: { title: '猫咪', hint: '常见口腔、泌尿与肾脏护理' },
      dog: { title: '狗狗', hint: '常见骨科、皮肤与肠胃门诊' },
    },
    petSizeLabel: '宠物体型',
    petSizes: {
      small: { title: '小型', hint: '< 10 kg · 麻醉用药量较低' },
      medium: { title: '中型', hint: '10–25 kg · 标准医疗单价' },
      large: { title: '大型', hint: '> 25 kg · 麻醉与住院费更高' },
    },
    ageStageLabel: '年龄阶段',
    ageStages: {
      young: { title: '幼年（< 1 岁）', hint: '含首年联苗与绝育高峰', growthHint: '年增幅参考 6%' },
      adult: { title: '成年（1–7 岁）', hint: '年度体检与偶发意外为主', growthHint: '年增幅参考 10%' },
      senior: { title: '老年（7 岁+）', hint: '慢病/心血管/牙科显著上升', growthHint: '年增幅参考 18%' },
    },
    medicalSectionTitle: '年度常规、偶发与一次性医疗支出（元）',
    routineGroupTitle: '1. 年度常规医疗（预防保健，通常不在医疗险报销范围内）',
    routineSubtotalLabel: '常规医疗小计',
    vaccineLabel: '年度疫苗（元/年）',
    dewormingLabel: '体内外驱虫（元/年）',
    checkupLabel: '年度体检（元/年）',
    incidentalGroupTitle: '2. 预估年度偶发医疗支出（急诊/疾病/手术，医疗险主要理赔基数）',
    riskTierLabel: '偶发医疗概率档位（点击按当前宠物填入参考额）',
    riskTiers: {
      low: { title: '低风险档', desc: '偶发小病/轻微肠胃或皮肤门诊' },
      medium: { title: '中风险档', desc: '1–2 次化验影像、输液或短期住院' },
      high: { title: '高风险档', desc: '专科手术、急诊抢救或慢病长期治疗' },
    },
    incidentalInputLabel: '预估年度偶发医疗费用（元/年，可手动修改）',
    incidentalZeroBtn: '设为 0（无偶发）',
    incidentalInputHint: '调整此数值可直接观察买保险与自费在盈亏临界点两侧的优劣切换',
    oneTimeGroupTitle: '3. 一次性医疗项目（首年绝育、洗牙/拔牙等，仅计入第 1 年）',
    oneTimeSubtotalLabel: '一次性小计',
    sterilizationLabel: '绝育手术及术前检查（元）',
    dentalLabel: '牙科洁牙/治疗（元）',
    insuranceSectionTitle: '宠物保险方案对比设置（不买 / 基础版 / 全面版）',
    selectedPlanLabel: '当前重点测算方案',
    plans: {
      none: { title: '不买保险（纯自费）', desc: '零保费，全部医疗费用自付' },
      basic: { title: '基础版宠物险', desc: '保费较低，免赔额较高、赔付比例适中' },
      comprehensive: { title: '全面版宠物险', desc: '保费最高，低免赔额、高赔付比例' },
    },
    premiumLabel: '年保费（元/年）',
    deductibleLabel: '年免赔额（元）',
    payoutRatioLabel: '赔付比例（%）',
    breakevenInlineLabel: '盈亏临界偶发医疗费',
    unreachableLabel: '不可达（赔付比例为 0%）',
    growthRateLabel: '未来 3 年医疗费用年增长率（%）',
    growthRateHint: `支持 0–${MAX_GROWTH_RATE_PCT}%（老年宠物随年龄增长诊疗频次上升，默认 18%）`,
    yuanUnit: '元',
    pctUnit: '%',
    validationTitle: '请检查输入参数',
    errors: {
      INVALID_ROUTINE_FEE: '常规医疗费用（疫苗/驱虫/体检）必须为大于等于 0 的有效数字。',
      INVALID_INCIDENTAL_FEE: '预估偶发医疗费用必须为大于等于 0 的有效数字。',
      INVALID_ONETIME_FEE: '一次性项目费用（绝育/牙科）必须为大于等于 0 的有效数字。',
      INVALID_INSURANCE_PREMIUM: '保险年保费必须为大于等于 0 的有效数字。',
      INVALID_INSURANCE_DEDUCTIBLE: '保险年免赔额必须为大于等于 0 的有效数字。',
      INVALID_PAYOUT_RATIO: '赔付比例必须为 0 至 100 之间的有效数字。',
      INVALID_GROWTH_RATE: `年增长率必须为 0 至 ${MAX_GROWTH_RATE_PCT} 之间的有效数字。`,
      OUT_OF_RANGE: `单项金额不能超过 ${MAX_MONEY_INPUT.toLocaleString('en-US')} 元。`,
    },
    kpiGrossTitle: '年度医疗总费用（税前/自费原价）',
    kpiGrossSub: (routine, incidental, oneTime) =>
      `常规 ¥${routine} + 偶发 ¥${incidental} + 一次性 ¥${oneTime}`,
    kpiSelectedNetTitle: planTitle => `当前方案净支出（${planTitle}）`,
    kpiSelectedSaveSub: amount => `比纯自费省 ¥${amount}`,
    kpiSelectedMoreSub: amount => `比纯自费多花 ¥${amount}`,
    kpiSelectedSelfPaySub: '当前选择纯自费，无保费支出',
    kpiBestPlanTitle: '当前场景最划算方案',
    kpiBestSaveSub: amount => `相比纯自费可省 ¥${amount}/年`,
    kpiBestSelfPaySub: '当前偶发医疗未达回本线，纯自费最省钱',
    kpiBreakevenTitle: '保险盈亏临界点（偶发医疗）',
    kpiBreakevenSub: (basicBe, compBe) => `基础版 ≥ ¥${basicBe} · 全面版 ≥ ¥${compBe}`,
    formulaBanner: (routine, oneTime, premium, incidental, reimbursed, net) =>
      `净支出公式：常规 ¥${routine} + 一次性 ¥${oneTime} + 年保费 ¥${premium} + (偶发 ¥${incidental} − 保险赔付 ¥${reimbursed}) = 年度净支出 ¥${net}；盈亏临界点 = 免赔额 + 年保费 ÷ 赔付比例。`,
    breakdownTitle: '年度原始医疗费用构成（未计保险赔付）',
    breakdownRoutine: '常规预防医疗',
    breakdownIncidental: '预估偶发医疗',
    breakdownOneTime: '一次性医疗项目',
    comparisonTitle: '三种保险方案横向对比（不买 / 基础版 / 全面版）',
    comparisonSubtitle: '按同一常规+一次性+偶发医疗场景对比各方案净支出、赔付额与盈亏临界点',
    colPlan: '保险方案',
    colPremium: '年保费',
    colDeductible: '免赔额',
    colPayoutRatio: '赔付比例',
    colReimbursed: '预计赔付',
    colOutOfPocketInc: '偶发自付',
    colTotalNet: '年度净支出',
    colDiffSelfPay: '对比自费',
    colBreakeven: '回本临界偶发费',
    cheapestBadge: '当前最省',
    selectedBadge: '当前所选',
    savesTag: amt => `省 ¥${amt}`,
    costsMoreTag: amt => `多花 ¥${amt}`,
    baselineTag: '自费基准',
    curveTitle: '偶发医疗支出 vs 年度净支出（盈亏临界点交叉图）',
    curveSubtitle: '横轴为年度偶发医疗费，曲线交点即保险方案反超纯自费的回本临界点',
    curveXAxis: '年度偶发医疗费用（元）',
    curveCurrentMarker: '当前预估',
    projectionTitle: '老年宠物医疗费用增长曲线（未来 3 年预估）',
    projectionSubtitle: (ratePct, isSenior) =>
      isSenior
        ? `当前为老年宠物阶段，按年均 ${ratePct}% 医疗增长率逐年递增推演（第 2–3 年不含一次性项目）`
        : `按年均 ${ratePct}% 增长率推演未来 3 年常规与偶发医疗趋势（切换「老年」阶段可按 18% 高增速模拟）`,
    seniorHighlightNote: '老年期（7 岁+）心脏、肾脏、关节及肿瘤筛查频次显著增加，建议提前预留逐年递增的医疗储备金并对比全面险保障上限。',
    nonSeniorNote: '提示：进入老年期后宠物医疗增速通常明显高于幼年与成年期，上方切换「老年（7 岁+）」可查看高龄高增速场景。',
    yearLabel: y => `第 ${y} 年`,
    colYear: '年度',
    colFactor: '递增系数',
    colProjRoutine: '常规医疗',
    colProjIncidental: '偶发医疗',
    colProjOneTime: '一次性',
    colProjRecurringGross: '经常性医疗原价',
    colProjSelfPayNet: '自费经常性净支出',
    colProjSelectedNet: '所选方案经常性净支出',
    colProjCompNet: '全面版经常性净支出',
    colProjDelta: '较第 1 年增幅',
    chartSelfPayLegend: '纯自费（经常性）',
    chartSelectedLegend: '当前方案（经常性）',
    chartCompLegend: '全面版（经常性）',
    disclaimerTitle: '费用与保单免责声明',
    disclaimerBody:
      '宠物医疗费用因城市等级、医院级别（社区医院/连锁专科/急诊转诊）与具体疾病差异较大；宠物保险通常设有等待期、既往症免责、单次/年度赔付上限及定点医院要求。本测算结果仅供参考，投保前请仔细核对保单条款。',
    relatedToolsLabel: '关联宠物与家庭保障工具：',
    petCostLink: '宠物饲养总成本计算器',
    insuranceBudgetLink: '家庭保险保费预算规划',
    reportTitle: '宠物医疗与保险费用规划测算报告',
  },
  'en-US': {
    presetsTitle: 'Common Pet Medical Scenarios (Click to Apply)',
    presetLabels: {
      young_cat_starter: { title: 'Young Cat · First-Year Care', subtitle: 'Low incidental · Neutering · Basic plan' },
      adult_medium_dog: { title: 'Adult Medium Dog · Balanced', subtitle: 'Medium risk · No one-time · Basic plan' },
      senior_cat_care: { title: 'Senior Cat · Chronic Screening', subtitle: 'High risk · Dental care · Comprehensive' },
      senior_large_dog: { title: 'Senior Large Dog · High Care', subtitle: 'High risk · Dental care · Comprehensive' },
    },
    resetBtn: 'Reset',
    applyRefBtn: 'Fill Profile Reference',
    copyReport: 'Copy Report',
    profileSectionTitle: 'Pet Profile',
    petTypeLabel: 'Pet Type',
    petTypes: {
      cat: { title: 'Cat', hint: 'Dental, urinary & kidney checks' },
      dog: { title: 'Dog', hint: 'Orthopedic, skin & GI visits' },
    },
    petSizeLabel: 'Pet Size',
    petSizes: {
      small: { title: 'Small', hint: '< 10 kg · Lower anesthesia dose' },
      medium: { title: 'Medium', hint: '10–25 kg · Standard clinic rates' },
      large: { title: 'Large', hint: '> 25 kg · Higher surgery & boarding' },
    },
    ageStageLabel: 'Age Stage',
    ageStages: {
      young: { title: 'Young (< 1 yr)', hint: 'First vaccines & neutering peak', growthHint: 'Ref growth 6%/yr' },
      adult: { title: 'Adult (1–7 yrs)', hint: 'Annual checkup & accidents', growthHint: 'Ref growth 10%/yr' },
      senior: { title: 'Senior (7+ yrs)', hint: 'Chronic, cardiac & dental rise', growthHint: 'Ref growth 18%/yr' },
    },
    medicalSectionTitle: 'Annual Routine, Incidental & One-Time Medical Costs',
    routineGroupTitle: '1. Annual Routine Care (Preventive — typically excluded from pet medical insurance)',
    routineSubtotalLabel: 'Routine Subtotal',
    vaccineLabel: 'Annual Vaccines',
    dewormingLabel: 'Deworming & Parasite Control',
    checkupLabel: 'Annual Health Checkup',
    incidentalGroupTitle: '2. Estimated Annual Incidental Medical Cost (Illness/Accident — eligible for claims)',
    riskTierLabel: 'Incidental Probability Tier (Click to fill reference)',
    riskTiers: {
      low: { title: 'Low Risk', desc: 'Minor GI or dermatology clinic visits' },
      medium: { title: 'Medium Risk', desc: '1–2 lab panels, imaging, or short stay' },
      high: { title: 'High Risk', desc: 'Specialist surgery, ER, or chronic care' },
    },
    incidentalInputLabel: 'Estimated Annual Incidental Expense (Editable)',
    incidentalZeroBtn: 'Set to 0 (No Incidents)',
    incidentalInputHint: 'Adjust this amount to see the winner flip across the insurance breakeven threshold',
    oneTimeGroupTitle: '3. One-Time Medical Items (Neutering, Dental — Year 1 only)',
    oneTimeSubtotalLabel: 'One-Time Subtotal',
    sterilizationLabel: 'Spay / Neuter & Pre-Op Labs',
    dentalLabel: 'Dental Scaling / Procedure',
    insuranceSectionTitle: 'Pet Insurance Plans Comparison (None / Basic / Comprehensive)',
    selectedPlanLabel: 'Selected Plan for Highlight',
    plans: {
      none: { title: 'No Insurance (Self-Pay)', desc: 'Zero premium, pay 100% out-of-pocket' },
      basic: { title: 'Basic Pet Insurance', desc: 'Lower premium, higher deductible, moderate payout' },
      comprehensive: { title: 'Comprehensive Insurance', desc: 'Highest premium, low deductible, high payout' },
    },
    premiumLabel: 'Annual Premium',
    deductibleLabel: 'Annual Deductible',
    payoutRatioLabel: 'Payout Ratio (%)',
    breakevenInlineLabel: 'Breakeven Incidental Cost',
    unreachableLabel: 'Unreachable (0% payout)',
    growthRateLabel: 'Annual Medical Growth Rate for 3-Yr Projection (%)',
    growthRateHint: `0–${MAX_GROWTH_RATE_PCT}% (Senior care defaults to 18%/yr due to rising visit frequency)`,
    yuanUnit: '¥',
    pctUnit: '%',
    validationTitle: 'Please check your inputs',
    errors: {
      INVALID_ROUTINE_FEE: 'Routine medical fees must be valid numbers >= 0.',
      INVALID_INCIDENTAL_FEE: 'Estimated incidental medical expense must be a valid number >= 0.',
      INVALID_ONETIME_FEE: 'One-time procedure fees must be valid numbers >= 0.',
      INVALID_INSURANCE_PREMIUM: 'Insurance annual premium must be a valid number >= 0.',
      INVALID_INSURANCE_DEDUCTIBLE: 'Insurance deductible must be a valid number >= 0.',
      INVALID_PAYOUT_RATIO: 'Payout ratio must be a valid number between 0 and 100.',
      INVALID_GROWTH_RATE: `Annual growth rate must be between 0 and ${MAX_GROWTH_RATE_PCT}%.`,
      OUT_OF_RANGE: `Individual money inputs cannot exceed ${MAX_MONEY_INPUT.toLocaleString('en-US')}.`,
    },
    kpiGrossTitle: 'Gross Annual Medical Cost',
    kpiGrossSub: (routine, incidental, oneTime) =>
      `Routine ${routine} + Incidental ${incidental} + One-Time ${oneTime}`,
    kpiSelectedNetTitle: planTitle => `Net Cost (${planTitle})`,
    kpiSelectedSaveSub: amount => `Saves ${amount} vs self-pay`,
    kpiSelectedMoreSub: amount => `Costs ${amount} more than self-pay`,
    kpiSelectedSelfPaySub: 'Self-pay baseline (no premium)',
    kpiBestPlanTitle: 'Most Cost-Effective Plan',
    kpiBestSaveSub: amount => `Saves ${amount}/yr vs self-pay`,
    kpiBestSelfPaySub: 'Incidental cost is below breakeven; self-pay wins',
    kpiBreakevenTitle: 'Insurance Breakeven Threshold',
    kpiBreakevenSub: (basicBe, compBe) => `Basic ≥ ${basicBe} · Comprehensive ≥ ${compBe}`,
    formulaBanner: (routine, oneTime, premium, incidental, reimbursed, net) =>
      `Formula: Routine ${routine} + One-Time ${oneTime} + Premium ${premium} + (Incidental ${incidental} − Reimbursed ${reimbursed}) = Annual Net ${net}; Breakeven = Deductible + Premium ÷ Payout Ratio.`,
    breakdownTitle: 'Gross Annual Medical Cost Breakdown (Before Insurance)',
    breakdownRoutine: 'Routine Preventive',
    breakdownIncidental: 'Estimated Incidental',
    breakdownOneTime: 'One-Time Procedures',
    comparisonTitle: '3-Plan Side-by-Side Comparison (None / Basic / Comprehensive)',
    comparisonSubtitle: 'Compare annual net expenditure, reimbursement, and breakeven point under the same medical scenario',
    colPlan: 'Plan',
    colPremium: 'Premium',
    colDeductible: 'Deductible',
    colPayoutRatio: 'Payout %',
    colReimbursed: 'Reimbursed',
    colOutOfPocketInc: 'Incidental OOP',
    colTotalNet: 'Annual Net',
    colDiffSelfPay: 'vs Self-Pay',
    colBreakeven: 'Breakeven Incidental',
    cheapestBadge: 'Best Value',
    selectedBadge: 'Selected',
    savesTag: amt => `Saves ${amt}`,
    costsMoreTag: amt => `+${amt} more`,
    baselineTag: 'Self-Pay Base',
    curveTitle: 'Incidental Medical Cost vs Annual Net Expenditure (Breakeven Curve)',
    curveSubtitle: 'Crossing points show where Basic or Comprehensive insurance beats self-pay',
    curveXAxis: 'Annual Incidental Medical Expense',
    curveCurrentMarker: 'Current',
    projectionTitle: 'Senior Pet Medical Cost Growth Curve (3-Year Projection)',
    projectionSubtitle: (ratePct, isSenior) =>
      isSenior
        ? `Senior stage active: recurring care escalates ${ratePct}%/yr (Years 2–3 exclude Year-1 one-time items)`
        : `Projected 3-year trend at ${ratePct}%/yr (switch Age Stage to Senior for 18% high-escalation modeling)`,
    seniorHighlightNote: 'Senior pets (7+ yrs) face rising cardiac, renal, joint, and oncology costs. Build an escalating medical reserve and check policy renewal caps.',
    nonSeniorNote: 'Tip: Medical spending accelerates sharply in senior years. Select Senior (7+ yrs) above to model high-escalation senior care.',
    yearLabel: y => `Year ${y}`,
    colYear: 'Year',
    colFactor: 'Factor',
    colProjRoutine: 'Routine',
    colProjIncidental: 'Incidental',
    colProjOneTime: 'One-Time',
    colProjRecurringGross: 'Recurring Gross',
    colProjSelfPayNet: 'Self-Pay Recurring',
    colProjSelectedNet: 'Selected Recurring',
    colProjCompNet: 'Comprehensive Recurring',
    colProjDelta: 'vs Year 1',
    chartSelfPayLegend: 'Self-Pay (Recurring)',
    chartSelectedLegend: 'Selected Plan (Recurring)',
    chartCompLegend: 'Comprehensive (Recurring)',
    disclaimerTitle: 'Medical & Policy Disclaimer',
    disclaimerBody:
      'Veterinary costs vary widely across cities, clinics, and diagnoses. Pet insurance policies typically include waiting periods, pre-existing condition exclusions, per-incident/annual caps, and designated clinic lists. Results are for planning reference only.',
    relatedToolsLabel: 'Related Pet & Household Tools:',
    petCostLink: 'Pet Ownership Cost Calculator',
    insuranceBudgetLink: 'Family Insurance Budget Planner',
    reportTitle: 'Pet Medical & Insurance Cost Planner Report',
  },
  'ja-JP': {
    presetsTitle: 'よくあるペット医療シナリオ（クリックで入力）',
    presetLabels: {
      young_cat_starter: { title: '子猫・初年度予防と避妊去勢', subtitle: '低リスク・初年度手術込み・基本プラン' },
      adult_medium_dog: { title: '成犬(中型)・バランス標準', subtitle: '中リスク・一時費用なし・基本プラン' },
      senior_cat_care: { title: 'シニア猫・慢性疾患ケア重視', subtitle: '高リスク・歯科ケア・充実プラン' },
      senior_large_dog: { title: 'シニア大型犬・手厚い医療備え', subtitle: '高リスク・歯科ケア・充実プラン' },
    },
    resetBtn: 'リセット',
    applyRefBtn: '現在ペットの参考値に戻す',
    copyReport: '試算結果をコピー',
    profileSectionTitle: 'ペット基本プロフィール',
    petTypeLabel: 'ペットの種類',
    petTypes: {
      cat: { title: '猫', hint: '歯科・泌尿器・腎臓ケアが多い' },
      dog: { title: '犬', hint: '整形外科・皮膚・消化器受診が多い' },
    },
    petSizeLabel: '体格サイズ',
    petSizes: {
      small: { title: '小型', hint: '10kg未満・麻酔・投薬量が少なめ' },
      medium: { title: '中型', hint: '10–25kg・標準的な診療単価' },
      large: { title: '大型', hint: '25kg超・手術や入院費用が高め' },
    },
    ageStageLabel: 'ライフステージ',
    ageStages: {
      young: { title: '幼年期（1歳未満）', hint: '初年度ワクチン・避妊去勢が集中', growthHint: '年増加率目安 6%' },
      adult: { title: '成年期（1〜7歳）', hint: '年次健診と突発ケガ・病気中心', growthHint: '年増加率目安 10%' },
      senior: { title: 'シニア期（7歳以上）', hint: '慢性疾患・歯科・検査費が急増', growthHint: '年増加率目安 18%' },
    },
    medicalSectionTitle: '年間通常・突発・一時医療費の入力',
    routineGroupTitle: '1. 年間通常医療費（予防医療・通常はペット保険の補償対象外）',
    routineSubtotalLabel: '通常医療小計',
    vaccineLabel: '年間ワクチン費用',
    dewormingLabel: 'フィラリア・ノミダニ予防',
    checkupLabel: '年次健康診断',
    incidentalGroupTitle: '2. 想定年間突発医療費（ケガ・病気・手術・保険請求の主対象）',
    riskTierLabel: '突発医療リスク帯（クリックで参考額を反映）',
    riskTiers: {
      low: { title: '低リスク', desc: '軽度の通院・胃腸や皮膚ケア中心' },
      medium: { title: '中リスク', desc: '検査・点滴・短期入院が年1〜2回' },
      high: { title: '高リスク', desc: '専門手術・救急・慢性疾患の継続治療' },
    },
    incidentalInputLabel: '想定年間突発医療費（直接編集可）',
    incidentalZeroBtn: '0 に設定（突発なし）',
    incidentalInputHint: 'この金額を変えると損益分岐点の前後で保険と自費の優劣が切り替わります',
    oneTimeGroupTitle: '3. 一時的な医療項目（避妊去勢・歯科処置・初年度のみ計上）',
    oneTimeSubtotalLabel: '一時費用小計',
    sterilizationLabel: '避妊・去勢手術費',
    dentalLabel: '歯科スケーリング・処置費',
    insuranceSectionTitle: 'ペット保険プラン比較設定（未加入 / 基本 / 充実）',
    selectedPlanLabel: '重点試算プラン',
    plans: {
      none: { title: '未加入（全額自費）', desc: '保険料ゼロ・医療費は全額自己負担' },
      basic: { title: '基本プラン', desc: '保険料を抑えつつ免責高め・標準補償率' },
      comprehensive: { title: '充実プラン', desc: '保険料最高・低免責・高補償率' },
    },
    premiumLabel: '年間保険料',
    deductibleLabel: '年間免責額',
    payoutRatioLabel: '補償割合（%）',
    breakevenInlineLabel: '損益分岐点の突発医療費',
    unreachableLabel: '到達不可（補償割合 0%）',
    growthRateLabel: '今後3年間の医療費年増加率（%）',
    growthRateHint: `0〜${MAX_GROWTH_RATE_PCT}%（シニア期は受診頻度上昇により 18% を標準設定）`,
    yuanUnit: '¥',
    pctUnit: '%',
    validationTitle: '入力値を確認してください',
    errors: {
      INVALID_ROUTINE_FEE: '通常医療費は 0 以上の有効な数値を入力してください。',
      INVALID_INCIDENTAL_FEE: '想定突発医療費は 0 以上の有効な数値を入力してください。',
      INVALID_ONETIME_FEE: '一時医療費は 0 以上の有効な数値を入力してください。',
      INVALID_INSURANCE_PREMIUM: '年間保険料は 0 以上の有効な数値を入力してください。',
      INVALID_INSURANCE_DEDUCTIBLE: '年間免責額は 0 以上の有効な数値を入力してください。',
      INVALID_PAYOUT_RATIO: '補償割合は 0〜100 の数値を入力してください。',
      INVALID_GROWTH_RATE: `年増加率は 0〜${MAX_GROWTH_RATE_PCT}% の数値を入力してください。`,
      OUT_OF_RANGE: `1項目の金額は ${MAX_MONEY_INPUT.toLocaleString('en-US')} 以下にしてください。`,
    },
    kpiGrossTitle: '年間医療費総額（保険適用前）',
    kpiGrossSub: (routine, incidental, oneTime) =>
      `通常 ${routine} + 突発 ${incidental} + 一時 ${oneTime}`,
    kpiSelectedNetTitle: planTitle => `実質年間負担額（${planTitle}）`,
    kpiSelectedSaveSub: amount => `自費より ${amount} お得`,
    kpiSelectedMoreSub: amount => `自費より ${amount} 割高`,
    kpiSelectedSelfPaySub: '保険未加入（保険料なし）',
    kpiBestPlanTitle: '現条件で最もお得なプラン',
    kpiBestSaveSub: amount => `自費比で年 ${amount} 節約`,
    kpiBestSelfPaySub: '突発費が損益分岐点未満のため自費が最安',
    kpiBreakevenTitle: '保険の損益分岐点（突発医療費）',
    kpiBreakevenSub: (basicBe, compBe) => `基本 ≥ ${basicBe} · 充実 ≥ ${compBe}`,
    formulaBanner: (routine, oneTime, premium, incidental, reimbursed, net) =>
      `計算式：通常 ${routine} + 一時 ${oneTime} + 保険料 ${premium} + (突発 ${incidental} − 給付金 ${reimbursed}) = 実質負担 ${net}；損益分岐点 = 免責額 + 年間保険料 ÷ 補償割合。`,
    breakdownTitle: '年間医療費の内訳（保険適用前）',
    breakdownRoutine: '通常予防医療',
    breakdownIncidental: '想定突発医療',
    breakdownOneTime: '一時的処置',
    comparisonTitle: '3プラン横断比較（未加入 / 基本 / 充実）',
    comparisonSubtitle: '同一医療条件での年間実質負担・保険給付・損益分岐点を比較',
    colPlan: 'プラン',
    colPremium: '年保険料',
    colDeductible: '免責額',
    colPayoutRatio: '補償率',
    colReimbursed: '保険給付',
    colOutOfPocketInc: '突発自己負担',
    colTotalNet: '年間実質負担',
    colDiffSelfPay: '自費比較',
    colBreakeven: '損益分岐点',
    cheapestBadge: '最安',
    selectedBadge: '選択中',
    savesTag: amt => `${amt} 得`,
    costsMoreTag: amt => `+${amt}`,
    baselineTag: '自費基準',
    curveTitle: '突発医療費 vs 年間実質負担（損益分岐点カーブ）',
    curveSubtitle: '保険プランの線が自費ラインを下回る交点が損益分岐点です',
    curveXAxis: '年間突発医療費',
    curveCurrentMarker: '現在値',
    projectionTitle: 'シニア期ペット医療費の増加カーブ（3年間予測）',
    projectionSubtitle: (ratePct, isSenior) =>
      isSenior
        ? `シニア期適用中：年率 ${ratePct}% で医療費が漸増（2〜3年目は初年度一時費用を除く）`
        : `年率 ${ratePct}% での3年間予測（シニア期を選択すると 18% 増加モデルを適用）`,
    seniorHighlightNote: '7歳以上のシニア期は循環器・腎臓・関節・腫瘍などの通院が増えるため、年次増加を見込んだ医療予備資金の準備が重要です。',
    nonSeniorNote: 'ヒント：シニア期に入ると医療費の伸び率が急上昇します。上のステージで「シニア期」を選ぶと高増加モデルを確認できます。',
    yearLabel: y => `${y}年目`,
    colYear: '年度',
    colFactor: '増加係数',
    colProjRoutine: '通常医療',
    colProjIncidental: '突発医療',
    colProjOneTime: '一時費用',
    colProjRecurringGross: '経常医療総額',
    colProjSelfPayNet: '自費(経常)',
    colProjSelectedNet: '選択プラン(経常)',
    colProjCompNet: '充実プラン(経常)',
    colProjDelta: '1年目比増減',
    chartSelfPayLegend: '全額自費（経常）',
    chartSelectedLegend: '選択プラン（経常）',
    chartCompLegend: '充実プラン（経常）',
    disclaimerTitle: '医療費・保険約款に関するご注意',
    disclaimerBody:
      '動物病院の診療費は地域や病院規模、疾患内容により大きく異なります。ペット保険には待機期間、既往症免責、年間・1回あたり限度額等の条件があるため、試算結果は参考目安としてご利用ください。',
    relatedToolsLabel: '関連ツール：',
    petCostLink: 'ペット飼育コスト計算機',
    insuranceBudgetLink: '家計保険予算プランナー',
    reportTitle: 'ペット医療・保険費用プランナー試算レポート',
  },
}

export default function PetMedicalInsuranceCostPlanner() {
  const { language } = useI18n()
  const ui = UI_COPY[language] ?? UI_COPY['zh-CN']

  const [rawInput, setRawInput] = useState<PetMedicalRawInput>(DEFAULT_PRESET.input)
  const [activePreset, setActivePreset] = useState<PetMedicalPreset['id'] | null>(DEFAULT_PRESET.id)

  const parsed = useMemo(() => parseAndCalculatePetMedicalInsurance(rawInput), [rawInput])
  const result = 'data' in parsed ? parsed.data : null
  const errorCode = 'error' in parsed ? parsed.error : null

  const refProfile = useMemo(
    () => getReferenceProfile(rawInput.petType, rawInput.petSize, rawInput.ageStage),
    [rawInput.petType, rawInput.petSize, rawInput.ageStage]
  )

  const applyPreset = (preset: PetMedicalPreset) => {
    setActivePreset(preset.id)
    setRawInput(preset.input)
  }

  const applyProfileDefaults = (
    petType: PetType,
    petSize: PetSize,
    ageStage: AgeStage,
    riskTier: IncidentalRiskTier,
    selectedPlan: InsurancePlanId
  ) => {
    setActivePreset(null)
    setRawInput(buildInputFromProfile(petType, petSize, ageStage, riskTier, selectedPlan))
  }

  const updateField = <K extends keyof PetMedicalRawInput>(key: K, value: PetMedicalRawInput[K]) => {
    setActivePreset(null)
    setRawInput(prev => ({ ...prev, [key]: value }))
  }

  const updatePlanField = (
    planKey: 'basic' | 'comprehensive',
    field: 'annualPremium' | 'deductible' | 'payoutRatioPct',
    value: string
  ) => {
    setActivePreset(null)
    setRawInput(prev => ({
      ...prev,
      plans: {
        ...prev.plans,
        [planKey]: {
          ...prev.plans[planKey],
          [field]: value,
        },
      },
    }))
  }

  const copyReportText = useMemo(() => {
    if (!result) return ''
    const lines = [
      `=== ${ui.reportTitle} ===`,
      `${ui.petTypes[result.petType].title} · ${ui.petSizes[result.petSize].title} · ${ui.ageStages[result.ageStage].title}`,
      `${ui.kpiGrossTitle}: ${formatMoney(result.grossAnnualMedical)}`,
      `${ui.kpiSelectedNetTitle(ui.plans[result.selectedPlan].title)}: ${formatMoney(result.selectedPlanSummary.totalAnnualNetCost)}`,
      `${ui.kpiBestPlanTitle}: ${ui.plans[result.bestPlanId].title}`,
      '',
      `--- ${ui.comparisonTitle} ---`,
      ...result.planComparisons.map(
        p =>
          `- ${ui.plans[p.planId].title}: Net ${formatMoney(p.totalAnnualNetCost)} | Premium ${formatMoney(p.annualPremium)} | Deductible ${formatMoney(p.deductible)} | Payout ${p.payoutRatioPct}% | Breakeven ${p.breakevenIncidentalCost === null ? 'N/A' : formatMoney(p.breakevenIncidentalCost)}`
      ),
      '',
      `--- ${ui.projectionTitle} ---`,
      ...result.threeYearProjection.map(
        pt =>
          `- ${ui.yearLabel(pt.year)}: Recurring Gross ${formatMoney(pt.recurringGross)} | Self-Pay ${formatMoney(pt.selfPayRecurringNet)} | Selected ${formatMoney(pt.selectedRecurringNet)}`
      ),
      '',
      ui.disclaimerBody,
    ]
    return lines.join('\n')
  }, [result, ui])

  // SVG Breakeven Crossover Chart geometry
  const curveSvg = useMemo(() => {
    if (!result || result.breakevenCurve.length === 0) return null
    const pts = result.breakevenCurve
    const width = 640
    const height = 240
    const padL = 56
    const padR = 20
    const padT = 18
    const padB = 36
    const plotW = width - padL - padR
    const plotH = height - padT - padB

    const maxX = Math.max(1, pts[pts.length - 1].incidentalAmount)
    const allYs = pts.flatMap(p => [p.noneTotalNet, p.basicTotalNet, p.comprehensiveTotalNet])
    const minY = Math.max(0, Math.min(...allYs) * 0.9)
    const maxY = Math.max(minY + 100, ...allYs) * 1.05

    const mapX = (x: number) => padL + (x / maxX) * plotW
    const mapY = (y: number) => padT + plotH - ((y - minY) / (maxY - minY)) * plotH

    const toPolyline = (getter: (p: (typeof pts)[number]) => number) =>
      pts.map(p => `${mapX(p.incidentalAmount).toFixed(1)},${mapY(getter(p)).toFixed(1)}`).join(' ')

    const currentX = Math.min(maxX, Math.max(0, result.incidentalAnnual))

    return {
      width,
      height,
      padL,
      padR,
      padT,
      padB,
      plotW,
      plotH,
      minY,
      maxY,
      maxX,
      mapX,
      mapY,
      nonePoints: toPolyline(p => p.noneTotalNet),
      basicPoints: toPolyline(p => p.basicTotalNet),
      compPoints: toPolyline(p => p.comprehensiveTotalNet),
      currentSvgX: mapX(currentX),
      basicBeX:
        result.basicSummary.breakevenIncidentalCost !== null &&
        result.basicSummary.breakevenIncidentalCost <= maxX
          ? mapX(result.basicSummary.breakevenIncidentalCost)
          : null,
      compBeX:
        result.comprehensiveSummary.breakevenIncidentalCost !== null &&
        result.comprehensiveSummary.breakevenIncidentalCost <= maxX
          ? mapX(result.comprehensiveSummary.breakevenIncidentalCost)
          : null,
    }
  }, [result])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Presets & Quick Actions */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <Sparkles className="w-4 h-4 text-teal-500" />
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
                onClick={() =>
                  applyProfileDefaults(
                    rawInput.petType,
                    rawInput.petSize,
                    rawInput.ageStage,
                    rawInput.incidentalRiskTier,
                    rawInput.selectedPlan
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                {ui.applyRefBtn}
              </button>
              {result && <CopyButton text={copyReportText} label={ui.copyReport} />}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {PET_MEDICAL_PRESETS.map(preset => {
              const active = activePreset === preset.id
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`text-left p-3 rounded-lg border transition-colors ${
                    active
                      ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/40'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                >
                  <div
                    className={`text-xs font-semibold ${
                      active
                        ? 'text-teal-700 dark:text-teal-300'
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

        {/* Pet Profile */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <PawPrint className="w-4 h-4 text-teal-500" />
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {ui.profileSectionTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Pet Type */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-gray-700 dark:text-gray-300">
                {ui.petTypeLabel}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {PET_TYPE_ORDER.map(pt => {
                  const active = rawInput.petType === pt
                  const Icon = pt === 'cat' ? Cat : Dog
                  return (
                    <button
                      key={pt}
                      type="button"
                      onClick={() =>
                        applyProfileDefaults(
                          pt,
                          rawInput.petSize,
                          rawInput.ageStage,
                          rawInput.incidentalRiskTier,
                          rawInput.selectedPlan
                        )
                      }
                      className={`p-3 rounded-lg border text-left transition-colors ${
                        active
                          ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/40'
                          : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <Icon
                          className={`w-4 h-4 ${
                            active ? 'text-teal-600 dark:text-teal-400' : 'text-gray-500'
                          }`}
                        />
                        <span
                          className={`text-xs font-semibold ${
                            active
                              ? 'text-teal-700 dark:text-teal-300'
                              : 'text-gray-900 dark:text-gray-100'
                          }`}
                        >
                          {ui.petTypes[pt].title}
                        </span>
                      </div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                        {ui.petTypes[pt].hint}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Pet Size */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-gray-700 dark:text-gray-300">
                {ui.petSizeLabel}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {PET_SIZE_ORDER.map(sz => {
                  const active = rawInput.petSize === sz
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() =>
                        applyProfileDefaults(
                          rawInput.petType,
                          sz,
                          rawInput.ageStage,
                          rawInput.incidentalRiskTier,
                          rawInput.selectedPlan
                        )
                      }
                      className={`p-2.5 rounded-lg border text-left transition-colors ${
                        active
                          ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/40'
                          : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                      }`}
                    >
                      <div
                        className={`text-xs font-semibold ${
                          active
                            ? 'text-teal-700 dark:text-teal-300'
                            : 'text-gray-900 dark:text-gray-100'
                        }`}
                      >
                        {ui.petSizes[sz].title}
                      </div>
                      <div className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5 leading-snug">
                        {ui.petSizes[sz].hint}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Age Stage */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-gray-700 dark:text-gray-300">
                {ui.ageStageLabel}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {AGE_STAGE_ORDER.map(age => {
                  const active = rawInput.ageStage === age
                  return (
                    <button
                      key={age}
                      type="button"
                      onClick={() =>
                        applyProfileDefaults(
                          rawInput.petType,
                          rawInput.petSize,
                          age,
                          rawInput.incidentalRiskTier,
                          rawInput.selectedPlan
                        )
                      }
                      className={`p-2.5 rounded-lg border text-left transition-colors ${
                        active
                          ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/40'
                          : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                      }`}
                    >
                      <div
                        className={`text-xs font-semibold ${
                          active
                            ? 'text-teal-700 dark:text-teal-300'
                            : 'text-gray-900 dark:text-gray-100'
                        }`}
                      >
                        {ui.ageStages[age].title}
                      </div>
                      <div className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5 leading-snug">
                        {ui.ageStages[age].growthHint}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Medical Expense Inputs */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-5">
          <div className="flex items-center gap-2">
            <Stethoscope className="w-4 h-4 text-teal-500" />
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {ui.medicalSectionTitle}
            </h2>
          </div>

          {/* 1. Routine Medical */}
          <div className="space-y-2.5 p-3.5 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-800/30">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                {ui.routineGroupTitle}
              </span>
              {result && (
                <span className="text-xs font-semibold text-teal-600 dark:text-teal-400 tabular-nums">
                  {ui.routineSubtotalLabel}: {ui.yuanUnit}{formatMoney(result.routineAnnualTotal)}
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                  {ui.vaccineLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  step="10"
                  value={rawInput.vaccineAnnual}
                  onChange={e => updateField('vaccineAnnual', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                  {ui.dewormingLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  step="10"
                  value={rawInput.dewormingAnnual}
                  onChange={e => updateField('dewormingAnnual', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                  {ui.checkupLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  step="10"
                  value={rawInput.checkupAnnual}
                  onChange={e => updateField('checkupAnnual', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                />
              </div>
            </div>
          </div>

          {/* 2. Incidental Medical */}
          <div className="space-y-3 p-3.5 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-800/30">
            <div className="text-xs font-semibold text-gray-800 dark:text-gray-200">
              {ui.incidentalGroupTitle}
            </div>
            <div className="space-y-1.5">
              <div className="text-xs text-gray-600 dark:text-gray-400">{ui.riskTierLabel}</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {RISK_TIER_ORDER.map(tier => {
                  const active = rawInput.incidentalRiskTier === tier
                  const refAmt = refProfile.incidentalByRisk[tier]
                  return (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => {
                        setActivePreset(null)
                        setRawInput(prev => ({
                          ...prev,
                          incidentalRiskTier: tier,
                          incidentalAnnual: String(refAmt),
                        }))
                      }}
                      className={`p-2.5 rounded-lg border text-left transition-colors ${
                        active
                          ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/40'
                          : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 hover:border-gray-300 dark:hover:border-gray-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-xs font-semibold ${
                            active
                              ? 'text-teal-700 dark:text-teal-300'
                              : 'text-gray-900 dark:text-gray-100'
                          }`}
                        >
                          {ui.riskTiers[tier].title}
                        </span>
                        <span className="text-xs font-semibold text-teal-600 dark:text-teal-400 tabular-nums">
                          {ui.yuanUnit}{refAmt}
                        </span>
                      </div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                        {ui.riskTiers[tier].desc}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-[220px]">
                <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                  {ui.incidentalInputLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  step="100"
                  value={rawInput.incidentalAnnual}
                  onChange={e => updateField('incidentalAnnual', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                />
              </div>
              <button
                type="button"
                onClick={() => updateField('incidentalAnnual', '0')}
                className="px-3 py-2 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                {ui.incidentalZeroBtn}
              </button>
            </div>
            <p className="text-[11px] text-gray-500 dark:text-gray-400">{ui.incidentalInputHint}</p>
          </div>

          {/* 3. One-Time Medical Items */}
          <div className="space-y-2.5 p-3.5 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-800/30">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                {ui.oneTimeGroupTitle}
              </span>
              {result && (
                <span className="text-xs font-semibold text-teal-600 dark:text-teal-400 tabular-nums">
                  {ui.oneTimeSubtotalLabel}: {ui.yuanUnit}{formatMoney(result.oneTimeTotal)}
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                  {ui.sterilizationLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  step="50"
                  value={rawInput.sterilizationOneTime}
                  onChange={e => updateField('sterilizationOneTime', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                  {ui.dentalLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  step="50"
                  value={rawInput.dentalOneTime}
                  onChange={e => updateField('dentalOneTime', e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Insurance Plans & Growth Rate */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-teal-500" />
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {ui.insuranceSectionTitle}
            </h2>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-medium text-gray-700 dark:text-gray-300">
              {ui.selectedPlanLabel}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {INSURANCE_PLAN_ORDER.map(planId => {
                const active = rawInput.selectedPlan === planId
                const summary = result?.planComparisons.find(p => p.planId === planId)
                return (
                  <button
                    key={planId}
                    type="button"
                    onClick={() => updateField('selectedPlan', planId)}
                    className={`text-left p-3.5 rounded-lg border transition-colors ${
                      active
                        ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/40'
                        : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs font-semibold ${
                          active
                            ? 'text-teal-700 dark:text-teal-300'
                            : 'text-gray-900 dark:text-gray-100'
                        }`}
                      >
                        {ui.plans[planId].title}
                      </span>
                      {summary?.isCheapest && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 font-medium">
                          {ui.cheapestBadge}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                      {ui.plans[planId].desc}
                    </p>
                    {summary && (
                      <div className="text-xs font-semibold text-gray-900 dark:text-gray-100 mt-2 tabular-nums">
                        {ui.colTotalNet}: {ui.yuanUnit}{formatMoney(summary.totalAnnualNetCost)}
                      </div>
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Editable parameters for Basic and Comprehensive */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {(['basic', 'comprehensive'] as const).map(planKey => {
              const cfg = rawInput.plans[planKey]
              const summary = result?.planComparisons.find(p => p.planId === planKey)
              return (
                <div
                  key={planKey}
                  className="p-4 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/30 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                      {ui.plans[planKey].title}
                    </span>
                    {summary && (
                      <span className="text-[11px] text-teal-600 dark:text-teal-400 font-medium tabular-nums">
                        {ui.breakevenInlineLabel}:{' '}
                        {summary.breakevenIncidentalCost === null
                          ? ui.unreachableLabel
                          : `${ui.yuanUnit}${formatMoney(summary.breakevenIncidentalCost)}`}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] text-gray-600 dark:text-gray-400 mb-1">
                        {ui.premiumLabel}
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="20"
                        value={cfg.annualPremium}
                        onChange={e => updatePlanField(planKey, 'annualPremium', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-gray-600 dark:text-gray-400 mb-1">
                        {ui.deductibleLabel}
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="50"
                        value={cfg.deductible}
                        onChange={e => updatePlanField(planKey, 'deductible', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-gray-600 dark:text-gray-400 mb-1">
                        {ui.payoutRatioLabel}
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step="5"
                        value={cfg.payoutRatioPct}
                        onChange={e => updatePlanField(planKey, 'payoutRatioPct', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                      />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* 3-year medical growth rate */}
          <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-gray-100 dark:border-gray-800">
            <div className="min-w-[240px] flex-1">
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                {ui.growthRateLabel}
              </label>
              <input
                type="number"
                min={0}
                max={MAX_GROWTH_RATE_PCT}
                step="1"
                value={rawInput.seniorGrowthRatePct}
                onChange={e => updateField('seniorGrowthRatePct', e.target.value)}
                className="w-40 px-3 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-teal-500/40"
              />
              <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                {ui.growthRateHint}
              </p>
            </div>
          </div>
        </div>

        {/* Validation Error */}
        {errorCode && (
          <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-semibold text-red-700 dark:text-red-300">
                {ui.validationTitle}
              </div>
              <p className="text-xs text-red-600 dark:text-red-400 mt-0.5">
                {ui.errors[errorCode]}
              </p>
            </div>
          </div>
        )}

        {/* Results Section */}
        {result && (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.kpiGrossTitle}</div>
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-1 tabular-nums">
                  {ui.yuanUnit}{formatMoney(result.grossAnnualMedical)}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                  {ui.kpiGrossSub(
                    formatMoney(result.routineAnnualTotal),
                    formatMoney(result.incidentalAnnual),
                    formatMoney(result.oneTimeTotal)
                  )}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-teal-200 dark:border-teal-800/70 rounded-xl p-4">
                <div className="text-xs text-teal-600 dark:text-teal-400 font-medium">
                  {ui.kpiSelectedNetTitle(ui.plans[result.selectedPlan].title)}
                </div>
                <div className="text-2xl font-bold text-teal-600 dark:text-teal-400 mt-1 tabular-nums">
                  {ui.yuanUnit}{formatMoney(result.selectedPlanSummary.totalAnnualNetCost)}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                  {result.selectedPlan === 'none'
                    ? ui.kpiSelectedSelfPaySub
                    : result.selectedPlanSummary.netSavingsVsSelfPay >= 0
                      ? ui.kpiSelectedSaveSub(
                          `${ui.yuanUnit}${formatMoney(result.selectedPlanSummary.netSavingsVsSelfPay)}`
                        )
                      : ui.kpiSelectedMoreSub(
                          `${ui.yuanUnit}${formatMoney(-result.selectedPlanSummary.netSavingsVsSelfPay)}`
                        )}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-emerald-200 dark:border-emerald-800/70 rounded-xl p-4">
                <div className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                  {ui.kpiBestPlanTitle}
                </div>
                <div className="text-lg font-bold text-emerald-700 dark:text-emerald-300 mt-1.5">
                  {ui.plans[result.bestPlanId].title}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                  {result.bestPlanId === 'none'
                    ? ui.kpiBestSelfPaySub
                    : ui.kpiBestSaveSub(
                        `${ui.yuanUnit}${formatMoney(
                          result.planComparisons.find(p => p.planId === result.bestPlanId)
                            ?.netSavingsVsSelfPay ?? 0
                        )}`
                      )}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiBreakevenTitle}
                </div>
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-1 tabular-nums">
                  {result.selectedPlan === 'none'
                    ? result.basicSummary.breakevenIncidentalCost !== null
                      ? `${ui.yuanUnit}${formatMoney(result.basicSummary.breakevenIncidentalCost)}`
                      : '—'
                    : result.selectedPlanSummary.breakevenIncidentalCost !== null
                      ? `${ui.yuanUnit}${formatMoney(result.selectedPlanSummary.breakevenIncidentalCost)}`
                      : '—'}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                  {ui.kpiBreakevenSub(
                    result.basicSummary.breakevenIncidentalCost !== null
                      ? formatMoney(result.basicSummary.breakevenIncidentalCost)
                      : '—',
                    result.comprehensiveSummary.breakevenIncidentalCost !== null
                      ? formatMoney(result.comprehensiveSummary.breakevenIncidentalCost)
                      : '—'
                  )}
                </div>
              </div>
            </div>

            {/* Formula Transparency Banner */}
            <div className="p-3.5 rounded-xl border border-teal-200 dark:border-teal-900/50 bg-teal-50/70 dark:bg-teal-950/20 flex items-start gap-2.5 text-xs text-teal-800 dark:text-teal-200">
              <Info className="w-4 h-4 text-teal-600 dark:text-teal-400 flex-shrink-0 mt-0.5" />
              <span>
                {ui.formulaBanner(
                  formatMoney(result.routineAnnualTotal),
                  formatMoney(result.oneTimeTotal),
                  formatMoney(result.selectedPlanSummary.annualPremium),
                  formatMoney(result.incidentalAnnual),
                  formatMoney(result.selectedPlanSummary.reimbursementAmount),
                  formatMoney(result.selectedPlanSummary.totalAnnualNetCost)
                )}
              </span>
            </div>

            {/* Gross Medical Breakdown Bar */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2">
                <HeartPulse className="w-4 h-4 text-teal-500" />
                <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {ui.breakdownTitle}
                </h2>
              </div>
              {(() => {
                const total = Math.max(1, result.grossAnnualMedical)
                const rPct = (result.routineAnnualTotal / total) * 100
                const iPct = (result.incidentalAnnual / total) * 100
                const oPct = (result.oneTimeTotal / total) * 100
                return (
                  <>
                    <div className="h-3.5 w-full rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800 flex">
                      {result.routineAnnualTotal > 0 && (
                        <div className="bg-teal-500 h-full" style={{ width: `${rPct}%` }} />
                      )}
                      {result.incidentalAnnual > 0 && (
                        <div className="bg-amber-500 h-full" style={{ width: `${iPct}%` }} />
                      )}
                      {result.oneTimeTotal > 0 && (
                        <div className="bg-indigo-500 h-full" style={{ width: `${oPct}%` }} />
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div className="flex items-center justify-between p-2.5 rounded-lg bg-gray-50 dark:bg-gray-800/40">
                        <span className="flex items-center gap-2 text-gray-700 dark:text-gray-300">
                          <span className="w-2.5 h-2.5 rounded-full bg-teal-500" />
                          {ui.breakdownRoutine}
                        </span>
                        <span className="font-semibold tabular-nums">
                          {ui.yuanUnit}{formatMoney(result.routineAnnualTotal)} (
                          {result.grossAnnualMedical > 0 ? rPct.toFixed(1) : '0.0'}%)
                        </span>
                      </div>
                      <div className="flex items-center justify-between p-2.5 rounded-lg bg-gray-50 dark:bg-gray-800/40">
                        <span className="flex items-center gap-2 text-gray-700 dark:text-gray-300">
                          <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                          {ui.breakdownIncidental}
                        </span>
                        <span className="font-semibold tabular-nums">
                          {ui.yuanUnit}{formatMoney(result.incidentalAnnual)} (
                          {result.grossAnnualMedical > 0 ? iPct.toFixed(1) : '0.0'}%)
                        </span>
                      </div>
                      <div className="flex items-center justify-between p-2.5 rounded-lg bg-gray-50 dark:bg-gray-800/40">
                        <span className="flex items-center gap-2 text-gray-700 dark:text-gray-300">
                          <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
                          {ui.breakdownOneTime}
                        </span>
                        <span className="font-semibold tabular-nums">
                          {ui.yuanUnit}{formatMoney(result.oneTimeTotal)} (
                          {result.grossAnnualMedical > 0 ? oPct.toFixed(1) : '0.0'}%)
                        </span>
                      </div>
                    </div>
                  </>
                )
              })()}
            </div>

            {/* 3-Plan Side-by-Side Comparison Table */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
              <div>
                <div className="flex items-center gap-2">
                  <Scale className="w-4 h-4 text-teal-500" />
                  <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.comparisonTitle}
                  </h2>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.comparisonSubtitle}
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-3 text-left font-medium">{ui.colPlan}</th>
                      <th className="py-2 px-3 text-right font-medium">{ui.colPremium}</th>
                      <th className="py-2 px-3 text-right font-medium">{ui.colDeductible}</th>
                      <th className="py-2 px-3 text-right font-medium">{ui.colPayoutRatio}</th>
                      <th className="py-2 px-3 text-right font-medium">{ui.colReimbursed}</th>
                      <th className="py-2 px-3 text-right font-medium">{ui.colOutOfPocketInc}</th>
                      <th className="py-2 px-3 text-right font-medium">{ui.colTotalNet}</th>
                      <th className="py-2 px-3 text-right font-medium">{ui.colDiffSelfPay}</th>
                      <th className="py-2 pl-3 text-right font-medium">{ui.colBreakeven}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {result.planComparisons.map(plan => (
                      <tr
                        key={plan.planId}
                        className={
                          plan.isCheapest
                            ? 'bg-emerald-50/50 dark:bg-emerald-950/20'
                            : plan.isSelected
                              ? 'bg-teal-50/40 dark:bg-teal-950/15'
                              : ''
                        }
                      >
                        <td className="py-2.5 pr-3">
                          <div className="flex flex-wrap items-center gap-1.5 font-semibold text-gray-900 dark:text-gray-100">
                            <span>{ui.plans[plan.planId].title}</span>
                            {plan.isCheapest && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 font-medium">
                                <CheckCircle2 className="w-3 h-3" />
                                {ui.cheapestBadge}
                              </span>
                            )}
                            {plan.isSelected && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-teal-100 dark:bg-teal-900/50 text-teal-700 dark:text-teal-300 font-medium">
                                {ui.selectedBadge}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums">
                          {ui.yuanUnit}{formatMoney(plan.annualPremium)}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums">
                          {ui.yuanUnit}{formatMoney(plan.deductible)}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums">
                          {plan.payoutRatioPct}%
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums text-emerald-600 dark:text-emerald-400">
                          {ui.yuanUnit}{formatMoney(plan.reimbursementAmount)}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums">
                          {ui.yuanUnit}{formatMoney(plan.incidentalOutOfPocket)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold tabular-nums text-gray-900 dark:text-gray-100">
                          {ui.yuanUnit}{formatMoney(plan.totalAnnualNetCost)}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums">
                          {plan.planId === 'none' ? (
                            <span className="text-gray-400">{ui.baselineTag}</span>
                          ) : plan.netSavingsVsSelfPay >= 0 ? (
                            <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                              {ui.savesTag(`${ui.yuanUnit}${formatMoney(plan.netSavingsVsSelfPay)}`)}
                            </span>
                          ) : (
                            <span className="text-rose-600 dark:text-rose-400 font-medium">
                              {ui.costsMoreTag(`${ui.yuanUnit}${formatMoney(-plan.netSavingsVsSelfPay)}`)}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 pl-3 text-right tabular-nums">
                          {plan.planId === 'none'
                            ? '—'
                            : plan.breakevenIncidentalCost === null
                              ? ui.unreachableLabel
                              : `${ui.yuanUnit}${formatMoney(plan.breakevenIncidentalCost)}`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Breakeven Crossover SVG Curve */}
            {curveSvg && (
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Activity className="w-4 h-4 text-teal-500" />
                      <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {ui.curveTitle}
                      </h2>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      {ui.curveSubtitle}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[11px]">
                    <span className="flex items-center gap-1.5 text-gray-600 dark:text-gray-300">
                      <span className="w-3 h-0.5 bg-slate-500 inline-block" />
                      {ui.plans.none.title}
                    </span>
                    <span className="flex items-center gap-1.5 text-gray-600 dark:text-gray-300">
                      <span className="w-3 h-0.5 bg-teal-500 inline-block" />
                      {ui.plans.basic.title}
                    </span>
                    <span className="flex items-center gap-1.5 text-gray-600 dark:text-gray-300">
                      <span className="w-3 h-0.5 bg-indigo-500 inline-block" />
                      {ui.plans.comprehensive.title}
                    </span>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <svg
                    viewBox={`0 0 ${curveSvg.width} ${curveSvg.height}`}
                    className="w-full min-w-[480px] max-h-64"
                    role="img"
                    aria-label={ui.curveTitle}
                  >
                    {/* Horizontal grid lines */}
                    {[0, 0.25, 0.5, 0.75, 1].map(ratio => {
                      const val = curveSvg.minY + (curveSvg.maxY - curveSvg.minY) * ratio
                      const y = curveSvg.mapY(val)
                      return (
                        <g key={ratio}>
                          <line
                            x1={curveSvg.padL}
                            y1={y}
                            x2={curveSvg.width - curveSvg.padR}
                            y2={y}
                            stroke="currentColor"
                            className="text-gray-200 dark:text-gray-800"
                            strokeDasharray="3 3"
                          />
                          <text
                            x={curveSvg.padL - 6}
                            y={y + 3}
                            textAnchor="end"
                            className="fill-gray-400 text-[10px]"
                          >
                            {formatCompactMoney(val)}
                          </text>
                        </g>
                      )
                    })}

                    {/* Current incidental marker */}
                    <line
                      x1={curveSvg.currentSvgX}
                      y1={curveSvg.padT}
                      x2={curveSvg.currentSvgX}
                      y2={curveSvg.height - curveSvg.padB}
                      stroke="#f59e0b"
                      strokeWidth="1.5"
                      strokeDasharray="4 3"
                    />
                    <text
                      x={Math.min(curveSvg.width - 54, curveSvg.currentSvgX + 4)}
                      y={curveSvg.padT + 11}
                      className="fill-amber-600 dark:fill-amber-400 text-[10px] font-medium"
                    >
                      {ui.curveCurrentMarker}: {formatCompactMoney(result.incidentalAnnual)}
                    </text>

                    {/* Lines */}
                    <polyline
                      fill="none"
                      stroke="#64748b"
                      strokeWidth="2.2"
                      points={curveSvg.nonePoints}
                    />
                    <polyline
                      fill="none"
                      stroke="#14b8a6"
                      strokeWidth="2.2"
                      points={curveSvg.basicPoints}
                    />
                    <polyline
                      fill="none"
                      stroke="#6366f1"
                      strokeWidth="2.2"
                      points={curveSvg.compPoints}
                    />

                    {/* X-axis ticks */}
                    {[0, 0.25, 0.5, 0.75, 1].map(ratio => {
                      const xVal = curveSvg.maxX * ratio
                      const xPos = curveSvg.mapX(xVal)
                      return (
                        <text
                          key={ratio}
                          x={xPos}
                          y={curveSvg.height - 14}
                          textAnchor="middle"
                          className="fill-gray-400 text-[10px]"
                        >
                          {formatCompactMoney(xVal)}
                        </text>
                      )
                    })}
                    <text
                      x={curveSvg.padL + curveSvg.plotW / 2}
                      y={curveSvg.height - 2}
                      textAnchor="middle"
                      className="fill-gray-500 text-[10px]"
                    >
                      {ui.curveXAxis}
                    </text>
                  </svg>
                </div>
              </div>
            )}

            {/* Senior Pet 3-Year Medical Cost Growth Curve */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-teal-500" />
                    <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {ui.projectionTitle}
                    </h2>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.projectionSubtitle(result.seniorGrowthRatePct, result.ageStage === 'senior')}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[11px]">
                  <span className="flex items-center gap-1.5 text-gray-600 dark:text-gray-300">
                    <span className="w-2.5 h-2.5 rounded-sm bg-slate-400 inline-block" />
                    {ui.chartSelfPayLegend}
                  </span>
                  <span className="flex items-center gap-1.5 text-gray-600 dark:text-gray-300">
                    <span className="w-2.5 h-2.5 rounded-sm bg-teal-500 inline-block" />
                    {ui.chartSelectedLegend}
                  </span>
                  <span className="flex items-center gap-1.5 text-gray-600 dark:text-gray-300">
                    <span className="w-2.5 h-2.5 rounded-sm bg-indigo-500 inline-block" />
                    {ui.chartCompLegend}
                  </span>
                </div>
              </div>

              {/* Bar growth chart */}
              {(() => {
                const maxVal = Math.max(
                  1,
                  ...result.threeYearProjection.flatMap(p => [
                    p.selfPayRecurringNet,
                    p.selectedRecurringNet,
                    p.comprehensiveRecurringNet,
                  ])
                )
                return (
                  <div className="grid grid-cols-3 gap-4 pt-2">
                    {result.threeYearProjection.map(pt => {
                      const selfH = Math.max(6, (pt.selfPayRecurringNet / maxVal) * 110)
                      const selH = Math.max(6, (pt.selectedRecurringNet / maxVal) * 110)
                      const compH = Math.max(6, (pt.comprehensiveRecurringNet / maxVal) * 110)
                      return (
                        <div
                          key={pt.year}
                          className="p-3 rounded-lg bg-gray-50/70 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800 flex flex-col items-center"
                        >
                          <div className="h-32 flex items-end gap-2.5">
                            <div className="flex flex-col items-center gap-1">
                              <span className="text-[10px] text-gray-500 tabular-nums">
                                {formatCompactMoney(pt.selfPayRecurringNet)}
                              </span>
                              <div
                                className="w-6 rounded-t bg-slate-400 dark:bg-slate-500"
                                style={{ height: `${selfH}px` }}
                              />
                            </div>
                            <div className="flex flex-col items-center gap-1">
                              <span className="text-[10px] text-teal-600 dark:text-teal-400 font-medium tabular-nums">
                                {formatCompactMoney(pt.selectedRecurringNet)}
                              </span>
                              <div
                                className="w-6 rounded-t bg-teal-500"
                                style={{ height: `${selH}px` }}
                              />
                            </div>
                            <div className="flex flex-col items-center gap-1">
                              <span className="text-[10px] text-indigo-600 dark:text-indigo-400 tabular-nums">
                                {formatCompactMoney(pt.comprehensiveRecurringNet)}
                              </span>
                              <div
                                className="w-6 rounded-t bg-indigo-500"
                                style={{ height: `${compH}px` }}
                              />
                            </div>
                          </div>
                          <div className="text-xs font-semibold text-gray-800 dark:text-gray-200 mt-2">
                            {ui.yearLabel(pt.year)} ({pt.growthFactor.toFixed(2)}×)
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )
              })()}

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-3 text-left font-medium">{ui.colYear}</th>
                      <th className="py-2 px-3 text-right font-medium">{ui.colFactor}</th>
                      <th className="py-2 px-3 text-right font-medium">{ui.colProjRoutine}</th>
                      <th className="py-2 px-3 text-right font-medium">{ui.colProjIncidental}</th>
                      <th className="py-2 px-3 text-right font-medium">{ui.colProjOneTime}</th>
                      <th className="py-2 px-3 text-right font-medium">{ui.colProjRecurringGross}</th>
                      <th className="py-2 px-3 text-right font-medium">{ui.colProjSelectedNet}</th>
                      <th className="py-2 px-3 text-right font-medium">{ui.colProjCompNet}</th>
                      <th className="py-2 pl-3 text-right font-medium">{ui.colProjDelta}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {result.threeYearProjection.map(pt => (
                      <tr key={pt.year}>
                        <td className="py-2.5 pr-3 font-semibold text-gray-900 dark:text-gray-100">
                          {ui.yearLabel(pt.year)}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums">
                          {pt.growthFactor.toFixed(2)}×
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums">
                          {ui.yuanUnit}{formatMoney(pt.routineCost)}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums">
                          {ui.yuanUnit}{formatMoney(pt.incidentalCost)}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums">
                          {ui.yuanUnit}{formatMoney(pt.oneTimeCost)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                          {ui.yuanUnit}{formatMoney(pt.recurringGross)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-semibold text-teal-600 dark:text-teal-400 tabular-nums">
                          {ui.yuanUnit}{formatMoney(pt.selectedRecurringNet)}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular-nums text-indigo-600 dark:text-indigo-400">
                          {ui.yuanUnit}{formatMoney(pt.comprehensiveRecurringNet)}
                        </td>
                        <td className="py-2.5 pl-3 text-right tabular-nums text-amber-600 dark:text-amber-400">
                          +{ui.yuanUnit}{formatMoney(pt.deltaRecurringFromYear1)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="p-3 rounded-lg bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 text-xs text-amber-800 dark:text-amber-200">
                {result.ageStage === 'senior' ? ui.seniorHighlightNote : ui.nonSeniorNote}
              </div>
            </div>
          </>
        )}

        {/* Disclaimer & Related Links */}
        <div className="bg-gray-50 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-2.5">
          <div className="flex items-start gap-2 text-xs text-gray-600 dark:text-gray-400">
            <Info className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-gray-800 dark:text-gray-200">
                {ui.disclaimerTitle}：
              </span>
              {ui.disclaimerBody}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs pt-1">
            <span className="text-gray-500 dark:text-gray-400">{ui.relatedToolsLabel}</span>
            <Link
              to="/misc/pet-cost-calculator"
              className="inline-flex items-center gap-1 text-teal-600 dark:text-teal-400 hover:underline font-medium"
            >
              {ui.petCostLink}
              <ArrowRight className="w-3 h-3" />
            </Link>
            <Link
              to="/misc/insurance-budget-planner"
              className="inline-flex items-center gap-1 text-teal-600 dark:text-teal-400 hover:underline font-medium"
            >
              {ui.insuranceBudgetLink}
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
