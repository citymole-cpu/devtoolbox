import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  CHILD_ORDER_LIST,
  CITY_POLICY_META,
  CITY_POLICY_ORDER,
  MATERNITY_SCENARIO_PRESETS,
  calculateRecommendedLeaveDays,
  getDefaultMedicalRef,
  parseAndCalculateMaternityBenefit,
  presetToRawInput,
  type ChildOrderKey,
  type CityPolicyTierKey,
  type DeliveryType,
  type MaternityErrorCode,
  type MaternityRawInput,
  type MaternityResult,
  type MaternityScenarioPreset,
} from '../../lib/maternityLeaveBenefitCalculator'
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Baby,
  Building2,
  CalendarDays,
  CheckCircle2,
  Coins,
  HeartPulse,
  Info,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react'

const DEFAULT_PRESET = MATERNITY_SCENARIO_PRESETS[0]
const QUICK_BIRTH_COUNTS = [1, 2, 3]
const QUICK_REIMBURSEMENT_RATES = [60, 75, 80, 90]
const QUICK_PATERNITY_DAYS = [10, 15, 20, 30]

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatSignedMoney(value: number): string {
  const abs = formatMoney(Math.abs(value))
  if (Math.abs(value) < 0.005) return '0.00'
  return value > 0 ? `+${abs}` : `-${abs}`
}

interface UiCopy {
  presetsTitle: string
  presetLabels: Record<MaternityScenarioPreset['id'], { title: string; subtitle: string }>
  resetBtn: string
  clearBtn: string
  copyReport: string
  leaveConfigTitle: string
  cityTierLabel: string
  cityTiers: Record<CityPolicyTierKey, { title: string; desc: string }>
  childOrderLabel: string
  childOrders: Record<ChildOrderKey, string>
  deliveryTypeLabel: string
  deliveryVaginal: string
  deliveryCesarean: string
  cesareanHint: string
  birthCountLabel: string
  birthCountUnit: string
  birthCountHint: string
  leaveDaysLabel: string
  customLeaveToggle: string
  autoLeaveLabel: string
  daysUnit: string
  leaveFormulaLabel: (
    base: number,
    reward: number,
    cesarean: number,
    multiple: number,
    total: number
  ) => string
  salaryConfigTitle: string
  personalSalaryLabel: string
  personalSalaryHint: string
  companySalaryLabel: string
  companySalaryHint: string
  employerMakeupLabel: string
  employerMakeupDesc: string
  employerMakeupOn: string
  employerMakeupOff: string
  medicalTitle: string
  medicalCostLabel: string
  useRefMedicalBtn: string
  reimbursementRateLabel: string
  paternityDaysLabel: string
  spouseSalaryLabel: string
  perMonthUnit: string
  kpiAllowanceTitle: string
  kpiAllowanceSub: (daily: string, days: number) => string
  kpiMakeupTitle: string
  kpiMakeupSurplusTitle: string
  kpiMakeupSubBelow: (shortfall: string, diff: string) => string
  kpiMakeupSubSurplus: (surplus: string) => string
  kpiTotalIncomeTitle: string
  kpiTotalIncomeSub: (personal: string, normal: string, diff: string) => string
  kpiMedicalPaternityTitle: string
  kpiMedicalPaternitySub: (reimbursed: string, paternityPay: string) => string
  comparisonTitle: string
  barNormalSalary: string
  barAllowance: string
  barEmployerMakeup: string
  barPaternityPay: string
  barMedicalOutOfPocket: string
  barHouseholdNet: string
  leaveBreakdownTitle: string
  pillBase: string
  pillReward: string
  pillCesarean: string
  pillMultiple: string
  adviceTitle: string
  adviceAllowanceBelowMakeupOn: (shortfall: string) => string
  adviceAllowanceBelowMakeupOff: (shortfall: string) => string
  adviceAllowanceSurplus: (surplus: string) => string
  adviceMedicalCap: (cost: string, outOfPocket: string) => string
  adviceParityDiff: (orderLabel: string, hintDays: number) => string
  relatedToolsLabel: string
  dueDateLinkText: string
  childCostLinkText: string
  disclaimer: string
  scheduleTitle: string
  scheduleSubtitle: (months: number, totalDays: number) => string
  colMonth: string
  colDays: string
  colAllowance: string
  colMakeup: string
  colPaternity: string
  colMonthTotal: string
  colCumulative: string
  monthLabel: (idx: number) => string
  totalRowLabel: string
  emptyHint: string
  errors: Record<MaternityErrorCode, string>
}

