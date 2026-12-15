import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  MAX_PHOSPHATE_MG_DL,
  MAX_PHOSPHATE_MMOL_L,
  MIN_PHOSPHATE_MG_DL,
  MIN_PHOSPHATE_MMOL_L,
  PHOSPHATE_MG_DL_PER_MMOL,
  PHOSPHATE_MILD_HIGH_MAX_MG_DL,
  PHOSPHATE_MMOL_PER_MG_DL,
  PHOSPHATE_MODERATE_LOW_MAX_MG_DL,
  PHOSPHATE_NORMAL_HIGH_MG_DL,
  PHOSPHATE_NORMAL_LOW_MG_DL,
  PHOSPHATE_REFERENCE_RANGES,
  PHOSPHATE_SEVERE_LOW_MAX_MG_DL,
  PHOSPHORUS_ATOMIC_WEIGHT,
  convertPhosphate,
  parseAndCalculatePhosphate,
  type PhosphateBand,
  type PhosphateErrorCode,
  type PhosphateUnit,
} from '../../lib/phosphateConverter'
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

interface PhosphatePreset {
  id:
    | 'normal_350mg'
    | 'normal_113mmol'
    | 'mild_low_220mg'
    | 'severe_low_080mg'
    | 'mild_high_520mg'
  unit: PhosphateUnit
  value: string
}

