import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  AL_ATOMIC_WEIGHT,
  MAX_SERUM_ALUMINUM_NG_ML,
  MAX_SERUM_ALUMINUM_UG_L,
  MAX_SERUM_ALUMINUM_UMOL_L,
  MIN_SERUM_ALUMINUM_NG_ML,
  MIN_SERUM_ALUMINUM_UG_L,
  MIN_SERUM_ALUMINUM_UMOL_L,
  SERUM_ALUMINUM_ELEVATED_WATCH_MIN_UG_L,
  SERUM_ALUMINUM_GENERAL_MAX_UG_L,
  SERUM_ALUMINUM_HIGH_MIN_UG_L,
  SERUM_ALUMINUM_NG_ML_PER_UG_L,
  SERUM_ALUMINUM_REFERENCE_RANGES,
  SERUM_ALUMINUM_UG_L_PER_UMOL,
  SERUM_ALUMINUM_UMOL_PER_UG_L,
  convertSerumAluminum,
  parseAndCalculateSerumAluminum,
  type SerumAluminumBand,
  type SerumAluminumErrorCode,
  type SerumAluminumUnit,
} from '../../lib/serumAluminumConverter'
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

interface SerumAluminumPreset {
  id:
    | 'healthy_5ug_l'
    | 'boundary_10ug_l'
    | 'dialysis_20ng_ml'
    | 'watch_60ug_l'
    | 'high_3_706umol'
    | 'high_150ug_l'
  unit: SerumAluminumUnit
  value: string
}

