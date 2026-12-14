import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  MAX_DOSE_IU,
  MAX_DOSE_UG,
  MAX_SERUM_NG_ML,
  MAX_SERUM_NMOL_L,
  MIN_DOSE_IU,
  MIN_DOSE_UG,
  MIN_SERUM_NG_ML,
  MIN_SERUM_NMOL_L,
  TOXICITY_RISK_NG_ML,
  VITAMIN_D_IU_PER_UG,
  VITAMIN_D_NMOL_PER_NG_ML,
  VITAMIN_D_REFERENCE_RANGES,
  convertSerumVitaminD,
  convertVitaminDDose,
  parseAndCalculateDoseVitaminD,
  parseAndCalculateSerumVitaminD,
  type DoseVitaminDUnit,
  type SerumVitaminDUnit,
  type VitaminDBand,
  type VitaminDErrorCode,
} from '../../lib/vitaminDConverter'
import {
  Activity,
  AlertCircle,
  Calculator,
  Info,
  Pill,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Sun,
} from 'lucide-react'

interface VitaminDPreset {
  id: 'sufficient_30' | 'insufficient_20' | 'nmol_50' | 'deficient_12'
  serumUnit: SerumVitaminDUnit
  serumValue: string
  doseUnit: DoseVitaminDUnit
  doseValue: string
}

