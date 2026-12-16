import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  CR_ATOMIC_WEIGHT,
  MAX_URINE_CHROMIUM_NMOL_L,
  MAX_URINE_CHROMIUM_UG_DL,
  MAX_URINE_CHROMIUM_UG_L,
  MIN_URINE_CHROMIUM_NMOL_L,
  MIN_URINE_CHROMIUM_UG_DL,
  MIN_URINE_CHROMIUM_UG_L,
  URINE_CHROMIUM_GENERAL_MAX_UG_L,
  URINE_CHROMIUM_HIGH_MIN_UG_L,
  URINE_CHROMIUM_NMOL_PER_UG_DL,
  URINE_CHROMIUM_NMOL_PER_UG_L,
  URINE_CHROMIUM_OCCUPATIONAL_WATCH_MIN_UG_L,
  URINE_CHROMIUM_REFERENCE_RANGES,
  URINE_CHROMIUM_UG_DL_PER_UG_L,
  URINE_CHROMIUM_UG_L_PER_NMOL,
  URINE_CHROMIUM_UG_L_PER_UG_DL,
  convertUrineChromium,
  parseAndCalculateUrineChromium,
  type UrineChromiumBand,
  type UrineChromiumErrorCode,
  type UrineChromiumUnit,
} from '../../lib/urineChromiumConverter'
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

interface UrineChromiumPreset {
  id:
    | 'typical_1_0ug_l'
    | 'boundary_2_0ug_l'
    | 'watch_0_5ug_dl'
    | 'bei_10_0ug_l'
    | 'high_480_77nmol'
    | 'high_40ug_l'
  unit: UrineChromiumUnit
  value: string
}

