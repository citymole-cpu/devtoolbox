import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  ADDON_ORDER,
  AGE_GROUP_ORDER,
  HEALTH_CHECKUP_PRESETS,
  INSTITUTION_MULTIPLIER,
  INSTITUTION_TYPE_ORDER,
  MAX_INFLATION_RATE_PCT,
  MAX_MEMBERS,
  MIN_MEMBERS,
  PACKAGE_COVERAGE_COUNT,
  PACKAGE_TIER_ORDER,
  getAddonReferencePriceStrings,
  getPackageReferencePrice,
  parseAndCalculateAnnualHealthCheckup,
  type AddonId,
  type AgeGroupId,
  type HealthCheckupPreset,
  type HealthCheckupRawInput,
  type InstitutionTypeId,
  type PackageTierId,
  type PlannerErrorCode,
  type ThreeYearProjectionPoint,
} from '../../lib/annualHealthCheckupCostPlanner'
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  HeartPulse,
  Info,
  Percent,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  TrendingUp,
  Users,
} from 'lucide-react'

const DEFAULT_PRESET = HEALTH_CHECKUP_PRESETS[0]

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

interface UiCopy {
  presetsTitle: string
  presetLabels: Record<HealthCheckupPreset['id'], { title: string; subtitle: string }>
  resetBtn: string
  applyRefPricesBtn: string
  copyReport: string
  familySectionTitle: string
  memberCountLabel: string
  memberUnit: string
  memberLabel: (idx: number) => string
  ageGroups: Record<AgeGroupId, { title: string; range: string; focusItems: string[] }>
  institutionTitle: string
  institutions: Record<InstitutionTypeId, { title: string; desc: string; badge: string }>
  packageTierTitle: string
  packageTiers: Record<
    PackageTierId,
    { title: string; desc: string; suitableFor: string; highlights: string }
  >
  itemsUnit: string
  addonsSectionTitle: string
  addonsSectionHint: string
  addons: Record<AddonId, { title: string; desc: string }>
  addonUnitPriceLabel: string
  addonCountLabel: string
  personUnit: string
  insuranceSectionTitle: string
  reimbursementLabel: string
  reimbursementHint: string
  inflationLabel: string
  inflationHint: string
  kpiNetTitle: string
  kpiNetSub: (gross: string, reimb: string) => string
  kpiPerMemberTitle: string
  kpiPerMemberSub: (grossPerMember: string, count: number) => string
  kpiPackageAddonsTitle: string
  kpiPackageAddonsSub: (pkg: string, addons: string) => string
  kpiThreeYearTitle: string
  kpiThreeYearSub: (ratePct: number, year3Net: string) => string
  formulaBanner: (pkg: string, addons: string, reimb: string, net: string) => string
  memberBreakdownTitle: string
  colMember: string
  colAgeGroup: string
  colPackageFee: string
  colAddonsFee: string
  colGrossFee: string
  colReimb: string
  colNetFee: string
  tierComparisonTitle: string
  tierComparisonSubtitle: string
  colTier: string
  colCoverage: string
  colTierPackage: string
  colTierNet: string
  colTierPerMember: string
  colTierDiff: string
  colSuitableFor: string
  currentBadge: string
  recommendationsTitle: string
  recommendationsSubtitle: string
  membersInGroupLabel: (indices: number[]) => string
  suggestedAddonsLabel: string
  suggestedChecksLabel: string
  selectedTag: string
  considerTag: string
  noExtraAddonTag: string
  projectionTitle: string
  projectionSubtitle: string
  yearLabel: (year: 1 | 2 | 3) => string
  yearCurrentBadge: string
  colYear: string
  colFactor: string
  colProjGross: string
  colProjReimb: string
  colProjNet: string
  colProjPerMember: string
  colProjDelta: string
  chartNetLegend: string
  chartGrossLegend: string
  disclaimerTitle: string
  disclaimerBody: string
  relatedToolsLabel: string
  insuranceLink: string
  elderlyLink: string
  healthLink: string
  errors: Record<PlannerErrorCode, string>
  reportTitle: string
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    presetsTitle: '常见家庭体检方案预设',
    presetLabels: {
      family_of_three: { title: '三口之家·标准方案', subtitle: '2中年+1儿童 · 公立医院 · 25%报销' },
      parents_comprehensive: { title: '父母养老·全面筛查', subtitle: '2老年 · 肿瘤/心脑/胃肠镜 · 40%报销' },
      single_young_adult: { title: '单人青年·基础高效', subtitle: '1青年 · 体检中心 · 20%报销' },
      premium_whole_family: { title: '四口高端·私立尊享', subtitle: '4人全加项 · 高端私立 · 50%报销' },
    },
    resetBtn: '恢复默认',
    applyRefPricesBtn: '恢复机构参考加项价',
    copyReport: '复制规划明细',
    familySectionTitle: '家庭成员结构与年龄段（1–6 人）',
    memberCountLabel: '体检成员人数（1–6）',
    memberUnit: '人',
    memberLabel: idx => `成员 ${idx}`,
    ageGroups: {
      child: {
        title: '儿童',
        range: '0–17 岁',
        focusItems: ['视力与屈光发育筛查', '脊柱侧弯与体态评估', '口腔防龋检查', '血常规与微量元素/生长曲线评估'],
      },
      young_adult: {
        title: '青年',
        range: '18–35 岁',
        focusItems: ['肝肾功能与空腹血糖', '甲状腺功能与甲状腺彩超', '幽门螺杆菌呼气试验', '女性乳腺/妇科或男性泌尿常规筛查'],
      },
      middle_aged: {
        title: '中年',
        range: '36–59 岁',
        focusItems: ['肿瘤早筛（肺部低剂量CT/肿瘤标志物）', '心脑血管指标（血脂四项/颈动脉超声）', '无痛胃肠镜（40岁后建议每3–5年一次）', '糖化血红蛋白与腹部脏器彩超'],
      },
      elderly: {
        title: '老年',
        range: '60 岁+',
        focusItems: ['心脑血管专项（颈动脉超声/心脏彩超/动态心电）', '肿瘤早筛（胸部低剂量CT+消化/常见肿瘤标志物）', '胃肠镜评估与便潜血筛查', '骨密度检测、眼底检查与肾功能/血糖监测'],
      },
    },
    institutionTitle: '体检机构类型',
    institutions: {
      public_hospital: {
        title: '公立医院体检部',
        desc: '三甲医院基准价格，检后专科挂号复诊衔接最顺畅',
        badge: '1.0x 基准',
      },
      checkup_center: {
        title: '专业体检中心',
        desc: '流程高效、团检/家庭套餐折扣较多，性价比突出',
        badge: '0.85x 参考',
      },
      private_clinic: {
        title: '高端私立/国际诊所',
        desc: '预约制一对一深度问诊、环境舒适、隐私与服务体验佳',
        badge: '1.85x 参考',
      },
    },
    packageTierTitle: '基础体检套餐档位',
    packageTiers: {
      basic: {
        title: '基础套餐',
        desc: '常规体格+血尿常规+肝肾功能+心电图/胸片',
        suitableFor: '儿童、健康青年年度例行入职/基础排查',
        highlights: '常规内外科、血尿常规、肝肾脂糖、心电图',
      },
      standard: {
        title: '标准套餐',
        desc: '含腹部/甲状腺彩超、幽门螺杆菌及基础肿瘤标志物',
        suitableFor: '25–45岁上班族及一般家庭常规年度体检',
        highlights: '含多部位彩超、呼气试验与常见肿瘤标志物',
      },
      comprehensive: {
        title: '全面套餐',
        desc: '加配心脏彩超、颈动脉超声、胸部CT与深度生化全套',
        suitableFor: '35岁以上中年骨干、慢病风险及亚健康人群',
        highlights: '含胸部CT、颈动脉/心脏彩超及深度代谢筛查',
      },
      premium: {
        title: '高端套餐',
        desc: '覆盖核磁共振(MRI)、全身血管/骨密度评估及专属报告解读',
        suitableFor: '高净值家庭、老年人深度精查或高风险家族史人群',
        highlights: '含头部/脊柱MRI、深度影像学与专家一对一解读',
      },
    },
    itemsUnit: '项',
    addonsSectionTitle: '可选单项加项（按人单价 × 适用人数叠加）',
    addonsSectionHint: '切换机构类型时会自动按机构倍率更新加项参考价，也可直接填写实际医院/体检中心报价',
    addons: {
      cancerScreening: {
        title: '肿瘤筛查',
        desc: '低剂量螺旋CT + 多项肿瘤标志物 + 乳腺/甲状腺/前列腺专项',
      },
      cardiovascular: {
        title: '心脑血管专项',
        desc: '颈动脉彩超 + 心脏彩超 + 同型半胱氨酸/动态心电评估',
      },
      gastrointestinal: {
        title: '无痛胃肠镜',
        desc: '无痛胃镜 + 结肠镜检查（含麻醉评估与基础病理取材）',
      },
      geneticTesting: {
        title: '基因检测',
        desc: '常见遗传肿瘤/心脑血管易感基因及用药安全基因筛查',
      },
    },
    addonUnitPriceLabel: '单人加项价（元）',
    addonCountLabel: '适用人数',
    personUnit: '人',
    insuranceSectionTitle: '报销抵扣与未来 3 年涨幅设置',
    reimbursementLabel: '医保 / 商保报销比例（%）',
    reimbursementHint: '可按医保个人账户、单位体检报销或商业医疗险赔付比例综合填写（0–100%）',
    inflationLabel: '未来 3 年年均费用涨幅（%）',
    inflationHint: '用于测算未来 3 年体检费用通胀趋势（首年等于当年费用，第 2/3 年按复利递增）',
    kpiNetTitle: '全家年度净自付总费用',
    kpiNetSub: (gross, reimb) => `报销前 ${gross} · 已抵扣 ${reimb}`,
    kpiPerMemberTitle: '每人均摊净费用',
    kpiPerMemberSub: (grossPerMember, count) => `报销前人均 ${grossPerMember} · 共 ${count} 人`,
    kpiPackageAddonsTitle: '套餐 vs 加项构成',
    kpiPackageAddonsSub: (pkg, addons) => `套餐 ${pkg} / 加项 ${addons}`,
    kpiThreeYearTitle: '未来 3 年累计净预算',
    kpiThreeYearSub: (ratePct, year3Net) => `年均涨幅 ${ratePct}% · 第3年净支出 ${year3Net}`,
    formulaBanner: (pkg, addons, reimb, net) =>
      `明细核对：基础套餐 ${pkg} 元 + 单项加项 ${addons} 元 − 医保/商保报销 ${reimb} 元 = 全家当年净自付 ${net} 元`,
    memberBreakdownTitle: '家庭成员逐人费用明细',
    colMember: '成员',
    colAgeGroup: '年龄段',
    colPackageFee: '套餐费',
    colAddonsFee: '加项分摊',
    colGrossFee: '报销前合计',
    colReimb: '报销抵扣',
    colNetFee: '个人净自付',
    tierComparisonTitle: '四档体检套餐横向对比（含当前加项与报销）',
    tierComparisonSubtitle: '基于当前家庭人数、年龄结构、机构类型、已选加项与报销比例，对比各档位费用与覆盖项目数',
    colTier: '套餐档位',
    colCoverage: '覆盖项目数',
    colTierPackage: '套餐小计',
    colTierNet: '全家净自付',
    colTierPerMember: '每人均摊',
    colTierDiff: '较当前差额',
    colSuitableFor: '适合人群提示',
    currentBadge: '当前选择',
    recommendationsTitle: '按家庭成员年龄段的建议加项清单',
    recommendationsSubtitle: '根据当前勾选的成员年龄段自动生成重点检查方向，可对照上方加项勾选补齐',
    membersInGroupLabel: indices => `适用成员：${indices.map(i => `#${i}`).join('、')}`,
    suggestedAddonsLabel: '建议重点加项：',
    suggestedChecksLabel: '常规重点检查：',
    selectedTag: '已选',
    considerTag: '建议考虑',
    noExtraAddonTag: '以儿童常规儿保/基础筛查为主，一般无需成人高阶侵入性加项',
    projectionTitle: '未来 3 年家庭体检费用预估',
    projectionSubtitle: '首年等于当年预算，第 2 年与第 3 年按设定年均医疗通胀率复利递增',
    yearLabel: year => (year === 1 ? '第 1 年（当年）' : `第 ${year} 年`),
    yearCurrentBadge: '当年基准',
    colYear: '年份',
    colFactor: '通胀系数',
    colProjGross: '报销前总额',
    colProjReimb: '报销抵扣',
    colProjNet: '净自付总额',
    colProjPerMember: '人均净自付',
    colProjDelta: '较当年增额',
    chartNetLegend: '净自付总额',
    chartGrossLegend: '报销前总额',
    disclaimerTitle: '重要提示与免责声明',
    disclaimerBody:
      '体检项目定价受城市等级、医院级别、检查设备与试剂品牌差异影响较大，本工具内置单价与覆盖项目数均为参考估算值，结果仅供家庭年度预算规划参考，不能替代执业医师的临床诊疗建议或个体化体检方案。',
    relatedToolsLabel: '相关家庭健康与理财工具：',
    insuranceLink: '家庭保险预算规划',
    elderlyLink: '赡养老人成本规划',
    healthLink: '健康指数与基础代谢',
    errors: {
      INVALID_MEMBER_COUNT: `家庭成员人数须为 ${MIN_MEMBERS}–${MAX_MEMBERS} 的整数`,
      INVALID_AGE_GROUPS: '请为每一位家庭成员选择年龄段',
      INVALID_ADDON_PRICE: '加项单价须为非负数字',
      INVALID_ADDON_COUNT: '加项适用人数须为 1 至家庭总人数之间的整数',
      INVALID_REIMBURSEMENT_RATE: '报销比例须在 0%–100% 之间',
      INVALID_INFLATION_RATE: `年均涨幅须在 0%–${MAX_INFLATION_RATE_PCT}% 之间`,
      OUT_OF_RANGE: '输入金额超出合理上限',
    },
    reportTitle: '家庭年度体检费用规划报告',
  },
  'en-US': {
    presetsTitle: 'Common Family Checkup Presets',
    presetLabels: {
      family_of_three: { title: 'Family of 3 · Standard', subtitle: '2 Middle-aged + 1 Child · Public · 25% Reimb' },
      parents_comprehensive: { title: 'Senior Parents · Comprehensive', subtitle: '2 Elderly · Cancer/Cardio/GI · 40% Reimb' },
      single_young_adult: { title: 'Single Young Adult · Basic', subtitle: '1 Young Adult · Center · 20% Reimb' },
      premium_whole_family: { title: 'Family of 4 · Private Premium', subtitle: '4 Members · All Add-ons · 50% Reimb' },
    },
    resetBtn: 'Reset Default',
    applyRefPricesBtn: 'Restore Institution Ref Prices',
    copyReport: 'Copy Summary',
    familySectionTitle: 'Family Size & Member Age Groups (1–6)',
    memberCountLabel: 'Number of Members (1–6)',
    memberUnit: 'members',
    memberLabel: idx => `Member ${idx}`,
    ageGroups: {
      child: {
        title: 'Child',
        range: '0–17 yrs',
        focusItems: ['Vision & refraction screening', 'Spine / posture check', 'Dental caries prevention', 'CBC & growth development review'],
      },
      young_adult: {
        title: 'Young Adult',
        range: '18–35 yrs',
        focusItems: ['Liver/kidney panel & fasting glucose', 'Thyroid function & ultrasound', 'H. pylori breath test', 'Basic breast/gynecology or urology exam'],
      },
      middle_aged: {
        title: 'Middle-aged',
        range: '36–59 yrs',
        focusItems: ['Early cancer screening (low-dose chest CT & markers)', 'Cardiovascular panel (lipids + carotid ultrasound)', 'Sedated gastroscopy & colonoscopy (every 3–5 yrs after 40)', 'HbA1c & abdominal ultrasound'],
      },
      elderly: {
        title: 'Elderly',
        range: '60+ yrs',
        focusItems: ['Cardiovascular focus (carotid & cardiac ultrasound, ECG)', 'Cancer screening (low-dose chest CT & tumor markers)', 'GI endoscopy & fecal occult blood screening', 'Bone density, fundus exam & renal/glucose monitoring'],
      },
    },
    institutionTitle: 'Institution Type',
    institutions: {
      public_hospital: {
        title: 'Public Hospital Center',
        desc: 'Benchmark pricing with seamless specialist follow-up referrals',
        badge: '1.0x Base',
      },
      checkup_center: {
        title: 'Dedicated Checkup Center',
        desc: 'Streamlined workflow and competitive family package discounts',
        badge: '0.85x Ref',
      },
      private_clinic: {
        title: 'Premium Private Clinic',
        desc: '1-on-1 physician consultation, private suites, and concierge care',
        badge: '1.85x Ref',
      },
    },
    packageTierTitle: 'Checkup Package Tier',
    packageTiers: {
      basic: {
        title: 'Basic',
        desc: 'Physical exam, CBC/urinalysis, liver/kidney panel, ECG & chest X-ray',
        suitableFor: 'Children & healthy young adults for routine annual screening',
        highlights: 'Physical exam, CBC/urinalysis, basic metabolic & ECG',
      },
      standard: {
        title: 'Standard',
        desc: 'Adds abdominal/thyroid ultrasound, H. pylori & core tumor markers',
        suitableFor: 'Adults aged 25–45 and regular annual family checkups',
        highlights: 'Multi-organ ultrasound, H. pylori & core tumor markers',
      },
      comprehensive: {
        title: 'Comprehensive',
        desc: 'Adds cardiac/carotid ultrasound, chest CT & extended metabolic labs',
        suitableFor: 'Middle-aged adults (35+) & higher chronic-risk profiles',
        highlights: 'Chest CT, cardiac/carotid ultrasound & deep metabolic labs',
      },
      premium: {
        title: 'Premium',
        desc: 'Includes MRI, vascular/bone density evaluation & 1-on-1 MD review',
        suitableFor: 'Senior parents, high-risk family history, or executive checkups',
        highlights: 'Brain/spine MRI, advanced imaging & specialist consultation',
      },
    },
    itemsUnit: 'items',
    addonsSectionTitle: 'Optional Individual Add-ons (Unit Price × Applied Members)',
    addonsSectionHint: 'Reference add-on prices update automatically when switching institution type; edit freely to match quotes',
    addons: {
      cancerScreening: {
        title: 'Cancer Screening',
        desc: 'Low-dose chest CT + tumor marker panel + breast/thyroid/prostate screen',
      },
      cardiovascular: {
        title: 'Cardiovascular Panel',
        desc: 'Carotid & cardiac ultrasound + homocysteine / Holter assessment',
      },
      gastrointestinal: {
        title: 'GI Endoscopy',
        desc: 'Sedated gastroscopy & colonoscopy (including anesthesia evaluation)',
      },
      geneticTesting: {
        title: 'Genetic Testing',
        desc: 'Hereditary cancer/cardiac risk & pharmacogenomics screening',
      },
    },
    addonUnitPriceLabel: 'Unit Price / Person',
    addonCountLabel: 'Applied',
    personUnit: 'pax',
    insuranceSectionTitle: 'Insurance Reimbursement & 3-Year Inflation',
    reimbursementLabel: 'Medical / Commercial Insurance Rate (%)',
    reimbursementHint: 'Combined coverage from medical account, employer benefit, or commercial policy (0–100%)',
    inflationLabel: 'Annual Checkup Cost Inflation (%)',
    inflationHint: 'Projects next 3 years (Year 1 equals current year; Years 2–3 compound annually)',
    kpiNetTitle: 'Family Annual Net Out-of-Pocket',
    kpiNetSub: (gross, reimb) => `Gross ${gross} · Reimbursed ${reimb}`,
    kpiPerMemberTitle: 'Net Cost per Member',
    kpiPerMemberSub: (grossPerMember, count) => `Gross/person ${grossPerMember} · ${count} pax`,
    kpiPackageAddonsTitle: 'Packages vs Add-ons',
    kpiPackageAddonsSub: (pkg, addons) => `Packages ${pkg} / Add-ons ${addons}`,
    kpiThreeYearTitle: '3-Year Cumulative Net Budget',
    kpiThreeYearSub: (ratePct, year3Net) => `${ratePct}%/yr · Year 3 Net ${year3Net}`,
    formulaBanner: (pkg, addons, reimb, net) =>
      `Breakdown Check: Packages ${pkg} + Add-ons ${addons} − Insurance ${reimb} = Net Annual Cost ${net}`,
    memberBreakdownTitle: 'Per-Member Annual Cost Breakdown',
    colMember: 'Member',
    colAgeGroup: 'Age Group',
    colPackageFee: 'Package',
    colAddonsFee: 'Add-ons',
    colGrossFee: 'Gross Total',
    colReimb: 'Reimbursement',
    colNetFee: 'Net Cost',
    tierComparisonTitle: 'Checkup Package Tier Comparison (With Add-ons & Insurance)',
    tierComparisonSubtitle: 'Compare total net cost, covered items, and suitable audience across all package tiers',
    colTier: 'Package Tier',
    colCoverage: 'Covered Items',
    colTierPackage: 'Package Subtotal',
    colTierNet: 'Family Net Cost',
    colTierPerMember: 'Per Member',
    colTierDiff: 'Diff vs Current',
    colSuitableFor: 'Recommended For',
    currentBadge: 'Selected',
    recommendationsTitle: 'Age-Specific Recommended Checkup & Add-on List',
    recommendationsSubtitle: 'Tailored focus areas based on the age groups selected in your family',
    membersInGroupLabel: indices => `Members: ${indices.map(i => `#${i}`).join(', ')}`,
    suggestedAddonsLabel: 'Recommended Add-ons:',
    suggestedChecksLabel: 'Core Age Priorities:',
    selectedTag: 'Selected',
    considerTag: 'Recommended',
    noExtraAddonTag: 'Focus on pediatric growth, vision & dental checks; adult add-ons are usually unnecessary',
    projectionTitle: '3-Year Annual Checkup Cost Projection',
    projectionSubtitle: 'Year 1 matches current annual total; Years 2 and 3 compound by the inflation rate',
    yearLabel: year => (year === 1 ? 'Year 1 (Current)' : `Year ${year}`),
    yearCurrentBadge: 'Current Year',
    colYear: 'Year',
    colFactor: 'Factor',
    colProjGross: 'Gross Total',
    colProjReimb: 'Reimbursement',
    colProjNet: 'Net Total',
    colProjPerMember: 'Per Member Net',
    colProjDelta: 'vs Year 1',
    chartNetLegend: 'Net Out-of-Pocket',
    chartGrossLegend: 'Gross Total',
    disclaimerTitle: 'Important Notice & Disclaimer',
    disclaimerBody:
      'Health checkup prices vary significantly by city, hospital grade, and testing equipment. Reference prices and item counts are for family budgeting only and cannot replace professional medical advice or personalized physician recommendations.',
    relatedToolsLabel: 'Related Family Health & Finance Tools:',
    insuranceLink: 'Insurance Budget Planner',
    elderlyLink: 'Elderly Care Cost Planner',
    healthLink: 'BMI & BMR Calculator',
    errors: {
      INVALID_MEMBER_COUNT: `Member count must be an integer between ${MIN_MEMBERS} and ${MAX_MEMBERS}`,
      INVALID_AGE_GROUPS: 'Please select an age group for every family member',
      INVALID_ADDON_PRICE: 'Add-on unit price must be a non-negative number',
      INVALID_ADDON_COUNT: 'Add-on count must be an integer from 1 to member count',
      INVALID_REIMBURSEMENT_RATE: 'Reimbursement rate must be between 0% and 100%',
      INVALID_INFLATION_RATE: `Annual inflation rate must be between 0% and ${MAX_INFLATION_RATE_PCT}%`,
      OUT_OF_RANGE: 'Input amount exceeds maximum allowed range',
    },
    reportTitle: 'Family Annual Health Checkup Cost Plan',
  },
  'ja-JP': {
    presetsTitle: '家族健康診断プリセット',
    presetLabels: {
      family_of_three: { title: '3人家族・標準プラン', subtitle: '中年2名+子ども1名 · 公立 · 25%補助' },
      parents_comprehensive: { title: 'シニア両親・総合精査', subtitle: '高齢2名 · がん/心血管/内視鏡 · 40%補助' },
      single_young_adult: { title: '単身若年・基本プラン', subtitle: '若年1名 · 健診センター · 20%補助' },
      premium_whole_family: { title: '4人家族・プレミアム', subtitle: '4名全オプション · 高級私立 · 50%補助' },
    },
    resetBtn: '初期値に戻す',
    applyRefPricesBtn: '機関別基準価格を適用',
    copyReport: '試算結果をコピー',
    familySectionTitle: '家族人数と各メンバーの年齢層（1–6名）',
    memberCountLabel: '受診人数（1–6名）',
    memberUnit: '名',
    memberLabel: idx => `メンバー ${idx}`,
    ageGroups: {
      child: {
        title: '子ども',
        range: '0–17歳',
        focusItems: ['視力・屈折検査', '側弯症・姿勢チェック', '歯科・虫歯予防チェック', '発育曲線と一般血液評価'],
      },
      young_adult: {
        title: '若年',
        range: '18–35歳',
        focusItems: ['肝腎機能・空腹時血糖', '甲状腺機能・甲状腺エコー', 'ピロリ菌呼気検査', '乳腺・婦人科または泌尿器スクリーニング'],
      },
      middle_aged: {
        title: '中年',
        range: '36–59歳',
        focusItems: ['がん早期発見（低線量胸部CT・腫瘍マーカー）', '心血管リスク（脂質・頸動脈エコー）', '鎮静胃カメラ・大腸カメラ（40歳以降定期推奨）', 'HbA1c・腹部超音波検査'],
      },
      elderly: {
        title: '高齢',
        range: '60歳以上',
        focusItems: ['脳心血管オプション（頸動脈・心エコー・心電図）', 'がんスクリーニング（低線量CT・腫瘍マーカー）', '胃腸内視鏡・便潜血検査', '骨密度・眼底検査・腎機能/血糖管理'],
      },
    },
    institutionTitle: '健診機関タイプ',
    institutions: {
      public_hospital: {
        title: '公立病院健診センター',
        desc: '基準価格帯。精密検査や専門外来への紹介連携がスムーズ',
        badge: '1.0x 基準',
      },
      checkup_center: {
        title: '専門健診センター',
        desc: '効率的な動線と家族・団体割引により高いコストパフォーマンス',
        badge: '0.85x 目安',
      },
      private_clinic: {
        title: '高級私立クリニック',
        desc: '完全予約制の個別医師面談、プライバシー配慮と充実した接遇',
        badge: '1.85x 目安',
      },
    },
    packageTierTitle: '基本健診コースランク',
    packageTiers: {
      basic: {
        title: '基本コース',
        desc: '身体計測・血液尿検査・肝腎機能・心電図・胸部X線',
        suitableFor: '子どもや健康な若年層の定期チェックに最適',
        highlights: '一般診察、血液・尿、基本生化学、心電図',
      },
      standard: {
        title: '標準コース',
        desc: '腹部/甲状腺エコー、ピロリ菌、基本腫瘍マーカーを追加',
        suitableFor: '25〜45歳の働く世代や標準的な家族健診向け',
        highlights: '各種エコー、ピロリ菌検査、主要腫瘍マーカー',
      },
      comprehensive: {
        title: '総合コース',
        desc: '心エコー・頸動脈エコー・胸部CT・詳細生化学検査を網羅',
        suitableFor: '35歳以上の中年期、生活習慣病リスクが気になる方',
        highlights: '胸部CT、心/頸動脈エコー、詳細代謝検査',
      },
      premium: {
        title: 'プレミアムコース',
        desc: 'MRI検査、全身血管・骨密度評価、専門医による個別結果解説',
        suitableFor: '高齢者、家族歴のある方、手厚い精密検査を望むご家庭',
        highlights: '頭部/脊椎MRI、高度画像診断、個別専門医面談',
      },
    },
    itemsUnit: '項目',
    addonsSectionTitle: '個別オプション追加（単価 × 対象人数）',
    addonsSectionHint: '健診機関の切り替え時に目安単価が自動更新されます。実際の見積金額に合わせて編集も可能です',
    addons: {
      cancerScreening: {
        title: 'がんスクリーニング',
        desc: '低線量胸部CT＋腫瘍マーカー＋乳腺/甲状腺/前立腺検査',
      },
      cardiovascular: {
        title: '脳心血管オプション',
        desc: '頸動脈エコー＋心エコー＋動脈硬化・ホルター心電図評価',
      },
      gastrointestinal: {
        title: '胃腸内視鏡',
        desc: '鎮静剤使用の胃カメラ・大腸カメラ（麻酔評価込み）',
      },
      geneticTesting: {
        title: '遺伝子検査',
        desc: '遺伝性疾患リスク・薬物代謝感受性の遺伝子スクリーニング',
      },
    },
    addonUnitPriceLabel: '1名単価',
    addonCountLabel: '対象人数',
    personUnit: '名',
    insuranceSectionTitle: '保険・補助控除と今後3年間の値上がり率',
    reimbursementLabel: '公的保険 / 民間保険・会社補助率（%）',
    reimbursementHint: '健保補助・企業健診手当・民間保険の合算負担軽減率（0–100%）',
    inflationLabel: '年間医療・健診費上昇率（%）',
    inflationHint: '今後3年間の費用予測に使用（初年度＝今年度費用、2・3年目は複利増加）',
    kpiNetTitle: '家族年間実質自己負担額',
    kpiNetSub: (gross, reimb) => `控除前 ${gross} · 補助控除 ${reimb}`,
    kpiPerMemberTitle: '1人あたり実質負担',
    kpiPerMemberSub: (grossPerMember, count) => `控除前平均 ${grossPerMember} · 計 ${count}名`,
    kpiPackageAddonsTitle: 'コース vs オプション比率',
    kpiPackageAddonsSub: (pkg, addons) => `コース ${pkg} / オプション ${addons}`,
    kpiThreeYearTitle: '今後3年間 累計実質予算',
    kpiThreeYearSub: (ratePct, year3Net) => `年率 +${ratePct}% · 3年目実質 ${year3Net}`,
    formulaBanner: (pkg, addons, reimb, net) =>
      `計算内訳：基本コース ${pkg} ＋ オプション ${addons} − 保険・補助 ${reimb} ＝ 年間実質負担 ${net}`,
    memberBreakdownTitle: 'メンバー別年間費用内訳',
    colMember: 'メンバー',
    colAgeGroup: '年齢層',
    colPackageFee: 'コース料金',
    colAddonsFee: 'オプション按分',
    colGrossFee: '控除前合計',
    colReimb: '補助控除',
    colNetFee: '実質自己負担',
    tierComparisonTitle: '健診コースランク横断比較（オプション・補助込み）',
    tierComparisonSubtitle: '現在の家族構成・機関タイプ・選択済みオプション・補助率での全コース比較',
    colTier: 'コースランク',
    colCoverage: '検査項目数',
    colTierPackage: 'コース小計',
    colTierNet: '家族実質負担',
    colTierPerMember: '1人あたり',
    colTierDiff: '現在との差額',
    colSuitableFor: '推奨対象',
    currentBadge: '選択中',
    recommendationsTitle: '年齢層別おすすめオプション・重点検査リスト',
    recommendationsSubtitle: 'ご家庭の年齢構成に応じた推奨項目です。上のオプション選択と照らし合わせてご活用ください',
    membersInGroupLabel: indices => `該当：${indices.map(i => `#${i}`).join('・')}`,
    suggestedAddonsLabel: '推奨オプション：',
    suggestedChecksLabel: '年齢別重点項目：',
    selectedTag: '選択済み',
    considerTag: '追加推奨',
    noExtraAddonTag: '小児は発育・視力・歯科など基本健診中心で、成人向け精密オプションは原則不要です',
    projectionTitle: '今後3年間の年間健診費用予測',
    projectionSubtitle: '1年目は今年度と同額、2年目・3年目は設定上昇率で複利試算します',
    yearLabel: year => (year === 1 ? '1年目（今年）' : `${year}年目`),
    yearCurrentBadge: '基準年',
    colYear: '年次',
    colFactor: '上昇倍率',
    colProjGross: '控除前総額',
    colProjReimb: '補助控除',
    colProjNet: '実質総額',
    colProjPerMember: '1人あたり実質',
    colProjDelta: '初年度比増額',
    chartNetLegend: '実質自己負担',
    chartGrossLegend: '控除前総額',
    disclaimerTitle: 'ご注意・免責事項',
    disclaimerBody:
      '健診料金は都市・医療機関・検査機器により大きく異なります。本ツールの基準価格・項目数は家計予算シミュレーション用の参考値であり、医師の診察や個別の医学的助言に代わるものではありません。',
    relatedToolsLabel: '関連する家族の健康・家計ツール：',
    insuranceLink: '家族保険予算プランナー',
    elderlyLink: '親の介護コスト計画',
    healthLink: 'BMI・基礎代謝計算機',
    errors: {
      INVALID_MEMBER_COUNT: `受診人数は ${MIN_MEMBERS}〜${MAX_MEMBERS} の整数で入力してください`,
      INVALID_AGE_GROUPS: '全メンバーの年齢層を選択してください',
      INVALID_ADDON_PRICE: 'オプション単価は 0 以上の数値で入力してください',
      INVALID_ADDON_COUNT: 'オプション対象人数は 1 から受診人数までの整数にしてください',
      INVALID_REIMBURSEMENT_RATE: '補助率は 0%〜100% の範囲で入力してください',
      INVALID_INFLATION_RATE: `年間上昇率は 0%〜${MAX_INFLATION_RATE_PCT}% の範囲で入力してください`,
      OUT_OF_RANGE: '入力金額が許容上限を超えています',
    },
    reportTitle: '家族年間健康診断費用プランレポート',
  },
}