const PRESETS: readonly SerumAluminumPreset[] = [
  { id: 'healthy_5ug_l', unit: 'ug_l', value: '5.0' },
  { id: 'boundary_10ug_l', unit: 'ug_l', value: '10.0' },
  { id: 'dialysis_20ng_ml', unit: 'ng_ml', value: '20.0' },
  { id: 'watch_60ug_l', unit: 'ug_l', value: '60.0' },
  { id: 'high_3_706umol', unit: 'umol_l', value: '3.706' },
  { id: 'high_150ug_l', unit: 'ug_l', value: '150' },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<SerumAluminumBand, string> = {
  general_typical:
    'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800',
  mild_elevated:
    'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800',
  elevated_watch:
    'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/40 dark:text-orange-300 dark:border-orange-800',
  high_alert:
    'bg-red-100 text-red-900 border-red-300 dark:bg-red-950/60 dark:text-red-200 dark:border-red-800',
}

interface SpectrumSegment {
  band: SerumAluminumBand
  min: number
  max: number
  startPct: number
  widthPct: number
  color: string
  title: string
}

const SPECTRUM_MAX_DISPLAY_UG_L = 150

const SPECTRUM_SEGMENTS: readonly SpectrumSegment[] = [
  {
    band: 'general_typical',
    min: MIN_SERUM_ALUMINUM_UG_L,
    max: SERUM_ALUMINUM_GENERAL_MAX_UG_L,
    startPct: 0,
    widthPct: 24,
    color: 'bg-emerald-500',
    title: '< 10.00 µg/L',
  },
  {
    band: 'mild_elevated',
    min: SERUM_ALUMINUM_GENERAL_MAX_UG_L,
    max: SERUM_ALUMINUM_ELEVATED_WATCH_MIN_UG_L,
    startPct: 24,
    widthPct: 28,
    color: 'bg-amber-400',
    title: '10.00 – 59.99 µg/L',
  },
  {
    band: 'elevated_watch',
    min: SERUM_ALUMINUM_ELEVATED_WATCH_MIN_UG_L,
    max: SERUM_ALUMINUM_HIGH_MIN_UG_L,
    startPct: 52,
    widthPct: 24,
    color: 'bg-orange-500',
    title: '60.00 – 99.99 µg/L',
  },
  {
    band: 'high_alert',
    min: SERUM_ALUMINUM_HIGH_MIN_UG_L,
    max: SPECTRUM_MAX_DISPLAY_UG_L,
    startPct: 76,
    widthPct: 24,
    color: 'bg-red-600',
    title: '≥ 100.00 µg/L',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '0.1' },
  { pct: 24, label: '10' },
  { pct: 52, label: '60' },
  { pct: 76, label: '100' },
  { pct: 100, label: '150+' },
]

function computeGaugePct(ugL: number): number {
  for (const seg of SPECTRUM_SEGMENTS) {
    if (ugL < seg.max - 1e-9 || seg.band === 'high_alert') {
      const span = seg.max - seg.min
      const ratio =
        span > 0 ? Math.max(0, Math.min(1, (ugL - seg.min) / span)) : 0
      const pct = seg.startPct + ratio * seg.widthPct
      return Math.max(1, Math.min(99, pct))
    }
  }
  return 99
}

const SERUM_ALUMINUM_UNIT_OPTIONS: readonly {
  id: SerumAluminumUnit
  label: string
}[] = [
  { id: 'ug_l', label: 'µg/L' },
  { id: 'ng_ml', label: 'ng/mL' },
  { id: 'umol_l', label: 'µmol/L' },
]

function formatInputForUnit(val: number, unit: SerumAluminumUnit): string {
  if (unit === 'umol_l') return val.toFixed(3)
  return val.toFixed(2)
}

export default function SerumAluminumConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<SerumAluminumUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateSerumAluminum({ value, unit }),
    [value, unit]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Cannot Replace Medical Judgment · Assess with Renal Function & Never Self-Chelate',
        disclaimerBody:
          'Reference intervals vary by laboratory and population (healthy adults typically measure below ~10 µg/L, while dialysis patients have separate monitoring thresholds). Renal impairment, contaminated dialysate, and aluminum-containing medications (e.g., antacids, phosphate binders, or parenteral fluids) are major accumulation risks, and specimens are highly prone to environmental contamination. If elevated, evaluate with renal function and consult a physician—do NOT attempt unsupervised aluminum chelation.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          healthy_5ug_l: '5.0 µg/L (Healthy Ref)',
          boundary_10ug_l: '10.0 µg/L (0.371 µmol/L)',
          dialysis_20ng_ml: '20.0 ng/mL (Dialysis Watch)',
          watch_60ug_l: '60.0 µg/L (2.224 µmol/L)',
          high_3_706umol: '3.706 µmol/L (100 µg/L)',
          high_150ug_l: '150 µg/L (High Alert)',
        } as Record<SerumAluminumPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle:
          'Serum Aluminum (Al) Converter (µg/L ↔ ng/mL ↔ µmol/L)',
        unitLabel: 'Serum Aluminum Input Unit',
        inputLabel: 'Serum Aluminum (Al) Value',
        inputHint:
          unit === 'umol_l'
            ? `Valid range: ${MIN_SERUM_ALUMINUM_UMOL_L}–${MAX_SERUM_ALUMINUM_UMOL_L} µmol/L · 1 µmol/L = ${SERUM_ALUMINUM_UG_L_PER_UMOL} µg/L = ${SERUM_ALUMINUM_UG_L_PER_UMOL} ng/mL`
            : `Valid range: ${MIN_SERUM_ALUMINUM_UG_L}–${MAX_SERUM_ALUMINUM_UG_L} ${unit === 'ug_l' ? 'µg/L' : 'ng/mL'} · 1 µg/L = ${SERUM_ALUMINUM_NG_ML_PER_UG_L} ng/mL ≈ ${SERUM_ALUMINUM_UMOL_PER_UG_L.toFixed(4)} µmol/L`,
        resultsTitle: 'Converted Values & Common Reference Tier',
        factorLabels: {
          ug_l: `µmol/L × ${SERUM_ALUMINUM_UG_L_PER_UMOL}`,
          ng_ml: '1 ng/mL = 1 µg/L',
          umol_l: `1 µg/L ≈ ${SERUM_ALUMINUM_UMOL_PER_UG_L.toFixed(4)} µmol/L`,
        },
        spectrumTitle: 'Serum Aluminum Reference Scale (µg/L, piecewise)',
        criticalWarningTitle:
          'Elevated Serum Aluminum Alert — Rule Out Contamination, Assess Renal Function & Never Self-Chelate',
        criticalWarningBody:
          'Serum aluminum ≥ 60.0 µg/L (and especially ≥ 100.0 µg/L / ≥ 3.706 µmol/L) requires verifying trace-metal-free specimen collection to exclude environmental contamination, reviewing renal function, dialysate water quality, and aluminum-containing drugs/supplements, and consulting a physician promptly. Do NOT use unsupervised chelating therapy (e.g., deferoxamine).',
        clinicalNoteTitle:
          'Renal Impairment & Dialysate/Al-Containing Drugs vs. Specimen Contamination',
        clinicalNoteBody:
          'Healthy kidneys excrete absorbed aluminum efficiently; chronic kidney disease/dialysis patients, contaminated dialysate, parenteral nutrition, and prolonged aluminum-containing antacids/binders carry the highest accumulation risk. Because aluminum is ubiquitous in dust, glass, and standard tubes, trace-element-free collection is critical—isolated unexpected elevations often reflect sample contamination. Reference intervals vary by lab and population; cannot replace medical judgment.',
        bands: {
          general_typical: 'Healthy Typical Range (< 10.0 µg/L)',
          mild_elevated: 'Above Healthy / Dialysis Monitoring (10.0–59.99 µg/L)',
          elevated_watch: 'Marked Elevation / Source Review (60.0–99.99 µg/L)',
          high_alert: 'High Elevation Alert (≥ 100.0 µg/L)',
        } as Record<SerumAluminumBand, string>,
        refSectionTitle:
          'Serum Aluminum Reference Prompts & Table (Varies by Lab & Population)',
        refSectionSubtitle:
          'Healthy adults without kidney disease typically measure below ~10 µg/L (~0.371 µmol/L), while dialysis patients follow separate monitoring criteria (many guidelines flag > 20 µg/L or > 60 µg/L for closer investigation). Reference intervals vary by laboratory and population—for reference only and cannot replace medical judgment.',
        tableTitle: 'Serum Aluminum (Al) Reference Tier Table',
        colCategory: 'Reference Tier',
        colUgL: 'µg/L',
        colNgMl: 'ng/mL',
        colUmol: 'µmol/L',
        colNote: 'Clinical Context (Reference Only)',
        rowLabels: {
          general_typical: 'Healthy Typical',
          mild_elevated: 'Mild / Dialysis Monitor',
          elevated_watch: 'Marked / Source Review',
          high_alert: 'High Elevation Alert',
        } as Record<SerumAluminumBand, string>,
        rowNotes: {
          general_typical:
            'Common reference range for healthy adults (< ~10 µg/L, though some labs use < 6–10 µg/L). Routine screening is generally unnecessary without renal disease or exposure risk.',
          mild_elevated:
            'Above typical healthy background (10.0–59.99 µg/L). In dialysis patients, separate monitoring criteria apply (e.g., baseline < 20 µg/L targets); rule out sample contamination and review Al-containing meds.',
          elevated_watch:
            'Markedly elevated (60.0–99.99 µg/L). Repeat with trace-element-free tubes to rule out environmental contamination, check renal function, dialysate water, and aluminum-containing antacids/binders.',
          high_alert:
            'Significantly elevated (≥ 100.0 µg/L). High concern for aluminum accumulation/toxicity (especially in renal insufficiency—bone disease, microcytic anemia, encephalopathy). Seek prompt medical evaluation; never self-chelate.',
        } as Record<SerumAluminumBand, string>,
        formulaSectionTitle: 'Conversion Basis & Key Clinical Caveats',
        caveats: [
          {
            title: 'Atomic-Weight Conversion Basis (Al ≈ 26.98 g/mol)',
            desc: `Calculated from aluminum atomic weight (${AL_ATOMIC_WEIGHT} g/mol): 1 µg/L = 1 ng/mL = 1/${AL_ATOMIC_WEIGHT} ≈ ${SERUM_ALUMINUM_UMOL_PER_UG_L.toFixed(4)} µmol/L (commonly ≈ 0.0371 µmol/L); conversely 1 µmol/L = ${SERUM_ALUMINUM_UG_L_PER_UMOL} µg/L = ${SERUM_ALUMINUM_UG_L_PER_UMOL} ng/mL.`,
          },
          {
            title: 'Healthy Adults vs. Dialysis Monitoring Criteria',
            desc: 'Healthy individuals usually have serum aluminum < ~10 µg/L, whereas chronic dialysis patients use distinct clinical monitoring cutoffs and periodic surveillance protocols.',
          },
          {
            title: 'Renal Impairment, Dialysate & Al-Containing Drugs + Contamination Risk',
            desc: 'Impaired renal clearance, contaminated dialysate, and aluminum-containing antacids/phosphate binders drive true accumulation; meanwhile external dust, tubes, or skin prep frequently contaminate specimens.',
          },
          {
            title: 'Assess with Renal Function, See a Doctor & Never Self-Chelate',
            desc: 'If elevated, repeat with trace-metal-free collection and consult a physician alongside renal function tests. Never self-administer aluminum chelators. Reference intervals vary by lab and population; cannot replace medical judgment.',
          },
        ],
        reportTitle: 'DevToolBox Serum Aluminum Conversion Report',
        reportResultPrefix: 'Converted Serum Aluminum (Al)',
        reportBandPrefix: 'Common Reference Tier',
        reportBasisLine: `Conversion Basis: Al = ${AL_ATOMIC_WEIGHT} g/mol, 1 µg/L = 1 ng/mL ≈ 0.0371 µmol/L (exact 1/${AL_ATOMIC_WEIGHT})`,
        reportDisclaimer:
          'Disclaimer: Reference intervals vary by lab and population (healthy adults typically < ~10 µg/L; dialysis monitoring criteria differ). Renal insufficiency and dialysate/aluminum-containing drugs are major accumulation risks, and specimens are easily contaminated by the environment. If elevated, evaluate with renal function and see a doctor—do NOT self-chelate. For reference only, cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported serum aluminum unit.',
          empty_value: 'Please enter a serum aluminum value.',
          invalid_value: 'Please enter a valid numeric serum aluminum value.',
          non_positive_value: 'Serum aluminum value must be greater than 0.',
          value_out_of_range: `Serum aluminum must be between ${MIN_SERUM_ALUMINUM_UG_L}–${MAX_SERUM_ALUMINUM_UG_L} µg/L (${MIN_SERUM_ALUMINUM_NG_ML}–${MAX_SERUM_ALUMINUM_NG_ML} ng/mL, ${MIN_SERUM_ALUMINUM_UMOL_L}–${MAX_SERUM_ALUMINUM_UMOL_L} µmol/L).`,
        } as Record<SerumAluminumErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の判断に代わるものではありません・腎機能評価と受診を・自己キレート駆除厳禁',
        disclaimerBody:
          '基準範囲は検査機関や集団により異なります（健常成人の血清アルミニウムは約 10 µg/L 未満が多く、透析患者ではモニタリング基準の口径が異なります）。腎機能低下と透析液・アルミニウム含有薬剤（制酸薬・リン吸着薬等）が主な蓄積リスクであり、検体は環境汚染の影響を極めて受けやすい点に注意が必要です。高値時は腎機能と併せて医師の評価を受け、自己判断でアルミニウムキレート治療を行わないでください。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          healthy_5ug_l: '5.0 µg/L（健常目安）',
          boundary_10ug_l: '10.0 µg/L（0.371 µmol/L）',
          dialysis_20ng_ml: '20.0 ng/mL（透析監視目安）',
          watch_60ug_l: '60.0 µg/L（2.224 µmol/L）',
          high_3_706umol: '3.706 µmol/L（100 µg/L）',
          high_150ug_l: '150 µg/L（著明高値）',
        } as Record<SerumAluminumPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle: '血清アルミニウム（Al）単位換算（µg/L ↔ ng/mL ↔ µmol/L）',
        unitLabel: '血清アルミニウム 入力単位',
        inputLabel: '血清アルミニウム（Al）実測値',
        inputHint:
          unit === 'umol_l'
            ? `有効範囲: ${MIN_SERUM_ALUMINUM_UMOL_L}–${MAX_SERUM_ALUMINUM_UMOL_L} µmol/L · 1 µmol/L = ${SERUM_ALUMINUM_UG_L_PER_UMOL} µg/L = ${SERUM_ALUMINUM_UG_L_PER_UMOL} ng/mL`
            : `有効範囲: ${MIN_SERUM_ALUMINUM_UG_L}–${MAX_SERUM_ALUMINUM_UG_L} ${unit === 'ug_l' ? 'µg/L' : 'ng/mL'} · 1 µg/L = ${SERUM_ALUMINUM_NG_ML_PER_UG_L} ng/mL ≈ ${SERUM_ALUMINUM_UMOL_PER_UG_L.toFixed(4)} µmol/L`,
        resultsTitle: '換算結果と一般参考区分',
        factorLabels: {
          ug_l: `µmol/L × ${SERUM_ALUMINUM_UG_L_PER_UMOL}`,
          ng_ml: '1 ng/mL = 1 µg/L',
          umol_l: `1 µg/L ≈ ${SERUM_ALUMINUM_UMOL_PER_UG_L.toFixed(4)} µmol/L`,
        },
        spectrumTitle: '血清アルミニウム 参考スケール (µg/L・区間分割)',
        criticalWarningTitle:
          '血清アルミニウム上昇への注意 — 検体汚染確認・腎機能評価と受診・自己キレート厳禁',
        criticalWarningBody:
          '血清アルミニウムが 60.0 µg/L 以上（特に 100.0 µg/L 以上 / 3.706 µmol/L 以上）の場合は、微量元素専用採血管での再検による環境汚染除外、腎機能・透析液水質・アルミニウム含有製剤の確認を行い、速やかに医師を受診してください。自己判断でのキレート剤使用は厳禁です。',
        clinicalNoteTitle:
          '腎機能低下と透析液/Al含有薬の蓄積リスク・検体環境汚染の注意点',
        clinicalNoteBody:
          '健常な腎臓はアルミニウムを速やかに排泄しますが、腎不全・透析患者、透析液汚染、Al 含有制酸薬・リン吸着薬の長期使用では蓄積リスクが高まります。また環境中の Al 汚染を受けやすいため専用器具での採血が不可欠で、想定外の高値は汚染が原因の場合もあります。基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません。',
        bands: {
          general_typical: '健常者の目安範囲（< 10.0 µg/L）',
          mild_elevated: '健常上限超・透析モニタリング域（10.0–59.99 µg/L）',
          elevated_watch: '明らかな上昇・汚染/蓄積確認域（60.0–99.99 µg/L）',
          high_alert: '著明高値域（≥ 100.0 µg/L）',
        } as Record<SerumAluminumBand, string>,
        refSectionTitle:
          '血清アルミニウムの参考区分と対照表（検査機関・集団により異なる）',
        refSectionSubtitle:
          '健常人の血清アルミニウムは約 10 µg/L（約 0.371 µmol/L）未満が多く、透析患者では別口径のモニタリング基準（例：20 µg/L や 60 µg/L での精査）が用いられます。基準範囲は検査機関や集団により異なるため参考用であり、医師の判断に代わるものではありません。',
        tableTitle: '血清アルミニウム（Al）参考区分対照表',
        colCategory: '参考区分',
        colUgL: 'µg/L',
        colNgMl: 'ng/mL',
        colUmol: 'µmol/L',
        colNote: '補足説明（参考用）',
        rowLabels: {
          general_typical: '健常目安範囲',
          mild_elevated: '軽度〜中等度 / 透析監視',
          elevated_watch: '明らかな上昇域',
          high_alert: '著明高値域',
        } as Record<SerumAluminumBand, string>,
        rowNotes: {
          general_typical:
            '健常成人でよくみられる目安範囲（約 10 µg/L 未満、検査機関により < 6–10 µg/L 等）。腎機能障害や曝露歴がなければ通常大きな臨床的懸念は少ない水準です。',
          mild_elevated:
            '健常目安を上回る区分（10.0–59.99 µg/L）。透析患者では別口径の監視基準が適用され、採血汚染の除外や Al 含有薬剤の確認が推奨されます。',
          elevated_watch:
            '明らかな上昇域（60.0–99.99 µg/L）。微量元素専用採血で環境汚染を除外しつつ、腎機能・透析液・Al 含有制酸薬やリン吸着薬を確認し医師へ相談してください。',
          high_alert:
            '著明高値域（≥ 100.0 µg/L）。特に腎機能低下例では骨障害・小赤血球性貧血・脳症などのアルミニウム蓄積リスクが高く、早急に腎機能と併せて受診してください。自己キレート駆除は厳禁です。',
        } as Record<SerumAluminumBand, string>,
        formulaSectionTitle: '換算係数口径と臨床上の注意点',
        caveats: [
          {
            title: 'アルミニウム原子量（Al ≈ 26.98 g/mol）に基づく換算口径',
            desc: `アルミニウム原子量 ${AL_ATOMIC_WEIGHT} g/mol より、1 µg/L = 1 ng/mL = 1/${AL_ATOMIC_WEIGHT} ≈ ${SERUM_ALUMINUM_UMOL_PER_UG_L.toFixed(4)} µmol/L（常用約 0.0371 µmol/L）、逆に 1 µmol/L = ${SERUM_ALUMINUM_UG_L_PER_UMOL} µg/L = ${SERUM_ALUMINUM_UG_L_PER_UMOL} ng/mL です。`,
          },
          {
            title: '健常人 vs 透析患者のモニタリング口径差',
            desc: '健常人の血清アルミニウムは約 10 µg/L 未満が多い一方、透析患者では別の臨床監視基準・定期モニタリング口径が用いられます。',
          },
          {
            title: '腎機能不全・透析液/Al含有薬の蓄積リスクと検体環境汚染',
            desc: '腎機能低下、透析液汚染、Al 含有制酸薬・リン吸着薬が主な蓄積要因です。また環境中の Al による検体汚染が極めて起こりやすいため注意が必要です。',
          },
          {
            title: '腎機能と併せた受診評価・自己駆除禁止・検査機関差',
            desc: '上昇時は腎機能と併せて医師の診察を受け、自己判断でキレート剤等による駆除を行わないでください。基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません。',
          },
        ],
        reportTitle: 'DevToolBox 血清アルミニウム単位換算レポート',
        reportResultPrefix: '換算結果（血清アルミニウム Al）',
        reportBandPrefix: '一般参考区分',
        reportBasisLine: `換算係数口径: Al = ${AL_ATOMIC_WEIGHT} g/mol、1 µg/L = 1 ng/mL ≈ 0.0371 µmol/L（厳密値 1/${AL_ATOMIC_WEIGHT}）`,
        reportDisclaimer:
          '免責事項: 基準範囲は検査機関と集団（健常人は約 10 µg/L 未満が多く透析患者は別口径）により異なります。腎機能低下と透析液/Al 含有薬剤が主な蓄積リスクで、検体は環境汚染の影響を受けやすい指標です。上昇時は腎機能と併せて受診し自己駆除は行わないでください。参考用であり医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応の血清アルミニウム単位です。',
          empty_value: '血清アルミニウムの値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_SERUM_ALUMINUM_UG_L}–${MAX_SERUM_ALUMINUM_UG_L} µg/L（${MIN_SERUM_ALUMINUM_NG_ML}–${MAX_SERUM_ALUMINUM_NG_ML} ng/mL、${MIN_SERUM_ALUMINUM_UMOL_L}–${MAX_SERUM_ALUMINUM_UMOL_L} µmol/L）です。`,
        } as Record<SerumAluminumErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 升高须结合肾功能就医评估 · 切勿自行驱铝',
      disclaimerBody:
        '参考区间因实验室与人群而异（健康人血清铝多低于约 10 µg/L，而透析患者监测口径不同）。肾功能不全以及透析液、含铝药物（如含铝胃药/抗酸剂、磷结合剂或静脉制剂）是主要蓄积风险，且标本极易受环境铝污染干扰。若结果升高，须结合肾功能并排查污染与暴露源后就医评估，切勿自行服用驱铝/螯合药物。',
      presetsLabel: '快捷预设',
      presetNames: {
        healthy_5ug_l: '5.0 µg/L（健康常见）',
        boundary_10ug_l: '10.0 µg/L（0.371 µmol/L）',
        dialysis_20ng_ml: '20.0 ng/mL（透析监测参考）',
        watch_60ug_l: '60.0 µg/L（2.224 µmol/L）',
        high_3_706umol: '3.706 µmol/L（100 µg/L）',
        high_150ug_l: '150 µg/L（显著升高）',
      } as Record<SerumAluminumPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '血清铝三单位双向换算（µg/L ↔ ng/mL ↔ µmol/L）',
      unitLabel: '血清铝输入单位',
      inputLabel: '血清铝（Al）实测值',
      inputHint:
        unit === 'umol_l'
          ? `有效范围：${MIN_SERUM_ALUMINUM_UMOL_L}–${MAX_SERUM_ALUMINUM_UMOL_L} µmol/L · 1 µmol/L = ${SERUM_ALUMINUM_UG_L_PER_UMOL} µg/L = ${SERUM_ALUMINUM_UG_L_PER_UMOL} ng/mL`
          : `有效范围：${MIN_SERUM_ALUMINUM_UG_L}–${MAX_SERUM_ALUMINUM_UG_L} ${unit === 'ug_l' ? 'µg/L' : 'ng/mL'} · 1 µg/L = ${SERUM_ALUMINUM_NG_ML_PER_UG_L} ng/mL ≈ ${SERUM_ALUMINUM_UMOL_PER_UG_L.toFixed(4)} µmol/L`,
      resultsTitle: '换算结果与常见参考区间定位',
      factorLabels: {
        ug_l: `µmol/L × ${SERUM_ALUMINUM_UG_L_PER_UMOL}`,
        ng_ml: '1 ng/mL = 1 µg/L',
        umol_l: `1 µg/L ≈ ${SERUM_ALUMINUM_UMOL_PER_UG_L.toFixed(4)} µmol/L`,
      },
      spectrumTitle: '血清铝参考刻度 (µg/L·分段刻度)',
      criticalWarningTitle:
        '血清铝明显 / 显著升高提示 — 请排除标本污染、结合肾功能就医评估，切勿自行驱铝',
      criticalWarningBody:
        '血清铝达到 ≥ 60.0 µg/L（尤其 ≥ 100.0 µg/L 或 ≥ 3.706 µmol/L）须高度重视：一方面需用防污染微量元素专用采血管复测排除环境污染干扰，另一方面须结合肾功能检查、透析液水质与含铝药物（抗酸胃药、磷结合剂等）使用史及时就医。严禁自行购买使用螯合驱铝药物。',
      clinicalNoteTitle:
        '肾功能不全与透析液/含铝药物蓄积风险 · 样本极易受环境污染干扰',
      clinicalNoteBody:
        '正常肾脏可有效排出吸收的铝；肾功能不全或透析患者、透析用水/透析液异常以及长期大剂量使用含铝药物是主要蓄积风险。同时铝在灰尘、玻璃与普通采血耗材中普遍存在，样本极易受环境污染而假性升高。参考区间因实验室与人群而异，仅供参考，不能替代医生判断。',
      bands: {
        general_typical: '健康人常见范围（< 10.0 µg/L）',
        mild_elevated: '高于健康上限 / 透析监测关注区（10.0–59.99 µg/L）',
        elevated_watch: '明显升高 / 排查污染与蓄积区（60.0–99.99 µg/L）',
        high_alert: '显著升高区间（≥ 100.0 µg/L）',
      } as Record<SerumAluminumBand, string>,
      refSectionTitle:
        '血清铝常见参考区间提示与对照表（因实验室与人群而异）',
      refSectionSubtitle:
        '健康成人血清铝多低于约 10 µg/L（约 0.371 µmol/L），而透析患者监测口径不同（临床常对基线 > 20 µg/L 或 > 60 µg/L 重点随访复查）。下表仅为常见参考分层，不同实验室与人群差异较大，仅供参考，不能替代医生判断。',
      tableTitle: '血清铝（Al）常见参考分层对照表',
      colCategory: '参考分层',
      colUgL: 'µg/L',
      colNgMl: 'ng/mL',
      colUmol: 'µmol/L',
      colNote: '临床与采样提示（仅供参考）',
      rowLabels: {
        general_typical: '健康常见范围',
        mild_elevated: '高于健康 / 透析监测',
        elevated_watch: '明显升高排查区',
        high_alert: '显著升高区间',
      } as Record<SerumAluminumBand, string>,
      rowNotes: {
        general_typical:
          '健康人常见参考水平（多低于约 10 µg/L，部分机构采用 < 6–10 µg/L）。无肾功能异常或明显铝暴露史时通常风险较低。',
        mild_elevated:
          '高于健康人群常见上限（10.0–59.99 µg/L）。透析患者监测口径与健康人不同，建议结合肾功能、透析基线目标（如常关注 < 20 µg/L）及是否含铝用药综合评估，并注意排除采样污染。',
        elevated_watch:
          '明显升高区间（60.0–99.99 µg/L），建议严格采用无铝污染专用耗材复测，并排查肾功能、透析液水质及含铝胃药/磷结合剂等蓄积来源，及时就医。',
        high_alert:
          '显著升高区间（≥ 100.0 µg/L）。肾功能不全者尤须高度警惕铝蓄积导致的骨病、贫血或神经系统风险，须尽快结合肾功能就医评估，切勿自行驱铝。',
      } as Record<SerumAluminumBand, string>,
      formulaSectionTitle: '换算系数口径与临床注意事项',
      caveats: [
        {
          title: '基于铝原子量（Al ≈ 26.98 g/mol）的换算口径',
          desc: `按铝原子量约 ${AL_ATOMIC_WEIGHT} g/mol 计算：1 µg/L = 1 ng/mL = 1/${AL_ATOMIC_WEIGHT} ≈ ${SERUM_ALUMINUM_UMOL_PER_UG_L.toFixed(4)} µmol/L（常用约 0.0371 µmol/L）；反向 1 µmol/L = ${SERUM_ALUMINUM_UG_L_PER_UMOL} µg/L = ${SERUM_ALUMINUM_UG_L_PER_UMOL} ng/mL。`,
        },
        {
          title: '健康人多低于约 10 µg/L · 透析患者监测口径不同',
          desc: '健康成人血清铝多低于约 10 µg/L，而规律透析或肾病患者采用专门的监测阈值与随访口径，解读时不可混淆两类人群标准。',
        },
        {
          title: '肾功能不全与透析液/含铝药物风险 · 极易受环境污染',
          desc: '肾排泄障碍加上透析液或含铝药物是主要蓄积风险；同时标本极易受环境中铝尘、普通采血管或皮肤污染干扰，意外升高常需专管复测。',
        },
        {
          title: '结合肾功能就医评估 · 切勿自行驱铝 · 因机构而异',
          desc: '数值升高须结合肾功能、用药与透析情况就医评估，严禁自行使用驱铝螯合药物。参考区间因实验室与人群而异，仅供参考，不能替代医生判断。',
        },
      ],
      reportTitle: 'DevToolBox 血清铝单位换算报告',
      reportResultPrefix: '血清铝换算结果（Al）',
      reportBandPrefix: '常见参考分层定位',
      reportBasisLine: `换算系数口径：铝原子量 Al ≈ ${AL_ATOMIC_WEIGHT} g/mol，1 µg/L = 1 ng/mL ≈ 0.0371 µmol/L（精确值 1/${AL_ATOMIC_WEIGHT}）`,
      reportDisclaimer:
        '免责声明：参考区间因实验室与人群而异（健康人多低于约 10 µg/L、透析患者监测口径不同）。肾功能不全与透析液/含铝药物是主要蓄积风险，且样本极易受环境污染干扰；升高须结合肾功能就医评估、不要自行驱铝。仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的血清铝单位。',
        empty_value: '请输入血清铝数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '血清铝数值必须大于 0。',
        value_out_of_range: `请输入有效血清铝范围：${MIN_SERUM_ALUMINUM_UG_L}–${MAX_SERUM_ALUMINUM_UG_L} µg/L（${MIN_SERUM_ALUMINUM_NG_ML}–${MAX_SERUM_ALUMINUM_NG_ML} ng/mL，${MIN_SERUM_ALUMINUM_UMOL_L}–${MAX_SERUM_ALUMINUM_UMOL_L} µmol/L）。`,
      } as Record<SerumAluminumErrorCode, string>,
    }
  }, [language, unit])

  const handleUnitSwitch = (nextUnit: SerumAluminumUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertSerumAluminum(parsed, unit, nextUnit)
      setValue(formatInputForUnit(converted, nextUnit))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: SerumAluminumPreset) => {
    setUnit(preset.unit)
    setValue(preset.value)
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
  }

  const gaugePct = useMemo(() => {
    if (!data) return 0
    return computeGaugePct(data.rawUgL)
  }, [data])

  const reportText = useMemo(() => {
    if (!data) return ''
    return [
      ui.reportTitle,
      '------------------------------',
      `${ui.reportResultPrefix}:`,
      `  µg/L:   ${data.ugL.toFixed(2)} µg/L`,
      `  ng/mL:  ${data.ngMl.toFixed(2)} ng/mL`,
      `  µmol/L: ${data.umolL.toFixed(3)} µmol/L`,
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

            {/* Unit Selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.unitLabel}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {SERUM_ALUMINUM_UNIT_OPTIONS.map(opt => (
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
                htmlFor="serum-aluminum-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="serum-aluminum-value-input"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {SERUM_ALUMINUM_UNIT_OPTIONS.find(u => u.id === unit)?.label}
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
                      unit === 'ug_l'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      µg/L
                    </div>
                    <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.ugL.toFixed(2)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.ug_l}
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border p-3.5 ${
                      unit === 'ng_ml'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      ng/mL
                    </div>
                    <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.ngMl.toFixed(2)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.ng_ml}
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border p-3.5 ${
                      unit === 'umol_l'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      µmol/L
                    </div>
                    <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.umolL.toFixed(3)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.umol_l}
                    </div>
                  </div>
                </div>

                {/* Spectrum Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span>{ui.spectrumTitle}</span>
                    <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                      {data.ugL.toFixed(2)} µg/L ({data.ngMl.toFixed(2)} ng/mL ·{' '}
                      {data.umolL.toFixed(3)} µmol/L)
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
                {data.isHighAlert && (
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

                <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/25 p-3 text-xs text-amber-800 dark:text-amber-200">
                  <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <div className="font-semibold">{ui.clinicalNoteTitle}</div>
                    <p className="leading-relaxed">{ui.clinicalNoteBody}</p>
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
                    <th className="py-2 pr-3 font-medium">{ui.colUgL}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colNgMl}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colUmol}</th>
                    <th className="py-2 font-medium">{ui.colNote}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                  {SERUM_ALUMINUM_REFERENCE_RANGES.map(row => {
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
                          {row.ugLRange}
                        </td>
                        <td className="py-2.5 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                          {row.ngMlRange}
                        </td>
                        <td className="py-2.5 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                          {row.umolLRange}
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
