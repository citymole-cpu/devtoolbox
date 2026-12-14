import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  MAX_SODIUM_MEQ_L,
  MAX_SODIUM_MG_DL,
  MAX_SODIUM_MMOL_L,
  MIN_SODIUM_MEQ_L,
  MIN_SODIUM_MG_DL,
  MIN_SODIUM_MMOL_L,
  SODIUM_MEQ_PER_MMOL,
  SODIUM_MG_DL_PER_MMOL,
  SODIUM_MILD_HIGH_MAX_MMOL,
  SODIUM_MODERATE_HIGH_MAX_MMOL,
  SODIUM_MODERATE_LOW_MAX_MMOL,
  SODIUM_NORMAL_HIGH_MMOL,
  SODIUM_NORMAL_LOW_MMOL,
  SODIUM_REFERENCE_RANGES,
  SODIUM_SEVERE_LOW_MAX_MMOL,
  convertSodium,
  parseAndCalculateSodium,
  type SodiumBand,
  type SodiumErrorCode,
  type SodiumUnit,
} from '../../lib/sodiumConverter'
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Calculator,
  Droplets,
  Info,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react'

interface SodiumPreset {
  id:
    | 'normal_140mmol'
    | 'low_126mmol'
    | 'mild_low_133mmol'
    | 'high_154mmol'
    | 'normal_322mg'
  unit: SodiumUnit
  value: string
}