const PRESETS: readonly PhosphatePreset[] = [
  { id: 'normal_350mg', unit: 'mg_dl', value: '3.50' },
  { id: 'normal_113mmol', unit: 'mmol_l', value: '1.13' },
  { id: 'mild_low_220mg', unit: 'mg_dl', value: '2.20' },
  { id: 'severe_low_080mg', unit: 'mg_dl', value: '0.80' },
  { id: 'mild_high_520mg', unit: 'mg_dl', value: '5.20' },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<PhosphateBand, string> = {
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
  severe_high:
    'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/40 dark:text-rose-300 dark:border-rose-800',
}

interface SpectrumSegment {
  band: PhosphateBand
  min: number
  max: number
  startPct: number
  widthPct: number
  color: string
  title: string
}

const SPECTRUM_MAX_DISPLAY_MG_DL = 8.0

const SPECTRUM_SEGMENTS: readonly SpectrumSegment[] = [
  {
    band: 'severe_low',
    min: MIN_PHOSPHATE_MG_DL,
    max: PHOSPHATE_SEVERE_LOW_MAX_MG_DL,
    startPct: 0,
    widthPct: 14,
    color: 'bg-indigo-500',
    title: '< 1.00 mg/dL',
  },
  {
    band: 'moderate_low',
    min: PHOSPHATE_SEVERE_LOW_MAX_MG_DL,
    max: PHOSPHATE_MODERATE_LOW_MAX_MG_DL,
    startPct: 14,
    widthPct: 14,
    color: 'bg-blue-500',
    title: '1.00 – 1.99 mg/dL',
  },
  {
    band: 'mild_low',
    min: PHOSPHATE_MODERATE_LOW_MAX_MG_DL,
    max: PHOSPHATE_NORMAL_LOW_MG_DL,
    startPct: 28,
    widthPct: 12,
    color: 'bg-sky-400',
    title: '2.00 – 2.49 mg/dL',
  },
  {
    band: 'normal',
    min: PHOSPHATE_NORMAL_LOW_MG_DL,
    max: PHOSPHATE_NORMAL_HIGH_MG_DL,
    startPct: 40,
    widthPct: 28,
    color: 'bg-emerald-500',
    title: '2.50 – 4.50 mg/dL',
  },
  {
    band: 'mild_high',
    min: PHOSPHATE_NORMAL_HIGH_MG_DL,
    max: PHOSPHATE_MILD_HIGH_MAX_MG_DL,
    startPct: 68,
    widthPct: 16,
    color: 'bg-amber-400',
    title: '4.51 – 5.99 mg/dL',
  },
  {
    band: 'severe_high',
    min: PHOSPHATE_MILD_HIGH_MAX_MG_DL,
    max: SPECTRUM_MAX_DISPLAY_MG_DL,
    startPct: 84,
    widthPct: 16,
    color: 'bg-rose-600',
    title: '≥ 6.00 mg/dL',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '0.10' },
  { pct: 14, label: '1.00' },
  { pct: 28, label: '2.00' },
  { pct: 40, label: '2.50' },
  { pct: 68, label: '4.50' },
  { pct: 84, label: '6.00' },
  { pct: 100, label: '8.00+' },
]

function computeGaugePct(mgDl: number): number {
  for (const seg of SPECTRUM_SEGMENTS) {
    if (mgDl <= seg.max + 1e-9 || seg.band === 'severe_high') {
      const span = seg.max - seg.min
      const ratio =
        span > 0 ? Math.max(0, Math.min(1, (mgDl - seg.min) / span)) : 0
      const pct = seg.startPct + ratio * seg.widthPct
      return Math.max(1, Math.min(99, pct))
    }
  }
  return 99
}

const PHOSPHATE_UNIT_OPTIONS: readonly { id: PhosphateUnit; label: string }[] =
  [
    { id: 'mg_dl', label: 'mg/dL' },
    { id: 'mmol_l', label: 'mmol/L' },
  ]

export default function PhosphateConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<PhosphateUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculatePhosphate({ value, unit }),
    [value, unit]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Cannot Replace Medical Judgment · Lab Ranges Vary',
        disclaimerBody:
          'Adult serum inorganic phosphorus (measured as elemental phosphorus, P) reference intervals vary across laboratories and analyzers (typically ~2.5–4.5 mg/dL, or 0.81–1.45 mmol/L; children and adolescents physiologically have higher ranges). This tool omits mEq/L because phosphate valence varies with blood pH. Results are for unit conversion only and cannot replace a physician’s clinical assessment.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          normal_350mg: '3.50 mg/dL (Normal)',
          normal_113mmol: '1.13 mmol/L (Normal)',
          mild_low_220mg: '2.20 mg/dL (Mild Low)',
          severe_low_080mg: '0.80 mg/dL (Severe Low)',
          mild_high_520mg: '5.20 mg/dL (Elevated)',
        } as Record<PhosphatePreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle:
          'Serum Inorganic Phosphate Converter (mg/dL ↔ mmol/L, as Elemental P)',
        unitLabel: 'Phosphate Input Unit (Elemental Phosphorus Basis)',
        noMeqNote:
          'Note: mEq/L is intentionally omitted because serum phosphate exists as a pH-dependent buffer (H₂PO₄⁻ / HPO₄²⁻), so its effective valence changes with blood pH.',
        inputLabel: 'Serum Inorganic Phosphorus (P) Value',
        inputHint:
          unit === 'mg_dl'
            ? `Valid range: ${MIN_PHOSPHATE_MG_DL.toFixed(2)}–${MAX_PHOSPHATE_MG_DL.toFixed(2)} mg/dL · 1 mg/dL ≈ ${PHOSPHATE_MMOL_PER_MG_DL.toFixed(3)} mmol/L (as P)`
            : `Valid range: ${MIN_PHOSPHATE_MMOL_L.toFixed(2)}–${MAX_PHOSPHATE_MMOL_L.toFixed(2)} mmol/L · 1 mmol/L = ${PHOSPHATE_MG_DL_PER_MMOL} mg/dL (as P)`,
        resultsTitle: 'Converted Values & Reference Tier',
        factorLabels: {
          mg_dl: `mmol/L × ${PHOSPHATE_MG_DL_PER_MMOL} (as P)`,
          mmol_l: `1 mg/dL ≈ ${PHOSPHATE_MMOL_PER_MG_DL.toFixed(3)} mmol/L (as P)`,
        },
        spectrumTitle: 'Reference Scale (mg/dL, piecewise)',
        criticalWarningTitle: 'Markedly Abnormal Phosphate Alert',
        criticalWarningBody:
          'Severe hypophosphatemia (< 1.00 mg/dL / < 0.32 mmol/L) risks respiratory muscle weakness, rhabdomyolysis, hemolysis, and cardiac dysfunction; severe hyperphosphatemia (≥ 6.00 mg/dL / ≥ 1.94 mmol/L) risks acute hypocalcemia and tissue calcification. Seek prompt medical evaluation.',
        abnormalNoteTitle: 'Clinical Context Reminder',
        abnormalNoteBody:
          'Reference intervals vary by laboratory and age. Abnormal serum phosphate should be interpreted by a physician alongside renal function (eGFR), serum calcium, PTH, vitamin D, acid-base status, and fasting/postprandial timing.',
        bands: {
          severe_low: 'Severe Low Range (< 1.00 mg/dL)',
          moderate_low: 'Moderate Low Range (1.00–1.99 mg/dL)',
          mild_low: 'Mild Low Range (2.00–2.49 mg/dL)',
          normal: 'Within Typical Adult Reference (2.50–4.50 mg/dL)',
          mild_high: 'Mild–Moderate Elevation (4.51–5.99 mg/dL)',
          severe_high: 'Severe Elevation Range (≥ 6.00 mg/dL)',
        } as Record<PhosphateBand, string>,
        refSectionTitle: 'Common Adult Serum Phosphate Reference Intervals & Tiers',
        refSectionSubtitle:
          'Measured as elemental phosphorus (P). Reference limits differ across labs (commonly ~2.5–4.5 mg/dL or 0.81–1.45 mmol/L; pediatric/adolescent intervals are substantially higher). Always verify against your lab report.',
        tableTitle: 'Adult Serum Inorganic Phosphorus Reference & Tier Table',
        colCategory: 'Tier / Category',
        colMgDl: 'mg/dL',
        colMmol: 'mmol/L',
        colNote: 'Clinical Context (Reference Only)',
        rowLabels: {
          severe_low: 'Severe Low Range',
          moderate_low: 'Moderate Low Range',
          mild_low: 'Mild Low Range',
          normal: 'Typical Adult Reference',
          mild_high: 'Mild–Moderate Elevation',
          severe_high: 'Severe Elevation Range',
        } as Record<PhosphateBand, string>,
        rowNotes: {
          severe_low:
            'Markedly below normal; associated with acute muscle weakness, respiratory failure, rhabdomyolysis, hemolysis, and arrhythmia risk. Urgent evaluation needed.',
          moderate_low:
            'Moderate hypophosphatemia range; seen in refeeding syndrome, DKA recovery, alcohol withdrawal, severe vitamin D deficiency, or renal phosphate wasting.',
          mild_low:
            'Mildly below typical adult range; may reflect postprandial insulin shift, respiratory alkalosis, mild malabsorption, or hyperparathyroidism.',
          normal:
            'Typical fasting adult reference interval (~2.5–4.5 mg/dL or 0.81–1.45 mmol/L; exact cutoffs vary by lab).',
          mild_high:
            'Elevated range; frequently associated with reduced kidney function (CKD), high dietary/supplement load, hypoparathyroidism, or hemolyzed sample artifact.',
          severe_high:
            'Markedly elevated; seen in advanced kidney failure, tumor lysis syndrome, or acute phosphate load—risk of acute hypocalcemia and ectopic calcification.',
        } as Record<PhosphateBand, string>,
        formulaSectionTitle: 'Conversion Basis & Clinical Caveats',
        caveats: [
          {
            title: 'Elemental Phosphorus (P) Conversion Basis',
            desc: `Clinical labs report serum inorganic phosphate as elemental phosphorus (P = ${PHOSPHORUS_ATOMIC_WEIGHT} g/mol). Thus 1 mmol/L = ${PHOSPHATE_MG_DL_PER_MMOL} mg/dL, and 1 mg/dL = 10/${PHOSPHORUS_ATOMIC_WEIGHT} ≈ ${PHOSPHATE_MMOL_PER_MG_DL.toFixed(3)} mmol/L (2.5–4.5 mg/dL ≈ 0.81–1.45 mmol/L).`,
          },
          {
            title: 'Why mEq/L Is Not Provided (pH-Dependent Valence)',
            desc: 'Inorganic phosphate circulates as a pH-sensitive buffer pair: monovalent H₂PO₄⁻ (valence 1) and divalent HPO₄²⁻ (valence 2). At pH 7.40 the ratio is ~1:4 (mean valence ~1.8), shifting whenever acid-base balance changes, so no fixed mEq/L factor exists.',
          },
          {
            title: 'Fasting, Diurnal & Age Variations',
            desc: 'Serum phosphate shows a clear circadian rhythm (lowest in late morning, higher overnight) and drops transiently after carbohydrate meals due to insulin-driven cellular uptake. Children and adolescents have much higher physiological levels than adults.',
          },
          {
            title: 'Lab Variations & Sample Artifacts',
            desc: 'Reference intervals differ slightly by assay (e.g., 2.5–4.5 vs. 2.7–4.5 mg/dL). In vitro hemolysis, prolonged tourniquet use, or paraproteinemia/lipemia can artifactually elevate measured phosphate.',
          },
        ],
        reportTitle: 'DevToolBox Serum Inorganic Phosphate Conversion Report',
        reportResultPrefix: 'Converted Serum Phosphate (as Elemental P)',
        reportBandPrefix: 'Reference Tier',
        reportBasisLine: `Conversion Basis: Elemental P = ${PHOSPHORUS_ATOMIC_WEIGHT} g/mol, 1 mg/dL ≈ ${PHOSPHATE_MMOL_PER_MG_DL.toFixed(3)} mmol/L (mEq/L omitted: valence varies with pH)`,
        reportDisclaimer:
          'Disclaimer: Reference intervals vary by laboratory. For reference only; cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported phosphate unit.',
          empty_value: 'Please enter a serum phosphate value.',
          invalid_value: 'Please enter a valid numeric phosphate value.',
          non_positive_value: 'Phosphate value must be greater than 0.',
          value_out_of_range: `Phosphate must be between ${MIN_PHOSPHATE_MG_DL.toFixed(2)}–${MAX_PHOSPHATE_MG_DL.toFixed(2)} mg/dL (${MIN_PHOSPHATE_MMOL_L.toFixed(2)}–${MAX_PHOSPHATE_MMOL_L.toFixed(2)} mmol/L).`,
        } as Record<PhosphateErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の診断に代わるものではありません・基準範囲は検査機関により異なります',
        disclaimerBody:
          '成人の血清無機リン（リン元素 P 換算）基準範囲は検査機関や測定法により異なります（一般的に約 2.5–4.5 mg/dL、0.81–1.45 mmol/L；小児・成長期は成人より高値です）。リン酸塩は血液の pH により価数が変化するため mEq/L は設けていません。換算結果は参考用であり、医師の判断に代わるものではありません。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          normal_350mg: '3.50 mg/dL（正常例）',
          normal_113mmol: '1.13 mmol/L（正常例）',
          mild_low_220mg: '2.20 mg/dL（軽度低値）',
          severe_low_080mg: '0.80 mg/dL（高度低値）',
          mild_high_520mg: '5.20 mg/dL（高値例）',
        } as Record<PhosphatePreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle:
          '血清無機リン 単位換算（mg/dL ↔ mmol/L・リン元素 P 基準）',
        unitLabel: '血清リン入力単位（リン元素 P 換算）',
        noMeqNote:
          '注記: 血清リン酸塩は H₂PO₄⁻（1価）と HPO₄²⁻（2価）の緩衝平衡にあり、血液の pH によって実効価数が変動するため、mEq/L への固定換算は行いません。',
        inputLabel: '血清無機リン（P）実測値',
        inputHint:
          unit === 'mg_dl'
            ? `有効範囲: ${MIN_PHOSPHATE_MG_DL.toFixed(2)}–${MAX_PHOSPHATE_MG_DL.toFixed(2)} mg/dL · 1 mg/dL ≈ ${PHOSPHATE_MMOL_PER_MG_DL.toFixed(3)} mmol/L（P 換算）`
            : `有効範囲: ${MIN_PHOSPHATE_MMOL_L.toFixed(2)}–${MAX_PHOSPHATE_MMOL_L.toFixed(2)} mmol/L · 1 mmol/L = ${PHOSPHATE_MG_DL_PER_MMOL} mg/dL（P 換算）`,
        resultsTitle: '換算結果と参考区分',
        factorLabels: {
          mg_dl: `mmol/L × ${PHOSPHATE_MG_DL_PER_MMOL} (P 換算)`,
          mmol_l: `1 mg/dL ≈ ${PHOSPHATE_MMOL_PER_MG_DL.toFixed(3)} mmol/L (P 換算)`,
        },
        spectrumTitle: '参考スケール (mg/dL・区間分割)',
        criticalWarningTitle: '著明な異常値に関する注意',
        criticalWarningBody:
          '重度の低リン域（< 1.00 mg/dL / < 0.32 mmol/L）では呼吸筋力低下・横紋筋融解・溶血などのリスクがあり、重度の高リン域（≥ 6.00 mg/dL / ≥ 1.94 mmol/L）では低カルシウム血症や異所性石灰化のリスクがあります。速やかに医師の評価を受けてください。',
        abnormalNoteTitle: '評価上の注意点',
        abnormalNoteBody:
          '基準範囲は検査機関や年齢により異なります。腎機能（eGFR）、血清カルシウム、PTH、ビタミンD、酸塩基平衡、採血時刻（空腹時・食後）とあわせて医師が総合的に判断します。',
        bands: {
          severe_low: '重度低リン域（< 1.00 mg/dL）',
          moderate_low: '中等度低リン域（1.00–1.99 mg/dL）',
          mild_low: '軽度低リン域（2.00–2.49 mg/dL）',
          normal: '一般的な成人参考範囲内（2.50–4.50 mg/dL）',
          mild_high: '軽〜中等度高リン域（4.51–5.99 mg/dL）',
          severe_high: '高度高リン域（≥ 6.00 mg/dL）',
        } as Record<PhosphateBand, string>,
        refSectionTitle: '成人 血清無機リンの一般的な参考範囲と区分',
        refSectionSubtitle:
          'リン元素（P）換算での目安です（一般に約 2.5–4.5 mg/dL、0.81–1.45 mmol/L）。施設や年齢（小児は高値）により異なるため、必ず検査報告書の基準値をご確認ください。',
        tableTitle: '成人 血清無機リン 参考範囲・区分対照表',
        colCategory: '参考区分',
        colMgDl: 'mg/dL',
        colMmol: 'mmol/L',
        colNote: '補足説明（参考用）',
        rowLabels: {
          severe_low: '重度低値域',
          moderate_low: '中等度低値域',
          mild_low: '軽度低値域',
          normal: '成人 一般参考範囲',
          mild_high: '軽〜中等度高値域',
          severe_high: '重度高値域',
        } as Record<PhosphateBand, string>,
        rowNotes: {
          severe_low:
            '著明な低値です。呼吸筋低下、横紋筋融解、溶血、心機能障害のリスクがあり速やかな受診・評価が必要です。',
          moderate_low:
            '中等度の低リン域です。リフィーディング症候群、DKA 治療後、アルコール離脱、ビタミンD欠乏、腎性リン喪失などでみられます。',
          mild_low:
            '軽度の低値域です。食後のインスリンによる細胞内移動、呼吸性アルカローシス、軽度の吸収不良や副甲状腺機能亢進症などの影響が考えられます。',
          normal:
            '成人空腹時の一般的な参考範囲の目安（約 2.50–4.50 mg/dL / 0.81–1.45 mmol/L、検査機関により多少前後します）。',
          mild_high:
            '上昇域です。腎機能低下（CKD）、リン摂取・製剤過多、副甲状腺機能低下症、採血時の溶血アーチファクトなどでみられます。',
          severe_high:
            '著明な高値です。高度腎不全や腫瘍崩壊症候群などでみられ、急性低カルシウム血症や異所性石灰化リスクに注意が必要です。',
        } as Record<PhosphateBand, string>,
        formulaSectionTitle: '換算係数口径と臨床上の注意点',
        caveats: [
          {
            title: 'リン元素（P）ベースの換算口径',
            desc: `検査値はリン元素（P 原子量 ${PHOSPHORUS_ATOMIC_WEIGHT} g/mol）として表記されます。1 mmol/L = ${PHOSPHATE_MG_DL_PER_MMOL} mg/dL、1 mg/dL = 10/${PHOSPHORUS_ATOMIC_WEIGHT} ≈ ${PHOSPHATE_MMOL_PER_MG_DL.toFixed(3)} mmol/L です（2.5–4.5 mg/dL ≈ 0.81–1.45 mmol/L）。`,
          },
          {
            title: 'mEq/L を設けない理由（pH 依存の価数変化）',
            desc: '血中無機リン酸は 1価の H₂PO₄⁻ と 2価の HPO₄²⁻ の平衡混合物で、pH 7.40 では約 1:4（平均価数 約 1.8）ですが、アシドーシスやアルカローシスで割合が変化するため固定の mEq/L 換算係数が定まりません。',
          },
          {
            title: '日内変動・食事・年齢による違い',
            desc: '血清リンは午前中に低く夜間に高い日内変動があり、糖質摂取後はインスリン作用で一時的に低下します。また小児・思春期では骨成長に伴い成人より高い値が正常です。',
          },
          {
            title: '検査機関差と溶血等の影響',
            desc: '施設により上限・下限は多少異なります。また検体の溶血、長時間の駆血、高脂血症や異常蛋白血症などで見かけ上高値となることがあります。',
          },
        ],
        reportTitle: 'DevToolBox 血清無機リン単位換算レポート',
        reportResultPrefix: '換算結果（血清無機リン・P換算）',
        reportBandPrefix: '参考区分',
        reportBasisLine: `換算係数口径: リン元素 P = ${PHOSPHORUS_ATOMIC_WEIGHT} g/mol、1 mg/dL ≈ ${PHOSPHATE_MMOL_PER_MG_DL.toFixed(3)} mmol/L（pH で価数が変わるため mEq/L 非対応）`,
        reportDisclaimer:
          '免責事項: 基準範囲は検査機関により異なります。参考用であり医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応の血リン単位です。',
          empty_value: '血清無機リン値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_PHOSPHATE_MG_DL.toFixed(2)}–${MAX_PHOSPHATE_MG_DL.toFixed(2)} mg/dL（${MIN_PHOSPHATE_MMOL_L.toFixed(2)}–${MAX_PHOSPHATE_MMOL_L.toFixed(2)} mmol/L）です。`,
        } as Record<PhosphateErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 参考区间因实验室而异',
      disclaimerBody:
        '成人血清无机磷（以元素磷 P 计）参考区间因医院实验室与检测方法而异（常见约为 2.5–4.5 mg/dL，即 0.81–1.45 mmol/L；儿童及青少年生理值高于成人）。由于磷酸盐在血液中的价态随 pH 变化而改变，本工具不提供 mEq/L 换算。结果仅供单位换算参考，不能替代医生诊断或治疗决策。',
      presetsLabel: '快捷预设',
      presetNames: {
        normal_350mg: '3.50 mg/dL（常见正常）',
        normal_113mmol: '1.13 mmol/L（常见正常）',
        mild_low_220mg: '2.20 mg/dL（轻度偏低）',
        severe_low_080mg: '0.80 mg/dL（重度偏低）',
        mild_high_520mg: '5.20 mg/dL（轻中度偏高）',
      } as Record<PhosphatePreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '血清无机磷双向换算（mg/dL ↔ mmol/L，以磷计）',
      unitLabel: '血磷输入单位（以元素磷 P 计）',
      noMeqNote:
        '口径说明：血清磷酸盐以 H₂PO₄⁻（一价）与 HPO₄²⁻（二价）缓冲对形式共存，价态随血液 pH 动态变化，不存在固定换算系数，因此不提供 mEq/L。',
      inputLabel: '血清无机磷实测值（以 P 计）',
      inputHint:
        unit === 'mg_dl'
          ? `有效范围：${MIN_PHOSPHATE_MG_DL.toFixed(2)}–${MAX_PHOSPHATE_MG_DL.toFixed(2)} mg/dL · 1 mg/dL ≈ ${PHOSPHATE_MMOL_PER_MG_DL.toFixed(3)} mmol/L（以磷计）`
          : `有效范围：${MIN_PHOSPHATE_MMOL_L.toFixed(2)}–${MAX_PHOSPHATE_MMOL_L.toFixed(2)} mmol/L · 1 mmol/L = ${PHOSPHATE_MG_DL_PER_MMOL} mg/dL（以磷计）`,
      resultsTitle: '换算结果与参考区间定位',
      factorLabels: {
        mg_dl: `mmol/L × ${PHOSPHATE_MG_DL_PER_MMOL}（以磷计）`,
        mmol_l: `1 mg/dL ≈ ${PHOSPHATE_MMOL_PER_MG_DL.toFixed(3)} mmol/L（以磷计）`,
      },
      spectrumTitle: '参考刻度 (mg/dL·分段刻度)',
      criticalWarningTitle: '显著异常血磷风险提示',
      criticalWarningBody:
        '重度低磷血症（< 1.00 mg/dL 或 < 0.32 mmol/L）可能伴发呼吸肌无力、横纹肌溶解、溶血及心功能受损；显著高磷血症（≥ 6.00 mg/dL 或 ≥ 1.94 mmol/L）可诱发急性低钙及异位钙化风险，请尽快就医由医生评估处理。',
      abnormalNoteTitle: '临床解读提示',
      abnormalNoteBody:
        '不同实验室及不同年龄段参考区间存在差异。血磷异常须由医生结合肾功能（eGFR）、血钙、甲状旁腺激素（PTH）、维生素 D、酸碱平衡及是否空腹采血综合判断。',
      bands: {
        severe_low: '重度偏低参考区间（< 1.00 mg/dL）',
        moderate_low: '中度偏低参考区间（1.00–1.99 mg/dL）',
        mild_low: '轻度偏低参考区间（2.00–2.49 mg/dL）',
        normal: '成人常见正常参考区间（2.50–4.50 mg/dL）',
        mild_high: '轻中度偏高参考区间（4.51–5.99 mg/dL）',
        severe_high: '重度偏高参考区间（≥ 6.00 mg/dL）',
      } as Record<PhosphateBand, string>,
      refSectionTitle: '成人血清无机磷常见参考区间分级与对照表',
      refSectionSubtitle:
        '按元素磷（P）计：成人常见参考区间约为 2.5–4.5 mg/dL（0.81–1.45 mmol/L），儿童与青少年生理参考范围明显更高。参考区间因实验室而异，请以化验单为准并咨询医生。',
      tableTitle: '成人血清无机磷常见参考分级对照表（以磷计）',
      colCategory: '参考分级',
      colMgDl: 'mg/dL',
      colMmol: 'mmol/L',
      colNote: '临床提示（仅供参考）',
      rowLabels: {
        severe_low: '重度偏低区间',
        moderate_low: '中度偏低区间',
        mild_low: '轻度偏低区间',
        normal: '成人常见正常区间',
        mild_high: '轻中度偏高区间',
        severe_high: '重度偏高区间',
      } as Record<PhosphateBand, string>,
      rowNotes: {
        severe_low:
          '显著低于常规下限，存在呼吸肌麻痹/无力、横纹肌溶解、溶血与心律失常风险，须尽快就医急诊评估。',
        moderate_low:
          '中度低磷区间，常见于再喂养综合征、糖尿病酮症酸中毒（DKA）纠治期、酒精戒断、严重维生素 D 缺乏或肾性失磷。',
        mild_low:
          '轻度偏低，可受餐后糖负荷胰岛素内移、呼吸性碱中毒、轻度吸收不良或甲状旁腺功能亢进等影响。',
        normal:
          '成人空腹常见参考区间（约 2.50–4.50 mg/dL，即 0.81–1.45 mmol/L；不同医院实验室上下限略有差异）。',
        mild_high:
          '轻中度升高，常见于慢性肾脏病（CKD）排磷减少、高磷负荷、甲状旁腺功能减退或标本溶血假性升高。',
        severe_high:
          '显著升高区间，可见于严重肾衰竭、肿瘤溶解综合征或急性磷负荷，有诱发急性低钙抽搐与血管/软组织钙化风险。',
      } as Record<PhosphateBand, string>,
      formulaSectionTitle: '换算系数口径与临床注意事项',
      caveats: [
        {
          title: '以元素磷（P）计的精确换算口径',
          desc: `临床检验中的血磷浓度按元素磷（P 原子量 ${PHOSPHORUS_ATOMIC_WEIGHT} g/mol）报告：1 mmol/L = ${PHOSPHATE_MG_DL_PER_MMOL} mg/dL，1 mg/dL = 10/${PHOSPHORUS_ATOMIC_WEIGHT} ≈ ${PHOSPHATE_MMOL_PER_MG_DL.toFixed(3)} mmol/L（故 2.5–4.5 mg/dL ≈ 0.81–1.45 mmol/L）。`,
        },
        {
          title: '为何不提供 mEq/L（磷酸盐价态随 pH 变化）',
          desc: '血液中的无机磷酸盐同时包含一价 H₂PO₄⁻ 与二价 HPO₄²⁻ 缓冲对。在 pH 7.40 时二者比例约 1:4（平均等效价态约 1.8），一旦发生酸中毒或碱中毒价态比即刻改变，因此没有固定的 mEq/L 换算系数。',
        },
        {
          title: '昼夜节律、进食与年龄差异',
          desc: '血磷存在明显昼夜波动（上午偏低、夜间较高），且碳水化合物进食后因胰岛素促磷入细胞会短暂下降；儿童与青少年骨骼发育期血磷生理值显著高于成人。',
        },
        {
          title: '实验室差异与标本假性干扰',
          desc: '不同医院试剂盒参考区间（如 2.5–4.5 与 2.7–4.5 mg/dL）略有差别；标本溶血（红细胞释放有机磷水解）、止血带束缚过久或高脂/高球蛋白血症可造成假性偏高。',
        },
      ],
      reportTitle: 'DevToolBox 血清无机磷单位换算报告',
      reportResultPrefix: '血清无机磷换算结果（以元素磷 P 计）',
      reportBandPrefix: '参考区间定位',
      reportBasisLine: `换算系数口径：元素磷 P = ${PHOSPHORUS_ATOMIC_WEIGHT} g/mol，1 mg/dL ≈ ${PHOSPHATE_MMOL_PER_MG_DL.toFixed(3)} mmol/L（磷酸盐价态随 pH 变化，不提供 mEq/L）`,
      reportDisclaimer:
        '免责声明：参考区间因实验室而异，结果仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的血磷单位。',
        empty_value: '请输入血清无机磷数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '血磷数值必须大于 0。',
        value_out_of_range: `请输入有效血磷范围：${MIN_PHOSPHATE_MG_DL.toFixed(2)}–${MAX_PHOSPHATE_MG_DL.toFixed(2)} mg/dL（${MIN_PHOSPHATE_MMOL_L.toFixed(2)}–${MAX_PHOSPHATE_MMOL_L.toFixed(2)} mmol/L）。`,
      } as Record<PhosphateErrorCode, string>,
    }
  }, [language, unit])

  const handleUnitSwitch = (nextUnit: PhosphateUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertPhosphate(parsed, unit, nextUnit)
      setValue(converted.toFixed(2))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: PhosphatePreset) => {
    setUnit(preset.unit)
    setValue(preset.value)
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
  }

  const gaugePct = useMemo(() => {
    if (!data) return 0
    return computeGaugePct(data.rawMgDl)
  }, [data])

  const reportText = useMemo(() => {
    if (!data) return ''
    return [
      ui.reportTitle,
      '------------------------------',
      `${ui.reportResultPrefix}:`,
      `  mg/dL:  ${data.mgDl.toFixed(2)} mg/dL`,
      `  mmol/L: ${data.mmolL.toFixed(2)} mmol/L`,
      `${ui.reportBandPrefix}: ${ui.bands[data.band]}`,
      ui.reportBasisLine,
      '------------------------------',
      ui.reportDisclaimer,
    ].join('\n')
  }, [data, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Medical Disclaimer Banner */}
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

            {/* Phosphate Unit Selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.unitLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {PHOSPHATE_UNIT_OPTIONS.map(opt => (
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
              <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                {ui.noMeqNote}
              </p>
            </div>

            {/* Phosphate Value Input */}
            <div className="space-y-1.5">
              <label
                htmlFor="phosphate-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="phosphate-value-input"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {PHOSPHATE_UNIT_OPTIONS.find(u => u.id === unit)?.label}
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
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                </div>

                {/* Spectrum Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span>{ui.spectrumTitle}</span>
                    <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                      {data.mgDl.toFixed(2)} mg/dL ({data.mmolL.toFixed(2)}{' '}
                      mmol/L)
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
                      <div className="font-semibold">
                        {ui.criticalWarningTitle}
                      </div>
                      <p className="leading-relaxed">
                        {ui.criticalWarningBody}
                      </p>
                    </div>
                  </div>
                )}

                {data.isAbnormal && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/25 p-3 text-xs text-amber-800 dark:text-amber-200">
                    <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <div className="font-semibold">
                        {ui.abnormalNoteTitle}
                      </div>
                      <p className="leading-relaxed">{ui.abnormalNoteBody}</p>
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
                    <th className="py-2 pr-3 font-medium">{ui.colMgDl}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colMmol}</th>
                    <th className="py-2 font-medium">{ui.colNote}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                  {PHOSPHATE_REFERENCE_RANGES.map(row => {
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
                          {row.mgDlRange}
                        </td>
                        <td className="py-2.5 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                          {row.mmolLRange}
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