function getUiCopy(lang: Language): UiCopy {
  if (lang === 'en-US') {
    return {
      presetsTitle: 'Scenario Presets',
      presetLabels: {
        tier1_makeup: { title: 'Beijing/Shanghai · Top-up', subtitle: '158d · Vaginal · 80% med' },
        guangdong_cesarean: { title: 'Guangzhou/SZ · Cesarean', subtitle: '193d · +15d · 2nd child' },
        twins_high_salary: { title: 'Twins · No Top-up', subtitle: 'No makeup · High salary' },
        company_higher_base: { title: 'High Company Base', subtitle: 'Allowance > personal pay' },
      },
      resetBtn: 'Reset',
      clearBtn: 'Clear',
      copyReport: 'Copy Summary',
      leaveConfigTitle: 'City Policy & Leave Days',
      cityTierLabel: 'City / Region Tier',
      cityTiers: {
        beijing_shanghai: { title: 'Beijing / Shanghai', desc: '98 + 60 = 158 days ref' },
        guangzhou_shenzhen: { title: 'Guangdong / Zhejiang', desc: '98 + 80 = 178 days ref' },
        standard_province: { title: 'Standard Provinces', desc: '98 + 60 = 158 days ref' },
        high_reward_province: { title: 'High-Reward Regions', desc: '98 + 90 = 188 days ref' },
      },
      childOrderLabel: 'Child Order',
      childOrders: {
        first: '1st Child',
        second: '2nd Child',
        third_plus: '3rd+ Child',
      },
      deliveryTypeLabel: 'Delivery Method',
      deliveryVaginal: 'Vaginal Delivery',
      deliveryCesarean: 'Cesarean / Dystocia (+15d)',
      cesareanHint: 'Statutory +15 days for cesarean or dystocia',
      birthCountLabel: 'Number of Babies',
      birthCountUnit: 'baby(ies)',
      birthCountHint: '+15 days for each additional baby beyond 1',
      leaveDaysLabel: 'Total Maternity Leave Days',
      customLeaveToggle: 'Custom Leave Days',
      autoLeaveLabel: 'Auto-calculated',
      daysUnit: 'days',
      leaveFormulaLabel: (base, reward, cesarean, multiple, total) =>
        `${base} base + ${reward} regional + ${cesarean} cesarean + ${multiple} multiple = ${total} days`,
      salaryConfigTitle: 'Salary, Allowance Base & Medical',
      personalSalaryLabel: 'Your Monthly Avg Salary',
      personalSalaryHint: 'Used for normal salary baseline & top-up check',
      companySalaryLabel: 'Company Last-Year Avg Monthly Salary',
      companySalaryHint: 'Social security maternity allowance base (÷ 30 × leave days)',
      employerMakeupLabel: 'Employer Top-up Policy',
      employerMakeupDesc: 'Whether employer pays shortfall when allowance < salary',
      employerMakeupOn: 'Yes — Employer tops up shortfall',
      employerMakeupOff: 'No — Receive allowance only',
      medicalTitle: 'Medical & Spouse Paternity Leave',
      medicalCostLabel: 'Total Maternity Medical Cost',
      useRefMedicalBtn: 'Use Ref',
      reimbursementRateLabel: 'Insurance Reimbursement (%)',
      paternityDaysLabel: 'Spouse Paternity Leave (Days)',
      spouseSalaryLabel: 'Spouse Monthly Salary',
      perMonthUnit: '/ mo',
      kpiAllowanceTitle: 'Maternity Allowance Total',
      kpiAllowanceSub: (daily, days) => `${daily}/day × ${days} days (company base)`,
      kpiMakeupTitle: 'Employer Top-up',
      kpiMakeupSurplusTitle: 'Allowance Surplus',
      kpiMakeupSubBelow: (shortfall, diff) =>
        `Shortfall ${shortfall} · Diff vs normal: ${diff}`,
      kpiMakeupSubSurplus: surplus => `Allowance exceeds normal salary by +${surplus}`,
      kpiTotalIncomeTitle: 'Leave Period Total Income',
      kpiTotalIncomeSub: (personal, normal, diff) =>
        `Personal ${personal} vs normal ${normal} (${diff})`,
      kpiMedicalPaternityTitle: 'Medical Out-of-Pocket',
      kpiMedicalPaternitySub: (reimbursed, paternityPay) =>
        `Reimbursed ${reimbursed} · Paternity pay ${paternityPay}`,
      comparisonTitle: 'Income & Expense Comparison',
      barNormalSalary: 'Normal Salary Baseline (Leave Period)',
      barAllowance: 'Maternity Allowance (Social Security)',
      barEmployerMakeup: 'Employer Top-up',
      barPaternityPay: 'Spouse Paternity Leave Pay',
      barMedicalOutOfPocket: 'Medical Out-of-Pocket',
      barHouseholdNet: 'Household Net After Medical',
      leaveBreakdownTitle: 'Leave Days Composition',
      pillBase: 'Statutory Base',
      pillReward: 'Regional Reward',
      pillCesarean: 'Cesarean',
      pillMultiple: 'Multiple Births',
      adviceTitle: 'Policy Insights & Reminders',
      adviceAllowanceBelowMakeupOn: shortfall =>
        `Allowance Below Salary (${shortfall}): Your salary exceeds the company's average base. Confirm with HR in writing that the employer pays the full shortfall and check payroll timing.`,
      adviceAllowanceBelowMakeupOff: shortfall =>
        `Income Shortfall Warning (${shortfall}): Without employer top-up, your maternity income is lower than normal salary. Verify local rules—many regions legally require employers to cover the gap.`,
      adviceAllowanceSurplus: surplus =>
        `Allowance Exceeds Salary (+${surplus}): Under standard "higher-of-two" rules, the surplus from the higher company average base belongs to the employee.`,
      adviceMedicalCap: (cost, outOfPocket) =>
        `Medical Cap Check: Estimated total medical fee ${cost} leaves ${outOfPocket} out-of-pocket. Check local fixed-quota limits, designated hospitals, and cross-city filing rules in advance.`,
      adviceParityDiff: (orderLabel, hintDays) =>
        `Child Order Policy (${orderLabel}): Reward leave and parental leave vary by province${hintDays > 0 ? ` (3rd-child policies may add ~${hintDays} extra days in some regions)` : ''}. Verify local regulations.`,
      relatedToolsLabel: 'Related Tools:',
      dueDateLinkText: 'Due Date Calculator',
      childCostLinkText: 'Child Raising Cost Calculator',
      disclaimer:
        'Note: Social security bases, reward leave eligibility, medical reimbursement caps, and tax rules vary by city and employer. Results are for planning reference only.',
      scheduleTitle: 'Monthly Payout Schedule',
      scheduleSubtitle: (months, totalDays) => `${months} installments across ${totalDays} leave days`,
      colMonth: 'Month',
      colDays: 'Days',
      colAllowance: 'Allowance',
      colMakeup: 'Top-up',
      colPaternity: 'Paternity Pay',
      colMonthTotal: 'Monthly Total',
      colCumulative: 'Cumulative',
      monthLabel: idx => `Month ${idx}`,
      totalRowLabel: 'Total',
      emptyHint: 'Enter valid parameters above to view maternity benefit calculations.',
      errors: {
        empty_personal_salary: 'Please enter your monthly average salary.',
        invalid_personal_salary: 'Personal monthly salary must be a valid number.',
        negative_personal_salary: 'Personal monthly salary cannot be negative.',
        personal_salary_too_large: 'Personal monthly salary exceeds the 1,000,000 limit.',
        empty_company_salary: 'Please enter the company last-year average monthly salary.',
        invalid_company_salary: 'Company average salary must be a valid number.',
        negative_company_salary: 'Company average salary cannot be negative.',
        company_salary_too_large: 'Company average salary exceeds the 1,000,000 limit.',
        empty_leave_days: 'Please enter custom maternity leave days.',
        invalid_leave_days: 'Maternity leave days must be a valid integer.',
        leave_days_out_of_range: 'Maternity leave days must be between 1 and 365.',
        empty_birth_count: 'Please enter the number of babies.',
        invalid_birth_count: 'Number of babies must be a valid integer.',
        birth_count_out_of_range: 'Number of babies must be between 1 and 6.',
        empty_medical_cost: 'Please enter maternity medical cost.',
        invalid_medical_cost: 'Medical cost must be a valid number.',
        negative_medical_cost: 'Medical cost cannot be negative.',
        medical_cost_too_large: 'Medical cost exceeds the 1,000,000 limit.',
        empty_reimbursement_rate: 'Please enter the medical reimbursement rate.',
        invalid_reimbursement_rate: 'Reimbursement rate must be a valid number.',
        reimbursement_rate_out_of_range: 'Reimbursement rate must be between 0% and 100%.',
        empty_paternity_days: 'Please enter spouse paternity leave days.',
        invalid_paternity_days: 'Paternity leave days must be a valid integer.',
        paternity_days_out_of_range: 'Paternity leave days must be between 0 and 60.',
        empty_spouse_salary: 'Please enter spouse monthly salary.',
        invalid_spouse_salary: 'Spouse monthly salary must be a valid number.',
        negative_spouse_salary: 'Spouse monthly salary cannot be negative.',
        spouse_salary_too_large: 'Spouse monthly salary exceeds the 1,000,000 limit.',
      },
    }
  }

  if (lang === 'ja-JP') {
    return {
      presetsTitle: 'シナリオプリセット',
      presetLabels: {
        tier1_makeup: { title: '北京・上海（差額補填あり）', subtitle: '158日・自然分娩・医療費80%' },
        guangdong_cesarean: { title: '広東/浙江（帝王切開）', subtitle: '193日・+15日・第2子' },
        twins_high_salary: { title: '双子・高給与（補填なし）', subtitle: '補填なし・手取り減少試算' },
        company_higher_base: { title: '会社平均給与が高め', subtitle: '手当が本人給与を上回る場合' },
      },
      resetBtn: 'リセット',
      clearBtn: 'クリア',
      copyReport: '結果をコピー',
      leaveConfigTitle: '地域制度・産休日数設定',
      cityTierLabel: '都市・地域区分',
      cityTiers: {
        beijing_shanghai: { title: '北京・上海区分', desc: '98 + 60 = 158日目安' },
        guangzhou_shenzhen: { title: '広東・浙江等', desc: '98 + 80 = 178日目安' },
        standard_province: { title: '標準省市区分', desc: '98 + 60 = 158日目安' },
        high_reward_province: { title: '長期奨励休暇地域', desc: '98 + 90 = 188日目安' },
      },
      childOrderLabel: '出生順位',
      childOrders: {
        first: '第1子',
        second: '第2子',
        third_plus: '第3子以降',
      },
      deliveryTypeLabel: '分娩方法',
      deliveryVaginal: '自然分娩',
      deliveryCesarean: '帝王切開・難産 (+15日)',
      cesareanHint: '帝王切開・難産は法定基準で +15 日加算',
      birthCountLabel: '出産児数（多胎）',
      birthCountUnit: '人',
      birthCountHint: '多胎の場合、1人増えるごとに +15 日加算',
      leaveDaysLabel: '産休総日数',
      customLeaveToggle: '日数を手動指定',
      autoLeaveLabel: '自動算出',
      daysUnit: '日',
      leaveFormulaLabel: (base, reward, cesarean, multiple, total) =>
        `基本 ${base} + 地域奨励 ${reward} + 帝王切開 ${cesarean} + 多胎 ${multiple} = ${total} 日`,
      salaryConfigTitle: '給与・給付基準・医療費設定',
      personalSalaryLabel: '本人月平均給与',
      personalSalaryHint: '通常給与基準および会社差額補填の判定に使用',
      companySalaryLabel: '会社前年度平均月給（給付基準）',
      companySalaryHint: '出産手当の算定基準（÷ 30 × 産休日数）',
      employerMakeupLabel: '会社による差額補填',
      employerMakeupDesc: '手当が本人給与を下回る場合に会社が差額を補填するか',
      employerMakeupOn: 'あり — 会社が差額を補填',
      employerMakeupOff: 'なし — 出産手当のみ受給',
      medicalTitle: '出産医療費・配偶者育休',
      medicalCostLabel: '出産医療費総額',
      useRefMedicalBtn: '参考値',
      reimbursementRateLabel: '医療保険給付割合 (%)',
      paternityDaysLabel: '配偶者看護・育児休暇日数',
      spouseSalaryLabel: '配偶者月給',
      perMonthUnit: '/ 月',
      kpiAllowanceTitle: '出産手当総額',
      kpiAllowanceSub: (daily, days) => `日額 ${daily} × ${days} 日（会社平均基準）`,
      kpiMakeupTitle: '会社差額補填額',
      kpiMakeupSurplusTitle: '手当上乗せ差額',
      kpiMakeupSubBelow: (shortfall, diff) => `不足額 ${shortfall} · 通常給与差 ${diff}`,
      kpiMakeupSubSurplus: surplus => `会社平均基準により通常給与より +${surplus}`,
      kpiTotalIncomeTitle: '産休期間 総収入',
      kpiTotalIncomeSub: (personal, normal, diff) =>
        `本人分 ${personal} / 通常基準 ${normal} (${diff})`,
      kpiMedicalPaternityTitle: '医療費自己負担',
      kpiMedicalPaternitySub: (reimbursed, paternityPay) =>
        `保険給付 ${reimbursed} · 配偶者休暇給与 ${paternityPay}`,
      comparisonTitle: '収入・支出内訳比較',
      barNormalSalary: '産休期間中の通常給与基準',
      barAllowance: '出産手当（社会保険支給）',
      barEmployerMakeup: '会社差額補填',
      barPaternityPay: '配偶者看護休暇給与',
      barMedicalOutOfPocket: '医療費自己負担額',
      barHouseholdNet: '医療費控除後の世帯純手取り',
      leaveBreakdownTitle: '産休日数の内訳',
      pillBase: '法定基本',
      pillReward: '地域奨励',
      pillCesarean: '帝王切開',
      pillMultiple: '多胎加算',
      adviceTitle: '試算サマリーと実務アドバイス',
      adviceAllowanceBelowMakeupOn: shortfall =>
        `手当が給与より低い状態（差額 ${shortfall}）：会社平均給与より本人給与が高いため差額が発生します。人事に補填規定・支給タイミングを書面で確認してください。`,
      adviceAllowanceBelowMakeupOff: shortfall =>
        `減収アラート（差額 ${shortfall}）：差額補填なしの場合、通常給与より手取りが減少します。多くの地域では法定上、会社側の差額補填義務があるため社内規程をご確認ください。`,
      adviceAllowanceSurplus: surplus =>
        `手当が本人給与を上回るケース（+${surplus}）：「高い方を支給」原則に基づき、会社平均基準による差額増分は本人に帰属します。`,
      adviceMedicalCap: (cost, outOfPocket) =>
        `医療費上限の確認：医療費 ${cost} のうち自己負担目安は ${outOfPocket} です。地域の定額上限・指定病院・事前届出要件を必ずご確認ください。`,
      adviceParityDiff: (orderLabel, hintDays) =>
        `出生順位別の制度差（${orderLabel}）：奨励休暇や育児休暇は地域によって異なります${hintDays > 0 ? `（第3子でさらに約 ${hintDays} 日加算される地域もあります）` : ''}。`,
      relatedToolsLabel: '関連ツール:',
      dueDateLinkText: '出産予定日計算機',
      childCostLinkText: '子育て費用計算機',
      disclaimer:
        '※各地の社会保険・出産奨励休暇・医療費上限・税制は異なるため、本結果は試算の参考値です。実際の支給額は自治体および勤務先の規定に従います。',
      scheduleTitle: '月別受取予定スケジュール',
      scheduleSubtitle: (months, totalDays) => `全 ${months} 回（計 ${totalDays} 日分）`,
      colMonth: '月次',
      colDays: '日数',
      colAllowance: '出産手当',
      colMakeup: '会社補填',
      colPaternity: '配偶者給与',
      colMonthTotal: '当月合計',
      colCumulative: '累計受取',
      monthLabel: idx => `第 ${idx} ヶ月`,
      totalRowLabel: '合計',
      emptyHint: '有効な条件を入力すると出産手当と産休給与の試算結果が表示されます。',
      errors: {
        empty_personal_salary: '本人の月平均給与を入力してください。',
        invalid_personal_salary: '本人月平均給与は有効な数値で入力してください。',
        negative_personal_salary: '本人月平均給与は 0 以上で入力してください。',
        personal_salary_too_large: '本人月平均給与が上限（1,000,000）を超えています。',
        empty_company_salary: '会社前年度平均月給を入力してください。',
        invalid_company_salary: '会社平均月給は有効な数値で入力してください。',
        negative_company_salary: '会社平均月給は 0 以上で入力してください。',
        company_salary_too_large: '会社平均月給が上限（1,000,000）を超えています。',
        empty_leave_days: '産休日数を入力してください。',
        invalid_leave_days: '産休日数は整数で入力してください。',
        leave_days_out_of_range: '産休日数は 1〜365 日の範囲で入力してください。',
        empty_birth_count: '出産児数を入力してください。',
        invalid_birth_count: '出産児数は整数で入力してください。',
        birth_count_out_of_range: '出産児数は 1〜6 人の範囲で入力してください。',
        empty_medical_cost: '出産医療費を入力してください。',
        invalid_medical_cost: '出産医療費は有効な数値で入力してください。',
        negative_medical_cost: '出産医療費は 0 以上で入力してください。',
        medical_cost_too_large: '出産医療費が上限（1,000,000）を超えています。',
        empty_reimbursement_rate: '医保給付割合を入力してください。',
        invalid_reimbursement_rate: '医保給付割合は有効な数値で入力してください。',
        reimbursement_rate_out_of_range: '医保給付割合は 0%〜100% の範囲で入力してください。',
        empty_paternity_days: '配偶者休暇日数を入力してください。',
        invalid_paternity_days: '配偶者休暇日数は整数で入力してください。',
        paternity_days_out_of_range: '配偶者休暇日数は 0〜60 日の範囲で入力してください。',
        empty_spouse_salary: '配偶者月給を入力してください。',
        invalid_spouse_salary: '配偶者月給は有効な数値で入力してください。',
        negative_spouse_salary: '配偶者月給は 0 以上で入力してください。',
        spouse_salary_too_large: '配偶者月給が上限（1,000,000）を超えています。',
      },
    }
  }

  return {
    presetsTitle: '场景预设',
    presetLabels: {
      tier1_makeup: { title: '京沪一孩 · 单位补差', subtitle: '158天 · 顺产 · 医保报销80%' },
      guangdong_cesarean: { title: '广深二孩 · 剖宫产', subtitle: '193天 · 剖宫产+15天 · 补差' },
      twins_high_salary: { title: '双胞胎 · 高薪无补差', subtitle: '188天 · 津贴低于工资未补差' },
      company_higher_base: { title: '高基数三孩 · 津贴更高', subtitle: '单位均值高于个人工资' },
    },
    resetBtn: '重置默认',
    clearBtn: '清空',
    copyReport: '复制测算摘要',
    leaveConfigTitle: '所在城市档位与产假天数',
    cityTierLabel: '城市/地区档位（参考天数）',
    cityTiers: {
      beijing_shanghai: { title: '北京 / 上海档', desc: '98基础 + 60奖励 = 158天' },
      guangzhou_shenzhen: { title: '广深 / 浙江档', desc: '98基础 + 80奖励 = 178天' },
      standard_province: { title: '多数省市标准档', desc: '98基础 + 60奖励 = 158天' },
      high_reward_province: { title: '高奖励假省份档', desc: '98基础 + 90奖励 = 188天' },
    },
    childOrderLabel: '生育胎次',
    childOrders: {
      first: '一孩',
      second: '二孩',
      third_plus: '三孩及以上',
    },
    deliveryTypeLabel: '分娩方式',
    deliveryVaginal: '顺产',
    deliveryCesarean: '剖宫产 / 难产（+15天）',
    cesareanHint: '剖宫产或难产按法定口径增加 15 天产假',
    birthCountLabel: '本次分娩胎数',
    birthCountUnit: '胎',
    birthCountHint: '多胞胎每多生育一胎增加 15 天产假',
    leaveDaysLabel: '产假总天数',
    customLeaveToggle: '自定义产假天数',
    autoLeaveLabel: '按规则自动计算',
    daysUnit: '天',
    leaveFormulaLabel: (base, reward, cesarean, multiple, total) =>
      `${base}天基础 + ${reward}天奖励 + ${cesarean}天剖宫产 + ${multiple}天多胞胎 = ${total}天`,
    salaryConfigTitle: '薪资基数、医疗费与陪产假',
    personalSalaryLabel: '本人月平均工资（元）',
    personalSalaryHint: '用于测算正常应发工资与是否低于津贴',
    companySalaryLabel: '单位上年度职工月平均工资（元）',
    companySalaryHint: '生育津贴计发基数（日津贴 = 基数 ÷ 30）',
    employerMakeupLabel: '单位是否补差',
    employerMakeupDesc: '津贴低于本人原工资时，单位是否按原工资补足差额',
    employerMakeupOn: '单位补差 — 按原工资补足差额',
    employerMakeupOff: '不补差 — 仅按生育津贴发放',
    medicalTitle: '生育医疗费与配偶陪产假',
    medicalCostLabel: '生育医疗费总额（元）',
    useRefMedicalBtn: '填入参考价',
    reimbursementRateLabel: '医保报销比例（%）',
    paternityDaysLabel: '配偶陪产假天数',
    spouseSalaryLabel: '配偶月薪（元）',
    perMonthUnit: '/ 月',
    kpiAllowanceTitle: '生育津贴总额',
    kpiAllowanceSub: (daily, days) => `日津贴 ${daily} 元 × ${days} 天（按单位上年度基数）`,
    kpiMakeupTitle: '单位补差金额',
    kpiMakeupSurplusTitle: '津贴高于原工资溢出',
    kpiMakeupSubBelow: (shortfall, diff) =>
      `津贴缺口 ${shortfall} 元 · 相比正常工资 ${diff} 元`,
    kpiMakeupSubSurplus: surplus => `按“就高不就低”原则，溢出 +${surplus} 元归个人`,
    kpiTotalIncomeTitle: '产假期间总收入',
    kpiTotalIncomeSub: (personal, normal, diff) =>
      `本人实得 ${personal} · 原工资基准 ${normal}（差额 ${diff}）`,
    kpiMedicalPaternityTitle: '生育医疗费自付',
    kpiMedicalPaternitySub: (reimbursed, paternityPay) =>
      `医保报销 ${reimbursed} 元 · 陪产假工资 ${paternityPay} 元`,
    comparisonTitle: '收入与医疗支出对比',
    barNormalSalary: '产假期间正常应发工资基准',
    barAllowance: '生育津贴总额（社保基金发放）',
    barEmployerMakeup: '单位补差金额',
    barPaternityPay: '配偶陪产假工资',
    barMedicalOutOfPocket: '生育医疗费自付部分',
    barHouseholdNet: '扣除医疗自付后家庭净现金流',
    leaveBreakdownTitle: '产假天数构成明细',
    pillBase: '法定基础产假',
    pillReward: '地方奖励假',
    pillCesarean: '剖宫产增加',
    pillMultiple: '多胞胎增加',
    adviceTitle: '政策建议与风险提示',
    adviceAllowanceBelowMakeupOn: shortfall =>
      `津贴低于原工资提醒（缺口 ${shortfall} 元）：您的个人月薪高于单位上年度平均工资，已按单位补差计算。建议产假前与 HR 书面确认单位补差政策及发放周期（按月垫付或一次性补发）。`,
    adviceAllowanceBelowMakeupOff: shortfall =>
      `产假降薪预警（缺口 ${shortfall} 元）：当前未启用单位补差，产假期间个人收入将低于正常工资。建议与单位确认当地政策——多数地区规定生育津贴低于本人原工资时，差额应由用人单位补足。`,
    adviceAllowanceSurplus: surplus =>
      `津贴高于原工资（+${surplus} 元）：单位上年度平均工资高于您本人月薪，按“就高不就低”原则，生育津贴高出原工资部分通常归个人所有。`,
    adviceMedicalCap: (cost, outOfPocket) =>
      `医保报销上限提醒：医疗费 ${cost} 元按当前比例报销后仍需自付 ${outOfPocket} 元。各地生育医保普遍设有定额报销上限、定点医院及产前备案要求，建议提前向参保地医保局确认。`,
    adviceParityDiff: (orderLabel, hintDays) =>
      `胎次政策差异提示（当前：${orderLabel}）：一孩、二孩、三孩的奖励假与育儿假在部分省市存在差异${hintDays > 0 ? `（如部分地区三孩奖励假可再多约 ${hintDays} 天）` : ''}，请以当地最新人口与计划生育条例为准。`,
    relatedToolsLabel: '相关工具：',
    dueDateLinkText: '预产期计算器',
    childCostLinkText: '孩子养育成本计算器',
    disclaimer:
      '提示：各地生育津贴计发基数、奖励假天数、医保定额报销上限与个税减免口径不同，本测算结果仅供参考，实际以参保地社保/医保部门及用人单位规定为准。',
    scheduleTitle: '按月到账计划表',
    scheduleSubtitle: (months, totalDays) => `共 ${months} 个月度周期 · 合计 ${totalDays} 天产假`,
    colMonth: '周期',
    colDays: '计发天数',
    colAllowance: '生育津贴',
    colMakeup: '单位补差',
    colPaternity: '陪产假工资',
    colMonthTotal: '当月合计到账',
    colCumulative: '累计到账',
    monthLabel: idx => `第 ${idx} 个月`,
    totalRowLabel: '合计',
    emptyHint: '请在上方输入有效参数，即可实时测算生育津贴、补差金额与按月到账计划。',
    errors: {
      empty_personal_salary: '请输入本人月平均工资。',
      invalid_personal_salary: '本人月平均工资必须是有效数字。',
      negative_personal_salary: '本人月平均工资不能为负数。',
      personal_salary_too_large: '本人月平均工资超出 1,000,000 上限。',
      empty_company_salary: '请输入单位上年度职工月平均工资。',
      invalid_company_salary: '单位上年度月平均工资必须是有效数字。',
      negative_company_salary: '单位上年度月平均工资不能为负数。',
      company_salary_too_large: '单位上年度月平均工资超出 1,000,000 上限。',
      empty_leave_days: '请输入自定义产假天数。',
      invalid_leave_days: '产假天数必须是整数。',
      leave_days_out_of_range: '产假天数须在 1–365 天之间。',
      empty_birth_count: '请输入本次分娩胎数。',
      invalid_birth_count: '分娩胎数必须是整数。',
      birth_count_out_of_range: '分娩胎数须在 1–6 胎之间。',
      empty_medical_cost: '请输入生育医疗费总额。',
      invalid_medical_cost: '生育医疗费必须是有效数字。',
      negative_medical_cost: '生育医疗费不能为负数。',
      medical_cost_too_large: '生育医疗费超出 1,000,000 上限。',
      empty_reimbursement_rate: '请输入医保报销比例。',
      invalid_reimbursement_rate: '医保报销比例必须是有效数字。',
      reimbursement_rate_out_of_range: '医保报销比例须在 0%–100% 之间。',
      empty_paternity_days: '请输入配偶陪产假天数。',
      invalid_paternity_days: '配偶陪产假天数必须是整数。',
      paternity_days_out_of_range: '配偶陪产假天数须在 0–60 天之间。',
      empty_spouse_salary: '请输入配偶月薪。',
      invalid_spouse_salary: '配偶月薪必须是有效数字。',
      negative_spouse_salary: '配偶月薪不能为负数。',
      spouse_salary_too_large: '配偶月薪超出 1,000,000 上限。',
    },
  }
}

