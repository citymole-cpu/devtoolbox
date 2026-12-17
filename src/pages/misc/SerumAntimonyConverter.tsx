import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  MAX_SERUM_ANTIMONY_NMOL_L,
  MAX_SERUM_ANTIMONY_UG_DL,
  MAX_SERUM_ANTIMONY_UG_L,
  MIN_SERUM_ANTIMONY_NMOL_L,
  MIN_SERUM_ANTIMONY_UG_DL,
  MIN_SERUM_ANTIMONY_UG_L,
  SB_ATOMIC_WEIGHT,
  SERUM_ANTIMONY_GENERAL_MAX_UG_L,
  SERUM_ANTIMONY_HIGH_MIN_UG_L,
  SERUM_ANTIMONY_NMOL_PER_UG_DL,
  SERUM_ANTIMONY_NMOL_PER_UG_L,
  SERUM_ANTIMONY_OCCUPATIONAL_WATCH_MIN_UG_L,
  SERUM_ANTIMONY_REFERENCE_RANGES,
  SERUM_ANTIMONY_UG_DL_PER_UG_L,
  SERUM_ANTIMONY_UG_L_PER_NMOL,
  SERUM_ANTIMONY_UG_L_PER_UG_DL,
  convertSerumAntimony,
  parseAndCalculateSerumAntimony,
  type SerumAntimonyBand,
  type SerumAntimonyErrorCode,
  type SerumAntimonyUnit,
} from '../../lib/serumAntimonyConverter'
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

interface SerumAntimonyPreset {
  id:
    | 'typical_0_3ug_l'
    | 'boundary_1_0ug_l'
    | 'watch_0_25ug_dl'
    | 'occ_5_0ug_l'
    | 'high_164_26nmol'
    | 'high_50ug_l'
  unit: SerumAntimonyUnit
  value: string
}

