import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  calculateSocialInsurance,
  computeBaseBounds,
  DEFAULT_INSURANCE_RATES,
  DEFAULT_MONTHLY_SALARY,
  DEFAULT_SOCIAL_AVG_SALARY,
  type BaseClampStatus,
  type BaseMode,
  type InsuranceKey,
  type InsuranceRatesInput,
  type SocialInsuranceErrorCode,
} from '../../lib/socialInsuranceCalculator'
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  Calculator,
  Info,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trash2,
  User,
  Wallet,
} from 'lucide-react'

interface SocialPreset {
  id: string
  monthlySalary: string
  socialAvgSalary: string
  label: Record<Language, string>
}

const SOCIAL_PRESETS: SocialPreset[] = [
  {
    id: 'regular-10k',
    monthlySalary: '10000',
    socialAvgSalary: '9000',
    label: {
      'zh-CN': '月薪 10,000（常规）',
      'en-US': '¥10,000 Salary (Standard)',
      'ja-JP': '月給 10,000元（標準）',
    },
  },
  {
    id: 'floor-4k',
    monthlySalary: '4000',
    socialAvgSalary: '9000',
    label: {
      'zh-CN': '月薪 4,000（下限封顶）',
      'en-US': '¥4,000 Salary (Floor Cap)',
      'ja-JP': '月給 4,000元（下限適用）',
    },
  },
  {
    id: 'ceiling-35k',
    monthlySalary: '35000',
    socialAvgSalary: '9000',
    label: {
      'zh-CN': '月薪 35,000（上限封顶）',
      'en-US': '¥35,000 Salary (Ceiling Cap)',
      'ja-JP': '月給 35,000元（上限適用）',
    },
  },
  {
    id: 'tier1-20k',
    monthlySalary: '20000',
    socialAvgSalary: '12000',
    label: {
      'zh-CN': '一线城市 20,000 / 社平 12,000',
      'en-US': 'Tier-1 ¥20,000 / Avg ¥12,000',
      'ja-JP': '一線都市 20,000 / 平均 12,000',
    },
  },
]

const INSURANCE_KEYS: readonly InsuranceKey[] = [
  'pension',
  'medical',
  'unemployment',
  'injury',
  'maternity',
]

function cloneDefaultRates(): InsuranceRatesInput {
  return {
    pension: { ...DEFAULT_INSURANCE_RATES.pension },
    medical: { ...DEFAULT_INSURANCE_RATES.medical },
    unemployment: { ...DEFAULT_INSURANCE_RATES.unemployment },
    injury: { ...DEFAULT_INSURANCE_RATES.injury },
    maternity: { ...DEFAULT_INSURANCE_RATES.maternity },
  }
}

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatTrim(value: number): string {
  if (!Number.isFinite(value)) return '0'
  return String(Number(value.toFixed(2)))
}

interface UiText {
  presetsTitle: string
  copyResult: string
  clear: string
  inputTitle: string
  monthlySalaryLabel: string
  monthlySalaryPlaceholder: string
  socialAvgSalaryLabel: string
  socialAvgSalaryPlaceholder: string
  baseBoundsHint: (floor: string, ceiling: string) => string
  baseBoundsFallbackHint: string
  baseSectionTitle: string
  modeAuto: string
  modeManual: string
  autoBaseDisplayLabel: string
  manualBaseLabel: string
  manualBasePlaceholder: (floor: string, ceiling: string) => string
  clampStatusLabels: Record<BaseClampStatus, string>
  ratesTitle: string
  resetRates: string
  rateNote: string
  colInsurance: string
  colPersonalRate: string
  colEmployerRate: string
  noPersonalContribution: string
  insuranceNames: Record<InsuranceKey, string>
  kpiPersonalTitle: string
  kpiEmployerTitle: string
  kpiGrandTotalTitle: string
  kpiNetSalaryTitle: string
  kpiSalaryRatio: (pct: string) => string
  kpiRateSummary: (rate: string) => string
  kpiAnnualShort: (amt: string) => string
  kpiNetNote: string
  personalExceedsWarning: string
  proportionTitle: string
  salarySplitTitle: string
  legendNetSalary: string
  legendPersonalSocial: string
  contributionSplitTitle: string
  legendPersonalShare: string
  legendEmployerShare: string
  effectiveBaseBadge: string
  tableTitle: string
  colBase: string
  colPersonalAmt: string
  colEmployerAmt: string
  colItemTotal: string
  rowTotal: string
  annualTitle: string
  annualPersonal: string
  annualEmployer: string
  annualGrandTotal: string
  employerMonthlyCost: string
  emptyHint: string
  disclaimer: string
  errors: Record<SocialInsuranceErrorCode, string>
  copySummary: (p: {
    salary: string
    avgSalary: string
    base: string
    baseStatus: string
    floor: string
    ceiling: string
    personalRate: string
    employerRate: string
    personalTotal: string
    employerTotal: string
    grandTotal: string
    netSalary: string
    personalRatio: string
    employerRatio: string
    totalRatio: string
    itemLines: string[]
  }) => string
}