function ComparisonBarChart({
  result,
  ui,
}: {
  result: MaternityResult
  ui: UiCopy
}) {
  const rows = [
    {
      label: ui.barNormalSalary,
      value: result.normalSalaryDuringLeave,
      color: 'bg-slate-400 dark:bg-slate-500',
    },
    {
      label: ui.barAllowance,
      value: result.maternityAllowanceTotal,
      color: 'bg-emerald-500',
    },
    {
      label: ui.barEmployerMakeup,
      value: result.employerMakeupAmount,
      color: 'bg-sky-500',
    },
    {
      label: ui.barPaternityPay,
      value: result.paternityLeavePay,
      color: 'bg-indigo-500',
    },
    {
      label: ui.barMedicalOutOfPocket,
      value: result.medicalOutOfPocket,
      color: 'bg-rose-500',
    },
    {
      label: ui.barHouseholdNet,
      value: Math.max(0, result.householdNetCashAfterMedical),
      color: 'bg-orange-500',
    },
  ]

  const maxVal = Math.max(1, ...rows.map(r => r.value))

  return (
    <div className="space-y-3">
      {rows.map(row => {
        const pct = Math.min(100, Math.max(0, (row.value / maxVal) * 100))
        return (
          <div key={row.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs gap-2">
              <span className="text-gray-700 dark:text-gray-300 truncate">{row.label}</span>
              <span className="font-semibold text-gray-900 dark:text-gray-100 tabular-nums shrink-0">
                {formatMoney(row.value)}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${row.color}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default function MaternityLeaveBenefitCalculator() {
  const { language } = useI18n()
  const ui = useMemo(() => getUiCopy(language), [language])

  const [rawInput, setRawInput] = useState<MaternityRawInput>(() =>
    presetToRawInput(DEFAULT_PRESET)
  )

  const parsedBirthCount = useMemo(() => {
    const n = Number(rawInput.birthCount.trim())
    return Number.isInteger(n) && n >= 1 && n <= 6 ? n : 1
  }, [rawInput.birthCount])

  const recommendedBreakdown = useMemo(
    () =>
      calculateRecommendedLeaveDays(
        rawInput.cityTier,
        rawInput.deliveryType,
        parsedBirthCount
      ),
    [rawInput.cityTier, rawInput.deliveryType, parsedBirthCount]
  )

  const outcome = useMemo(() => parseAndCalculateMaternityBenefit(rawInput), [rawInput])
  const result = outcome.result
  const errorMessage = outcome.error ? ui.errors[outcome.error] : null

  const applyPreset = (preset: MaternityScenarioPreset) => {
    setRawInput(presetToRawInput(preset))
  }

  const handleCityTierChange = (tier: CityPolicyTierKey) => {
    const meta = CITY_POLICY_META[tier]
    setRawInput(prev => ({
      ...prev,
      cityTier: tier,
      paternityLeaveDays: String(meta.defaultPaternityDays),
      medicalCost: String(getDefaultMedicalRef(tier, prev.deliveryType)),
      reimbursementRatePct: String(meta.defaultReimbursementRatePct),
      customLeaveDays: prev.useCustomLeaveDays
        ? prev.customLeaveDays
        : String(
            calculateRecommendedLeaveDays(tier, prev.deliveryType, parsedBirthCount)
              .recommendedTotalDays
          ),
    }))
  }

  const handleDeliveryChange = (delivery: DeliveryType) => {
    setRawInput(prev => ({
      ...prev,
      deliveryType: delivery,
      medicalCost: String(getDefaultMedicalRef(prev.cityTier, delivery)),
      customLeaveDays: prev.useCustomLeaveDays
        ? prev.customLeaveDays
        : String(
            calculateRecommendedLeaveDays(prev.cityTier, delivery, parsedBirthCount)
              .recommendedTotalDays
          ),
    }))
  }

  const handleReset = () => applyPreset(DEFAULT_PRESET)

  const handleClear = () => {
    setRawInput(prev => ({
      ...prev,
      personalMonthlySalary: '',
      companyAvgSalary: '',
      medicalCost: '',
      spouseMonthlySalary: '',
    }))
  }

  const copySummaryText = useMemo(() => {
    if (!result) return ''
    return [
      `[${ui.cityTiers[result.input.cityTier].title} · ${ui.childOrders[result.input.childOrder]}]`,
      `${ui.leaveDaysLabel}: ${result.leaveDaysBreakdown.appliedTotalDays} ${ui.daysUnit}`,
      `${ui.kpiAllowanceTitle}: ${formatMoney(result.maternityAllowanceTotal)}`,
      `${ui.kpiMakeupTitle}: ${formatMoney(result.employerMakeupAmount)}`,
      `${ui.kpiTotalIncomeTitle}: ${formatMoney(result.householdTotalIncome)}`,
      `${ui.kpiMedicalPaternityTitle}: ${formatMoney(result.medicalOutOfPocket)}`,
      `${ui.barPaternityPay}: ${formatMoney(result.paternityLeavePay)}`,
      `${ui.barHouseholdNet}: ${formatMoney(result.householdNetCashAfterMedical)}`,
    ].join('\n')
  }, [result, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Presets & Actions */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 inline-flex items-center gap-1 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-orange-500" />
              {ui.presetsTitle}:
            </span>
            {MATERNITY_SCENARIO_PRESETS.map(preset => {
              const label = ui.presetLabels[preset.id]
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="px-2.5 py-1.5 text-left rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 hover:border-orange-400 dark:hover:border-orange-500 transition-colors"
                >
                  <div className="text-xs font-medium text-gray-800 dark:text-gray-100">
                    {label.title}
                  </div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400">
                    {label.subtitle}
                  </div>
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-2">
            {result && <CopyButton text={copySummaryText} label={ui.copyReport} />}
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {ui.resetBtn}
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {ui.clearBtn}
            </button>
          </div>
        </div>

        {/* Inputs Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: City Policy & Leave Configuration */}
          <div className="lg:col-span-6 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-5">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-orange-500" />
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.leaveConfigTitle}
              </h2>
            </div>

            {/* City Policy Tier */}
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.cityTierLabel}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {CITY_POLICY_ORDER.map(tier => {
                  const active = rawInput.cityTier === tier
                  return (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => handleCityTierChange(tier)}
                      className={`p-2.5 text-left rounded-lg border transition-colors ${
                        active
                          ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40'
                          : 'border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-800/50 hover:border-gray-300'
                      }`}
                    >
                      <div
                        className={`text-xs font-semibold ${
                          active
                            ? 'text-orange-600 dark:text-orange-400'
                            : 'text-gray-800 dark:text-gray-200'
                        }`}
                      >
                        {ui.cityTiers[tier].title}
                      </div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400">
                        {ui.cityTiers[tier].desc}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Child Order & Delivery Type */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {ui.childOrderLabel}
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {CHILD_ORDER_LIST.map(order => {
                    const active = rawInput.childOrder === order
                    return (
                      <button
                        key={order}
                        type="button"
                        onClick={() => setRawInput(prev => ({ ...prev, childOrder: order }))}
                        className={`py-2 px-2 text-xs rounded-lg border transition-colors ${
                          active
                            ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 font-medium'
                            : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-gray-300'
                        }`}
                      >
                        {ui.childOrders[order]}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {ui.deliveryTypeLabel}
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['vaginal', 'cesarean'] as DeliveryType[]).map(type => {
                    const active = rawInput.deliveryType === type
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => handleDeliveryChange(type)}
                        className={`py-2 px-2 text-xs rounded-lg border transition-colors ${
                          active
                            ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 font-medium'
                            : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-gray-300'
                        }`}
                      >
                        {type === 'vaginal' ? ui.deliveryVaginal : ui.deliveryCesarean}
                      </button>
                    )
                  })}
                </div>
                <p className="mt-1 text-[11px] text-gray-400">{ui.cesareanHint}</p>
              </div>
            </div>

            {/* Birth Count & Leave Days */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {ui.birthCountLabel}
                </label>
                <div className="flex gap-1.5 mb-2">
                  {QUICK_BIRTH_COUNTS.map(n => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRawInput(prev => ({ ...prev, birthCount: String(n) }))}
                      className={`flex-1 py-1 text-xs rounded-md border transition-colors ${
                        rawInput.birthCount === String(n)
                          ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 font-medium'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-300'
                      }`}
                    >
                      {n} {ui.birthCountUnit}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min={1}
                  max={6}
                  step={1}
                  value={rawInput.birthCount}
                  onChange={e => setRawInput(prev => ({ ...prev, birthCount: e.target.value }))}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                />
                <p className="mt-1 text-[11px] text-gray-400">{ui.birthCountHint}</p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                    {ui.leaveDaysLabel} ({ui.daysUnit})
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setRawInput(prev => ({
                        ...prev,
                        useCustomLeaveDays: !prev.useCustomLeaveDays,
                        customLeaveDays: String(recommendedBreakdown.recommendedTotalDays),
                      }))
                    }
                    className={`text-[11px] px-2 py-0.5 rounded border transition-colors ${
                      rawInput.useCustomLeaveDays
                        ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 font-medium'
                        : 'border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400'
                    }`}
                  >
                    {rawInput.useCustomLeaveDays ? ui.customLeaveToggle : ui.autoLeaveLabel}
                  </button>
                </div>

                {rawInput.useCustomLeaveDays ? (
                  <input
                    type="number"
                    min={1}
                    max={365}
                    step={1}
                    value={rawInput.customLeaveDays}
                    onChange={e =>
                      setRawInput(prev => ({ ...prev, customLeaveDays: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-orange-400 dark:border-orange-600 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                  />
                ) : (
                  <div className="w-full px-3 py-2 text-sm font-semibold rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-100/70 dark:bg-gray-800/70 text-gray-900 dark:text-gray-100 tabular-nums">
                    {recommendedBreakdown.recommendedTotalDays} {ui.daysUnit}
                  </div>
                )}
                <p className="mt-1.5 text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.leaveFormulaLabel(
                    recommendedBreakdown.baseDays,
                    recommendedBreakdown.rewardDays,
                    recommendedBreakdown.cesareanDays,
                    recommendedBreakdown.multipleBirthDays,
                    recommendedBreakdown.recommendedTotalDays
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* Right: Salary, Medical & Spouse Paternity */}
          <div className="lg:col-span-6 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-5">
            <div className="flex items-center gap-2">
              <Wallet className="w-4 h-4 text-orange-500" />
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.salaryConfigTitle}
              </h2>
            </div>

            {/* Salaries */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {ui.personalSalaryLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  step="100"
                  value={rawInput.personalMonthlySalary}
                  onChange={e =>
                    setRawInput(prev => ({ ...prev, personalMonthlySalary: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                />
                <p className="mt-1 text-[11px] text-gray-400">{ui.personalSalaryHint}</p>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {ui.companySalaryLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  step="100"
                  value={rawInput.companyAvgSalary}
                  onChange={e =>
                    setRawInput(prev => ({ ...prev, companyAvgSalary: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                />
                <p className="mt-1 text-[11px] text-gray-400">{ui.companySalaryHint}</p>
              </div>
            </div>

            {/* Employer Makeup Toggle */}
            <div className="p-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-800/50 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-orange-500" />
                  {ui.employerMakeupLabel}
                </div>
                <div className="text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.employerMakeupDesc}
                </div>
              </div>
              <div className="flex gap-1.5">
                {[true, false].map(flag => {
                  const active = rawInput.employerMakesUpDifference === flag
                  return (
                    <button
                      key={String(flag)}
                      type="button"
                      onClick={() =>
                        setRawInput(prev => ({ ...prev, employerMakesUpDifference: flag }))
                      }
                      className={`px-2.5 py-1.5 text-xs rounded-lg border transition-colors ${
                        active
                          ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 font-medium'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                      }`}
                    >
                      {flag ? ui.employerMakeupOn : ui.employerMakeupOff}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Medical & Paternity */}
            <div className="pt-1 border-t border-gray-100 dark:border-gray-800 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                      {ui.medicalCostLabel}
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setRawInput(prev => ({
                          ...prev,
                          medicalCost: String(
                            getDefaultMedicalRef(prev.cityTier, prev.deliveryType)
                          ),
                        }))
                      }
                      className="text-[11px] text-orange-600 dark:text-orange-400 hover:underline"
                    >
                      {ui.useRefMedicalBtn} (
                      {getDefaultMedicalRef(rawInput.cityTier, rawInput.deliveryType)})
                    </button>
                  </div>
                  <input
                    type="number"
                    min={0}
                    step="100"
                    value={rawInput.medicalCost}
                    onChange={e =>
                      setRawInput(prev => ({ ...prev, medicalCost: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    {ui.reimbursementRateLabel}
                  </label>
                  <div className="flex gap-1 mb-2">
                    {QUICK_REIMBURSEMENT_RATES.map(r => (
                      <button
                        key={r}
                        type="button"
                        onClick={() =>
                          setRawInput(prev => ({ ...prev, reimbursementRatePct: String(r) }))
                        }
                        className={`flex-1 py-1 text-xs rounded-md border transition-colors ${
                          rawInput.reimbursementRatePct === String(r)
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
                    step="1"
                    value={rawInput.reimbursementRatePct}
                    onChange={e =>
                      setRawInput(prev => ({ ...prev, reimbursementRatePct: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    {ui.paternityDaysLabel}
                  </label>
                  <div className="flex gap-1 mb-2">
                    {QUICK_PATERNITY_DAYS.map(d => (
                      <button
                        key={d}
                        type="button"
                        onClick={() =>
                          setRawInput(prev => ({ ...prev, paternityLeaveDays: String(d) }))
                        }
                        className={`flex-1 py-1 text-xs rounded-md border transition-colors ${
                          rawInput.paternityLeaveDays === String(d)
                            ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 font-medium'
                            : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                        }`}
                      >
                        {d}{ui.daysUnit}
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    step={1}
                    value={rawInput.paternityLeaveDays}
                    onChange={e =>
                      setRawInput(prev => ({ ...prev, paternityLeaveDays: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    {ui.spouseSalaryLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="100"
                    value={rawInput.spouseMonthlySalary}
                    onChange={e =>
                      setRawInput(prev => ({ ...prev, spouseMonthlySalary: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                  />
                </div>
              </div>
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
        {!result && !errorMessage && (
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-8 text-center text-sm text-gray-500 dark:text-gray-400">
            {ui.emptyHint}
          </div>
        )}

        {result && (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mb-1">
                  <span>{ui.kpiAllowanceTitle}</span>
                  <Coins className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {formatMoney(result.maternityAllowanceTotal)}
                </div>
                <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiAllowanceSub(
                    formatMoney(result.dailyAllowance),
                    result.input.maternityLeaveDays
                  )}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mb-1">
                  <span>
                    {result.isAllowanceBelowSalary
                      ? ui.kpiMakeupTitle
                      : ui.kpiMakeupSurplusTitle}
                  </span>
                  <ShieldCheck className="w-4 h-4 text-sky-500" />
                </div>
                <div className="text-2xl font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                  {result.isAllowanceBelowSalary
                    ? formatMoney(result.employerMakeupAmount)
                    : `+${formatMoney(result.allowanceSurplus)}`}
                </div>
                <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                  {result.isAllowanceBelowSalary
                    ? ui.kpiMakeupSubBelow(
                        formatMoney(result.salaryShortfall),
                        formatSignedMoney(result.diffVsNormalSalary)
                      )
                    : ui.kpiMakeupSubSurplus(formatMoney(result.allowanceSurplus))}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mb-1">
                  <span>{ui.kpiTotalIncomeTitle}</span>
                  <Users className="w-4 h-4 text-orange-500" />
                </div>
                <div className="text-2xl font-bold text-gray-900 dark:text-gray-100 tabular-nums">
                  {formatMoney(result.householdTotalIncome)}
                </div>
                <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiTotalIncomeSub(
                    formatMoney(result.personalMaternityIncome),
                    formatMoney(result.normalSalaryDuringLeave),
                    formatSignedMoney(result.diffVsNormalSalary)
                  )}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mb-1">
                  <span>{ui.kpiMedicalPaternityTitle}</span>
                  <HeartPulse className="w-4 h-4 text-rose-500" />
                </div>
                <div className="text-2xl font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                  {formatMoney(result.medicalOutOfPocket)}
                </div>
                <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiMedicalPaternitySub(
                    formatMoney(result.medicalReimbursed),
                    formatMoney(result.paternityLeavePay)
                  )}
                </div>
              </div>
            </div>

            {/* Insights & Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Advice Card */}
              <div className="lg:col-span-6 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <Info className="w-4 h-4 text-orange-500" />
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.adviceTitle}
                  </h3>
                </div>

                {result.isAllowanceBelowSalary ? (
                  <div
                    className={`flex items-start gap-2.5 p-3 rounded-lg text-xs leading-relaxed ${
                      result.input.employerMakesUpDifference
                        ? 'bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-900/50'
                        : 'bg-red-50 dark:bg-red-950/30 text-red-800 dark:text-red-200 border border-red-200 dark:border-red-900/50'
                    }`}
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      {result.input.employerMakesUpDifference
                        ? ui.adviceAllowanceBelowMakeupOn(formatMoney(result.salaryShortfall))
                        : ui.adviceAllowanceBelowMakeupOff(formatMoney(result.salaryShortfall))}
                    </span>
                  </div>
                ) : (
                  <div className="flex items-start gap-2.5 p-3 rounded-lg text-xs leading-relaxed bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-900/50">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{ui.adviceAllowanceSurplus(formatMoney(result.allowanceSurplus))}</span>
                  </div>
                )}

                <div className="flex items-start gap-2.5 p-3 rounded-lg text-xs leading-relaxed bg-gray-50 dark:bg-gray-800/60 text-gray-700 dark:text-gray-300">
                  <HeartPulse className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <span>
                    {ui.adviceMedicalCap(
                      formatMoney(result.input.medicalCost),
                      formatMoney(result.medicalOutOfPocket)
                    )}
                  </span>
                </div>

                <div className="flex items-start gap-2.5 p-3 rounded-lg text-xs leading-relaxed bg-gray-50 dark:bg-gray-800/60 text-gray-700 dark:text-gray-300">
                  <Baby className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                  <span>
                    {ui.adviceParityDiff(
                      ui.childOrders[result.input.childOrder],
                      CITY_POLICY_META[result.input.cityTier].thirdChildBonusDaysHint
                    )}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                  <span className="text-gray-500 dark:text-gray-400">
                    {ui.relatedToolsLabel}
                  </span>
                  <Link
                    to="/misc/due-date-calculator"
                    className="inline-flex items-center gap-1 text-orange-600 dark:text-orange-400 hover:underline font-medium"
                  >
                    {ui.dueDateLinkText}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    to="/misc/child-raising-cost-calculator"
                    className="inline-flex items-center gap-1 text-orange-600 dark:text-orange-400 hover:underline font-medium"
                  >
                    {ui.childCostLinkText}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <p className="text-[11px] text-gray-400 dark:text-gray-500 pt-1 border-t border-gray-100 dark:border-gray-800">
                  {ui.disclaimer}
                </p>
              </div>

              {/* Comparison Bars & Leave Days Pills */}
              <div className="lg:col-span-6 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-5">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-3">
                    {ui.comparisonTitle}
                  </h3>
                  <ComparisonBarChart result={result} ui={ui} />
                </div>

                <div className="pt-3 border-t border-gray-100 dark:border-gray-800">
                  <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    {ui.leaveBreakdownTitle} ({result.leaveDaysBreakdown.appliedTotalDays}{' '}
                    {ui.daysUnit})
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div className="p-2 rounded-lg bg-gray-50 dark:bg-gray-800/70">
                      <div className="text-[11px] text-gray-500 dark:text-gray-400">
                        {ui.pillBase}
                      </div>
                      <div className="font-semibold text-gray-900 dark:text-gray-100 tabular-nums">
                        {result.leaveDaysBreakdown.baseDays} {ui.daysUnit}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-gray-50 dark:bg-gray-800/70">
                      <div className="text-[11px] text-gray-500 dark:text-gray-400">
                        {ui.pillReward}
                      </div>
                      <div className="font-semibold text-gray-900 dark:text-gray-100 tabular-nums">
                        +{result.leaveDaysBreakdown.rewardDays} {ui.daysUnit}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-gray-50 dark:bg-gray-800/70">
                      <div className="text-[11px] text-gray-500 dark:text-gray-400">
                        {ui.pillCesarean}
                      </div>
                      <div className="font-semibold text-gray-900 dark:text-gray-100 tabular-nums">
                        +{result.leaveDaysBreakdown.cesareanDays} {ui.daysUnit}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-gray-50 dark:bg-gray-800/70">
                      <div className="text-[11px] text-gray-500 dark:text-gray-400">
                        {ui.pillMultiple}
                      </div>
                      <div className="font-semibold text-gray-900 dark:text-gray-100 tabular-nums">
                        +{result.leaveDaysBreakdown.multipleBirthDays} {ui.daysUnit}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Monthly Payout Schedule */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {ui.scheduleTitle}
                </h3>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.scheduleSubtitle(
                    result.monthlySchedule.length,
                    result.input.maternityLeaveDays
                  )}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-3 font-medium">{ui.colMonth}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.colDays}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.colAllowance}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.colMakeup}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.colPaternity}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.colMonthTotal}</th>
                      <th className="py-2 pl-3 font-medium text-right">{ui.colCumulative}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                    {result.monthlySchedule.map(row => (
                      <tr key={row.monthIndex} className="text-gray-700 dark:text-gray-300">
                        <td className="py-2 pr-3 font-medium text-gray-900 dark:text-gray-100">
                          {ui.monthLabel(row.monthIndex)}
                        </td>
                        <td className="py-2 px-3 text-right tabular-nums">
                          {row.daysInMonth} {ui.daysUnit}
                        </td>
                        <td className="py-2 px-3 text-right tabular-nums text-emerald-600 dark:text-emerald-400">
                          {formatMoney(row.maternityAllowance)}
                        </td>
                        <td className="py-2 px-3 text-right tabular-nums text-sky-600 dark:text-sky-400">
                          {formatMoney(row.employerMakeup)}
                        </td>
                        <td className="py-2 px-3 text-right tabular-nums text-indigo-600 dark:text-indigo-400">
                          {formatMoney(row.paternityPay)}
                        </td>
                        <td className="py-2 px-3 text-right tabular-nums font-semibold text-gray-900 dark:text-gray-100">
                          {formatMoney(row.monthlyTotalIncome)}
                        </td>
                        <td className="py-2 pl-3 text-right tabular-nums text-gray-600 dark:text-gray-400">
                          {formatMoney(row.cumulativeIncome)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-gray-200 dark:border-gray-700 font-semibold text-gray-900 dark:text-gray-100">
                      <td className="py-2.5 pr-3">{ui.totalRowLabel}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums">
                        {result.input.maternityLeaveDays} {ui.daysUnit}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-emerald-600 dark:text-emerald-400">
                        {formatMoney(result.maternityAllowanceTotal)}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-sky-600 dark:text-sky-400">
                        {formatMoney(result.employerMakeupAmount)}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-indigo-600 dark:text-indigo-400">
                        {formatMoney(result.paternityLeavePay)}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums">
                        {formatMoney(result.householdTotalIncome)}
                      </td>
                      <td className="py-2.5 pl-3 text-right tabular-nums">
                        {formatMoney(result.householdTotalIncome)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </ToolPage>
  )
}
