import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  FEMALE_REFERENCE_RANGES,
  MALE_REFERENCE_RANGES,
  MAX_URIC_ACID_MG_DL,
  MAX_URIC_ACID_MMOL_L,
  MAX_URIC_ACID_UMOL_L,
  MIN_URIC_ACID_MG_DL,
  MIN_URIC_ACID_MMOL_L,
  MIN_URIC_ACID_UMOL_L,
  URIC_ACID_MMOL_PER_MG_DL,
  URIC_ACID_UMOL_PER_MG_DL,
  URIC_ACID_UMOL_PER_MMOL,
  convertUricAcid,
  parseAndCalculateUricAcid,
  type UricAcidBand,
  type UricAcidErrorCode,
  type UricAcidReferenceRow,
  type UricAcidSex,
  type UricAcidUnit,
} from '../../lib/uricAcidConverter'
import {
  Activity,
  AlertCircle,
  Calculator,
  Droplets,
  Info,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react'

interface UricAcidPreset {
  id: 'normal_male' | 'cutoff_420' | 'female_6mg' | 'high_054mmol'
  sex: UricAcidSex
  unit: UricAcidUnit
  value: string
}

const PRESETS: readonly UricAcidPreset[] = [
  { id: 'cutoff_420', sex: 'male', unit: 'umol_l', value: '420' },
  { id: 'female_6mg', sex: 'female', unit: 'mg_dl', value: '6' },
  { id: 'normal_male', sex: 'male', unit: 'umol_l', value: '320' },
  { id: 'high_054mmol', sex: 'male', unit: 'mmol_l', value: '0.54' },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<UricAcidBand, string> = {
  low: 'bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-900/40 dark:text-sky-300 dark:border-sky-800',
  normal:
    'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800',
  borderline:
    'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800',
  elevated:
    'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/40 dark:text-orange-300 dark:border-orange-800',
  markedly_elevated:
    'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/40 dark:text-rose-300 dark:border-rose-800',
}

interface SpectrumSpec {
  maxUmol: number
  segments: readonly { pct: number; color: string; title: string }[]
  ticks: readonly { pct: number; label: string }[]
}

const SPECTRUM_SPECS: Record<UricAcidSex, SpectrumSpec> = {
  male: {
    maxUmol: 700,
    segments: [
      { pct: 29.7, color: 'bg-sky-400', title: '< 208' },
      { pct: 30.3, color: 'bg-emerald-500', title: '208 – 420' },
      { pct: 17.1, color: 'bg-orange-400', title: '421 – 540' },
      { pct: 22.9, color: 'bg-rose-500', title: '> 540' },
    ],
    ticks: [
      { pct: 0, label: '0' },
      { pct: 29.7, label: '208' },
      { pct: 60, label: '420' },
      { pct: 77.1, label: '540' },
      { pct: 100, label: '700+' },
    ],
  },
  female: {
    maxUmol: 700,
    segments: [
      { pct: 22.1, color: 'bg-sky-400', title: '< 155' },
      { pct: 28.9, color: 'bg-emerald-500', title: '155 – 357' },
      { pct: 9.0, color: 'bg-amber-400', title: '358 – 420' },
      { pct: 17.1, color: 'bg-orange-400', title: '421 – 540' },
      { pct: 22.9, color: 'bg-rose-500', title: '> 540' },
    ],
    ticks: [
      { pct: 0, label: '0' },
      { pct: 22.1, label: '155' },
      { pct: 51.0, label: '357' },
      { pct: 60, label: '420' },
      { pct: 77.1, label: '540' },
      { pct: 100, label: '700+' },
    ],
  },
}

const UNIT_OPTIONS: readonly { id: UricAcidUnit; label: string }[] = [
  { id: 'umol_l', label: 'µmol/L' },
  { id: 'mg_dl', label: 'mg/dL' },
  { id: 'mmol_l', label: 'mmol/L' },
]

export default function UricAcidConverter() {
  const { language } = useI18n()

  const [sex, setSex] = useState<UricAcidSex>(DEFAULT_PRESET.sex)
  const [unit, setUnit] = useState<UricAcidUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateUricAcid({ value, unit, sex }),
    [value, unit, sex]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Cannot Replace Medical Judgment · High Uric Acid ≠ Gout',
        disclaimerBody:
          'Serum uric acid reference intervals vary across laboratories, assay methods, clinical guidelines, and menopausal status. Elevated uric acid (hyperuricemia) does NOT automatically mean gout—many people with high uric acid never experience gout flares, and acute gout attacks can occasionally show normal serum uric acid. Results are for unit conversion and educational reference only.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          cutoff_420: '420 µmol/L (Threshold)',
          female_6mg: '6 mg/dL (Female Ref)',
          normal_male: '320 µmol/L (Normal Male)',
          high_054mmol: '0.54 mmol/L (Elevated)',
        } as Record<UricAcidPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle: 'Uric Acid Unit Converter (µmol/L ↔ mg/dL ↔ mmol/L)',
        sexLabel: 'Reference Sex',
        sexNames: {
          male: 'Adult Male',
          female: 'Adult Female',
        } as Record<UricAcidSex, string>,
        unitLabel: 'Input Unit',
        inputLabel: 'Serum Uric Acid Value',
        inputHint:
          unit === 'umol_l'
            ? `Valid range: ${MIN_URIC_ACID_UMOL_L}–${MAX_URIC_ACID_UMOL_L} µmol/L · 1 mg/dL = ${URIC_ACID_UMOL_PER_MG_DL} µmol/L`
            : unit === 'mg_dl'
              ? `Valid range: ${MIN_URIC_ACID_MG_DL}–${MAX_URIC_ACID_MG_DL} mg/dL · 1 mg/dL = ${URIC_ACID_UMOL_PER_MG_DL} µmol/L`
              : `Valid range: ${MIN_URIC_ACID_MMOL_L}–${MAX_URIC_ACID_MMOL_L} mmol/L · 1 mmol/L = ${URIC_ACID_UMOL_PER_MMOL} µmol/L`,
        resultsTitle: 'Converted Values & Reference Band',
        roundedIntLabel: 'Rounded Integer',
        factorLabels: {
          umol_l: `1 mg/dL = ${URIC_ACID_UMOL_PER_MG_DL} µmol/L`,
          mg_dl: `÷ ${URIC_ACID_UMOL_PER_MG_DL} from µmol/L`,
          mmol_l: `1 mmol/L = ${URIC_ACID_UMOL_PER_MMOL} µmol/L`,
        },
        spectrumTitle: 'Reference Scale (µmol/L)',
        bands: {
          low: 'Below Typical Reference',
          normal: 'Within Typical Reference',
          borderline: 'Above Premenopausal Ref (≤ 420)',
          elevated: 'Elevated (> 420 µmol/L Cutoff)',
          markedly_elevated: 'Markedly Elevated (> 540 µmol/L)',
        } as Record<UricAcidBand, string>,
        refSectionTitle: 'Common Adult Serum Uric Acid Reference Intervals by Sex',
        refSectionSubtitle:
          'Reference cutoffs differ by lab, assay, region, and clinical guideline (e.g., some labs list male upper limits up to 428 µmol/L / 7.2 mg/dL, while Chinese and several Asian guidelines define hyperuricemia as > 420 µmol/L for both sexes; postmenopausal women often approach male ranges).',
        tableTitles: {
          male: 'Adult Male Reference Intervals',
          female: 'Adult Female Reference Intervals',
        },
        colCategory: 'Category',
        colUmol: 'µmol/L',
        colMgDl: 'mg/dL',
        colMmol: 'mmol/L',
        rowLabels: {
          male_low: 'Below Typical Range',
          male_normal: 'Typical Adult Male Range',
          male_elevated: 'Elevated (> 420 Cutoff)',
          male_markedly_elevated: 'Markedly Elevated',
          female_low: 'Below Typical Range',
          female_normal: 'Premenopausal Typical Range',
          female_borderline: 'Borderline / Postmenopausal Overlap',
          female_elevated: 'Elevated (> 420 Cutoff)',
          female_markedly_elevated: 'Markedly Elevated',
        } as Record<string, string>,
        formulaSectionTitle: 'Conversion Formulas & Clinical Caveats',
        caveats: [
          {
            title: 'Exact Conversion Factors',
            desc: `Uric acid molar mass is ~168.11 g/mol: 1 mg/dL = ${URIC_ACID_UMOL_PER_MG_DL} µmol/L = ${URIC_ACID_MMOL_PER_MG_DL} mmol/L, and 1 mmol/L = ${URIC_ACID_UMOL_PER_MMOL} µmol/L (≈ 16.81 mg/dL). Examples: 420 µmol/L ≈ 7.06 mg/dL; 6 mg/dL ≈ 357 µmol/L.`,
          },
          {
            title: 'High Uric Acid Does Not Equal Gout',
            desc: 'Hyperuricemia is a lab measurement, whereas gout is an inflammatory arthritis caused by monosodium urate crystal deposition. Most people with asymptomatic hyperuricemia do not have gout, and clinical diagnosis requires physician evaluation.',
          },
          {
            title: 'Lab & Guideline Variations',
            desc: 'Different laboratories use slightly different upper limits (e.g., 416, 420, or 428 µmol/L for men; 340, 357, or 360 µmol/L for premenopausal women). Always interpret results alongside your specific lab report.',
          },
          {
            title: 'Non-Dietary & Temporary Factors',
            desc: 'Serum uric acid fluctuates with hydration, fasting state, vigorous exercise, alcohol intake, purine-rich meals, kidney function, and medications (such as diuretics or low-dose aspirin).',
          },
        ],
        reportTitle: 'DevToolBox Uric Acid Unit Conversion Report',
        reportSexPrefix: 'Reference Sex',
        reportBandPrefix: 'Reference Band',
        reportDisclaimer:
          'Disclaimer: Reference intervals vary by lab and guideline. High uric acid does not equal gout. For reference only; cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported uric acid unit.',
          invalid_sex: 'Unsupported reference sex option.',
          empty_value: 'Please enter a uric acid value.',
          invalid_value: 'Please enter a valid numeric value.',
          non_positive_value: 'Value must be greater than 0.',
          value_out_of_range: `Value must be between ${MIN_URIC_ACID_UMOL_L} and ${MAX_URIC_ACID_UMOL_L} µmol/L (${MIN_URIC_ACID_MG_DL}–${MAX_URIC_ACID_MG_DL} mg/dL or ${MIN_URIC_ACID_MMOL_L}–${MAX_URIC_ACID_MMOL_L} mmol/L).`,
        } as Record<UricAcidErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の診断に代わるものではありません・高尿酸＝痛風ではありません',
        disclaimerBody:
          '血清尿酸値の基準範囲は検査機関・測定法・ガイドライン・閉経前後などにより異なります。また、高尿酸血症（尿酸値が高い状態）は必ずしも痛風を意味するわけではなく、無症候性高尿酸血症のまま痛風発作を起こさない方も多くいます。換算結果は参考用であり、医師の判断に代わるものではありません。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          cutoff_420: '420 µmol/L（境界目安）',
          female_6mg: '6 mg/dL（女性参考上限）',
          normal_male: '320 µmol/L（成人男性標準例）',
          high_054mmol: '0.54 mmol/L（顕著高値例）',
        } as Record<UricAcidPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle: '尿酸値 単位換算（µmol/L ↔ mg/dL ↔ mmol/L）',
        sexLabel: '性別参考区分',
        sexNames: {
          male: '成人男性',
          female: '成人女性',
        } as Record<UricAcidSex, string>,
        unitLabel: '入力単位',
        inputLabel: '血清尿酸値',
        inputHint:
          unit === 'umol_l'
            ? `有効範囲: ${MIN_URIC_ACID_UMOL_L}–${MAX_URIC_ACID_UMOL_L} µmol/L · 1 mg/dL = ${URIC_ACID_UMOL_PER_MG_DL} µmol/L`
            : unit === 'mg_dl'
              ? `有効範囲: ${MIN_URIC_ACID_MG_DL}–${MAX_URIC_ACID_MG_DL} mg/dL · 1 mg/dL = ${URIC_ACID_UMOL_PER_MG_DL} µmol/L`
              : `有効範囲: ${MIN_URIC_ACID_MMOL_L}–${MAX_URIC_ACID_MMOL_L} mmol/L · 1 mmol/L = ${URIC_ACID_UMOL_PER_MMOL} µmol/L`,
        resultsTitle: '換算結果と参考区分',
        roundedIntLabel: '整数丸め',
        factorLabels: {
          umol_l: `1 mg/dL = ${URIC_ACID_UMOL_PER_MG_DL} µmol/L`,
          mg_dl: `µmol/L ÷ ${URIC_ACID_UMOL_PER_MG_DL}`,
          mmol_l: `1 mmol/L = ${URIC_ACID_UMOL_PER_MMOL} µmol/L`,
        },
        spectrumTitle: '参考スケール (µmol/L)',
        bands: {
          low: '一般的な参考下限未満',
          normal: '一般的な参考範囲内',
          borderline: '閉経前女性参考上限超（≤ 420）',
          elevated: '高値（> 420 µmol/L 閾値超）',
          markedly_elevated: '著明高値（> 540 µmol/L）',
        } as Record<UricAcidBand, string>,
        refSectionTitle: '成人 性別ごとの一般的な血清尿酸値 参考範囲',
        refSectionSubtitle:
          '検査施設やガイドラインにより上限値は異なります（日本のガイドラインでは性別を問わず 7.0 mg/dL ≈ 416–420 µmol/L 超を高尿酸血症の基準とすることが一般的ですが、閉経前女性では 6.0 mg/dL / 357 µmol/L 付近を参考上限とする施設も多くあります）。',
        tableTitles: {
          male: '成人男性 参考範囲',
          female: '成人女性 参考範囲',
        },
        colCategory: '区分',
        colUmol: 'µmol/L',
        colMgDl: 'mg/dL',
        colMmol: 'mmol/L',
        rowLabels: {
          male_low: '参考下限未満',
          male_normal: '成人男性 一般参考範囲',
          male_elevated: '高値（420 超）',
          male_markedly_elevated: '著明高値',
          female_low: '参考下限未満',
          female_normal: '閉経前女性 一般参考範囲',
          female_borderline: '境界域 / 閉経後目安重なり',
          female_elevated: '高値（420 超）',
          female_markedly_elevated: '著明高値',
        } as Record<string, string>,
        formulaSectionTitle: '換算式と臨床上の注意点',
        caveats: [
          {
            title: '単位換算係数',
            desc: `尿酸の分子量（約 168.11 g/mol）に基づき、1 mg/dL = ${URIC_ACID_UMOL_PER_MG_DL} µmol/L = ${URIC_ACID_MMOL_PER_MG_DL} mmol/L、1 mmol/L = ${URIC_ACID_UMOL_PER_MMOL} µmol/L（約 16.81 mg/dL）となります。例：420 µmol/L ≈ 7.06 mg/dL、6 mg/dL ≈ 357 µmol/L。`,
          },
          {
            title: '高尿酸値＝痛風ではない',
            desc: '高尿酸血症は血液検査上の数値であり、痛風は尿酸塩結晶の沈着による関節炎です。尿酸値が高くても痛風発作を起こさない方も多く、痛風発作時に一時的に尿酸値が正常域に見えることもあります。',
          },
          {
            title: '検査機関・ガイドライン差',
            desc: '施設により男性上限 416 / 420 / 428 µmol/L、女性上限 340 / 357 / 360 µmol/L など差異があります。必ず受診先・健診表の基準値とあわせてご確認ください。',
          },
          {
            title: '日内変動や生活・薬剤要因',
            desc: '脱水、激しい運動、飲酒、高プリン体食、腎機能、利尿薬・低用量アスピリンなどの薬剤によっても数値は変動します。',
          },
        ],
        reportTitle: 'DevToolBox 尿酸値単位換算レポート',
        reportSexPrefix: '参考性別',
        reportBandPrefix: '参考区分',
        reportDisclaimer:
          '免責事項: 基準範囲は検査機関・ガイドラインにより異なります。高尿酸は痛風とイコールではありません。参考用であり医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応の単位です。',
          invalid_sex: '未対応の性別区分です。',
          empty_value: '尿酸値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_URIC_ACID_UMOL_L}–${MAX_URIC_ACID_UMOL_L} µmol/L（${MIN_URIC_ACID_MG_DL}–${MAX_URIC_ACID_MG_DL} mg/dL または ${MIN_URIC_ACID_MMOL_L}–${MAX_URIC_ACID_MMOL_L} mmol/L）です。`,
        } as Record<UricAcidErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 高尿酸不等于痛风',
      disclaimerBody:
        '血清尿酸参考区间因医院实验室、检测方法、临床指南及女性绝经前后生理阶段而异；且“高尿酸血症”不等于“痛风”——不少无症状高尿酸人群终生不发痛风，痛风急性发作期血尿酸也可能测得正常。本工具仅用于单位换算与科普对照，不能替代医生诊断或治疗决策。',
      presetsLabel: '快捷预设',
      presetNames: {
        cutoff_420: '420 µmol/L（常见临界）',
        female_6mg: '6 mg/dL（女性参考上限）',
        normal_male: '320 µmol/L（男性常见正常）',
        high_054mmol: '0.54 mmol/L（明显偏高例）',
      } as Record<UricAcidPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '尿酸单位双向换算（µmol/L ↔ mg/dL ↔ mmol/L）',
      sexLabel: '参考性别',
      sexNames: {
        male: '成年男性',
        female: '成年女性',
      } as Record<UricAcidSex, string>,
      unitLabel: '输入单位',
      inputLabel: '血尿酸测定值',
      inputHint:
        unit === 'umol_l'
          ? `有效范围：${MIN_URIC_ACID_UMOL_L}–${MAX_URIC_ACID_UMOL_L} µmol/L · 1 mg/dL = ${URIC_ACID_UMOL_PER_MG_DL} µmol/L`
          : unit === 'mg_dl'
            ? `有效范围：${MIN_URIC_ACID_MG_DL}–${MAX_URIC_ACID_MG_DL} mg/dL · 1 mg/dL = ${URIC_ACID_UMOL_PER_MG_DL} µmol/L`
            : `有效范围：${MIN_URIC_ACID_MMOL_L}–${MAX_URIC_ACID_MMOL_L} mmol/L · 1 mmol/L = ${URIC_ACID_UMOL_PER_MMOL} µmol/L`,
      resultsTitle: '换算结果与参考区间定位',
      roundedIntLabel: '整数约值',
      factorLabels: {
        umol_l: `1 mg/dL = ${URIC_ACID_UMOL_PER_MG_DL} µmol/L`,
        mg_dl: `µmol/L ÷ ${URIC_ACID_UMOL_PER_MG_DL}`,
        mmol_l: `1 mmol/L = ${URIC_ACID_UMOL_PER_MMOL} µmol/L`,
      },
      spectrumTitle: '参考区间刻度 (µmol/L)',
      bands: {
        low: '低于常见参考下限',
        normal: '常见参考区间内',
        borderline: '高于绝经前女性参考上限（≤ 420）',
        elevated: '偏高（高于 420 µmol/L 阈值）',
        markedly_elevated: '明显偏高（> 540 µmol/L）',
      } as Record<UricAcidBand, string>,
      refSectionTitle: '成人血清尿酸常见参考区间对照表（按性别）',
      refSectionSubtitle:
        '各医院与国内外指南参考范围略有差异（例如部分实验室男性上限为 428 µmol/L / 7.2 mg/dL；我国《高尿酸血症与痛风诊疗指南》通常以非同日两次 > 420 µmol/L 作为成人高尿酸血症界值，而绝经前女性传统参考上限常在 357 µmol/L / 6.0 mg/dL 左右，绝经后可接近男性）。',
      tableTitles: {
        male: '成年男性参考区间',
        female: '成年女性参考区间',
      },
      colCategory: '参考区间',
      colUmol: 'µmol/L',
      colMgDl: 'mg/dL',
      colMmol: 'mmol/L',
      rowLabels: {
        male_low: '低于常见下限',
        male_normal: '男性常见正常参考',
        male_elevated: '偏高（> 420 界值）',
        male_markedly_elevated: '明显偏高',
        female_low: '低于常见下限',
        female_normal: '女性（绝经前）常见参考',
        female_borderline: '临界 / 绝经后区间重叠',
        female_elevated: '偏高（> 420 界值）',
        female_markedly_elevated: '明显偏高',
      } as Record<string, string>,
      formulaSectionTitle: '换算系数与临床提醒',
      caveats: [
        {
          title: '精确换算关系',
          desc: `尿酸分子量约 168.11 g/mol，换算关系为 1 mg/dL = ${URIC_ACID_UMOL_PER_MG_DL} µmol/L = ${URIC_ACID_MMOL_PER_MG_DL} mmol/L，且 1 mmol/L = ${URIC_ACID_UMOL_PER_MMOL} µmol/L（≈ 16.81 mg/dL）。例如：420 µmol/L ≈ 7.06 mg/dL，6 mg/dL ≈ 357 µmol/L。`,
        },
        {
          title: '高尿酸不等于痛风',
          desc: '高尿酸血症是血液生化指标，痛风则是尿酸盐结晶沉积引发的晶体性关节炎。很多血尿酸偏高者并未发生痛风，而部分患者在痛风急性发作期血尿酸反而不高，确诊须由医生结合症状判断。',
        },
        {
          title: '实验室与指南差异',
          desc: '不同医院试剂盒与地区指南的参考值存在差异（如男性上限常见 416、420、428 µmol/L，女性绝经前常见 340、357、360 µmol/L），请始终以化验单标注区间和医嘱为准。',
        },
        {
          title: '短期波动与影响因素',
          desc: '饮水不足、剧烈运动、饮酒、高嘌呤饮食、肾功能变化及部分药物（如利尿剂、小剂量阿司匹林等）均会引起血尿酸波动，单次升高建议遵医嘱复查。',
        },
      ],
      reportTitle: 'DevToolBox 尿酸单位换算报告',
      reportSexPrefix: '参考性别',
      reportBandPrefix: '参考定位',
      reportDisclaimer:
        '免责声明：参考区间因实验室与指南而异，高尿酸不等于痛风；结果仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的尿酸单位。',
        invalid_sex: '不支持的性别选项。',
        empty_value: '请输入血尿酸数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '输入数值必须大于 0。',
        value_out_of_range: `请输入有效范围：${MIN_URIC_ACID_UMOL_L}–${MAX_URIC_ACID_UMOL_L} µmol/L（或 ${MIN_URIC_ACID_MG_DL}–${MAX_URIC_ACID_MG_DL} mg/dL、${MIN_URIC_ACID_MMOL_L}–${MAX_URIC_ACID_MMOL_L} mmol/L）。`,
      } as Record<UricAcidErrorCode, string>,
    }
  }, [language, unit])

  const handleUnitSwitch = (nextUnit: UricAcidUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertUricAcid(parsed, unit, nextUnit)
      if (nextUnit === 'umol_l') {
        setValue(String(Math.round(converted * 10) / 10))
      } else if (nextUnit === 'mg_dl') {
        setValue(converted.toFixed(2))
      } else {
        setValue(converted.toFixed(3))
      }
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: UricAcidPreset) => {
    setSex(preset.sex)
    setUnit(preset.unit)
    setValue(preset.value)
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
  }

  const spectrumSpec = SPECTRUM_SPECS[sex]
  const gaugePct = useMemo(() => {
    if (!data) return 0
    return Math.max(
      1,
      Math.min(99, (data.rawUmolL / spectrumSpec.maxUmol) * 100)
    )
  }, [data, spectrumSpec.maxUmol])

  const reportText = useMemo(() => {
    if (!data) return ''
    const lines = [
      ui.reportTitle,
      '------------------------------',
      `${ui.reportSexPrefix}: ${ui.sexNames[data.sex]}`,
      `µmol/L: ${data.umolL.toFixed(1)} µmol/L (~${data.umolLRoundedInt} µmol/L)`,
      `mg/dL:  ${data.mgDl.toFixed(2)} mg/dL`,
      `mmol/L: ${data.mmolL.toFixed(3)} mmol/L`,
      `${ui.reportBandPrefix}: ${ui.bands[data.band]}`,
      '------------------------------',
      ui.reportDisclaimer,
    ]
    return lines.join('\n')
  }, [data, ui])

  const renderRefTable = (
    title: string,
    rows: readonly UricAcidReferenceRow[]
  ) => (
    <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-4 space-y-3">
      <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
        {title}
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
              <th className="py-2 pr-3 font-medium">{ui.colCategory}</th>
              <th className="py-2 pr-3 font-medium">{ui.colUmol}</th>
              <th className="py-2 pr-3 font-medium">{ui.colMgDl}</th>
              <th className="py-2 font-medium">{ui.colMmol}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
            {rows.map(row => (
              <tr key={row.id}>
                <td className="py-2 pr-3">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${BAND_BADGE_COLORS[row.band]}`}
                  >
                    {ui.rowLabels[row.id]}
                  </span>
                </td>
                <td className="py-2 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                  {row.umolRange}
                </td>
                <td className="py-2 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                  {row.mgDlRange}
                </td>
                <td className="py-2 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                  {row.mmolRange}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Disclaimer Banner */}
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 dark:border-amber-800/80 bg-amber-50/80 dark:bg-amber-950/30 p-4 text-sm text-amber-900 dark:text-amber-200">
          <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-semibold">{ui.disclaimerTitle}</div>
            <p className="text-xs sm:text-sm leading-relaxed text-amber-800/90 dark:text-amber-200/90">
              {ui.disclaimerBody}
            </p>
          </div>
        </div>

        {/* Presets & Actions Toolbar */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 dark:text-gray-400">
              <Sparkles className="w-3.5 h-3.5 text-brand-500" />
              {ui.presetsLabel}:
            </span>
            {PRESETS.map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p)}
                className="px-2.5 py-1 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 text-gray-700 dark:text-gray-300 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
              >
                {ui.presetNames[p.id]}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="btn-ghost btn-sm inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{ui.reset}</span>
            </button>
            <CopyButton text={reportText} label={ui.copyReport} />
          </div>
        </section>

        {/* Main Two-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Input Card */}
          <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-5">
            <div className="flex items-center gap-2">
              <Droplets className="w-5 h-5 text-brand-500" />
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.converterTitle}
              </h2>
            </div>

            {/* Sex Selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.sexLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['male', 'female'] as const).map(s => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSex(s)}
                    className={`px-3 py-2 rounded-lg text-sm font-medium border transition-colors ${
                      sex === s
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/40 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    {ui.sexNames[s]}
                  </button>
                ))}
              </div>
            </div>

            {/* Unit Selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.unitLabel}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {UNIT_OPTIONS.map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleUnitSwitch(opt.id)}
                    className={`px-3 py-2 rounded-lg text-sm font-medium font-mono border transition-colors ${
                      unit === opt.id
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/40 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Value Input */}
            <div className="space-y-1.5">
              <label
                htmlFor="uric-acid-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="uric-acid-value-input"
                  type="number"
                  inputMode="decimal"
                  step={unit === 'mmol_l' ? '0.001' : unit === 'mg_dl' ? '0.01' : '1'}
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {UNIT_OPTIONS.find(u => u.id === unit)?.label}
                </span>
              </div>
              <p className="text-xs text-gray-400">{ui.inputHint}</p>
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{ui.errors[error]}</span>
              </div>
            )}
          </section>

          {/* Results Card */}
          <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.resultsTitle}
              </h2>
              {data && (
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${BAND_BADGE_COLORS[data.band]}`}
                >
                  {ui.bands[data.band]}
                </span>
              )}
            </div>

            {data ? (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div
                    className={`rounded-xl border p-4 ${
                      unit === 'umol_l'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      µmol/L
                    </div>
                    <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.umolL.toFixed(1)}
                    </div>
                    <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {ui.roundedIntLabel}:{' '}
                      <span className="font-mono font-semibold text-gray-700 dark:text-gray-200">
                        {data.umolLRoundedInt}
                      </span>
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border p-4 ${
                      unit === 'mg_dl'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      mg/dL
                    </div>
                    <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.mgDl.toFixed(2)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.mg_dl}
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border p-4 ${
                      unit === 'mmol_l'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      mmol/L
                    </div>
                    <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.mmolL.toFixed(3)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.mmol_l}
                    </div>
                  </div>
                </div>

                {/* Spectrum Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span>
                      {ui.sexNames[sex]} · {ui.spectrumTitle}
                    </span>
                    <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                      {data.umolL.toFixed(1)} µmol/L ({data.mgDl.toFixed(2)} mg/dL)
                    </span>
                  </div>
                  <div className="relative pt-2.5 pb-4">
                    <div className="h-3 w-full rounded-full overflow-hidden flex border border-gray-200 dark:border-gray-700">
                      {spectrumSpec.segments.map(seg => (
                        <div
                          key={seg.title}
                          style={{ width: `${seg.pct}%` }}
                          className={seg.color}
                          title={seg.title}
                        />
                      ))}
                    </div>
                    <div
                      className="absolute top-1 -translate-x-1/2 pointer-events-none"
                      style={{ left: `${gaugePct}%` }}
                    >
                      <div className="w-3 h-5 rounded-sm bg-gray-900 dark:bg-white border-2 border-white dark:border-gray-900 shadow" />
                    </div>
                    <div className="relative mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400 h-4">
                      {spectrumSpec.ticks.map((tick, idx) => (
                        <span
                          key={tick.label}
                          style={
                            idx === 0
                              ? { left: '0%' }
                              : idx === spectrumSpec.ticks.length - 1
                                ? { right: '0%' }
                                : { left: `${tick.pct}%` }
                          }
                          className={`absolute ${
                            idx > 0 && idx < spectrumSpec.ticks.length - 1
                              ? '-translate-x-1/2'
                              : ''
                          }`}
                        >
                          {tick.label}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-gray-200 dark:border-gray-800 p-8 text-center text-sm text-gray-400">
                {error ? ui.errors[error] : '—'}
              </div>
            )}
          </section>
        </div>

        {/* Sex-based Reference Intervals */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-brand-500" />
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.refSectionTitle}
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
              {ui.refSectionSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {renderRefTable(ui.tableTitles.male, MALE_REFERENCE_RANGES)}
            {renderRefTable(ui.tableTitles.female, FEMALE_REFERENCE_RANGES)}
          </div>
        </section>

        {/* Conversion Formulas & Clinical Caveats */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-brand-500" />
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
              {ui.formulaSectionTitle}
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ui.caveats.map(item => (
              <div
                key={item.title}
                className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-3.5 space-y-1"
              >
                <div className="flex items-center gap-1.5 text-sm font-semibold text-gray-900 dark:text-gray-100">
                  <Info className="w-4 h-4 text-brand-500 flex-shrink-0" />
                  <span>{item.title}</span>
                </div>
                <p className="text-xs leading-relaxed text-gray-600 dark:text-gray-400">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </ToolPage>
  )
}