function ThreeYearProjectionChart({
  points,
  yearLabel,
  netLegend,
  grossLegend,
}: {
  points: ThreeYearProjectionPoint[]
  yearLabel: (year: 1 | 2 | 3) => string
  netLegend: string
  grossLegend: string
}) {
  const width = 560
  const height = 210
  const padLeft = 56
  const padRight = 24
  const padTop = 20
  const padBottom = 38
  const plotWidth = width - padLeft - padRight
  const plotHeight = height - padTop - padBottom

  const maxVal = Math.max(100, ...points.map(p => p.grossTotal)) * 1.15
  const groupWidth = plotWidth / points.length
  const barWidth = Math.min(44, groupWidth * 0.28)

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600 dark:text-gray-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-2.5 rounded-sm bg-emerald-500 inline-block" />
          {netLegend}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-2.5 rounded-sm bg-sky-400/80 inline-block" />
          {grossLegend}
        </span>
      </div>
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full max-w-[600px] h-auto"
          role="img"
          aria-label="3-year health checkup cost projection"
        >
          {[0, 0.25, 0.5, 0.75, 1].map(ratio => {
            const y = padTop + plotHeight * (1 - ratio)
            const tickVal = Math.round(maxVal * ratio)
            return (
              <g key={ratio}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="currentColor"
                  className="text-gray-200 dark:text-gray-800"
                  strokeDasharray="3 3"
                />
                <text
                  x={padLeft - 8}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-gray-400 text-[10px]"
                >
                  {tickVal >= 1000 ? `${(tickVal / 1000).toFixed(1)}k` : tickVal}
                </text>
              </g>
            )
          })}

          {points.map((pt, idx) => {
            const centerX = padLeft + groupWidth * (idx + 0.5)
            const grossH = (pt.grossTotal / maxVal) * plotHeight
            const netH = (pt.netTotal / maxVal) * plotHeight
            const grossY = padTop + plotHeight - grossH
            const netY = padTop + plotHeight - netH
            return (
              <g key={pt.year}>
                <rect
                  x={centerX - barWidth - 3}
                  y={grossY}
                  width={barWidth}
                  height={Math.max(2, grossH)}
                  rx={4}
                  className="fill-sky-400/85 dark:fill-sky-500/75"
                />
                <rect
                  x={centerX + 3}
                  y={netY}
                  width={barWidth}
                  height={Math.max(2, netH)}
                  rx={4}
                  className="fill-emerald-500 dark:fill-emerald-400"
                />
                <text
                  x={centerX - barWidth / 2 - 3}
                  y={grossY - 4}
                  textAnchor="middle"
                  className="fill-sky-700 dark:fill-sky-300 text-[10px] font-medium"
                >
                  {Math.round(pt.grossTotal).toLocaleString()}
                </text>
                <text
                  x={centerX + barWidth / 2 + 3}
                  y={netY - 4}
                  textAnchor="middle"
                  className="fill-emerald-700 dark:fill-emerald-300 text-[10px] font-semibold"
                >
                  {Math.round(pt.netTotal).toLocaleString()}
                </text>
                <text
                  x={centerX}
                  y={height - 14}
                  textAnchor="middle"
                  className="fill-gray-600 dark:fill-gray-300 text-[11px] font-medium"
                >
                  {yearLabel(pt.year)}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
    </div>
  )
}

export default function AnnualHealthCheckupCostPlanner() {
  const { language } = useI18n()
  const ui = UI_COPY[language]

  const [rawInput, setRawInput] = useState<HealthCheckupRawInput>(() => ({
    ...DEFAULT_PRESET.input,
    memberAgeGroups: [...DEFAULT_PRESET.input.memberAgeGroups],
    selectedAddons: { ...DEFAULT_PRESET.input.selectedAddons },
    addonUnitPrices: { ...DEFAULT_PRESET.input.addonUnitPrices },
    addonMemberCounts: { ...DEFAULT_PRESET.input.addonMemberCounts },
  }))
  const [activePreset, setActivePreset] = useState<HealthCheckupPreset['id'] | null>(
    DEFAULT_PRESET.id
  )

  const parsed = useMemo(
    () => parseAndCalculateAnnualHealthCheckup(rawInput),
    [rawInput]
  )
  const result = 'data' in parsed ? parsed.data : null
  const errorCode = 'error' in parsed ? parsed.error : null

  const applyPreset = (preset: HealthCheckupPreset) => {
    setActivePreset(preset.id)
    setRawInput({
      ...preset.input,
      memberAgeGroups: [...preset.input.memberAgeGroups],
      selectedAddons: { ...preset.input.selectedAddons },
      addonUnitPrices: { ...preset.input.addonUnitPrices },
      addonMemberCounts: preset.input.addonMemberCounts
        ? { ...preset.input.addonMemberCounts }
        : undefined,
    })
  }

  const updateMemberCount = (nextCount: number) => {
    setActivePreset(null)
    setRawInput(prev => {
      const nextAges = [...prev.memberAgeGroups]
      while (nextAges.length < nextCount) {
        nextAges.push('young_adult')
      }
      const nextCounts: Partial<Record<AddonId, string>> = {}
      if (prev.addonMemberCounts) {
        for (const id of ADDON_ORDER) {
          const val = prev.addonMemberCounts[id]
          if (val !== undefined) {
            const num = Math.min(nextCount, Math.max(1, Number(val) || nextCount))
            nextCounts[id] = String(num)
          }
        }
      }
      return {
        ...prev,
        memberCount: String(nextCount),
        memberAgeGroups: nextAges,
        addonMemberCounts: nextCounts,
      }
    })
  }

  const updateMemberAgeGroup = (index: number, ageGroup: AgeGroupId) => {
    setActivePreset(null)
    setRawInput(prev => {
      const nextAges = [...prev.memberAgeGroups]
      while (nextAges.length <= index) {
        nextAges.push('young_adult')
      }
      nextAges[index] = ageGroup
      return { ...prev, memberAgeGroups: nextAges }
    })
  }

  const handleInstitutionChange = (institutionType: InstitutionTypeId) => {
    setActivePreset(null)
    setRawInput(prev => ({
      ...prev,
      institutionType,
      addonUnitPrices: getAddonReferencePriceStrings(institutionType),
    }))
  }

  const toggleAddon = (id: AddonId) => {
    setActivePreset(null)
    setRawInput(prev => ({
      ...prev,
      selectedAddons: {
        ...prev.selectedAddons,
        [id]: !prev.selectedAddons[id],
      },
    }))
  }

  const currentMemberCountNum = Math.min(
    MAX_MEMBERS,
    Math.max(MIN_MEMBERS, Number(rawInput.memberCount) || 1)
  )

  const copyReportText = useMemo(() => {
    if (!result) return ''
    const lines = [
      `=== ${ui.reportTitle} ===`,
      `${ui.memberCountLabel}: ${result.memberCount} | ${ui.institutionTitle}: ${ui.institutions[result.institutionType].title}`,
      `${ui.packageTierTitle}: ${ui.packageTiers[result.packageTier].title} (${PACKAGE_COVERAGE_COUNT[result.packageTier]} ${ui.itemsUnit})`,
      `${ui.kpiNetTitle}: ${formatMoney(result.netTotal)} | ${ui.kpiPerMemberTitle}: ${formatMoney(result.perMemberNetCost)}`,
      ui.formulaBanner(
        formatMoney(result.packageTotal),
        formatMoney(result.addonsTotal),
        formatMoney(result.reimbursementAmount),
        formatMoney(result.netTotal)
      ),
      '',
      `--- ${ui.tierComparisonTitle} ---`,
      ...result.tierComparison.map(
        t =>
          `- ${ui.packageTiers[t.tier].title} (${t.coverageCount} ${ui.itemsUnit})${t.isCurrent ? ` [${ui.currentBadge}]` : ''}: ${formatMoney(t.netTotal)}`
      ),
      '',
      `--- ${ui.projectionTitle} ---`,
      ...result.threeYearProjection.map(
        p => `- ${ui.yearLabel(p.year)}: ${formatMoney(p.netTotal)} (${ui.colProjGross}: ${formatMoney(p.grossTotal)})`
      ),
      '',
      ui.disclaimerBody,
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
              <Sparkles className="w-4 h-4 text-emerald-500" />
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
                onClick={() => {
                  setActivePreset(null)
                  setRawInput(prev => ({
                    ...prev,
                    addonUnitPrices: getAddonReferencePriceStrings(prev.institutionType),
                  }))
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                {ui.applyRefPricesBtn}
              </button>
              {result && <CopyButton text={copyReportText} label={ui.copyReport} />}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {HEALTH_CHECKUP_PRESETS.map(preset => {
              const active = activePreset === preset.id
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`text-left p-3 rounded-lg border transition-colors ${
                    active
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40'
                      : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                >
                  <div
                    className={`text-xs font-semibold ${
                      active
                        ? 'text-emerald-700 dark:text-emerald-300'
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

        {/* Family Members & Age Groups */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-emerald-500" />
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {ui.familySectionTitle}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-medium text-gray-700 dark:text-gray-300">
              {ui.memberCountLabel}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {[1, 2, 3, 4, 5, 6].map(n => (
                <button
                  key={n}
                  type="button"
                  onClick={() => updateMemberCount(n)}
                  className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${
                    rawInput.memberCount === String(n)
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-semibold'
                      : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                >
                  {n} {ui.memberUnit}
                </button>
              ))}
            </div>
            <input
              type="number"
              min={MIN_MEMBERS}
              max={MAX_MEMBERS}
              step={1}
              value={rawInput.memberCount}
              onChange={e => {
                const v = Number(e.target.value)
                if (Number.isInteger(v) && v >= MIN_MEMBERS && v <= MAX_MEMBERS) {
                  updateMemberCount(v)
                } else {
                  setActivePreset(null)
                  setRawInput(prev => ({ ...prev, memberCount: e.target.value }))
                }
              }}
              className="w-20 px-2.5 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              aria-label={ui.memberCountLabel}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {Array.from({ length: currentMemberCountNum }, (_, idx) => {
              const selectedAge = rawInput.memberAgeGroups[idx] ?? 'young_adult'
              const unitPrice = getPackageReferencePrice(
                rawInput.packageTier,
                selectedAge,
                rawInput.institutionType
              )
              return (
                <div
                  key={idx}
                  className="p-3 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-gray-900 dark:text-gray-100">
                      {ui.memberLabel(idx + 1)}
                    </span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-medium tabular-nums">
                      {formatMoney(unitPrice)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {AGE_GROUP_ORDER.map(age => {
                      const active = selectedAge === age
                      return (
                        <button
                          key={age}
                          type="button"
                          onClick={() => updateMemberAgeGroup(idx, age)}
                          className={`px-2 py-1.5 rounded-md border text-left transition-colors ${
                            active
                              ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                              : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300'
                          }`}
                        >
                          <div className="text-xs font-medium">{ui.ageGroups[age].title}</div>
                          <div className="text-[10px] text-gray-500 dark:text-gray-400">
                            {ui.ageGroups[age].range}
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Institution Type & Package Tier */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-emerald-500" />
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.institutionTitle}
              </h2>
            </div>
            <div className="space-y-2.5">
              {INSTITUTION_TYPE_ORDER.map(inst => {
                const active = rawInput.institutionType === inst
                return (
                  <button
                    key={inst}
                    type="button"
                    onClick={() => handleInstitutionChange(inst)}
                    className={`w-full text-left p-3 rounded-lg border transition-colors ${
                      active
                        ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40'
                        : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs font-semibold ${
                          active
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-gray-900 dark:text-gray-100'
                        }`}
                      >
                        {ui.institutions[inst].title}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 font-medium">
                        {ui.institutions[inst].badge} ({INSTITUTION_MULTIPLIER[inst]}×)
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                      {ui.institutions[inst].desc}
                    </p>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Stethoscope className="w-4 h-4 text-emerald-500" />
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.packageTierTitle}
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {PACKAGE_TIER_ORDER.map(tier => {
                const active = rawInput.packageTier === tier
                return (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => {
                      setActivePreset(null)
                      setRawInput(prev => ({ ...prev, packageTier: tier }))
                    }}
                    className={`text-left p-3 rounded-lg border transition-colors ${
                      active
                        ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40'
                        : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs font-semibold ${
                          active
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-gray-900 dark:text-gray-100'
                        }`}
                      >
                        {ui.packageTiers[tier].title}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100/80 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 font-medium">
                        {PACKAGE_COVERAGE_COUNT[tier]} {ui.itemsUnit}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">
                      {ui.packageTiers[tier].desc}
                    </p>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Add-ons & Insurance / Inflation */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-5">
          <div>
            <div className="flex items-center gap-2">
              <HeartPulse className="w-4 h-4 text-emerald-500" />
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.addonsSectionTitle}
              </h2>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              {ui.addonsSectionHint}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {ADDON_ORDER.map(addonId => {
              const checked = rawInput.selectedAddons[addonId]
              const countVal =
                rawInput.addonMemberCounts?.[addonId] ?? String(currentMemberCountNum)
              return (
                <div
                  key={addonId}
                  className={`p-3.5 rounded-lg border transition-colors space-y-2.5 ${
                    checked
                      ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/25'
                      : 'border-gray-200 dark:border-gray-700'
                  }`}
                >
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleAddon(addonId)}
                      className="mt-0.5 h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                        {ui.addons[addonId].title}
                      </div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                        {ui.addons[addonId].desc}
                      </div>
                    </div>
                  </label>

                  <div className="grid grid-cols-2 gap-2 pl-6">
                    <div>
                      <label className="block text-[10px] text-gray-500 dark:text-gray-400 mb-1">
                        {ui.addonUnitPriceLabel}
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={50}
                        value={rawInput.addonUnitPrices[addonId]}
                        onChange={e => {
                          setActivePreset(null)
                          const v = e.target.value
                          setRawInput(prev => ({
                            ...prev,
                            addonUnitPrices: { ...prev.addonUnitPrices, [addonId]: v },
                          }))
                        }}
                        className="w-full px-2.5 py-1.5 text-xs rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-gray-500 dark:text-gray-400 mb-1">
                        {ui.addonCountLabel}
                      </label>
                      <select
                        value={countVal}
                        disabled={!checked}
                        onChange={e => {
                          setActivePreset(null)
                          const v = e.target.value
                          setRawInput(prev => ({
                            ...prev,
                            addonMemberCounts: { ...prev.addonMemberCounts, [addonId]: v },
                          }))
                        }}
                        className="w-full px-2.5 py-1.5 text-xs rounded-md border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                      >
                        {Array.from({ length: currentMemberCountNum }, (_, i) => i + 1).map(n => (
                          <option key={n} value={String(n)}>
                            {n} {ui.personUnit}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="pt-3 border-t border-gray-100 dark:border-gray-800 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <h3 className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                {ui.insuranceSectionTitle}
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1">
                    <Percent className="w-3.5 h-3.5 text-emerald-500" />
                    {ui.reimbursementLabel}
                  </label>
                  <div className="flex gap-1">
                    {[0, 20, 40, 60, 80].map(pct => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => {
                          setActivePreset(null)
                          setRawInput(prev => ({
                            ...prev,
                            reimbursementRatePct: String(pct),
                          }))
                        }}
                        className={`px-2 py-0.5 text-[11px] rounded border transition-colors ${
                          rawInput.reimbursementRatePct === String(pct)
                            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-medium'
                            : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step={5}
                  value={rawInput.reimbursementRatePct}
                  onChange={e => {
                    setActivePreset(null)
                    setRawInput(prev => ({ ...prev, reimbursementRatePct: e.target.value }))
                  }}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
                <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                  {ui.reimbursementHint}
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
                    {ui.inflationLabel}
                  </label>
                  <div className="flex gap-1">
                    {[0, 3, 5, 8, 10].map(pct => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => {
                          setActivePreset(null)
                          setRawInput(prev => ({
                            ...prev,
                            annualInflationRatePct: String(pct),
                          }))
                        }}
                        className={`px-2 py-0.5 text-[11px] rounded border transition-colors ${
                          rawInput.annualInflationRatePct === String(pct)
                            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-medium'
                            : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="number"
                  min={0}
                  max={MAX_INFLATION_RATE_PCT}
                  step={1}
                  value={rawInput.annualInflationRatePct}
                  onChange={e => {
                    setActivePreset(null)
                    setRawInput(prev => ({ ...prev, annualInflationRatePct: e.target.value }))
                  }}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
                <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                  {ui.inflationHint}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Error Banner */}
        {errorCode && (
          <div className="flex items-center gap-2 p-4 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{ui.errors[errorCode]}</span>
          </div>
        )}

        {/* Results */}
        {result && (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 space-y-1">
                <div className="text-xs text-emerald-700 dark:text-emerald-300 font-medium">
                  {ui.kpiNetTitle}
                </div>
                <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                  {formatMoney(result.netTotal)}
                </div>
                <div className="text-[11px] text-emerald-600/90 dark:text-emerald-400/90">
                  {ui.kpiNetSub(
                    formatMoney(result.grossTotal),
                    formatMoney(result.reimbursementAmount)
                  )}
                </div>
              </div>

              <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 space-y-1">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiPerMemberTitle}
                </div>
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100 tabular-nums">
                  {formatMoney(result.perMemberNetCost)}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiPerMemberSub(
                    formatMoney(result.perMemberGrossCost),
                    result.memberCount
                  )}
                </div>
              </div>

              <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 space-y-1">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiPackageAddonsTitle}
                </div>
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100 tabular-nums">
                  {result.packageSharePct}% / {result.addonsSharePct}%
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiPackageAddonsSub(
                    formatMoney(result.packageTotal),
                    formatMoney(result.addonsTotal)
                  )}
                </div>
              </div>

              <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 space-y-1">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.kpiThreeYearTitle}
                </div>
                <div className="text-2xl font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                  {formatMoney(result.threeYearCumulativeNet)}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiThreeYearSub(
                    result.annualInflationRatePct,
                    formatMoney(result.threeYearProjection[2].netTotal)
                  )}
                </div>
              </div>
            </div>

            {/* Formula Verification Banner */}
            <div className="flex items-center gap-2 px-4 py-3 rounded-xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20 text-xs text-emerald-800 dark:text-emerald-200">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
              <span>
                {ui.formulaBanner(
                  formatMoney(result.packageTotal),
                  formatMoney(result.addonsTotal),
                  formatMoney(result.reimbursementAmount),
                  formatMoney(result.netTotal)
                )}
              </span>
            </div>

            {/* Per-member Breakdown */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-500" />
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {ui.memberBreakdownTitle}
                </h3>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-3 font-medium">{ui.colMember}</th>
                      <th className="py-2 px-2 font-medium">{ui.colAgeGroup}</th>
                      <th className="py-2 px-2 text-right font-medium">{ui.colPackageFee}</th>
                      <th className="py-2 px-2 text-right font-medium">{ui.colAddonsFee}</th>
                      <th className="py-2 px-2 text-right font-medium">{ui.colGrossFee}</th>
                      <th className="py-2 px-2 text-right font-medium">{ui.colReimb}</th>
                      <th className="py-2 pl-2 text-right font-medium">{ui.colNetFee}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {result.memberDetails.map(m => (
                      <tr key={m.memberIndex} className="hover:bg-gray-50/60 dark:hover:bg-gray-800/30">
                        <td className="py-2.5 pr-3 font-semibold text-gray-900 dark:text-gray-100">
                          {ui.memberLabel(m.memberIndex)}
                        </td>
                        <td className="py-2.5 px-2 text-gray-600 dark:text-gray-300">
                          {ui.ageGroups[m.ageGroup].title} ({ui.ageGroups[m.ageGroup].range})
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums text-gray-700 dark:text-gray-300">
                          {formatMoney(m.packageCost)}
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums text-gray-700 dark:text-gray-300">
                          {formatMoney(m.addonsAllocatedCost)}
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums text-gray-900 dark:text-gray-100">
                          {formatMoney(m.grossCost)}
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums text-sky-600 dark:text-sky-400">
                          -{formatMoney(m.reimbursementAmount)}
                        </td>
                        <td className="py-2.5 pl-2 text-right tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
                          {formatMoney(m.netCost)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Package Tier Horizontal Comparison */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
              <div>
                <div className="flex items-center gap-2">
                  <Stethoscope className="w-4 h-4 text-emerald-500" />
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.tierComparisonTitle}
                  </h3>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.tierComparisonSubtitle}
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-3 font-medium">{ui.colTier}</th>
                      <th className="py-2 px-2 text-right font-medium">{ui.colCoverage}</th>
                      <th className="py-2 px-2 text-right font-medium">{ui.colTierPackage}</th>
                      <th className="py-2 px-2 text-right font-medium">{ui.colTierNet}</th>
                      <th className="py-2 px-2 text-right font-medium">{ui.colTierPerMember}</th>
                      <th className="py-2 px-2 text-right font-medium">{ui.colTierDiff}</th>
                      <th className="py-2 pl-3 font-medium">{ui.colSuitableFor}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {result.tierComparison.map(row => (
                      <tr
                        key={row.tier}
                        className={
                          row.isCurrent
                            ? 'bg-emerald-50/70 dark:bg-emerald-950/25'
                            : 'hover:bg-gray-50/60 dark:hover:bg-gray-800/30'
                        }
                      >
                        <td className="py-3 pr-3">
                          <div className="flex items-center gap-1.5 font-semibold text-gray-900 dark:text-gray-100">
                            <span>{ui.packageTiers[row.tier].title}</span>
                            {row.isCurrent && (
                              <span className="px-1.5 py-0.5 text-[10px] rounded bg-emerald-600 text-white">
                                {ui.currentBadge}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-2 text-right tabular-nums text-gray-700 dark:text-gray-300">
                          {row.coverageCount} {ui.itemsUnit}
                        </td>
                        <td className="py-3 px-2 text-right tabular-nums text-gray-600 dark:text-gray-300">
                          {formatMoney(row.packageTotal)}
                        </td>
                        <td className="py-3 px-2 text-right tabular-nums font-bold text-gray-900 dark:text-gray-100">
                          {formatMoney(row.netTotal)}
                        </td>
                        <td className="py-3 px-2 text-right tabular-nums text-emerald-600 dark:text-emerald-400 font-semibold">
                          {formatMoney(row.perMemberNetCost)}
                        </td>
                        <td className="py-3 px-2 text-right tabular-nums">
                          {row.isCurrent ? (
                            <span className="text-gray-400">—</span>
                          ) : (
                            <span
                              className={
                                row.diffVsCurrentNet > 0
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-emerald-600 dark:text-emerald-400'
                              }
                            >
                              {row.diffVsCurrentNet > 0 ? '+' : ''}
                              {formatMoney(row.diffVsCurrentNet)}
                            </span>
                          )}
                        </td>
                        <td className="py-3 pl-3 text-gray-600 dark:text-gray-300 max-w-[260px]">
                          {ui.packageTiers[row.tier].suitableFor}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Age-Based Add-on Recommendations */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
              <div>
                <div className="flex items-center gap-2">
                  <HeartPulse className="w-4 h-4 text-emerald-500" />
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.recommendationsTitle}
                  </h3>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.recommendationsSubtitle}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {result.ageRecommendations.map(rec => {
                  const ageMeta = ui.ageGroups[rec.ageGroup]
                  return (
                    <div
                      key={rec.ageGroup}
                      className="p-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                          {ageMeta.title} ({ageMeta.range})
                        </div>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 font-medium">
                          {ui.membersInGroupLabel(rec.memberIndices)}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <div className="text-[11px] font-medium text-gray-600 dark:text-gray-400">
                          {ui.suggestedAddonsLabel}
                        </div>
                        {rec.recommendedAddonIds.length === 0 ? (
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {ui.noExtraAddonTag}
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {rec.recommendedAddonIds.map(addonId => {
                              const isSelected = rawInput.selectedAddons[addonId]
                              return (
                                <span
                                  key={addonId}
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium ${
                                    isSelected
                                      ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300'
                                      : 'bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300'
                                  }`}
                                >
                                  {ui.addons[addonId].title} ·{' '}
                                  {isSelected ? ui.selectedTag : ui.considerTag}
                                </span>
                              )
                            })}
                          </div>
                        )}
                      </div>

                      <div className="space-y-1">
                        <div className="text-[11px] font-medium text-gray-600 dark:text-gray-400">
                          {ui.suggestedChecksLabel}
                        </div>
                        <ul className="list-disc list-inside space-y-0.5 text-xs text-gray-700 dark:text-gray-300">
                          {ageMeta.focusItems.map(item => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* 3-Year Cost Projection */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
              <div>
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-emerald-500" />
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.projectionTitle}
                  </h3>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.projectionSubtitle}
                </p>
              </div>

              <ThreeYearProjectionChart
                points={result.threeYearProjection}
                yearLabel={ui.yearLabel}
                netLegend={ui.chartNetLegend}
                grossLegend={ui.chartGrossLegend}
              />

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-2 font-medium">{ui.colYear}</th>
                      <th className="py-2 px-2 text-right font-medium">{ui.colFactor}</th>
                      <th className="py-2 px-2 text-right font-medium">{ui.colProjGross}</th>
                      <th className="py-2 px-2 text-right font-medium">{ui.colProjReimb}</th>
                      <th className="py-2 px-2 text-right font-medium">{ui.colProjNet}</th>
                      <th className="py-2 px-2 text-right font-medium">{ui.colProjPerMember}</th>
                      <th className="py-2 pl-2 text-right font-medium">{ui.colProjDelta}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {result.threeYearProjection.map(pt => (
                      <tr
                        key={pt.year}
                        className={
                          pt.year === 1 ? 'bg-emerald-50/60 dark:bg-emerald-950/20 font-semibold' : ''
                        }
                      >
                        <td className="py-2.5 pr-2 text-gray-900 dark:text-gray-100">
                          {ui.yearLabel(pt.year)}
                          {pt.year === 1 && (
                            <span className="ml-2 px-1.5 py-0.5 text-[10px] rounded bg-emerald-600 text-white font-medium">
                              {ui.yearCurrentBadge}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums text-gray-600 dark:text-gray-300">
                          {pt.inflationFactor.toFixed(4)}×
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums text-gray-700 dark:text-gray-300">
                          {formatMoney(pt.grossTotal)}
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums text-sky-600 dark:text-sky-400">
                          -{formatMoney(pt.reimbursementAmount)}
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
                          {formatMoney(pt.netTotal)}
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums text-gray-700 dark:text-gray-300">
                          {formatMoney(pt.perMemberNetCost)}
                        </td>
                        <td className="py-2.5 pl-2 text-right tabular-nums text-gray-600 dark:text-gray-300">
                          {pt.year === 1 ? '—' : `+${formatMoney(pt.deltaNetFromYear1)}`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Disclaimer & Related Tools */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-emerald-500" />
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {ui.disclaimerTitle}
                </h3>
              </div>
              <p className="text-xs leading-relaxed text-gray-600 dark:text-gray-300">
                {ui.disclaimerBody}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-gray-100 dark:border-gray-800 text-xs">
                <span className="text-gray-500 dark:text-gray-400">
                  {ui.relatedToolsLabel}
                </span>
                <Link
                  to="/misc/insurance-budget-planner"
                  className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 hover:underline font-medium"
                >
                  {ui.insuranceLink}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  to="/misc/elderly-care-cost-planner"
                  className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 hover:underline font-medium"
                >
                  {ui.elderlyLink}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  to="/misc/health"
                  className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 hover:underline font-medium"
                >
                  {ui.healthLink}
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
