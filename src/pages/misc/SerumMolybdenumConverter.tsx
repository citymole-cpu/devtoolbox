import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  MAX_SERUM_MOLYBDENUM_NMOL_L,
  MAX_SERUM_MOLYBDENUM_UG_DL,
  MAX_SERUM_MOLYBDENUM_UG_L,
  MIN_SERUM_MOLYBDENUM_NMOL_L,
  MIN_SERUM_MOLYBDENUM_UG_DL,
  MIN_SERUM_MOLYBDENUM_UG_L,
  MO_ATOMIC_WEIGHT,
  SERUM_MOLYBDENUM_GENERAL_MAX_UG_L,
  SERUM_MOLYBDENUM_HIGH_MIN_UG_L,
  SERUM_MOLYBDENUM_NMOL_PER_UG_DL,
  SERUM_MOLYBDENUM_NMOL_PER_UG_L,
  SERUM_MOLYBDENUM_OCCUPATIONAL_WATCH_MIN_UG_L,
  SERUM_MOLYBDENUM_REFERENCE_RANGES,
  SERUM_MOLYBDENUM_UG_DL_PER_UG_L,
  SERUM_MOLYBDENUM_UG_L_PER_NMOL,
  SERUM_MOLYBDENUM_UG_L_PER_UG_DL,
  convertSerumMolybdenum,
  parseAndCalculateSerumMolybdenum,
  type SerumMolybdenumBand,
  type SerumMolybdenumErrorCode,
  type SerumMolybdenumUnit,
} from '../../lib/serumMolybdenumConverter'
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

interface SerumMolybdenumPreset {
  id:
    | 'typical_0_8ug_l'
    | 'boundary_2_0ug_l'
    | 'watch_0_35ug_dl'
    | 'occ_5_0ug_l'
    | 'high_208_45nmol'
    | 'high_30ug_l'
  unit: SerumMolybdenumUnit
  value: string
}

