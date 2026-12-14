import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  MAX_POTASSIUM_MEQ_L,
  MAX_POTASSIUM_MG_DL,
  MAX_POTASSIUM_MMOL_L,
  MIN_POTASSIUM_MEQ_L,
  MIN_POTASSIUM_MG_DL,
  MIN_POTASSIUM_MMOL_L,
  POTASSIUM_MEQ_PER_MMOL,
  POTASSIUM_MG_DL_PER_MMOL,
  POTASSIUM_MILD_HIGH_MAX_MMOL,
  POTASSIUM_MODERATE_HIGH_MAX_MMOL,
  POTASSIUM_MODERATE_LOW_MAX_MMOL,
  POTASSIUM_NORMAL_HIGH_MMOL,
  POTASSIUM_NORMAL_LOW_MMOL,
  POTASSIUM_REFERENCE_RANGES,
  POTASSIUM_SEVERE_LOW_MAX_MMOL,
  convertPotassium,
  parseAndCalculatePotassium,
  type PotassiumBand,
  type PotassiumErrorCode,
  type PotassiumUnit,
} from '../../lib/potassiumConverter'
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

interface PotassiumPreset {
  id:
    | 'normal_42mmol'
    | 'low_28mmol'
    | 'mild_high_54mmol'
    | 'severe_68mmol'
    | 'normal_164mg'
  unit: PotassiumUnit
  value: string
}