const PRESETS: readonly UrineChromiumPreset[] = [
  { id: 'typical_1_0ug_l', unit: 'ug_l', value: '1.0' },
  { id: 'boundary_2_0ug_l', unit: 'ug_l', value: '2.0' },
  { id: 'watch_0_5ug_dl', unit: 'ug_dl', value: '0.5' },
  { id: 'bei_10_0ug_l', unit: 'ug_l', value: '10.0' },
  { id: 'high_480_77nmol', unit: 'nmol_l', value: '480.77' },
  { id: 'high_40ug_l', unit: 'ug_l', value: '40' },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<UrineChromiumBand, string> = {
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
  band: UrineChromiumBand
  min: number
  max: number
  startPct: number
  widthPct: number
  color: string
  title: string
}

const SPECTRUM_MAX_DISPLAY_UG_L = 40

const SPECTRUM_SEGMENTS: readonly SpectrumSegment[] = [
  {
    band: 'general_typical',
    min: MIN_URINE_CHROMIUM_UG_L,
    max: URINE_CHROMIUM_GENERAL_MAX_UG_L,
    startPct: 0,
    widthPct: 24,
    color: 'bg-emerald-500',
    title: '< 2.00 µg/L',
  },
  {
    band: 'mild_watch',
    min: URINE_CHROMIUM_GENERAL_MAX_UG_L,
    max: URINE_CHROMIUM_OCCUPATIONAL_WATCH_MIN_UG_L,
    startPct: 24,
    widthPct: 26,
    color: 'bg-amber-400',
    title: '2.00 – 9.99 µg/L',
  },
  {
    band: 'occupational_watch',
    min: URINE_CHROMIUM_OCCUPATIONAL_WATCH_MIN_UG_L,
    max: URINE_CHROMIUM_HIGH_MIN_UG_L,
    startPct: 50,
    widthPct: 26,
    color: 'bg-orange-500',
    title: '10.00 – 24.99 µg/L',
  },
  {
    band: 'high_alert',
    min: URINE_CHROMIUM_HIGH_MIN_UG_L,
    max: SPECTRUM_MAX_DISPLAY_UG_L,
    startPct: 76,
    widthPct: 24,
    color: 'bg-red-600',
    title: '≥ 25.00 µg/L',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '0.05' },
  { pct: 24, label: '2.0' },
  { pct: 50, label: '10.0' },
  { pct: 76, label: '25.0' },
  { pct: 100, label: '40+' },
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

const URINE_CHROMIUM_UNIT_OPTIONS: readonly {
  id: UrineChromiumUnit
  label: string
}[] = [
  { id: 'ug_l', label: 'µg/L' },
  { id: 'ug_dl', label: 'µg/dL' },
  { id: 'nmol_l', label: 'nmol/L' },
]

function formatInputForUnit(val: number, unit: UrineChromiumUnit): string {
  if (unit === 'ug_l') return val.toFixed(2)
  if (unit === 'ug_dl') return val.toFixed(3)
  return val.toFixed(2)
}

export default function UrineChromiumConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<UrineChromiumUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateUrineChromium({ value, unit }),
    [value, unit]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Cannot Replace Medical Judgment · Check Occupational Exposure & Never Self-Chelate',
        disclaimerBody:
          'Reference intervals vary by laboratory and population. Urinary chromium is primarily used to monitor occupational hexavalent chromium Cr(VI) exposure (electroplating, stainless-steel welding, leather tanning), whereas trivalent chromium Cr(III) is an essential trace element with a completely different toxicity profile. Evaluate spot urine results alongside urine creatinine correction and exposure history (including supplements and metal-on-metal implants). If elevated, investigate occupational exposure and consult a physician—do NOT attempt unsupervised chromium chelation.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          typical_1_0ug_l: '1.0 µg/L (General Ref)',
          boundary_2_0ug_l: '2.0 µg/L (38.46 nmol/L)',
          watch_0_5ug_dl: '0.5 µg/dL (5.0 µg/L)',
          bei_10_0ug_l: '10.0 µg/L (Shift Watch)',
          high_480_77nmol: '480.77 nmol/L (25 µg/L)',
          high_40ug_l: '40 µg/L (High Alert)',
        } as Record<UrineChromiumPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle:
          'Urinary Chromium (Cr) Converter (µg/L ↔ µg/dL ↔ nmol/L)',
        unitLabel: 'Urinary Chromium Input Unit',
        inputLabel: 'Urinary Chromium (Cr) Value',
        inputHint:
          unit === 'ug_l'
            ? `Valid range: ${MIN_URINE_CHROMIUM_UG_L}–${MAX_URINE_CHROMIUM_UG_L} µg/L · 1 µg/L = ${URINE_CHROMIUM_UG_DL_PER_UG_L} µg/dL ≈ ${URINE_CHROMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`
            : unit === 'ug_dl'
              ? `Valid range: ${MIN_URINE_CHROMIUM_UG_DL}–${MAX_URINE_CHROMIUM_UG_DL} µg/dL · 1 µg/dL = ${URINE_CHROMIUM_UG_L_PER_UG_DL} µg/L ≈ ${URINE_CHROMIUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
              : `Valid range: ${MIN_URINE_CHROMIUM_NMOL_L}–${MAX_URINE_CHROMIUM_NMOL_L} nmol/L · 1 nmol/L = ${URINE_CHROMIUM_UG_L_PER_NMOL} µg/L`,
        resultsTitle: 'Converted Values & Common Reference Tier',
        factorLabels: {
          ug_l: `nmol/L × ${URINE_CHROMIUM_UG_L_PER_NMOL}`,
          ug_dl: `µg/L × ${URINE_CHROMIUM_UG_DL_PER_UG_L}`,
          nmol_l: `1 µg/L ≈ ${URINE_CHROMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
        },
        spectrumTitle: 'Urinary Chromium Reference Scale (µg/L, piecewise)',
        criticalWarningTitle:
          'Elevated Urinary Chromium Alert — Investigate Occupational Exposure, Pair with Creatinine Correction & See a Doctor',
        criticalWarningBody:
          'Urinary chromium ≥ 10.0 µg/L (and especially ≥ 25.0 µg/L / ≥ 480.77 nmol/L) requires prompt review of occupational hexavalent chromium Cr(VI) exposure (electroplating, welding, chromate pigments, leather tanning) or joint-prosthesis wear, repeat testing with urine creatinine correction (µg/g Cr), and clinical evaluation. Do NOT take unsupervised chelating agents.',
        clinicalNoteTitle:
          'Hexavalent Cr(VI) Occupational Monitoring vs. Essential Trivalent Cr(III) · Creatinine Correction',
        clinicalNoteBody:
          'Urinary chromium cannot distinguish toxic hexavalent chromium Cr(VI) (electroplating, welding, leather tanning) from essential nutrient trivalent chromium Cr(III) (supplements, diet), which have completely different toxicity profiles. Always interpret spot urine values together with urine creatinine correction (µg/g Cr) and exposure history. Reference intervals vary by lab and population; cannot replace medical judgment.',
        bands: {
          general_typical: 'Typical Unexposed Range (< 2.0 µg/L)',
          mild_watch: 'Mild Elevation / Watch Tier (2.0–9.99 µg/L)',
          occupational_watch: 'Occupational Shift Watch Tier (10.0–24.99 µg/L)',
          high_alert: 'Marked Elevation / BEI Alert (≥ 25.0 µg/L)',
        } as Record<UrineChromiumBand, string>,
        refSectionTitle:
          'Urinary Chromium Reference Prompts & Table (Varies by Lab & Population)',
        refSectionSubtitle:
          'In unexposed general populations, urinary chromium is typically below ~1.0–2.0 µg/L. In occupational health monitoring for water-soluble hexavalent chromium (e.g., ACGIH BEI), ~10 µg/L (or µg/g Cr) shift increase and ~25 µg/L (or µg/g Cr) end-of-workweek thresholds are commonly referenced. Reference intervals vary by laboratory and population—for reference only and cannot replace medical judgment.',
        tableTitle: 'Urinary Chromium (Cr) Reference Tier Table',
        colCategory: 'Reference Tier',
        colUgL: 'µg/L',
        colUgDl: 'µg/dL',
        colNmol: 'nmol/L',
        colNote: 'Clinical & Exposure Context (Reference Only)',
        rowLabels: {
          general_typical: 'Unexposed Baseline',
          mild_watch: 'Mild / Watch Tier',
          occupational_watch: 'Occupational Watch Tier',
          high_alert: 'BEI / High Alert Tier',
        } as Record<UrineChromiumBand, string>,
        rowNotes: {
          general_typical:
            'Typical background range for most unexposed general populations (< ~2.0 µg/L; many labs cite < 1.0 µg/L).',
          mild_watch:
            'Mildly above unexposed baseline (2.0–9.99 µg/L). Check urine concentration with creatinine correction (µg/g Cr), Cr(III) supplements, cobalt-chromium implants, or low-level exposure.',
          occupational_watch:
            'Reaches or exceeds common ~10 µg/L (~10 µg/g Cr) occupational shift-monitoring threshold for Cr(VI). Review electroplating/welding/tanning ventilation & PPE, repeat with creatinine correction, and consult a clinician.',
          high_alert:
            'Reaches or exceeds common ~25 µg/L (~25 µg/g Cr) occupational biological limit. Promptly investigate workplace Cr(VI) exposure or implant wear and seek medical evaluation. Never self-chelate.',
        } as Record<UrineChromiumBand, string>,
        formulaSectionTitle: 'Conversion Basis & Key Clinical Caveats',
        caveats: [
          {
            title: 'Atomic-Weight Conversion Basis (Cr ≈ 52.00 g/mol)',
            desc: `Calculated from chromium atomic weight (${CR_ATOMIC_WEIGHT.toFixed(2)} g/mol): 1 µg/L = ${URINE_CHROMIUM_UG_DL_PER_UG_L} µg/dL = 1000/${CR_ATOMIC_WEIGHT.toFixed(2)} ≈ ${URINE_CHROMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L (commonly ≈ 19.23 nmol/L); 1 µg/dL = ${URINE_CHROMIUM_UG_L_PER_UG_DL} µg/L ≈ ${URINE_CHROMIUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L; conversely 1 nmol/L = ${URINE_CHROMIUM_UG_L_PER_NMOL} µg/L = 0.0052 µg/dL.`,
          },
          {
            title: 'Hexavalent Cr(VI) Exposure vs. Essential Trivalent Cr(III)',
            desc: 'Urinary chromium is primarily used to monitor occupational hexavalent chromium Cr(VI) exposure in electroplating, stainless-steel welding, and leather tanning. Trivalent chromium Cr(III) is an essential nutrient with an entirely different toxicity profile, yet total urinary Cr does not speciate valence.',
          },
          {
            title: 'Creatinine Correction & Exposure History Assessment',
            desc: 'Spot urine µg/L varies with hydration and specimen contamination. Always interpret results alongside urine creatinine correction (µg/g creatinine), occupational/implant exposure history, and supplement use.',
          },
          {
            title: 'Check Occupational Sources, See a Doctor & Never Self-Chelate',
            desc: 'If elevated, investigate workplace Cr(VI) or prosthesis sources and seek medical evaluation. Never attempt unsupervised chelation therapy. Reference intervals vary by laboratory and population; cannot replace medical judgment.',
          },
        ],
        reportTitle: 'DevToolBox Urinary Chromium Conversion Report',
        reportResultPrefix: 'Converted Urinary Chromium (Cr)',
        reportBandPrefix: 'Common Reference Tier',
        reportBasisLine: `Conversion Basis: Cr = ${CR_ATOMIC_WEIGHT.toFixed(2)} g/mol, 1 µg/L = 0.1 µg/dL ≈ 19.23 nmol/L (exact 1000/${CR_ATOMIC_WEIGHT.toFixed(2)})`,
        reportDisclaimer:
          'Disclaimer: Reference intervals vary by lab and population. Urine chromium is mainly used for occupational Cr(VI) monitoring (electroplating, welding, leather), whereas Cr(III) is an essential trace element with different toxicity. Evaluate with urine creatinine correction and exposure history. If elevated, check occupational exposure and see a doctor—do NOT self-chelate. For reference only, cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported urinary chromium unit.',
          empty_value: 'Please enter a urinary chromium value.',
          invalid_value: 'Please enter a valid numeric urinary chromium value.',
          non_positive_value: 'Urinary chromium value must be greater than 0.',
          value_out_of_range: `Urinary chromium must be between ${MIN_URINE_CHROMIUM_UG_L}–${MAX_URINE_CHROMIUM_UG_L} µg/L (${MIN_URINE_CHROMIUM_UG_DL}–${MAX_URINE_CHROMIUM_UG_DL} µg/dL, ${MIN_URINE_CHROMIUM_NMOL_L}–${MAX_URINE_CHROMIUM_NMOL_L} nmol/L).`,
        } as Record<UrineChromiumErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の判断に代わるものではありません・職業曝露確認と受診を・自己キレート厳禁',
        disclaimerBody:
          '基準範囲は検査機関や集団により異なります。尿中クロムは主に六価クロム（Cr(VI)）の職業曝露モニタリング（電気めっき・溶接・皮革なめし等）に用いられ、必須微量元素である三価クロム（Cr(III)）とは毒性口径が全く異なります。随時尿は尿中クレアチニン補正と曝露歴（職場・サプリメント・金属製人工関節等）を併せて評価してください。高値の場合は職業曝露を調べて受診し、自己判断のキレート・排泄治療は絶対に行わないでください。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          typical_1_0ug_l: '1.0 µg/L（一般目安）',
          boundary_2_0ug_l: '2.0 µg/L（38.46 nmol/L）',
          watch_0_5ug_dl: '0.5 µg/dL（5.0 µg/L）',
          bei_10_0ug_l: '10.0 µg/L（作業確認目安）',
          high_480_77nmol: '480.77 nmol/L（25 µg/L）',
          high_40ug_l: '40 µg/L（著明高値）',
        } as Record<UrineChromiumPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle: '尿中クロム（Cr）単位換算（µg/L ↔ µg/dL ↔ nmol/L）',
        unitLabel: '尿中クロム 入力単位',
        inputLabel: '尿中クロム（Cr）実測値',
        inputHint:
          unit === 'ug_l'
            ? `有効範囲: ${MIN_URINE_CHROMIUM_UG_L}–${MAX_URINE_CHROMIUM_UG_L} µg/L · 1 µg/L = ${URINE_CHROMIUM_UG_DL_PER_UG_L} µg/dL ≈ ${URINE_CHROMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`
            : unit === 'ug_dl'
              ? `有効範囲: ${MIN_URINE_CHROMIUM_UG_DL}–${MAX_URINE_CHROMIUM_UG_DL} µg/dL · 1 µg/dL = ${URINE_CHROMIUM_UG_L_PER_UG_DL} µg/L ≈ ${URINE_CHROMIUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
              : `有効範囲: ${MIN_URINE_CHROMIUM_NMOL_L}–${MAX_URINE_CHROMIUM_NMOL_L} nmol/L · 1 nmol/L = ${URINE_CHROMIUM_UG_L_PER_NMOL} µg/L`,
        resultsTitle: '換算結果と一般参考区分',
        factorLabels: {
          ug_l: `nmol/L × ${URINE_CHROMIUM_UG_L_PER_NMOL}`,
          ug_dl: `µg/L × ${URINE_CHROMIUM_UG_DL_PER_UG_L}`,
          nmol_l: `1 µg/L ≈ ${URINE_CHROMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
        },
        spectrumTitle: '尿中クロム 参考スケール (µg/L・区間分割)',
        criticalWarningTitle:
          '尿中クロム上昇への注意 — 職業曝露確認・クレアチニン補正評価と受診を（自己キレート厳禁）',
        criticalWarningBody:
          '尿中クロムが 10.0 µg/L 以上（特に 25.0 µg/L 以上 / 480.77 nmol/L 以上）の場合は、六価クロムの職業曝露源（電気めっき・ステンレス溶接・皮革処理・クロム酸顔料等）や人工関節摩耗を速やかに確認し、尿中クレアチニン補正（µg/g Cr）再検と併せて受診してください。自己判断でのキレート剤服用は厳禁です。',
        clinicalNoteTitle:
          '六価クロム（職業曝露）vs 三価クロム（必須微量元素）· クレアチニン補正',
        clinicalNoteBody:
          '尿中クロムは主に六価クロム職業曝露（電気めっき・溶接・皮革等）のモニタリングに用いられますが、総クロム測定では必須微量元素である三価クロム（サプリメント等）と区別できず、両者の毒性口径は全く異なります。随時尿は飲水量や検体汚染の影響を受けるため、必ず尿中クレアチニン補正（µg/g Cr）と曝露歴を併せて評価してください。基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません。',
        bands: {
          general_typical: '非曝露一般集団の目安範囲（< 2.0 µg/L）',
          mild_watch: '軽度上昇・経過確認域（2.0–9.99 µg/L）',
          occupational_watch: '職業曝露確認域（10.0–24.99 µg/L）',
          high_alert: '職業基準・著明高値警戒域（≥ 25.0 µg/L）',
        } as Record<UrineChromiumBand, string>,
        refSectionTitle:
          '尿中クロムの一般参考区分と対照表（検査機関・集団により異なる）',
        refSectionSubtitle:
          '非曝露の一般集団では尿中クロムは約 1.0–2.0 µg/L 未満が多く、六価クロム職業曝露の生物学的指標（ACGIH BEI 等）では作業中増加約 10 µg/L（または µg/g Cr）や週末値約 25 µg/L（または µg/g Cr）などが参照されます。基準範囲は検査機関・集団により異なるため参考用であり、医師の判断に代わるものではありません。',
        tableTitle: '尿中クロム（Cr）参考区分対照表',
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
        } as Record<UrineChromiumBand, string>,
        rowNotes: {
          general_typical:
            '非曝露の一般成人でよくみられる背景水準（約 2.0 µg/L 未満、多くは < 1.0 µg/L）。',
          mild_watch:
            '一般背景をやや上回る区分（2.0–9.99 µg/L）。クレアチニン補正（µg/g Cr）、三価クロムサプリ摂取、コバルトクロム人工関節、軽度曝露を確認してください。',
          occupational_watch:
            '六価クロム職業曝露の作業中モニタリング参考域（約 10 µg/L / 10 µg/g Cr）に達する区分。めっき・溶接・皮革作業の換気や保護具を確認し、クレアチニン補正再検と受診を行ってください。',
          high_alert:
            '一般的な職業生物学的限度目安（約 25 µg/L / 25 µg/g Cr）以上の高値域。早急に職場の六価クロム曝露源や人工関節摩耗を調べて受診してください。自己判断のキレート治療は厳禁です。',
        } as Record<UrineChromiumBand, string>,
        formulaSectionTitle: '換算係数口径と臨床上の注意点',
        caveats: [
          {
            title: 'クロム原子量（Cr ≈ 52.00 g/mol）に基づく換算口径',
            desc: `クロム原子量 ${CR_ATOMIC_WEIGHT.toFixed(2)} g/mol より、1 µg/L = ${URINE_CHROMIUM_UG_DL_PER_UG_L} µg/dL = 1000/${CR_ATOMIC_WEIGHT.toFixed(2)} ≈ ${URINE_CHROMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L（常用約 19.23 nmol/L）、1 µg/dL = ${URINE_CHROMIUM_UG_L_PER_UG_DL} µg/L ≈ ${URINE_CHROMIUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L、逆に 1 nmol/L = ${URINE_CHROMIUM_UG_L_PER_NMOL} µg/L = 0.0052 µg/dL です。`,
          },
          {
            title: '六価クロム（職業曝露）と三価クロム（必須微量元素）の違い',
            desc: '尿中クロムは電気めっき・溶接・皮革加工などの六価クロム Cr(VI) 職業曝露監視に用いられます。三価クロム Cr(III) は必須微量元素であり毒性口径が全く異なりますが、総尿中クロムは価数を区別しません。',
          },
          {
            title: '尿中クレアチニン補正と曝露歴の併用評価',
            desc: '随時尿 µg/L は尿の濃縮・希釈や採尿汚染で変動するため、必ず尿中クレアチニン補正（µg/g Cr）と職業歴・サプリメント・インプラント歴を組み合わせて解釈してください。',
          },
          {
            title: '職業曝露確認と受診・自己キレート禁止・検査機関差',
            desc: '高値時は職業曝露源を確認して受診し、自己判断のキレート排泄は絶対に行わないでください。基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません。',
          },
        ],
        reportTitle: 'DevToolBox 尿中クロム単位換算レポート',
        reportResultPrefix: '換算結果（尿中クロム Cr）',
        reportBandPrefix: '一般参考区分',
        reportBasisLine: `換算係数口径: Cr = ${CR_ATOMIC_WEIGHT.toFixed(2)} g/mol、1 µg/L = 0.1 µg/dL ≈ 19.23 nmol/L（厳密値 1000/${CR_ATOMIC_WEIGHT.toFixed(2)}）`,
        reportDisclaimer:
          '免責事項: 基準範囲は検査機関・集団により異なります。尿中クロムは主に六価クロム職業曝露（電気めっき・溶接・皮革）監視に用いられ、三価クロムは必須微量元素で毒性口径が全く異なります。クレアチニン補正と曝露歴を併せて評価し、上昇時は職業曝露を確認して受診し自己キレート排泄は行わないでください。参考用であり医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応の尿中クロム単位です。',
          empty_value: '尿中クロムの値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_URINE_CHROMIUM_UG_L}–${MAX_URINE_CHROMIUM_UG_L} µg/L（${MIN_URINE_CHROMIUM_UG_DL}–${MAX_URINE_CHROMIUM_UG_DL} µg/dL、${MIN_URINE_CHROMIUM_NMOL_L}–${MAX_URINE_CHROMIUM_NMOL_L} nmol/L）です。`,
        } as Record<UrineChromiumErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 升高须查职业暴露并就医 · 切勿自行排铬',
      disclaimerBody:
        '参考区间因实验室与人群而异。尿铬常用于六价铬 Cr(VI) 职业接触监测（如电镀、不锈钢焊接、皮革鞣制等），而三价铬 Cr(III) 为人体必需微量元素，两者毒性口径完全不同。单次尿铬须结合尿肌酐校正（µg/g Cr）与暴露史（职业、含铬营养补充剂、钴铬金属假体磨损等）综合评估；若升高须排查职业暴露并就医，切勿自行购买或服用排铬/螯合药物。',
      presetsLabel: '快捷预设',
      presetNames: {
        typical_1_0ug_l: '1.0 µg/L（一般常见）',
        boundary_2_0ug_l: '2.0 µg/L（38.46 nmol/L）',
        watch_0_5ug_dl: '0.5 µg/dL（5.0 µg/L）',
        bei_10_0ug_l: '10.0 µg/L（班中监测参考）',
        high_480_77nmol: '480.77 nmol/L（25 µg/L）',
        high_40ug_l: '40 µg/L（显著升高）',
      } as Record<UrineChromiumPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '尿铬三单位双向换算（µg/L ↔ µg/dL ↔ nmol/L）',
      unitLabel: '尿铬输入单位',
      inputLabel: '尿铬（Cr）实测值',
      inputHint:
        unit === 'ug_l'
          ? `有效范围：${MIN_URINE_CHROMIUM_UG_L}–${MAX_URINE_CHROMIUM_UG_L} µg/L · 1 µg/L = ${URINE_CHROMIUM_UG_DL_PER_UG_L} µg/dL ≈ ${URINE_CHROMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`
          : unit === 'ug_dl'
            ? `有效范围：${MIN_URINE_CHROMIUM_UG_DL}–${MAX_URINE_CHROMIUM_UG_DL} µg/dL · 1 µg/dL = ${URINE_CHROMIUM_UG_L_PER_UG_DL} µg/L ≈ ${URINE_CHROMIUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
            : `有效范围：${MIN_URINE_CHROMIUM_NMOL_L}–${MAX_URINE_CHROMIUM_NMOL_L} nmol/L · 1 nmol/L = ${URINE_CHROMIUM_UG_L_PER_NMOL} µg/L`,
      resultsTitle: '换算结果与常见参考区间定位',
      factorLabels: {
        ug_l: `nmol/L × ${URINE_CHROMIUM_UG_L_PER_NMOL}`,
        ug_dl: `µg/L × ${URINE_CHROMIUM_UG_DL_PER_UG_L}`,
        nmol_l: `1 µg/L ≈ ${URINE_CHROMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
      },
      spectrumTitle: '尿铬参考刻度 (µg/L·分段刻度)',
      criticalWarningTitle:
        '尿铬明显 / 显著升高提示 — 请排查职业暴露源、结合肌酐校正与暴露史就医 · 切勿自行排铬',
      criticalWarningBody:
        '尿铬达到 ≥ 10.0 µg/L（尤其 ≥ 25.0 µg/L 或 ≥ 480.77 nmol/L）须高度重视，请尽快排查六价铬职业接触源——如电镀、不锈钢焊接、皮革鞣制、铬酸盐颜料等作业环境——或金属人工关节磨损史，并结合同期尿肌酐校正（µg/g Cr）复查及就医评估。严禁自行购买或使用螯合排铬药物。',
      clinicalNoteTitle:
        '六价铬职业监测 vs 必需微量元素三价铬（毒性口径完全不同）· 须结合肌酐校正与暴露史',
      clinicalNoteBody:
        '尿铬常用于六价铬 Cr(VI) 职业接触监测（电镀、焊接、皮革等）；而三价铬 Cr(III) 是必需微量元素，与六价铬的毒性口径完全不同，但常规总尿铬检测不区分价态。随机尿数值易受饮水浓缩或采样污染影响，须结合尿肌酐校正（µg/g Cr）与职业/补充剂/植入物暴露史评估。参考区间因实验室与人群而异，仅供参考，不能替代医生判断。',
      bands: {
        general_typical: '一般非暴露常见范围（< 2.0 µg/L）',
        mild_watch: '轻度升高 / 关注复查区（2.0–9.99 µg/L）',
        occupational_watch: '职业接触监测阈值区（10.0–24.99 µg/L）',
        high_alert: '显著升高 / BEI 警戒区间（≥ 25.0 µg/L）',
      } as Record<UrineChromiumBand, string>,
      refSectionTitle:
        '尿铬常见参考区间提示与对照表（因实验室与人群而异）',
      refSectionSubtitle:
        '一般无明确铬暴露人群尿铬多低于约 1.0–2.0 µg/L；涉六价铬职业健康监护常采用独立生物限值口径（如 ACGIH BEI 对水溶性六价铬常见工作班中增高约 10 µg/L 或 10 µg/g 肌酐、周末约 25 µg/L 或 25 µg/g 肌酐）。下表仅为常见参考分层，不同实验室、人群与标准差异较大，仅供参考，不能替代医生判断。',
      tableTitle: '尿铬（Cr）常见参考分层对照表',
      colCategory: '参考分层',
      colUgL: 'µg/L',
      colUgDl: 'µg/dL',
      colNmol: 'nmol/L',
      colNote: '临床与暴露提示（仅供参考）',
      rowLabels: {
        general_typical: '一般常见范围',
        mild_watch: '轻度升高关注区',
        occupational_watch: '职业监测阈值区',
        high_alert: '显著升高警戒区',
      } as Record<UrineChromiumBand, string>,
      rowNotes: {
        general_typical:
          '一般非职业暴露人群常见背景范围（多低于约 2.0 µg/L，部分实验室标 < 1.0 µg/L）。',
        mild_watch:
          '高于一般背景（2.0–9.99 µg/L）。可能与尿液浓缩、三价铬营养补充剂、钴铬合金关节假体磨损或轻度暴露有关，建议结合尿肌酐校正（µg/g Cr）及暴露史复核。',
        occupational_watch:
          '达到或超过常见六价铬班中职业监测参考口径（约 10 µg/L 或约 10 µg/g Cr）。须核查电镀、焊接、皮革等岗位通风与防护，结合尿肌酐校正复查并就医评估。',
        high_alert:
          '达到或超过常见职业接触生物限值参考口径（约 25 µg/L 或约 25 µg/g Cr）。须尽快排查并脱离六价铬职业暴露源或评估假体情况，结合尿肌酐校正及时就医，切勿自行排铬。',
      } as Record<UrineChromiumBand, string>,
      formulaSectionTitle: '换算系数口径与临床注意事项',
      caveats: [
        {
          title: '基于铬原子量（Cr ≈ 52.00 g/mol）的换算口径',
          desc: `按铬原子量 ${CR_ATOMIC_WEIGHT.toFixed(2)} g/mol 计算：1 µg/L = ${URINE_CHROMIUM_UG_DL_PER_UG_L} µg/dL = 1000/${CR_ATOMIC_WEIGHT.toFixed(2)} ≈ ${URINE_CHROMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L（常用约 19.23 nmol/L），1 µg/dL = ${URINE_CHROMIUM_UG_L_PER_UG_DL} µg/L ≈ ${URINE_CHROMIUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L；反向 1 nmol/L = ${URINE_CHROMIUM_UG_L_PER_NMOL} µg/L = 0.0052 µg/dL。`,
        },
        {
          title: '六价铬职业监测 vs 三价铬必需微量元素（毒性口径不同）',
          desc: '尿铬常用于电镀、不锈钢焊接、皮革鞣制等六价铬 Cr(VI) 职业接触监测；而三价铬 Cr(III) 是人体必需微量元素，两者毒性口径完全不同，且常规尿总铬检测无法区分价态。',
        },
        {
          title: '须结合尿肌酐校正与暴露史评估',
          desc: '随机尿 µg/L 易受尿液稀释/浓缩与样本污染影响，判读时须结合同期尿肌酐校正（µg/g Cr）、职业暴露史、含铬补充剂及金属植入物史综合评估。',
        },
        {
          title: '升高须查职业暴露并就医 · 切勿自行排铬',
          desc: '发现尿铬升高应排查职业接触源并及时就医，切勿自行服用排铬螯合剂。参考区间因实验室与人群而异，仅供参考，不能替代医生判断。',
        },
      ],
      reportTitle: 'DevToolBox 尿铬单位换算报告',
      reportResultPrefix: '尿铬换算结果（Cr）',
      reportBandPrefix: '常见参考分层定位',
      reportBasisLine: `换算系数口径：铬原子量 Cr ≈ ${CR_ATOMIC_WEIGHT.toFixed(2)} g/mol，1 µg/L = 0.1 µg/dL ≈ 19.23 nmol/L（精确值 1000/${CR_ATOMIC_WEIGHT.toFixed(2)}）`,
      reportDisclaimer:
        '免责声明：参考区间因实验室与人群而异。尿铬常用于六价铬职业接触监测（电镀、焊接、皮革），三价铬为必需微量元素且毒性口径完全不同；须结合尿肌酐校正与暴露史评估。升高须查职业暴露并就医、切勿自行排铬。仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的尿铬单位。',
        empty_value: '请输入尿铬数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '尿铬数值必须大于 0。',
        value_out_of_range: `请输入有效尿铬范围：${MIN_URINE_CHROMIUM_UG_L}–${MAX_URINE_CHROMIUM_UG_L} µg/L（${MIN_URINE_CHROMIUM_UG_DL}–${MAX_URINE_CHROMIUM_UG_DL} µg/dL，${MIN_URINE_CHROMIUM_NMOL_L}–${MAX_URINE_CHROMIUM_NMOL_L} nmol/L）。`,
      } as Record<UrineChromiumErrorCode, string>,
    }
  }, [language, unit])

  const handleUnitSwitch = (nextUnit: UrineChromiumUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertUrineChromium(parsed, unit, nextUnit)
      setValue(formatInputForUnit(converted, nextUnit))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: UrineChromiumPreset) => {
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
                {URINE_CHROMIUM_UNIT_OPTIONS.map(opt => (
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
                htmlFor="urine-chromium-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="urine-chromium-value-input"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {URINE_CHROMIUM_UNIT_OPTIONS.find(u => u.id === unit)?.label}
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
                  {URINE_CHROMIUM_REFERENCE_RANGES.map(row => {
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