const PRESETS: readonly SerumMolybdenumPreset[] = [
  { id: 'typical_0_8ug_l', unit: 'ug_l', value: '0.8' },
  { id: 'boundary_2_0ug_l', unit: 'ug_l', value: '2.0' },
  { id: 'watch_0_35ug_dl', unit: 'ug_dl', value: '0.35' },
  { id: 'occ_5_0ug_l', unit: 'ug_l', value: '5.0' },
  { id: 'high_208_45nmol', unit: 'nmol_l', value: '208.45' },
  { id: 'high_30ug_l', unit: 'ug_l', value: '30' },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<SerumMolybdenumBand, string> = {
  general_typical:
    'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800',
  mild_watch:
    'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800',
  occupational_watch:
    'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/40 dark:text-orange-300 dark:border-orange-800',
  high_alert:
    'bg-red-100 text-red-900 border-red-300 dark:bg-red-950/60 dark:text-red-200 dark:border-red-800',
}

interface SpectrumSegment {
  band: SerumMolybdenumBand
  min: number
  max: number
  startPct: number
  widthPct: number
  color: string
  title: string
}

const SPECTRUM_MAX_DISPLAY_UG_L = 30

const SPECTRUM_SEGMENTS: readonly SpectrumSegment[] = [
  {
    band: 'general_typical',
    min: MIN_SERUM_MOLYBDENUM_UG_L,
    max: SERUM_MOLYBDENUM_GENERAL_MAX_UG_L,
    startPct: 0,
    widthPct: 24,
    color: 'bg-emerald-500',
    title: '< 2.00 µg/L',
  },
  {
    band: 'mild_watch',
    min: SERUM_MOLYBDENUM_GENERAL_MAX_UG_L,
    max: SERUM_MOLYBDENUM_OCCUPATIONAL_WATCH_MIN_UG_L,
    startPct: 24,
    widthPct: 26,
    color: 'bg-amber-400',
    title: '2.00 – 4.99 µg/L',
  },
  {
    band: 'occupational_watch',
    min: SERUM_MOLYBDENUM_OCCUPATIONAL_WATCH_MIN_UG_L,
    max: SERUM_MOLYBDENUM_HIGH_MIN_UG_L,
    startPct: 50,
    widthPct: 26,
    color: 'bg-orange-500',
    title: '5.00 – 19.99 µg/L',
  },
  {
    band: 'high_alert',
    min: SERUM_MOLYBDENUM_HIGH_MIN_UG_L,
    max: SPECTRUM_MAX_DISPLAY_UG_L,
    startPct: 76,
    widthPct: 24,
    color: 'bg-red-600',
    title: '≥ 20.00 µg/L',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '0.05' },
  { pct: 24, label: '2.0' },
  { pct: 50, label: '5.0' },
  { pct: 76, label: '20.0' },
  { pct: 100, label: '30+' },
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

const SERUM_MOLYBDENUM_UNIT_OPTIONS: readonly {
  id: SerumMolybdenumUnit
  label: string
}[] = [
  { id: 'ug_l', label: 'µg/L' },
  { id: 'ug_dl', label: 'µg/dL' },
  { id: 'nmol_l', label: 'nmol/L' },
]

function formatInputForUnit(val: number, unit: SerumMolybdenumUnit): string {
  if (unit === 'ug_l') return val.toFixed(2)
  if (unit === 'ug_dl') return val.toFixed(3)
  return val.toFixed(2)
}

export default function SerumMolybdenumConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<SerumMolybdenumUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateSerumMolybdenum({ value, unit }),
    [value, unit]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Cannot Replace Medical Judgment · Check Exposure & Never Self-Chelate',
        disclaimerBody:
          'Reference intervals vary by laboratory and population. Serum molybdenum is normally very low and susceptible to contamination from blood collection needles/tubes. Occupational exposure (alloy/stainless steel production, molybdenum-based catalysts, molybdenum disulfide lubricants) as well as diet and molybdenum-containing supplements can elevate levels. If elevated, investigate occupational exposure and consult a physician with your exposure history—do NOT attempt unsupervised chelation.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          typical_0_8ug_l: '0.8 µg/L (General Ref)',
          boundary_2_0ug_l: '2.0 µg/L (20.84 nmol/L)',
          watch_0_35ug_dl: '0.35 µg/dL (3.5 µg/L)',
          occ_5_0ug_l: '5.0 µg/L (Occupational Watch)',
          high_208_45nmol: '208.45 nmol/L (20 µg/L)',
          high_30ug_l: '30 µg/L (High Alert)',
        } as Record<SerumMolybdenumPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle:
          'Serum Molybdenum (Mo) Converter (µg/L ↔ µg/dL ↔ nmol/L)',
        unitLabel: 'Serum Molybdenum Input Unit',
        inputLabel: 'Serum Molybdenum (Mo) Value',
        inputHint:
          unit === 'ug_l'
            ? `Valid range: ${MIN_SERUM_MOLYBDENUM_UG_L}–${MAX_SERUM_MOLYBDENUM_UG_L} µg/L · 1 µg/L = ${SERUM_MOLYBDENUM_UG_DL_PER_UG_L} µg/dL ≈ ${SERUM_MOLYBDENUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`
            : unit === 'ug_dl'
              ? `Valid range: ${MIN_SERUM_MOLYBDENUM_UG_DL}–${MAX_SERUM_MOLYBDENUM_UG_DL} µg/dL · 1 µg/dL = ${SERUM_MOLYBDENUM_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_MOLYBDENUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
              : `Valid range: ${MIN_SERUM_MOLYBDENUM_NMOL_L}–${MAX_SERUM_MOLYBDENUM_NMOL_L} nmol/L · 1 nmol/L = ${SERUM_MOLYBDENUM_UG_L_PER_NMOL} µg/L`,
        resultsTitle: 'Converted Values & Common Reference Tier',
        factorLabels: {
          ug_l: `nmol/L × ${SERUM_MOLYBDENUM_UG_L_PER_NMOL}`,
          ug_dl: `µg/L × ${SERUM_MOLYBDENUM_UG_DL_PER_UG_L}`,
          nmol_l: `1 µg/L ≈ ${SERUM_MOLYBDENUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
        },
        spectrumTitle: 'Serum Molybdenum Reference Scale (µg/L, piecewise)',
        criticalWarningTitle:
          'Elevated Serum Molybdenum Alert — Check Occupational Exposure, Repeat with Trace-Element-Free Draw & See a Doctor',
        criticalWarningBody:
          'Serum molybdenum ≥ 5.0 µg/L (and especially ≥ 20.0 µg/L / ≥ 208.44 nmol/L) requires prompt review of occupational molybdenum exposure (alloy steelmaking, molybdenum catalysts, molybdenum disulfide lubricants) and supplement/dietary intake, repeat testing with trace-element-free blood collection, and medical evaluation with exposure history. Do NOT take unsupervised chelating agents.',
        clinicalNoteTitle:
          'Susceptible to Collection Contamination · Diet & Supplements Can Elevate Levels',
        clinicalNoteBody:
          'Serum molybdenum is normally very low, so stainless-steel needles, stoppers, or non-trace-element tubes can falsely elevate results. High dietary molybdenum or multimineral supplements can also raise serum levels. Always interpret alongside collection quality and exposure history. Reference intervals vary by lab and population; cannot replace medical judgment.',
        bands: {
          general_typical: 'Typical Unexposed Range (< 2.0 µg/L)',
          mild_watch: 'Mild Elevation / Watch Tier (2.0–4.99 µg/L)',
          occupational_watch: 'Occupational Watch Tier (5.0–19.99 µg/L)',
          high_alert: 'Marked Elevation / High Alert (≥ 20.0 µg/L)',
        } as Record<SerumMolybdenumBand, string>,
        refSectionTitle:
          'Serum Molybdenum Reference Prompts & Table (Varies by Lab & Population)',
        refSectionSubtitle:
          'In unexposed general populations, serum molybdenum is typically very low (many laboratories cite ~0.3–2.0 µg/L or < 2.0 µg/L). Because trace blood collection contamination, occupational exposure (alloy steel, catalysts, lubricants), and dietary/supplement intake can all raise serum molybdenum, always interpret results with collection quality and exposure history. Reference intervals vary by laboratory and population—for reference only and cannot replace medical judgment.',
        tableTitle: 'Serum Molybdenum (Mo) Reference Tier Table',
        colCategory: 'Reference Tier',
        colUgL: 'µg/L',
        colUgDl: 'µg/dL',
        colNmol: 'nmol/L',
        colNote: 'Clinical & Exposure Context (Reference Only)',
        rowLabels: {
          general_typical: 'Unexposed Baseline',
          mild_watch: 'Mild / Watch Tier',
          occupational_watch: 'Occupational Watch Tier',
          high_alert: 'High Alert Tier',
        } as Record<SerumMolybdenumBand, string>,
        rowNotes: {
          general_typical:
            'Typical background range for most unexposed general populations (< ~2.0 µg/L; many labs cite ~0.3–2.0 µg/L).',
          mild_watch:
            'Mildly above baseline (2.0–4.99 µg/L). Check for blood collection needle/tube contamination, molybdenum-containing multivitamins/supplements, high dietary intake, or low-level exposure; confirm with a trace-element-free draw.',
          occupational_watch:
            'Elevated watch range (5.0–19.99 µg/L). Review occupational molybdenum sources (alloy steel, catalysts, lubricants) and supplements, repeat with trace-element-free collection, and consult a physician.',
          high_alert:
            'Markedly elevated (≥ 20 µg/L). Promptly investigate occupational exposure and supplement/water sources, repeat with trace-element-free collection, pair with urinary molybdenum & exposure history, and seek medical evaluation. Never self-chelate.',
        } as Record<SerumMolybdenumBand, string>,
        formulaSectionTitle: 'Conversion Basis & Key Clinical Caveats',
        caveats: [
          {
            title: 'Atomic-Weight Conversion Basis (Mo ≈ 95.95 g/mol)',
            desc: `Calculated from molybdenum atomic weight (${MO_ATOMIC_WEIGHT.toFixed(2)} g/mol): 1 µg/L = ${SERUM_MOLYBDENUM_UG_DL_PER_UG_L} µg/dL = 1000/${MO_ATOMIC_WEIGHT.toFixed(2)} ≈ ${SERUM_MOLYBDENUM_NMOL_PER_UG_L.toFixed(2)} nmol/L (commonly ≈ 10.42 nmol/L); 1 µg/dL = ${SERUM_MOLYBDENUM_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_MOLYBDENUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L; conversely 1 nmol/L = ${SERUM_MOLYBDENUM_UG_L_PER_NMOL} µg/L = 0.009595 µg/dL.`,
          },
          {
            title: 'Low Baseline & Specimen Contamination Risk',
            desc: 'Normal serum molybdenum is very low, making samples susceptible to contamination from stainless-steel venipuncture needles, stoppers, or ordinary tubes. Confirm unexpected elevations with trace-element-free collection.',
          },
          {
            title: 'Occupational Exposure & Diet / Supplements',
            desc: 'Alloy steel production, molybdenum-based catalysts, and molybdenum disulfide lubricants are key occupational sources; dietary molybdenum and multimineral supplements can also elevate serum levels.',
          },
          {
            title: 'Medical Evaluation with Exposure History & Never Self-Chelate',
            desc: 'If elevated, investigate occupational sources and see a physician with your exposure and supplement history—never attempt unsupervised chelation. Reference intervals vary by lab and population; cannot replace medical judgment.',
          },
        ],
        reportTitle: 'DevToolBox Serum Molybdenum Conversion Report',
        reportResultPrefix: 'Converted Serum Molybdenum (Mo)',
        reportBandPrefix: 'Common Reference Tier',
        reportBasisLine: `Conversion Basis: Mo = ${MO_ATOMIC_WEIGHT.toFixed(2)} g/mol, 1 µg/L = 0.1 µg/dL ≈ 10.42 nmol/L (exact 1000/${MO_ATOMIC_WEIGHT.toFixed(2)})`,
        reportDisclaimer:
          'Disclaimer: Reference intervals vary by lab and population. Serum molybdenum is normally very low and susceptible to blood collection contamination; occupational exposure (alloy steel, catalysts, lubricants) and diet/supplements can also elevate levels. If elevated, investigate occupational exposure and consult a physician with exposure history—do NOT self-chelate. For reference only, cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported serum molybdenum unit.',
          empty_value: 'Please enter a serum molybdenum value.',
          invalid_value: 'Please enter a valid numeric serum molybdenum value.',
          non_positive_value: 'Serum molybdenum value must be greater than 0.',
          value_out_of_range: `Serum molybdenum must be between ${MIN_SERUM_MOLYBDENUM_UG_L}–${MAX_SERUM_MOLYBDENUM_UG_L} µg/L (${MIN_SERUM_MOLYBDENUM_UG_DL}–${MAX_SERUM_MOLYBDENUM_UG_DL} µg/dL, ${MIN_SERUM_MOLYBDENUM_NMOL_L}–${MAX_SERUM_MOLYBDENUM_NMOL_L} nmol/L).`,
        } as Record<SerumMolybdenumErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の判断に代わるものではありません・曝露確認と受診を・自己キレート厳禁',
        disclaimerBody:
          '基準範囲は検査機関や集団により異なります。血清モリブデンは通常極めて低値であり、採血針・採血管など採取器具による汚染を受けやすい項目です。また合金鋼製造・触媒・二硫化モリブデン潤滑剤等の職業曝露や食事・含モリブデンサプリメントでも上昇し得ます。高値時は職業曝露を確認して曝露歴とともに受診し、自己判断のキレート治療は行わないでください。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          typical_0_8ug_l: '0.8 µg/L（一般目安）',
          boundary_2_0ug_l: '2.0 µg/L（20.84 nmol/L）',
          watch_0_35ug_dl: '0.35 µg/dL（3.5 µg/L）',
          occ_5_0ug_l: '5.0 µg/L（職業確認域）',
          high_208_45nmol: '208.45 nmol/L（20 µg/L）',
          high_30ug_l: '30 µg/L（著明高値）',
        } as Record<SerumMolybdenumPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle:
          '血清モリブデン（Mo）単位換算（µg/L ↔ µg/dL ↔ nmol/L）',
        unitLabel: '血清モリブデン 入力単位',
        inputLabel: '血清モリブデン（Mo）実測値',
        inputHint:
          unit === 'ug_l'
            ? `有効範囲: ${MIN_SERUM_MOLYBDENUM_UG_L}–${MAX_SERUM_MOLYBDENUM_UG_L} µg/L · 1 µg/L = ${SERUM_MOLYBDENUM_UG_DL_PER_UG_L} µg/dL ≈ ${SERUM_MOLYBDENUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`
            : unit === 'ug_dl'
              ? `有効範囲: ${MIN_SERUM_MOLYBDENUM_UG_DL}–${MAX_SERUM_MOLYBDENUM_UG_DL} µg/dL · 1 µg/dL = ${SERUM_MOLYBDENUM_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_MOLYBDENUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
              : `有効範囲: ${MIN_SERUM_MOLYBDENUM_NMOL_L}–${MAX_SERUM_MOLYBDENUM_NMOL_L} nmol/L · 1 nmol/L = ${SERUM_MOLYBDENUM_UG_L_PER_NMOL} µg/L`,
        resultsTitle: '換算結果と一般参考区分',
        factorLabels: {
          ug_l: `nmol/L × ${SERUM_MOLYBDENUM_UG_L_PER_NMOL}`,
          ug_dl: `µg/L × ${SERUM_MOLYBDENUM_UG_DL_PER_UG_L}`,
          nmol_l: `1 µg/L ≈ ${SERUM_MOLYBDENUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
        },
        spectrumTitle: '血清モリブデン 参考スケール (µg/L・区間分割)',
        criticalWarningTitle:
          '血清モリブデン上昇への注意 — 職業曝露確認・微量元素専用採血での再検と受診を（自己キレート厳禁）',
        criticalWarningBody:
          '血清モリブデンが 5.0 µg/L 以上（特に 20.0 µg/L 以上 / 208.44 nmol/L 以上）の場合は、合金鋼・モリブデン触媒・二硫化モリブデン潤滑剤等の職業曝露やサプリメント・食事摂取を速やかに確認し、微量元素専用採血管での再検と曝露歴を添えた受診を行ってください。自己判断でのキレート剤服用は厳禁です。',
        clinicalNoteTitle:
          '採血器具の汚染を受けやすい · 食事やサプリメントでも上昇し得ます',
        clinicalNoteBody:
          '血清モリブデンは通常きわめて低値のため、ステンレス製採血針・ゴム栓・一般採血管によるコンタミネーションで偽高値になりやすいです。また高摂取の食事や含モリブデンマルチミネラルサプリメントでも上昇するため、予想外の高値は専用採血での再検と曝露歴で評価してください。基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません。',
        bands: {
          general_typical: '非曝露一般集団の目安範囲（< 2.0 µg/L）',
          mild_watch: '軽度上昇・経過確認域（2.0–4.99 µg/L）',
          occupational_watch: '職業曝露確認域（5.0–19.99 µg/L）',
          high_alert: '著明高値警戒域（≥ 20.0 µg/L）',
        } as Record<SerumMolybdenumBand, string>,
        refSectionTitle:
          '血清モリブデンの一般参考区分と対照表（検査機関・集団により異なる）',
        refSectionSubtitle:
          '非曝露の一般集団では血清モリブデンは極めて低値（多くの検査機関で 0.3–2.0 µg/L または < 2.0 µg/L 目安）です。採血器具汚染、合金鋼・触媒・潤滑剤などの職業曝露、食事・サプリメント摂取のいずれも数値に影響するため、採血条件と曝露歴を併せて解釈してください。基準範囲は検査機関・集団により異なるため参考用であり、医師の判断に代わるものではありません。',
        tableTitle: '血清モリブデン（Mo）参考区分対照表',
        colCategory: '参考区分',
        colUgL: 'µg/L',
        colUgDl: 'µg/dL',
        colNmol: 'nmol/L',
        colNote: '臨床・曝露上の補足（参考用）',
        rowLabels: {
          general_typical: '非曝露目安範囲',
          mild_watch: '軽度上昇・確認域',
          occupational_watch: '職業曝露確認域',
          high_alert: '著明高値警戒域',
        } as Record<SerumMolybdenumBand, string>,
        rowNotes: {
          general_typical:
            '非曝露の一般成人でよくみられる背景水準（約 2.0 µg/L 未満、多くは 0.3–2.0 µg/L）。',
          mild_watch:
            '一般背景をやや上回る区分（2.0–4.99 µg/L）。採血針・採血管の汚染、含モリブデンサプリメント・高摂取食事、軽微な曝露を確認し、必要に応じ専用採血で再検してください。',
          occupational_watch:
            '職業曝露・摂取源の確認を要する水準（5.0–19.99 µg/L）。合金鋼・触媒・潤滑剤作業の曝露やサプリメントを確認し、微量元素専用採血で再検・受診してください。',
          high_alert:
            '著明高値域（≥ 20 µg/L）。早急に職業曝露源とサプリメント・飲料水を確認し、専用採血での再検・尿中モリブデン評価・曝露歴を添えて受診してください。自己キレート排泄は厳禁です。',
        } as Record<SerumMolybdenumBand, string>,
        formulaSectionTitle: '換算係数口径と臨床上の注意点',
        caveats: [
          {
            title: 'モリブデン原子量（Mo ≈ 95.95 g/mol）に基づく換算口径',
            desc: `モリブデン原子量 ${MO_ATOMIC_WEIGHT.toFixed(2)} g/mol より、1 µg/L = ${SERUM_MOLYBDENUM_UG_DL_PER_UG_L} µg/dL = 1000/${MO_ATOMIC_WEIGHT.toFixed(2)} ≈ ${SERUM_MOLYBDENUM_NMOL_PER_UG_L.toFixed(2)} nmol/L（常用約 10.42 nmol/L）、1 µg/dL = ${SERUM_MOLYBDENUM_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_MOLYBDENUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L、逆に 1 nmol/L = ${SERUM_MOLYBDENUM_UG_L_PER_NMOL} µg/L = 0.009595 µg/dL です。`,
          },
          {
            title: '低基礎値と採血器具による汚染リスク',
            desc: '血清モリブデンの基礎濃度は非常に低いため、ステンレス針・ゴム栓・通常採血管由来の微量汚染で容易に高値となります。予想外の結果は微量元素専用採血で再検してください。',
          },
          {
            title: '職業曝露と食事・サプリメントの影響',
            desc: '合金鋼・ステンレス鋼製造、モリブデン系触媒、二硫化モリブデン潤滑剤等の職業曝露に加え、食事や含モリブデンマルチミネラルサプリメント摂取でも血清濃度が上昇します。',
          },
          {
            title: '曝露歴を踏まえた受診評価・自己キレート厳禁',
            desc: '高値時は職業曝露を確認し、曝露歴・サプリ歴を添えて受診してください。自己判断のキレート排泄は厳禁です。基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません。',
          },
        ],
        reportTitle: 'DevToolBox 血清モリブデン単位換算レポート',
        reportResultPrefix: '換算結果（血清モリブデン Mo）',
        reportBandPrefix: '一般参考区分',
        reportBasisLine: `換算係数口径: Mo = ${MO_ATOMIC_WEIGHT.toFixed(2)} g/mol、1 µg/L = 0.1 µg/dL ≈ 10.42 nmol/L（厳密値 1000/${MO_ATOMIC_WEIGHT.toFixed(2)}）`,
        reportDisclaimer:
          '免責事項: 基準範囲は検査機関・集団により異なります。血清モリブデンは通常極めて低く採血器具汚染を受けやすいほか、合金鋼・触媒・潤滑剤等の職業曝露や食事・サプリメントでも上昇します。上昇時は職業曝露を確認し曝露歴とともに受診し、自己キレート排泄は行わないでください。参考用であり医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応の血清モリブデン単位です。',
          empty_value: '血清モリブデンの値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_SERUM_MOLYBDENUM_UG_L}–${MAX_SERUM_MOLYBDENUM_UG_L} µg/L（${MIN_SERUM_MOLYBDENUM_UG_DL}–${MAX_SERUM_MOLYBDENUM_UG_DL} µg/dL、${MIN_SERUM_MOLYBDENUM_NMOL_L}–${MAX_SERUM_MOLYBDENUM_NMOL_L} nmol/L）です。`,
        } as Record<SerumMolybdenumErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 升高须查职业暴露并就医 · 切勿自行排钼',
      disclaimerBody:
        '参考区间因实验室与人群而异。血清钼在正常人群中通常很低，且极易受不锈钢采血针、胶塞或普通采血管污染；同时钼职业接触（合金钢与不锈钢冶炼、钼系催化剂、二硫化钼润滑剂等）与膳食/含钼膳食补充剂摄入均可使结果升高。若数值升高，须排查职业暴露并结合暴露史就医评估，切勿自行购买或使用排钼/螯合药物。',
      presetsLabel: '快捷预设',
      presetNames: {
        typical_0_8ug_l: '0.8 µg/L（一般常见）',
        boundary_2_0ug_l: '2.0 µg/L（20.84 nmol/L）',
        watch_0_35ug_dl: '0.35 µg/dL（3.5 µg/L）',
        occ_5_0ug_l: '5.0 µg/L（职业关注区）',
        high_208_45nmol: '208.45 nmol/L（20 µg/L）',
        high_30ug_l: '30 µg/L（显著升高）',
      } as Record<SerumMolybdenumPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '血清钼三单位双向换算（µg/L ↔ µg/dL ↔ nmol/L）',
      unitLabel: '血清钼输入单位',
      inputLabel: '血清钼（Mo）实测值',
      inputHint:
        unit === 'ug_l'
          ? `有效范围：${MIN_SERUM_MOLYBDENUM_UG_L}–${MAX_SERUM_MOLYBDENUM_UG_L} µg/L · 1 µg/L = ${SERUM_MOLYBDENUM_UG_DL_PER_UG_L} µg/dL ≈ ${SERUM_MOLYBDENUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`
          : unit === 'ug_dl'
            ? `有效范围：${MIN_SERUM_MOLYBDENUM_UG_DL}–${MAX_SERUM_MOLYBDENUM_UG_DL} µg/dL · 1 µg/dL = ${SERUM_MOLYBDENUM_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_MOLYBDENUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
            : `有效范围：${MIN_SERUM_MOLYBDENUM_NMOL_L}–${MAX_SERUM_MOLYBDENUM_NMOL_L} nmol/L · 1 nmol/L = ${SERUM_MOLYBDENUM_UG_L_PER_NMOL} µg/L`,
      resultsTitle: '换算结果与常见参考区间定位',
      factorLabels: {
        ug_l: `nmol/L × ${SERUM_MOLYBDENUM_UG_L_PER_NMOL}`,
        ug_dl: `µg/L × ${SERUM_MOLYBDENUM_UG_DL_PER_UG_L}`,
        nmol_l: `1 µg/L ≈ ${SERUM_MOLYBDENUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
      },
      spectrumTitle: '血清钼参考刻度 (µg/L·分段刻度)',
      criticalWarningTitle:
        '血清钼明显 / 显著升高提示 — 请排查职业暴露、专用管复查并结合暴露史就医 · 切勿自行排钼',
      criticalWarningBody:
        '血清钼达到 ≥ 5.0 µg/L（尤其 ≥ 20.0 µg/L 或 ≥ 208.44 nmol/L）须高度重视，请尽快排查钼职业接触源（合金钢/不锈钢生产、钼催化剂、二硫化钼润滑剂等）与含钼膳食补充剂/高钼饮食史，排除采血污染后使用微量元素专用采血管复查，并携带职业及暴露史及时就医评估。严禁自行购买或使用螯合排钼药物。',
      clinicalNoteTitle:
        '易受采血器具污染 · 职业接触与膳食/补充剂均可影响',
      clinicalNoteBody:
        '正常人血清钼浓度通常很低，普通不锈钢针头、胶塞或非微量元素专用管易引入外源性污染导致假性升高；此外膳食摄入与含钼复合矿物质补充剂、钼职业接触亦可使血清钼上升。判读须结合采血规范、膳食/补充剂及暴露史。参考区间因实验室与人群而异，仅供参考，不能替代医生判断。',
      bands: {
        general_typical: '一般非暴露常见范围（< 2.0 µg/L）',
        mild_watch: '轻度升高 / 关注复查区（2.0–4.99 µg/L）',
        occupational_watch: '职业接触关注区（5.0–19.99 µg/L）',
        high_alert: '显著升高 / 高警戒区间（≥ 20.0 µg/L）',
      } as Record<SerumMolybdenumBand, string>,
      refSectionTitle:
        '血清钼常见参考区间提示与对照表（因实验室与人群而异）',
      refSectionSubtitle:
        '一般无明确钼暴露人群血清钼通常很低（多数实验室参考约 0.3–2.0 µg/L 或 < 2.0 µg/L）。由于采血器具污染、钼职业接触（合金钢、催化剂、润滑剂）以及膳食/含钼补充剂摄入均会影响检测值，判读时须核对采样规范与暴露史。下表仅为常见参考分层，不同实验室与人群差异较大，仅供参考，不能替代医生判断。',
      tableTitle: '血清钼（Mo）常见参考分层对照表',
      colCategory: '参考分层',
      colUgL: 'µg/L',
      colUgDl: 'µg/dL',
      colNmol: 'nmol/L',
      colNote: '临床与暴露提示（仅供参考）',
      rowLabels: {
        general_typical: '一般常见范围',
        mild_watch: '轻度升高关注区',
        occupational_watch: '职业关注区',
        high_alert: '显著升高警戒区',
      } as Record<SerumMolybdenumBand, string>,
      rowNotes: {
        general_typical:
          '一般非职业暴露人群常见背景范围（通常很低，多 < 2.0 µg/L，常见实验室参考约 0.3–2.0 µg/L）。',
        mild_watch:
          '略高于一般背景（2.0–4.99 µg/L）。须重点排查不锈钢采血针/胶塞等采血污染、含钼膳食补充剂或高钼膳食及低水平接触，必要时用微量元素专用管复查。',
        occupational_watch:
          '进入职业接触重点关注区间（5.0–19.99 µg/L）。须排查合金钢、催化剂、二硫化钼润滑剂等职业暴露及补充剂史，使用微量元素专用管复查，并结合暴露史就医评估。',
        high_alert:
          '显著升高警戒区（≥ 20 µg/L）。须尽快排查并脱离钼职业暴露源及补充剂/高钼水源，专用管复查并配合尿钼及暴露史及时就医评估，切勿自行排钼。',
      } as Record<SerumMolybdenumBand, string>,
      formulaSectionTitle: '换算系数口径与临床注意事项',
      caveats: [
        {
          title: '基于钼原子量（Mo ≈ 95.95 g/mol）的换算口径',
          desc: `按钼原子量 ${MO_ATOMIC_WEIGHT.toFixed(2)} g/mol 计算：1 µg/L = ${SERUM_MOLYBDENUM_UG_DL_PER_UG_L} µg/dL = 1000/${MO_ATOMIC_WEIGHT.toFixed(2)} ≈ ${SERUM_MOLYBDENUM_NMOL_PER_UG_L.toFixed(2)} nmol/L（常用约 10.42 nmol/L），1 µg/dL = ${SERUM_MOLYBDENUM_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_MOLYBDENUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L；反向 1 nmol/L = ${SERUM_MOLYBDENUM_UG_L_PER_NMOL} µg/L = 0.009595 µg/dL。`,
        },
        {
          title: '本底通常很低且易受采血污染',
          desc: '正常血清钼通常在较低水平，普通不锈钢采血针、采血管胶塞或环境粉尘均可导致样本污染假性升高。意外升高建议使用无金属/微量元素专用管复查。',
        },
        {
          title: '职业接触与膳食/补充剂影响',
          desc: '合金钢/不锈钢生产、钼系催化剂、二硫化钼润滑剂等职业接触，以及日常膳食差异与含钼复合维生素/矿物质补充剂，均可影响血清钼水平。',
        },
        {
          title: '结合暴露史就医评估 · 切勿自行排钼',
          desc: '发现血清钼升高须排查职业暴露并结合暴露史与症状就医评估，切勿自行服用排钼螯合剂。参考区间因实验室与人群而异，仅供参考，不能替代医生判断。',
        },
      ],
      reportTitle: 'DevToolBox 血清钼单位换算报告',
      reportResultPrefix: '血清钼换算结果（Mo）',
      reportBandPrefix: '常见参考分层定位',
      reportBasisLine: `换算系数口径：钼原子量 Mo ≈ ${MO_ATOMIC_WEIGHT.toFixed(2)} g/mol，1 µg/L = 0.1 µg/dL ≈ 10.42 nmol/L（精确值 1000/${MO_ATOMIC_WEIGHT.toFixed(2)}）`,
      reportDisclaimer:
        '免责声明：参考区间因实验室与人群而异。血清钼通常很低且易受采血污染，钼职业接触（合金钢、催化剂、润滑剂）与膳食/补充剂摄入亦可使结果升高；升高须查职业暴露并结合暴露史就医、切勿自行排钼。仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的血清钼单位。',
        empty_value: '请输入血清钼数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '血清钼数值必须大于 0。',
        value_out_of_range: `请输入有效血清钼范围：${MIN_SERUM_MOLYBDENUM_UG_L}–${MAX_SERUM_MOLYBDENUM_UG_L} µg/L（${MIN_SERUM_MOLYBDENUM_UG_DL}–${MAX_SERUM_MOLYBDENUM_UG_DL} µg/dL，${MIN_SERUM_MOLYBDENUM_NMOL_L}–${MAX_SERUM_MOLYBDENUM_NMOL_L} nmol/L）。`,
      } as Record<SerumMolybdenumErrorCode, string>,
    }
  }, [language, unit])

  const handleUnitSwitch = (nextUnit: SerumMolybdenumUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertSerumMolybdenum(parsed, unit, nextUnit)
      setValue(formatInputForUnit(converted, nextUnit))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: SerumMolybdenumPreset) => {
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
      `  µg/dL:  ${data.ugDl.toFixed(3)} µg/dL`,
      `  nmol/L: ${data.nmolL.toFixed(2)} nmol/L`,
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
                {SERUM_MOLYBDENUM_UNIT_OPTIONS.map(opt => (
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
                htmlFor="serum-molybdenum-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="serum-molybdenum-value-input"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {
                    SERUM_MOLYBDENUM_UNIT_OPTIONS.find(u => u.id === unit)
                      ?.label
                  }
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
                      unit === 'ug_dl'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      µg/dL
                    </div>
                    <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.ugDl.toFixed(3)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.ug_dl}
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border p-3.5 ${
                      unit === 'nmol_l'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      nmol/L
                    </div>
                    <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.nmolL.toFixed(2)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.nmol_l}
                    </div>
                  </div>
                </div>

                {/* Spectrum Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span>{ui.spectrumTitle}</span>
                    <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                      {data.ugL.toFixed(2)} µg/L ({data.ugDl.toFixed(3)} µg/dL ·{' '}
                      {data.nmolL.toFixed(2)} nmol/L)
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
                {data.isOccupationalWatchOrAbove && (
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
                    <th className="py-2 pr-3 font-medium">{ui.colUgDl}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colNmol}</th>
                    <th className="py-2 font-medium">{ui.colNote}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                  {SERUM_MOLYBDENUM_REFERENCE_RANGES.map(row => {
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
                          {row.ugDlRange}
                        </td>
                        <td className="py-2.5 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                          {row.nmolLRange}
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