const UI_TEXT: Record<Language, UiText> = {
  'zh-CN': {
    presetsTitle: '快捷场景',
    copyResult: '复制结果',
    clear: '清空',
    inputTitle: '工资与缴费基数设置',
    monthlySalaryLabel: '税前月工资（元）',
    monthlySalaryPlaceholder: '例如 10000',
    socialAvgSalaryLabel: '当地社会平均工资（元/月）',
    socialAvgSalaryPlaceholder: '例如 9000',
    baseBoundsHint: (floor, ceiling) =>
      `按 60%–300% 参考范围，基数下限 ¥${floor}，上限 ¥${ceiling}`,
    baseBoundsFallbackHint: '缴费基数默认按当地社平工资的 60% 下限、300% 上限封顶',
    baseSectionTitle: '社保缴费基数（元/月）',
    modeAuto: '自动按上下限取值',
    modeManual: '手动修改基数',
    autoBaseDisplayLabel: '当前自动核算基数',
    manualBaseLabel: '手动输入缴费基数（元/月）',
    manualBasePlaceholder: (floor, ceiling) => `范围 ¥${floor} – ¥${ceiling}`,
    clampStatusLabels: {
      normal: '工资处于基数上下限内，按实际工资核定',
      floored: '工资低于 60% 下限，已自动按最低基数封顶',
      capped: '工资高于 300% 上限，已自动按最高基数封顶',
      manual: '已启用手动指定缴费基数',
    },
    ratesTitle: '五险参考费率设置（支持手动调整）',
    resetRates: '恢复默认费率',
    rateNote:
      '注：默认参考费率为养老（个人 8%/单位 16%）、医疗（个人 2%/单位 8%）、失业（个人 0.5%/单位 0.5%）、工伤（个人不缴/单位 0.4%）、生育（个人不缴/单位 0.8%），具体以当地社保部门最新规定为准。',
    colInsurance: '险种',
    colPersonalRate: '个人费率 (%)',
    colEmployerRate: '单位费率 (%)',
    noPersonalContribution: '个人不缴 (0%)',
    insuranceNames: {
      pension: '养老保险',
      medical: '医疗保险',
      unemployment: '失业保险',
      injury: '工伤保险',
      maternity: '生育保险',
    },
    kpiPersonalTitle: '个人缴费合计',
    kpiEmployerTitle: '单位缴费合计',
    kpiGrandTotalTitle: '五险缴费总额',
    kpiNetSalaryTitle: '扣社保后实发工资',
    kpiSalaryRatio: pct => `占月工资 ${pct}%`,
    kpiRateSummary: rate => `费率合计 ${rate}%`,
    kpiAnnualShort: amt => `年缴 ¥${amt}`,
    kpiNetNote: '仅扣个人五险（未扣公积金与个税）',
    personalExceedsWarning:
      '提示：当前个人社保缴费总额已超过月工资（如工资低于最低基数且费率较高），实发工资按 ¥0.00 保底显示。',
    proportionTitle: '工资去向与承担比例',
    salarySplitTitle: '税前月工资扣除结构',
    legendNetSalary: '扣社保后工资',
    legendPersonalSocial: '个人社保',
    contributionSplitTitle: '五险总缴费承担结构',
    legendPersonalShare: '个人承担',
    legendEmployerShare: '单位承担',
    effectiveBaseBadge: '生效基数',
    tableTitle: '五险分项缴纳明细表',
    colBase: '缴费基数',
    colPersonalAmt: '个人缴纳（元）',
    colEmployerAmt: '单位缴纳（元）',
    colItemTotal: '分项合计（元）',
    rowTotal: '五险合计',
    annualTitle: '年度汇算与企业用人成本参考',
    annualPersonal: '年度个人缴费',
    annualEmployer: '年度单位缴费',
    annualGrandTotal: '年度社保总缴费',
    employerMonthlyCost: '企业月均用人总成本（工资+单位社保）',
    emptyHint: '请输入税前月工资与当地社平工资，或点击上方快捷场景开始测算',
    disclaimer:
      '免责声明：本工具仅按常见五险参考费率与 60%–300% 基数上下限进行前端本地估算，各地医疗/工伤/生育费率、大病医保固定额及公积金规则存在差异，实际缴费与扣款请以当地社保部门最新规定及单位核算为准。',
    errors: {
      empty_monthly_salary: '请输入税前月工资',
      invalid_monthly_salary: '税前月工资必须是有效数字',
      non_positive_monthly_salary: '税前月工资必须大于 0',
      monthly_salary_out_of_range: '税前月工资超出支持上限（最高 10,000,000 元）',
      empty_social_avg_salary: '请输入当地社会平均工资',
      invalid_social_avg_salary: '当地社会平均工资必须是有效数字',
      non_positive_social_avg_salary: '当地社会平均工资必须大于 0',
      social_avg_salary_out_of_range: '当地社会平均工资超出支持上限（最高 10,000,000 元）',
      empty_manual_base: '请输入手动缴费基数',
      invalid_manual_base: '手动缴费基数必须是有效数字',
      non_positive_manual_base: '手动缴费基数必须大于 0',
      manual_base_below_floor: '手动缴费基数越界：不能低于当地社平工资 60% 下限',
      manual_base_above_ceiling: '手动缴费基数越界：不能高于当地社平工资 300% 上限',
      invalid_rate: '社保费率必须是有效数字',
      negative_rate: '社保费率不能为负数',
      rate_exceeds_100: '单项社保费率不能超过 100%',
    },
    copySummary: p =>
      [
        '【五险社保缴费测算结果】',
        `税前月工资：¥${p.salary} | 当地社平工资：¥${p.avgSalary}`,
        `缴费基数：¥${p.base}（${p.baseStatus}；范围 ¥${p.floor} – ¥${p.ceiling}）`,
        `个人费率合计：${p.personalRate}% | 单位费率合计：${p.employerRate}%`,
        `个人缴费合计：¥${p.personalTotal}/月（占工资 ${p.personalRatio}%）`,
        `单位缴费合计：¥${p.employerTotal}/月（占工资 ${p.employerRatio}%）`,
        `五险缴费总额：¥${p.grandTotal}/月（占工资 ${p.totalRatio}%）`,
        `扣社保后实发工资（未扣个税/公积金）：¥${p.netSalary}`,
        '--- 五险分项明细 ---',
        ...p.itemLines,
        '（注：仅供参考，实际以当地社保部门最新规定为准）',
      ].join('\n'),
  },
  'en-US': {
    presetsTitle: 'Quick Presets',
    copyResult: 'Copy Result',
    clear: 'Clear',
    inputTitle: 'Salary & Contribution Base Settings',
    monthlySalaryLabel: 'Monthly Gross Salary (CNY)',
    monthlySalaryPlaceholder: 'e.g. 10000',
    socialAvgSalaryLabel: 'Local Social Avg Wage (CNY/mo)',
    socialAvgSalaryPlaceholder: 'e.g. 9000',
    baseBoundsHint: (floor, ceiling) =>
      `60%–300% reference bounds: floor ¥${floor}, ceiling ¥${ceiling}`,
    baseBoundsFallbackHint: 'Contribution base defaults to 60% floor and 300% ceiling of local avg wage',
    baseSectionTitle: 'Contribution Base (CNY/mo)',
    modeAuto: 'Auto (Clamped to Bounds)',
    modeManual: 'Manual Base',
    autoBaseDisplayLabel: 'Auto-Calculated Base',
    manualBaseLabel: 'Manual Contribution Base (CNY/mo)',
    manualBasePlaceholder: (floor, ceiling) => `Range ¥${floor} – ¥${ceiling}`,
    clampStatusLabels: {
      normal: 'Salary is within bounds; base equals salary',
      floored: 'Salary is below 60% floor; clamped to minimum base',
      capped: 'Salary exceeds 300% ceiling; clamped to maximum base',
      manual: 'Using manually specified contribution base',
    },
    ratesTitle: 'Five-Insurance Reference Rates (Editable)',
    resetRates: 'Reset Defaults',
    rateNote:
      'Note: Default reference rates are Pension (8% emp / 16% co), Medical (2% / 8%), Unemployment (0.5% / 0.5%), Work Injury (0% / 0.4%), Maternity (0% / 0.8%). Subject to local social security regulations.',
    colInsurance: 'Insurance',
    colPersonalRate: 'Employee Rate (%)',
    colEmployerRate: 'Employer Rate (%)',
    noPersonalContribution: 'Employer only (0%)',
    insuranceNames: {
      pension: 'Pension Insurance',
      medical: 'Medical Insurance',
      unemployment: 'Unemployment Insurance',
      injury: 'Work Injury Insurance',
      maternity: 'Maternity Insurance',
    },
    kpiPersonalTitle: 'Employee Total',
    kpiEmployerTitle: 'Employer Total',
    kpiGrandTotalTitle: 'Total Contributions',
    kpiNetSalaryTitle: 'Salary After Social Ins.',
    kpiSalaryRatio: pct => `${pct}% of gross salary`,
    kpiRateSummary: rate => `Total rate ${rate}%`,
    kpiAnnualShort: amt => `Annual ¥${amt}`,
    kpiNetNote: 'Before IIT & housing fund',
    personalExceedsWarning:
      'Note: Employee social insurance contribution exceeds monthly salary; net salary after social insurance is floored at ¥0.00.',
    proportionTitle: 'Salary & Contribution Breakdown',
    salarySplitTitle: 'Gross Salary Allocation',
    legendNetSalary: 'Net After Social Ins.',
    legendPersonalSocial: 'Employee Social Ins.',
    contributionSplitTitle: 'Total Contribution Split',
    legendPersonalShare: 'Employee Share',
    legendEmployerShare: 'Employer Share',
    effectiveBaseBadge: 'Effective Base',
    tableTitle: 'Five-Insurance Itemized Breakdown',
    colBase: 'Base',
    colPersonalAmt: 'Employee (¥)',
    colEmployerAmt: 'Employer (¥)',
    colItemTotal: 'Subtotal (¥)',
    rowTotal: 'Total',
    annualTitle: 'Annual Summary & Employer Labor Cost',
    annualPersonal: 'Annual Employee Total',
    annualEmployer: 'Annual Employer Total',
    annualGrandTotal: 'Annual Grand Total',
    employerMonthlyCost: 'Monthly Employer Cost (Salary + Employer Ins.)',
    emptyHint: 'Enter monthly salary and local social average wage, or select a preset above',
    disclaimer:
      'Disclaimer: Calculations use common reference rates and 60%–300% base bounds for client-side estimation only. Actual rates, base limits, and fixed medical fees vary by city; please follow official local social security regulations.',
    errors: {
      empty_monthly_salary: 'Please enter monthly gross salary',
      invalid_monthly_salary: 'Monthly gross salary must be a valid number',
      non_positive_monthly_salary: 'Monthly gross salary must be greater than 0',
      monthly_salary_out_of_range: 'Monthly gross salary exceeds maximum (10,000,000)',
      empty_social_avg_salary: 'Please enter local social average wage',
      invalid_social_avg_salary: 'Local social average wage must be a valid number',
      non_positive_social_avg_salary: 'Local social average wage must be greater than 0',
      social_avg_salary_out_of_range: 'Local social average wage exceeds maximum (10,000,000)',
      empty_manual_base: 'Please enter manual contribution base',
      invalid_manual_base: 'Manual contribution base must be a valid number',
      non_positive_manual_base: 'Manual contribution base must be greater than 0',
      manual_base_below_floor: 'Contribution base out of bounds: cannot be below the 60% floor',
      manual_base_above_ceiling: 'Contribution base out of bounds: cannot exceed the 300% ceiling',
      invalid_rate: 'Contribution rate must be a valid number',
      negative_rate: 'Contribution rate cannot be negative',
      rate_exceeds_100: 'Single insurance rate cannot exceed 100%',
    },
    copySummary: p =>
      [
        '[Social Insurance Contribution Estimate]',
        `Monthly Salary: ¥${p.salary} | Local Avg Wage: ¥${p.avgSalary}`,
        `Contribution Base: ¥${p.base} (${p.baseStatus}; bounds ¥${p.floor} – ¥${p.ceiling})`,
        `Total Rates: Employee ${p.personalRate}% | Employer ${p.employerRate}%`,
        `Employee Total: ¥${p.personalTotal}/mo (${p.personalRatio}% of salary)`,
        `Employer Total: ¥${p.employerTotal}/mo (${p.employerRatio}% of salary)`,
        `Grand Total: ¥${p.grandTotal}/mo (${p.totalRatio}% of salary)`,
        `Salary After Social Ins. (before IIT & housing fund): ¥${p.netSalary}`,
        '--- Itemized Breakdown ---',
        ...p.itemLines,
        '(For reference only; subject to local social security authority rules.)',
      ].join('\n'),
  },
  'ja-JP': {
    presetsTitle: 'プリセット',
    copyResult: '結果をコピー',
    clear: 'クリア',
    inputTitle: '給与・納付基数の設定',
    monthlySalaryLabel: '税引前月収（元）',
    monthlySalaryPlaceholder: '例: 10000',
    socialAvgSalaryLabel: '地域社会平均賃金（元/月）',
    socialAvgSalaryPlaceholder: '例: 9000',
    baseBoundsHint: (floor, ceiling) =>
      `60%–300% 基準範囲：下限 ¥${floor}、上限 ¥${ceiling}`,
    baseBoundsFallbackHint: '納付基数は地域平均賃金の 60% 下限・300% 上限で自動制限されます',
    baseSectionTitle: '社会保険納付基数（元/月）',
    modeAuto: '上下限で自動算出',
    modeManual: '基数を手動指定',
    autoBaseDisplayLabel: '自動算出された納付基数',
    manualBaseLabel: '手動納付基数（元/月）',
    manualBasePlaceholder: (floor, ceiling) => `範囲 ¥${floor} – ¥${ceiling}`,
    clampStatusLabels: {
      normal: '給与は上下限範囲内のため実給与を適用',
      floored: '給与が 60% 下限未満のため下限基数を適用',
      capped: '給与が 300% 上限超のため上限基数を適用',
      manual: '手動指定された納付基数を適用中',
    },
    ratesTitle: '五険の参考料率設定（手動変更可）',
    resetRates: '初期値に戻す',
    rateNote:
      '注：初期値は一般的な参考料率（養老：個人8%/会社16%、医療：2%/8%、失業：0.5%/0.5%、労災：個人負担なし/0.4%、出産：個人負担なし/0.8%）です。最新規定は地域当局に準拠してください。',
    colInsurance: '保険種別',
    colPersonalRate: '個人料率 (%)',
    colEmployerRate: '会社料率 (%)',
    noPersonalContribution: '個人負担なし (0%)',
    insuranceNames: {
      pension: '養老保険（年金）',
      medical: '医療保険',
      unemployment: '失業保険',
      injury: '労災保険（工傷）',
      maternity: '出産保険（生育）',
    },
    kpiPersonalTitle: '個人負担合計',
    kpiEmployerTitle: '会社負担合計',
    kpiGrandTotalTitle: '五険納付総額',
    kpiNetSalaryTitle: '社保控除後給与',
    kpiSalaryRatio: pct => `月収比 ${pct}%`,
    kpiRateSummary: rate => `料率合計 ${rate}%`,
    kpiAnnualShort: amt => `年額 ¥${amt}`,
    kpiNetNote: '所得税・公積金控除前',
    personalExceedsWarning:
      '注意：個人負担合計が月収を上回っているため、社保控除後給与は ¥0.00 として表示しています。',
    proportionTitle: '給与配分と負担割合',
    salarySplitTitle: '税引前月収の内訳',
    legendNetSalary: '社保控除後給与',
    legendPersonalSocial: '個人社保負担',
    contributionSplitTitle: '社会保険料の負担内訳',
    legendPersonalShare: '個人負担',
    legendEmployerShare: '会社負担',
    effectiveBaseBadge: '適用基数',
    tableTitle: '五険 項目別納付明細表',
    colBase: '納付基数',
    colPersonalAmt: '個人負担（元）',
    colEmployerAmt: '会社負担（元）',
    colItemTotal: '小計（元）',
    rowTotal: '五険合計',
    annualTitle: '年額換算・企業人件費参考',
    annualPersonal: '年間個人負担',
    annualEmployer: '年間会社負担',
    annualGrandTotal: '年間納付総額',
    employerMonthlyCost: '企業月額総人件費（給与＋会社社保）',
    emptyHint: '税引前月収と地域社会平均賃金を入力するか、上のプリセットを選択してください',
    disclaimer:
      '免責事項：本ツールは標準参考料率および 60%–300% 上下限に基づくブラウザ内試算です。医療固定費や料率・基数は地域により異なるため、必ず各地域の社会保険当局の最新規定をご確認ください。',
    errors: {
      empty_monthly_salary: '税引前月収を入力してください',
      invalid_monthly_salary: '税引前月収は有効な数値で入力してください',
      non_positive_monthly_salary: '税引前月収は 0 より大きい値を入力してください',
      monthly_salary_out_of_range: '税引前月収が上限（10,000,000元）を超えています',
      empty_social_avg_salary: '地域社会平均賃金を入力してください',
      invalid_social_avg_salary: '地域社会平均賃金は有効な数値で入力してください',
      non_positive_social_avg_salary: '地域社会平均賃金は 0 より大きい値を入力してください',
      social_avg_salary_out_of_range: '地域社会平均賃金が上限（10,000,000元）を超えています',
      empty_manual_base: '手動納付基数を入力してください',
      invalid_manual_base: '手動納付基数は有効な数値で入力してください',
      non_positive_manual_base: '手動納付基数は 0 より大きい値を入力してください',
      manual_base_below_floor: '納付基数が範囲外です：地域平均賃金の 60% 下限を下回ることはできません',
      manual_base_above_ceiling: '納付基数が範囲外です：地域平均賃金の 300% 上限を超えることはできません',
      invalid_rate: '保険料率は有効な数値で入力してください',
      negative_rate: '保険料率に負の数は指定できません',
      rate_exceeds_100: '各項目の保険料率は 100% 以下で入力してください',
    },
    copySummary: p =>
      [
        '【社会保険料（五険）試算結果】',
        `税引前月収：¥${p.salary} | 地域平均賃金：¥${p.avgSalary}`,
        `納付基数：¥${p.base}（${p.baseStatus}；範囲 ¥${p.floor} – ¥${p.ceiling}）`,
        `合計料率：個人 ${p.personalRate}% | 会社 ${p.employerRate}%`,
        `個人負担合計：¥${p.personalTotal}/月（月収比 ${p.personalRatio}%）`,
        `会社負担合計：¥${p.employerTotal}/月（月収比 ${p.employerRatio}%）`,
        `五険納付総額：¥${p.grandTotal}/月（月収比 ${p.totalRatio}%）`,
        `社保控除後給与（所得税・公積金控除前）：¥${p.netSalary}`,
        '--- 項目別明細 ---',
        ...p.itemLines,
        '（※参考値です。最新規定は各地域の社会保険当局に準拠します）',
      ].join('\n'),
  },
}

