import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  AGE_STAGE_ORDER,
  BILLING_MODE_ORDER,
  COURSE_GROUP_MAP,
  DEFAULT_REFERENCE_PRICES,
  OVERSPEND_THRESHOLD_PCT,
  PLANNER_PRESETS,
  convertCoursePriceBetweenModes,
  parseAndCalculateExtracurricularTuition,
  type BillingMode,
  type BudgetAlertLevel,
  type ChildAgeStage,
  type ComparisonPlanId,
  type CostBreakdownItem,
  type CourseCategoryId,
  type ExtracurricularRawInput,
  type PlannerErrorCode,
  type PlannerPreset,
} from '../../lib/extracurricularTuitionPlanner'
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Coins,
  GraduationCap,
  Info,
  Layers,
  Percent,
  RotateCcw,
  Scissors,
  Sparkles,
  Trash2,
  TrendingDown,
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
  copyReport: string
  familySectionTitle: string
  childCountLabel: string
  childUnit: string
  ageStageLabel: string
  ageStages: Record<ChildAgeStage, { title: string; hint: string }>
  billingModeLabel: string
  billingModes: Record<BillingMode, { title: string; unitLabel: string; desc: string }>
  weeksPerYearLabel: string
  weeksUnit: string
  semesterNote: string
  incomeLabel: string
  incomeHint: string
  siblingDiscountLabel: string
  siblingDiscountDesc: string
  siblingYes: string
  siblingNo: string
  siblingRateLabel: string
  siblingSingleChildHint: string
  coursesSectionTitle: string
  coursesSectionHint: string
  courseNames: Record<CourseCategoryId, { title: string; desc: string }>
  groupLabels: Record<'academic' | 'interest', string>
  classCountCol: string
  weeklyLessonsCol: string
  unitPriceCol: (unit: string) => string
  subtotalCol: string
  fillRefPricesBtn: string
  extrasSectionTitle: string
  holidayCampLabel: string
  holidayCampHint: string
  materialsLabel: string
  materialsHint: string
  commuteLabel: string
  commuteHint: string
  overspendBannerTitle: (pct: number) => string
  overspendBannerBody: (annualCost: string, annualIncome: string) => string
  kpiTotalTitle: string
  kpiTotalSub: (monthly: string, discountSaved: string) => string
  kpiPerChildTitle: string
  kpiPerChildSub: (children: number, weeklyLessons: number) => string
  kpiIncomeShareTitle: string
  kpiIncomeShareSub: (annualIncome: string) => string
  alertLabels: Record<BudgetAlertLevel, string>
  kpiGroupSplitTitle: string
  kpiGroupSplitSub: (academic: string, interest: string) => string
  breakdownTitle: string
  groupSplitBarTitle: string
  breakdownLabels: Record<CostBreakdownItem['key'], string>
  comparisonTitle: string
  comparisonSubtitle: string
  planLabels: Record<ComparisonPlanId, { title: string; badge: string }>
  planCoursesLabel: string
  planNoCourseText: string
  planCostLabel: string
  planPerChildLabel: string
  planWeeklyLabel: string
  planIncomeShareLabel: string
  planSavingsBadge: (amount: string) => string
  lessonsPerWeekUnit: string
  semesterTitle: string
  semesterColName: string
  semesterColTuition: string
  semesterColCamp: string
  semesterColExtras: string
  semesterColTotal: string
  semesterColMonthly: string
  semesterColShare: string
  semesterNames: Record<1 | 2, string>
  semesterTotalRow: string
  dropRankingTitle: string
  dropRankingSubtitle: string
  dropEmptyHint: string
  dropSaveCol: string
  dropDetailCol: (tuitionSaved: string, extraSaved: string, newPct: number) => string
  adviceTitle: string
  adviceOverspend: (pct: number, overAmount: string) => string
  adviceHealthy: (pct: number) => string
  adviceStickWith: string
  adviceCampTip: string
  disclaimer: string
  relatedToolsLabel: string
  eduFundLink: string
  childRaisingLink: string
  monthlyBudgetLink: string
  errors: Record<PlannerErrorCode, string>
  reportTitle: string
  perYearUnit: string
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    presetsTitle: '常见家庭预设方案',
    presetLabels: {
      primary_balanced: { title: '小学均衡组合', subtitle: '1孩 · 4门课 · 占比约10%' },
      two_kids_overspend: { title: '二孩高频报班', subtitle: '2孩9折 · 易触发>15%预警' },
      preschool_interest: { title: '学龄前兴趣启蒙', subtitle: '按学期 · 纯兴趣3门' },
      no_courses: { title: '不报班对照', subtitle: '零课外班支出对比' },
    },
    resetBtn: '恢复默认',
    clearBtn: '清空不报班',
    copyReport: '复制规划报告',
    familySectionTitle: '家庭基数与收费设置',
    childCountLabel: '报班孩子数量',
    childUnit: '个孩子',
    ageStageLabel: '主要年龄段',
    ageStages: {
      preschool: { title: '3–6岁 学龄前', hint: '以艺术体育启蒙为主' },
      primary_low: { title: '7–9岁 小学低段', hint: '兴趣定型 + 基础学科' },
      primary_high: { title: '10–12岁 小学高段', hint: '学科深化 + 编程/艺体考级' },
      middle_high: { title: '13–18岁 初高中', hint: '学科冲刺为主、单价较高' },
    },
    billingModeLabel: '收费口径模式',
    billingModes: {
      per_lesson: {
        title: '按课时收费',
        unitLabel: '元/课时',
        desc: '单价 × 每周课时 × 年授课周数',
      },
      per_semester: {
        title: '按学期收费',
        unitLabel: '元/学期',
        desc: '单学期学费 × 2 学期（春/秋）',
      },
      per_year: {
        title: '按年包收费',
        unitLabel: '元/年',
        desc: '直接按全年包年价计入',
      },
    },
    weeksPerYearLabel: '每年授课周数',
    weeksUnit: '周',
    semesterNote: '按学年 2 学期（每学期约 20 周，合计 40 周）自动换算。',
    incomeLabel: '家庭税后月收入（元）',
    incomeHint: '用于测算培训支出占家庭年收入比，超过 15% 触发超支预警（填 0 则不测算占比）',
    siblingDiscountLabel: '多孩同报机构折扣',
    siblingDiscountDesc: '二孩及以上在同一机构或连锁报名通常享 8.5–9.5 折学费优惠',
    siblingYes: '享多孩折扣',
    siblingNo: '无折扣',
    siblingRateLabel: '折扣优惠比例（%）',
    siblingSingleChildHint: '当前孩子数量为 1，多孩折扣仅在 2 个孩子及以上时生效。',
    coursesSectionTitle: '课程类别与课时单价设置',
    coursesSectionHint: '门数为 0 表示不报该类；已自动区分「学科类」与「兴趣类」用于组合方案与占比对比',
    courseNames: {
      academic_tutoring: { title: '学科辅导', desc: '数学/语文/理化等培优与作业辅导' },
      english: { title: '英语拓展', desc: '口语/分级阅读/剑桥少儿英语等' },
      coding: { title: '少儿编程', desc: 'Scratch/Python/C++ 信息学启蒙' },
      piano: { title: '钢琴与器乐', desc: '一对一或小组器乐练琴课程' },
      art: { title: '美术与书法', desc: '创意绘画/素描/硬笔软笔书法' },
      sports: { title: '体育运动', desc: '游泳/羽毛球/篮球/体能训练' },
      dance: { title: '舞蹈与形体', desc: '中国舞/芭蕾/街舞/爵士等' },
    },
    groupLabels: { academic: '学科类', interest: '兴趣类' },
    classCountCol: '报班门数',
    weeklyLessonsCol: '每门每周课时',
    unitPriceCol: unit => `单价 (${unit})`,
    subtotalCol: '单孩年学费(折前)',
    fillRefPricesBtn: '按当前收费模式填入参考单价',
    extrasSectionTitle: '寒暑假集训与配套开支（每孩每年）',
    holidayCampLabel: '寒暑假集训班费用（元/年/孩）',
    holidayCampHint: '含暑期/寒假集中营、考前冲刺班、研学营等阶段性收费',
    materialsLabel: '教材与考级费（元/年/孩）',
    materialsHint: '教材教辅、乐器耗材、考级报名与比赛服装器材费',
    commuteLabel: '接送交通与陪读费（元/年/孩）',
    commuteHint: '往返油费/打车/地铁及接送间隙停车或简餐折算',
    overspendBannerTitle: pct => `超支预警：年度培训支出已占家庭年收入 ${pct}%（超过 ${OVERSPEND_THRESHOLD_PCT}% 红线）`,
    overspendBannerBody: (annualCost, annualIncome) =>
      `当前年度总支出 ${annualCost} 元，对比家庭年收入 ${annualIncome} 元已偏高。建议参考下方「精选 3 门」与「砍课省钱排序」做减法，把教育支出控制在收入 10%–15% 以内。`,
    kpiTotalTitle: '年度培训总费用',
    kpiTotalSub: (monthly, discountSaved) =>
      `月均 ${monthly}${discountSaved !== '0.00' ? ` · 多孩已省 ${discountSaved}` : ''}`,
    kpiPerChildTitle: '每个孩子年均分摊',
    kpiPerChildSub: (children, weeklyLessons) =>
      `共 ${children} 个孩子 · 单孩每周 ${weeklyLessons} 课时`,
    kpiIncomeShareTitle: '占家庭年收入比',
    kpiIncomeShareSub: annualIncome =>
      annualIncome !== '0.00' ? `家庭年收入 ${annualIncome}` : '未填写家庭收入',
    alertLabels: {
      zero: '零支出',
      healthy: '健康可控 (≤10%)',
      moderate: '适度偏高 (10%–15%)',
      overspending: '超支预警 (>15%)',
    },
    kpiGroupSplitTitle: '学科类 vs 兴趣类占比',
    kpiGroupSplitSub: (academic, interest) => `学科 ${academic} / 兴趣 ${interest}`,
    breakdownTitle: '年度总费用明细构成',
    groupSplitBarTitle: '净学费结构：学科类 vs 兴趣类',
    breakdownLabels: {
      academicTuition: '学科类课程学费（折后）',
      interestTuition: '兴趣类课程学费（折后）',
      holidayCamp: '寒暑假集训班费用',
      materialsAndExam: '教材教辅与考级费',
      commute: '接送交通费',
    },
    comparisonTitle: '三种组合方案横向对比',
    comparisonSubtitle: '按当前单价与折扣口径，横向测算不同减负方案的年度预算与每周精力消耗',
    planLabels: {
      all_enrolled: { title: '全报方案（当前）', badge: '当前配置' },
      top_three: { title: '精选 3 门方案', badge: '高性价比' },
      interest_only: { title: '只报兴趣类方案', badge: '素质减负' },
    },
    planCoursesLabel: '包含类别',
    planNoCourseText: '无对应课程',
    planCostLabel: '年度总费用',
    planPerChildLabel: '单孩分摊',
    planWeeklyLabel: '单孩每周课时',
    planIncomeShareLabel: '占家庭收入比',
    planSavingsBadge: amount => `年省 ${amount}`,
    lessonsPerWeekUnit: '节/周',
    semesterTitle: '按学期资金准备计划表',
    semesterColName: '学期阶段',
    semesterColTuition: '常规课程学费(净)',
    semesterColCamp: '寒暑假集训费',
    semesterColExtras: '教材考级+接送',
    semesterColTotal: '学期资金小计',
    semesterColMonthly: '月均需预留(6个月)',
    semesterColShare: '年度占比',
    semesterNames: {
      1: '第 1 学期（春季 + 暑假）',
      2: '第 2 学期（秋季 + 寒假）',
    },
    semesterTotalRow: '年度总费用合计（两学期相加）',
    dropRankingTitle: '砍掉一门课可省金额排序（按年省降序）',
    dropRankingSubtitle: '若需压缩预算，优先砍掉低坚持率且高单价的课程；下表按砍掉 1 门课后的年度实省金额从高到低排列',
    dropEmptyHint: '当前未报名任何课外班，暂无可砍减课程。',
    dropSaveCol: '砍掉 1 门年省',
    dropDetailCol: (tuitionSaved, extraSaved, newPct) =>
      `净学费 ${tuitionSaved} + 配套分摊 ${extraSaved} · 砍后占收入 ${newPct}%`,
    adviceTitle: '规划结论与省钱建议',
    adviceOverspend: (pct, overAmount) =>
      `当前培训支出占家庭年收入 ${pct}%（已超过 ${OVERSPEND_THRESHOLD_PCT}% 警戒线，超出红线预算约 ${overAmount} 元）。建议优先精简至 3 门以内，避免挤压家庭应急储备与养老储蓄。`,
    adviceHealthy: pct =>
      `当前培训支出占家庭年收入 ${pct}%，处于 ${OVERSPEND_THRESHOLD_PCT}% 安全红线以内，家庭现金流压力可控。`,
    adviceStickWith:
      '优先保留孩子真正热爱且能长期坚持的 2–3 门课：半途而废的课程沉没成本最高，试听期（前 2–4 周）未建立兴趣应果断止损，不要一次性囤大额年卡。',
    adviceCampTip:
      '寒暑假集训班单价看似折扣大，但叠加交通、教材与加课后总价往往翻倍；报名前务必把「常规学期学费 + 寒暑假集训 + 考级器材」合并算出全年总价再签单。',
    disclaimer:
      '注：各城市培训机构定价、寒暑假课时安排及多孩优惠政策差异较大，本工具测算结果仅供家庭预算规划参考。',
    relatedToolsLabel: '相关家庭教育工具：',
    eduFundLink: '教育金储备规划计算器',
    childRaisingLink: '孩子养育成本计算器',
    monthlyBudgetLink: '家庭月度预算规划器',
    errors: {
      INVALID_CHILD_COUNT: '请输入有效的孩子数量（1–10 之间的整数）。',
      INVALID_WEEKS: '请输入有效的年授课周数（1–52 之间的整数）。',
      INVALID_COURSE_INPUT: '课程门数、每周课时或单价输入无效，请检查非负数值范围。',
      NEGATIVE_EXTRA_COST: '寒暑假集训、教材考级与接送交通费不能为负数。',
      INVALID_DISCOUNT_RATE: '多孩折扣比例须在 0%–100% 之间。',
      INVALID_INCOME: '家庭月收入不能为负数或超出上限。',
      OUT_OF_RANGE: '输入金额超出合理上限（200 万元），请核对后重试。',
    },
    reportTitle: '孩子课外培训班年费规划报告',
    perYearUnit: '元/年',
  },
  'en-US': {
    presetsTitle: 'Household Presets',
    presetLabels: {
      primary_balanced: { title: 'Balanced Primary', subtitle: '1 child · 4 classes · ~10% income' },
      two_kids_overspend: { title: '2-Kid Heavy Schedule', subtitle: '10% sibling off · >15% alert' },
      preschool_interest: { title: 'Preschool Enrichment', subtitle: 'Per-semester · 3 hobby classes' },
      no_courses: { title: 'Zero-Class Baseline', subtitle: 'No tutoring comparison' },
    },
    resetBtn: 'Reset Defaults',
    clearBtn: 'Clear All Classes',
    copyReport: 'Copy Summary',
    familySectionTitle: 'Household & Billing Settings',
    childCountLabel: 'Number of Children',
    childUnit: 'child(ren)',
    ageStageLabel: 'Primary Age Stage',
    ageStages: {
      preschool: { title: 'Ages 3–6 Preschool', hint: 'Arts & sports exploration' },
      primary_low: { title: 'Ages 7–9 Lower Primary', hint: 'Core habits + hobby focus' },
      primary_high: { title: 'Ages 10–12 Upper Primary', hint: 'Academic depth + coding/exams' },
      middle_high: { title: 'Ages 13–18 Secondary', hint: 'Subject tutoring dominant' },
    },
    billingModeLabel: 'Billing Model',
    billingModes: {
      per_lesson: {
        title: 'Per Lesson',
        unitLabel: '/lesson',
        desc: 'Unit price × weekly lessons × teaching weeks/yr',
      },
      per_semester: {
        title: 'Per Semester',
        unitLabel: '/semester',
        desc: 'Semester tuition × 2 semesters (Spring/Fall)',
      },
      per_year: {
        title: 'Annual Package',
        unitLabel: '/year',
        desc: 'Direct annual package price per class',
      },
    },
    weeksPerYearLabel: 'Teaching Weeks / Year',
    weeksUnit: 'wks',
    semesterNote: '2 semesters/year (~20 weeks each, 40 weeks/year standard).',
    incomeLabel: 'Monthly Net Household Income',
    incomeHint: 'Used to check income share and trigger >15% overspend warning (enter 0 to skip)',
    siblingDiscountLabel: 'Multi-Child Sibling Discount',
    siblingDiscountDesc: 'Enrolling 2+ children at the same center often grants 5%–15% off tuition',
    siblingYes: 'Apply Discount',
    siblingNo: 'No Discount',
    siblingRateLabel: 'Discount Rate (%)',
    siblingSingleChildHint: 'Sibling discount only applies when 2 or more children are enrolled.',
    coursesSectionTitle: 'Course Categories & Pricing',
    coursesSectionHint: 'Set classes to 0 to skip; grouped into Academic vs. Interest for portfolio comparison',
    courseNames: {
      academic_tutoring: { title: 'Academic Tutoring', desc: 'Math, language arts, science enrichment' },
      english: { title: 'English / ESL', desc: 'Speaking, phonics, graded reading' },
      coding: { title: 'Kids Coding / STEM', desc: 'Scratch, Python, competitive informatics' },
      piano: { title: 'Piano & Music', desc: '1-on-1 or small-group instrument lessons' },
      art: { title: 'Art & Calligraphy', desc: 'Drawing, sketching, creative design' },
      sports: { title: 'Sports & Fitness', desc: 'Swimming, basketball, badminton, track' },
      dance: { title: 'Dance & Posture', desc: 'Ballet, street dance, contemporary' },
    },
    groupLabels: { academic: 'Academic', interest: 'Interest' },
    classCountCol: 'Classes',
    weeklyLessonsCol: 'Lessons / Wk',
    unitPriceCol: unit => `Price (${unit})`,
    subtotalCol: 'Gross / Child / Yr',
    fillRefPricesBtn: 'Fill Reference Prices for Current Mode',
    extrasSectionTitle: 'Camps, Materials & Commute (Per Child / Year)',
    holidayCampLabel: 'Summer/Winter Holiday Camps (/yr/child)',
    holidayCampHint: 'Intensive holiday bootcamps, exam sprints, study camps',
    materialsLabel: 'Textbooks & Grade Exams (/yr/child)',
    materialsHint: 'Books, instrument supplies, grading exam & competition fees',
    commuteLabel: 'Pickup & Commute Costs (/yr/child)',
    commuteHint: 'Fuel, transit, parking, or waiting-time expenses',
    overspendBannerTitle: pct => `Overspend Alert: Tuition takes ${pct}% of annual household income (above ${OVERSPEND_THRESHOLD_PCT}% limit)`,
    overspendBannerBody: (annualCost, annualIncome) =>
      `Total annual spending of ${annualCost} against ${annualIncome} annual income is elevated. Consider trimming to the Top-3 plan or dropping low-persistence classes.`,
    kpiTotalTitle: 'Total Annual Cost',
    kpiTotalSub: (monthly, discountSaved) =>
      `${monthly}/mo avg${discountSaved !== '0.00' ? ` · Sibling saved ${discountSaved}` : ''}`,
    kpiPerChildTitle: 'Annual Cost per Child',
    kpiPerChildSub: (children, weeklyLessons) =>
      `${children} child(ren) · ${weeklyLessons} lessons/wk each`,
    kpiIncomeShareTitle: 'Share of Household Income',
    kpiIncomeShareSub: annualIncome =>
      annualIncome !== '0.00' ? `Annual income ${annualIncome}` : 'Income not specified',
    alertLabels: {
      zero: 'Zero Spend',
      healthy: 'Healthy (≤10%)',
      moderate: 'Moderate (10%–15%)',
      overspending: 'Overspending (>15%)',
    },
    kpiGroupSplitTitle: 'Academic vs. Interest Split',
    kpiGroupSplitSub: (academic, interest) => `Acad ${academic} / Int ${interest}`,
    breakdownTitle: 'Annual Cost Breakdown',
    groupSplitBarTitle: 'Net Tuition Mix: Academic vs. Interest',
    breakdownLabels: {
      academicTuition: 'Academic Tuition (Net)',
      interestTuition: 'Interest Tuition (Net)',
      holidayCamp: 'Holiday Intensive Camps',
      materialsAndExam: 'Textbooks & Exam Fees',
      commute: 'Commute & Pickup',
    },
    comparisonTitle: '3-Plan Portfolio Comparison',
    comparisonSubtitle: 'Compare keeping all classes, Top 3 budget picks, or interest-only enrichment side by side',
    planLabels: {
      all_enrolled: { title: 'All Enrolled (Current)', badge: 'Current' },
      top_three: { title: 'Curated Top 3', badge: 'Best Value' },
      interest_only: { title: 'Interest-Only Plan', badge: 'Low Stress' },
    },
    planCoursesLabel: 'Included',
    planNoCourseText: 'None',
    planCostLabel: 'Annual Total',
    planPerChildLabel: 'Per Child',
    planWeeklyLabel: 'Weekly Lessons / Child',
    planIncomeShareLabel: 'Income Share',
    planSavingsBadge: amount => `Save ${amount}/yr`,
    lessonsPerWeekUnit: 'lessons/wk',
    semesterTitle: 'Semester Funding Schedule',
    semesterColName: 'Semester Period',
    semesterColTuition: 'Regular Tuition (Net)',
    semesterColCamp: 'Holiday Camps',
    semesterColExtras: 'Materials & Commute',
    semesterColTotal: 'Semester Total',
    semesterColMonthly: 'Monthly Reserve (6 mo)',
    semesterColShare: 'Annual Share',
    semesterNames: {
      1: 'Semester 1 (Spring + Summer)',
      2: 'Semester 2 (Fall + Winter)',
    },
    semesterTotalRow: 'Annual Total (Sum of Both Semesters)',
    dropRankingTitle: 'Drop-One-Class Savings Ranking (Descending)',
    dropRankingSubtitle: 'Ranked by annual savings from dropping 1 class—start cuts with high-cost, low-persistence activities',
    dropEmptyHint: 'No classes currently enrolled.',
    dropSaveCol: 'Annual Savings (1 Class)',
    dropDetailCol: (tuitionSaved, extraSaved, newPct) =>
      `Tuition ${tuitionSaved} + Extras ${extraSaved} · New income share ${newPct}%`,
    adviceTitle: 'Planning Conclusions & Savings Tips',
    adviceOverspend: (pct, overAmount) =>
      `Spending is ${pct}% of household income (above the ${OVERSPEND_THRESHOLD_PCT}% threshold by ~${overAmount}/yr). Trim to ≤3 core classes so extracurriculars do not crowd out emergency or retirement savings.`,
    adviceHealthy: pct =>
      `Spending is ${pct}% of household income, safely within the ${OVERSPEND_THRESHOLD_PCT}% guideline.`,
    adviceStickWith:
      'Prioritize 2–3 classes your child genuinely enjoys and sticks with: abandoned annual packages create the largest sunk costs—exit early during trial weeks if commitment fades.',
    adviceCampTip:
      'Holiday intensive camps often look discounted per session, but combined with regular tuition, exam fees, and commute they can double total outlays. Always calculate the full-year combined total before signing up.',
    disclaimer:
      'Note: Tuition rates, holiday camp schedules, and sibling discounts vary widely by city and provider. Results are for planning reference only.',
    relatedToolsLabel: 'Related Family Planning Tools:',
    eduFundLink: 'Education Fund Planner',
    childRaisingLink: 'Child Raising Cost Calculator',
    monthlyBudgetLink: 'Monthly Budget Planner',
    errors: {
      INVALID_CHILD_COUNT: 'Please enter a valid number of children (integer 1–10).',
      INVALID_WEEKS: 'Please enter valid teaching weeks per year (integer 1–52).',
      INVALID_COURSE_INPUT: 'Invalid class count, weekly lessons, or unit price.',
      NEGATIVE_EXTRA_COST: 'Holiday camp, materials, and commute costs cannot be negative.',
      INVALID_DISCOUNT_RATE: 'Sibling discount rate must be between 0% and 100%.',
      INVALID_INCOME: 'Monthly household income cannot be negative or exceed limits.',
      OUT_OF_RANGE: 'Input amount exceeds the maximum supported limit (2,000,000).',
    },
    reportTitle: 'Extracurricular Tuition Annual Plan',
    perYearUnit: '/yr',
  },
  'ja-JP': {
    presetsTitle: 'よくある家庭プリセット',
    presetLabels: {
      primary_balanced: { title: '小学生バランス型', subtitle: '1人・4講座・収入比約10%' },
      two_kids_overspend: { title: '2人兄弟・過密受講', subtitle: '兄弟10%割引・15%超警告' },
      preschool_interest: { title: '未就学・習い事中心', subtitle: '学期制・趣味3講座' },
      no_courses: { title: '受講なし対照', subtitle: 'ゼロ支出ベースライン' },
    },
    resetBtn: '初期値に戻す',
    clearBtn: '全講座をクリア',
    copyReport: 'レポートをコピー',
    familySectionTitle: '家族人数・料金方式の設定',
    childCountLabel: '受講する子どもの人数',
    childUnit: '人',
    ageStageLabel: '主な年齢区分',
    ageStages: {
      preschool: { title: '3〜6歳 未就学', hint: '芸術・運動の導入期' },
      primary_low: { title: '7〜9歳 小学校低学年', hint: '基礎学習＋習い事定着' },
      primary_high: { title: '10〜12歳 小学校高学年', hint: '進学補強＋検定・プログラミング' },
      middle_high: { title: '13〜18歳 中高生', hint: '受験対策中心・単価高め' },
    },
    billingModeLabel: '料金計算モード',
    billingModes: {
      per_lesson: {
        title: '1回(コマ)あたり',
        unitLabel: '/回',
        desc: '単価 × 週回数 × 年間授業週数',
      },
      per_semester: {
        title: '学期あたり',
        unitLabel: '/学期',
        desc: '学期授業料 × 2学期（春・秋）',
      },
      per_year: {
        title: '年間パック',
        unitLabel: '/年',
        desc: '年間一括料金をそのまま計上',
      },
    },
    weeksPerYearLabel: '年間授業週数',
    weeksUnit: '週',
    semesterNote: '年2学期（各約20週、計40週）として換算されます。',
    incomeLabel: '世帯手取り月収',
    incomeHint: '収入比率と15%超過アラートの判定に使用（0で比率判定を省略）',
    siblingDiscountLabel: '兄弟・姉妹同時割引',
    siblingDiscountDesc: '2人以上の同時受講で月謝・授業料が5%〜15%割引になるケースを反映',
    siblingYes: '割引を適用',
    siblingNo: '割引なし',
    siblingRateLabel: '割引率（%）',
    siblingSingleChildHint: '兄弟割引は子どもが2人以上の場合のみ適用されます。',
    coursesSectionTitle: '講座カテゴリと単価設定',
    coursesSectionHint: '講座数0で未受講。「学習系」と「習い事系」に自動分類して比較します',
    courseNames: {
      academic_tutoring: { title: '学習塾・補習', desc: '算数・国語・理科などの教科学習' },
      english: { title: '英語・英会話', desc: '会話・多読・検定対策など' },
      coding: { title: 'プログラミング', desc: 'Scratch・Python・情報系' },
      piano: { title: 'ピアノ・楽器', desc: '個人・少人数の音楽レッスン' },
      art: { title: '絵画・書道', desc: 'デッサン・造形・習字' },
      sports: { title: 'スポーツ・水泳', desc: '水泳・球技・体操教室' },
      dance: { title: 'ダンス・バレエ', desc: 'クラシック・ストリート等' },
    },
    groupLabels: { academic: '学習系', interest: '習い事系' },
    classCountCol: '講座数',
    weeklyLessonsCol: '週回数',
    unitPriceCol: unit => `単価 (${unit})`,
    subtotalCol: '1人年額(割引前)',
    fillRefPricesBtn: '現在の料金方式で参考単価を入力',
    extrasSectionTitle: '季節講習・教材・送迎費（子ども1人・年額）',
    holidayCampLabel: '夏期・冬期講習費（年額/人）',
    holidayCampHint: '夏期・冬期の集中講座や合宿・特別講習費',
    materialsLabel: '教材費・検定受験料（年額/人）',
    materialsHint: 'テキスト代・楽器消耗品・コンクールや級位検定料',
    commuteLabel: '送迎交通費（年額/人）',
    commuteHint: 'ガソリン代・電車バス・待機中の駐車料金など',
    overspendBannerTitle: pct => `予算超過警告：年間教育費が世帯年収の ${pct}%（上限 ${OVERSPEND_THRESHOLD_PCT}% 超過）`,
    overspendBannerBody: (annualCost, annualIncome) =>
      `年間総額 ${annualCost} は世帯年収 ${annualIncome} に対して負担が大きめです。下の「厳選3講座」や「削減効果ランキング」を参考に整理をおすすめします。`,
    kpiTotalTitle: '年間習い事総額',
    kpiTotalSub: (monthly, discountSaved) =>
      `月平均 ${monthly}${discountSaved !== '0.00' ? ` · 兄弟割引 -${discountSaved}` : ''}`,
    kpiPerChildTitle: '子ども1人あたり年額',
    kpiPerChildSub: (children, weeklyLessons) =>
      `${children}人 · 1人あたり週${weeklyLessons}コマ`,
    kpiIncomeShareTitle: '世帯年収に対する比率',
    kpiIncomeShareSub: annualIncome =>
      annualIncome !== '0.00' ? `世帯年収 ${annualIncome}` : '世帯収入未入力',
    alertLabels: {
      zero: '支出ゼロ',
      healthy: '適正範囲 (≤10%)',
      moderate: 'やや高め (10%–15%)',
      overspending: '予算超過 (>15%)',
    },
    kpiGroupSplitTitle: '学習系 vs 習い事系比率',
    kpiGroupSplitSub: (academic, interest) => `学習 ${academic} / 習い事 ${interest}`,
    breakdownTitle: '年間費用の内訳',
    groupSplitBarTitle: '正味授業料の構成比：学習系 vs 習い事系',
    breakdownLabels: {
      academicTuition: '学習系授業料（割引後）',
      interestTuition: '習い事系授業料（割引後）',
      holidayCamp: '夏期・冬期集中講習',
      materialsAndExam: '教材費・検定受験料',
      commute: '送迎交通費',
    },
    comparisonTitle: '3パターン比較プラン',
    comparisonSubtitle: '全受講・厳選3講座・習い事のみの年間費用・週間コマ数・収入比率を横並び比較',
    planLabels: {
      all_enrolled: { title: '全受講プラン（現在）', badge: '現在の設定' },
      top_three: { title: '厳選3講座プラン', badge: 'コスパ重視' },
      interest_only: { title: '習い事のみプラン', badge: '負担軽減' },
    },
    planCoursesLabel: '対象講座',
    planNoCourseText: '該当なし',
    planCostLabel: '年間総額',
    planPerChildLabel: '1人あたり',
    planWeeklyLabel: '週コマ数/人',
    planIncomeShareLabel: '年収比率',
    planSavingsBadge: amount => `年間 -${amount}`,
    lessonsPerWeekUnit: 'コマ/週',
    semesterTitle: '学期別 資金準備スケジュール',
    semesterColName: '学期区分',
    semesterColTuition: '通常授業料(割引後)',
    semesterColCamp: '季節講習費',
    semesterColExtras: '教材・送迎費',
    semesterColTotal: '学期合計',
    semesterColMonthly: '月間積立目安(6ヶ月)',
    semesterColShare: '年間割合',
    semesterNames: {
      1: '第1学期（春・夏期）',
      2: '第2学期（秋・冬期）',
    },
    semesterTotalRow: '年間合計（2学期の合計）',
    dropRankingTitle: '1講座削減した場合の節約額ランキング（降順）',
    dropRankingSubtitle: '予算圧縮が必要な場合、継続度が低く単価が高い講座から見直すのが効果的です',
    dropEmptyHint: '現在受講中の講座はありません。',
    dropSaveCol: '1講座削減の年間節約額',
    dropDetailCol: (tuitionSaved, extraSaved, newPct) =>
      `授業料 ${tuitionSaved} + 諸費用按分 ${extraSaved} · 削減後収入比 ${newPct}%`,
    adviceTitle: '計画サマリーと節約アドバイス',
    adviceOverspend: (pct, overAmount) =>
      `現在の支出は世帯年収の ${pct}%（推奨上限 ${OVERSPEND_THRESHOLD_PCT}% を約 ${overAmount} 超過）。緊急予備資金や老後資金を圧迫しないよう、3講座以内への絞り込みをおすすめします。`,
    adviceHealthy: pct =>
      `現在の支出は世帯年収の ${pct}% で、${OVERSPEND_THRESHOLD_PCT}% 以下の無理のない範囲に収まっています。`,
    adviceStickWith:
      '子どもが本当に楽しんで続けられる2〜3講座を優先しましょう。途中離脱による年間パックの埋没費用が最大の無駄になるため、体験・初期期間で見極めることが大切です。',
    adviceCampTip:
      '夏期・冬期講習は1コマ単価がお得に見えても、教材費・送迎費が重なると総額が跳ね上がります。必ず通常授業料と合算した年間総額を算出してから申し込みましょう。',
    disclaimer:
      '※ 教室の料金体系・講習回数・兄弟割引条件は地域やスクールにより異なります。試算結果は家計計画の目安としてご活用ください。',
    relatedToolsLabel: '関連する教育・家計ツール：',
    eduFundLink: '教育資金積立プランナー',
    childRaisingLink: '子育て費用計算機',
    monthlyBudgetLink: '家計月次予算プランナー',
    errors: {
      INVALID_CHILD_COUNT: '子どもの人数は1〜10の整数で入力してください。',
      INVALID_WEEKS: '年間授業週数は1〜52の整数で入力してください。',
      INVALID_COURSE_INPUT: '講座数・週回数・単価に無効な値が含まれています。',
      NEGATIVE_EXTRA_COST: '季節講習・教材費・送迎費に負の値は入力できません。',
      INVALID_DISCOUNT_RATE: '兄弟割引率は0%〜100%の範囲で入力してください。',
      INVALID_INCOME: '世帯月収が不正または上限を超えています。',
      OUT_OF_RANGE: '入力金額が上限（200万）を超えています。',
    },
    reportTitle: '習い事・塾 年間費用計画レポート',
    perYearUnit: '/年',
  },
}