const PRESETS: readonly SodiumPreset[] = [
  { id: 'normal_140mmol', unit: 'mmol_l', value: '140' },
  { id: 'low_126mmol', unit: 'mmol_l', value: '126' },
  { id: 'mild_low_133mmol', unit: 'mmol_l', value: '133' },
  { id: 'high_154mmol', unit: 'mmol_l', value: '154' },
  { id: 'normal_322mg', unit: 'mg_dl', value: '322' },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<SodiumBand, string> = {
  severe_low:
    'bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-900/40 dark:text-indigo-300 dark:border-indigo-800',
  moderate_low:
    'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/40 dark:text-blue-300 dark:border-blue-800',
  mild_low:
    'bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-900/40 dark:text-sky-300 dark:border-sky-800',
  normal:
    'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800',
  mild_high:
    'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800',
  moderate_high:
    'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/40 dark:text-orange-300 dark:border-orange-800',
  severe_high:
    'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/40 dark:text-rose-300 dark:border-rose-800',
}

interface SpectrumSegment {
  band: SodiumBand
  min: number
  max: number
  startPct: number
  widthPct: number
  color: string
  title: string
}

const SPECTRUM_MAX_DISPLAY = 180

const SPECTRUM_SEGMENTS: readonly SpectrumSegment[] = [
  {
    band: 'severe_low',
    min: MIN_SODIUM_MMOL_L,
    max: SODIUM_SEVERE_LOW_MAX_MMOL,
    startPct: 0,
    widthPct: 12,
    color: 'bg-indigo-500',
    title: '< 120',
  },
  {
    band: 'moderate_low',
    min: SODIUM_SEVERE_LOW_MAX_MMOL,
    max: SODIUM_MODERATE_LOW_MAX_MMOL,
    startPct: 12,
    widthPct: 12,
    color: 'bg-blue-500',
    title: '120 – 129',
  },
  {
    band: 'mild_low',
    min: SODIUM_MODERATE_LOW_MAX_MMOL,
    max: SODIUM_NORMAL_LOW_MMOL,
    startPct: 24,
    widthPct: 12,
    color: 'bg-sky-400',
    title: '130 – 135',
  },
  {
    band: 'normal',
    min: SODIUM_NORMAL_LOW_MMOL,
    max: SODIUM_NORMAL_HIGH_MMOL,
    startPct: 36,
    widthPct: 28,
    color: 'bg-emerald-500',
    title: '136 – 145',
  },
  {
    band: 'mild_high',
    min: SODIUM_NORMAL_HIGH_MMOL,
    max: SODIUM_MILD_HIGH_MAX_MMOL,
    startPct: 64,
    widthPct: 12,
    color: 'bg-amber-400',
    title: '146 – 149',
  },
  {
    band: 'moderate_high',
    min: SODIUM_MILD_HIGH_MAX_MMOL,
    max: SODIUM_MODERATE_HIGH_MAX_MMOL,
    startPct: 76,
    widthPct: 12,
    color: 'bg-orange-500',
    title: '150 – 159',
  },
  {
    band: 'severe_high',
    min: SODIUM_MODERATE_HIGH_MAX_MMOL,
    max: SPECTRUM_MAX_DISPLAY,
    startPct: 88,
    widthPct: 12,
    color: 'bg-rose-600',
    title: '≥ 160',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '80' },
  { pct: 12, label: '120' },
  { pct: 24, label: '130' },
  { pct: 36, label: '136' },
  { pct: 64, label: '145' },
  { pct: 76, label: '150' },
  { pct: 88, label: '160' },
  { pct: 100, label: '180+' },
]

function computeGaugePct(mmolL: number): number {
  for (const seg of SPECTRUM_SEGMENTS) {
    if (mmolL <= seg.max + 1e-9 || seg.band === 'severe_high') {
      const span = seg.max - seg.min
      const ratio = span > 0 ? Math.max(0, Math.min(1, (mmolL - seg.min) / span)) : 0
      const pct = seg.startPct + ratio * seg.widthPct
      return Math.max(1, Math.min(99, pct))
    }
  }
  return 99
}

const SODIUM_UNIT_OPTIONS: readonly { id: SodiumUnit; label: string }[] = [
  { id: 'mmol_l', label: 'mmol/L' },
  { id: 'meq_l', label: 'mEq/L' },
  { id: 'mg_dl', label: 'mg/dL' },
]

export default function SodiumConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<SodiumUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateSodium({ value, unit }),
    [value, unit]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Cannot Replace Medical Judgment · Correction Rate Safety Notice',
        disclaimerBody:
          'Adult serum sodium reference intervals vary across laboratories (typically 136–145 mmol/L; some labs use 135–145 or 137–147 mmol/L). Correction rate for abnormal sodium (hyponatremia or hypernatremia) MUST be guided by a physician—NEVER attempt rapid self-supplementation with sodium or aggressive water restriction, as overly fast shifts can cause osmotic demyelination syndrome (ODS) or cerebral edema.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          normal_140mmol: '140 mmol/L (Normal)',
          low_126mmol: '126 mmol/L (Moderate Low)',
          mild_low_133mmol: '133 mmol/L (Mild Low)',
          high_154mmol: '154 mmol/L (Moderate High)',
          normal_322mg: '322 mg/dL (mg/dL Input)',
        } as Record<SodiumPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle: 'Serum Sodium Converter (mmol/L ↔ mEq/L ↔ mg/dL)',
        unitLabel: 'Sodium Input Unit',
        inputLabel: 'Serum Sodium Value',
        inputHint:
          unit === 'mmol_l'
            ? `Valid range: ${MIN_SODIUM_MMOL_L}–${MAX_SODIUM_MMOL_L} mmol/L · 1 mmol/L = ${SODIUM_MEQ_PER_MMOL} mEq/L ≈ 2.30 mg/dL`
            : unit === 'meq_l'
              ? `Valid range: ${MIN_SODIUM_MEQ_L}–${MAX_SODIUM_MEQ_L} mEq/L · 1 mEq/L = 1 mmol/L ≈ 2.30 mg/dL`
              : `Valid range: ${MIN_SODIUM_MG_DL}–${MAX_SODIUM_MG_DL} mg/dL · 1 mg/dL ≈ 0.4348 mmol/L (÷ 2.30)`,
        resultsTitle: 'Converted Values & Reference Tier',
        factorLabels: {
          mmol_l: '1 mmol/L = 1 mEq/L (Na⁺)',
          meq_l: `mmol/L × ${SODIUM_MEQ_PER_MMOL} (monovalent)`,
          mg_dl: 'mmol/L × 2.30',
        },
        spectrumTitle: 'Reference Scale (mmol/L, piecewise)',
        criticalWarningTitle: 'Markedly Abnormal Sodium · Urgent Medical Evaluation Needed',
        criticalWarningBody:
          'Moderate-to-severe hyponatremia (< 130 mmol/L) or hypernatremia (≥ 150 mmol/L) can cause confusion, lethargy, seizures, or coma. Seek prompt medical evaluation.',
        correctionWarningTitle: 'Physician-Guided Correction Rate Only',
        correctionWarningBody:
          'Never rapidly correct sodium on your own by taking concentrated salt/electrolyte loads or restricting fluids. Overly rapid correction risks osmotic demyelination syndrome (hyponatremia) or cerebral edema (hypernatremia).',
        bands: {
          severe_low: 'Severe Low Range (< 120 mmol/L)',
          moderate_low: 'Moderate Low Range (120–129 mmol/L)',
          mild_low: 'Mild Low Range (130–135 mmol/L)',
          normal: 'Within Typical Adult Reference (136–145 mmol/L)',
          mild_high: 'Mild Elevation Range (146–149 mmol/L)',
          moderate_high: 'Moderate Elevation Range (150–159 mmol/L)',
          severe_high: 'Severe / Critical High Range (≥ 160 mmol/L)',
        } as Record<SodiumBand, string>,
        refSectionTitle: 'Common Adult Serum Sodium Reference Intervals & Tiers',
        refSectionSubtitle:
          'Reference intervals vary across laboratories and analyzers (commonly 136–145 mmol/L; some labs use 135–145 or 137–147 mmol/L). Always compare against your lab report and consult a physician.',
        tableTitle: 'Adult Serum Sodium Reference & Tier Table',
        colCategory: 'Tier / Category',
        colMmol: 'mmol/L',
        colMeq: 'mEq/L',
        colMgDl: 'mg/dL',
        colNote: 'Clinical Context (Reference Only)',
        rowLabels: {
          severe_low: 'Severe Low Range',
          moderate_low: 'Moderate Low Range',
          mild_low: 'Mild Low Range',
          normal: 'Typical Adult Reference',
          mild_high: 'Mild Elevation Range',
          moderate_high: 'Moderate Elevation Range',
          severe_high: 'Severe High Range',
        } as Record<SodiumBand, string>,
        rowNotes: {
          severe_low:
            'Markedly below normal; high risk of cerebral edema, seizures, or coma—urgent inpatient care and strictly controlled correction rate required.',
          moderate_low:
            'Moderately low serum sodium; prompt medical evaluation needed to determine cause (SIADH, diuretics, volume status) and safe correction rate.',
          mild_low:
            'Mildly below 136 mmol/L (some labs set lower limit at 135 mmol/L); do not self-restrict water or rapidly take salt—consult a doctor.',
          normal:
            'Typical adult serum sodium reference interval (some labs use 135–145 or 137–147 mmol/L).',
          mild_high:
            'Mildly elevated; often related to free water deficit or dehydration—evaluate hydration status with a physician.',
          moderate_high:
            'Moderately elevated serum sodium; significant hypertonicity risk—seek prompt medical assessment and controlled fluid management.',
          severe_high:
            'Severe hypernatremia / critical range; immediate medical care required—avoid overly rapid lowering to prevent cerebral edema.',
        } as Record<SodiumBand, string>,
        formulaSectionTitle: 'Conversion Basis & Clinical Caveats',
        caveats: [
          {
            title: 'Monovalent Ion & Conversion Factor',
            desc: 'Sodium (Na⁺) has an atomic weight of ~22.99 g/mol and valence +1. Therefore 1 mmol/L = 1 mEq/L, and standard clinical conversion uses 1 mmol/L ≈ 2.30 mg/dL (exact 22.99 / 10 ≈ 2.299; 1 mg/dL ≈ 0.4348 mmol/L).',
          },
          {
            title: 'Strict Correction Rate Warning',
            desc: 'The speed of sodium correction must be directed by a physician. Overly rapid correction of hyponatremia can trigger osmotic demyelination syndrome (ODS), while overly rapid lowering of hypernatremia risks cerebral edema. Never self-supplement sodium or restrict water rapidly.',
          },
          {
            title: 'Hyperglycemia & Pseudohyponatremia',
            desc: 'Marked hyperglycemia draws water into the bloodstream and lowers measured serum Na⁺ (dilutional hyponatremia). Severe hyperlipidemia or hyperproteinemia can also cause falsely low readings on indirect ion-selective electrode assays.',
          },
          {
            title: 'Laboratory Reference Differences',
            desc: 'Hospital reference intervals vary slightly (e.g., 136–145, 135–145, or 137–147 mmol/L). This tool is for unit conversion and reference only and cannot replace a clinician’s diagnosis.',
          },
        ],
        reportTitle: 'DevToolBox Serum Sodium Conversion Report',
        reportResultPrefix: 'Converted Serum Sodium',
        reportBandPrefix: 'Reference Tier',
        reportFactorLine:
          'Conversion basis: Na⁺ monovalent, 1 mmol/L = 1 mEq/L ≈ 2.30 mg/dL',
        reportDisclaimer:
          'Disclaimer: Lab reference intervals vary. Sodium correction rate must be guided by a physician; never self-supplement sodium or restrict water rapidly. For reference only; cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported sodium unit.',
          empty_value: 'Please enter a serum sodium value.',
          invalid_value: 'Please enter a valid numeric sodium value.',
          non_positive_value: 'Sodium value must be greater than 0.',
          value_out_of_range: `Sodium must be between ${MIN_SODIUM_MMOL_L}–${MAX_SODIUM_MMOL_L} mmol/L (${MIN_SODIUM_MEQ_L}–${MAX_SODIUM_MEQ_L} mEq/L / ${MIN_SODIUM_MG_DL}–${MAX_SODIUM_MG_DL} mg/dL).`,
        } as Record<SodiumErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の診断に代わるものではありません・補正速度の厳守に注意',
        disclaimerBody:
          '成人の血清ナトリウム基準範囲は検査機関により異なります（一般的に 136–145 mmol/L、施設により 135–145 や 137–147 mmol/L など）。低ナトリウム・高ナトリウム血症の補正速度は必ず医師の指導のもとで管理する必要があり、自己判断での急速な塩分補給や過度な水分制限は浸透圧性脱髄症候群（ODS）や脳浮腫の危険があるため厳禁です。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          normal_140mmol: '140 mmol/L（正常例）',
          low_126mmol: '126 mmol/L（中等度低値）',
          mild_low_133mmol: '133 mmol/L（軽度低値）',
          high_154mmol: '154 mmol/L（中等度高値）',
          normal_322mg: '322 mg/dL（mg/dL 入力例）',
        } as Record<SodiumPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle: '血清ナトリウム 単位換算（mmol/L ↔ mEq/L ↔ mg/dL）',
        unitLabel: 'ナトリウム入力単位',
        inputLabel: '血清ナトリウム測定値',
        inputHint:
          unit === 'mmol_l'
            ? `有効範囲: ${MIN_SODIUM_MMOL_L}–${MAX_SODIUM_MMOL_L} mmol/L · 1 mmol/L = ${SODIUM_MEQ_PER_MMOL} mEq/L ≈ 2.30 mg/dL`
            : unit === 'meq_l'
              ? `有効範囲: ${MIN_SODIUM_MEQ_L}–${MAX_SODIUM_MEQ_L} mEq/L · 1 mEq/L = 1 mmol/L ≈ 2.30 mg/dL`
              : `有効範囲: ${MIN_SODIUM_MG_DL}–${MAX_SODIUM_MG_DL} mg/dL · 1 mg/dL ≈ 0.4348 mmol/L (÷ 2.30)`,
        resultsTitle: '換算結果と参考区分',
        factorLabels: {
          mmol_l: '1 mmol/L = 1 mEq/L (Na⁺)',
          meq_l: `mmol/L × ${SODIUM_MEQ_PER_MMOL}（1価イオン）`,
          mg_dl: 'mmol/L × 2.30',
        },
        spectrumTitle: '参考スケール (mmol/L・区間分割)',
        criticalWarningTitle: '著明なナトリウム異常・速やかな受診が必要',
        criticalWarningBody:
          '中等度〜重度の低ナトリウム（< 130 mmol/L）または高ナトリウム（≥ 150 mmol/L）は意識障害・痙攣などを来す恐れがあります。速やかに医療機関を受診してください。',
        correctionWarningTitle: '補正速度は医師の管理が必要（自己判断での急激な補正は厳禁）',
        correctionWarningBody:
          '自己判断で急速に塩分を摂取したり水分を厳しく制限したりしないでください。急速な補正は浸透圧性脱髄症候群（低Na補正時）や脳浮腫（高Na補正時）を引き起こす恐れがあります。',
        bands: {
          severe_low: '重度低値域（< 120 mmol/L）',
          moderate_low: '中等度低値域（120–129 mmol/L）',
          mild_low: '軽度低値域（130–135 mmol/L）',
          normal: '一般的な成人参考範囲内（136–145 mmol/L）',
          mild_high: '軽度高値域（146–149 mmol/L）',
          moderate_high: '中等度高値域（150–159 mmol/L）',
          severe_high: '重度・パニック値域（≥ 160 mmol/L）',
        } as Record<SodiumBand, string>,
        refSectionTitle: '成人 血清ナトリウムの一般的な参考範囲と区分',
        refSectionSubtitle:
          '基準範囲は検査機関や測定法により異なります（一般に 136–145 mmol/L、施設により 135–145 や 137–147 mmol/L）。必ず検査表の基準値をご確認の上、医師にご相談ください。',
        tableTitle: '成人 血清ナトリウム 参考範囲・区分対照表',
        colCategory: '参考区分',
        colMmol: 'mmol/L',
        colMeq: 'mEq/L',
        colMgDl: 'mg/dL',
        colNote: '補足説明（参考用）',
        rowLabels: {
          severe_low: '重度低値域',
          moderate_low: '中等度低値域',
          mild_low: '軽度低値域',
          normal: '成人 一般参考範囲',
          mild_high: '軽度高値域',
          moderate_high: '中等度高値域',
          severe_high: '重度高値域',
        } as Record<SodiumBand, string>,
        rowNotes: {
          severe_low:
            '著明な低値です。脳浮腫や痙攣のリスクが高く、緊急の医療機関受診と厳密な補正速度管理が必要です。',
          moderate_low:
            '中等度の低値です。原因（SIADH、利尿薬、体液量など）と安全な補正方針について早めの医師評価が必要です。',
          mild_low:
            '一般的な下限 136 mmol/L をやや下回ります（下限 135 の施設もあり）。自己判断で飲水制限や塩分過剰摂取をせず医師にご相談ください。',
          normal:
            '一般的な成人参考範囲の目安です（施設により 135–145 や 137–147 mmol/L の場合もあります）。',
          mild_high:
            '軽度の上昇です。自由水欠乏や脱水などが関与することがあり、医師に水分管理を確認してください。',
          moderate_high:
            '中等度の上昇です。高浸透圧による神経症状リスクがあるため速やかな受診と緩徐な補正が必要です。',
          severe_high:
            '著明な高値（パニック値域）です。直ちに緊急受診が必要で、脳浮腫予防のため急速な低下を避ける管理が重要です。',
        } as Record<SodiumBand, string>,
        formulaSectionTitle: '換算口径と臨床上の注意点',
        caveats: [
          {
            title: '1価イオン・標準換算係数',
            desc: 'ナトリウム（Na⁺）の原子量は約 22.99 g/mol、価数 +1 のため 1 mmol/L = 1 mEq/L となり、臨床標準の換算係数として 1 mmol/L ≈ 2.30 mg/dL（厳密値 22.99 / 10 ≈ 2.299、逆算 1 mg/dL ≈ 0.4348 mmol/L）を用います。',
          },
          {
            title: '補正速度に関する重要な注意',
            desc: '血中ナトリウム異常の補正速度は必ず医師の指導に従ってください。低ナトリウムを急速に上げると浸透圧性脱髄症候群（ODS）、高ナトリウムを急速に下げると脳浮腫を起こす危険があります。自己判断での急速補塩・飲水制限は避けてください。',
          },
          {
            title: '高血糖による希釈性低下と偽性低値',
            desc: '著明な高血糖では浸透圧移動により見かけの血清 Na⁺ が低下します。また高度高脂血症や高蛋白血症では間接電極法で偽性低ナトリウム血症となることがあります。',
          },
          {
            title: '検査機関間の基準差',
            desc: '検査施設により基準範囲は若干異なります（例: 136–145、135–145、137–147 mmol/L）。本ツールは単位換算の参考用であり、医師の診断に代わるものではありません。',
          },
        ],
        reportTitle: 'DevToolBox 血清ナトリウム単位換算レポート',
        reportResultPrefix: '換算結果（血清ナトリウム）',
        reportBandPrefix: '参考区分',
        reportFactorLine:
          '換算口径: Na⁺ 1価イオン, 1 mmol/L = 1 mEq/L ≈ 2.30 mg/dL',
        reportDisclaimer:
          '免責事項: 基準範囲は検査機関により異なります。血中ナトリウムの補正速度は医師の指導が必要であり、自己判断で急速な補塩や飲水制限を行わないでください。参考用であり医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応のナトリウム単位です。',
          empty_value: '血清ナトリウム値を入力してください。',
          invalid_value: '有効なナトリウム数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_SODIUM_MMOL_L}–${MAX_SODIUM_MMOL_L} mmol/L（${MIN_SODIUM_MEQ_L}–${MAX_SODIUM_MEQ_L} mEq/L / ${MIN_SODIUM_MG_DL}–${MAX_SODIUM_MG_DL} mg/dL）です。`,
        } as Record<SodiumErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 血钠纠正速度须遵医嘱、严禁自行快速补钠或限水',
      disclaimerBody:
        '成人血清钠常见参考区间约为 136–145 mmol/L（参考区间因实验室仪器与方法学而异，如部分医院为 135–145 或 WS/T 404.3 的 137–147 mmol/L）。血钠异常（低钠或高钠）的纠正速度必须由医生严格评估与指导，切勿自行快速口服高盐/补钠或剧烈限水，以免诱发渗透性脱髓鞘综合征（ODS）或脑水肿等严重并发症。',
      presetsLabel: '快捷预设',
      presetNames: {
        normal_140mmol: '140 mmol/L（常见正常）',
        low_126mmol: '126 mmol/L（中度偏低）',
        mild_low_133mmol: '133 mmol/L（轻度偏低）',
        high_154mmol: '154 mmol/L（中度偏高）',
        normal_322mg: '322 mg/dL（mg/dL 示例）',
      } as Record<SodiumPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '血清钠单位三向换算（mmol/L ↔ mEq/L ↔ mg/dL）',
      unitLabel: '血钠输入单位',
      inputLabel: '血清钠实测值',
      inputHint:
        unit === 'mmol_l'
          ? `有效范围：${MIN_SODIUM_MMOL_L}–${MAX_SODIUM_MMOL_L} mmol/L · 1 mmol/L = ${SODIUM_MEQ_PER_MMOL} mEq/L ≈ 2.30 mg/dL`
          : unit === 'meq_l'
            ? `有效范围：${MIN_SODIUM_MEQ_L}–${MAX_SODIUM_MEQ_L} mEq/L · 1 mEq/L = 1 mmol/L ≈ 2.30 mg/dL`
            : `有效范围：${MIN_SODIUM_MG_DL}–${MAX_SODIUM_MG_DL} mg/dL · 1 mg/dL ≈ 0.4348 mmol/L（÷ 2.30）`,
      resultsTitle: '换算结果与参考区间定位',
      factorLabels: {
        mmol_l: '1 mmol/L = 1 mEq/L（一价 Na⁺）',
        meq_l: `mmol/L × ${SODIUM_MEQ_PER_MMOL}（一价离子）`,
        mg_dl: 'mmol/L × 2.30',
      },
      spectrumTitle: '实测值参考刻度 (mmol/L·分段刻度)',
      criticalWarningTitle: '血钠明显异常 · 请尽快就医评估神经系统与体液状态',
      criticalWarningBody:
        '中重度低钠（< 130 mmol/L）或高钠（≥ 150 mmol/L）可能引起乏力、嗜睡、意识模糊、抽搐甚至昏迷。请务必尽快就医并在医生监护下处理。',
      correctionWarningTitle: '纠正速度须医生指导 · 切勿自行快速补钠或限水',
      correctionWarningBody:
        '慢性低钠纠钠过快可能引发渗透性脱髓鞘综合征（ODS），高钠降钠过快则有脑水肿风险。切勿自行大量吃盐、服用浓钠溶液或盲目严格限水，应由医生制定安全的纠正速度。',
      bands: {
        severe_low: '重度偏低参考区间（< 120 mmol/L）',
        moderate_low: '中度偏低参考区间（120–129 mmol/L）',
        mild_low: '轻度偏低参考区间（130–135 mmol/L）',
        normal: '成人常见正常参考区间（136–145 mmol/L）',
        mild_high: '轻度偏高参考区间（146–149 mmol/L）',
        moderate_high: '中度偏高参考区间（150–159 mmol/L）',
        severe_high: '重度偏高 / 危急值风险区间（≥ 160 mmol/L）',
      } as Record<SodiumBand, string>,
      refSectionTitle: '成人血清钠常见参考区间分级与对照表',
      refSectionSubtitle:
        '参考区间因实验室仪器与检测方法而异（常见约 136–145 mmol/L，部分医院为 135–145 mmol/L 或 WS/T 404.3 的 137–147 mmol/L）。请以化验单所附参考区间为准，并由医生结合临床综合判断。',
      tableTitle: '成人血清钠常见参考分级对照表',
      colCategory: '参考分级',
      colMmol: 'mmol/L',
      colMeq: 'mEq/L',
      colMgDl: 'mg/dL',
      colNote: '临床提示（仅供参考）',
      rowLabels: {
        severe_low: '重度偏低区间',
        moderate_low: '中度偏低区间',
        mild_low: '轻度偏低区间',
        normal: '成人常见正常区间',
        mild_high: '轻度偏高区间',
        moderate_high: '中度偏高区间',
        severe_high: '重度偏高区间',
      } as Record<SodiumBand, string>,
      rowNotes: {
        severe_low:
          '显著低于正常下限，存在脑水肿、抽搐或意识障碍风险，须立即就医并在严格监护下控制升钠速度。',
        moderate_low:
          '中度低钠，应及时就医排查抗利尿激素异常、利尿剂或容量失衡等原因，并遵医嘱安全纠正。',
        mild_low:
          '轻度低于 136 mmol/L（部分实验室下限为 135 mmol/L），切勿自行盲目限水或大量补盐，建议咨询医生。',
        normal:
          '成人常见血清钠参考范围（部分实验室采用 135–145 或 137–147 mmol/L）。',
        mild_high:
          '轻度高于常规上限，常见于饮水不足或轻度脱水，建议在医生指导下评估补液与基础病因。',
        moderate_high:
          '中度高钠，存在明显高渗状态与神经系统风险，须尽快就医并控制降钠速度。',
        severe_high:
          '重度高钠危急风险区间，须立即急诊就医，严禁快速降钠以防诱发脑水肿。',
      } as Record<SodiumBand, string>,
      formulaSectionTitle: '换算口径与临床注意事项',
      caveats: [
        {
          title: '一价离子精确换算口径（Na⁺）',
          desc: '钠原子量约 22.99 g/mol、价态 +1（Na⁺），故 1 mmol/L = 1 mEq/L；临床标准换算系数取 1 mmol/L ≈ 2.30 mg/dL（理论值 22.99 / 10 ≈ 2.299，反向 1 mg/dL ≈ 0.4348 mmol/L）。',
        },
        {
          title: '纠正速度须医生指导，切勿自行快速补钠或限水',
          desc: '血钠异常的治疗关键在于“控制纠正速度”。慢性低钠若自行快速补钠或过度限水，可诱发致命的渗透性脱髓鞘综合征（ODS）；高钠降得过快则可能引起脑水肿，必须全程由医生指导。',
        },
        {
          title: '高血糖稀释效应与假性低钠',
          desc: '显著高血糖会将细胞内水分吸收入血管导致血钠稀释性降低；此外严重高脂血症或高球蛋白血症在间接离子选择电极法下也可出现假性低钠血症，须由医生结合渗透压与血糖校正评估。',
        },
        {
          title: '参考区间因实验室而异',
          desc: '不同医院与检测系统的成人参考区间略有差异（如 136–145、135–145 或 137–147 mmol/L）。本工具仅作单位换算与科普参考，不能替代医生诊断。',
        },
      ],
      reportTitle: 'DevToolBox 血清钠单位换算报告',
      reportResultPrefix: '血清钠换算结果',
      reportBandPrefix: '参考区间定位',
      reportFactorLine:
        '换算口径：钠为一价离子，1 mmol/L = 1 mEq/L ≈ 2.30 mg/dL',
      reportDisclaimer:
        '免责声明：参考区间因实验室而异，仅供参考，不能替代医生判断；血钠异常的纠正速度须由医生指导，不可自行快速补钠或限水。',
      errors: {
        invalid_unit: '不支持的血钠单位。',
        empty_value: '请输入血清钠数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '血钠数值必须大于 0。',
        value_out_of_range: `请输入有效血钠范围：${MIN_SODIUM_MMOL_L}–${MAX_SODIUM_MMOL_L} mmol/L（${MIN_SODIUM_MEQ_L}–${MAX_SODIUM_MEQ_L} mEq/L / ${MIN_SODIUM_MG_DL}–${MAX_SODIUM_MG_DL} mg/dL）。`,
      } as Record<SodiumErrorCode, string>,
    }
  }, [language, unit])

  const handleUnitSwitch = (nextUnit: SodiumUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertSodium(parsed, unit, nextUnit)
      setValue(converted.toFixed(2))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: SodiumPreset) => {
    setUnit(preset.unit)
    setValue(preset.value)
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
  }

  const gaugePct = useMemo(() => {
    if (!data) return 0
    return computeGaugePct(data.rawMmolL)
  }, [data])

  const reportText = useMemo(() => {
    if (!data) return ''
    return [
      ui.reportTitle,
      '------------------------------',
      `${ui.reportResultPrefix}:`,
      `  mmol/L: ${data.mmolL.toFixed(2)} mmol/L`,
      `  mEq/L:  ${data.meqL.toFixed(2)} mEq/L`,
      `  mg/dL:  ${data.mgDl.toFixed(2)} mg/dL`,
      `${ui.reportBandPrefix}: ${ui.bands[data.band]}`,
      ui.reportFactorLine,
      '------------------------------',
      ui.reportDisclaimer,
    ].join('\n')
  }, [data, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Prominent Medical Disclaimer Banner */}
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

            {/* Sodium Unit Selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.unitLabel}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {SODIUM_UNIT_OPTIONS.map(opt => (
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

            {/* Sodium Value Input */}
            <div className="space-y-1.5">
              <label
                htmlFor="sodium-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="sodium-value-input"
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {SODIUM_UNIT_OPTIONS.find(u => u.id === unit)?.label}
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
                    className={`rounded-xl border p-3.5 ${
                      unit === 'mmol_l'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      mmol/L
                    </div>
                    <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.mmolL.toFixed(2)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.mmol_l}
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border p-3.5 ${
                      unit === 'meq_l'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      mEq/L
                    </div>
                    <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.meqL.toFixed(2)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.meq_l}
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border p-3.5 ${
                      unit === 'mg_dl'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      mg/dL
                    </div>
                    <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.mgDl.toFixed(2)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.mg_dl}
                    </div>
                  </div>
                </div>

                {/* Spectrum Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span>{ui.spectrumTitle}</span>
                    <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                      {data.mmolL.toFixed(2)} mmol/L ({data.mgDl.toFixed(2)} mg/dL)
                    </span>
                  </div>
                  <div className="relative pt-2.5 pb-4">
                    <div className="h-3 w-full rounded-full overflow-hidden flex border border-gray-200 dark:border-gray-700">
                      {SPECTRUM_SEGMENTS.map(seg => (
                        <div
                          key={seg.band}
                          style={{ width: `${seg.widthPct}%` }}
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
                      {SPECTRUM_TICKS.map((tick, idx) => (
                        <span
                          key={tick.label}
                          style={
                            idx === 0
                              ? { left: '0%' }
                              : idx === SPECTRUM_TICKS.length - 1
                                ? { right: '0%' }
                                : { left: `${tick.pct}%` }
                          }
                          className={`absolute ${
                            idx > 0 && idx < SPECTRUM_TICKS.length - 1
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

                {/* Contextual Clinical Alerts */}
                {data.isCriticalRisk && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/35 p-3 text-xs text-rose-800 dark:text-rose-200">
                    <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <div className="font-semibold">{ui.criticalWarningTitle}</div>
                      <p className="leading-relaxed">{ui.criticalWarningBody}</p>
                    </div>
                  </div>
                )}

                {data.isAbnormal && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/25 p-3 text-xs text-amber-800 dark:text-amber-200">
                    <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <div className="font-semibold">{ui.correctionWarningTitle}</div>
                      <p className="leading-relaxed">{ui.correctionWarningBody}</p>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-gray-200 dark:border-gray-800 p-8 text-center text-sm text-gray-400">
                {error ? ui.errors[error] : '—'}
              </div>
            )}
          </section>
        </div>

        {/* Reference Intervals Table */}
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

          <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-4 space-y-3">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {ui.tableTitle}
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                    <th className="py-2 pr-3 font-medium">{ui.colCategory}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colMmol}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colMeq}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colMgDl}</th>
                    <th className="py-2 font-medium">{ui.colNote}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                  {SODIUM_REFERENCE_RANGES.map(row => {
                    const activeBand = data?.band
                    return (
                      <tr
                        key={row.id}
                        className={
                          activeBand === row.band
                            ? 'bg-brand-50/40 dark:bg-brand-950/20'
                            : undefined
                        }
                      >
                        <td className="py-2.5 pr-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${BAND_BADGE_COLORS[row.band]}`}
                          >
                            {ui.rowLabels[row.band]}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                          {row.mmolLRange}
                        </td>
                        <td className="py-2.5 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                          {row.meqLRange}
                        </td>
                        <td className="py-2.5 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                          {row.mgDlRange}
                        </td>
                        <td className="py-2.5 text-xs text-gray-600 dark:text-gray-400">
                          {ui.rowNotes[row.band]}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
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