export default function SocialInsuranceCalculator() {
  const { language } = useI18n()
  const ui = UI_TEXT[language]

  const [monthlySalary, setMonthlySalary] = useState<string>(DEFAULT_MONTHLY_SALARY)
  const [socialAvgSalary, setSocialAvgSalary] = useState<string>(DEFAULT_SOCIAL_AVG_SALARY)
  const [baseMode, setBaseMode] = useState<BaseMode>('auto')
  const [manualBase, setManualBase] = useState<string>(DEFAULT_MONTHLY_SALARY)
  const [rates, setRates] = useState<InsuranceRatesInput>(cloneDefaultRates)

  const liveBounds = useMemo(() => {
    const val = Number(socialAvgSalary.trim())
    if (!socialAvgSalary.trim() || !Number.isFinite(val) || val <= 0) return null
    return computeBaseBounds(val)
  }, [socialAvgSalary])

  const outcome = useMemo(
    () =>
      calculateSocialInsurance({
        monthlySalary,
        socialAvgSalary,
        baseMode,
        manualBase,
        rates,
      }),
    [monthlySalary, socialAvgSalary, baseMode, manualBase, rates]
  )

  const isCompletelyEmpty =
    monthlySalary.trim() === '' &&
    socialAvgSalary.trim() === '' &&
    (baseMode === 'auto' || manualBase.trim() === '')

  const handlePreset = (preset: SocialPreset) => {
    setMonthlySalary(preset.monthlySalary)
    setSocialAvgSalary(preset.socialAvgSalary)
    setBaseMode('auto')
    setManualBase(preset.monthlySalary)
  }

  const handleModeChange = (nextMode: BaseMode) => {
    if (nextMode === baseMode) return
    if (nextMode === 'manual') {
      if (outcome.ok) {
        setManualBase(String(outcome.data.contributionBase))
      } else if (monthlySalary.trim() !== '') {
        setManualBase(monthlySalary.trim())
      }
    }
    setBaseMode(nextMode)
  }

  const handleRateChange = (
    key: InsuranceKey,
    side: 'personal' | 'employer',
    value: string
  ) => {
    setRates(prev => ({
      ...prev,
      [key]: {
        ...prev[key],
        [side]: value,
      },
    }))
  }

  const handleResetRates = () => {
    setRates(cloneDefaultRates())
  }

  const handleClear = () => {
    setMonthlySalary('')
    setSocialAvgSalary('')
    setBaseMode('auto')
    setManualBase('')
    setRates(cloneDefaultRates())
  }

  const copyText = useMemo(() => {
    if (!outcome.ok) return ''
    const d = outcome.data
    const itemLines = d.items.map(
      it =>
        `${ui.insuranceNames[it.key]}: ${ui.colPersonalAmt} ¥${formatMoney(it.personalAmount)} (${formatTrim(it.personalRate)}%) | ${ui.colEmployerAmt} ¥${formatMoney(it.employerAmount)} (${formatTrim(it.employerRate)}%) | ${ui.colItemTotal} ¥${formatMoney(it.itemTotal)}`
    )
    return ui.copySummary({
      salary: formatMoney(d.monthlySalary),
      avgSalary: formatMoney(d.socialAvgSalary),
      base: formatMoney(d.contributionBase),
      baseStatus: ui.clampStatusLabels[d.baseClampStatus],
      floor: formatMoney(d.baseFloor),
      ceiling: formatMoney(d.baseCeiling),
      personalRate: formatTrim(d.personalRateTotal),
      employerRate: formatTrim(d.employerRateTotal),
      personalTotal: formatMoney(d.personalTotal),
      employerTotal: formatMoney(d.employerTotal),
      grandTotal: formatMoney(d.grandTotal),
      netSalary: formatMoney(d.netSalaryAfterSocial),
      personalRatio: formatTrim(d.personalToSalaryPercent),
      employerRatio: formatTrim(d.employerToSalaryPercent),
      totalRatio: formatTrim(d.totalToSalaryPercent),
      itemLines,
    })
  }, [outcome, ui])

  const personalShareOfGrand = useMemo(() => {
    if (!outcome.ok || outcome.data.grandTotal <= 0) return 0
    return Math.round((outcome.data.personalTotal / outcome.data.grandTotal) * 10000) / 100
  }, [outcome])

  const employerShareOfGrand = useMemo(() => {
    if (!outcome.ok || outcome.data.grandTotal <= 0) return 0
    return Math.max(0, Math.round((100 - personalShareOfGrand) * 100) / 100)
  }, [outcome, personalShareOfGrand])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Top Action Bar: Presets + Copy & Clear */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-orange-500" />
              {ui.presetsTitle}:
            </span>
            {SOCIAL_PRESETS.map(preset => {
              const active =
                monthlySalary.trim() === preset.monthlySalary &&
                socialAvgSalary.trim() === preset.socialAvgSalary &&
                baseMode === 'auto'
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handlePreset(preset)}
                  className={`px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors ${
                    active
                      ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400'
                      : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 text-gray-700 dark:text-gray-200 hover:border-orange-400 hover:text-orange-600 dark:hover:text-orange-400'
                  }`}
                >
                  {preset.label[language]}
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-2">
            {outcome.ok && (
              <CopyButton
                text={copyText}
                label={ui.copyResult}
                className="border border-gray-200 dark:border-gray-700"
              />
            )}
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{ui.clear}</span>
            </button>
          </div>
        </div>

        {/* Main Input Card */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-5">
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-orange-500" />
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {ui.inputTitle}
            </h2>
          </div>

          {/* Salary & Local Social Avg Wage */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.monthlySalaryLabel}
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={monthlySalary}
                onChange={e => setMonthlySalary(e.target.value)}
                placeholder={ui.monthlySalaryPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-base font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                {ui.socialAvgSalaryLabel}
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={socialAvgSalary}
                onChange={e => setSocialAvgSalary(e.target.value)}
                placeholder={ui.socialAvgSalaryPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-base font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {liveBounds
                  ? ui.baseBoundsHint(formatMoney(liveBounds.floor), formatMoney(liveBounds.ceiling))
                  : ui.baseBoundsFallbackHint}
              </p>
            </div>
          </div>

          {/* Contribution Base Section */}
          <div className="pt-3 border-t border-gray-100 dark:border-gray-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-orange-500" />
                {ui.baseSectionTitle}
              </span>
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-xs">
                <button
                  type="button"
                  onClick={() => handleModeChange('auto')}
                  className={`px-3 py-1 font-medium transition-colors ${
                    baseMode === 'auto'
                      ? 'bg-orange-500 text-white'
                      : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  {ui.modeAuto}
                </button>
                <button
                  type="button"
                  onClick={() => handleModeChange('manual')}
                  className={`px-3 py-1 font-medium transition-colors ${
                    baseMode === 'manual'
                      ? 'bg-orange-500 text-white'
                      : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  {ui.modeManual}
                </button>
              </div>
            </div>

            {baseMode === 'auto' ? (
              <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {ui.autoBaseDisplayLabel}:{' '}
                  </span>
                  <span className="font-mono font-semibold text-sm text-gray-900 dark:text-gray-100">
                    {outcome.ok ? `¥${formatMoney(outcome.data.contributionBase)}` : '--'}
                  </span>
                </div>
                {outcome.ok && (
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      outcome.data.baseClampStatus === 'normal'
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                        : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {ui.clampStatusLabels[outcome.data.baseClampStatus]}
                  </span>
                )}
              </div>
            ) : (
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                  {ui.manualBaseLabel}
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={manualBase}
                  onChange={e => setManualBase(e.target.value)}
                  placeholder={
                    liveBounds
                      ? ui.manualBasePlaceholder(
                          formatMoney(liveBounds.floor),
                          formatMoney(liveBounds.ceiling)
                        )
                      : 'e.g. 10000'
                  }
                  className="w-full sm:w-72 px-3.5 py-2 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                />
              </div>
            )}
          </div>

          {/* Five-Insurance Reference Rates Editor */}
          <div className="pt-3 border-t border-gray-100 dark:border-gray-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-orange-500" />
                {ui.ratesTitle}
              </span>
              <button
                type="button"
                onClick={handleResetRates}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                {ui.resetRates}
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 dark:bg-gray-800/60 text-xs text-gray-500 dark:text-gray-400">
                  <tr>
                    <th className="text-left font-medium px-3 py-2 rounded-tl-lg">
                      {ui.colInsurance}
                    </th>
                    <th className="text-left font-medium px-3 py-2">{ui.colPersonalRate}</th>
                    <th className="text-left font-medium px-3 py-2 rounded-tr-lg">
                      {ui.colEmployerRate}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {INSURANCE_KEYS.map(key => {
                    const isEmployerOnly = key === 'injury' || key === 'maternity'
                    return (
                      <tr key={key}>
                        <td className="px-3 py-2 font-medium text-gray-800 dark:text-gray-200 whitespace-nowrap">
                          {ui.insuranceNames[key]}
                        </td>
                        <td className="px-3 py-2">
                          {isEmployerOnly ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-gray-100 dark:bg-gray-800 text-xs font-mono text-gray-500 dark:text-gray-400">
                              {ui.noPersonalContribution}
                            </span>
                          ) : (
                            <input
                              type="text"
                              inputMode="decimal"
                              value={rates[key].personal}
                              onChange={e => handleRateChange(key, 'personal', e.target.value)}
                              className="w-28 px-2.5 py-1.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                            />
                          )}
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="text"
                            inputMode="decimal"
                            value={rates[key].employer}
                            onChange={e => handleRateChange(key, 'employer', e.target.value)}
                            className="w-28 px-2.5 py-1.5 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                          />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <p className="text-xs text-gray-500 dark:text-gray-400">{ui.rateNote}</p>
          </div>

          {/* Validation Errors */}
          {'errors' in outcome && !isCompletelyEmpty && (
            <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3.5 text-sm text-red-700 dark:text-red-300 space-y-1">
              {outcome.errors.map(err => (
                <div key={err} className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <span>{ui.errors[err]}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Empty State */}
        {isCompletelyEmpty && (
          <div className="rounded-xl border border-dashed border-gray-300 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-900/40 p-8 text-center text-sm text-gray-500 dark:text-gray-400">
            {ui.emptyHint}
          </div>
        )}

        {/* Results Section */}
        {outcome.ok && (
          <div className="space-y-5">
            {outcome.data.personalExceedsSalary && (
              <div className="rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 p-3.5 text-sm text-amber-800 dark:text-amber-300 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>{ui.personalExceedsWarning}</span>
              </div>
            )}

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-xl border border-orange-200 dark:border-orange-900/60 bg-orange-50/70 dark:bg-orange-950/30 p-4">
                <div className="text-xs font-medium text-orange-700 dark:text-orange-400 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" />
                  {ui.kpiPersonalTitle}
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-orange-700 dark:text-orange-300">
                  ¥{formatMoney(outcome.data.personalTotal)}
                </div>
                <div className="mt-1 text-xs text-orange-600/90 dark:text-orange-400/80 font-mono">
                  {ui.kpiSalaryRatio(formatTrim(outcome.data.personalToSalaryPercent))} ·{' '}
                  {formatTrim(outcome.data.personalRateTotal)}%
                </div>
              </div>

              <div className="rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/30 p-4">
                <div className="text-xs font-medium text-blue-700 dark:text-blue-400 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5" />
                  {ui.kpiEmployerTitle}
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-blue-700 dark:text-blue-300">
                  ¥{formatMoney(outcome.data.employerTotal)}
                </div>
                <div className="mt-1 text-xs text-blue-600/90 dark:text-blue-400/80 font-mono">
                  {ui.kpiSalaryRatio(formatTrim(outcome.data.employerToSalaryPercent))} ·{' '}
                  {formatTrim(outcome.data.employerRateTotal)}%
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4">
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-orange-500" />
                  {ui.kpiGrandTotalTitle}
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                  ¥{formatMoney(outcome.data.grandTotal)}
                </div>
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 font-mono">
                  {ui.kpiSalaryRatio(formatTrim(outcome.data.totalToSalaryPercent))} ·{' '}
                  {ui.kpiRateSummary(formatTrim(outcome.data.combinedRateTotal))}
                </div>
              </div>

              <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-4">
                <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                  <Wallet className="w-3.5 h-3.5" />
                  {ui.kpiNetSalaryTitle}
                </div>
                <div className="mt-1.5 text-2xl font-bold font-mono text-emerald-700 dark:text-emerald-300">
                  ¥{formatMoney(outcome.data.netSalaryAfterSocial)}
                </div>
                <div className="mt-1 text-xs text-emerald-600/90 dark:text-emerald-400/80">
                  <span className="font-mono">{formatTrim(outcome.data.netToSalaryPercent)}%</span> ·{' '}
                  {ui.kpiNetNote}
                </div>
              </div>
            </div>

            {/* Proportion Visualization Card */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  {ui.proportionTitle}
                </span>
                <span className="text-xs font-mono px-2.5 py-1 rounded-md bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300">
                  {ui.effectiveBaseBadge}: ¥{formatMoney(outcome.data.contributionBase)}
                </span>
              </div>

              {/* Bar 1: Gross Salary Split */}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-600 dark:text-gray-300">
                  <span className="font-medium">{ui.salarySplitTitle}</span>
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                      {ui.legendNetSalary}:{' '}
                      <strong className="font-mono">
                        {formatTrim(outcome.data.netToSalaryPercent)}%
                      </strong>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
                      {ui.legendPersonalSocial}:{' '}
                      <strong className="font-mono">
                        {formatTrim(outcome.data.personalToSalaryPercent)}%
                      </strong>
                    </span>
                  </div>
                </div>
                <div className="w-full h-3.5 rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800 flex">
                  {outcome.data.netToSalaryPercent > 0 && (
                    <div
                      className="h-full bg-emerald-500 transition-all duration-300"
                      style={{ width: `${Math.min(100, outcome.data.netToSalaryPercent)}%` }}
                    />
                  )}
                  {outcome.data.personalToSalaryPercent > 0 && (
                    <div
                      className="h-full bg-orange-500 transition-all duration-300"
                      style={{ width: `${Math.min(100, outcome.data.personalToSalaryPercent)}%` }}
                    />
                  )}
                </div>
              </div>

              {/* Bar 2: Personal vs Employer Split */}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-600 dark:text-gray-300">
                  <span className="font-medium">{ui.contributionSplitTitle}</span>
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
                      {ui.legendPersonalShare}:{' '}
                      <strong className="font-mono">{formatTrim(personalShareOfGrand)}%</strong>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                      {ui.legendEmployerShare}:{' '}
                      <strong className="font-mono">{formatTrim(employerShareOfGrand)}%</strong>
                    </span>
                  </div>
                </div>
                <div className="w-full h-3.5 rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800 flex">
                  {personalShareOfGrand > 0 && (
                    <div
                      className="h-full bg-orange-500 transition-all duration-300"
                      style={{ width: `${personalShareOfGrand}%` }}
                    />
                  )}
                  {employerShareOfGrand > 0 && (
                    <div
                      className="h-full bg-blue-500 transition-all duration-300"
                      style={{ width: `${employerShareOfGrand}%` }}
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Five-Insurance Breakdown Table */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-100 dark:border-gray-800 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-orange-500" />
                <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  {ui.tableTitle}
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-800/60 text-xs text-gray-500 dark:text-gray-400">
                    <tr>
                      <th className="text-left font-medium px-5 py-2.5">{ui.colInsurance}</th>
                      <th className="text-right font-medium px-4 py-2.5">{ui.colBase}</th>
                      <th className="text-right font-medium px-4 py-2.5">{ui.colPersonalRate}</th>
                      <th className="text-right font-medium px-4 py-2.5">{ui.colPersonalAmt}</th>
                      <th className="text-right font-medium px-4 py-2.5">{ui.colEmployerRate}</th>
                      <th className="text-right font-medium px-4 py-2.5">{ui.colEmployerAmt}</th>
                      <th className="text-right font-medium px-5 py-2.5">{ui.colItemTotal}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {outcome.data.items.map(item => (
                      <tr
                        key={item.key}
                        className="hover:bg-gray-50/70 dark:hover:bg-gray-800/40 transition-colors"
                      >
                        <td className="px-5 py-2.5 font-medium text-gray-800 dark:text-gray-200 whitespace-nowrap">
                          {ui.insuranceNames[item.key]}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-gray-600 dark:text-gray-400">
                          ¥{formatMoney(item.base)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-gray-600 dark:text-gray-400">
                          {formatTrim(item.personalRate)}%
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono font-medium text-orange-600 dark:text-orange-400">
                          ¥{formatMoney(item.personalAmount)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-gray-600 dark:text-gray-400">
                          {formatTrim(item.employerRate)}%
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono font-medium text-blue-600 dark:text-blue-400">
                          ¥{formatMoney(item.employerAmount)}
                        </td>
                        <td className="px-5 py-2.5 text-right font-mono font-semibold text-gray-900 dark:text-gray-100">
                          ¥{formatMoney(item.itemTotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-gray-50 dark:bg-gray-800/80 border-t border-gray-200 dark:border-gray-700 font-semibold">
                    <tr>
                      <td className="px-5 py-3 text-gray-900 dark:text-gray-100">{ui.rowTotal}</td>
                      <td className="px-4 py-3 text-right font-mono text-gray-600 dark:text-gray-400">
                        ¥{formatMoney(outcome.data.contributionBase)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-gray-700 dark:text-gray-300">
                        {formatTrim(outcome.data.personalRateTotal)}%
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-orange-700 dark:text-orange-300">
                        ¥{formatMoney(outcome.data.personalTotal)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-gray-700 dark:text-gray-300">
                        {formatTrim(outcome.data.employerRateTotal)}%
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-blue-700 dark:text-blue-300">
                        ¥{formatMoney(outcome.data.employerTotal)}
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-gray-900 dark:text-gray-100">
                        ¥{formatMoney(outcome.data.grandTotal)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {/* Annual Summary & Employer Cost Card */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 space-y-3">
              <h2 className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                {ui.annualTitle}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {ui.annualPersonal}
                  </div>
                  <div className="mt-1 text-base font-bold font-mono text-orange-600 dark:text-orange-400">
                    ¥{formatMoney(outcome.data.annualPersonalTotal)}
                  </div>
                </div>
                <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {ui.annualEmployer}
                  </div>
                  <div className="mt-1 text-base font-bold font-mono text-blue-600 dark:text-blue-400">
                    ¥{formatMoney(outcome.data.annualEmployerTotal)}
                  </div>
                </div>
                <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {ui.annualGrandTotal}
                  </div>
                  <div className="mt-1 text-base font-bold font-mono text-gray-900 dark:text-gray-100">
                    ¥{formatMoney(outcome.data.annualGrandTotal)}
                  </div>
                </div>
                <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
                  <div className="text-xs text-gray-500 dark:text-gray-400">
                    {ui.employerMonthlyCost}
                  </div>
                  <div className="mt-1 text-base font-bold font-mono text-gray-900 dark:text-gray-100">
                    ¥
                    {formatMoney(
                      outcome.data.monthlySalary + outcome.data.employerTotal
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Disclaimer */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/50 p-4 flex items-start gap-2.5 text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
              <Info className="w-4 h-4 mt-0.5 flex-shrink-0 text-gray-400" />
              <span>{ui.disclaimer}</span>
            </div>
          </div>
        )}
      </div>
    </ToolPage>
  )
}
