import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  CIVIL_EXAM_PRESETS,
  MAX_COURSE_FEE,
  MAX_EXAM_MOCK_FEE,
  MAX_MATERIALS_COST,
  MAX_MONTHLY_EXPENSE,
  MAX_MONTHLY_SALARY,
  MAX_PREP_MONTHS,
  MAX_TRAVEL_COST,
  MIN_PREP_MONTHS,
  SECOND_ATTEMPT_COST_MULTIPLIER,
  calculateCivilServiceExamCost,
  createDefaultCivilServiceExamInput,
  type CivilExamType,
  type CivilServiceExamErrorCode,
  type CivilServiceExamInput,
  type CivilServiceExamResult,
  type PrepModeId,
  type PrepStageId,
} from '../../lib/civilServiceExamCostPlanner'
import {
  AlertCircle,
  AlertTriangle,
  Award,
  BookOpen,
  Briefcase,
  Calculator,
  CalendarClock,
  CheckCircle2,
  Coins,
  Home,
  Info,
  Landmark,
  Layers,
  PiggyBank,
  Plane,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trash2,
  TrendingUp,
} from 'lucide-react'

interface ScenarioPreset {
  id: string
  input: CivilServiceExamInput
}

const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'self_study_budget',
    input: {
      ...createDefaultCivilServiceExamInput('provincial', 'self_study'),
      prepMonths: '8',
      monthlyLiving: '1300',
      isWorkingPrep: false,
      currentMonthlySalary: '5500',
    },
  },
  {
    id: 'online_value_combo',
    input: createDefaultCivilServiceExamInput('national', 'online_course'),
  },
  {
    id: 'bootcamp_national_long',
    input: {
      ...createDefaultCivilServiceExamInput('national', 'closed_bootcamp'),
      prepMonths: '12',
      isRemoteExam: true,
      travelCost: '1500',
      isRentingForPrep: true,
      monthlyRent: '1400',
      monthlyLiving: '1600',
      currentMonthlySalary: '6500',
    },
  },
  {
    id: 'interview_one_on_one_vip',
    input: {
      ...createDefaultCivilServiceExamInput('national', 'interview_one_on_one'),
      prepMonths: '9',
      isRemoteExam: true,
      travelCost: '1800',
      isRentingForPrep: true,
      monthlyRent: '1600',
      monthlyLiving: '1800',
      currentMonthlySalary: '8000',
    },
  },
  {
    id: 'fulltime_high_opp_cost',
    input: {
      ...createDefaultCivilServiceExamInput('provincial', 'online_course'),
      prepMonths: '9',
      isWorkingPrep: false,
      currentMonthlySalary: '12000',
      monthlyLiving: '1500',
    },
  },
  {
    id: 'second_attempt_in_service',
    input: {
      ...createDefaultCivilServiceExamInput('national', 'offline_class'),
      prepMonths: '8',
      isWorkingPrep: true,
      isSecondAttempt: true,
      isRemoteExam: true,
      travelCost: '1200',
      monthlyLiving: '1500',
      currentMonthlySalary: '7500',
    },
  },
]

const EMPTY_INPUT: CivilServiceExamInput = {
  examType: 'national',
  prepMonths: '',
  prepMode: 'online_course',
  courseFee: '',
  materialsCost: '',
  examAndMockFee: '',
  isRemoteExam: false,
  travelCost: '',
  isRentingForPrep: false,
  monthlyRent: '',
  monthlyLiving: '',
  isWorkingPrep: false,
  currentMonthlySalary: '',
  isSecondAttempt: false,
}

const QUICK_PREP_MONTHS = ['3', '6', '9', '12']

function formatCny(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
}

interface UiCopy {
  presetsTitle: string
  presetLabels: Record<string, { title: string; subtitle: string }>
  resetBtn: string
  clearBtn: string
  copyReport: string
  examAndModeTitle: string
  examTypeLabel: string
  examNames: Record<CivilExamType, string>
  examTags: Record<CivilExamType, string>
  prepModeLabel: string
  modeNames: Record<PrepModeId, string>
  modeTags: Record<PrepModeId, string>
  prepMonthsLabel: string
  monthsUnit: string
  courseFeeLabel: string
  expensesAndWorkTitle: string
  materialsCostLabel: string
  examMockFeeLabel: string
  remoteToggleLabel: string
  remoteToggleHint: string
  travelCostLabel: string
  rentToggleLabel: string
  rentToggleHint: string
  monthlyRentLabel: string
  monthlyLivingLabel: string
  workingToggleLabel: string
  workingToggleHint: string
  monthlySalaryLabel: string
  secondAttemptToggleLabel: string
  secondAttemptToggleHint: (mult: number) => string
  conclusionTitle: string
  getConclusion: (res: CivilServiceExamResult) => {
    level: 'success' | 'warning'
    headline: string
    bullets: string[]
  }
  kpiDirectTotal: string
  kpiDirectSub: (months: number, avg: string) => string
  kpiSecondAttemptTag: (extra: string, mult: number) => string
  kpiComprehensiveTotal: string
  kpiOppActiveNote: (opp: string) => string
  kpiInServiceZeroOpp: string
  kpiBestValueTitle: string
  kpiPassRateNote: (sel: number, self: number) => string
  kpiDiffSelfNote: (diff: string) => string
  kpiWorkCompareTitle: string
  kpiOppExceedsLabel: string
  kpiOppWithinLabel: string
  kpiOppRatioSub: (opp: string, ratio: number) => string
  breakdownTitle: string
  breakdownItems: {
    course: string
    materials: string
    examMock: string
    travel: string
    rent: string
    living: string
    secondAttempt: string
    total: string
  }
  stageTitle: string
  stageSubtitle: string
  stageNames: Record<PrepStageId, string>
  stageFocus: Record<PrepStageId, string>
  colStage: string
  colMonthRange: string
  colStageCourseMat: string
  colStageExamTravel: string
  colStageLivingRent: string
  colStageSecondAttempt: string
  colStageTotal: string
  colStageShare: string
  stageTotalCheck: (sum: string, total: string) => string
  modeCompareTitle: string
  modeCompareSubtitle: (months: number) => string
  colMode: string
  colCourseFee: string
  colMonthlyCourse: string
  colDirectTotal: string
  colCompTotal: string
  colDiffSelf: string
  colPassRate: string
  colCostPerGain: string
  colValueScore: string
  badgeSelected: string
  badgeCheapest: string
  badgeBestValue: string
  badgeMostExpensive: string
  bootcampDurationTip: (months: number, monthlyFee: string, costPerGain: string) => string
  workCompareTitle: string
  workCompareSubtitle: (months: number, salary: string) => string
  fullTimeCardTitle: string
  inServiceCardTitle: string
  labelDirectCost: string
  labelOppCost: string
  labelSalaryEarned: string
  labelCompCost: string
  labelNetBalance: string
  fullTimeExceedsWarning: (opp: string, direct: string) => string
  monthlyPlanTitle: string
  monthlyPlanSubtitle: (months: number) => string
  colMonth: string
  colPlanStage: string
  colMilestoneSpend: string
  colLivingRentSpend: string
  colSecondAttemptBuffer: string
  colMonthTotal: string
  colCumSpend: string
  colMonthlySaving: string
  colCumSaving: string
  disclaimer: string
  buildCopyText: (res: CivilServiceExamResult) => string
  errors: Record<CivilServiceExamErrorCode, string>
}

