import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  IOM_CATEGORY_ORDER,
  IOM_GUIDELINES,
  LB_PER_KG,
  MAX_HEIGHT_CM,
  MAX_HEIGHT_IN,
  MAX_PREGNANCY_WEEK,
  MAX_WEIGHT_KG,
  MAX_WEIGHT_LB,
  MIN_HEIGHT_CM,
  MIN_HEIGHT_IN,
  MIN_PREGNANCY_WEEK,
  MIN_WEIGHT_KG,
  MIN_WEIGHT_LB,
  convertHeight,
  convertWeight,
  getWeekRecommendedGainRawKg,
  parseAndCalculatePregnancyWeightGain,
  type GainStatus,
  type HeightUnit,
  type PregnancyBmiCategory,
  type PregnancyWeightGainErrorCode,
  type WeightUnit,
} from '../../lib/pregnancyWeightGainCalculator'
import {
  AlertCircle,
  Baby,
  CheckCircle2,
  Info,
  RotateCcw,
  Ruler,
  Scale,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from 'lucide-react'

interface PregnancyPreset {
  id: 'underweight_early' | 'normal_mid' | 'overweight_late' | 'obese_imperial'
  height: string
  heightUnit: HeightUnit
  preWeight: string
  weightUnit: WeightUnit
  week: string
  currentWeight: string
}

const PRESETS: readonly PregnancyPreset[] = [
  {
    id: 'underweight_early',
    height: '164',
    heightUnit: 'cm',
    preWeight: '47',
    weightUnit: 'kg',
    week: '12',
    currentWeight: '48.2',
  },
  {
    id: 'normal_mid',
    height: '162',
    heightUnit: 'cm',
    preWeight: '54',
    weightUnit: 'kg',
    week: '24',
    currentWeight: '60.2',
  },
  {
    id: 'overweight_late',
    height: '160',
    heightUnit: 'cm',
    preWeight: '68',
    weightUnit: 'kg',
    week: '34',
    currentWeight: '76.5',
  },
  {
    id: 'obese_imperial',
    height: '64',
    heightUnit: 'in',
    preWeight: '185',
    weightUnit: 'lb',
    week: '28',
    currentWeight: '196',
  },
] as const

const DEFAULT_PRESET = PRESETS[1]

const CATEGORY_STYLE: Record<
  PregnancyBmiCategory,
  {
    badge: string
    border: string
    bg: string
    text: string
  }
> = {
  underweight: {
    badge: 'bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300 border-sky-200 dark:border-sky-800',
    border: 'border-sky-300 dark:border-sky-700',
    bg: 'bg-sky-50/70 dark:bg-sky-950/25',
    text: 'text-sky-700 dark:text-sky-300',
  },
  normal: {
    badge:
      'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    border: 'border-emerald-300 dark:border-emerald-700',
    bg: 'bg-emerald-50/70 dark:bg-emerald-950/25',
    text: 'text-emerald-700 dark:text-emerald-300',
  },
  overweight: {
    badge:
      'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    border: 'border-amber-300 dark:border-amber-700',
    bg: 'bg-amber-50/70 dark:bg-amber-950/25',
    text: 'text-amber-700 dark:text-amber-300',
  },
  obese: {
    badge:
      'bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-300 border-rose-200 dark:border-rose-800',
    border: 'border-rose-300 dark:border-rose-700',
    bg: 'bg-rose-50/70 dark:bg-rose-950/25',
    text: 'text-rose-700 dark:text-rose-300',
  },
}

const STATUS_STYLE: Record<
  GainStatus,
  {
    badge: string
    dot: string
    text: string
  }
> = {
  below: {
    badge: 'bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300 border border-sky-200 dark:border-sky-800',
    dot: 'bg-sky-500 ring-sky-500/25',
    text: 'text-sky-700 dark:text-sky-300',
  },
  within: {
    badge:
      'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800',
    dot: 'bg-emerald-500 ring-emerald-500/25',
    text: 'text-emerald-700 dark:text-emerald-300',
  },
  above: {
    badge:
      'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300 border border-amber-200 dark:border-amber-800',
    dot: 'bg-amber-500 ring-amber-500/25',
    text: 'text-amber-700 dark:text-amber-300',
  },
}

function formatSigned(val: number, unit: string): string {
  const prefix = val > 0 ? '+' : ''
  return `${prefix}${val} ${unit}`
}

export default function PregnancyWeightGainCalculator() {
  const { language } = useI18n()

  const [heightUnit, setHeightUnit] = useState<HeightUnit>(DEFAULT_PRESET.heightUnit)
  const [weightUnit, setWeightUnit] = useState<WeightUnit>(DEFAULT_PRESET.weightUnit)
  const [heightInput, setHeightInput] = useState<string>(DEFAULT_PRESET.height)
  const [preWeightInput, setPreWeightInput] = useState<string>(DEFAULT_PRESET.preWeight)
  const [weekInput, setWeekInput] = useState<string>(DEFAULT_PRESET.week)
  const [currentWeightInput, setCurrentWeightInput] = useState<string>(DEFAULT_PRESET.currentWeight)

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        topNotice:
          'Singleton pregnancies only (twin/multiple ranges differ). For reference only — please follow your doctor’s advice.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          underweight_early: 'Underweight · 12w',
          normal_mid: 'Normal · 24w',
          overweight_late: 'Overweight · 34w',
          obese_imperial: 'Obese · 28w (in/lb)',
        } as Record<PregnancyPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        heightLabel: 'Pre-pregnancy Height',
        preWeightLabel: 'Pre-pregnancy Weight',
        weekLabel: 'Current Gestational Week',
        weekHint: `Weeks ${MIN_PREGNANCY_WEEK}–${MAX_PREGNANCY_WEEK}`,
        weekUnit: 'wks',
        trimesterNames: {
          1: '1st Trimester (W1–13)',
          2: '2nd Trimester (W14–27)',
          3: '3rd Trimester (W28–42)',
        } as Record<1 | 2 | 3, string>,
        currentWeightLabel: 'Current Weight (Optional)',
        currentWeightPlaceholder: 'Leave empty to view recommended range only',
        clearCurrentWeight: 'Clear',
        preBmiLabel: 'Pre-pregnancy BMI',
        singletonBadge: 'Singleton (IOM 2009)',
        categoryLabels: {
          underweight: 'Underweight (< 18.5)',
          normal: 'Normal (18.5–24.9)',
          overweight: 'Overweight (25.0–29.9)',
          obese: 'Obese (≥ 30.0)',
        } as Record<PregnancyBmiCategory, string>,
        categoryShort: {
          underweight: 'Underweight',
          normal: 'Normal',
          overweight: 'Overweight',
          obese: 'Obese',
        } as Record<PregnancyBmiCategory, string>,
        totalGainLabel: 'Total Recommended Gain (Full Term)',
        termWeightLabel: 'Target Full-Term Weight',
        weekGainLabel: (w: number) => `Recommended Gain by Week ${w}`,
        weekTargetWeightLabel: 'Target Weight at Current Week',
        weeklyRateLabel: '2nd & 3rd Trimester Weekly Rate',
        perWeek: '/ week',
        firstTrimesterRateHint: '1st trimester (W1–13) total gain: 0.5–2.0 kg (1.1–4.4 lb)',
        assessmentTitle: 'Current Weight Gain Assessment',
        actualGainLabel: 'Actual Gain So Far',
        avgRateLabel: 'Avg Weekly Gain',
        statusLabels: {
          below: 'Below Range',
          within: 'Within Range',
          above: 'Above Range',
        } as Record<GainStatus, string>,
        statusMessages: {
          below: (delta: number, unit: string) =>
            `${delta} ${unit} below the recommended lower bound for this week.`,
          within: 'Your current weight gain is right within the IOM recommended range for this week.',
          above: (delta: number, unit: string) =>
            `${delta} ${unit} above the recommended upper bound for this week.`,
        },
        noCurrentWeightHint:
          'Enter your optional current weight above to evaluate whether your gain is below, within, or above this week’s recommended range.',
        rangeBarTitle: (w: number) => `Week ${w} Gain Range Bar`,
        rangeBarMin: 'Lower Bound',
        rangeBarMax: 'Upper Bound',
        rangeBarActual: 'Current Gain',
        curveTitle: 'Gestational Weight Gain Trajectory (Weeks 0–40)',
        curveSubtitle:
          'Shaded band shows the IOM singleton recommended gain range across gestational weeks; the vertical line marks your current week.',
        curveLegendBand: 'Recommended Range',
        curveLegendMid: 'Midpoint Reference',
        curveLegendWeek: 'Current Week',
        curveLegendActual: 'Your Current Gain',
        curveXAxis: 'Gestational Week',
        curveYAxis: (u: string) => `Cumulative Gain (${u})`,
        iomTableTitle: 'IOM (2009) Singleton Weight Gain Reference',
        iomColGroup: 'Pre-pregnancy BMI Group',
        iomColTotal: 'Total Gain (kg / lb)',
        iomColWeekly: '2nd & 3rd Trimester Rate',
        milestonesTitle: 'Key Week Cumulative Gain Milestones',
        milestonesWeek: 'Week',
        milestonesGain: 'Recommended Gain',
        milestonesWeight: 'Target Weight',
        disclaimerTitle: 'Important Medical & Twins Disclaimer',
        disclaimerItems: [
          'Twin / Multiple Pregnancies Differ: IOM ranges for twins are substantially higher (e.g. 17–25 kg / 37–54 lb for normal BMI). This calculator applies only to singleton pregnancies.',
          'For Reference Only: Individual prenatal conditions (edema, gestational diabetes, fetal growth, baseline health) vary widely. Always follow your OB/GYN or healthcare provider’s guidance.',
          'BMI Standard Note: IOM uses WHO adult BMI cutoffs (18.5 / 25.0 / 30.0), which differ slightly from Chinese adult cutoffs (24.0 / 28.0).',
        ],
        errors: {
          invalid_height_unit: 'Invalid height unit.',
          invalid_weight_unit: 'Invalid weight unit.',
          empty_height: 'Please enter your pre-pregnancy height.',
          invalid_height: `Height must be between ${MIN_HEIGHT_CM}–${MAX_HEIGHT_CM} cm (${MIN_HEIGHT_IN}–${MAX_HEIGHT_IN} in).`,
          empty_pre_weight: 'Please enter your pre-pregnancy weight.',
          invalid_pre_weight: `Pre-pregnancy weight must be between ${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG} kg (${MIN_WEIGHT_LB}–${MAX_WEIGHT_LB} lb).`,
          empty_week: 'Please enter the current gestational week.',
          invalid_week: `Gestational week must be an integer between ${MIN_PREGNANCY_WEEK} and ${MAX_PREGNANCY_WEEK}.`,
          invalid_current_weight: `Current weight must be between ${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG} kg (${MIN_WEIGHT_LB}–${MAX_WEIGHT_LB} lb), or left blank.`,
        } as Record<PregnancyWeightGainErrorCode, string>,
        reportHeader: 'Pregnancy Weight Gain Assessment (IOM Singleton)',
        reportPreInfo: 'Pre-pregnancy',
        reportWeek: 'Gestational Week',
        reportCategory: 'IOM BMI Group',
        reportTotal: 'Total Recommended Gain',
        reportWeekGain: 'Current Week Recommended Gain',
        reportWeeklyRate: '2nd/3rd Trimester Weekly Rate',
        reportActual: 'Current Weight & Actual Gain',
        reportStatus: 'Assessment Status',
        reportDisclaimer:
          'Note: Singleton reference only (twin/multiple pregnancy ranges differ). For reference only — please follow your doctor’s advice.',
      }
    }

    if (language === 'ja-JP') {
      return {
        topNotice:
          '単胎妊娠向けの目安です（双胎・多胎は基準が異なります）。参考値のため、必ず医師の指示に従ってください。',
        presetsLabel: 'クイック例',
        presetNames: {
          underweight_early: '低体重・妊娠12週',
          normal_mid: '標準・妊娠24週',
          overweight_late: '過体重・妊娠34週',
          obese_imperial: '肥満・28週 (in/lb)',
        } as Record<PregnancyPreset['id'], string>,
        reset: 'リセット',
        copyReport: '結果をコピー',
        heightLabel: '妊娠前の身長',
        preWeightLabel: '妊娠前の体重',
        weekLabel: '現在の妊娠週数',
        weekHint: `妊娠 ${MIN_PREGNANCY_WEEK}〜${MAX_PREGNANCY_WEEK} 週`,
        weekUnit: '週',
        trimesterNames: {
          1: '妊娠初期（1〜13週）',
          2: '妊娠中期（14〜27週）',
          3: '妊娠後期（28〜42週）',
        } as Record<1 | 2 | 3, string>,
        currentWeightLabel: '現在の体重（任意）',
        currentWeightPlaceholder: '未入力でも推奨増加量を確認できます',
        clearCurrentWeight: 'クリア',
        preBmiLabel: '妊娠前 BMI',
        singletonBadge: '単胎妊娠（IOM 2009）',
        categoryLabels: {
          underweight: '低体重 (< 18.5)',
          normal: '普通体重 (18.5–24.9)',
          overweight: '過体重 (25.0–29.9)',
          obese: '肥満 (≥ 30.0)',
        } as Record<PregnancyBmiCategory, string>,
        categoryShort: {
          underweight: '低体重',
          normal: '普通体重',
          overweight: '過体重',
          obese: '肥満',
        } as Record<PregnancyBmiCategory, string>,
        totalGainLabel: '妊娠全期間の推奨体重増加量',
        termWeightLabel: '正期産時の目標体重目安',
        weekGainLabel: (w: number) => `妊娠 ${w} 週時点の推奨増加幅`,
        weekTargetWeightLabel: '現在週数の目標体重目安',
        weeklyRateLabel: '中期・後期の週間増加ペース',
        perWeek: '/ 週',
        firstTrimesterRateHint: '妊娠初期（1〜13週）の合計増加目安：0.5〜2.0 kg（1.1〜4.4 lb）',
        assessmentTitle: '現在の体重増加判定',
        actualGainLabel: '現在までの増加量',
        avgRateLabel: '平均週間増加量',
        statusLabels: {
          below: 'やや少なめ（範囲未満）',
          within: '推奨範囲内',
          above: 'やや多め（範囲超過）',
        } as Record<GainStatus, string>,
        statusMessages: {
          below: (delta: number, unit: string) =>
            `現在週数の推奨下限より ${delta} ${unit} 少ない状態です。`,
          within: '現在の体重増加量は IOM の推奨範囲内に収まっています。',
          above: (delta: number, unit: string) =>
            `現在週数の推奨上限を ${delta} ${unit} 上回っています。`,
        },
        noCurrentWeightHint:
          '任意の「現在の体重」を入力すると、現週数の推奨範囲に対する過不足（少なめ／範囲内／多め）を判定します。',
        rangeBarTitle: (w: number) => `妊娠 ${w} 週 推奨増加レンジバー`,
        rangeBarMin: '推奨下限',
        rangeBarMax: '推奨上限',
        rangeBarActual: '現在の増加量',
        curveTitle: '妊娠週数別の推奨体重増加カーブ（0〜40週）',
        curveSubtitle:
          '帯域は IOM 単胎ガイドラインの推奨増加レンジ、縦線は現在の妊娠週数を示します。',
        curveLegendBand: '推奨範囲',
        curveLegendMid: '中間ライン',
        curveLegendWeek: '現在週数',
        curveLegendActual: '現在の増加量',
        curveXAxis: '妊娠週数',
        curveYAxis: (u: string) => `累計増加量 (${u})`,
        iomTableTitle: 'IOM（2009）単胎妊娠 体重増加ガイドライン一覧',
        iomColGroup: '妊娠前 BMI 区分',
        iomColTotal: '全期間 推奨増加量',
        iomColWeekly: '中期・後期 週間ペース',
        milestonesTitle: '主な妊娠週数ごとの推奨増加目安',
        milestonesWeek: '週数',
        milestonesGain: '推奨増加幅',
        milestonesWeight: '目標体重目安',
        disclaimerTitle: '重要なご注意（免責事項・双胎について）',
        disclaimerItems: [
          '双胎・多胎妊娠は基準が異なります：双胎の推奨増加量は単胎より多く設定されています（例：標準 BMI で 17〜25 kg 程度）。本ツールは単胎妊娠のみを対象としています。',
          'あくまで参考値です：むくみ、妊娠糖尿病、胎児の発育状況などにより適正範囲は変わります。具体的な体重管理は必ず産婦人科医の指示に従ってください。',
          'BMI 区分について：IOM 基準では WHO 成人区分（18.5 / 25.0 / 30.0）を採用しています。',
        ],
        errors: {
          invalid_height_unit: '身長の単位が不正です。',
          invalid_weight_unit: '体重の単位が不正です。',
          empty_height: '妊娠前の身長を入力してください。',
          invalid_height: `身長は ${MIN_HEIGHT_CM}〜${MAX_HEIGHT_CM} cm（${MIN_HEIGHT_IN}〜${MAX_HEIGHT_IN} in）の範囲で入力してください。`,
          empty_pre_weight: '妊娠前の体重を入力してください。',
          invalid_pre_weight: `妊娠前の体重は ${MIN_WEIGHT_KG}〜${MAX_WEIGHT_KG} kg（${MIN_WEIGHT_LB}〜${MAX_WEIGHT_LB} lb）の範囲で入力してください。`,
          empty_week: '現在の妊娠週数を入力してください。',
          invalid_week: `妊娠週数は ${MIN_PREGNANCY_WEEK}〜${MAX_PREGNANCY_WEEK} の整数で入力してください。`,
          invalid_current_weight: `現在の体重は ${MIN_WEIGHT_KG}〜${MAX_WEIGHT_KG} kg（${MIN_WEIGHT_LB}〜${MAX_WEIGHT_LB} lb）の範囲で入力するか、空欄にしてください。`,
        } as Record<PregnancyWeightGainErrorCode, string>,
        reportHeader: '妊娠期体重増加レポート（IOM 単胎基準）',
        reportPreInfo: '妊娠前',
        reportWeek: '現在の週数',
        reportCategory: 'IOM BMI 区分',
        reportTotal: '全期間推奨増加量',
        reportWeekGain: '現在週数の推奨増加幅',
        reportWeeklyRate: '中期・後期週間ペース',
        reportActual: '現在の体重・増加量',
        reportStatus: '判定結果',
        reportDisclaimer:
          '※単胎妊娠向けの参考値です（双胎・多胎は基準が異なります）。具体的な管理は医師の指示に従ってください。',
      }
    }

    return {
      topNotice:
        '仅适用于单胎妊娠（双胎/多胎推荐范围不同）。本工具仅供参考，具体体重管理请遵医嘱。',
      presetsLabel: '快捷预设',
      presetNames: {
        underweight_early: '偏瘦 · 孕 12 周',
        normal_mid: '正常 · 孕 24 周',
        overweight_late: '超重 · 孕 34 周',
        obese_imperial: '肥胖 · 28 周 (in/lb)',
      } as Record<PregnancyPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      heightLabel: '孕前身高',
      preWeightLabel: '孕前体重',
      weekLabel: '当前孕周',
      weekHint: `孕 ${MIN_PREGNANCY_WEEK}–${MAX_PREGNANCY_WEEK} 周`,
      weekUnit: '周',
      trimesterNames: {
        1: '孕早期（1–13 周）',
        2: '孕中期（14–27 周）',
        3: '孕晚期（28–42 周）',
      } as Record<1 | 2 | 3, string>,
      currentWeightLabel: '当前体重（可选）',
      currentWeightPlaceholder: '留空仅查看推荐增重区间',
      clearCurrentWeight: '清空',
      preBmiLabel: '孕前 BMI',
      singletonBadge: '单胎妊娠（IOM 2009）',
      categoryLabels: {
        underweight: '偏瘦 (< 18.5)',
        normal: '正常 (18.5–24.9)',
        overweight: '超重 (25.0–29.9)',
        obese: '肥胖 (≥ 30.0)',
      } as Record<PregnancyBmiCategory, string>,
      categoryShort: {
        underweight: '偏瘦',
        normal: '正常',
        overweight: '超重',
        obese: '肥胖',
      } as Record<PregnancyBmiCategory, string>,
      totalGainLabel: '单胎孕期总增重推荐范围',
      termWeightLabel: '足月目标体重参考',
      weekGainLabel: (w: number) => `孕 ${w} 周累计推荐增重区间`,
      weekTargetWeightLabel: '当前孕周目标体重参考',
      weeklyRateLabel: '孕中晚期每周增重速率',
      perWeek: '/ 周',
      firstTrimesterRateHint: '孕早期（1–13 周）总增重通常为 0.5–2.0 kg（1.1–4.4 lb）',
      assessmentTitle: '当前增重状态评估',
      actualGainLabel: '当前累计增重',
      avgRateLabel: '孕期平均每周增重',
      statusLabels: {
        below: '偏低（低于区间）',
        within: '在推荐区间内',
        above: '偏高（高于区间）',
      } as Record<GainStatus, string>,
      statusMessages: {
        below: (delta: number, unit: string) =>
          `当前增重低于本周推荐区间下限 ${delta} ${unit}，可结合饮食与产检评估适当调整。`,
        within: '当前累计增重处于 IOM 本周推荐区间内，继续保持均衡饮食与规律产检即可。',
        above: (delta: number, unit: string) =>
          `当前增重高于本周推荐区间上限 ${delta} ${unit}，建议关注血糖与饮食结构并咨询产科医生。`,
      },
      noCurrentWeightHint:
        '填写可选的「当前体重」后，即可实时对比并判断当前增重属于偏低、在区间内还是偏高。',
      rangeBarTitle: (w: number) => `孕 ${w} 周增重推荐区间条`,
      rangeBarMin: '推荐下限',
      rangeBarMax: '推荐上限',
      rangeBarActual: '当前增重',
      curveTitle: '按孕周推荐增重区间曲线（0–40 周）',
      curveSubtitle: '阴影带为 IOM 单胎指南各孕周累计推荐增重范围，竖线标注当前孕周。',
      curveLegendBand: '推荐增重区间',
      curveLegendMid: '中位参考线',
      curveLegendWeek: '当前孕周',
      curveLegendActual: '当前实际增重',
      curveXAxis: '孕周（周）',
      curveYAxis: (u: string) => `累计增重 (${u})`,
      iomTableTitle: 'IOM 指南孕前 BMI 分组与单胎增重标准',
      iomColGroup: '孕前 BMI 分组',
      iomColTotal: '孕期总增重范围',
      iomColWeekly: '孕中晚期每周增重速率',
      milestonesTitle: '关键孕周累计增重参考表',
      milestonesWeek: '孕周',
      milestonesGain: '累计推荐增重',
      milestonesWeight: '对应体重参考',
      disclaimerTitle: '重要提示与医学免责声明',
      disclaimerItems: [
        '双胎及多胎范围不同：双胎妊娠推荐增重显著高于单胎（例如孕前 BMI 正常双胎通常建议 17–25 kg），本工具仅针对单胎妊娠。',
        '本工具仅供参考，具体请遵医嘱：水肿、妊娠期糖尿病、胎儿发育情况及个体体质差异较大，请以主治/产科医生评估为准。',
        'BMI 标准说明：IOM 指南采用 WHO 成人 BMI 分界（18.5 / 25.0 / 30.0），与中国成人 BMI 分界（24.0 / 28.0）略有差异。',
      ],
      errors: {
        invalid_height_unit: '身高单位无效。',
        invalid_weight_unit: '体重单位无效。',
        empty_height: '请输入孕前身高。',
        invalid_height: `孕前身高需在 ${MIN_HEIGHT_CM}–${MAX_HEIGHT_CM} cm（${MIN_HEIGHT_IN}–${MAX_HEIGHT_IN} in）之间。`,
        empty_pre_weight: '请输入孕前体重。',
        invalid_pre_weight: `孕前体重需在 ${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG} kg（${MIN_WEIGHT_LB}–${MAX_WEIGHT_LB} lb）之间。`,
        empty_week: '请输入当前孕周（1–42）。',
        invalid_week: `当前孕周须为 ${MIN_PREGNANCY_WEEK}–${MAX_PREGNANCY_WEEK} 之间的整数。`,
        invalid_current_weight: `当前体重需在 ${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG} kg（${MIN_WEIGHT_LB}–${MAX_WEIGHT_LB} lb）之间，或留空。`,
      } as Record<PregnancyWeightGainErrorCode, string>,
      reportHeader: '孕期体重增长评估报告（IOM 单胎指南）',
      reportPreInfo: '孕前身高 / 体重 / BMI',
      reportWeek: '当前孕周',
      reportCategory: '孕前 BMI 分组',
      reportTotal: '孕期总增重推荐范围',
      reportWeekGain: '当前孕周推荐增重区间',
      reportWeeklyRate: '孕中晚期每周增重速率',
      reportActual: '当前体重与累计增重',
      reportStatus: '增重状态判定',
      reportDisclaimer:
        '提示：本工具仅适用单胎妊娠（双胎范围不同），结果仅供参考，具体请遵医嘱。',
    }
  }, [language])

  const result = useMemo(
    () =>
      parseAndCalculatePregnancyWeightGain({
        height: heightInput,
        heightUnit,
        prePregnancyWeight: preWeightInput,
        weightUnit,
        gestationalWeek: weekInput,
        currentWeight: currentWeightInput,
      }),
    [heightInput, heightUnit, preWeightInput, weightUnit, weekInput, currentWeightInput]
  )

  const handleHeightUnitChange = (nextUnit: HeightUnit) => {
    if (nextUnit === heightUnit) return
    const num = Number(heightInput.trim())
    if (heightInput.trim() && Number.isFinite(num) && num > 0) {
      setHeightInput(String(convertHeight(num, heightUnit, nextUnit)))
    }
    setHeightUnit(nextUnit)
  }

  const handleWeightUnitChange = (nextUnit: WeightUnit) => {
    if (nextUnit === weightUnit) return
    const preNum = Number(preWeightInput.trim())
    if (preWeightInput.trim() && Number.isFinite(preNum) && preNum > 0) {
      setPreWeightInput(String(convertWeight(preNum, weightUnit, nextUnit)))
    }
    const curNum = Number(currentWeightInput.trim())
    if (currentWeightInput.trim() && Number.isFinite(curNum) && curNum > 0) {
      setCurrentWeightInput(String(convertWeight(curNum, weightUnit, nextUnit)))
    }
    setWeightUnit(nextUnit)
  }

  const applyPreset = (preset: PregnancyPreset) => {
    setHeightUnit(preset.heightUnit)
    setWeightUnit(preset.weightUnit)
    setHeightInput(preset.height)
    setPreWeightInput(preset.preWeight)
    setWeekInput(preset.week)
    setCurrentWeightInput(preset.currentWeight)
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
  }

  const sliderWeek = useMemo(() => {
    const n = Number(weekInput.trim())
    if (!Number.isFinite(n)) return 24
    return Math.min(MAX_PREGNANCY_WEEK, Math.max(MIN_PREGNANCY_WEEK, Math.round(n)))
  }, [weekInput])

  const unitFactor = weightUnit === 'lb' ? LB_PER_KG : 1
  const unitLabel = weightUnit

  const copyText = useMemo(() => {
    if (!result.ok) return ''
    const d = result.data
    const isLb = d.weightUnit === 'lb'
    const totalMin = isLb ? d.totalRecommendedGain.minLb : d.totalRecommendedGain.minKg
    const totalMax = isLb ? d.totalRecommendedGain.maxLb : d.totalRecommendedGain.maxKg
    const wkMin = isLb ? d.weekRecommendedGain.minLb : d.weekRecommendedGain.minKg
    const wkMax = isLb ? d.weekRecommendedGain.maxLb : d.weekRecommendedGain.maxKg
    const rateMin = isLb ? d.weeklyRate.minLb : d.weeklyRate.minKg
    const rateMax = isLb ? d.weeklyRate.maxLb : d.weeklyRate.maxKg
    const preH = d.heightUnit === 'in' ? `${d.heightIn} in` : `${d.heightCm} cm`
    const preW = isLb ? `${d.preWeightLb} lb` : `${d.preWeightKg} kg`

    const lines = [
      ui.reportHeader,
      `${ui.reportPreInfo}: ${preH} / ${preW} / BMI ${d.bmi}`,
      `${ui.reportCategory}: ${ui.categoryLabels[d.category]}`,
      `${ui.reportWeek}: ${d.gestationalWeek} ${ui.weekUnit} (${ui.trimesterNames[d.trimester]})`,
      `${ui.reportTotal}: ${totalMin}–${totalMax} ${d.weightUnit}`,
      `${ui.reportWeekGain}: ${wkMin}–${wkMax} ${d.weightUnit}`,
      `${ui.reportWeeklyRate}: ${rateMin}–${rateMax} ${d.weightUnit}${ui.perWeek}`,
    ]

    if (d.currentAssessment) {
      const cw = isLb ? d.currentAssessment.currentWeightLb : d.currentAssessment.currentWeightKg
      const ag = isLb ? d.currentAssessment.actualGainLb : d.currentAssessment.actualGainKg
      lines.push(`${ui.reportActual}: ${cw} ${d.weightUnit} (${formatSigned(ag, d.weightUnit)})`)
      lines.push(`${ui.reportStatus}: ${ui.statusLabels[d.currentAssessment.status]}`)
    }

    lines.push(ui.reportDisclaimer)
    return lines.join('\n')
  }, [result, ui])

  // Build SVG trajectory geometry when result is valid
  const chartData = useMemo(() => {
    if (!result.ok) return null
    const d = result.data
    const curve = d.weeklyCurve
    const maxWeek = curve[curve.length - 1].week
    const actualVal = d.currentAssessment
      ? weightUnit === 'lb'
        ? d.currentAssessment.actualGainLb
        : d.currentAssessment.actualGainKg
      : null

    const curveMaxY = Math.max(
      ...curve.map(p => (weightUnit === 'lb' ? p.maxGainLb : p.maxGainKg)),
      actualVal ?? 0
    )
    const curveMinY = Math.min(0, actualVal ?? 0)
    const yStep = weightUnit === 'lb' ? 10 : 5
    const yMax = Math.max(yStep, Math.ceil((curveMaxY + (weightUnit === 'lb' ? 4 : 2)) / yStep) * yStep)
    const yMin = curveMinY < 0 ? Math.floor((curveMinY - 1) / yStep) * yStep : 0

    const W = 680
    const H = 260
    const padL = 48
    const padR = 20
    const padT = 18
    const padB = 34
    const plotW = W - padL - padR
    const plotH = H - padT - padB

    const xOf = (w: number) => padL + (w / maxWeek) * plotW
    const yOf = (val: number) => padT + ((yMax - val) / (yMax - yMin)) * plotH

    const upperPts = curve.map(p => `${xOf(p.week).toFixed(1)},${yOf(weightUnit === 'lb' ? p.maxGainLb : p.maxGainKg).toFixed(1)}`)
    const lowerPts = [...curve]
      .reverse()
      .map(p => `${xOf(p.week).toFixed(1)},${yOf(weightUnit === 'lb' ? p.minGainLb : p.minGainKg).toFixed(1)}`)
    const areaPoints = [...upperPts, ...lowerPts].join(' ')
    const upperLine = upperPts.join(' ')
    const lowerLine = curve
      .map(p => `${xOf(p.week).toFixed(1)},${yOf(weightUnit === 'lb' ? p.minGainLb : p.minGainKg).toFixed(1)}`)
      .join(' ')
    const midLine = curve
      .map(p => `${xOf(p.week).toFixed(1)},${yOf(weightUnit === 'lb' ? p.midGainLb : p.midGainKg).toFixed(1)}`)
      .join(' ')

    const yTicks: number[] = []
    for (let y = yMin; y <= yMax; y += yStep) {
      yTicks.push(y)
    }

    const xTicks = [0, 13, 20, 28, 36, 40]
    if (maxWeek > 40 && !xTicks.includes(maxWeek)) {
      xTicks.push(maxWeek)
    }

    const curWeekPt = curve[d.gestationalWeek]
    const curX = xOf(d.gestationalWeek)
    const curMinY = yOf(weightUnit === 'lb' ? curWeekPt.minGainLb : curWeekPt.minGainKg)
    const curMaxY = yOf(weightUnit === 'lb' ? curWeekPt.maxGainLb : curWeekPt.maxGainKg)
    const actualY = actualVal !== null ? yOf(actualVal) : null

    return {
      W,
      H,
      padL,
      padR,
      padT,
      padB,
      maxWeek,
      yTicks,
      xTicks,
      areaPoints,
      upperLine,
      lowerLine,
      midLine,
      curX,
      curMinY,
      curMaxY,
      actualVal,
      actualY,
      xOf,
      yOf,
    }
  }, [result, weightUnit])

  const milestoneWeeks = useMemo(() => {
    const base = [13, 20, 24, 28, 32, 36, 40]
    if (!result.ok) return base
    const cur = result.data.gestationalWeek
    if (base.includes(cur)) return base
    return [...base, cur].sort((a, b) => a - b)
  }, [result])

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 px-3 py-1.5 rounded-lg">
            <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
            <span>{ui.topNotice}</span>
          </div>

          <div className="flex items-center gap-2">
            <CopyButton
              text={copyText}
              label={ui.copyReport}
              className="border border-gray-200 dark:border-gray-700"
            />
            <button
              type="button"
              onClick={handleReset}
              className="btn-ghost btn-sm inline-flex items-center gap-1.5 text-gray-600 dark:text-gray-300"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{ui.reset}</span>
            </button>
          </div>
        </div>

        {/* Presets & Input Card */}
        <div className="card p-5 sm:p-6 flex flex-col gap-5">
          {/* Quick Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400 flex items-center gap-1 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-brand-500" />
              {ui.presetsLabel}:
            </span>
            {PRESETS.map(preset => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className="px-2.5 py-1 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 text-gray-700 dark:text-gray-300 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
              >
                {ui.presetNames[preset.id]}
              </button>
            ))}
          </div>

          {/* Input Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Height */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="pwg-height" className="label text-xs flex items-center gap-1.5 mb-0">
                  <Ruler className="w-3.5 h-3.5 text-brand-500" />
                  <span>{ui.heightLabel}</span>
                </label>
                <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 p-0.5 bg-gray-50 dark:bg-gray-800/60">
                  {(['cm', 'in'] as const).map(u => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => handleHeightUnitChange(u)}
                      className={`px-2 py-0.5 text-xs font-mono rounded-md transition-colors ${
                        heightUnit === u
                          ? 'bg-white dark:bg-gray-900 text-brand-600 dark:text-brand-400 font-semibold shadow-sm'
                          : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>
              <div className="relative">
                <input
                  id="pwg-height"
                  type="number"
                  step="0.1"
                  value={heightInput}
                  onChange={e => setHeightInput(e.target.value)}
                  className="input-field font-mono text-sm pr-12"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-gray-400">
                  {heightUnit}
                </span>
              </div>
            </div>

            {/* Pre-pregnancy Weight */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="pwg-pre-weight" className="label text-xs flex items-center gap-1.5 mb-0">
                  <Scale className="w-3.5 h-3.5 text-brand-500" />
                  <span>{ui.preWeightLabel}</span>
                </label>
                <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 p-0.5 bg-gray-50 dark:bg-gray-800/60">
                  {(['kg', 'lb'] as const).map(u => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => handleWeightUnitChange(u)}
                      className={`px-2 py-0.5 text-xs font-mono rounded-md transition-colors ${
                        weightUnit === u
                          ? 'bg-white dark:bg-gray-900 text-brand-600 dark:text-brand-400 font-semibold shadow-sm'
                          : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>
              <div className="relative">
                <input
                  id="pwg-pre-weight"
                  type="number"
                  step="0.1"
                  value={preWeightInput}
                  onChange={e => setPreWeightInput(e.target.value)}
                  className="input-field font-mono text-sm pr-12"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-gray-400">
                  {weightUnit}
                </span>
              </div>
            </div>

            {/* Gestational Week */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="pwg-week" className="label text-xs flex items-center gap-1.5 mb-0">
                  <Baby className="w-3.5 h-3.5 text-rose-500" />
                  <span>{ui.weekLabel}</span>
                </label>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {result.ok ? ui.trimesterNames[result.data.trimester] : ui.weekHint}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  aria-label={ui.weekLabel}
                  type="range"
                  min={MIN_PREGNANCY_WEEK}
                  max={MAX_PREGNANCY_WEEK}
                  step={1}
                  value={sliderWeek}
                  onChange={e => setWeekInput(e.target.value)}
                  className="flex-1 accent-brand-500 cursor-pointer"
                />
                <div className="flex items-center gap-1.5 shrink-0">
                  <input
                    id="pwg-week"
                    type="number"
                    min={MIN_PREGNANCY_WEEK}
                    max={MAX_PREGNANCY_WEEK}
                    step={1}
                    value={weekInput}
                    onChange={e => setWeekInput(e.target.value)}
                    className="input-field font-mono text-sm w-20 text-center"
                  />
                  <span className="text-xs text-gray-500 dark:text-gray-400">{ui.weekUnit}</span>
                </div>
              </div>
            </div>

            {/* Current Weight (Optional) */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="pwg-cur-weight" className="label text-xs flex items-center gap-1.5 mb-0">
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
                  <span>{ui.currentWeightLabel}</span>
                </label>
                {currentWeightInput.trim() && (
                  <button
                    type="button"
                    onClick={() => setCurrentWeightInput('')}
                    className="text-xs font-medium text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:underline"
                  >
                    {ui.clearCurrentWeight}
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  id="pwg-cur-weight"
                  type="number"
                  step="0.1"
                  value={currentWeightInput}
                  onChange={e => setCurrentWeightInput(e.target.value)}
                  placeholder={ui.currentWeightPlaceholder}
                  className="input-field font-mono text-sm pr-12"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-gray-400">
                  {weightUnit}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Error Display */}
        {'error' in result && (
          <div
            role="alert"
            className="card p-4 border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 flex items-start gap-2.5 text-sm text-red-700 dark:text-red-300"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{ui.errors[result.error]}</span>
          </div>
        )}

        {/* Result Display */}
        {result.ok && (
          <>
            {/* Hero Summary */}
            <div className="card p-6 bg-gradient-to-br from-rose-50/60 via-white to-brand-50/40 dark:from-rose-950/20 dark:via-gray-900 dark:to-gray-900 border-rose-200/70 dark:border-rose-900/40">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                    <Baby className="w-4 h-4" />
                    {ui.singletonBadge}
                  </span>
                  <span
                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                      CATEGORY_STYLE[result.data.category].badge
                    }`}
                  >
                    {ui.categoryLabels[result.data.category]}
                  </span>
                </div>
                <span className="text-xs font-mono text-gray-600 dark:text-gray-300 bg-white/80 dark:bg-gray-800 px-2.5 py-0.5 rounded-md border border-gray-200/70 dark:border-gray-700">
                  {ui.preBmiLabel}: <strong>{result.data.bmi}</strong>
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Total Recommended Gain */}
                <div className="rounded-xl p-4 bg-white/85 dark:bg-gray-900/70 border border-gray-200/80 dark:border-gray-800 flex flex-col gap-1">
                  <span className="text-xs text-gray-500 dark:text-gray-400">{ui.totalGainLabel}</span>
                  <span className="text-2xl sm:text-3xl font-bold font-mono text-gray-900 dark:text-white">
                    {weightUnit === 'lb'
                      ? `${result.data.totalRecommendedGain.minLb}–${result.data.totalRecommendedGain.maxLb} lb`
                      : `${result.data.totalRecommendedGain.minKg}–${result.data.totalRecommendedGain.maxKg} kg`}
                  </span>
                  <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                    {weightUnit === 'lb'
                      ? `${result.data.totalRecommendedGain.minKg}–${result.data.totalRecommendedGain.maxKg} kg`
                      : `${result.data.totalRecommendedGain.minLb}–${result.data.totalRecommendedGain.maxLb} lb`}
                    {' · '}
                    {ui.termWeightLabel}:{' '}
                    {weightUnit === 'lb'
                      ? `${result.data.recommendedTermWeight.minLb}–${result.data.recommendedTermWeight.maxLb} lb`
                      : `${result.data.recommendedTermWeight.minKg}–${result.data.recommendedTermWeight.maxKg} kg`}
                  </span>
                </div>

                {/* Current Week Recommended Gain */}
                <div className="rounded-xl p-4 bg-white/85 dark:bg-gray-900/70 border border-brand-200/80 dark:border-brand-800/60 flex flex-col gap-1">
                  <span className="text-xs text-brand-700 dark:text-brand-300 font-medium">
                    {ui.weekGainLabel(result.data.gestationalWeek)}
                  </span>
                  <span className="text-2xl sm:text-3xl font-bold font-mono text-brand-700 dark:text-brand-300">
                    {weightUnit === 'lb'
                      ? `${result.data.weekRecommendedGain.minLb}–${result.data.weekRecommendedGain.maxLb} lb`
                      : `${result.data.weekRecommendedGain.minKg}–${result.data.weekRecommendedGain.maxKg} kg`}
                  </span>
                  <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                    {ui.weekTargetWeightLabel}:{' '}
                    {weightUnit === 'lb'
                      ? `${result.data.recommendedCurrentWeight.minLb}–${result.data.recommendedCurrentWeight.maxLb} lb`
                      : `${result.data.recommendedCurrentWeight.minKg}–${result.data.recommendedCurrentWeight.maxKg} kg`}
                  </span>
                </div>

                {/* 2nd & 3rd Trimester Weekly Rate */}
                <div className="rounded-xl p-4 bg-white/85 dark:bg-gray-900/70 border border-gray-200/80 dark:border-gray-800 flex flex-col gap-1">
                  <span className="text-xs text-gray-500 dark:text-gray-400">{ui.weeklyRateLabel}</span>
                  <span className="text-2xl sm:text-3xl font-bold font-mono text-gray-900 dark:text-white">
                    {weightUnit === 'lb'
                      ? `${result.data.weeklyRate.minLb}–${result.data.weeklyRate.maxLb} lb`
                      : `${result.data.weeklyRate.minKg}–${result.data.weeklyRate.maxKg} kg`}
                    <span className="text-sm font-normal text-gray-500 dark:text-gray-400 ml-1">
                      {ui.perWeek}
                    </span>
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {ui.firstTrimesterRateHint}
                  </span>
                </div>
              </div>
            </div>

            {/* Current Weight Assessment & Range Bar */}
            {result.data.currentAssessment ? (
              (() => {
                const a = result.data.currentAssessment
                const wkMin =
                  weightUnit === 'lb'
                    ? result.data.weekRecommendedGain.minLb
                    : result.data.weekRecommendedGain.minKg
                const wkMax =
                  weightUnit === 'lb'
                    ? result.data.weekRecommendedGain.maxLb
                    : result.data.weekRecommendedGain.maxKg
                const actualGain = weightUnit === 'lb' ? a.actualGainLb : a.actualGainKg
                const avgRate = weightUnit === 'lb' ? a.averageWeeklyRateLb : a.averageWeeklyRateKg
                const deltaVal = weightUnit === 'lb' ? a.deltaLb : a.deltaKg
                const st = STATUS_STYLE[a.status]

                // Range bar bounds: pad symmetrically around [wkMin, wkMax] and actualGain
                const span = Math.max(wkMax - wkMin, weightUnit === 'lb' ? 4 : 2)
                const barMin = Math.min(0, wkMin - span * 0.8, actualGain - span * 0.2)
                const barMax = Math.max(wkMax + span * 0.8, actualGain + span * 0.2)
                const totalSpan = Math.max(barMax - barMin, 1)
                const toPct = (v: number) =>
                  Math.min(100, Math.max(0, ((v - barMin) / totalSpan) * 100))
                const zoneLeftPct = toPct(wkMin)
                const zoneWidthPct = Math.max(4, toPct(wkMax) - zoneLeftPct)
                const markerPct = toPct(actualGain)

                return (
                  <div className="card p-5 flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-brand-500" />
                        <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                          {ui.assessmentTitle}
                        </h2>
                      </div>
                      <span
                        className={`text-xs font-semibold px-3 py-1 rounded-full ${st.badge}`}
                      >
                        {ui.statusLabels[a.status]}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="rounded-xl p-3.5 bg-gray-50/70 dark:bg-gray-800/40 border border-gray-200/70 dark:border-gray-800">
                        <div className="text-xs text-gray-500 dark:text-gray-400">{ui.actualGainLabel}</div>
                        <div className={`text-xl font-bold font-mono mt-0.5 ${st.text}`}>
                          {formatSigned(actualGain, unitLabel)}
                        </div>
                      </div>
                      <div className="rounded-xl p-3.5 bg-gray-50/70 dark:bg-gray-800/40 border border-gray-200/70 dark:border-gray-800">
                        <div className="text-xs text-gray-500 dark:text-gray-400">{ui.avgRateLabel}</div>
                        <div className="text-xl font-bold font-mono text-gray-900 dark:text-gray-100 mt-0.5">
                          {formatSigned(avgRate, `${unitLabel}${ui.perWeek}`)}
                        </div>
                      </div>
                      <div className="rounded-xl p-3.5 bg-gray-50/70 dark:bg-gray-800/40 border border-gray-200/70 dark:border-gray-800 flex items-center">
                        <p className="text-xs text-gray-700 dark:text-gray-300 leading-relaxed">
                          {a.status === 'within'
                            ? ui.statusMessages.within
                            : ui.statusMessages[a.status](deltaVal, unitLabel)}
                        </p>
                      </div>
                    </div>

                    {/* Horizontal Range Bar */}
                    <div className="pt-1 flex flex-col gap-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-600 dark:text-gray-300">
                        <span className="font-medium">{ui.rangeBarTitle(result.data.gestationalWeek)}</span>
                        <span className="font-mono">
                          {ui.rangeBarMin}: <strong>{wkMin} {unitLabel}</strong> · {ui.rangeBarMax}:{' '}
                          <strong>{wkMax} {unitLabel}</strong> · {ui.rangeBarActual}:{' '}
                          <strong className={st.text}>{formatSigned(actualGain, unitLabel)}</strong>
                        </span>
                      </div>

                      <div className="relative h-5 rounded-full bg-gray-100 dark:bg-gray-800 border border-gray-200/80 dark:border-gray-700 overflow-visible">
                        {/* Recommended green zone */}
                        <div
                          className="absolute top-0 bottom-0 rounded-full bg-emerald-400/35 dark:bg-emerald-500/35 border border-emerald-500/60"
                          style={{ left: `${zoneLeftPct}%`, width: `${zoneWidthPct}%` }}
                        />
                        {/* Current gain marker */}
                        <div
                          className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full border-2 border-white dark:border-gray-900 ring-4 shadow-sm transition-all ${st.dot}`}
                          style={{ left: `${markerPct}%` }}
                          title={`${ui.rangeBarActual}: ${formatSigned(actualGain, unitLabel)}`}
                        />
                      </div>
                    </div>
                  </div>
                )
              })()
            ) : (
              <div className="card p-4 bg-gray-50/70 dark:bg-gray-900/40 border-dashed text-xs text-gray-600 dark:text-gray-400 flex items-center gap-2">
                <Info className="w-4 h-4 text-brand-500 shrink-0" />
                <span>{ui.noCurrentWeightHint}</span>
              </div>
            )}

            {/* Gestational Weight Gain Curve (SVG) */}
            {chartData && (
              <div className="card p-5 flex flex-col gap-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-brand-500" />
                      <span>{ui.curveTitle}</span>
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{ui.curveSubtitle}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-gray-600 dark:text-gray-300">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 h-2.5 rounded-sm bg-emerald-400/45 border border-emerald-500" />
                      {ui.curveLegendBand}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-3 border-t-2 border-dashed border-emerald-600 dark:border-emerald-400" />
                      {ui.curveLegendMid}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-0.5 h-3 bg-rose-500" />
                      {ui.curveLegendWeek}
                    </span>
                    {chartData.actualY !== null && (
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-brand-600 dark:bg-brand-400" />
                        {ui.curveLegendActual}
                      </span>
                    )}
                  </div>
                </div>

                <div className="w-full overflow-x-auto">
                  <svg
                    viewBox={`0 0 ${chartData.W} ${chartData.H}`}
                    className="w-full min-w-[460px] h-auto select-none"
                    role="img"
                    aria-label={ui.curveTitle}
                  >
                    {/* Horizontal grid & Y labels */}
                    {chartData.yTicks.map(tick => {
                      const y = chartData.yOf(tick)
                      return (
                        <g key={tick}>
                          <line
                            x1={chartData.padL}
                            y1={y}
                            x2={chartData.W - chartData.padR}
                            y2={y}
                            stroke="currentColor"
                            className="text-gray-200 dark:text-gray-800"
                            strokeDasharray={tick === 0 ? undefined : '3 3'}
                          />
                          <text
                            x={chartData.padL - 8}
                            y={y + 4}
                            textAnchor="end"
                            className="fill-gray-500 dark:fill-gray-400 text-[11px] font-mono"
                          >
                            {tick}
                          </text>
                        </g>
                      )
                    })}

                    {/* Vertical ticks & X labels */}
                    {chartData.xTicks.map(w => {
                      const x = chartData.xOf(w)
                      return (
                        <g key={w}>
                          <line
                            x1={x}
                            y1={chartData.padT}
                            x2={x}
                            y2={chartData.H - chartData.padB}
                            stroke="currentColor"
                            className="text-gray-100 dark:text-gray-800/70"
                          />
                          <text
                            x={x}
                            y={chartData.H - 12}
                            textAnchor="middle"
                            className="fill-gray-500 dark:fill-gray-400 text-[11px] font-mono"
                          >
                            {w}w
                          </text>
                        </g>
                      )
                    })}

                    {/* Recommended band polygon */}
                    <polygon
                      points={chartData.areaPoints}
                      fill="rgba(16, 185, 129, 0.18)"
                      stroke="none"
                    />
                    <polyline
                      points={chartData.upperLine}
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="1.75"
                    />
                    <polyline
                      points={chartData.lowerLine}
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="1.75"
                    />
                    <polyline
                      points={chartData.midLine}
                      fill="none"
                      stroke="#059669"
                      strokeWidth="1.25"
                      strokeDasharray="4 4"
                    />

                    {/* Current week vertical marker */}
                    <line
                      x1={chartData.curX}
                      y1={chartData.padT}
                      x2={chartData.curX}
                      y2={chartData.H - chartData.padB}
                      stroke="#f43f5e"
                      strokeWidth="1.5"
                      strokeDasharray="4 3"
                    />
                    <line
                      x1={chartData.curX}
                      y1={chartData.curMaxY}
                      x2={chartData.curX}
                      y2={chartData.curMinY}
                      stroke="#10b981"
                      strokeWidth="4"
                      strokeLinecap="round"
                    />

                    {/* Actual weight gain point */}
                    {chartData.actualY !== null && (
                      <g>
                        <circle
                          cx={chartData.curX}
                          cy={chartData.actualY}
                          r="6"
                          className="fill-brand-600 dark:fill-brand-400 stroke-white dark:stroke-gray-900"
                          strokeWidth="2"
                        />
                      </g>
                    )}

                    {/* Axis titles */}
                    <text
                      x={chartData.padL + 4}
                      y={chartData.padT + 10}
                      className="fill-gray-400 dark:fill-gray-500 text-[10px]"
                    >
                      {ui.curveYAxis(unitLabel)}
                    </text>
                  </svg>
                </div>
              </div>
            )}

            {/* IOM Reference Table + Milestone Table */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* IOM 4-Category Reference */}
              <div className="card p-5 flex flex-col gap-3">
                <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {ui.iomTableTitle}
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                        <th className="py-2 pr-2 text-left font-medium">{ui.iomColGroup}</th>
                        <th className="py-2 px-2 text-right font-medium">{ui.iomColTotal}</th>
                        <th className="py-2 pl-2 text-right font-medium">{ui.iomColWeekly}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                      {IOM_CATEGORY_ORDER.map(cat => {
                        const spec = IOM_GUIDELINES[cat]
                        const active = cat === result.data.category
                        const totalText =
                          weightUnit === 'lb'
                            ? `${(spec.totalGainMinKg * unitFactor).toFixed(1)}–${(spec.totalGainMaxKg * unitFactor).toFixed(1)} lb`
                            : `${spec.totalGainMinKg}–${spec.totalGainMaxKg} kg`
                        const rateText =
                          weightUnit === 'lb'
                            ? `${(spec.weeklyRateMinKg * unitFactor).toFixed(2)}–${(spec.weeklyRateMaxKg * unitFactor).toFixed(2)} lb`
                            : `${spec.weeklyRateMinKg.toFixed(2)}–${spec.weeklyRateMaxKg.toFixed(2)} kg`

                        return (
                          <tr
                            key={cat}
                            className={
                              active
                                ? 'bg-brand-50/60 dark:bg-brand-950/30 font-semibold text-brand-700 dark:text-brand-300'
                                : 'text-gray-700 dark:text-gray-300'
                            }
                          >
                            <td className="py-2.5 pr-2">{ui.categoryLabels[cat]}</td>
                            <td className="py-2.5 px-2 text-right font-mono">{totalText}</td>
                            <td className="py-2.5 pl-2 text-right font-mono">
                              {rateText} {ui.perWeek}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Milestone Weeks Table */}
              <div className="card p-5 flex flex-col gap-3">
                <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {ui.milestonesTitle}
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                        <th className="py-2 pr-2 text-left font-medium">{ui.milestonesWeek}</th>
                        <th className="py-2 px-2 text-right font-medium">{ui.milestonesGain}</th>
                        <th className="py-2 pl-2 text-right font-medium">{ui.milestonesWeight}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                      {milestoneWeeks.map(w => {
                        const raw = getWeekRecommendedGainRawKg(result.data.category, w)
                        const active = w === result.data.gestationalWeek
                        const baseWeight =
                          weightUnit === 'lb' ? result.data.preWeightLb : result.data.preWeightKg
                        const minG = (raw.minKg * unitFactor).toFixed(1)
                        const maxG = (raw.maxKg * unitFactor).toFixed(1)
                        const minW = (baseWeight + raw.minKg * unitFactor).toFixed(1)
                        const maxW = (baseWeight + raw.maxKg * unitFactor).toFixed(1)

                        return (
                          <tr
                            key={w}
                            className={
                              active
                                ? 'bg-rose-50/70 dark:bg-rose-950/30 font-semibold text-rose-700 dark:text-rose-300'
                                : 'text-gray-700 dark:text-gray-300'
                            }
                          >
                            <td className="py-2 pr-2 font-mono">
                              {w} {ui.weekUnit}
                            </td>
                            <td className="py-2 px-2 text-right font-mono">
                              +{minG} ~ +{maxG} {unitLabel}
                            </td>
                            <td className="py-2 pl-2 text-right font-mono">
                              {minW}–{maxW} {unitLabel}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </>
        )}

        {/* Mandatory Disclaimers Card */}
        <div className="card p-4 border-amber-200/80 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-950/20 text-xs text-amber-900 dark:text-amber-200 flex flex-col gap-2">
          <div className="font-semibold flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>{ui.disclaimerTitle}</span>
          </div>
          <ul className="list-disc pl-5 space-y-1 leading-relaxed">
            {ui.disclaimerItems.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </ToolPage>
  )
}