const PRESETS: readonly PotassiumPreset[] = [
  { id: 'normal_42mmol', unit: 'mmol_l', value: '4.2' },
  { id: 'low_28mmol', unit: 'mmol_l', value: '2.8' },
  { id: 'mild_high_54mmol', unit: 'mmol_l', value: '5.4' },
  { id: 'severe_68mmol', unit: 'mmol_l', value: '6.8' },
  { id: 'normal_164mg', unit: 'mg_dl', value: '16.4' },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<PotassiumBand, string> = {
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
  band: PotassiumBand
  min: number
  max: number
  startPct: number
  widthPct: number
  color: string
  title: string
}

const SPECTRUM_MAX_DISPLAY = 8.0

const SPECTRUM_SEGMENTS: readonly SpectrumSegment[] = [
  {
    band: 'severe_low',
    min: MIN_POTASSIUM_MMOL_L,
    max: POTASSIUM_SEVERE_LOW_MAX_MMOL,
    startPct: 0,
    widthPct: 12,
    color: 'bg-indigo-500',
    title: '< 2.5',
  },
  {
    band: 'moderate_low',
    min: POTASSIUM_SEVERE_LOW_MAX_MMOL,
    max: POTASSIUM_MODERATE_LOW_MAX_MMOL,
    startPct: 12,
    widthPct: 12,
    color: 'bg-blue-500',
    title: '2.5 – 2.9',
  },
  {
    band: 'mild_low',
    min: POTASSIUM_MODERATE_LOW_MAX_MMOL,
    max: POTASSIUM_NORMAL_LOW_MMOL,
    startPct: 24,
    widthPct: 12,
    color: 'bg-sky-400',
    title: '3.0 – 3.4',
  },
  {
    band: 'normal',
    min: POTASSIUM_NORMAL_LOW_MMOL,
    max: POTASSIUM_NORMAL_HIGH_MMOL,
    startPct: 36,
    widthPct: 28,
    color: 'bg-emerald-500',
    title: '3.5 – 5.0',
  },
  {
    band: 'mild_high',
    min: POTASSIUM_NORMAL_HIGH_MMOL,
    max: POTASSIUM_MILD_HIGH_MAX_MMOL,
    startPct: 64,
    widthPct: 14,
    color: 'bg-amber-400',
    title: '5.1 – 5.9',
  },
  {
    band: 'moderate_high',
    min: POTASSIUM_MILD_HIGH_MAX_MMOL,
    max: POTASSIUM_MODERATE_HIGH_MAX_MMOL,
    startPct: 78,
    widthPct: 10,
    color: 'bg-orange-500',
    title: '6.0 – 6.4',
  },
  {
    band: 'severe_high',
    min: POTASSIUM_MODERATE_HIGH_MAX_MMOL,
    max: SPECTRUM_MAX_DISPLAY,
    startPct: 88,
    widthPct: 12,
    color: 'bg-rose-600',
    title: '≥ 6.5',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '0.5' },
  { pct: 12, label: '2.5' },
  { pct: 24, label: '3.0' },
  { pct: 36, label: '3.5' },
  { pct: 64, label: '5.0' },
  { pct: 78, label: '6.0' },
  { pct: 88, label: '6.5' },
  { pct: 100, label: '8.0+' },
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

const POTASSIUM_UNIT_OPTIONS: readonly { id: PotassiumUnit; label: string }[] = [
  { id: 'mmol_l', label: 'mmol/L' },
  { id: 'meq_l', label: 'mEq/L' },
  { id: 'mg_dl', label: 'mg/dL' },
]

export default function PotassiumConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<PotassiumUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculatePotassium({ value, unit }),
    [value, unit]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Cannot Replace Medical Judgment · Arrhythmia & Hemolysis Notice',
        disclaimerBody:
          'Adult serum potassium reference intervals vary across laboratories (typically 3.5–5.0 mmol/L; some labs use 3.5–5.1 or 3.5–5.3 mmol/L). Abnormal potassium (hypokalemia or hyperkalemia) can seriously affect cardiac rhythm—markedly abnormal results require urgent medical evaluation. Specimen factors such as hemolysis, prolonged tourniquet use, or fist clenching can cause false elevation (pseudohyperkalemia).',
        presetsLabel: 'Quick Presets',
        presetNames: {
          normal_42mmol: '4.2 mmol/L (Normal)',
          low_28mmol: '2.8 mmol/L (Moderate Low)',
          mild_high_54mmol: '5.4 mmol/L (Mild High)',
          severe_68mmol: '6.8 mmol/L (Severe High)',
          normal_164mg: '16.4 mg/dL (mg/dL Input)',
        } as Record<PotassiumPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle: 'Serum Potassium Converter (mmol/L ↔ mEq/L ↔ mg/dL)',
        unitLabel: 'Potassium Input Unit',
        inputLabel: 'Serum Potassium Value',
        inputHint:
          unit === 'mmol_l'
            ? `Valid range: ${MIN_POTASSIUM_MMOL_L}–${MAX_POTASSIUM_MMOL_L} mmol/L · 1 mmol/L = ${POTASSIUM_MEQ_PER_MMOL} mEq/L ≈ ${POTASSIUM_MG_DL_PER_MMOL} mg/dL`
            : unit === 'meq_l'
              ? `Valid range: ${MIN_POTASSIUM_MEQ_L}–${MAX_POTASSIUM_MEQ_L} mEq/L · 1 mEq/L = 1 mmol/L ≈ ${POTASSIUM_MG_DL_PER_MMOL} mg/dL`
              : `Valid range: ${MIN_POTASSIUM_MG_DL}–${MAX_POTASSIUM_MG_DL} mg/dL · 1 mg/dL ≈ 0.2558 mmol/L (÷ ${POTASSIUM_MG_DL_PER_MMOL})`,
        resultsTitle: 'Converted Values & Reference Tier',
        factorLabels: {
          mmol_l: `1 mmol/L = 1 mEq/L (K⁺)`,
          meq_l: `mmol/L × ${POTASSIUM_MEQ_PER_MMOL} (monovalent)`,
          mg_dl: `mmol/L × ${POTASSIUM_MG_DL_PER_MMOL}`,
        },
        spectrumTitle: 'Reference Scale (mmol/L, piecewise)',
        criticalWarningTitle: 'Markedly Abnormal Potassium · Cardiac Rhythm Risk',
        criticalWarningBody:
          'Significant hypokalemia (< 3.0 mmol/L) or hyperkalemia (≥ 6.0 mmol/L) can trigger life-threatening cardiac arrhythmias. Seek prompt medical attention and ECG evaluation.',
        hemolysisWarningTitle: 'Consider Pseudohyperkalemia (Specimen Factors)',
        hemolysisWarningBody:
          'Elevated potassium without matching clinical signs may be falsely raised by hemolysis (red cell rupture), prolonged tourniquet stasis, fist pumping, delayed centrifugation, or marked leukocytosis/thrombocytosis. Verify with your clinician.',
        bands: {
          severe_low: 'Severe Low Range (< 2.5 mmol/L)',
          moderate_low: 'Moderate Low Range (2.5–2.9 mmol/L)',
          mild_low: 'Mild Low Range (3.0–3.4 mmol/L)',
          normal: 'Within Typical Adult Reference (3.5–5.0 mmol/L)',
          mild_high: 'Mild Elevation Range (5.1–5.9 mmol/L)',
          moderate_high: 'Moderate Elevation Range (6.0–6.4 mmol/L)',
          severe_high: 'Severe / Critical High Range (≥ 6.5 mmol/L)',
        } as Record<PotassiumBand, string>,
        refSectionTitle: 'Common Adult Serum Potassium Reference Intervals & Tiers',
        refSectionSubtitle:
          'Reference intervals vary across laboratories and specimen types (serum typically 3.5–5.0 mmol/L or 3.5–5.3 mmol/L; heparinized plasma is slightly lower). Always compare against your lab report and consult a physician.',
        tableTitle: 'Adult Serum Potassium Reference & Tier Table',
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
        } as Record<PotassiumBand, string>,
        rowNotes: {
          severe_low:
            'Markedly below normal; high risk of serious arrhythmia, muscle weakness, or paralysis—urgent medical care required.',
          moderate_low:
            'Moderately low serum potassium; cardiac rhythm risk increases—prompt physician evaluation needed.',
          mild_low:
            'Mildly below typical 3.5 mmol/L threshold; review diet, GI losses, diuretics, and repeat labs with a doctor.',
          normal:
            'Typical adult serum potassium reference interval (some labs use 3.5–5.1 or 3.5–5.3 mmol/L).',
          mild_high:
            'Mildly elevated; rule out hemolysis/pseudohyperkalemia, renal impairment, medications (ACEi/ARB/K-sparing), and consult a physician.',
          moderate_high:
            'Moderately elevated serum potassium; significant arrhythmia risk—seek prompt medical evaluation and ECG.',
          severe_high:
            'Severe hyperkalemia / critical risk range; immediate emergency medical evaluation and ECG monitoring required.',
        } as Record<PotassiumBand, string>,
        formulaSectionTitle: 'Conversion Basis & Clinical Caveats',
        caveats: [
          {
            title: 'Monovalent Ion & Conversion Factor',
            desc: `Potassium (K⁺) has an atomic weight of ~39.10 g/mol and valence +1. Therefore 1 mmol/L = 1 mEq/L, and 1 mmol/L ≈ ${POTASSIUM_MG_DL_PER_MMOL} mg/dL (1 mg/dL ≈ 0.2558 mmol/L).`,
          },
          {
            title: 'Cardiac Rhythm & Urgent Care Warning',
            desc: 'Potassium tightly governs myocardial cell membrane excitability. Both severe hypokalemia and hyperkalemia can cause dangerous arrhythmias or conduction blocks—seek timely medical care for abnormal results or palpitations/weakness.',
          },
          {
            title: 'Hemolysis & Pseudohyperkalemia',
            desc: 'Intracellular K⁺ is ~30× higher than serum K⁺. Specimen hemolysis, prolonged tourniquet stasis, fist clenching, delayed sample processing, or very high WBC/platelet counts can falsely elevate measured potassium.',
          },
          {
            title: 'Lab Intervals & Serum vs. Plasma',
            desc: 'Hospital reference intervals vary slightly (e.g., 3.5–5.0, 3.5–5.1, or 3.5–5.3 mmol/L). Serum K⁺ is typically 0.1–0.4 mmol/L higher than heparinized plasma due to potassium release from platelets during clotting.',
          },
        ],
        reportTitle: 'DevToolBox Serum Potassium Conversion Report',
        reportResultPrefix: 'Converted Serum Potassium',
        reportBandPrefix: 'Reference Tier',
        reportFactorLine: `Conversion basis: K⁺ monovalent, 1 mmol/L = 1 mEq/L ≈ ${POTASSIUM_MG_DL_PER_MMOL} mg/dL`,
        reportDisclaimer:
          'Disclaimer: Lab reference intervals vary. Abnormal potassium may affect heart rhythm; hemolysis can cause false elevation. For reference only; cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported potassium unit.',
          empty_value: 'Please enter a serum potassium value.',
          invalid_value: 'Please enter a valid numeric potassium value.',
          non_positive_value: 'Potassium value must be greater than 0.',
          value_out_of_range: `Potassium must be between ${MIN_POTASSIUM_MMOL_L}–${MAX_POTASSIUM_MMOL_L} mmol/L (${MIN_POTASSIUM_MEQ_L}–${MAX_POTASSIUM_MEQ_L} mEq/L / ${MIN_POTASSIUM_MG_DL}–${MAX_POTASSIUM_MG_DL} mg/dL).`,
        } as Record<PotassiumErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の診断に代わるものではありません・不整脈と溶血による偽高値に注意',
        disclaimerBody:
          '成人の血清カリウム基準範囲は検査機関により異なります（一般的に 3.5–5.0 mmol/L、施設により 3.5–5.1 や 3.5–5.3 mmol/L など）。低カリウム・高カリウム血症は致死的不整脈につながる恐れがあり、著明な異常値は速やかな受診が必要です。また溶血・長時間の駆血・クレンチング等により偽性高値となることがあります。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          normal_42mmol: '4.2 mmol/L（正常例）',
          low_28mmol: '2.8 mmol/L（中等度低値）',
          mild_high_54mmol: '5.4 mmol/L（軽度高値）',
          severe_68mmol: '6.8 mmol/L（高度高値）',
          normal_164mg: '16.4 mg/dL（mg/dL 入力例）',
        } as Record<PotassiumPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle: '血清カリウム 単位換算（mmol/L ↔ mEq/L ↔ mg/dL）',
        unitLabel: 'カリウム入力単位',
        inputLabel: '血清カリウム測定値',
        inputHint:
          unit === 'mmol_l'
            ? `有効範囲: ${MIN_POTASSIUM_MMOL_L}–${MAX_POTASSIUM_MMOL_L} mmol/L · 1 mmol/L = ${POTASSIUM_MEQ_PER_MMOL} mEq/L ≈ ${POTASSIUM_MG_DL_PER_MMOL} mg/dL`
            : unit === 'meq_l'
              ? `有効範囲: ${MIN_POTASSIUM_MEQ_L}–${MAX_POTASSIUM_MEQ_L} mEq/L · 1 mEq/L = 1 mmol/L ≈ ${POTASSIUM_MG_DL_PER_MMOL} mg/dL`
              : `有効範囲: ${MIN_POTASSIUM_MG_DL}–${MAX_POTASSIUM_MG_DL} mg/dL · 1 mg/dL ≈ 0.2558 mmol/L (÷ ${POTASSIUM_MG_DL_PER_MMOL})`,
        resultsTitle: '換算結果と参考区分',
        factorLabels: {
          mmol_l: `1 mmol/L = 1 mEq/L (K⁺)`,
          meq_l: `mmol/L × ${POTASSIUM_MEQ_PER_MMOL}（1価イオン）`,
          mg_dl: `mmol/L × ${POTASSIUM_MG_DL_PER_MMOL}`,
        },
        spectrumTitle: '参考スケール (mmol/L・区間分割)',
        criticalWarningTitle: '著明なカリウム異常・不整脈リスク',
        criticalWarningBody:
          '重度の低カリウム（< 3.0 mmol/L）や高カリウム（≥ 6.0 mmol/L）は危険な不整脈を引き起こす可能性があります。速やかに医療機関を受診し心電図等の評価を受けてください。',
        hemolysisWarningTitle: '溶血などによる偽性高カリウム血症に注意',
        hemolysisWarningBody:
          '臨床症状と一致しない高値は、採血時の溶血・長時間の駆血・手を握る動作・分離遅延・著明な白血球/血小板増加による偽高値の可能性があります。必ず医師と確認してください。',
        bands: {
          severe_low: '重度低値域（< 2.5 mmol/L）',
          moderate_low: '中等度低値域（2.5–2.9 mmol/L）',
          mild_low: '軽度低値域（3.0–3.4 mmol/L）',
          normal: '一般的な成人参考範囲内（3.5–5.0 mmol/L）',
          mild_high: '軽度高値域（5.1–5.9 mmol/L）',
          moderate_high: '中等度高値域（6.0–6.4 mmol/L）',
          severe_high: '重度・パニック値域（≥ 6.5 mmol/L）',
        } as Record<PotassiumBand, string>,
        refSectionTitle: '成人 血清カリウムの一般的な参考範囲と区分',
        refSectionSubtitle:
          '基準範囲は検査機関や検体種別により異なります（血清は通常 3.5–5.0 または 3.5–5.3 mmol/L、血漿はやや低め）。必ず検査表の基準値をご確認の上、医師にご相談ください。',
        tableTitle: '成人 血清カリウム 参考範囲・区分対照表',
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
        } as Record<PotassiumBand, string>,
        rowNotes: {
          severe_low:
            '著明な低値です。不整脈や筋力低下・麻痺のリスクが高く、緊急の医療機関受診が必要です。',
          moderate_low:
            '中等度の低値です。不整脈リスクが高まるため、早めの医師評価が推奨されます。',
          mild_low:
            '一般的な下限 3.5 mmol/L をやや下回ります。消化管喪失や利尿薬などの確認を医師にご相談ください。',
          normal:
            '一般的な成人参考範囲の目安です（施設により上限 5.1〜5.3 mmol/L の場合もあります）。',
          mild_high:
            '軽度の上昇です。溶血による偽高値、腎機能、服用薬剤などの確認が必要です。',
          moderate_high:
            '中等度の上昇です。不整脈リスクがあるため速やかな受診・心電図評価が推奨されます。',
          severe_high:
            '著明な高値（パニック値域）です。致死的不整脈の危険があり直ちに緊急受診が必要です。',
        } as Record<PotassiumBand, string>,
        formulaSectionTitle: '換算口径と臨床上の注意点',
        caveats: [
          {
            title: '1価イオン・標準換算係数',
            desc: `カリウム（K⁺）の原子量は約 39.10 g/mol、価数 +1 のため 1 mmol/L = 1 mEq/L となり、1 mmol/L ≈ ${POTASSIUM_MG_DL_PER_MMOL} mg/dL（1 mg/dL ≈ 0.2558 mmol/L）で換算されます。`,
          },
          {
            title: '心電図・不整脈リスクと受診目安',
            desc: '血中カリウムは心筋細胞膜電位の維持に不可欠であり、高度の低値・高値はいずれも重篤な不整脈を誘発し得ます。異常値や動悸・脱力がある場合は速やかに受診してください。',
          },
          {
            title: '溶血など検体要因による偽性高値',
            desc: '赤血球内カリウム濃度は血清の約30倍高いため、採血・遠心時の溶血、長時間の駆血、クレンチング、血球分離遅延、高度血小板/白血球増多により見かけ上高値となることがあります。',
          },
          {
            title: '検査機関差と血清・血漿の違い',
            desc: '検査施設により基準範囲は異なります（例: 3.5–5.0、3.5–5.1、3.5–5.3 mmol/L）。血清では凝固時の血小板由来 K⁺ 放出により、ヘパリン血漿より約 0.1–0.4 mmol/L 高くなる傾向があります。',
          },
        ],
        reportTitle: 'DevToolBox 血清カリウム単位換算レポート',
        reportResultPrefix: '換算結果（血清カリウム）',
        reportBandPrefix: '参考区分',
        reportFactorLine: `換算口径: K⁺ 1価イオン, 1 mmol/L = 1 mEq/L ≈ ${POTASSIUM_MG_DL_PER_MMOL} mg/dL`,
        reportDisclaimer:
          '免責事項: 基準範囲は検査機関により異なります。カリウム異常は不整脈を来す恐れがあり、溶血等で偽性高値となる場合があります。参考用であり医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応のカリウム単位です。',
          empty_value: '血清カリウム値を入力してください。',
          invalid_value: '有効なカリウム数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_POTASSIUM_MMOL_L}–${MAX_POTASSIUM_MMOL_L} mmol/L（${MIN_POTASSIUM_MEQ_L}–${MAX_POTASSIUM_MEQ_L} mEq/L / ${MIN_POTASSIUM_MG_DL}–${MAX_POTASSIUM_MG_DL} mg/dL）です。`,
        } as Record<PotassiumErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 警惕心律风险与溶血假性升高',
      disclaimerBody:
        '成人血清钾常见参考区间约为 3.5–5.0 mmol/L（不同医院实验室与方法学可能存在差异，如 3.5–5.1 或 WS/T 404.3 的 3.5–5.3 mmol/L）。血钾过高或过低均可危及心律并诱发恶性心律失常，明显异常应及时就医。此外，采血溶血、扎止血带过久或反复握拳、标本送检延迟等标本因素可致假性升高（假性高钾血症）。',
      presetsLabel: '快捷预设',
      presetNames: {
        normal_42mmol: '4.2 mmol/L（常见正常）',
        low_28mmol: '2.8 mmol/L（中度偏低）',
        mild_high_54mmol: '5.4 mmol/L（轻度偏高）',
        severe_68mmol: '6.8 mmol/L（危急偏高）',
        normal_164mg: '16.4 mg/dL（mg/dL 示例）',
      } as Record<PotassiumPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '血清钾单位三向换算（mmol/L ↔ mEq/L ↔ mg/dL）',
      unitLabel: '血钾输入单位',
      inputLabel: '血清钾实测值',
      inputHint:
        unit === 'mmol_l'
          ? `有效范围：${MIN_POTASSIUM_MMOL_L}–${MAX_POTASSIUM_MMOL_L} mmol/L · 1 mmol/L = ${POTASSIUM_MEQ_PER_MMOL} mEq/L ≈ ${POTASSIUM_MG_DL_PER_MMOL} mg/dL`
          : unit === 'meq_l'
            ? `有效范围：${MIN_POTASSIUM_MEQ_L}–${MAX_POTASSIUM_MEQ_L} mEq/L · 1 mEq/L = 1 mmol/L ≈ ${POTASSIUM_MG_DL_PER_MMOL} mg/dL`
            : `有效范围：${MIN_POTASSIUM_MG_DL}–${MAX_POTASSIUM_MG_DL} mg/dL · 1 mg/dL ≈ 0.2558 mmol/L（÷ ${POTASSIUM_MG_DL_PER_MMOL}）`,
      resultsTitle: '换算结果与参考区间定位',
      factorLabels: {
        mmol_l: `1 mmol/L = 1 mEq/L（一价 K⁺）`,
        meq_l: `mmol/L × ${POTASSIUM_MEQ_PER_MMOL}（一价离子）`,
        mg_dl: `mmol/L × ${POTASSIUM_MG_DL_PER_MMOL}`,
      },
      spectrumTitle: '实测值参考刻度 (mmol/L·分段刻度)',
      criticalWarningTitle: '血钾明显异常 · 警惕心律失常风险',
      criticalWarningBody:
        '显著低钾（< 3.0 mmol/L）或高钾（≥ 6.0 mmol/L）可影响心肌电生理并危及心律，请务必尽快就医并结合心电图及临床症状评估。',
      hemolysisWarningTitle: '注意排查溶血等标本因素所致的假性升高',
      hemolysisWarningBody:
        '若检验结果偏高但缺乏相应临床表现或肾功能正常，需注意采血溶血、止血带束缚过久、握拳、送检延迟或白细胞/血小板显著增多引起的假性高钾，建议在医生指导下复测确认。',
      bands: {
        severe_low: '重度偏低参考区间（< 2.5 mmol/L）',
        moderate_low: '中度偏低参考区间（2.5–2.9 mmol/L）',
        mild_low: '轻度偏低参考区间（3.0–3.4 mmol/L）',
        normal: '成人常见正常参考区间（3.5–5.0 mmol/L）',
        mild_high: '轻度偏高参考区间（5.1–5.9 mmol/L）',
        moderate_high: '中度偏高参考区间（6.0–6.4 mmol/L）',
        severe_high: '重度偏高 / 危急值风险区间（≥ 6.5 mmol/L）',
      } as Record<PotassiumBand, string>,
      refSectionTitle: '成人血清钾常见参考区间分级与对照表',
      refSectionSubtitle:
        '参考区间因实验室仪器、试剂与标本类型而异（常见 3.5–5.0 mmol/L，部分医院或中国 WS/T 404.3 为 3.5–5.3 mmol/L；肝素抗凝血浆通常略低于血清）。请以化验单所附区间为准，并由医生综合判断。',
      tableTitle: '成人血清钾常见参考分级对照表',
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
      } as Record<PotassiumBand, string>,
      rowNotes: {
        severe_low: '显著低于常规下限，存在严重心律失常与肌无力/麻痹风险，需立即就医处理。',
        moderate_low: '中度偏低，心律风险升高，应及时就医评估原因与补钾方案。',
        mild_low: '轻度低于 3.5 mmol/L，建议医生结合饮食、胃肠道丢失、利尿剂等综合评估。',
        normal: '成人常见血清钾参考范围（部分实验室上限为 5.1 或 5.3 mmol/L）。',
        mild_high: '轻度升高，须注意排查溶血等标本假性升高、肾功能及药物因素并咨询医生。',
        moderate_high: '中度升高，存在明显心律失常风险，须尽快就医完善心电图并复查确认。',
        severe_high: '重度高钾危急风险区间，可危及心律与生命，须立即急诊就医。',
      } as Record<PotassiumBand, string>,
      formulaSectionTitle: '换算口径与临床注意事项',
      caveats: [
        {
          title: '一价离子精确换算口径（K⁺）',
          desc: `钾原子量约 39.10 g/mol、价态 +1（K⁺），故 1 mmol/L = 1 mEq/L；标准临床换算取 1 mmol/L ≈ ${POTASSIUM_MG_DL_PER_MMOL} mg/dL（即 1 mg/dL ≈ 0.2558 mmol/L）。`,
        },
        {
          title: '血钾异常可危及心律',
          desc: '血钾浓度直接决定心肌细胞静息膜电位与兴奋性。重度低钾与高钾均可诱发致命性心律失常或传导阻滞，明显异常或伴心悸、乏力时须及时就医。',
        },
        {
          title: '溶血等标本因素可致假性升高',
          desc: '红细胞内钾浓度约为血清的 30 倍。采血溶血、止血带过紧过久、反复握拳、标本久置未离心或白细胞/血小板极度增多，均可能导致假性高钾血症。',
        },
        {
          title: '参考区间因实验室与标本而异',
          desc: '各实验室参考区间略有差异（如 3.5–5.0、3.5–5.1 或 3.5–5.3 mmol/L）；此外血液凝固时血小板释放钾，使血清钾常比肝素血浆高约 0.1–0.4 mmol/L。本工具仅供参考，不能替代医生判断。',
        },
      ],
      reportTitle: 'DevToolBox 血清钾单位换算报告',
      reportResultPrefix: '血清钾换算结果',
      reportBandPrefix: '参考区间定位',
      reportFactorLine: `换算口径：钾为一价离子，1 mmol/L = 1 mEq/L ≈ ${POTASSIUM_MG_DL_PER_MMOL} mg/dL`,
      reportDisclaimer:
        '免责声明：参考区间因实验室而异，仅供参考，不能替代医生判断；血钾异常可危及心律，明显异常应及时就医；溶血等标本因素可致假性升高。',
      errors: {
        invalid_unit: '不支持的血钾单位。',
        empty_value: '请输入血清钾数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '血钾数值必须大于 0。',
        value_out_of_range: `请输入有效血钾范围：${MIN_POTASSIUM_MMOL_L}–${MAX_POTASSIUM_MMOL_L} mmol/L（${MIN_POTASSIUM_MEQ_L}–${MAX_POTASSIUM_MEQ_L} mEq/L / ${MIN_POTASSIUM_MG_DL}–${MAX_POTASSIUM_MG_DL} mg/dL）。`,
      } as Record<PotassiumErrorCode, string>,
    }
  }, [language, unit])

  const handleUnitSwitch = (nextUnit: PotassiumUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertPotassium(parsed, unit, nextUnit)
      setValue(converted.toFixed(2))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: PotassiumPreset) => {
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

            {/* Potassium Unit Selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.unitLabel}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {POTASSIUM_UNIT_OPTIONS.map(opt => (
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

            {/* Potassium Value Input */}
            <div className="space-y-1.5">
              <label
                htmlFor="potassium-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="potassium-value-input"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {POTASSIUM_UNIT_OPTIONS.find(u => u.id === unit)?.label}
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

                {data.isHighPotassium && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/25 p-3 text-xs text-amber-800 dark:text-amber-200">
                    <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <div className="font-semibold">{ui.hemolysisWarningTitle}</div>
                      <p className="leading-relaxed">{ui.hemolysisWarningBody}</p>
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
                  {POTASSIUM_REFERENCE_RANGES.map(row => {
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