function getUiCopy(lang: Language): UiCopy {
  if (lang === 'en-US') {
    return {
      presetsTitle: 'Common Civil Service Prep Scenarios',
      presetLabels: {
        self_study_budget: { title: 'Self-Study Minimal', subtitle: '8m · Provincial · Lowest cost' },
        online_value_combo: { title: 'Online + Self-Study', subtitle: '9m · National · Best value' },
        bootcamp_national_long: { title: 'Closed Bootcamp · 12m', subtitle: 'Rent + remote travel' },
        interview_one_on_one_vip: { title: '1-on-1 Interview VIP', subtitle: '9m · Highest direct cost' },
        fulltime_high_opp_cost: { title: 'Full-Time High Salary', subtitle: 'Opportunity > Direct cost' },
        second_attempt_in_service: { title: '2nd Attempt In-Service', subtitle: '8m · +25% round factor' },
      },
      resetBtn: 'Reset',
      clearBtn: 'Clear',
      copyReport: 'Copy Plan Report',
      examAndModeTitle: 'Exam Track & Prep Mode',
      examTypeLabel: 'Exam Type',
      examNames: {
        national: 'National Exam (国考)',
        provincial: 'Provincial Exam (省考)',
        selected_grad: 'Selected Grad (选调生)',
        public_institution: 'Public Institution (事业单位)',
      },
      examTags: {
        national: 'Intense · ~12% base',
        provincial: 'Balanced · ~16% base',
        selected_grad: 'Targeted · ~20% base',
        public_institution: 'Frequent · ~22% base',
      },
      prepModeLabel: 'Course / Prep Format (auto-fills fee, editable)',
      modeNames: {
        self_study: 'Self-Study',
        online_course: 'Online Course',
        offline_class: 'In-Person Class',
        closed_bootcamp: 'Closed Bootcamp',
        interview_one_on_one: '1-on-1 Interview Class',
      },
      modeTags: {
        self_study: '¥0 course fee',
        online_course: 'Best budget value',
        offline_class: 'Classroom drills',
        closed_bootcamp: 'Full-board camp',
        interview_one_on_one: 'Custom coaching',
      },
      prepMonthsLabel: 'Preparation Duration (Months)',
      monthsUnit: 'm',
      courseFeeLabel: 'Course / Coaching Fee (CNY)',
      expensesAndWorkTitle: 'Materials, Travel, Living & Work Settings',
      materialsCostLabel: 'Aptitude & Essay Textbooks (CNY)',
      examMockFeeLabel: 'Registration & Mock Exams (CNY)',
      remoteToggleLabel: 'Non-Local / Out-of-Town Exam Travel',
      remoteToggleHint: 'Include transport & hotel costs for written/interview trips',
      travelCostLabel: 'Exam Travel & Lodging (CNY)',
      rentToggleLabel: 'Renting Near Study Center',
      rentToggleHint: 'Include monthly housing rent during preparation',
      monthlyRentLabel: 'Monthly Rent (CNY/mo)',
      monthlyLivingLabel: 'Monthly Living Expenses (CNY/mo)',
      workingToggleLabel: 'Studying While Working (In-Service)',
      workingToggleHint:
        'Checked = keep salary (0 forgone salary); Unchecked = full-time prep opportunity cost',
      monthlySalaryLabel: 'Current Monthly Salary (CNY/mo)',
      secondAttemptToggleLabel: 'Second Attempt (二战) Cost Factor',
      secondAttemptToggleHint: mult =>
        `Applies ${mult}× round factor (+${Math.round((mult - 1) * 100)}% buffer for updated textbooks, extra mocks & extended cycle)`,
      conclusionTitle: 'Key Findings & Strategic Advice',
      getConclusion: res => {
        const bullets: string[] = []
        const online = res.modeComparisons.find(m => m.id === 'online_course')!
        const bootcamp = res.modeComparisons.find(m => m.id === 'closed_bootcamp')!
        bullets.push(
          `Budget-friendly choice: Online Course + Self-Study totals ¥${formatCny(online.directTotalCost)} (only +¥${formatCny(online.diffVsSelfStudy)} over pure self-study), saving ¥${formatCny(Math.max(0, bootcamp.directTotalCost - online.directTotalCost))} compared with a closed bootcamp.`
        )
        if (res.workModeComparison.opportunityExceedsDirectCost) {
          bullets.push(
            `Opportunity cost alert: Full-time forgone salary (¥${formatCny(res.workModeComparison.fullTimeOpportunityCost)}) exceeds direct prep cost (¥${formatCny(res.totalDirectCost)}) by ${res.workModeComparison.opportunityToDirectRatio}×. Calculate full-time opportunity cost before resigning.`
          )
        } else {
          bullets.push(
            `Full-time vs. In-service: Full-time prep adds ¥${formatCny(res.workModeComparison.fullTimeOpportunityCost)} in forgone salary (${res.workModeComparison.opportunityToDirectRatio}× direct cost). Weigh career stability before quitting.`
          )
        }
        if (res.isSecondAttempt) {
          bullets.push(
            `Second-attempt factor (${res.secondAttemptMultiplier}×) adds ¥${formatCny(res.secondAttemptExtraCost)}. Compress duplicate course spending—reusing past aptitude/essay notes & targeting weak modules can save ~¥${formatCny(res.repeatCourseSavingsPotential)}.`
          )
        } else {
          bullets.push(
            `For any potential retake, avoid repurchasing full foundation packages—only refresh current-year policy materials, mock sets, or targeted interview drills.`
          )
        }
        return {
          level:
            res.workModeComparison.opportunityExceedsDirectCost && !res.isWorkingPrep
              ? 'warning'
              : 'success',
          headline: res.isWorkingPrep
            ? `In-Service Plan · Direct Cost ¥${formatCny(res.totalDirectCost)}`
            : res.workModeComparison.opportunityExceedsDirectCost
            ? `Opportunity Cost Alert · Comprehensive ¥${formatCny(res.totalComprehensiveCost)}`
            : `Full-Time Plan · Direct ¥${formatCny(res.totalDirectCost)} / Total ¥${formatCny(res.totalComprehensiveCost)}`,
          bullets,
        }
      },
      kpiDirectTotal: 'Total Direct Prep Cost',
      kpiDirectSub: (m, avg) => `${m} months · avg ¥${avg}/mo`,
      kpiSecondAttemptTag: (extra, mult) => `Includes ${mult}× 2nd-attempt buffer (+¥${extra})`,
      kpiComprehensiveTotal: 'Comprehensive Cost (incl. Opportunity)',
      kpiOppActiveNote: opp => `Includes ¥${opp} forgone salary`,
      kpiInServiceZeroOpp: 'In-service prep: ¥0 forgone salary',
      kpiBestValueTitle: 'Best Value & Self-Study Gap',
      kpiPassRateNote: (sel, self) => `Est. pass rate ${sel}% (Self-study ${self}%)`,
      kpiDiffSelfNote: diff => `vs. Self-study: +¥${diff}`,
      kpiWorkCompareTitle: 'Full-Time Opportunity Cost',
      kpiOppExceedsLabel: 'Exceeds Direct Cost',
      kpiOppWithinLabel: 'Within Direct Cost',
      kpiOppRatioSub: (opp, ratio) => `Forgone salary ¥${opp} (${ratio}× direct)`,
      breakdownTitle: 'Direct Cost Breakdown',
      breakdownItems: {
        course: 'Course / Coaching Fee',
        materials: 'Aptitude & Essay Materials',
        examMock: 'Registration & Mock Exams',
        travel: 'Out-of-Town Exam Travel',
        rent: 'Housing Rent Total',
        living: 'Living Expenses Total',
        secondAttempt: '2nd-Attempt Buffer (+25%)',
        total: 'Total Direct Cost',
      },
      stageTitle: '3-Stage Fund Allocation (Foundation / Reinforcement / Sprint + Interview)',
      stageSubtitle: 'Phased budget sums strictly to total direct cost',
      stageNames: {
        foundation: 'Foundation',
        reinforcement: 'Reinforcement',
        sprint_interview: 'Sprint + Interview',
      },
      stageFocus: {
        foundation: 'Aptitude modules, essay framework, core course',
        reinforcement: 'Timed drills, past papers, mock exams',
        sprint_interview: 'Exam registration, travel, interview coaching',
      },
      colStage: 'Stage',
      colMonthRange: 'Months',
      colStageCourseMat: 'Course & Materials',
      colStageExamTravel: 'Exam & Travel',
      colStageLivingRent: 'Living & Rent',
      colStageSecondAttempt: '2nd-Attempt',
      colStageTotal: 'Stage Total',
      colStageShare: 'Share',
      stageTotalCheck: (sum, total) => `Stage sum ¥${sum} = Total direct cost ¥${total}`,
      modeCompareTitle: '5-Mode Cost-Effectiveness Comparison',
      modeCompareSubtitle: m =>
        `${m}-month horizon · Self-study is cheapest, 1-on-1 is highest; closed bootcamp efficiency shifts with duration`,
      colMode: 'Prep Mode',
      colCourseFee: 'Course Fee',
      colMonthlyCourse: 'Monthly Fee',
      colDirectTotal: 'Direct Cost',
      colCompTotal: 'Comprehensive',
      colDiffSelf: 'vs Self-Study',
      colPassRate: 'Est. Pass Rate',
      colCostPerGain: 'Cost / +1% Pass',
      colValueScore: 'Value Score',
      badgeSelected: 'Selected',
      badgeCheapest: 'Cheapest',
      badgeBestValue: 'Best Value',
      badgeMostExpensive: 'Highest',
      bootcampDurationTip: (m, monthlyFee, costPerGain) =>
        `Closed Bootcamp duration sensitivity (${m} months): monthly amortized tuition is ¥${monthlyFee}/mo, and cost per +1% pass gain is ¥${costPerGain}/%. Longer prep spreads fixed camp tuition and improves absorption compared with short cramming.`,
      workCompareTitle: 'Full-Time vs. In-Service Opportunity Cost',
      workCompareSubtitle: (m, sal) => `Based on ${m} months & monthly salary ¥${sal}`,
      fullTimeCardTitle: 'Full-Time (Resign / Unemployed)',
      inServiceCardTitle: 'In-Service (Keep Job)',
      labelDirectCost: 'Direct Prep Cost',
      labelOppCost: 'Opportunity Cost (Forgone Salary)',
      labelSalaryEarned: 'Salary Earned During Prep',
      labelCompCost: 'Comprehensive Cost',
      labelNetBalance: 'Net Cash Balance After Prep Cost',
      fullTimeExceedsWarning: (opp, direct) =>
        `Alert: Full-time opportunity cost (¥${opp}) exceeds direct prep cost (¥${direct}). Evaluate in-service prep or shortening full-time leave.`,
      monthlyPlanTitle: 'Monthly Capital Preparation Schedule',
      monthlyPlanSubtitle: m => `${m}-month cash outlay vs. uniform monthly savings reserve`,
      colMonth: 'Month',
      colPlanStage: 'Stage',
      colMilestoneSpend: 'Course / Mat / Exam',
      colLivingRentSpend: 'Living & Rent',
      colSecondAttemptBuffer: '2nd Buffer',
      colMonthTotal: 'Month Outlay',
      colCumSpend: 'Cum. Outlay',
      colMonthlySaving: 'Suggested Save',
      colCumSaving: 'Cum. Saved',
      disclaimer:
        'Disclaimer: All estimates (including reference pass rates, coaching fees, and opportunity costs) are for planning reference only and do not constitute admission or financial guarantees.',
      buildCopyText: res =>
        [
          `Civil Service Exam Cost Plan (${res.prepMonths} months)`,
          `Track: ${res.examType} | Mode: ${res.prepMode} | 2nd Attempt: ${res.isSecondAttempt ? 'Yes (1.25x)' : 'No'}`,
          `Direct Cost: ¥${formatCny(res.totalDirectCost)} (Monthly avg ¥${formatCny(res.monthlyDirectAverage)})`,
          `Opportunity Cost (${res.isWorkingPrep ? 'In-service' : 'Full-time'}): ¥${formatCny(res.activeOpportunityCost)}`,
          `Comprehensive Cost: ¥${formatCny(res.totalComprehensiveCost)}`,
          `Stages: ${res.stageAllocations.map(s => `${s.id}=${formatCny(s.totalAmount)}`).join(', ')}`,
          `Disclaimer: Results are for planning reference only.`,
        ].join('\n'),
      errors: {
        empty_prep_months: 'Please enter preparation duration.',
        invalid_prep_months: 'Preparation duration must be a whole number.',
        prep_months_out_of_range: `Preparation duration must be ${MIN_PREP_MONTHS}–${MAX_PREP_MONTHS} months.`,
        empty_course_fee: 'Please enter course fee (0 allowed).',
        invalid_course_fee: 'Course fee must be a valid number.',
        course_fee_out_of_range: `Course fee must be 0–${MAX_COURSE_FEE.toLocaleString()}.`,
        empty_materials_cost: 'Please enter textbooks & materials cost.',
        invalid_materials_cost: 'Materials cost must be a valid number.',
        materials_cost_out_of_range: `Materials cost must be 0–${MAX_MATERIALS_COST.toLocaleString()}.`,
        empty_exam_mock_fee: 'Please enter registration & mock exam fee.',
        invalid_exam_mock_fee: 'Exam & mock fee must be a valid number.',
        exam_mock_fee_out_of_range: `Exam & mock fee must be 0–${MAX_EXAM_MOCK_FEE.toLocaleString()}.`,
        empty_travel_cost: 'Please enter out-of-town exam travel cost.',
        invalid_travel_cost: 'Travel cost must be a valid number.',
        travel_cost_out_of_range: `Travel cost must be 0–${MAX_TRAVEL_COST.toLocaleString()}.`,
        empty_monthly_rent: 'Please enter monthly rent.',
        invalid_monthly_rent: 'Monthly rent must be a valid number.',
        monthly_rent_out_of_range: `Monthly rent must be 0–${MAX_MONTHLY_EXPENSE.toLocaleString()}.`,
        empty_monthly_living: 'Please enter monthly living expenses.',
        invalid_monthly_living: 'Monthly living expenses must be a valid number.',
        monthly_living_out_of_range: `Monthly living expenses must be 0–${MAX_MONTHLY_EXPENSE.toLocaleString()}.`,
        empty_monthly_salary: 'Please enter current monthly salary (0 allowed).',
        invalid_monthly_salary: 'Monthly salary must be a valid number.',
        monthly_salary_out_of_range: `Monthly salary must be 0–${MAX_MONTHLY_SALARY.toLocaleString()}.`,
      },
    }
  }

  if (lang === 'ja-JP') {
    return {
      presetsTitle: 'よく使われる公務員試験対策シナリオ',
      presetLabels: {
        self_study_budget: { title: '独学ミニマム', subtitle: '8ヶ月・地方試験・最安' },
        online_value_combo: { title: 'オンライン＋独学', subtitle: '9ヶ月・国家・高コスパ' },
        bootcamp_national_long: { title: '合宿コース・12ヶ月', subtitle: '家賃＋遠征旅費込み' },
        interview_one_on_one_vip: { title: '1対1面接個別指導', subtitle: '9ヶ月・最高直接費用' },
        fulltime_high_opp_cost: { title: '専念・高収入機会費用', subtitle: '機会費用＞直接費用' },
        second_attempt_in_service: { title: '再受験・在職対策', subtitle: '8ヶ月・+25%係数' },
      },
      resetBtn: 'リセット',
      clearBtn: 'クリア',
      copyReport: '計画レポートをコピー',
      examAndModeTitle: '受験区分・受講形式の設定',
      examTypeLabel: '受験区分',
      examNames: {
        national: '国家公務員（国考）',
        provincial: '地方公務員（省考）',
        selected_grad: '選抜採用（選調生）',
        public_institution: '事業単位統一試験',
      },
      examTags: {
        national: '競争激・基準率~12%',
        provincial: '標準的・基準率~16%',
        selected_grad: '対象限定・基準率~20%',
        public_institution: '機会多・基準率~22%',
      },
      prepModeLabel: '受講形式（参考費用を自動入力・編集可）',
      modeNames: {
        self_study: '独学',
        online_course: 'オンライン講座',
        offline_class: '通学対面クラス',
        closed_bootcamp: '全寮制集中合宿',
        interview_one_on_one: '1対1面接特訓',
      },
      modeTags: {
        self_study: '講座費 ¥0',
        online_course: '高コスパ定番',
        offline_class: '対面演習指導',
        closed_bootcamp: '宿泊型集中訓練',
        interview_one_on_one: '個別カリキュラム',
      },
      prepMonthsLabel: '対策期間（ヶ月）',
      monthsUnit: 'ヶ月',
      courseFeeLabel: '講座・指導費用（元）',
      expensesAndWorkTitle: '教材・遠征旅費・生活費・就業設定',
      materialsCostLabel: '適性・論文教材費（元）',
      examMockFeeLabel: '受験料・模試費用（元）',
      remoteToggleLabel: '遠方受験・交通宿泊費',
      remoteToggleHint: '遠方での筆記・面接試験に伴う交通費・宿泊費を含める',
      travelCostLabel: '遠征交通・宿泊費（元）',
      rentToggleLabel: '対策期間中の部屋借り（家賃）',
      rentToggleHint: '集中対策のための月額家賃を直接費用に含める',
      monthlyRentLabel: '月額家賃（元/月）',
      monthlyLivingLabel: '月額生活費（元/月）',
      workingToggleLabel: '在職しながら受験対策',
      workingToggleHint: 'オン＝給与維持（機会費用0）；オフ＝退職専念による逸失給与を計上',
      monthlySalaryLabel: '現在の月収（元/月）',
      secondAttemptToggleLabel: '再受験（二戦）コスト係数',
      secondAttemptToggleHint: mult =>
        `再受験係数 ${mult}×（+${Math.round((mult - 1) * 100)}%：改訂教材・追加模試・期間延長バッファ）を適用`,
      conclusionTitle: '総合診断と対策アドバイス',
      getConclusion: res => {
        const bullets: string[] = []
        const online = res.modeComparisons.find(m => m.id === 'online_course')!
        const bootcamp = res.modeComparisons.find(m => m.id === 'closed_bootcamp')!
        bullets.push(
          `予算重視の最適解：オンライン＋独学の直接費用は ¥${formatCny(online.directTotalCost)}（完全独学との差は +¥${formatCny(online.diffVsSelfStudy)}）で、集中合宿より ¥${formatCny(Math.max(0, bootcamp.directTotalCost - online.directTotalCost))} 節約できます。`
        )
        if (res.workModeComparison.opportunityExceedsDirectCost) {
          bullets.push(
            `機会費用アラート：専念による逸失給与（¥${formatCny(res.workModeComparison.fullTimeOpportunityCost)}）が直接費用（¥${formatCny(res.totalDirectCost)}）の ${res.workModeComparison.opportunityToDirectRatio}倍 に達します。退職前に必ず機会費用を試算してください。`
          )
        } else {
          bullets.push(
            `専念 vs 在職：専念の場合は逸失給与 ¥${formatCny(res.workModeComparison.fullTimeOpportunityCost)}（直接費用の ${res.workModeComparison.opportunityToDirectRatio}倍）が上乗せされます。退職判断は慎重に行いましょう。`
          )
        }
        if (res.isSecondAttempt) {
          bullets.push(
            `再受験係数（${res.secondAttemptMultiplier}×）により ¥${formatCny(res.secondAttemptExtraCost)} 増加しています。基礎講座の重複購入を避け、弱点単元と最新時事・模試に絞ることで約 ¥${formatCny(res.repeatCourseSavingsPotential)} 圧縮可能です。`
          )
        } else {
          bullets.push(
            `再受験となる場合は、基礎パッケージの重複受講を抑え、最新過去問・模試・面接対策のみへ支出を絞ることが重要です。`
          )
        }
        return {
          level:
            res.workModeComparison.opportunityExceedsDirectCost && !res.isWorkingPrep
              ? 'warning'
              : 'success',
          headline: res.isWorkingPrep
            ? `在職対策プラン · 直接費用 ¥${formatCny(res.totalDirectCost)}`
            : res.workModeComparison.opportunityExceedsDirectCost
            ? `機会費用超過に注意 · 総合費用 ¥${formatCny(res.totalComprehensiveCost)}`
            : `専念プラン · 直接 ¥${formatCny(res.totalDirectCost)} / 総合 ¥${formatCny(res.totalComprehensiveCost)}`,
          bullets,
        }
      },
      kpiDirectTotal: '直接対策費用 合計',
      kpiDirectSub: (m, avg) => `${m}ヶ月 · 月平均 ¥${avg}`,
      kpiSecondAttemptTag: (extra, mult) => `再受験 ${mult}× バッファ込み（+¥${extra}）`,
      kpiComprehensiveTotal: '総合コスト（機会費用込み）',
      kpiOppActiveNote: opp => `逸失給与 ¥${opp} を含む`,
      kpiInServiceZeroOpp: '在職対策のため逸失給与 ¥0',
      kpiBestValueTitle: '最良コスパ・独学との差額',
      kpiPassRateNote: (sel, self) => `参考合格率 ${sel}%（独学 ${self}%）`,
      kpiDiffSelfNote: diff => `独学との差額: +¥${diff}`,
      kpiWorkCompareTitle: '専念の機会費用判定',
      kpiOppExceedsLabel: '直接費用を超過',
      kpiOppWithinLabel: '直接費用の範囲内',
      kpiOppRatioSub: (opp, ratio) => `逸失給与 ¥${opp}（直接費の ${ratio}倍）`,
      breakdownTitle: '直接費用の内訳',
      breakdownItems: {
        course: '講座・指導費用',
        materials: '教材・問題集費',
        examMock: '受験料・模試費',
        travel: '遠征交通・宿泊費',
        rent: '家賃合計',
        living: '生活費合計',
        secondAttempt: '再受験追加バッファ (+25%)',
        total: '直接対策費用 合計',
      },
      stageTitle: '3フェーズ資金配分（基礎／強化／直前＋面接）',
      stageSubtitle: '各フェーズ配分の合計は直接対策費用合計と厳密に一致します',
      stageNames: {
        foundation: '基礎フェーズ',
        reinforcement: '強化フェーズ',
        sprint_interview: '直前＋面接フェーズ',
      },
      stageFocus: {
        foundation: '基礎体系・教材整備・基礎講座',
        reinforcement: '分野別演習・過去問・模試反復',
        sprint_interview: '本試験出願・遠征旅費・面接特訓',
      },
      colStage: 'フェーズ',
      colMonthRange: '期間',
      colStageCourseMat: '講座・教材',
      colStageExamTravel: '受験・旅費',
      colStageLivingRent: '生活・家賃',
      colStageSecondAttempt: '再受験係数',
      colStageTotal: 'フェーズ合計',
      colStageShare: '構成比',
      stageTotalCheck: (sum, total) => `3フェーズ合計 ¥${sum} ＝ 直接費用合計 ¥${total}`,
      modeCompareTitle: '5つの受講形式 横断コスパ比較',
      modeCompareSubtitle: m =>
        `${m}ヶ月基準 · 独学が最安・1対1面接が最高額、合宿は対策期間でコスパが変動します`,
      colMode: '受講形式',
      colCourseFee: '講座費',
      colMonthlyCourse: '月割講座費',
      colDirectTotal: '直接合計',
      colCompTotal: '総合コスト',
      colDiffSelf: '独学比差額',
      colPassRate: '参考合格率',
      colCostPerGain: '+1%あたり費用',
      colValueScore: 'コスパ指数',
      badgeSelected: '選択中',
      badgeCheapest: '最安',
      badgeBestValue: '高コスパ',
      badgeMostExpensive: '最高額',
      bootcampDurationTip: (m, monthlyFee, costPerGain) =>
        `集中合宿の期間感度（${m}ヶ月）：月あたり講座費は ¥${monthlyFee}/月、合格率+1%あたり追加費用は ¥${costPerGain}/% です。短期詰め込みより長期の体系的対策の方が固定費の月割負荷が下がります。`,
      workCompareTitle: '専念 vs 在職 機会コスト比較',
      workCompareSubtitle: (m, sal) => `${m}ヶ月・月収 ¥${sal} 基準`,
      fullTimeCardTitle: '専念対策（退職・離職）',
      inServiceCardTitle: '在職対策（給与維持）',
      labelDirectCost: '直接対策費用',
      labelOppCost: '機会費用（逸失給与）',
      labelSalaryEarned: '対策期間の獲得給与',
      labelCompCost: '総合コスト',
      labelNetBalance: '対策費控除後の純収支',
      fullTimeExceedsWarning: (opp, direct) =>
        `注意：専念による機会費用（¥${opp}）が直接費用（¥${direct}）を上回っています。在職対策や専念期間の短縮をご検討ください。`,
      monthlyPlanTitle: '月別資金準備スケジュール',
      monthlyPlanSubtitle: m => `${m}ヶ月間の実支出推移と均等積立プラン`,
      colMonth: '月次',
      colPlanStage: 'フェーズ',
      colMilestoneSpend: '講座・教材・遠征',
      colLivingRentSpend: '生活・家賃',
      colSecondAttemptBuffer: '再受験準備',
      colMonthTotal: '月間支出',
      colCumSpend: '累計支出',
      colMonthlySaving: '推奨月積立',
      colCumSaving: '累計積立',
      disclaimer:
        '免責事項：表示される参考合格率・講座相場・機会コストは計画用の目安であり、合格や収支を保証するものではありません。結果は参考としてご利用ください。',
      buildCopyText: res =>
        [
          `公務員試験対策コスト計画（${res.prepMonths}ヶ月）`,
          `区分: ${res.examType} | 形式: ${res.prepMode} | 再受験: ${res.isSecondAttempt ? 'あり(1.25x)' : 'なし'}`,
          `直接費用: ¥${formatCny(res.totalDirectCost)}（月平均 ¥${formatCny(res.monthlyDirectAverage)}）`,
          `機会費用（${res.isWorkingPrep ? '在職' : '専念'}）: ¥${formatCny(res.activeOpportunityCost)}`,
          `総合コスト: ¥${formatCny(res.totalComprehensiveCost)}`,
          `フェーズ配分: ${res.stageAllocations.map(s => `${s.id}=${formatCny(s.totalAmount)}`).join(', ')}`,
          `※試算結果は参考値です。`,
        ].join('\n'),
      errors: {
        empty_prep_months: '対策期間（月数）を入力してください。',
        invalid_prep_months: '対策期間は整数で入力してください。',
        prep_months_out_of_range: `対策期間は ${MIN_PREP_MONTHS}〜${MAX_PREP_MONTHS} ヶ月の範囲で入力してください。`,
        empty_course_fee: '講座費用を入力してください（0も可）。',
        invalid_course_fee: '講座費用は有効な数値で入力してください。',
        course_fee_out_of_range: `講座費用は 0〜${MAX_COURSE_FEE.toLocaleString()} の範囲で入力してください。`,
        empty_materials_cost: '教材費を入力してください。',
        invalid_materials_cost: '教材費は有効な数値で入力してください。',
        materials_cost_out_of_range: `教材費は 0〜${MAX_MATERIALS_COST.toLocaleString()} の範囲で入力してください。`,
        empty_exam_mock_fee: '受験料・模試費用を入力してください。',
        invalid_exam_mock_fee: '受験料・模試費用は有効な数値で入力してください。',
        exam_mock_fee_out_of_range: `受験料・模試費用は 0〜${MAX_EXAM_MOCK_FEE.toLocaleString()} の範囲で入力してください。`,
        empty_travel_cost: '遠征交通・宿泊費を入力してください。',
        invalid_travel_cost: '遠征交通・宿泊費は有効な数値で入力してください。',
        travel_cost_out_of_range: `遠征交通・宿泊費は 0〜${MAX_TRAVEL_COST.toLocaleString()} の範囲で入力してください。`,
        empty_monthly_rent: '月額家賃を入力してください。',
        invalid_monthly_rent: '月額家賃は有効な数値で入力してください。',
        monthly_rent_out_of_range: `月額家賃は 0〜${MAX_MONTHLY_EXPENSE.toLocaleString()} の範囲で入力してください。`,
        empty_monthly_living: '月額生活費を入力してください。',
        invalid_monthly_living: '月額生活費は有効な数値で入力してください。',
        monthly_living_out_of_range: `月額生活費は 0〜${MAX_MONTHLY_EXPENSE.toLocaleString()} の範囲で入力してください。`,
        empty_monthly_salary: '現在の月収を入力してください（0も可）。',
        invalid_monthly_salary: '月収は有効な数値で入力してください。',
        monthly_salary_out_of_range: `月収は 0〜${MAX_MONTHLY_SALARY.toLocaleString()} の範囲で入力してください。`,
      },
    }
  }

  // zh-CN
  return {
    presetsTitle: '常见公考备考场景预设',
    presetLabels: {
      self_study_budget: { title: '省考纯自学低预算', subtitle: '8个月 · 直接现金支出最低' },
      online_value_combo: { title: '国考网课+自学性价比', subtitle: '9个月 · 综合性价比首选' },
      bootcamp_national_long: { title: '国考封闭集训（12个月）', subtitle: '异地差旅+租房长周期摊销' },
      interview_one_on_one_vip: { title: '一对一面试高端班', subtitle: '9个月 · 直接成本最高档' },
      fulltime_high_opp_cost: { title: '高薪辞职全职备考', subtitle: '机会成本显著高于直接成本' },
      second_attempt_in_service: { title: '国考二战在职面授', subtitle: '8个月 · 触发 1.25× 成本系数' },
    },
    resetBtn: '重置默认',
    clearBtn: '清空',
    copyReport: '复制规划摘要',
    examAndModeTitle: '报考类型与报班方式',
    examTypeLabel: '报考类型',
    examNames: {
      national: '国家公务员（国考）',
      provincial: '省市公务员（省考）',
      selected_grad: '选调生',
      public_institution: '事业单位联考',
    },
    examTags: {
      national: '竞争激烈 · 基准参考率 ~12%',
      provincial: '岗位较多 · 基准参考率 ~16%',
      selected_grad: '定向选拔 · 基准参考率 ~20%',
      public_institution: '联考高频 · 基准参考率 ~22%',
    },
    prepModeLabel: '报班方式（切换自动填入参考班费，可手动修改）',
    modeNames: {
      self_study: '自学',
      online_course: '网课班',
      offline_class: '面授班',
      closed_bootcamp: '封闭集训',
      interview_one_on_one: '一对一面试班',
    },
    modeTags: {
      self_study: '班费 ¥0',
      online_course: '预算有限优选',
      offline_class: '线下系统走读',
      closed_bootcamp: '吃住一体督学',
      interview_one_on_one: '高端定制私教',
    },
    prepMonthsLabel: '备考时长（月）',
    monthsUnit: '个月',
    courseFeeLabel: '报班费用（元）',
    expensesAndWorkTitle: '教材资料、异地差旅、生活房租与在职/二战设置',
    materialsCostLabel: '行测申论资料教材费（元）',
    examMockFeeLabel: '报名费与模拟考试费（元）',
    remoteToggleLabel: '是否异地考试（笔试/面试差旅）',
    remoteToggleHint: '勾选后计入跨城交通、考试期间住宿等一次性差旅支出',
    travelCostLabel: '异地考试差旅费（元）',
    rentToggleLabel: '是否租房备考',
    rentToggleHint: '在外租房自习或合租备考时勾选并计入月均租金',
    monthlyRentLabel: '备考月均租金（元/月）',
    monthlyLivingLabel: '月均生活费（元/月）',
    workingToggleLabel: '是否在职备考',
    workingToggleHint: '勾选=在职留薪（机会成本 ¥0）；不勾选=全职脱产备考（计入放弃月薪）',
    monthlySalaryLabel: '当前月薪（元/月）',
    secondAttemptToggleLabel: '是否二战（追加一轮成本系数）',
    secondAttemptToggleHint: mult =>
      `按 ${mult}× 追加一轮系数（+${Math.round((mult - 1) * 100)}%，覆盖新版教材、模考加练、复试差旅与周期缓冲）`,
    conclusionTitle: '核心测算结论与备考决策建议',
    getConclusion: res => {
      const bullets: string[] = []
      const online = res.modeComparisons.find(m => m.id === 'online_course')!
      const bootcamp = res.modeComparisons.find(m => m.id === 'closed_bootcamp')!
      bullets.push(
        `预算有限优先网课+自学组合：网课班总直接成本 ¥${formatCny(online.directTotalCost)}（仅比纯自学多 ¥${formatCny(online.diffVsSelfStudy)}），比封闭集训省 ¥${formatCny(Math.max(0, bootcamp.directTotalCost - online.directTotalCost))}。`
      )
      if (res.workModeComparison.opportunityExceedsDirectCost) {
        bullets.push(
          `全职备考机会成本预警：全职放弃薪资达 ¥${formatCny(res.workModeComparison.fullTimeOpportunityCost)}，已达到直接备考支出的 ${res.workModeComparison.opportunityToDirectRatio} 倍（高于 ¥${formatCny(res.totalDirectCost)}）！建议先算清机会成本后再决定是否裸辞，优先考虑在职备考或先借网课打基础。`
        )
      } else {
        bullets.push(
          `全职 vs 在职机会成本：全职脱产将产生 ¥${formatCny(res.workModeComparison.fullTimeOpportunityCost)} 的薪资机会成本（约直接成本的 ${res.workModeComparison.opportunityToDirectRatio} 倍），请先测算家庭现金流与岗位稳妥度后再决策。`
        )
      }
      if (res.isSecondAttempt) {
        bullets.push(
          `二战成本提示：二战系数（${res.secondAttemptMultiplier}×）额外增加 ¥${formatCny(res.secondAttemptExtraCost)}。二战应重点压缩重复报班支出——复用一战行测申论笔记、只补薄弱模块和最新真题模考，预计可省约 ¥${formatCny(res.repeatCourseSavingsPotential)}。`
        )
      } else {
        bullets.push(
          `备考资金留白建议：若后续涉及二战，切忌重复购买全套基础大班课，重点压缩重复报班支出，把预算留给模考冲刺与专项面试。`
        )
      }
      return {
        level:
          res.workModeComparison.opportunityExceedsDirectCost && !res.isWorkingPrep
            ? 'warning'
            : 'success',
        headline: res.isWorkingPrep
          ? `在职备考方案 · 直接总成本 ¥${formatCny(res.totalDirectCost)}`
          : res.workModeComparison.opportunityExceedsDirectCost
          ? `全职机会成本超直接成本 · 综合成本 ¥${formatCny(res.totalComprehensiveCost)}`
          : `全职备考方案 · 直接 ¥${formatCny(res.totalDirectCost)} / 综合 ¥${formatCny(res.totalComprehensiveCost)}`,
        bullets,
      }
    },
    kpiDirectTotal: '备考直接总成本',
    kpiDirectSub: (m, avg) => `${m} 个月 · 月均支出 ¥${avg}`,
    kpiSecondAttemptTag: (extra, mult) => `含二战 ${mult}× 系数（+¥${extra}）`,
    kpiComprehensiveTotal: '综合总成本（含机会成本）',
    kpiOppActiveNote: opp => `含全职放弃月薪 ¥${opp}`,
    kpiInServiceZeroOpp: '在职备考：薪资机会成本 ¥0',
    kpiBestValueTitle: '最高性价比 & 自学差额',
    kpiPassRateNote: (sel, self) => `当前参考上岸率 ${sel}%（自学 ${self}%）`,
    kpiDiffSelfNote: diff => `对比纯自学多花：+¥${diff}`,
    kpiWorkCompareTitle: '全职机会成本判定',
    kpiOppExceedsLabel: '超过直接成本',
    kpiOppWithinLabel: '低于直接成本',
    kpiOppRatioSub: (opp, ratio) => `全职机会成本 ¥${opp}（${ratio}× 直接成本）`,
    breakdownTitle: '总备考成本明细构成',
    breakdownItems: {
      course: '报班培训费',
      materials: '行测申论资料教材费',
      examMock: '报名费与模拟考试费',
      travel: '异地考试差旅费',
      rent: '备考租房租金合计',
      living: '备考生活费合计',
      secondAttempt: '二战追加成本系数 (+25%)',
      total: '直接总成本合计',
    },
    stageTitle: '分阶段资金分配（基础 / 强化 / 冲刺+面试）',
    stageSubtitle: '三阶段资金分配严格加总等于备考直接总成本',
    stageNames: {
      foundation: '基础阶段',
      reinforcement: '强化阶段',
      sprint_interview: '冲刺+面试阶段',
    },
    stageFocus: {
      foundation: '行测模块夯实、申论框架与系统基础课',
      reinforcement: '套卷刷题、错题复盘与线下/线上模考',
      sprint_interview: '正式报名、异地考试差旅、考前押题与面试特训',
    },
    colStage: '备考阶段',
    colMonthRange: '月度区间',
    colStageCourseMat: '报班+教材',
    colStageExamTravel: '模考+差旅',
    colStageLivingRent: '生活+租房',
    colStageSecondAttempt: '二战系数',
    colStageTotal: '阶段合计',
    colStageShare: '占比',
    stageTotalCheck: (sum, total) => `三阶段分配合计 ¥${sum} = 直接总成本 ¥${total}（严格一致）`,
    modeCompareTitle: '五种报班方式横向性价比对比',
    modeCompareSubtitle: m =>
      `基于当前 ${m} 个月备考期 · 自学最便宜、一对一面试班最贵，封闭集训在长备考期摊销更优`,
    colMode: '报班方式',
    colCourseFee: '班费',
    colMonthlyCourse: '月均班费',
    colDirectTotal: '直接总成本',
    colCompTotal: '含机会综合成本',
    colDiffSelf: '自学差额',
    colPassRate: '参考通过率',
    colCostPerGain: '每提升1%通过率成本',
    colValueScore: '性价比评分',
    badgeSelected: '当前所选',
    badgeCheapest: '最便宜',
    badgeBestValue: '高性价比',
    badgeMostExpensive: '最贵',
    bootcampDurationTip: (m, monthlyFee, costPerGain) =>
      `封闭集训时长敏感度（当前 ${m} 个月）：月均摊销班费 ¥${monthlyFee}/月，每提升 1% 参考通过率成本为 ¥${costPerGain}/%。备考周期越长，集训固定学费摊销越低、知识消化越充分；超短周期突击时集训班性价比会明显下滑。`,
    workCompareTitle: '全职备考 vs 在职备考机会成本对比',
    workCompareSubtitle: (m, sal) => `按 ${m} 个月备考期、当前月薪 ¥${sal} 测算`,
    fullTimeCardTitle: '全职脱产备考（辞职/未就业）',
    inServiceCardTitle: '在职备考（保留当前工作）',
    labelDirectCost: '备考直接成本',
    labelOppCost: '时间机会成本（放弃月薪）',
    labelSalaryEarned: '备考期间正常领薪',
    labelCompCost: '全职综合总成本',
    labelNetBalance: '扣减备考支出后现金净结余',
    fullTimeExceedsWarning: (opp, direct) =>
      `机会成本提示：全职机会成本（¥${opp}）已超过备考直接成本（¥${direct}），裸辞压力大，建议优先评估在职备考或缩短脱产窗口期。`,
    monthlyPlanTitle: '按月资金准备计划表',
    monthlyPlanSubtitle: m => `${m} 个月实际现金支出节奏 vs 均衡月度储蓄准备建议`,
    colMonth: '月份',
    colPlanStage: '所属阶段',
    colMilestoneSpend: '报班/资料/考务差旅',
    colLivingRentSpend: '月度生活与租房',
    colSecondAttemptBuffer: '二战缓冲金',
    colMonthTotal: '当月实际支出',
    colCumSpend: '累计支出',
    colMonthlySaving: '建议月均准备金',
    colCumSaving: '累计准备金',
    disclaimer:
      '免责声明：各地国考/省考报名费、培训机构报价、参考通过率与机会成本测算均为经验参考模型，实际费用与上岸概率因岗位竞争比、城市消费与个人基础而异，结果仅供参考。',
    buildCopyText: res =>
      [
        `公务员考试备考成本规划（${res.prepMonths} 个月）`,
        `报考类型: ${res.examType} | 报班方式: ${res.prepMode} | 二战: ${res.isSecondAttempt ? '是 (1.25x)' : '否'}`,
        `备考直接总成本: ¥${formatCny(res.totalDirectCost)}（月均 ¥${formatCny(res.monthlyDirectAverage)}）`,
        `机会成本（${res.isWorkingPrep ? '在职' : '全职'}）: ¥${formatCny(res.activeOpportunityCost)}`,
        `综合总成本: ¥${formatCny(res.totalComprehensiveCost)}`,
        `分阶段分配: ${res.stageAllocations.map(s => `${s.id}=¥${formatCny(s.totalAmount)}`).join(' | ')}`,
        `注：各地政策与班型价格存在差异，结果仅供参考。`,
      ].join('\n'),
    errors: {
      empty_prep_months: '请输入备考时长（月）。',
      invalid_prep_months: '备考时长必须为整数月。',
      prep_months_out_of_range: `备考时长需在 ${MIN_PREP_MONTHS}–${MAX_PREP_MONTHS} 个月之间。`,
      empty_course_fee: '请输入报班费用（自学可填 0）。',
      invalid_course_fee: '报班费用必须为有效数字。',
      course_fee_out_of_range: `报班费用需在 0–${MAX_COURSE_FEE.toLocaleString()} 元之间。`,
      empty_materials_cost: '请输入行测申论资料教材费。',
      invalid_materials_cost: '资料教材费必须为有效数字。',
      materials_cost_out_of_range: `资料教材费需在 0–${MAX_MATERIALS_COST.toLocaleString()} 元之间。`,
      empty_exam_mock_fee: '请输入报名费与模拟考试费。',
      invalid_exam_mock_fee: '报名与模考费必须为有效数字。',
      exam_mock_fee_out_of_range: `报名与模考费需在 0–${MAX_EXAM_MOCK_FEE.toLocaleString()} 元之间。`,
      empty_travel_cost: '请输入异地考试差旅费。',
      invalid_travel_cost: '异地考试差旅费必须为有效数字。',
      travel_cost_out_of_range: `异地考试差旅费需在 0–${MAX_TRAVEL_COST.toLocaleString()} 元之间。`,
      empty_monthly_rent: '请输入备考月均租金。',
      invalid_monthly_rent: '月均租金必须为有效数字。',
      monthly_rent_out_of_range: `月均租金需在 0–${MAX_MONTHLY_EXPENSE.toLocaleString()} 元之间。`,
      empty_monthly_living: '请输入月均生活费。',
      invalid_monthly_living: '月均生活费必须为有效数字。',
      monthly_living_out_of_range: `月均生活费需在 0–${MAX_MONTHLY_EXPENSE.toLocaleString()} 元之间。`,
      empty_monthly_salary: '请输入当前月薪（在校或无工作可填 0）。',
      invalid_monthly_salary: '当前月薪必须为有效数字。',
      monthly_salary_out_of_range: `当前月薪需在 0–${MAX_MONTHLY_SALARY.toLocaleString()} 元之间。`,
    },
  }
}