const PRESETS: readonly VitaminDPreset[] = [
  {
    id: 'sufficient_30',
    serumUnit: 'ng_ml',
    serumValue: '30',
    doseUnit: 'iu',
    doseValue: '1000',
  },
  {
    id: 'insufficient_20',
    serumUnit: 'ng_ml',
    serumValue: '20',
    doseUnit: 'iu',
    doseValue: '400',
  },
  {
    id: 'nmol_50',
    serumUnit: 'nmol_l',
    serumValue: '50',
    doseUnit: 'ug',
    doseValue: '25',
  },
  {
    id: 'deficient_12',
    serumUnit: 'ng_ml',
    serumValue: '12',
    doseUnit: 'iu',
    doseValue: '4000',
  },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<VitaminDBand, string> = {
  severe_deficiency:
    'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/40 dark:text-rose-300 dark:border-rose-800',
  deficiency:
    'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/40 dark:text-orange-300 dark:border-orange-800',
  insufficiency:
    'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800',
  sufficient:
    'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800',
  excess:
    'bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-900/40 dark:text-purple-300 dark:border-purple-800',
}

const SERUM_SPECTRUM_MAX_NG_ML = 150
const SERUM_SPECTRUM_SEGMENTS = [
  { pct: 8, color: 'bg-rose-500', title: '< 12 ng/mL' },
  { pct: 5.3, color: 'bg-orange-400', title: '12 – < 20 ng/mL' },
  { pct: 6.7, color: 'bg-amber-400', title: '20 – < 30 ng/mL' },
  { pct: 46.7, color: 'bg-emerald-500', title: '30 – 100 ng/mL' },
  { pct: 33.3, color: 'bg-purple-500', title: '> 100 ng/mL' },
] as const

const SERUM_SPECTRUM_TICKS = [
  { pct: 0, label: '0' },
  { pct: 8, label: '12' },
  { pct: 13.3, label: '20' },
  { pct: 20, label: '30' },
  { pct: 66.7, label: '100' },
  { pct: 100, label: '150+' },
] as const

const SERUM_UNIT_OPTIONS: readonly { id: SerumVitaminDUnit; label: string }[] =
  [
    { id: 'ng_ml', label: 'ng/mL' },
    { id: 'nmol_l', label: 'nmol/L' },
  ]

const DOSE_UNIT_OPTIONS: readonly { id: DoseVitaminDUnit; label: string }[] = [
  { id: 'iu', label: 'IU' },
  { id: 'ug', label: 'µg (mcg)' },
]

export default function VitaminDConverter() {
  const { language } = useI18n()

  const [serumUnit, setSerumUnit] = useState<SerumVitaminDUnit>(
    DEFAULT_PRESET.serumUnit
  )
  const [serumValue, setSerumValue] = useState<string>(DEFAULT_PRESET.serumValue)
  const [doseUnit, setDoseUnit] = useState<DoseVitaminDUnit>(
    DEFAULT_PRESET.doseUnit
  )
  const [doseValue, setDoseValue] = useState<string>(DEFAULT_PRESET.doseValue)

  const serumResult = useMemo(
    () => parseAndCalculateSerumVitaminD({ value: serumValue, unit: serumUnit }),
    [serumValue, serumUnit]
  )
  const doseResult = useMemo(
    () => parseAndCalculateDoseVitaminD({ value: doseValue, unit: doseUnit }),
    [doseValue, doseUnit]
  )

  const serumData =
    serumResult.ok && 'data' in serumResult ? serumResult.data : null
  const serumError =
    !serumResult.ok && 'error' in serumResult ? serumResult.error : null

  const doseData = doseResult.ok && 'data' in doseResult ? doseResult.data : null
  const doseError =
    !doseResult.ok && 'error' in doseResult ? doseResult.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Guidelines Differ · Do Not Self-Dose High Amounts',
        disclaimerBody:
          '25(OH)D cutoffs for deficiency, insufficiency, and sufficiency vary across clinical guidelines (such as NAM/IOM, Endocrine Society, and regional consensus) and laboratories. Results are for unit conversion and educational reference only, cannot replace medical judgment, and should NEVER be used to self-prescribe high-dose vitamin D supplements without physician supervision.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          sufficient_30: '30 ng/mL · 1000 IU',
          insufficient_20: '20 ng/mL · 400 IU',
          nmol_50: '50 nmol/L · 25 µg',
          deficient_12: '12 ng/mL · 4000 IU',
        } as Record<VitaminDPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        serumTitle: 'Serum 25(OH)D Level (ng/mL ↔ nmol/L)',
        serumUnitLabel: 'Input Unit',
        serumInputLabel: '25-Hydroxyvitamin D [25(OH)D] Value',
        serumHint:
          serumUnit === 'ng_ml'
            ? `Valid range: ${MIN_SERUM_NG_ML}–${MAX_SERUM_NG_ML} ng/mL · 1 ng/mL = ${VITAMIN_D_NMOL_PER_NG_ML} nmol/L`
            : `Valid range: ${MIN_SERUM_NMOL_L}–${MAX_SERUM_NMOL_L} nmol/L · 1 ng/mL = ${VITAMIN_D_NMOL_PER_NG_ML} nmol/L`,
        roundedIntLabel: 'Rounded Integer',
        serumFactorNg: `nmol/L ÷ ${VITAMIN_D_NMOL_PER_NG_ML}`,
        serumFactorNmol: `ng/mL × ${VITAMIN_D_NMOL_PER_NG_ML}`,
        spectrumTitle: 'Common Reference Scale (ng/mL)',
        toxicityWarn: `Above ${TOXICITY_RISK_NG_ML} ng/mL (> ${Math.round(TOXICITY_RISK_NG_ML * VITAMIN_D_NMOL_PER_NG_ML)} nmol/L): potential hypercalcemia & toxicity risk — seek medical evaluation.`,
        doseTitle: 'Supplement Dosage (IU ↔ µg)',
        doseUnitLabel: 'Input Unit',
        doseInputLabel: 'Vitamin D Supplement Amount',
        doseHint:
          doseUnit === 'iu'
            ? `Valid range: ${MIN_DOSE_IU}–${MAX_DOSE_IU.toLocaleString()} IU · 1 µg = ${VITAMIN_D_IU_PER_UG} IU`
            : `Valid range: ${MIN_DOSE_UG}–${MAX_DOSE_UG} µg · 1 µg = ${VITAMIN_D_IU_PER_UG} IU`,
        doseFactorIu: `µg × ${VITAMIN_D_IU_PER_UG}`,
        doseFactorUg: `IU ÷ ${VITAMIN_D_IU_PER_UG}`,
        doseBenchmarksTitle: 'Common Daily Reference Benchmarks (Adults)',
        doseBenchmarks: [
          {
            label: 'Typical Daily RDA (Adults 19–70)',
            value: '600 IU (15 µg)',
          },
          {
            label: 'Adults > 70 Years (Common RDA)',
            value: '800 IU (20 µg)',
          },
          {
            label: 'General Tolerable Upper Limit (UL)',
            value: '4,000 IU (100 µg)/day',
          },
        ],
        doseSafetyNote:
          'Do not take doses above standard daily intake or near/above the tolerable upper limit without lab testing and medical guidance.',
        bands: {
          severe_deficiency: 'Severe Deficiency Risk (< 12 ng/mL)',
          deficiency: 'Deficiency (12 – < 20 ng/mL)',
          insufficiency: 'Insufficiency (20 – < 30 ng/mL)',
          sufficient: 'Sufficient (30 – 100 ng/mL)',
          excess: 'Elevated / Potential Excess (> 100 ng/mL)',
        } as Record<VitaminDBand, string>,
        refSectionTitle: 'Common 25(OH)D Classification Reference Table',
        refSectionSubtitle:
          'Cutoffs vary by guideline: e.g., NAM/IOM considers ≥ 20 ng/mL (50 nmol/L) adequate for most healthy individuals, while Endocrine Society 2011 & several clinical labs classify 20–29 ng/mL as insufficient and ≥ 30 ng/mL as sufficient. Always follow your lab report and clinician.',
        colCategory: 'Classification',
        colNgMl: 'ng/mL',
        colNmolL: 'nmol/L',
        colNote: 'Common Guideline Context',
        rowLabels: {
          severe_deficiency: 'Severe Deficiency Risk',
          deficiency: 'Deficiency',
          insufficiency: 'Insufficiency',
          sufficient: 'Sufficient / Typical Target',
          excess: 'Elevated / Excess Risk',
        } as Record<string, string>,
        rowNotes: {
          severe_deficiency:
            'Higher risk of osteomalacia / rickets across most guidelines',
          deficiency:
            'Below 20 ng/mL (50 nmol/L) adequacy cutoff used by NAM/IOM & clinical labs',
          insufficiency:
            'Considered adequate by IOM for general bone health, insufficient by Endocrine Society 2011',
          sufficient:
            'Widely used clinical laboratory sufficient range (optimal target varies)',
          excess:
            'Potential excess; > 150 ng/mL (374 nmol/L) carries hypercalcemia/toxicity risk',
        } as Record<string, string>,
        formulaSectionTitle: 'Conversion Formulas & Safety Caveats',
        caveats: [
          {
            title: '25(OH)D Blood Level Factor',
            desc: `Based on 25-hydroxyvitamin D molar mass (~400.64 g/mol): 1 ng/mL = ${VITAMIN_D_NMOL_PER_NG_ML} nmol/L. Example: 30 ng/mL × 2.496 = 74.88 nmol/L (≈ 74.9 nmol/L).`,
          },
          {
            title: 'Supplement Dosage Equivalence',
            desc: `For Vitamin D3 (cholecalciferol) and D2 (ergocalciferol): 1 µg (mcg) = ${VITAMIN_D_IU_PER_UG} IU. Example: 1,000 IU ÷ 40 = 25 µg; 400 IU = 10 µg.`,
          },
          {
            title: 'Why Guidelines Differ',
            desc: 'Major bodies (NAM/IOM, Endocrine Society 2011 vs 2024, Chinese & European societies) define deficiency/sufficiency cutoffs differently depending on bone-health vs clinical-patient populations.',
          },
          {
            title: 'Never Self-Dose High Amounts',
            desc: 'Vitamin D is fat-soluble and accumulates in the body. High-dose supplementation without physician monitoring can lead to hypercalcemia, kidney stones, or renal injury.',
          },
        ],
        reportTitle: 'DevToolBox Vitamin D Conversion Report',
        reportSerumTitle: '[Serum 25(OH)D]',
        reportDoseTitle: '[Supplement Dosage]',
        reportBandPrefix: 'Reference Band',
        reportDisclaimer:
          'Disclaimer: Classification standards vary by guideline. For reference only; cannot replace medical judgment. Do not self-dose high-dose vitamin D.',
        errors: {
          invalid_unit: 'Unsupported unit selected.',
          empty_value: 'Please enter a numeric value.',
          invalid_value: 'Please enter a valid number.',
          non_positive_value: 'Value must be greater than 0.',
          value_out_of_range: 'Input value is outside the supported range.',
        } as Record<VitaminDErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・基準はガイドラインにより異なります・自己判断での高用量摂取禁止',
        disclaimerBody:
          '25(OH)D の欠乏・不足・充足の判定基準はガイドライン（米国 IOM/NAM、内分泌学会、日本内分泌学会など）や検査施設により異なります。本ツールは単位換算と参考情報の提供のみを目的としており、医師の診断に代わるものではありません。この結果をもとに自己判断で高用量ビタミンDを摂取しないでください。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          sufficient_30: '30 ng/mL · 1000 IU',
          insufficient_20: '20 ng/mL · 400 IU',
          nmol_50: '50 nmol/L · 25 µg',
          deficient_12: '12 ng/mL · 4000 IU',
        } as Record<VitaminDPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        serumTitle: '血中 25(OH)D 濃度換算（ng/mL ↔ nmol/L）',
        serumUnitLabel: '入力単位',
        serumInputLabel: '25-ヒドロキシビタミンD [25(OH)D] 値',
        serumHint:
          serumUnit === 'ng_ml'
            ? `有効範囲: ${MIN_SERUM_NG_ML}–${MAX_SERUM_NG_ML} ng/mL · 1 ng/mL = ${VITAMIN_D_NMOL_PER_NG_ML} nmol/L`
            : `有効範囲: ${MIN_SERUM_NMOL_L}–${MAX_SERUM_NMOL_L} nmol/L · 1 ng/mL = ${VITAMIN_D_NMOL_PER_NG_ML} nmol/L`,
        roundedIntLabel: '整数丸め',
        serumFactorNg: `nmol/L ÷ ${VITAMIN_D_NMOL_PER_NG_ML}`,
        serumFactorNmol: `ng/mL × ${VITAMIN_D_NMOL_PER_NG_ML}`,
        spectrumTitle: '一般的な参考スケール (ng/mL)',
        toxicityWarn: `${TOXICITY_RISK_NG_ML} ng/mL 超（> ${Math.round(TOXICITY_RISK_NG_ML * VITAMIN_D_NMOL_PER_NG_ML)} nmol/L）：高カルシウム血症など過剰症リスクの領域です。医師にご相談ください。`,
        doseTitle: 'サプリメント用量換算（IU ↔ µg）',
        doseUnitLabel: '入力単位',
        doseInputLabel: 'ビタミンD 摂取・配合量',
        doseHint:
          doseUnit === 'iu'
            ? `有効範囲: ${MIN_DOSE_IU}–${MAX_DOSE_IU.toLocaleString()} IU · 1 µg = ${VITAMIN_D_IU_PER_UG} IU`
            : `有効範囲: ${MIN_DOSE_UG}–${MAX_DOSE_UG} µg · 1 µg = ${VITAMIN_D_IU_PER_UG} IU`,
        doseFactorIu: `µg × ${VITAMIN_D_IU_PER_UG}`,
        doseFactorUg: `IU ÷ ${VITAMIN_D_IU_PER_UG}`,
        doseBenchmarksTitle: '成人の一般的な1日目安量参考',
        doseBenchmarks: [
          { label: '成人の一般的な推奨目安例 (19–70歳)', value: '600 IU (15 µg)' },
          { label: '70歳超の一般的な推奨目安例', value: '800 IU (20 µg)' },
          { label: '一般的な耐容上限量 (UL)', value: '4,000 IU (100 µg)/日' },
        ],
        doseSafetyNote:
          '検査や医師の指導なしに通常目安を超える用量・耐容上限付近の高用量を自己摂取しないでください。',
        bands: {
          severe_deficiency: '重度欠乏リスク (< 12 ng/mL)',
          deficiency: '欠乏 (12 – < 20 ng/mL)',
          insufficiency: '不足 (20 – < 30 ng/mL)',
          sufficient: '充足目安 (30 – 100 ng/mL)',
          excess: '高値・過剰リスク (> 100 ng/mL)',
        } as Record<VitaminDBand, string>,
        refSectionTitle: '25(OH)D 一般的な分類参考表',
        refSectionSubtitle:
          'ガイドラインにより区分が異なります（例：IOM/NAM は 20 ng/mL (50 nmol/L) 以上で多くの方に十分とする一方、内分泌学会 2011 や多くの臨床検査では 20–29 ng/mL を不足、30 ng/mL 以上を充足とします）。検査表と主治医の判断を優先してください。',
        colCategory: '区分',
        colNgMl: 'ng/mL',
        colNmolL: 'nmol/L',
        colNote: 'ガイドライン上の位置づけ目安',
        rowLabels: {
          severe_deficiency: '重度欠乏リスク',
          deficiency: '欠乏',
          insufficiency: '不足',
          sufficient: '充足 / 一般目標域',
          excess: '高値・過剰リスク',
        } as Record<string, string>,
        rowNotes: {
          severe_deficiency: '多くの基準で骨軟化症・くる病リスクが高まる領域',
          deficiency: 'IOM や多くの臨床基準で 20 ng/mL (50 nmol/L) 未満は欠乏域',
          insufficiency:
            'IOM では一般健常者の充足域とみなされる一方、臨床指針では不足とされることが多い境界域',
          sufficient: '臨床検査で広く用いられる充足範囲（最適目標は個人差あり）',
          excess:
            '過剰域；150 ng/mL (374 nmol/L) 超は高カルシウム血症など毒性リスク',
        } as Record<string, string>,
        formulaSectionTitle: '換算式と安全上の注意点',
        caveats: [
          {
            title: '血中 25(OH)D 換算係数',
            desc: `25(OH)D の分子量（約 400.64 g/mol）に基づき 1 ng/mL = ${VITAMIN_D_NMOL_PER_NG_ML} nmol/L。例：30 ng/mL × 2.496 = 74.88 nmol/L（約 74.9 nmol/L）。`,
          },
          {
            title: 'サプリ用量 IU と µg の換算',
            desc: `ビタミン D3・D2 共通で 1 µg = ${VITAMIN_D_IU_PER_UG} IU。例：1,000 IU ÷ 40 = 25 µg、400 IU = 10 µg。`,
          },
          {
            title: 'ガイドラインによる基準の違い',
            desc: '各学会・国の指針や対象集団（健常者か骨粗鬆症治療中か等）によって欠乏・不足・充足のカットオフ値は異なります。',
          },
          {
            title: '高用量の自己判断摂取を避ける',
            desc: 'ビタミンDは脂溶性で体内に蓄積するため、医師の経過観察なしに高用量を摂取すると高カルシウム血症や腎障害を招く恐れがあります。',
          },
        ],
        reportTitle: 'DevToolBox ビタミンD単位換算レポート',
        reportSerumTitle: '[血中 25(OH)D]',
        reportDoseTitle: '[サプリメント用量]',
        reportBandPrefix: '参考区分',
        reportDisclaimer:
          '免責事項: 分類基準はガイドラインにより異なります。参考用であり医師の判断に代わるものではありません。自己判断での高用量摂取は避けてください。',
        errors: {
          invalid_unit: '未対応の単位です。',
          empty_value: '数値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: '入力値が許容範囲外です。',
        } as Record<VitaminDErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 分级标准各指南不一 · 切勿据此自行大剂量补充',
      disclaimerBody:
        '血清 25-羟维生素D [25(OH)D] 的缺乏、不足与充足界值在不同临床指南（如美国 IOM/NAM、内分泌学会及我国骨质疏松与维生素D共识）及检测实验室间存在差异。本工具仅用于单位换算与科普对照，不能替代医生判断，请勿依据换算或分级结果自行购买服用大剂量维生素D制剂。',
      presetsLabel: '快捷预设',
      presetNames: {
        sufficient_30: '30 ng/mL · 1000 IU',
        insufficient_20: '20 ng/mL · 400 IU',
        nmol_50: '50 nmol/L · 25 µg',
        deficient_12: '12 ng/mL · 4000 IU',
      } as Record<VitaminDPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      serumTitle: '血清 25(OH)D 浓度换算（ng/mL ↔ nmol/L）',
      serumUnitLabel: '输入单位',
      serumInputLabel: '25-羟维生素D [25(OH)D] 测定值',
      serumHint:
        serumUnit === 'ng_ml'
          ? `有效范围：${MIN_SERUM_NG_ML}–${MAX_SERUM_NG_ML} ng/mL · 1 ng/mL = ${VITAMIN_D_NMOL_PER_NG_ML} nmol/L`
          : `有效范围：${MIN_SERUM_NMOL_L}–${MAX_SERUM_NMOL_L} nmol/L · 1 ng/mL = ${VITAMIN_D_NMOL_PER_NG_ML} nmol/L`,
      roundedIntLabel: '整数约值',
      serumFactorNg: `nmol/L ÷ ${VITAMIN_D_NMOL_PER_NG_ML}`,
      serumFactorNmol: `ng/mL × ${VITAMIN_D_NMOL_PER_NG_ML}`,
      spectrumTitle: '常见参考刻度 (ng/mL)',
      toxicityWarn: `高于 ${TOXICITY_RISK_NG_ML} ng/mL（> ${Math.round(TOXICITY_RISK_NG_ML * VITAMIN_D_NMOL_PER_NG_ML)} nmol/L）：存在高钙血症及维生素D中毒潜在风险，请及时就医评估。`,
      doseTitle: '维生素D补充剂量换算（IU ↔ µg）',
      doseUnitLabel: '输入单位',
      doseInputLabel: '补充剂 / 制剂标示剂量',
      doseHint:
        doseUnit === 'iu'
          ? `有效范围：${MIN_DOSE_IU}–${MAX_DOSE_IU.toLocaleString()} IU · 1 µg = ${VITAMIN_D_IU_PER_UG} IU`
          : `有效范围：${MIN_DOSE_UG}–${MAX_DOSE_UG} µg · 1 µg = ${VITAMIN_D_IU_PER_UG} IU`,
      doseFactorIu: `µg × ${VITAMIN_D_IU_PER_UG}`,
      doseFactorUg: `IU ÷ ${VITAMIN_D_IU_PER_UG}`,
      doseBenchmarksTitle: '成人常见每日膳食参考剂量（科普对照）',
      doseBenchmarks: [
        { label: '常见成人每日推荐参考 (19–70岁)', value: '600 IU (15 µg)' },
        { label: '70岁以上常见推荐参考', value: '800 IU (20 µg)' },
        { label: '一般成人每日可耐受最高摄入量 (UL)', value: '4,000 IU (100 µg)/天' },
      ],
      doseSafetyNote:
        '切勿在未经抽血评估和医生指导下自行长期服用接近或超过可耐受上限（UL）的大剂量补充剂。',
      bands: {
        severe_deficiency: '严重缺乏风险 (< 12 ng/mL)',
        deficiency: '缺乏 (12 – < 20 ng/mL)',
        insufficiency: '不足 (20 – < 30 ng/mL)',
        sufficient: '充足参考区间 (30 – 100 ng/mL)',
        excess: '偏高 / 潜在过量风险 (> 100 ng/mL)',
      } as Record<VitaminDBand, string>,
      refSectionTitle: '25(OH)D 缺乏 / 不足 / 充足 常见分级对照表',
      refSectionSubtitle:
        '注意：分级标准各指南不一！例如美国医学科学院（IOM/NAM）通常以 ≥ 20 ng/mL（50 nmol/L）作为多数健康人群充足界值；而美国内分泌学会（2011）及国内多数检验科常把 20–29 ng/mL 归为“不足”、≥ 30 ng/mL（约 75 nmol/L）归为“充足”。请始终结合化验单与医生意见解读。',
      colCategory: '常见分级',
      colNgMl: 'ng/mL',
      colNmolL: 'nmol/L',
      colNote: '不同指南说明',
      rowLabels: {
        severe_deficiency: '严重缺乏风险',
        deficiency: '缺乏',
        insufficiency: '不足',
        sufficient: '充足 / 常见目标',
        excess: '偏高 / 过量警示',
      } as Record<string, string>,
      rowNotes: {
        severe_deficiency: '多数指南认为此区间软骨病 / 佝偻病风险明显升高',
        deficiency: '低于 20 ng/mL（50 nmol/L）常见缺乏界值',
        insufficiency:
          'IOM 认为对多数健康成人已可满足骨骼需要；内分泌学会 2011 及多数临床检验科归为“不足”',
        sufficient: '临床化验单最常见的充足参考范围（具体目标因人群而异）',
        excess: '高于常规上限；> 150 ng/mL（374 nmol/L）存在明显中毒与高钙血症风险',
      } as Record<string, string>,
      formulaSectionTitle: '换算公式与安全提醒',
      caveats: [
        {
          title: '25(OH)D 浓度换算系数',
          desc: `25-羟维生素D 分子量约 400.64 g/mol，换算关系为 1 ng/mL = ${VITAMIN_D_NMOL_PER_NG_ML} nmol/L。例如：30 ng/mL × 2.496 = 74.88 nmol/L（≈ 74.9 nmol/L）。`,
        },
        {
          title: '补充剂量 IU 与 µg 换算',
          desc: `维生素 D3（胆钙化醇）与 D2（麦角钙化醇）通用效价关系为 1 µg = ${VITAMIN_D_IU_PER_UG} IU。例如：1000 IU = 25 µg，400 IU = 10 µg。`,
        },
        {
          title: '分级标准因指南而异',
          desc: '不同国家、学术组织（IOM/NAM、内分泌学会 2011/2024、中国营养学会与骨质疏松指南）及检测方法对界值定义不完全一致，不能仅凭单一数值下结论。',
        },
        {
          title: '严禁自行大剂量补充',
          desc: '维生素D属于脂溶性维生素，过量可在体内蓄积。未经医生评估与血钙/血 25(OH)D 监测而自行大剂量补充，可能引起高钙血症、肾结石或肾功能损伤。',
        },
      ],
      reportTitle: 'DevToolBox 维生素D单位换算报告',
      reportSerumTitle: '[血清 25(OH)D 浓度]',
      reportDoseTitle: '[补充剂量换算]',
      reportBandPrefix: '参考分级',
      reportDisclaimer:
        '免责声明：分级标准各指南不一，结果仅供参考，不能替代医生判断，切勿据此自行大剂量补充维生素D。',
      errors: {
        invalid_unit: '不支持的单位选项。',
        empty_value: '请输入数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '输入数值必须大于 0。',
        value_out_of_range: '输入数值超出支持的有效范围。',
      } as Record<VitaminDErrorCode, string>,
    }
  }, [language, serumUnit, doseUnit])

  const handleSerumUnitSwitch = (nextUnit: SerumVitaminDUnit) => {
    if (nextUnit === serumUnit) return
    const trimmed = serumValue.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertSerumVitaminD(parsed, serumUnit, nextUnit)
      setSerumValue(
        nextUnit === 'nmol_l'
          ? String(Math.round(converted * 10) / 10)
          : String(Math.round(converted * 100) / 100)
      )
    }
    setSerumUnit(nextUnit)
  }

  const handleDoseUnitSwitch = (nextUnit: DoseVitaminDUnit) => {
    if (nextUnit === doseUnit) return
    const trimmed = doseValue.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertVitaminDDose(parsed, doseUnit, nextUnit)
      setDoseValue(
        nextUnit === 'iu'
          ? String(Math.round(converted * 10) / 10)
          : String(Math.round(converted * 100) / 100)
      )
    }
    setDoseUnit(nextUnit)
  }

  const applyPreset = (preset: VitaminDPreset) => {
    setSerumUnit(preset.serumUnit)
    setSerumValue(preset.serumValue)
    setDoseUnit(preset.doseUnit)
    setDoseValue(preset.doseValue)
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
  }

  const gaugePct = useMemo(() => {
    if (!serumData) return 0
    return Math.max(
      1,
      Math.min(99, (serumData.rawNgMl / SERUM_SPECTRUM_MAX_NG_ML) * 100)
    )
  }, [serumData])

  const reportText = useMemo(() => {
    if (!serumData && !doseData) return ''
    const lines = [ui.reportTitle, '------------------------------']
    if (serumData) {
      lines.push(ui.reportSerumTitle)
      lines.push(`ng/mL:  ${serumData.ngMl.toFixed(2)} ng/mL`)
      lines.push(
        `nmol/L: ${serumData.nmolL.toFixed(1)} nmol/L (~${serumData.nmolLRoundedInt} nmol/L)`
      )
      lines.push(`${ui.reportBandPrefix}: ${ui.bands[serumData.band]}`)
    }
    if (doseData) {
      if (serumData) lines.push('')
      lines.push(ui.reportDoseTitle)
      lines.push(`IU: ${doseData.iu} IU`)
      lines.push(`µg: ${doseData.ug} µg`)
    }
    lines.push('------------------------------')
    lines.push(ui.reportDisclaimer)
    return lines.join('\n')
  }, [serumData, doseData, ui])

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

        {/* Main Two-Column Grid: Serum 25(OH)D + Supplement Dosage */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Card 1: Serum 25(OH)D */}
          <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sun className="w-5 h-5 text-brand-500" />
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {ui.serumTitle}
                </h2>
              </div>
              {serumData && (
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${BAND_BADGE_COLORS[serumData.band]}`}
                >
                  {ui.bands[serumData.band]}
                </span>
              )}
            </div>

            {/* Unit Selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.serumUnitLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {SERUM_UNIT_OPTIONS.map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSerumUnitSwitch(opt.id)}
                    className={`px-3 py-2 rounded-lg text-sm font-medium font-mono border transition-colors ${
                      serumUnit === opt.id
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/40 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Serum Input */}
            <div className="space-y-1.5">
              <label
                htmlFor="vitamin-d-serum-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.serumInputLabel}
              </label>
              <div className="relative">
                <input
                  id="vitamin-d-serum-input"
                  type="number"
                  inputMode="decimal"
                  step={serumUnit === 'ng_ml' ? '0.1' : '0.1'}
                  value={serumValue}
                  onChange={e => setSerumValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {SERUM_UNIT_OPTIONS.find(u => u.id === serumUnit)?.label}
                </span>
              </div>
              <p className="text-xs text-gray-400">{ui.serumHint}</p>
            </div>

            {serumError ? (
              <div className="flex items-center gap-2 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{ui.errors[serumError]}</span>
              </div>
            ) : serumData ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div
                    className={`rounded-xl border p-4 ${
                      serumUnit === 'ng_ml'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      ng/mL
                    </div>
                    <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {serumData.ngMl.toFixed(2)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.serumFactorNg}
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border p-4 ${
                      serumUnit === 'nmol_l'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      nmol/L
                    </div>
                    <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {serumData.nmolL.toFixed(1)}
                    </div>
                    <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {ui.roundedIntLabel}:{' '}
                      <span className="font-mono font-semibold text-gray-700 dark:text-gray-200">
                        {serumData.nmolLRoundedInt}
                      </span>{' '}
                      · <span className="font-mono">{ui.serumFactorNmol}</span>
                    </div>
                  </div>
                </div>

                {serumData.aboveToxicityThreshold && (
                  <div className="flex items-start gap-2 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 text-xs text-rose-800 dark:text-rose-200">
                    <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                    <span>{ui.toxicityWarn}</span>
                  </div>
                )}

                {/* Spectrum Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span>{ui.spectrumTitle}</span>
                    <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                      {serumData.ngMl.toFixed(2)} ng/mL ({serumData.nmolL.toFixed(1)} nmol/L)
                    </span>
                  </div>
                  <div className="relative pt-2.5 pb-4">
                    <div className="h-3 w-full rounded-full overflow-hidden flex border border-gray-200 dark:border-gray-700">
                      {SERUM_SPECTRUM_SEGMENTS.map(seg => (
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
                      {SERUM_SPECTRUM_TICKS.map((tick, idx) => (
                        <span
                          key={tick.label}
                          style={
                            idx === 0
                              ? { left: '0%' }
                              : idx === SERUM_SPECTRUM_TICKS.length - 1
                                ? { right: '0%' }
                                : { left: `${tick.pct}%` }
                          }
                          className={`absolute ${
                            idx > 0 && idx < SERUM_SPECTRUM_TICKS.length - 1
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
            ) : null}
          </section>

          {/* Card 2: Supplement Dosage (IU <-> µg) */}
          <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-5">
            <div className="flex items-center gap-2">
              <Pill className="w-5 h-5 text-brand-500" />
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.doseTitle}
              </h2>
            </div>

            {/* Dose Unit Selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.doseUnitLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {DOSE_UNIT_OPTIONS.map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleDoseUnitSwitch(opt.id)}
                    className={`px-3 py-2 rounded-lg text-sm font-medium font-mono border transition-colors ${
                      doseUnit === opt.id
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/40 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Dose Input */}
            <div className="space-y-1.5">
              <label
                htmlFor="vitamin-d-dose-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.doseInputLabel}
              </label>
              <div className="relative">
                <input
                  id="vitamin-d-dose-input"
                  type="number"
                  inputMode="decimal"
                  step={doseUnit === 'iu' ? '10' : '0.5'}
                  value={doseValue}
                  onChange={e => setDoseValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {doseUnit === 'iu' ? 'IU' : 'µg'}
                </span>
              </div>
              <p className="text-xs text-gray-400">{ui.doseHint}</p>
            </div>

            {doseError ? (
              <div className="flex items-center gap-2 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{ui.errors[doseError]}</span>
              </div>
            ) : doseData ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div
                  className={`rounded-xl border p-4 ${
                    doseUnit === 'iu'
                      ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                      : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                  }`}
                >
                  <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                    IU
                  </div>
                  <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                    {doseData.iu}
                  </div>
                  <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                    {ui.doseFactorIu}
                  </div>
                </div>

                <div
                  className={`rounded-xl border p-4 ${
                    doseUnit === 'ug'
                      ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                      : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                  }`}
                >
                  <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                    µg (mcg)
                  </div>
                  <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                    {doseData.ug}
                  </div>
                  <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                    {ui.doseFactorUg}
                  </div>
                </div>
              </div>
            ) : null}

            {/* Daily Reference Benchmarks */}
            <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-4 space-y-2.5">
              <div className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                {ui.doseBenchmarksTitle}
              </div>
              <div className="divide-y divide-gray-200/70 dark:divide-gray-700/60 text-xs">
                {ui.doseBenchmarks.map(item => (
                  <div
                    key={item.label}
                    className="py-1.5 flex items-center justify-between gap-2"
                  >
                    <span className="text-gray-600 dark:text-gray-400">
                      {item.label}
                    </span>
                    <span className="font-mono font-semibold text-gray-900 dark:text-gray-100 whitespace-nowrap">
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
              <p className="text-[11px] leading-relaxed text-amber-700 dark:text-amber-300">
                {ui.doseSafetyNote}
              </p>
            </div>
          </section>
        </div>

        {/* Common Classification Reference Table */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-4">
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

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                  <th className="py-2 pr-4 font-medium">{ui.colCategory}</th>
                  <th className="py-2 pr-4 font-medium">{ui.colNgMl}</th>
                  <th className="py-2 pr-4 font-medium">{ui.colNmolL}</th>
                  <th className="py-2 font-medium">{ui.colNote}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                {VITAMIN_D_REFERENCE_RANGES.map(row => (
                  <tr key={row.id}>
                    <td className="py-2.5 pr-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${BAND_BADGE_COLORS[row.band]}`}
                      >
                        {ui.rowLabels[row.id]}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                      {row.ngMlRange}
                    </td>
                    <td className="py-2.5 pr-4 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                      {row.nmolLRange}
                    </td>
                    <td className="py-2.5 text-xs text-gray-600 dark:text-gray-400">
                      {ui.rowNotes[row.id]}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Conversion Formulas & Safety Caveats */}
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