const PRESETS: readonly SerumAntimonyPreset[] = [
  { id: 'typical_0_3ug_l', unit: 'ug_l', value: '0.3' },
  { id: 'boundary_1_0ug_l', unit: 'ug_l', value: '1.0' },
  { id: 'watch_0_25ug_dl', unit: 'ug_dl', value: '0.25' },
  { id: 'occ_5_0ug_l', unit: 'ug_l', value: '5.0' },
  { id: 'high_164_26nmol', unit: 'nmol_l', value: '164.26' },
  { id: 'high_50ug_l', unit: 'ug_l', value: '50' },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<SerumAntimonyBand, string> = {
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
  band: SerumAntimonyBand
  min: number
  max: number
  startPct: number
  widthPct: number
  color: string
  title: string
}

const SPECTRUM_MAX_DISPLAY_UG_L = 50

const SPECTRUM_SEGMENTS: readonly SpectrumSegment[] = [
  {
    band: 'general_typical',
    min: MIN_SERUM_ANTIMONY_UG_L,
    max: SERUM_ANTIMONY_GENERAL_MAX_UG_L,
    startPct: 0,
    widthPct: 24,
    color: 'bg-emerald-500',
    title: '< 1.00 µg/L',
  },
  {
    band: 'mild_watch',
    min: SERUM_ANTIMONY_GENERAL_MAX_UG_L,
    max: SERUM_ANTIMONY_OCCUPATIONAL_WATCH_MIN_UG_L,
    startPct: 24,
    widthPct: 26,
    color: 'bg-amber-400',
    title: '1.00 – 4.99 µg/L',
  },
  {
    band: 'occupational_watch',
    min: SERUM_ANTIMONY_OCCUPATIONAL_WATCH_MIN_UG_L,
    max: SERUM_ANTIMONY_HIGH_MIN_UG_L,
    startPct: 50,
    widthPct: 26,
    color: 'bg-orange-500',
    title: '5.00 – 19.99 µg/L',
  },
  {
    band: 'high_alert',
    min: SERUM_ANTIMONY_HIGH_MIN_UG_L,
    max: SPECTRUM_MAX_DISPLAY_UG_L,
    startPct: 76,
    widthPct: 24,
    color: 'bg-red-600',
    title: '≥ 20.00 µg/L',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '0.01' },
  { pct: 24, label: '1.0' },
  { pct: 50, label: '5.0' },
  { pct: 76, label: '20.0' },
  { pct: 100, label: '50+' },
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

const SERUM_ANTIMONY_UNIT_OPTIONS: readonly {
  id: SerumAntimonyUnit
  label: string
}[] = [
  { id: 'ug_l', label: 'µg/L' },
  { id: 'ug_dl', label: 'µg/dL' },
  { id: 'nmol_l', label: 'nmol/L' },
]

function formatInputForUnit(val: number, unit: SerumAntimonyUnit): string {
  if (unit === 'ug_l') return val.toFixed(2)
  if (unit === 'ug_dl') return val.toFixed(3)
  return val.toFixed(2)
}

export default function SerumAntimonyConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<SerumAntimonyUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateSerumAntimony({ value, unit }),
    [value, unit]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Cannot Replace Medical Judgment · Check Occupational & Medication Exposure · Never Self-Chelate',
        disclaimerBody:
          'Reference intervals vary by laboratory and population. Serum antimony is normally very low; both occupational exposure (flame retardants, metal alloys, semiconductors) and antimony-containing medications (such as pentavalent antimonial antiparasitic drugs) can elevate blood antimony. If elevated, investigate occupational and medication exposure, confirm with trace-element-free collection if needed, and consult a physician with your exposure history—do NOT attempt unsupervised chelation.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          typical_0_3ug_l: '0.3 µg/L (General Ref)',
          boundary_1_0ug_l: '1.0 µg/L (8.21 nmol/L)',
          watch_0_25ug_dl: '0.25 µg/dL (2.5 µg/L)',
          occ_5_0ug_l: '5.0 µg/L (Occupational/Drug Watch)',
          high_164_26nmol: '164.26 nmol/L (20 µg/L)',
          high_50ug_l: '50 µg/L (High Alert)',
        } as Record<SerumAntimonyPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle:
          'Serum Antimony (Sb) Converter (µg/L ↔ µg/dL ↔ nmol/L)',
        unitLabel: 'Serum Antimony Input Unit',
        inputLabel: 'Serum Antimony (Sb) Value',
        inputHint:
          unit === 'ug_l'
            ? `Valid range: ${MIN_SERUM_ANTIMONY_UG_L}–${MAX_SERUM_ANTIMONY_UG_L} µg/L · 1 µg/L = ${SERUM_ANTIMONY_UG_DL_PER_UG_L} µg/dL ≈ ${SERUM_ANTIMONY_NMOL_PER_UG_L.toFixed(2)} nmol/L`
            : unit === 'ug_dl'
              ? `Valid range: ${MIN_SERUM_ANTIMONY_UG_DL}–${MAX_SERUM_ANTIMONY_UG_DL} µg/dL · 1 µg/dL = ${SERUM_ANTIMONY_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_ANTIMONY_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
              : `Valid range: ${MIN_SERUM_ANTIMONY_NMOL_L}–${MAX_SERUM_ANTIMONY_NMOL_L} nmol/L · 1 nmol/L = ${SERUM_ANTIMONY_UG_L_PER_NMOL} µg/L`,
        resultsTitle: 'Converted Values & Common Reference Tier',
        factorLabels: {
          ug_l: `nmol/L × ${SERUM_ANTIMONY_UG_L_PER_NMOL}`,
          ug_dl: `µg/L × ${SERUM_ANTIMONY_UG_DL_PER_UG_L}`,
          nmol_l: `1 µg/L ≈ ${SERUM_ANTIMONY_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
        },
        spectrumTitle: 'Serum Antimony Reference Scale (µg/L, piecewise)',
        criticalWarningTitle:
          'Elevated Serum Antimony Alert — Check Occupational & Medication Exposure and See a Doctor (Never Self-Chelate)',
        criticalWarningBody:
          'Serum antimony ≥ 5.0 µg/L (and especially ≥ 20.0 µg/L / ≥ 164.26 nmol/L) requires prompt review of occupational antimony exposure (flame retardants, metal alloys, semiconductors) as well as antimony-containing medications (such as pentavalent antimonial antiparasitic therapy), repeat testing with trace-element-free collection if contamination is possible, and medical evaluation with urinary antimony and exposure history. Do NOT take unsupervised chelating agents.',
        clinicalNoteTitle:
          'Normally Very Low · Distinguish Occupational vs. Medication Exposure & Sb(III)/Sb(V)',
        clinicalNoteBody:
          'Unexposed serum antimony is typically very low (< 1.0 µg/L). Total serum antimony does not distinguish trivalent Sb(III) from pentavalent Sb(V), which differ in toxicity, and specimen contamination from collection tubes/needles can also raise readings. Reference intervals vary by lab and population; cannot replace medical judgment.',
        bands: {
          general_typical: 'Typical Unexposed Range (< 1.0 µg/L)',
          mild_watch: 'Mild Elevation / Watch Tier (1.0–4.99 µg/L)',
          occupational_watch:
            'Occupational / Medication Watch Tier (5.0–19.99 µg/L)',
          high_alert: 'Marked Elevation / High Alert (≥ 20.0 µg/L)',
        } as Record<SerumAntimonyBand, string>,
        refSectionTitle:
          'Serum Antimony Reference Prompts & Table (Varies by Lab & Population)',
        refSectionSubtitle:
          'In unexposed general populations, serum antimony is normally very low (commonly < 1.0 µg/L, varying by assay sensitivity and region). Both occupational exposure (flame retardants, alloys, semiconductors) and antimony-containing drugs (e.g., pentavalent antimonial antiparasitics) can elevate blood antimony, so interpret results alongside collection quality and exposure history. Reference intervals vary by laboratory and population—for reference only and cannot replace medical judgment.',
        tableTitle: 'Serum Antimony (Sb) Reference Tier Table',
        colCategory: 'Reference Tier',
        colUgL: 'µg/L',
        colUgDl: 'µg/dL',
        colNmol: 'nmol/L',
        colNote: 'Clinical & Exposure Context (Reference Only)',
        rowLabels: {
          general_typical: 'Unexposed Baseline',
          mild_watch: 'Mild / Watch Tier',
          occupational_watch: 'Occupational / Drug Watch',
          high_alert: 'High Alert Tier',
        } as Record<SerumAntimonyBand, string>,
        rowNotes: {
          general_typical:
            'Typical background range for unexposed general populations (< ~1.0 µg/L; varies by assay and region).',
          mild_watch:
            'Mildly above typical baseline (1.0–4.99 µg/L). Check for blood collection tube/needle contamination, dietary/environmental intake, or low-level occupational/medication exposure; confirm with trace-element-free draw if unexpected.',
          occupational_watch:
            'Watch range for exposure (5.0–19.99 µg/L). Review occupational antimony exposure (flame retardants, alloys, semiconductors) and antimony-containing drugs (e.g., pentavalent antimonials), and consult a physician with exposure history.',
          high_alert:
            'Markedly elevated (≥ 20 µg/L). Promptly investigate occupational exposure and antimony-containing medications, pair with urinary antimony & exposure history for medical evaluation. Never self-chelate.',
        } as Record<SerumAntimonyBand, string>,
        formulaSectionTitle: 'Conversion Basis & Key Clinical Caveats',
        caveats: [
          {
            title: 'Atomic-Weight Conversion Basis (Sb ≈ 121.76 g/mol)',
            desc: `Calculated from antimony atomic weight (${SB_ATOMIC_WEIGHT.toFixed(2)} g/mol): 1 µg/L = ${SERUM_ANTIMONY_UG_DL_PER_UG_L} µg/dL = 1000/${SB_ATOMIC_WEIGHT.toFixed(2)} ≈ ${SERUM_ANTIMONY_NMOL_PER_UG_L.toFixed(2)} nmol/L (commonly ≈ 8.21 nmol/L); 1 µg/dL = ${SERUM_ANTIMONY_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_ANTIMONY_NMOL_PER_UG_DL.toFixed(2)} nmol/L; conversely 1 nmol/L = ${SERUM_ANTIMONY_UG_L_PER_NMOL} µg/L = 0.012176 µg/dL.`,
          },
          {
            title:
              'Occupational Exposure (Flame Retardants, Alloys, Semiconductors)',
            desc: 'Serum antimony is usually very low in the general population; occupational exposure in flame-retardant (antimony trioxide) compounding, metal alloys, and semiconductor manufacturing can elevate blood antimony.',
          },
          {
            title: 'Antimony-Containing Drugs & Sb(III) vs. Sb(V) Valence',
            desc: 'Pentavalent antimonial antiparasitic medications (such as meglumine antimoniate or sodium stibogluconate) also raise blood antimony markedly, and trivalent Sb(III) vs. pentavalent Sb(V) differ in toxicity profile.',
          },
          {
            title:
              'Check Exposure History & Seek Medical Evaluation — Never Self-Chelate',
            desc: 'If serum antimony is elevated, check occupational and medication exposure and consult a physician with your exposure history (and urinary antimony if indicated)—never self-chelate. Reference intervals vary by lab and population; cannot replace medical judgment.',
          },
        ],
        reportTitle: 'DevToolBox Serum Antimony Conversion Report',
        reportResultPrefix: 'Converted Serum Antimony (Sb)',
        reportBandPrefix: 'Common Reference Tier',
        reportBasisLine: `Conversion Basis: Sb = ${SB_ATOMIC_WEIGHT.toFixed(2)} g/mol, 1 µg/L = 0.1 µg/dL ≈ 8.21 nmol/L (exact 1000/${SB_ATOMIC_WEIGHT.toFixed(2)})`,
        reportDisclaimer:
          'Disclaimer: Reference intervals vary by lab and population. Serum antimony is normally very low; occupational exposure (flame retardants, alloys, semiconductors) and antimony-containing drugs (e.g., pentavalent antimonials) can elevate blood antimony. If elevated, check occupational/drug exposure and consult a physician with exposure history—do NOT self-chelate. For reference only, cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported serum antimony unit.',
          empty_value: 'Please enter a serum antimony value.',
          invalid_value: 'Please enter a valid numeric serum antimony value.',
          non_positive_value: 'Serum antimony value must be greater than 0.',
          value_out_of_range: `Serum antimony must be between ${MIN_SERUM_ANTIMONY_UG_L}–${MAX_SERUM_ANTIMONY_UG_L} µg/L (${MIN_SERUM_ANTIMONY_UG_DL}–${MAX_SERUM_ANTIMONY_UG_DL} µg/dL, ${MIN_SERUM_ANTIMONY_NMOL_L}–${MAX_SERUM_ANTIMONY_NMOL_L} nmol/L).`,
        } as Record<SerumAntimonyErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の判断に代わるものではありません・職業/薬剤曝露確認と受診を・自己キレート厳禁',
        disclaimerBody:
          '基準範囲は検査機関や集団により異なります。血清アンチモンは通常きわめて低値ですが、職業曝露（難燃剤・合金・半導体など）やアンチモン含有薬剤（五価アンチモン製剤の抗寄生虫薬など）により血中濃度が上昇し得ます。高値時は職業曝露・投薬歴を確認し、必要に応じ微量元素専用採血で再検のうえ曝露歴とともに受診してください。自己判断のキレート治療は厳禁です。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          typical_0_3ug_l: '0.3 µg/L（一般目安）',
          boundary_1_0ug_l: '1.0 µg/L（8.21 nmol/L）',
          watch_0_25ug_dl: '0.25 µg/dL（2.5 µg/L）',
          occ_5_0ug_l: '5.0 µg/L（曝露確認域）',
          high_164_26nmol: '164.26 nmol/L（20 µg/L）',
          high_50ug_l: '50 µg/L（著明高値）',
        } as Record<SerumAntimonyPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle:
          '血清アンチモン（Sb）単位換算（µg/L ↔ µg/dL ↔ nmol/L）',
        unitLabel: '血清アンチモン 入力単位',
        inputLabel: '血清アンチモン（Sb）実測値',
        inputHint:
          unit === 'ug_l'
            ? `有効範囲: ${MIN_SERUM_ANTIMONY_UG_L}–${MAX_SERUM_ANTIMONY_UG_L} µg/L · 1 µg/L = ${SERUM_ANTIMONY_UG_DL_PER_UG_L} µg/dL ≈ ${SERUM_ANTIMONY_NMOL_PER_UG_L.toFixed(2)} nmol/L`
            : unit === 'ug_dl'
              ? `有効範囲: ${MIN_SERUM_ANTIMONY_UG_DL}–${MAX_SERUM_ANTIMONY_UG_DL} µg/dL · 1 µg/dL = ${SERUM_ANTIMONY_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_ANTIMONY_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
              : `有効範囲: ${MIN_SERUM_ANTIMONY_NMOL_L}–${MAX_SERUM_ANTIMONY_NMOL_L} nmol/L · 1 nmol/L = ${SERUM_ANTIMONY_UG_L_PER_NMOL} µg/L`,
        resultsTitle: '換算結果と一般参考区分',
        factorLabels: {
          ug_l: `nmol/L × ${SERUM_ANTIMONY_UG_L_PER_NMOL}`,
          ug_dl: `µg/L × ${SERUM_ANTIMONY_UG_DL_PER_UG_L}`,
          nmol_l: `1 µg/L ≈ ${SERUM_ANTIMONY_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
        },
        spectrumTitle: '血清アンチモン 参考スケール (µg/L・区間分割)',
        criticalWarningTitle:
          '血清アンチモン上昇への注意 — 職業・薬剤曝露確認と受診を（自己キレート厳禁）',
        criticalWarningBody:
          '血清アンチモンが 5.0 µg/L 以上（特に 20.0 µg/L 以上 / 164.26 nmol/L 以上）の場合は、難燃剤・合金・半導体等の職業曝露および五価アンチモン製剤等の投薬歴を速やかに確認し、汚染が疑われる場合は専用採血で再検のうえ尿中アンチモンや曝露歴を添えて受診してください。自己判断でのキレート剤服用は厳禁です。',
        clinicalNoteTitle:
          '通常きわめて低値 · 職業曝露・薬剤曝露と Sb(III)/Sb(V) の違いに注意',
        clinicalNoteBody:
          '非曝露者の血清アンチモンは極めて低値（一般に < 1.0 µg/L）です。総血清アンチモン測定では三価 Sb(III) と五価 Sb(V) を区別できず毒性も異なるほか、採血器具の微量汚染にも影響を受けます。基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません。',
        bands: {
          general_typical: '非曝露一般集団の目安範囲（< 1.0 µg/L）',
          mild_watch: '軽度上昇・経過確認域（1.0–4.99 µg/L）',
          occupational_watch: '職業・薬剤曝露確認域（5.0–19.99 µg/L）',
          high_alert: '著明高値警戒域（≥ 20.0 µg/L）',
        } as Record<SerumAntimonyBand, string>,
        refSectionTitle:
          '血清アンチモンの一般参考区分と対照表（検査機関・集団により異なる）',
        refSectionSubtitle:
          '非曝露の一般集団における血清アンチモンは通常きわめて低値（一般に < 1.0 µg/L 未満程度、測定法や地域により変動）です。難燃剤・合金・半導体等の職業曝露や五価アンチモン抗寄生虫薬などのアンチモン含有薬剤はいずれも血中アンチモンを上昇させるため、採血条件と曝露歴を併せて解釈してください。基準範囲は検査機関・集団により異なるため参考用であり、医師の判断に代わるものではありません。',
        tableTitle: '血清アンチモン（Sb）参考区分対照表',
        colCategory: '参考区分',
        colUgL: 'µg/L',
        colUgDl: 'µg/dL',
        colNmol: 'nmol/L',
        colNote: '臨床・曝露上の補足（参考用）',
        rowLabels: {
          general_typical: '非曝露目安範囲',
          mild_watch: '軽度上昇・確認域',
          occupational_watch: '職業・薬剤確認域',
          high_alert: '著明高値警戒域',
        } as Record<SerumAntimonyBand, string>,
        rowNotes: {
          general_typical:
            '非曝露の一般集団でよくみられる背景水準（約 1.0 µg/L 未満、測定法や地域により変動）。',
          mild_watch:
            '一般背景をやや上回る区分（1.0–4.99 µg/L）。採血器具汚染、環境・食事要因、軽微な職業・薬剤曝露を確認し、必要に応じ微量元素専用採血で再検してください。',
          occupational_watch:
            '曝露の経過確認を要する水準（5.0–19.99 µg/L）。難燃剤・合金・半導体等の職業曝露および五価アンチモン製剤等の使用歴を確認し、曝露歴を添えて受診してください。',
          high_alert:
            '著明高値域（≥ 20 µg/L）。早急に職業曝露源とアンチモン含有薬剤を確認し、尿中アンチモン評価や曝露歴を添えて受診してください。自己キレート排泄は厳禁です。',
        } as Record<SerumAntimonyBand, string>,
        formulaSectionTitle: '換算係数口径と臨床上の注意点',
        caveats: [
          {
            title: 'アンチモン原子量（Sb ≈ 121.76 g/mol）に基づく換算口径',
            desc: `アンチモン原子量 ${SB_ATOMIC_WEIGHT.toFixed(2)} g/mol より、1 µg/L = ${SERUM_ANTIMONY_UG_DL_PER_UG_L} µg/dL = 1000/${SB_ATOMIC_WEIGHT.toFixed(2)} ≈ ${SERUM_ANTIMONY_NMOL_PER_UG_L.toFixed(2)} nmol/L（常用約 8.21 nmol/L）、1 µg/dL = ${SERUM_ANTIMONY_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_ANTIMONY_NMOL_PER_UG_DL.toFixed(2)} nmol/L、逆に 1 nmol/L = ${SERUM_ANTIMONY_UG_L_PER_NMOL} µg/L = 0.012176 µg/dL です。`,
          },
          {
            title: '職業曝露（難燃剤・合金・半導体など）',
            desc: '一般人の血清アンチモンは通常ごく低値ですが、難燃剤（三酸化アンチモン）製造・金属合金加工・半導体製造などの職業曝露により血中アンチモンが上昇します。',
          },
          {
            title: 'アンチモン含有薬剤（五価アンチモン薬）と価数差',
            desc: 'リーシュマニア症等に用いられる五価アンチモン抗寄生虫薬などの薬剤でも血中アンチモンは大きく上昇し、三価 Sb(III) と五価 Sb(V) では毒性プロファイルが異なります。',
          },
          {
            title: '曝露歴を踏まえた受診評価・自己キレート厳禁',
            desc: '上昇時は職業・薬剤曝露を確認し、曝露歴（必要に応じ尿中アンチモン）を添えて受診してください。自己判断でのキレート排泄は厳禁です。基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません。',
          },
        ],
        reportTitle: 'DevToolBox 血清アンチモン単位換算レポート',
        reportResultPrefix: '換算結果（血清アンチモン Sb）',
        reportBandPrefix: '一般参考区分',
        reportBasisLine: `換算係数口径: Sb = ${SB_ATOMIC_WEIGHT.toFixed(2)} g/mol、1 µg/L = 0.1 µg/dL ≈ 8.21 nmol/L（厳密値 1000/${SB_ATOMIC_WEIGHT.toFixed(2)}）`,
        reportDisclaimer:
          '免責事項: 基準範囲は検査機関・集団により異なります。血清アンチモンは通常極めて低値ですが、難燃剤・合金・半導体等の職業曝露や五価アンチモン製剤等で上昇し得ます。上昇時は職業・薬剤曝露を確認し曝露歴とともに受診し、自己キレート排泄は行わないでください。参考用であり医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応の血清アンチモン単位です。',
          empty_value: '血清アンチモンの値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_SERUM_ANTIMONY_UG_L}–${MAX_SERUM_ANTIMONY_UG_L} µg/L（${MIN_SERUM_ANTIMONY_UG_DL}–${MAX_SERUM_ANTIMONY_UG_DL} µg/dL、${MIN_SERUM_ANTIMONY_NMOL_L}–${MAX_SERUM_ANTIMONY_NMOL_L} nmol/L）です。`,
        } as Record<SerumAntimonyErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 升高须查职业/用药暴露并就医 · 切勿自行排锑',
      disclaimerBody:
        '参考区间因实验室与人群而异。血清锑在一般人群中通常很低，锑职业接触（如阻燃剂、金属合金、半导体制造）及含锑药物（如五价锑抗寄生虫药）均可使血锑升高；同时样本也可能受采血器具污染。若数值升高，须排查职业与用药暴露并结合暴露史及时就医评估，切勿自行购买或使用排锑/螯合药物。',
      presetsLabel: '快捷预设',
      presetNames: {
        typical_0_3ug_l: '0.3 µg/L（一般常见）',
        boundary_1_0ug_l: '1.0 µg/L（8.21 nmol/L）',
        watch_0_25ug_dl: '0.25 µg/dL（2.5 µg/L）',
        occ_5_0ug_l: '5.0 µg/L（暴露关注区）',
        high_164_26nmol: '164.26 nmol/L（20 µg/L）',
        high_50ug_l: '50 µg/L（显著升高）',
      } as Record<SerumAntimonyPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '血清锑三单位双向换算（µg/L ↔ µg/dL ↔ nmol/L）',
      unitLabel: '血清锑输入单位',
      inputLabel: '血清锑（Sb）实测值',
      inputHint:
        unit === 'ug_l'
          ? `有效范围：${MIN_SERUM_ANTIMONY_UG_L}–${MAX_SERUM_ANTIMONY_UG_L} µg/L · 1 µg/L = ${SERUM_ANTIMONY_UG_DL_PER_UG_L} µg/dL ≈ ${SERUM_ANTIMONY_NMOL_PER_UG_L.toFixed(2)} nmol/L`
          : unit === 'ug_dl'
            ? `有效范围：${MIN_SERUM_ANTIMONY_UG_DL}–${MAX_SERUM_ANTIMONY_UG_DL} µg/dL · 1 µg/dL = ${SERUM_ANTIMONY_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_ANTIMONY_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
            : `有效范围：${MIN_SERUM_ANTIMONY_NMOL_L}–${MAX_SERUM_ANTIMONY_NMOL_L} nmol/L · 1 nmol/L = ${SERUM_ANTIMONY_UG_L_PER_NMOL} µg/L`,
      resultsTitle: '换算结果与常见参考区间定位',
      factorLabels: {
        ug_l: `nmol/L × ${SERUM_ANTIMONY_UG_L_PER_NMOL}`,
        ug_dl: `µg/L × ${SERUM_ANTIMONY_UG_DL_PER_UG_L}`,
        nmol_l: `1 µg/L ≈ ${SERUM_ANTIMONY_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
      },
      spectrumTitle: '血清锑参考刻度 (µg/L·分段刻度)',
      criticalWarningTitle:
        '血清锑明显 / 显著升高提示 — 请排查职业与用药暴露并结合暴露史就医 · 切勿自行排锑',
      criticalWarningBody:
        '血清锑达到 ≥ 5.0 µg/L（尤其 ≥ 20.0 µg/L 或 ≥ 164.26 nmol/L）须高度重视，请尽快排查锑职业接触源（阻燃剂配混、金属合金加工、半导体掺杂等）以及含锑药物使用史（如五价锑抗寄生虫药），必要时排除采血器具污染后使用微量元素专用管复查，并配合尿锑检测与暴露史及时就医评估。严禁自行购买或使用螯合排锑药物。',
      clinicalNoteTitle:
        '血清锑一般很低 · 职业/用药暴露可升高 · 区分三价与五价锑',
      clinicalNoteBody:
        '一般人群血清锑通常很低（多低于约 1.0 µg/L）。总血清锑测定不区分三价锑 Sb(III) 与五价锑 Sb(V)，二者毒性差异明显；且五价锑抗寄生虫药等含锑药物以及采血器具污染均可使测定值升高。参考区间因实验室与人群而异，仅供参考，不能替代医生判断。',
      bands: {
        general_typical: '一般非暴露常见范围（< 1.0 µg/L）',
        mild_watch: '轻度升高 / 关注复查区（1.0–4.99 µg/L）',
        occupational_watch: '职业 / 用药暴露关注区（5.0–19.99 µg/L）',
        high_alert: '显著升高 / 高警戒区间（≥ 20.0 µg/L）',
      } as Record<SerumAntimonyBand, string>,
      refSectionTitle:
        '血清锑常见参考区间提示与对照表（因实验室与人群而异）',
      refSectionSubtitle:
        '一般无职业暴露且未使用含锑药物人群的血清锑通常很低（多数实验室参考多低于约 1.0 µg/L，具体取决于检测方法与地区背景）。由于锑职业接触（阻燃剂、合金、半导体）与含锑药物（如五价锑抗寄生虫药）均可使血锑升高，且样本易受采血器具污染，判读时须核对采样规范、用药史与暴露史。下表仅为常见参考分层，不同实验室与人群差异较大，仅供参考，不能替代医生判断。',
      tableTitle: '血清锑（Sb）常见参考分层对照表',
      colCategory: '参考分层',
      colUgL: 'µg/L',
      colUgDl: 'µg/dL',
      colNmol: 'nmol/L',
      colNote: '临床与暴露提示（仅供参考）',
      rowLabels: {
        general_typical: '一般常见范围',
        mild_watch: '轻度升高关注区',
        occupational_watch: '职业/用药关注区',
        high_alert: '显著升高警戒区',
      } as Record<SerumAntimonyBand, string>,
      rowNotes: {
        general_typical:
          '一般非暴露人群常见背景范围（血清锑通常很低，多低于约 1.0 µg/L，随检测方法与地区背景波动）。',
        mild_watch:
          '略高于一般参考上限（1.0–4.99 µg/L）。须排查采血针/胶塞/采血管污染、环境或膳食因素以及低水平职业/用药接触，必要时使用微量元素专用管复查。',
        occupational_watch:
          '进入暴露重点关注区间（5.0–19.99 µg/L）。须核查阻燃剂、合金、半导体等职业接触以及五价锑抗寄生虫药等含锑药物使用史，并结合暴露史就医评估。',
        high_alert:
          '显著升高警戒区（≥ 20 µg/L）。须尽快排查并核实职业暴露源与含锑用药情况，配合尿锑检测与暴露史及时就医评估，切勿自行排锑。',
      } as Record<SerumAntimonyBand, string>,
      formulaSectionTitle: '换算系数口径与临床注意事项',
      caveats: [
        {
          title: '基于锑原子量（Sb ≈ 121.76 g/mol）的换算口径',
          desc: `按锑原子量 ${SB_ATOMIC_WEIGHT.toFixed(2)} g/mol 计算：1 µg/L = ${SERUM_ANTIMONY_UG_DL_PER_UG_L} µg/dL = 1000/${SB_ATOMIC_WEIGHT.toFixed(2)} ≈ ${SERUM_ANTIMONY_NMOL_PER_UG_L.toFixed(2)} nmol/L（常用约 8.21 nmol/L），1 µg/dL = ${SERUM_ANTIMONY_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_ANTIMONY_NMOL_PER_UG_DL.toFixed(2)} nmol/L；反向 1 nmol/L = ${SERUM_ANTIMONY_UG_L_PER_NMOL} µg/L = 0.012176 µg/dL。`,
        },
        {
          title: '职业接触可使血锑升高（阻燃剂、合金、半导体）',
          desc: '正常人群血清锑通常很低；在阻燃剂（三氧化二锑）、金属合金冶炼加工、半导体制造等岗位的职业接触可导致血锑明显升高，同时采样器具污染也需注意排查。',
        },
        {
          title: '含锑药物（如五价锑抗寄生虫药）与价态差异',
          desc: '使用五价锑抗寄生虫药（如葡甲胺锑酸盐、葡萄糖酸锑钠等）治疗期间血锑可显著升高；此外三价锑 Sb(III) 与五价锑 Sb(V) 的毒性与代谢特征不同，总血清锑无法区分价态。',
        },
        {
          title: '查职业/用药暴露并结合暴露史就医 · 切勿自行排锑',
          desc: '发现血清锑升高须排查职业接触与含锑用药史并结合暴露史（必要时配合尿锑）就医评估，切勿自行服用排锑或螯合药物。参考区间因实验室与人群而异，仅供参考，不能替代医生判断。',
        },
      ],
      reportTitle: 'DevToolBox 血清锑单位换算报告',
      reportResultPrefix: '血清锑换算结果（Sb）',
      reportBandPrefix: '常见参考分层定位',
      reportBasisLine: `换算系数口径：锑原子量 Sb ≈ ${SB_ATOMIC_WEIGHT.toFixed(2)} g/mol，1 µg/L = 0.1 µg/dL ≈ 8.21 nmol/L（精确值 1000/${SB_ATOMIC_WEIGHT.toFixed(2)}）`,
      reportDisclaimer:
        '免责声明：参考区间因实验室与人群而异。血清锑一般很低，锑职业接触（阻燃剂、合金、半导体）与含锑药物（如五价锑抗寄生虫药）均可使血锑升高；升高须查职业/用药暴露并结合暴露史就医、切勿自行排锑。仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的血清锑单位。',
        empty_value: '请输入血清锑数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '血清锑数值必须大于 0。',
        value_out_of_range: `请输入有效血清锑范围：${MIN_SERUM_ANTIMONY_UG_L}–${MAX_SERUM_ANTIMONY_UG_L} µg/L（${MIN_SERUM_ANTIMONY_UG_DL}–${MAX_SERUM_ANTIMONY_UG_DL} µg/dL，${MIN_SERUM_ANTIMONY_NMOL_L}–${MAX_SERUM_ANTIMONY_NMOL_L} nmol/L）。`,
      } as Record<SerumAntimonyErrorCode, string>,
    }
  }, [language, unit])

  const handleUnitSwitch = (nextUnit: SerumAntimonyUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertSerumAntimony(parsed, unit, nextUnit)
      setValue(formatInputForUnit(converted, nextUnit))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: SerumAntimonyPreset) => {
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
                {SERUM_ANTIMONY_UNIT_OPTIONS.map(opt => (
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
                htmlFor="serum-antimony-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="serum-antimony-value-input"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {SERUM_ANTIMONY_UNIT_OPTIONS.find(u => u.id === unit)?.label}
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
                  {SERUM_ANTIMONY_REFERENCE_RANGES.map(row => {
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