export default function CivilServiceExamCostPlanner() {
  const { language } = useI18n()
  const ui = useMemo(() => getUiCopy(language), [language])

  const [input, setInput] = useState<CivilServiceExamInput>(() =>
    createDefaultCivilServiceExamInput('national', 'online_course')
  )
  const [activePresetId, setActivePresetId] = useState<string>('online_value_combo')

  const calcOutput = useMemo(() => calculateCivilServiceExamCost(input), [input])
  const result = 'result' in calcOutput ? calcOutput.result : null
  const error = 'error' in calcOutput ? calcOutput.error : null

  const conclusion = useMemo(() => (result ? ui.getConclusion(result) : null), [result, ui])

  const handleSelectExamType = (examType: CivilExamType) => {
    const preset = CIVIL_EXAM_PRESETS[examType]
    setActivePresetId('')
    setInput(prev => ({
      ...prev,
      examType,
      prepMonths: String(preset.defaultPrepMonths),
      courseFee: String(preset.courseFees[prev.prepMode]),
      materialsCost: String(preset.materialsCost),
      examAndMockFee: String(preset.examAndMockFee),
      travelCost: String(preset.defaultTravelCost),
    }))
  }

  const handleSelectPrepMode = (prepMode: PrepModeId) => {
    setActivePresetId('')
    setInput(prev => {
      const preset = CIVIL_EXAM_PRESETS[prev.examType]
      return {
        ...prev,
        prepMode,
        courseFee: String(preset.courseFees[prepMode]),
      }
    })
  }

  const handleApplyPreset = (preset: ScenarioPreset) => {
    setActivePresetId(preset.id)
    setInput(preset.input)
  }

  const handleReset = () => {
    setActivePresetId('online_value_combo')
    setInput(createDefaultCivilServiceExamInput('national', 'online_course'))
  }

  const handleClear = () => {
    setActivePresetId('')
    setInput(EMPTY_INPUT)
  }

  const bootcampItem = result?.modeComparisons.find(m => m.id === 'closed_bootcamp')

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Scenario Presets */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <Sparkles className="w-4 h-4 text-brand-500" />
              <span>{ui.presetsTitle}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {result && <CopyButton text={ui.buildCopyText(result)} label={ui.copyReport} />}
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{ui.resetBtn}</span>
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{ui.clearBtn}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {SCENARIO_PRESETS.map(p => {
              const label = ui.presetLabels[p.id]
              const active = activePresetId === p.id
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleApplyPreset(p)}
                  className={`text-left p-3 rounded-lg border transition-all ${
                    active
                      ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300'
                      : 'border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/40'
                  }`}
                >
                  <div className="text-xs font-semibold">{label.title}</div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                    {label.subtitle}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Inputs: 2 Columns */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Card: Exam Type & Prep Mode */}
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <Landmark className="w-4 h-4 text-brand-500" />
              <span>{ui.examAndModeTitle}</span>
            </div>

            {/* Exam Type */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                {ui.examTypeLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    'national',
                    'provincial',
                    'selected_grad',
                    'public_institution',
                  ] as CivilExamType[]
                ).map(et => {
                  const active = input.examType === et
                  return (
                    <button
                      key={et}
                      type="button"
                      onClick={() => handleSelectExamType(et)}
                      className={`text-left p-2.5 rounded-lg border transition-all ${
                        active
                          ? 'border-brand-500 bg-brand-50/60 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300'
                          : 'border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/50'
                      }`}
                    >
                      <div className="text-xs font-semibold">{ui.examNames[et]}</div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                        {ui.examTags[et]}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Prep Mode (5 modes) */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                {ui.prepModeLabel}
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {(
                  [
                    'self_study',
                    'online_course',
                    'offline_class',
                    'closed_bootcamp',
                    'interview_one_on_one',
                  ] as PrepModeId[]
                ).map(mode => {
                  const active = input.prepMode === mode
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => handleSelectPrepMode(mode)}
                      className={`text-left p-2.5 rounded-lg border transition-all ${
                        active
                          ? 'border-brand-500 bg-brand-50/60 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300'
                          : 'border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/50'
                      }`}
                    >
                      <div className="text-xs font-semibold">{ui.modeNames[mode]}</div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                        {ui.modeTags[mode]}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Prep Months & Course Fee */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                    {ui.prepMonthsLabel}
                  </label>
                  <div className="flex items-center gap-1">
                    {QUICK_PREP_MONTHS.map(m => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          setActivePresetId('')
                          setInput(prev => ({ ...prev, prepMonths: m }))
                        }}
                        className={`px-1.5 py-0.5 rounded text-[11px] font-mono border transition-colors ${
                          input.prepMonths === m
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                            : 'border-gray-200 dark:border-gray-700 text-gray-500 hover:text-gray-900 dark:hover:text-gray-100'
                        }`}
                      >
                        {m}
                        {ui.monthsUnit}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="number"
                  step="1"
                  value={input.prepMonths}
                  onChange={e => {
                    setActivePresetId('')
                    setInput(prev => ({ ...prev, prepMonths: e.target.value }))
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {ui.courseFeeLabel}
                </label>
                <input
                  type="number"
                  value={input.courseFee}
                  onChange={e => {
                    setActivePresetId('')
                    setInput(prev => ({ ...prev, courseFee: e.target.value }))
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>
          </div>

          {/* Right Card: Materials, Travel, Rent/Living, Work & Second Attempt */}
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <BookOpen className="w-4 h-4 text-brand-500" />
              <span>{ui.expensesAndWorkTitle}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {ui.materialsCostLabel}
                </label>
                <input
                  type="number"
                  value={input.materialsCost}
                  onChange={e => {
                    setActivePresetId('')
                    setInput(prev => ({ ...prev, materialsCost: e.target.value }))
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {ui.examMockFeeLabel}
                </label>
                <input
                  type="number"
                  value={input.examAndMockFee}
                  onChange={e => {
                    setActivePresetId('')
                    setInput(prev => ({ ...prev, examAndMockFee: e.target.value }))
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>

            {/* Remote Exam Travel */}
            <div className="pt-2 border-t border-gray-100 dark:border-gray-800 grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
              <label className="flex items-start gap-2.5 cursor-pointer select-none pt-1">
                <input
                  type="checkbox"
                  checked={input.isRemoteExam}
                  onChange={e => {
                    setActivePresetId('')
                    setInput(prev => ({ ...prev, isRemoteExam: e.target.checked }))
                  }}
                  className="mt-0.5 h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                />
                <div>
                  <div className="text-xs font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
                    <Plane className="w-3.5 h-3.5 text-brand-500" />
                    <span>{ui.remoteToggleLabel}</span>
                  </div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400">
                    {ui.remoteToggleHint}
                  </div>
                </div>
              </label>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {ui.travelCostLabel}
                </label>
                <input
                  type="number"
                  disabled={!input.isRemoteExam}
                  value={input.isRemoteExam ? input.travelCost : '0'}
                  onChange={e => {
                    setActivePresetId('')
                    setInput(prev => ({ ...prev, travelCost: e.target.value }))
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-50"
                />
              </div>
            </div>

            {/* Rent & Living */}
            <div className="pt-2 border-t border-gray-100 dark:border-gray-800 space-y-3">
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={input.isRentingForPrep}
                  onChange={e => {
                    setActivePresetId('')
                    setInput(prev => ({ ...prev, isRentingForPrep: e.target.checked }))
                  }}
                  className="mt-0.5 h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                />
                <div>
                  <div className="text-xs font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
                    <Home className="w-3.5 h-3.5 text-brand-500" />
                    <span>{ui.rentToggleLabel}</span>
                  </div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400">
                    {ui.rentToggleHint}
                  </div>
                </div>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                    {ui.monthlyRentLabel}
                  </label>
                  <input
                    type="number"
                    disabled={!input.isRentingForPrep}
                    value={input.isRentingForPrep ? input.monthlyRent : '0'}
                    onChange={e => {
                      setActivePresetId('')
                      setInput(prev => ({ ...prev, monthlyRent: e.target.value }))
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-50"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                    {ui.monthlyLivingLabel}
                  </label>
                  <input
                    type="number"
                    value={input.monthlyLiving}
                    onChange={e => {
                      setActivePresetId('')
                      setInput(prev => ({ ...prev, monthlyLiving: e.target.value }))
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
              </div>
            </div>

            {/* Working vs Full-time & Second Attempt */}
            <div className="pt-2 border-t border-gray-100 dark:border-gray-800 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                <label className="flex items-start gap-2.5 cursor-pointer select-none pt-1">
                  <input
                    type="checkbox"
                    checked={input.isWorkingPrep}
                    onChange={e => {
                      setActivePresetId('')
                      setInput(prev => ({ ...prev, isWorkingPrep: e.target.checked }))
                    }}
                    className="mt-0.5 h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                  />
                  <div>
                    <div className="text-xs font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
                      <Briefcase className="w-3.5 h-3.5 text-brand-500" />
                      <span>{ui.workingToggleLabel}</span>
                    </div>
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">
                      {ui.workingToggleHint}
                    </div>
                  </div>
                </label>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                    {ui.monthlySalaryLabel}
                  </label>
                  <input
                    type="number"
                    value={input.currentMonthlySalary}
                    onChange={e => {
                      setActivePresetId('')
                      setInput(prev => ({ ...prev, currentMonthlySalary: e.target.value }))
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
              </div>

              <label className="flex items-start gap-2.5 cursor-pointer select-none pt-1">
                <input
                  type="checkbox"
                  checked={input.isSecondAttempt}
                  onChange={e => {
                    setActivePresetId('')
                    setInput(prev => ({ ...prev, isSecondAttempt: e.target.checked }))
                  }}
                  className="mt-0.5 h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                />
                <div>
                  <div className="text-xs font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-amber-500" />
                    <span>{ui.secondAttemptToggleLabel}</span>
                  </div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400">
                    {ui.secondAttemptToggleHint(SECOND_ATTEMPT_COST_MULTIPLIER)}
                  </div>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="flex items-center gap-2.5 p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{ui.errors[error.code]}</span>
          </div>
        )}

        {/* Results */}
        {result && conclusion && (
          <>
            {/* Conclusion Banner */}
            <div
              className={`rounded-xl border p-5 space-y-2.5 ${
                conclusion.level === 'success'
                  ? 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/70'
                  : 'bg-amber-50/80 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/70'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold text-sm text-gray-900 dark:text-gray-100">
                {conclusion.level === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0" />
                )}
                <span>
                  {ui.conclusionTitle} · {conclusion.headline}
                </span>
              </div>
              <ul className="space-y-1.5 text-xs text-gray-700 dark:text-gray-300 list-disc pl-5">
                {conclusion.bullets.map((b, i) => (
                  <li key={i} className="leading-relaxed">
                    {b}
                  </li>
                ))}
              </ul>
            </div>

            {/* 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{ui.kpiDirectTotal}</span>
                  <Coins className="w-4 h-4 text-brand-500" />
                </div>
                <div className="text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  ¥{formatCny(result.totalDirectCost)}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiDirectSub(result.prepMonths, formatCny(result.monthlyDirectAverage))}
                </div>
                {result.isSecondAttempt && (
                  <div className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                    {ui.kpiSecondAttemptTag(
                      formatCny(result.secondAttemptExtraCost),
                      result.secondAttemptMultiplier
                    )}
                  </div>
                )}
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{ui.kpiComprehensiveTotal}</span>
                  <Calculator className="w-4 h-4 text-brand-500" />
                </div>
                <div className="text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  ¥{formatCny(result.totalComprehensiveCost)}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {result.isWorkingPrep
                    ? ui.kpiInServiceZeroOpp
                    : ui.kpiOppActiveNote(formatCny(result.activeOpportunityCost))}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{ui.kpiBestValueTitle}</span>
                  <Award className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
                  {ui.modeNames[result.bestValueModeId]}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiPassRateNote(result.selectedPassRatePct, result.selfStudyPassRatePct)}
                </div>
                <div className="text-[11px] font-mono text-gray-600 dark:text-gray-300">
                  {ui.kpiDiffSelfNote(formatCny(result.diffVsSelfStudy))}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{ui.kpiWorkCompareTitle}</span>
                  <Briefcase
                    className={`w-4 h-4 ${
                      result.workModeComparison.opportunityExceedsDirectCost
                        ? 'text-rose-500'
                        : 'text-brand-500'
                    }`}
                  />
                </div>
                <div
                  className={`text-lg font-bold ${
                    result.workModeComparison.opportunityExceedsDirectCost
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {result.workModeComparison.opportunityExceedsDirectCost
                    ? ui.kpiOppExceedsLabel
                    : ui.kpiOppWithinLabel}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiOppRatioSub(
                    formatCny(result.workModeComparison.fullTimeOpportunityCost),
                    result.workModeComparison.opportunityToDirectRatio
                  )}
                </div>
              </div>
            </div>

            {/* Direct Cost Breakdown + 3-Stage Allocation */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Cost Breakdown */}
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                  <PiggyBank className="w-4 h-4 text-brand-500" />
                  <span>{ui.breakdownTitle}</span>
                </div>

                <div className="space-y-3">
                  {[
                    {
                      label: ui.breakdownItems.course,
                      amount: result.courseFee,
                      color: 'bg-brand-500',
                    },
                    {
                      label: ui.breakdownItems.materials,
                      amount: result.materialsCost,
                      color: 'bg-sky-500',
                    },
                    {
                      label: ui.breakdownItems.examMock,
                      amount: result.examAndMockFee,
                      color: 'bg-indigo-500',
                    },
                    {
                      label: ui.breakdownItems.travel,
                      amount: result.travelCost,
                      color: 'bg-cyan-500',
                    },
                    {
                      label: ui.breakdownItems.rent,
                      amount: result.totalRentCost,
                      color: 'bg-amber-500',
                    },
                    {
                      label: ui.breakdownItems.living,
                      amount: result.totalLivingCost,
                      color: 'bg-emerald-500',
                    },
                    ...(result.isSecondAttempt
                      ? [
                          {
                            label: ui.breakdownItems.secondAttempt,
                            amount: result.secondAttemptExtraCost,
                            color: 'bg-rose-500',
                          },
                        ]
                      : []),
                  ].map((item, idx) => {
                    const pct =
                      result.totalDirectCost > 0
                        ? Math.round((item.amount / result.totalDirectCost) * 1000) / 10
                        : 0
                    return (
                      <div key={idx} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-gray-600 dark:text-gray-400">{item.label}</span>
                          <span className="font-mono font-medium text-gray-900 dark:text-gray-100">
                            ¥{formatCny(item.amount)} ({pct}%)
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                          <div
                            className={`h-full ${item.color} rounded-full`}
                            style={{ width: `${Math.min(100, pct)}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>

                <div className="pt-3 border-t border-gray-200 dark:border-gray-800 flex items-center justify-between text-sm font-semibold">
                  <span>{ui.breakdownItems.total}</span>
                  <span className="font-mono text-brand-600 dark:text-brand-400">
                    ¥{formatCny(result.totalDirectCost)}
                  </span>
                </div>
              </div>

              {/* 3-Stage Allocation */}
              <div className="lg:col-span-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
                <div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                    <Layers className="w-4 h-4 text-brand-500" />
                    <span>{ui.stageTitle}</span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.stageSubtitle}
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                        <th className="py-2 pr-3 font-medium">{ui.colStage}</th>
                        <th className="py-2 px-2 font-medium">{ui.colMonthRange}</th>
                        <th className="py-2 px-2 font-medium text-right">
                          {ui.colStageCourseMat}
                        </th>
                        <th className="py-2 px-2 font-medium text-right">
                          {ui.colStageExamTravel}
                        </th>
                        <th className="py-2 px-2 font-medium text-right">
                          {ui.colStageLivingRent}
                        </th>
                        {result.isSecondAttempt && (
                          <th className="py-2 px-2 font-medium text-right">
                            {ui.colStageSecondAttempt}
                          </th>
                        )}
                        <th className="py-2 px-2 font-medium text-right">{ui.colStageTotal}</th>
                        <th className="py-2 pl-2 font-medium text-right">{ui.colStageShare}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      {result.stageAllocations.map(st => (
                        <tr key={st.id} className="hover:bg-gray-50/70 dark:hover:bg-gray-800/30">
                          <td className="py-2.5 pr-3">
                            <div className="font-semibold text-gray-900 dark:text-gray-100">
                              {ui.stageNames[st.id]}
                            </div>
                            <div className="text-[11px] text-gray-500 dark:text-gray-400">
                              {ui.stageFocus[st.id]}
                            </div>
                          </td>
                          <td className="py-2.5 px-2 font-mono text-gray-600 dark:text-gray-300">
                            {st.monthRangeLabel} ({st.months}
                            {ui.monthsUnit})
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono">
                            ¥{formatCny(st.coursePortion + st.materialsPortion)}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono">
                            ¥{formatCny(st.examMockPortion + st.travelPortion)}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono">
                            ¥{formatCny(st.livingAndRentPortion)}
                          </td>
                          {result.isSecondAttempt && (
                            <td className="py-2.5 px-2 text-right font-mono text-amber-600 dark:text-amber-400">
                              ¥{formatCny(st.secondAttemptPortion)}
                            </td>
                          )}
                          <td className="py-2.5 px-2 text-right font-mono font-semibold text-gray-900 dark:text-gray-100">
                            ¥{formatCny(st.totalAmount)}
                          </td>
                          <td className="py-2.5 pl-2 text-right font-mono text-gray-500 dark:text-gray-400">
                            {st.sharePct}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center gap-1.5 text-[11px] text-emerald-700 dark:text-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/20 px-3 py-2 rounded-lg border border-emerald-200/70 dark:border-emerald-800/60">
                  <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>
                    {ui.stageTotalCheck(
                      formatCny(
                        result.stageAllocations.reduce((acc, s) => acc + s.totalAmount, 0)
                      ),
                      formatCny(result.totalDirectCost)
                    )}
                  </span>
                </div>
              </div>
            </div>

            {/* 5 Prep Mode Comparison */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                  <TrendingUp className="w-4 h-4 text-brand-500" />
                  <span>{ui.modeCompareTitle}</span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.modeCompareSubtitle(result.prepMonths)}
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-3 font-medium">{ui.colMode}</th>
                      <th className="py-2 px-2 font-medium text-right">{ui.colCourseFee}</th>
                      <th className="py-2 px-2 font-medium text-right">{ui.colMonthlyCourse}</th>
                      <th className="py-2 px-2 font-medium text-right">{ui.colDirectTotal}</th>
                      <th className="py-2 px-2 font-medium text-right">{ui.colCompTotal}</th>
                      <th className="py-2 px-2 font-medium text-right">{ui.colDiffSelf}</th>
                      <th className="py-2 px-2 font-medium text-right">{ui.colPassRate}</th>
                      <th className="py-2 px-2 font-medium text-right">{ui.colCostPerGain}</th>
                      <th className="py-2 pl-2 font-medium text-right">{ui.colValueScore}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {result.modeComparisons.map(m => (
                      <tr
                        key={m.id}
                        className={
                          m.isSelected
                            ? 'bg-brand-50/50 dark:bg-brand-950/20'
                            : 'hover:bg-gray-50/70 dark:hover:bg-gray-800/30'
                        }
                      >
                        <td className="py-2.5 pr-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-gray-900 dark:text-gray-100">
                              {ui.modeNames[m.id]}
                            </span>
                            {m.isSelected && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-brand-100 dark:bg-brand-900/50 text-brand-700 dark:text-brand-300">
                                {ui.badgeSelected}
                              </span>
                            )}
                            {m.isCheapest && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-sky-100 dark:bg-sky-900/50 text-sky-700 dark:text-sky-300">
                                {ui.badgeCheapest}
                              </span>
                            )}
                            {m.isBestValue && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300">
                                {ui.badgeBestValue}
                              </span>
                            )}
                            {m.isMostExpensive && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-300">
                                {ui.badgeMostExpensive}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono">
                          ¥{formatCny(m.courseFee)}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono text-gray-500 dark:text-gray-400">
                          ¥{formatCny(m.monthlyCourseCost)}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono font-semibold">
                          ¥{formatCny(m.directTotalCost)}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono">
                          ¥{formatCny(m.comprehensiveTotalCost)}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono">
                          {m.diffVsSelfStudy === 0 ? '—' : `+¥${formatCny(m.diffVsSelfStudy)}`}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono">
                          {m.estimatedPassRatePct}%
                          {m.passRateGainPct > 0 && (
                            <span className="text-emerald-600 dark:text-emerald-400 ml-1">
                              (+{m.passRateGainPct}%)
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono">
                          {m.costPerPassGainPct > 0 ? `¥${formatCny(m.costPerPassGainPct)}` : '—'}
                        </td>
                        <td className="py-2.5 pl-2 text-right font-mono font-semibold text-brand-600 dark:text-brand-400">
                          {m.valueScore}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {bootcampItem && (
                <div className="flex items-start gap-2 text-xs text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/50 p-3 rounded-lg border border-gray-200 dark:border-gray-800">
                  <Info className="w-4 h-4 text-brand-500 flex-shrink-0 mt-0.5" />
                  <span>
                    {ui.bootcampDurationTip(
                      result.prepMonths,
                      formatCny(bootcampItem.monthlyCourseCost),
                      formatCny(bootcampItem.costPerPassGainPct)
                    )}
                  </span>
                </div>
              )}
            </div>

            {/* Full-Time vs In-Service Opportunity Cost Comparison */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                  <Briefcase className="w-4 h-4 text-brand-500" />
                  <span>{ui.workCompareTitle}</span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.workCompareSubtitle(result.prepMonths, formatCny(result.currentMonthlySalary))}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div
                  className={`p-4 rounded-xl border space-y-2.5 ${
                    !result.isWorkingPrep
                      ? 'border-brand-400 dark:border-brand-700 bg-brand-50/40 dark:bg-brand-950/20'
                      : 'border-gray-200 dark:border-gray-800'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                      {ui.fullTimeCardTitle}
                    </span>
                    {!result.isWorkingPrep && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-brand-100 dark:bg-brand-900/50 text-brand-700 dark:text-brand-300">
                        {ui.badgeSelected}
                      </span>
                    )}
                  </div>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">{ui.labelDirectCost}</span>
                      <span className="font-mono">
                        ¥{formatCny(result.workModeComparison.fullTimeDirectCost)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">{ui.labelOppCost}</span>
                      <span className="font-mono text-rose-600 dark:text-rose-400 font-semibold">
                        +¥{formatCny(result.workModeComparison.fullTimeOpportunityCost)}
                      </span>
                    </div>
                    <div className="pt-1.5 border-t border-gray-200 dark:border-gray-800 flex justify-between font-semibold">
                      <span>{ui.labelCompCost}</span>
                      <span className="font-mono">
                        ¥{formatCny(result.workModeComparison.fullTimeComprehensiveCost)}
                      </span>
                    </div>
                  </div>
                </div>

                <div
                  className={`p-4 rounded-xl border space-y-2.5 ${
                    result.isWorkingPrep
                      ? 'border-brand-400 dark:border-brand-700 bg-brand-50/40 dark:bg-brand-950/20'
                      : 'border-gray-200 dark:border-gray-800'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                      {ui.inServiceCardTitle}
                    </span>
                    {result.isWorkingPrep && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-brand-100 dark:bg-brand-900/50 text-brand-700 dark:text-brand-300">
                        {ui.badgeSelected}
                      </span>
                    )}
                  </div>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">{ui.labelDirectCost}</span>
                      <span className="font-mono">
                        ¥{formatCny(result.workModeComparison.inServiceDirectCost)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500 dark:text-gray-400">
                        {ui.labelSalaryEarned}
                      </span>
                      <span className="font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                        +¥{formatCny(result.workModeComparison.inServiceIncomeEarned)}
                      </span>
                    </div>
                    <div className="pt-1.5 border-t border-gray-200 dark:border-gray-800 flex justify-between font-semibold">
                      <span>{ui.labelNetBalance}</span>
                      <span
                        className={`font-mono ${
                          result.workModeComparison.inServiceNetBalance >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {result.workModeComparison.inServiceNetBalance >= 0 ? '+' : ''}¥
                        {formatCny(result.workModeComparison.inServiceNetBalance)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {result.workModeComparison.opportunityExceedsDirectCost && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>
                    {ui.fullTimeExceedsWarning(
                      formatCny(result.workModeComparison.fullTimeOpportunityCost),
                      formatCny(result.totalDirectCost)
                    )}
                  </span>
                </div>
              )}
            </div>

            {/* Monthly Capital Preparation Schedule */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-4">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                  <CalendarClock className="w-4 h-4 text-brand-500" />
                  <span>{ui.monthlyPlanTitle}</span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.monthlyPlanSubtitle(result.prepMonths)}
                </p>
              </div>

              <div className="overflow-x-auto max-h-96 overflow-y-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead className="sticky top-0 bg-white dark:bg-gray-900 z-10">
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-3 font-medium">{ui.colMonth}</th>
                      <th className="py-2 px-2 font-medium">{ui.colPlanStage}</th>
                      <th className="py-2 px-2 font-medium text-right">{ui.colMilestoneSpend}</th>
                      <th className="py-2 px-2 font-medium text-right">{ui.colLivingRentSpend}</th>
                      {result.isSecondAttempt && (
                        <th className="py-2 px-2 font-medium text-right">
                          {ui.colSecondAttemptBuffer}
                        </th>
                      )}
                      <th className="py-2 px-2 font-medium text-right">{ui.colMonthTotal}</th>
                      <th className="py-2 px-2 font-medium text-right">{ui.colCumSpend}</th>
                      <th className="py-2 px-2 font-medium text-right">{ui.colMonthlySaving}</th>
                      <th className="py-2 pl-2 font-medium text-right">{ui.colCumSaving}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {result.monthlyPlan.map(row => (
                      <tr
                        key={row.monthIndex}
                        className="hover:bg-gray-50/70 dark:hover:bg-gray-800/30"
                      >
                        <td className="py-2 pr-3 font-mono font-medium">M{row.monthIndex}</td>
                        <td className="py-2 px-2">
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                            {ui.stageNames[row.stageId]}
                          </span>
                        </td>
                        <td className="py-2 px-2 text-right font-mono">
                          {row.milestoneSpend > 0 ? `¥${formatCny(row.milestoneSpend)}` : '—'}
                        </td>
                        <td className="py-2 px-2 text-right font-mono">
                          ¥{formatCny(row.livingAndRentSpend)}
                        </td>
                        {result.isSecondAttempt && (
                          <td className="py-2 px-2 text-right font-mono text-amber-600 dark:text-amber-400">
                            ¥{formatCny(row.secondAttemptBufferSpend)}
                          </td>
                        )}
                        <td className="py-2 px-2 text-right font-mono font-semibold">
                          ¥{formatCny(row.totalMonthSpend)}
                        </td>
                        <td className="py-2 px-2 text-right font-mono text-gray-500 dark:text-gray-400">
                          ¥{formatCny(row.cumulativeSpend)}
                        </td>
                        <td className="py-2 px-2 text-right font-mono text-emerald-600 dark:text-emerald-400">
                          ¥{formatCny(row.suggestedMonthlySaving)}
                        </td>
                        <td className="py-2 pl-2 text-right font-mono text-gray-600 dark:text-gray-300">
                          ¥{formatCny(row.cumulativeSavings)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Disclaimer */}
            <div className="flex items-start gap-2 text-[11px] text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-800 rounded-xl p-3.5">
              <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
              <span>{ui.disclaimer}</span>
            </div>
          </>
        )}
      </div>
    </ToolPage>
  )
}