const ALERT_BADGE_CLASS: Record<BudgetAlertLevel, string> = {
  zero: 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700',
  healthy: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
  moderate: 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
  overspending: 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800',
}

function cloneRawInput(input: ExtracurricularRawInput): ExtracurricularRawInput {
  return {
    ...input,
    courses: input.courses.map(c => ({ ...c })),
  }
}

export default function ExtracurricularTuitionPlanner() {
  const { language } = useI18n()
  const ui = UI_COPY[language]

  const [rawInput, setRawInput] = useState<ExtracurricularRawInput>(() =>
    cloneRawInput(DEFAULT_PRESET.input)
  )
  const [activePreset, setActivePreset] = useState<PlannerPreset['id'] | null>(
    DEFAULT_PRESET.id
  )

  const parsed = useMemo(
    () => parseAndCalculateExtracurricularTuition(rawInput),
    [rawInput]
  )

  const result = 'data' in parsed ? parsed.data : null
  const errorMessage = 'error' in parsed ? ui.errors[parsed.error] : null

  const applyPreset = (preset: PlannerPreset) => {
    setActivePreset(preset.id)
    setRawInput(cloneRawInput(preset.input))
  }

  const handleBillingModeChange = (nextMode: BillingMode) => {
    if (nextMode === rawInput.billingMode) return
    const weeks = Math.max(1, Number(rawInput.weeksPerYear) || 40)
    setActivePreset(null)
    setRawInput(prev => ({
      ...prev,
      billingMode: nextMode,
      courses: prev.courses.map(c => {
        const priceNum = Number(c.unitPrice)
        const lessonsNum = Number(c.weeklyLessons) || 1
        if (!Number.isFinite(priceNum) || priceNum < 0) return c
        const converted = convertCoursePriceBetweenModes(
          priceNum,
          lessonsNum,
          weeks,
          prev.billingMode,
          nextMode
        )
        return { ...c, unitPrice: String(converted) }
      }),
    }))
  }

  const handleFillReferencePrices = () => {
    setActivePreset(null)
    setRawInput(prev => ({
      ...prev,
      courses: prev.courses.map(c => ({
        ...c,
        unitPrice: String(DEFAULT_REFERENCE_PRICES[c.id][prev.billingMode]),
      })),
    }))
  }

  const handleCourseFieldChange = (
    courseId: CourseCategoryId,
    field: 'classCount' | 'weeklyLessons' | 'unitPrice',
    value: string
  ) => {
    setActivePreset(null)
    setRawInput(prev => ({
      ...prev,
      courses: prev.courses.map(c =>
        c.id === courseId ? { ...c, [field]: value } : c
      ),
    }))
  }

  const copyReportText = useMemo(() => {
    if (!result) return ''
    const lines: string[] = [
      `【${ui.reportTitle}】`,
      `${ui.childCountLabel}: ${result.childCount} · ${ui.ageStages[result.ageStage].title} · ${ui.billingModes[result.billingMode].title}`,
      `${ui.kpiTotalTitle}: ${formatMoney(result.annualTotalCost)} (${ui.kpiPerChildTitle}: ${formatMoney(result.perChildAnnualCost)})`,
      `${ui.kpiIncomeShareTitle}: ${result.incomeSharePct}% (${ui.alertLabels[result.budgetAlertLevel]})`,
      `${ui.kpiGroupSplitTitle}: ${result.academicSharePct}% / ${result.interestSharePct}%`,
      '',
      `--- ${ui.comparisonTitle} ---`,
      ...result.comparisonPlans.map(
        p =>
          `${ui.planLabels[p.id].title}: ${formatMoney(p.annualCost)} | ${p.weeklyLessonsPerChild} ${ui.lessonsPerWeekUnit} | ${p.incomeSharePct}%`
      ),
      '',
      `--- ${ui.semesterTitle} ---`,
      ...result.semesterSchedule.map(
        s =>
          `${ui.semesterNames[s.semesterIndex]}: ${formatMoney(s.semesterTotal)} (${ui.semesterColMonthly}: ${formatMoney(s.monthlyReserve)})`
      ),
    ]
    if (result.dropCourseRankings.length > 0) {
      lines.push('', `--- ${ui.dropRankingTitle} ---`)
      result.dropCourseRankings.forEach((d, idx) => {
        lines.push(
          `${idx + 1}. ${ui.courseNames[d.courseId].title}: -${formatMoney(d.annualSavings)} (${d.newIncomeSharePct}%)`
        )
      })
    }
    return lines.join('\n')
  }, [result, ui])

  const unitLabel = ui.billingModes[rawInput.billingMode].unitLabel
  const childCountNum = Math.max(1, Number(rawInput.childCount) || 1)
  const overspendFloor = result
    ? Math.max(0, result.annualTotalCost - result.householdAnnualIncome * (OVERSPEND_THRESHOLD_PCT / 100))
    : 0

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

        {/* Inputs: Family & Billing */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-5">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-orange-500" />
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {ui.familySectionTitle}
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
                min={1}
                max={10}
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
                          : 'border-gray-200 dark:border-gray-700 hover:border-gray-300'
                      }`}
                    >
                      <div
                        className={`text-xs font-semibold ${
                          active
                            ? 'text-orange-600 dark:text-orange-400'
                            : 'text-gray-800 dark:text-gray-200'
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

          {/* Billing Mode + Weeks + Income */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-gray-100 dark:border-gray-800">
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.billingModeLabel}
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {BILLING_MODE_ORDER.map(mode => {
                  const active = rawInput.billingMode === mode
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => handleBillingModeChange(mode)}
                      className={`py-2 px-2 text-xs rounded-lg border transition-colors ${
                        active
                          ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 font-medium'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300'
                      }`}
                    >
                      {ui.billingModes[mode].title}
                    </button>
                  )
                })}
              </div>
              <p className="mt-1.5 text-[11px] text-gray-400">
                {ui.billingModes[rawInput.billingMode].desc}
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.weeksPerYearLabel}
              </label>
              <div className="flex gap-1.5 mb-2">
                {[36, 40, 44, 48].map(w => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => {
                      setActivePreset(null)
                      setRawInput(prev => ({ ...prev, weeksPerYear: String(w) }))
                    }}
                    className={`flex-1 py-1 text-xs rounded-md border transition-colors ${
                      rawInput.weeksPerYear === String(w)
                        ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 font-medium'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    {w} {ui.weeksUnit}
                  </button>
                ))}
              </div>
              <input
                type="number"
                min={1}
                max={52}
                step={1}
                disabled={rawInput.billingMode !== 'per_lesson'}
                value={rawInput.weeksPerYear}
                onChange={e => {
                  setActivePreset(null)
                  setRawInput(prev => ({ ...prev, weeksPerYear: e.target.value }))
                }}
                className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
              />
              {rawInput.billingMode !== 'per_lesson' && (
                <p className="mt-1 text-[11px] text-gray-400">{ui.semesterNote}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.incomeLabel}
              </label>
              <input
                type="number"
                min={0}
                step={500}
                value={rawInput.householdMonthlyIncome}
                onChange={e => {
                  setActivePreset(null)
                  setRawInput(prev => ({
                    ...prev,
                    householdMonthlyIncome: e.target.value,
                  }))
                }}
                className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
              />
              <p className="mt-1 text-[11px] text-gray-400">{ui.incomeHint}</p>
            </div>
          </div>

          {/* Sibling Discount */}
          <div className="pt-2 border-t border-gray-100 dark:border-gray-800 space-y-3">
            <div className="p-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-800/50 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-1.5">
                  <Percent className="w-3.5 h-3.5 text-orange-500" />
                  {ui.siblingDiscountLabel}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.siblingDiscountDesc}
                </div>
              </div>
              <div className="flex gap-1.5">
                {[true, false].map(flag => {
                  const active = rawInput.siblingDiscountEnabled === flag
                  return (
                    <button
                      key={String(flag)}
                      type="button"
                      onClick={() => {
                        setActivePreset(null)
                        setRawInput(prev => ({
                          ...prev,
                          siblingDiscountEnabled: flag,
                        }))
                      }}
                      className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${
                        active
                          ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 font-medium'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                      }`}
                    >
                      {flag ? ui.siblingYes : ui.siblingNo}
                    </button>
                  )
                })}
              </div>
            </div>

            {rawInput.siblingDiscountEnabled && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    {ui.siblingRateLabel}
                  </label>
                  <div className="flex gap-1.5 mb-2">
                    {[5, 10, 15, 20].map(r => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => {
                          setActivePreset(null)
                          setRawInput(prev => ({
                            ...prev,
                            siblingDiscountRatePct: String(r),
                          }))
                        }}
                        className={`flex-1 py-1 text-xs rounded-md border transition-colors ${
                          rawInput.siblingDiscountRatePct === String(r)
                            ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 font-medium'
                            : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                        }`}
                      >
                        {r}%
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={1}
                    value={rawInput.siblingDiscountRatePct}
                    onChange={e => {
                      setActivePreset(null)
                      setRawInput(prev => ({
                        ...prev,
                        siblingDiscountRatePct: e.target.value,
                      }))
                    }}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                  />
                </div>
                {childCountNum < 2 && (
                  <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-xs text-amber-800 dark:text-amber-300">
                    {ui.siblingSingleChildHint}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Courses Matrix */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-orange-500" />
                <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {ui.coursesSectionTitle}
                </h2>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {ui.coursesSectionHint}
              </p>
            </div>
            <button
              type="button"
              onClick={handleFillReferencePrices}
              className="text-xs text-orange-600 dark:text-orange-400 hover:underline font-medium"
            >
              {ui.fillRefPricesBtn}
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                  <th className="py-2 pr-3 font-medium">{ui.coursesSectionTitle}</th>
                  <th className="py-2 px-2 font-medium w-28">{ui.classCountCol}</th>
                  <th className="py-2 px-2 font-medium w-28">{ui.weeklyLessonsCol}</th>
                  <th className="py-2 px-2 font-medium w-36">{ui.unitPriceCol(unitLabel)}</th>
                  <th className="py-2 pl-2 text-right font-medium w-32">{ui.subtotalCol}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {rawInput.courses.map((course, idx) => {
                  const group = COURSE_GROUP_MAP[course.id]
                  const parsedCourse = result?.courses[idx]
                  const active = (Number(course.classCount) || 0) > 0
                  return (
                    <tr
                      key={course.id}
                      className={active ? '' : 'opacity-65 bg-gray-50/40 dark:bg-gray-900/40'}
                    >
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-gray-900 dark:text-gray-100">
                            {ui.courseNames[course.id].title}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 text-[10px] rounded font-medium ${
                              group === 'academic'
                                ? 'bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800'
                                : 'bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800'
                            }`}
                          >
                            {ui.groupLabels[group]}
                          </span>
                        </div>
                        <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                          {ui.courseNames[course.id].desc}
                        </div>
                      </td>
                      <td className="py-2.5 px-2">
                        <input
                          type="number"
                          min={0}
                          max={20}
                          step={1}
                          value={course.classCount}
                          onChange={e =>
                            handleCourseFieldChange(course.id, 'classCount', e.target.value)
                          }
                          className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                        />
                      </td>
                      <td className="py-2.5 px-2">
                        <input
                          type="number"
                          min={0}
                          max={40}
                          step={0.5}
                          value={course.weeklyLessons}
                          onChange={e =>
                            handleCourseFieldChange(course.id, 'weeklyLessons', e.target.value)
                          }
                          className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                        />
                      </td>
                      <td className="py-2.5 px-2">
                        <input
                          type="number"
                          min={0}
                          step={10}
                          value={course.unitPrice}
                          onChange={e =>
                            handleCourseFieldChange(course.id, 'unitPrice', e.target.value)
                          }
                          className="w-full px-2.5 py-1.5 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                        />
                      </td>
                      <td className="py-2.5 pl-2 text-right font-semibold text-gray-900 dark:text-gray-100 tabular-nums">
                        {parsedCourse ? formatMoney(parsedCourse.categoryAnnualGrossPerChild) : '--'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Extra Costs */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Coins className="w-4 h-4 text-orange-500" />
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {ui.extrasSectionTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.holidayCampLabel}
              </label>
              <input
                type="number"
                min={0}
                step={100}
                value={rawInput.holidayCampCostPerChild}
                onChange={e => {
                  setActivePreset(null)
                  setRawInput(prev => ({
                    ...prev,
                    holidayCampCostPerChild: e.target.value,
                  }))
                }}
                className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
              />
              <p className="mt-1 text-[11px] text-gray-400">{ui.holidayCampHint}</p>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.materialsLabel}
              </label>
              <input
                type="number"
                min={0}
                step={100}
                value={rawInput.materialsAndExamCostPerChild}
                onChange={e => {
                  setActivePreset(null)
                  setRawInput(prev => ({
                    ...prev,
                    materialsAndExamCostPerChild: e.target.value,
                  }))
                }}
                className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
              />
              <p className="mt-1 text-[11px] text-gray-400">{ui.materialsHint}</p>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.commuteLabel}
              </label>
              <input
                type="number"
                min={0}
                step={100}
                value={rawInput.commuteCostPerChild}
                onChange={e => {
                  setActivePreset(null)
                  setRawInput(prev => ({
                    ...prev,
                    commuteCostPerChild: e.target.value,
                  }))
                }}
                className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
              />
              <p className="mt-1 text-[11px] text-gray-400">{ui.commuteHint}</p>
            </div>
          </div>
        </div>

        {/* Error Banner */}
        {errorMessage && (
          <div className="flex items-center gap-2.5 p-4 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Results */}
        {result && (
          <>
            {/* Overspend Warning Banner */}
            {result.isOverspending && (
              <div className="flex items-start gap-3 p-4 rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200">
                <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                <div className="space-y-1 text-xs">
                  <div className="font-semibold text-sm">
                    {ui.overspendBannerTitle(result.incomeSharePct)}
                  </div>
                  <p className="leading-relaxed">
                    {ui.overspendBannerBody(
                      formatMoney(result.annualTotalCost),
                      formatMoney(result.householdAnnualIncome)
                    )}
                  </p>
                </div>
              </div>
            )}

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mb-1">
                  <span>{ui.kpiTotalTitle}</span>
                  <Wallet className="w-4 h-4 text-orange-500" />
                </div>
                <div className="text-2xl font-bold text-orange-600 dark:text-orange-400 tabular-nums">
                  {formatMoney(result.annualTotalCost)}
                </div>
                <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiTotalSub(
                    formatMoney(result.monthlyAverageCost),
                    formatMoney(result.siblingDiscountAmount)
                  )}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mb-1">
                  <span>{ui.kpiPerChildTitle}</span>
                  <GraduationCap className="w-4 h-4 text-sky-500" />
                </div>
                <div className="text-2xl font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                  {formatMoney(result.perChildAnnualCost)}
                </div>
                <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiPerChildSub(result.childCount, result.totalWeeklyLessonsPerChild)}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mb-1">
                  <span>{ui.kpiIncomeShareTitle}</span>
                  <span
                    className={`px-2 py-0.5 text-[10px] font-medium rounded-full border ${
                      ALERT_BADGE_CLASS[result.budgetAlertLevel]
                    }`}
                  >
                    {ui.alertLabels[result.budgetAlertLevel]}
                  </span>
                </div>
                <div
                  className={`text-2xl font-bold tabular-nums ${
                    result.isOverspending
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {result.incomeSharePct}%
                </div>
                <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiIncomeShareSub(formatMoney(result.householdAnnualIncome))}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mb-1">
                  <span>{ui.kpiGroupSplitTitle}</span>
                  <Layers className="w-4 h-4 text-purple-500" />
                </div>
                <div className="text-2xl font-bold text-purple-600 dark:text-purple-400 tabular-nums">
                  {result.academicSharePct}% / {result.interestSharePct}%
                </div>
                <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiGroupSplitSub(
                    formatMoney(result.academicTuitionNet),
                    formatMoney(result.interestTuitionNet)
                  )}
                </div>
              </div>
            </div>

            {/* Breakdown + 3-Plan Comparison */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Cost Breakdown */}
              <div className="lg:col-span-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-5">
                <div className="flex items-center gap-2">
                  <Coins className="w-4 h-4 text-orange-500" />
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.breakdownTitle}
                  </h3>
                </div>

                {/* Academic vs Interest split bar */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-400">
                    <span>{ui.groupSplitBarTitle}</span>
                    <span className="tabular-nums font-medium">
                      {result.academicSharePct}% / {result.interestSharePct}%
                    </span>
                  </div>
                  <div className="w-full h-3 rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800 flex">
                    <div
                      className="bg-sky-500 h-full transition-all"
                      style={{ width: `${result.academicSharePct}%` }}
                    />
                    <div
                      className="bg-purple-500 h-full transition-all"
                      style={{ width: `${result.interestSharePct}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap gap-4 text-[11px] text-gray-600 dark:text-gray-400">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-sky-500" />
                      {ui.groupLabels.academic}: {formatMoney(result.academicTuitionNet)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-purple-500" />
                      {ui.groupLabels.interest}: {formatMoney(result.interestTuitionNet)}
                    </span>
                  </div>
                </div>

                {/* Breakdown bars */}
                <div className="space-y-2.5">
                  {result.breakdown.map(item => (
                    <div key={item.key} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-gray-700 dark:text-gray-300">
                          {ui.breakdownLabels[item.key]}
                        </span>
                        <span className="font-semibold text-gray-900 dark:text-gray-100 tabular-nums">
                          {formatMoney(item.amount)}{' '}
                          <span className="text-[11px] font-normal text-gray-500">
                            ({item.sharePct}%)
                          </span>
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-orange-500/80 transition-all"
                          style={{ width: `${Math.min(100, item.sharePct)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Three Combination Plans */}
              <div className="lg:col-span-7 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
                <div>
                  <div className="flex items-center gap-2">
                    <TrendingDown className="w-4 h-4 text-emerald-500" />
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {ui.comparisonTitle}
                    </h3>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.comparisonSubtitle}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {result.comparisonPlans.map(plan => {
                    const isCurrent = plan.id === 'all_enrolled'
                    return (
                      <div
                        key={plan.id}
                        className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                          isCurrent
                            ? 'border-orange-400 dark:border-orange-700 bg-orange-50/50 dark:bg-orange-950/20'
                            : 'border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-800/40'
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="text-xs font-bold text-gray-900 dark:text-gray-100">
                              {ui.planLabels[plan.id].title}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 text-[10px] rounded font-medium ${
                                isCurrent
                                  ? 'bg-orange-100 dark:bg-orange-900/50 text-orange-700 dark:text-orange-300'
                                  : 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300'
                              }`}
                            >
                              {ui.planLabels[plan.id].badge}
                            </span>
                          </div>

                          <div className="text-xl font-bold text-gray-900 dark:text-gray-100 tabular-nums">
                            {formatMoney(plan.annualCost)}
                            <span className="text-[11px] font-normal text-gray-500 ml-1">
                              {ui.perYearUnit}
                            </span>
                          </div>

                          {plan.annualSavingsVsAll > 0 && (
                            <div className="inline-block px-2 py-0.5 text-[11px] font-medium rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                              {ui.planSavingsBadge(formatMoney(plan.annualSavingsVsAll))}
                            </div>
                          )}

                          <div className="space-y-1 pt-2 border-t border-gray-200/70 dark:border-gray-700/70 text-[11px]">
                            <div className="flex justify-between">
                              <span className="text-gray-500 dark:text-gray-400">
                                {ui.planPerChildLabel}
                              </span>
                              <span className="font-medium text-gray-800 dark:text-gray-200 tabular-nums">
                                {formatMoney(plan.perChildAnnualCost)}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-500 dark:text-gray-400">
                                {ui.planWeeklyLabel}
                              </span>
                              <span className="font-medium text-gray-800 dark:text-gray-200 tabular-nums">
                                {plan.weeklyLessonsPerChild} {ui.lessonsPerWeekUnit}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-gray-500 dark:text-gray-400">
                                {ui.planIncomeShareLabel}
                              </span>
                              <span
                                className={`font-semibold tabular-nums ${
                                  plan.incomeSharePct > OVERSPEND_THRESHOLD_PCT
                                    ? 'text-red-600 dark:text-red-400'
                                    : 'text-emerald-600 dark:text-emerald-400'
                                }`}
                              >
                                {plan.incomeSharePct}%
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="text-[11px] text-gray-500 dark:text-gray-400 pt-1">
                          <span className="font-medium">{ui.planCoursesLabel}: </span>
                          {plan.keptCourseIds.length > 0
                            ? plan.keptCourseIds
                                .map(id => ui.courseNames[id].title)
                                .join(' · ')
                            : ui.planNoCourseText}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Semester Schedule & Drop-Course Ranking */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Semester Schedule */}
              <div className="lg:col-span-7 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-orange-500" />
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.semesterTitle}
                  </h3>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                        <th className="py-2 pr-2 font-medium">{ui.semesterColName}</th>
                        <th className="py-2 px-2 text-right font-medium">{ui.semesterColTuition}</th>
                        <th className="py-2 px-2 text-right font-medium">{ui.semesterColCamp}</th>
                        <th className="py-2 px-2 text-right font-medium">{ui.semesterColExtras}</th>
                        <th className="py-2 px-2 text-right font-medium">{ui.semesterColTotal}</th>
                        <th className="py-2 px-2 text-right font-medium">{ui.semesterColMonthly}</th>
                        <th className="py-2 pl-2 text-right font-medium">{ui.semesterColShare}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      {result.semesterSchedule.map(row => (
                        <tr key={row.semesterIndex}>
                          <td className="py-2.5 pr-2 font-medium text-gray-900 dark:text-gray-100">
                            {ui.semesterNames[row.semesterIndex]}
                          </td>
                          <td className="py-2.5 px-2 text-right tabular-nums text-gray-700 dark:text-gray-300">
                            {formatMoney(row.tuitionNet)}
                          </td>
                          <td className="py-2.5 px-2 text-right tabular-nums text-gray-700 dark:text-gray-300">
                            {formatMoney(row.holidayCamp)}
                          </td>
                          <td className="py-2.5 px-2 text-right tabular-nums text-gray-700 dark:text-gray-300">
                            {formatMoney(row.materialsAndCommute)}
                          </td>
                          <td className="py-2.5 px-2 text-right tabular-nums font-bold text-orange-600 dark:text-orange-400">
                            {formatMoney(row.semesterTotal)}
                          </td>
                          <td className="py-2.5 px-2 text-right tabular-nums text-gray-700 dark:text-gray-300">
                            {formatMoney(row.monthlyReserve)}
                          </td>
                          <td className="py-2.5 pl-2 text-right tabular-nums text-gray-500 dark:text-gray-400">
                            {row.sharePct}%
                          </td>
                        </tr>
                      ))}
                      <tr className="bg-gray-50 dark:bg-gray-800/60 font-semibold">
                        <td className="py-2.5 pr-2 text-gray-900 dark:text-gray-100">
                          {ui.semesterTotalRow}
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums text-gray-900 dark:text-gray-100">
                          {formatMoney(result.tuitionNetTotal)}
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums text-gray-900 dark:text-gray-100">
                          {formatMoney(result.holidayCampTotal)}
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums text-gray-900 dark:text-gray-100">
                          {formatMoney(result.materialsAndExamTotal + result.commuteTotal)}
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums text-orange-600 dark:text-orange-400">
                          {formatMoney(result.annualTotalCost)}
                        </td>
                        <td className="py-2.5 px-2 text-right tabular-nums text-gray-900 dark:text-gray-100">
                          {formatMoney(result.monthlyAverageCost)}
                        </td>
                        <td className="py-2.5 pl-2 text-right tabular-nums text-gray-900 dark:text-gray-100">
                          {result.annualTotalCost > 0 ? '100%' : '0%'}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Drop One Course Ranking */}
              <div className="lg:col-span-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Scissors className="w-4 h-4 text-rose-500" />
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {ui.dropRankingTitle}
                    </h3>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.dropRankingSubtitle}
                  </p>
                </div>

                {result.dropCourseRankings.length === 0 ? (
                  <div className="p-4 rounded-lg bg-gray-50 dark:bg-gray-800/50 text-xs text-gray-500 dark:text-gray-400">
                    {ui.dropEmptyHint}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {result.dropCourseRankings.map((item, idx) => {
                      const topSavings = result.dropCourseRankings[0].annualSavings
                      const barPct =
                        topSavings > 0
                          ? Math.round((item.annualSavings / topSavings) * 100)
                          : 0
                      return (
                        <div
                          key={item.courseId}
                          className="p-3 rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-gray-900 dark:text-gray-100">
                              #{idx + 1} {ui.courseNames[item.courseId].title}
                            </span>
                            <span className="font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                              -{formatMoney(item.annualSavings)} {ui.perYearUnit}
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-emerald-500"
                              style={{ width: `${barPct}%` }}
                            />
                          </div>
                          <div className="text-[11px] text-gray-500 dark:text-gray-400">
                            {ui.dropDetailCol(
                              formatMoney(item.singleClassTuitionNetSaved),
                              formatMoney(item.proportionalExtraSaved),
                              item.newIncomeSharePct
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Conclusions & Advice */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-orange-500" />
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {ui.adviceTitle}
                </h3>
              </div>

              <div
                className={`flex items-start gap-2.5 p-3 rounded-lg text-xs leading-relaxed border ${
                  result.isOverspending
                    ? 'bg-red-50 dark:bg-red-950/30 text-red-900 dark:text-red-200 border-red-200 dark:border-red-900/50'
                    : 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200 border-emerald-200 dark:border-emerald-900/50'
                }`}
              >
                {result.isOverspending ? (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-500" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-500" />
                )}
                <span>
                  {result.isOverspending
                    ? ui.adviceOverspend(result.incomeSharePct, formatMoney(overspendFloor))
                    : ui.adviceHealthy(result.incomeSharePct)}
                </span>
              </div>

              <div className="flex items-start gap-2.5 p-3 rounded-lg text-xs leading-relaxed bg-gray-50 dark:bg-gray-800/60 text-gray-700 dark:text-gray-300">
                <CheckCircle2 className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                <span>{ui.adviceStickWith}</span>
              </div>

              <div className="flex items-start gap-2.5 p-3 rounded-lg text-xs leading-relaxed bg-gray-50 dark:bg-gray-800/60 text-gray-700 dark:text-gray-300">
                <Coins className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
                <span>{ui.adviceCampTip}</span>
              </div>

              <p className="text-[11px] text-gray-500 dark:text-gray-400 pt-1">
                {ui.disclaimer}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-gray-100 dark:border-gray-800 text-xs">
                <span className="text-gray-500 dark:text-gray-400">
                  {ui.relatedToolsLabel}
                </span>
                <Link
                  to="/misc/education-fund-planner"
                  className="inline-flex items-center gap-1 text-orange-600 dark:text-orange-400 hover:underline font-medium"
                >
                  {ui.eduFundLink}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  to="/misc/child-raising-cost-calculator"
                  className="inline-flex items-center gap-1 text-orange-600 dark:text-orange-400 hover:underline font-medium"
                >
                  {ui.childRaisingLink}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  to="/misc/monthly-budget-planner"
                  className="inline-flex items-center gap-1 text-orange-600 dark:text-orange-400 hover:underline font-medium"
                >
                  {ui.monthlyBudgetLink}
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
