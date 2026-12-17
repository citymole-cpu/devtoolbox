import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  CR_ATOMIC_WEIGHT,
  MAX_SERUM_CHROMIUM_NMOL_L,
  MAX_SERUM_CHROMIUM_UG_DL,
  MAX_SERUM_CHROMIUM_UG_L,
  MIN_SERUM_CHROMIUM_NMOL_L,
  MIN_SERUM_CHROMIUM_UG_DL,
  MIN_SERUM_CHROMIUM_UG_L,
  SERUM_CHROMIUM_GENERAL_MAX_UG_L,
  SERUM_CHROMIUM_HIGH_MIN_UG_L,
  SERUM_CHROMIUM_IMPLANT_WATCH_MIN_UG_L,
  SERUM_CHROMIUM_NMOL_PER_UG_DL,
  SERUM_CHROMIUM_NMOL_PER_UG_L,
  SERUM_CHROMIUM_REFERENCE_RANGES,
  SERUM_CHROMIUM_UG_DL_PER_UG_L,
  SERUM_CHROMIUM_UG_L_PER_NMOL,
  SERUM_CHROMIUM_UG_L_PER_UG_DL,
  convertSerumChromium,
  parseAndCalculateSerumChromium,
  type SerumChromiumBand,
  type SerumChromiumErrorCode,
  type SerumChromiumUnit,
} from '../../lib/serumChromiumConverter'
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

interface SerumChromiumPreset {
  id:
    | 'typical_0_5ug_l'
    | 'boundary_1_0ug_l'
    | 'watch_0_25ug_dl'
    | 'implant_5_0ug_l'
    | 'alert_134_62nmol'
    | 'high_20ug_l'
  unit: SerumChromiumUnit
  value: string
}

const PRESETS: readonly SerumChromiumPreset[] = [
  { id: 'typical_0_5ug_l', unit: 'ug_l', value: '0.5' },
  { id: 'boundary_1_0ug_l', unit: 'ug_l', value: '1.0' },
  { id: 'watch_0_25ug_dl', unit: 'ug_dl', value: '0.25' },
  { id: 'implant_5_0ug_l', unit: 'ug_l', value: '5.0' },
  { id: 'alert_134_62nmol', unit: 'nmol_l', value: '134.62' },
  { id: 'high_20ug_l', unit: 'ug_l', value: '20' },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<SerumChromiumBand, string> = {
  general_typical:
    'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800',
  mild_watch:
    'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800',
  implant_watch:
    'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/40 dark:text-orange-300 dark:border-orange-800',
  high_alert:
    'bg-red-100 text-red-900 border-red-300 dark:bg-red-950/60 dark:text-red-200 dark:border-red-800',
}

interface SpectrumSegment {
  band: SerumChromiumBand
  min: number
  max: number
  startPct: number
  widthPct: number
  color: string
  title: string
}

const SPECTRUM_MAX_DISPLAY_UG_L = 20

const SPECTRUM_SEGMENTS: readonly SpectrumSegment[] = [
  {
    band: 'general_typical',
    min: MIN_SERUM_CHROMIUM_UG_L,
    max: SERUM_CHROMIUM_GENERAL_MAX_UG_L,
    startPct: 0,
    widthPct: 24,
    color: 'bg-emerald-500',
    title: '< 1.00 µg/L',
  },
  {
    band: 'mild_watch',
    min: SERUM_CHROMIUM_GENERAL_MAX_UG_L,
    max: SERUM_CHROMIUM_IMPLANT_WATCH_MIN_UG_L,
    startPct: 24,
    widthPct: 28,
    color: 'bg-amber-400',
    title: '1.00 – 4.99 µg/L',
  },
  {
    band: 'implant_watch',
    min: SERUM_CHROMIUM_IMPLANT_WATCH_MIN_UG_L,
    max: SERUM_CHROMIUM_HIGH_MIN_UG_L,
    startPct: 52,
    widthPct: 22,
    color: 'bg-orange-500',
    title: '5.00 – 6.99 µg/L',
  },
  {
    band: 'high_alert',
    min: SERUM_CHROMIUM_HIGH_MIN_UG_L,
    max: SPECTRUM_MAX_DISPLAY_UG_L,
    startPct: 74,
    widthPct: 26,
    color: 'bg-red-600',
    title: '≥ 7.00 µg/L',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '0.05' },
  { pct: 24, label: '1.0' },
  { pct: 52, label: '5.0' },
  { pct: 74, label: '7.0' },
  { pct: 100, label: '20+' },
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

const SERUM_CHROMIUM_UNIT_OPTIONS: readonly {
  id: SerumChromiumUnit
  label: string
}[] = [
  { id: 'ug_l', label: 'µg/L' },
  { id: 'ug_dl', label: 'µg/dL' },
  { id: 'nmol_l', label: 'nmol/L' },
]

function formatInputForUnit(val: number, unit: SerumChromiumUnit): string {
  if (unit === 'ug_l') return val.toFixed(2)
  if (unit === 'ug_dl') return val.toFixed(3)
  return val.toFixed(2)
}

export default function SerumChromiumConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<SerumChromiumUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateSerumChromium({ value, unit }),
    [value, unit]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Cannot Replace Medical Judgment · Evaluate Prosthesis & Occupational History · Never Self-Chelate',
        disclaimerBody:
          'Reference intervals vary by laboratory and population. Serum chromium is normally very low in unexposed adults and is highly susceptible to pre-analytical contamination from standard stainless-steel venipuncture needles or collection tubes. Metal-on-metal hip prosthesis wear can elevate serum chromium, while trivalent Cr(III) (essential nutrient) and hexavalent Cr(VI) (toxic occupational hazard) have completely different toxicity profiles. Elevated readings require medical evaluation combining prosthesis and occupational exposure history—do NOT attempt unsupervised chromium chelation.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          typical_0_5ug_l: '0.5 µg/L (General Ref)',
          boundary_1_0ug_l: '1.0 µg/L (19.23 nmol/L)',
          watch_0_25ug_dl: '0.25 µg/dL (2.5 µg/L)',
          implant_5_0ug_l: '5.0 µg/L (Implant Watch)',
          alert_134_62nmol: '134.62 nmol/L (7 µg/L)',
          high_20ug_l: '20 µg/L (High Alert)',
        } as Record<SerumChromiumPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle:
          'Serum Chromium (Cr) Converter (µg/L ↔ µg/dL ↔ nmol/L)',
        unitLabel: 'Serum Chromium Input Unit',
        inputLabel: 'Serum Chromium (Cr) Value',
        inputHint:
          unit === 'ug_l'
            ? `Valid range: ${MIN_SERUM_CHROMIUM_UG_L}–${MAX_SERUM_CHROMIUM_UG_L} µg/L · 1 µg/L = ${SERUM_CHROMIUM_UG_DL_PER_UG_L} µg/dL ≈ ${SERUM_CHROMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`
            : unit === 'ug_dl'
              ? `Valid range: ${MIN_SERUM_CHROMIUM_UG_DL}–${MAX_SERUM_CHROMIUM_UG_DL} µg/dL · 1 µg/dL = ${SERUM_CHROMIUM_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_CHROMIUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
              : `Valid range: ${MIN_SERUM_CHROMIUM_NMOL_L}–${MAX_SERUM_CHROMIUM_NMOL_L} nmol/L · 1 nmol/L = ${SERUM_CHROMIUM_UG_L_PER_NMOL} µg/L`,
        resultsTitle: 'Converted Values & Common Reference Tier',
        factorLabels: {
          ug_l: `nmol/L × ${SERUM_CHROMIUM_UG_L_PER_NMOL}`,
          ug_dl: `µg/L × ${SERUM_CHROMIUM_UG_DL_PER_UG_L}`,
          nmol_l: `1 µg/L ≈ ${SERUM_CHROMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
        },
        spectrumTitle: 'Serum Chromium Reference Scale (µg/L, piecewise)',
        criticalWarningTitle:
          'Elevated Serum Chromium Alert — Evaluate Prosthesis Wear, Occupational Exposure & Contamination with a Physician',
        criticalWarningBody:
          'Serum chromium ≥ 5.0 µg/L (and especially ≥ 7.0 µg/L / ≥ 134.62 nmol/L) requires medical evaluation combining metal-on-metal hip prosthesis status, occupational hexavalent chromium Cr(VI) exposure history (electroplating, stainless-steel welding, leather tanning), and repeat testing using trace-element-free collection equipment to rule out stainless-steel needle contamination. Never attempt unsupervised chelation.',
        clinicalNoteTitle:
          'Stainless-Steel Contamination Risk · MoM Hip Implants · Cr(III) vs. Cr(VI)',
        clinicalNoteBody:
          'Normal serum chromium is very low, so standard stainless-steel needles or non-trace-element tubes easily cause false highs. Metal-on-metal hip prosthesis wear can also elevate blood chromium. Note that essential trivalent Cr(III) and toxic hexavalent Cr(VI) have completely different toxicity profiles. Reference intervals vary by lab and population; cannot replace medical judgment.',
        bands: {
          general_typical: 'Typical Unexposed Range (< 1.0 µg/L)',
          mild_watch: 'Mild Elevation / Contamination Check (1.0–4.99 µg/L)',
          implant_watch: 'Prosthesis / Exposure Watch Tier (5.0–6.99 µg/L)',
          high_alert: 'Elevated Surveillance Alert (≥ 7.0 µg/L)',
        } as Record<SerumChromiumBand, string>,
        refSectionTitle:
          'Serum Chromium Reference Prompts & Table (Varies by Lab & Population)',
        refSectionSubtitle:
          'In unexposed general adults, serum chromium is very low (many clinical labs cite < 0.5–1.4 µg/L). Metal-on-metal hip arthroplasty surveillance often uses ~7 µg/L (≈ 134.62 nmol/L) as a key clinical investigation threshold, while pre-analytical stainless-steel contamination is a common pitfall. Reference intervals vary by laboratory and population—for reference only and cannot replace medical judgment.',
        tableTitle: 'Serum Chromium (Cr) Reference Tier Table',
        colCategory: 'Reference Tier',
        colUgL: 'µg/L',
        colUgDl: 'µg/dL',
        colNmol: 'nmol/L',
        colNote: 'Clinical & Exposure Context (Reference Only)',
        rowLabels: {
          general_typical: 'Unexposed Baseline',
          mild_watch: 'Mild / Watch Tier',
          implant_watch: 'Implant / Exposure Watch',
          high_alert: 'Surveillance Alert Tier',
        } as Record<SerumChromiumBand, string>,
        rowNotes: {
          general_typical:
            'Typical background range in unexposed adults without metal implants (< ~1.0 µg/L; some labs cite < 0.5–1.4 µg/L).',
          mild_watch:
            'Mildly above typical unexposed baseline (1.0–4.99 µg/L). Rule out stainless-steel needle/tube contamination with trace-element-free collection, and review Cr(III) supplement use or well-functioning hip prostheses.',
          implant_watch:
            'Moderate elevation approaching the ~7.0 µg/L metal-on-metal hip implant surveillance threshold (5.0–6.99 µg/L). Evaluate prosthesis wear, occupational Cr(VI) exposure, and repeat with anti-contamination draw.',
          high_alert:
            'Reaches or exceeds common ~7.0 µg/L (≈ 134.62 nmol/L) metal-on-metal hip replacement investigation threshold. Seek prompt orthopedic/medical evaluation combining implant and occupational exposure history. Never self-chelate.',
        } as Record<SerumChromiumBand, string>,
        formulaSectionTitle: 'Conversion Basis & Key Clinical Caveats',
        caveats: [
          {
            title: 'Atomic-Weight Conversion Basis (Cr ≈ 52.00 g/mol)',
            desc: `Calculated from chromium atomic weight (${CR_ATOMIC_WEIGHT.toFixed(2)} g/mol): 1 µg/L = ${SERUM_CHROMIUM_UG_DL_PER_UG_L} µg/dL = 1000/${CR_ATOMIC_WEIGHT.toFixed(2)} ≈ ${SERUM_CHROMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L (commonly ≈ 19.23 nmol/L); 1 µg/dL = ${SERUM_CHROMIUM_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_CHROMIUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L; conversely 1 nmol/L = ${SERUM_CHROMIUM_UG_L_PER_NMOL} µg/L = 0.0052 µg/dL.`,
          },
          {
            title: 'Extreme Sensitivity to Stainless-Steel Collection Contamination',
            desc: 'Baseline serum chromium is extremely low, and routine stainless-steel needles or non-trace-element collection tubes can easily contaminate samples and cause false elevation. Unexpectedly high values should be verified with dedicated trace-element-free collection.',
          },
          {
            title: 'Metal-on-Metal Hip Prosthesis Wear & Cr(III) vs. Cr(VI)',
            desc: 'Wear/corrosion of metal-on-metal hip implants can release cobalt and chromium ions into blood. Meanwhile, trivalent Cr(III) (trace nutrient) and hexavalent Cr(VI) (occupational carcinogen in electroplating/welding) have completely different toxicity profiles, yet total serum Cr does not speciate valence.',
          },
          {
            title: 'Evaluate with Prosthesis & Exposure History · Never Self-Chelate',
            desc: 'Elevated serum chromium must be assessed by a physician together with prosthesis and occupational exposure history; never take unsupervised chelators or "detox" products. Reference intervals vary by laboratory and population; cannot replace medical judgment.',
          },
        ],
        reportTitle: 'DevToolBox Serum Chromium Conversion Report',
        reportResultPrefix: 'Converted Serum Chromium (Cr)',
        reportBandPrefix: 'Common Reference Tier',
        reportBasisLine: `Conversion Basis: Cr = ${CR_ATOMIC_WEIGHT.toFixed(2)} g/mol, 1 µg/L = 0.1 µg/dL ≈ 19.23 nmol/L (exact 1000/${CR_ATOMIC_WEIGHT.toFixed(2)})`,
        reportDisclaimer:
          'Disclaimer: Reference intervals vary by lab and population. Serum chromium is normally very low and easily contaminated by stainless-steel collection equipment; metal-on-metal hip prosthesis wear can elevate levels, and Cr(III) vs. Cr(VI) have completely different toxicity profiles. If elevated, consult a physician with prosthesis & occupational exposure history and do NOT self-chelate. For reference only, cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported serum chromium unit.',
          empty_value: 'Please enter a serum chromium value.',
          invalid_value: 'Please enter a valid numeric serum chromium value.',
          non_positive_value: 'Serum chromium value must be greater than 0.',
          value_out_of_range: `Serum chromium must be between ${MIN_SERUM_CHROMIUM_UG_L}–${MAX_SERUM_CHROMIUM_UG_L} µg/L (${MIN_SERUM_CHROMIUM_UG_DL}–${MAX_SERUM_CHROMIUM_UG_DL} µg/dL, ${MIN_SERUM_CHROMIUM_NMOL_L}–${MAX_SERUM_CHROMIUM_NMOL_L} nmol/L).`,
        } as Record<SerumChromiumErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の判断に代わるものではありません・人工関節/職業曝露歴を含め受診評価を・自己キレート厳禁',
        disclaimerBody:
          '基準範囲は検査機関や集団により異なります。血清クロムは通常非常に低値であり、一般的なステンレス製採血器具による検体汚染（偽高値）を極めて受けやすい項目です。メタルオンメタル人工股関節の摩耗で血中クロムが上昇することがあり、必須微量元素の三価クロム Cr(III) と毒性の強い六価クロム Cr(VI) では毒性口径が全く異なります。高値時は人工関節や職業曝露歴を含め医師の診察を受け、自己判断でのキレート・排泄療法は絶対に行わないでください。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          typical_0_5ug_l: '0.5 µg/L（一般目安）',
          boundary_1_0ug_l: '1.0 µg/L（19.23 nmol/L）',
          watch_0_25ug_dl: '0.25 µg/dL（2.5 µg/L）',
          implant_5_0ug_l: '5.0 µg/L（経過監視域）',
          alert_134_62nmol: '134.62 nmol/L（7 µg/L）',
          high_20ug_l: '20 µg/L（著明高値）',
        } as Record<SerumChromiumPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle: '血清クロム（Cr）単位換算（µg/L ↔ µg/dL ↔ nmol/L）',
        unitLabel: '血清クロム 入力単位',
        inputLabel: '血清クロム（Cr）実測値',
        inputHint:
          unit === 'ug_l'
            ? `有効範囲: ${MIN_SERUM_CHROMIUM_UG_L}–${MAX_SERUM_CHROMIUM_UG_L} µg/L · 1 µg/L = ${SERUM_CHROMIUM_UG_DL_PER_UG_L} µg/dL ≈ ${SERUM_CHROMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`
            : unit === 'ug_dl'
              ? `有効範囲: ${MIN_SERUM_CHROMIUM_UG_DL}–${MAX_SERUM_CHROMIUM_UG_DL} µg/dL · 1 µg/dL = ${SERUM_CHROMIUM_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_CHROMIUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
              : `有効範囲: ${MIN_SERUM_CHROMIUM_NMOL_L}–${MAX_SERUM_CHROMIUM_NMOL_L} nmol/L · 1 nmol/L = ${SERUM_CHROMIUM_UG_L_PER_NMOL} µg/L`,
        resultsTitle: '換算結果と一般参考区分',
        factorLabels: {
          ug_l: `nmol/L × ${SERUM_CHROMIUM_UG_L_PER_NMOL}`,
          ug_dl: `µg/L × ${SERUM_CHROMIUM_UG_DL_PER_UG_L}`,
          nmol_l: `1 µg/L ≈ ${SERUM_CHROMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
        },
        spectrumTitle: '血清クロム 参考スケール (µg/L・区間分割)',
        criticalWarningTitle:
          '血清クロム上昇への注意 — 人工関節摩耗・職業曝露・採血器具汚染を含め受診評価を（自己キレート厳禁）',
        criticalWarningBody:
          '血清クロムが 5.0 µg/L 以上（特に 7.0 µg/L 以上 / 134.62 nmol/L 以上）の場合は、メタルオンメタル人工股関節の摩耗や六価クロム職業曝露（電気めっき・ステンレス溶接・皮革等）の有無、および微量元素専用採血器具での汚染除外再検を含めて医師の評価を受けてください。自己判断でのキレート剤・排泄療法は厳禁です。',
        clinicalNoteTitle:
          'ステンレス採血器具汚染リスク・人工股関節摩耗・Cr(III) と Cr(VI) の違い',
        clinicalNoteBody:
          '血清クロムは通常ごく低濃度であるため、一般的なステンレス採血針や非専用採血管で容易に汚染され偽高値となります。また、メタルオンメタル人工股関節の摩耗で血中クロムが上昇します。なお三価クロム Cr(III) と六価クロム Cr(VI) は毒性口径が全く異なります。基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません。',
        bands: {
          general_typical: '非曝露一般集団の目安範囲（< 1.0 µg/L）',
          mild_watch: '軽度上昇・汚染/経過確認域（1.0–4.99 µg/L）',
          implant_watch: '人工関節・曝露重点確認域（5.0–6.99 µg/L）',
          high_alert: '経過精査警戒域（≥ 7.0 µg/L）',
        } as Record<SerumChromiumBand, string>,
        refSectionTitle:
          '血清クロムの一般参考区分と対照表（検査機関・集団により異なる）',
        refSectionSubtitle:
          '非曝露の一般成人では血清クロムは非常に低値（多くの検査機関で約 0.5–1.4 µg/L 未満）です。メタルオンメタル人工股関節の経過監視では約 7 µg/L（≈ 134.62 nmol/L）が精査目安として参照されることがあります。基準範囲は検査機関・集団により異なるため参考用であり、医師の判断に代わるものではありません。',
        tableTitle: '血清クロム（Cr）参考区分対照表',
        colCategory: '参考区分',
        colUgL: 'µg/L',
        colUgDl: 'µg/dL',
        colNmol: 'nmol/L',
        colNote: '臨床・曝露上の補足（参考用）',
        rowLabels: {
          general_typical: '非曝露目安範囲',
          mild_watch: '軽度上昇・確認域',
          implant_watch: '人工関節/曝露確認域',
          high_alert: '精査警戒域',
        } as Record<SerumChromiumBand, string>,
        rowNotes: {
          general_typical:
            '非曝露かつ金属人工関節のない一般成人でよくみられる背景水準（約 1.0 µg/L 未満、施設により < 0.5–1.4 µg/L 等）。',
          mild_watch:
            '一般背景をやや上回る区分（1.0–4.99 µg/L）。ステンレス採血器具による汚染除外（専用採血）、三価クロムサプリ摂取、安定した金属製人工関節の影響を確認してください。',
          implant_watch:
            '人工股関節の精査目安（約 7.0 µg/L）に近づく上昇域（5.0–6.99 µg/L）。人工関節摩耗や職業曝露を確認し、汚染対策採血で再検・受診してください。',
          high_alert:
            'メタルオンメタル人工股関節の代表的な精査閾値（約 7.0 µg/L / 134.62 nmol/L）以上の高値域。人工関節歴・職業曝露歴を含め速やかに受診評価を受けてください。自己キレート治療は厳禁です。',
        } as Record<SerumChromiumBand, string>,
        formulaSectionTitle: '換算係数口径と臨床上の注意点',
        caveats: [
          {
            title: 'クロム原子量（Cr ≈ 52.00 g/mol）に基づく換算口径',
            desc: `クロム原子量 ${CR_ATOMIC_WEIGHT.toFixed(2)} g/mol より、1 µg/L = ${SERUM_CHROMIUM_UG_DL_PER_UG_L} µg/dL = 1000/${CR_ATOMIC_WEIGHT.toFixed(2)} ≈ ${SERUM_CHROMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L（常用約 19.23 nmol/L）、1 µg/dL = ${SERUM_CHROMIUM_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_CHROMIUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L、逆に 1 nmol/L = ${SERUM_CHROMIUM_UG_L_PER_NMOL} µg/L = 0.0052 µg/dL です。`,
          },
          {
            title: 'ステンレス採血器具による検体汚染を非常に受けやすい',
            desc: '正常の血清クロムは極低濃度のため、通常のステンレス製採血針や非専用採血管で容易に汚染され偽高値となります。予期せぬ高値は微量元素専用採血器具での再検確認が重要です。',
          },
          {
            title: '金属人工股関節摩耗と三価・六価クロムの毒性差',
            desc: 'メタルオンメタル人工股関節の摩耗は血中クロム上昇の代表的原因です。また必須微量元素の三価クロム Cr(III) と有毒な六価クロム Cr(VI) は毒性口径が全く異なりますが、総血清クロムは価数を区別しません。',
          },
          {
            title: '人工関節・曝露歴を含めた受診評価と自己キレート禁止',
            desc: '高値時は人工関節歴と職業曝露歴を医師に伝えて評価を受け、自己判断でのキレート排泄は絶対に行わないでください。基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません。',
          },
        ],
        reportTitle: 'DevToolBox 血清クロム単位換算レポート',
        reportResultPrefix: '換算結果（血清クロム Cr）',
        reportBandPrefix: '一般参考区分',
        reportBasisLine: `換算係数口径: Cr = ${CR_ATOMIC_WEIGHT.toFixed(2)} g/mol、1 µg/L = 0.1 µg/dL ≈ 19.23 nmol/L（厳密値 1000/${CR_ATOMIC_WEIGHT.toFixed(2)}）`,
        reportDisclaimer:
          '免責事項: 基準範囲は検査機関・集団により異なります。血清クロムは通常極めて低くステンレス製採血器具で汚染されやすい項目です。金属人工股関節の摩耗で上昇し得、三価・六価クロムは毒性口径が全く異なります。上昇時は人工関節歴・職業曝露歴を含め受診し自己キレート排泄は行わないでください。参考用であり医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応の血清クロム単位です。',
          empty_value: '血清クロムの値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_SERUM_CHROMIUM_UG_L}–${MAX_SERUM_CHROMIUM_UG_L} µg/L（${MIN_SERUM_CHROMIUM_UG_DL}–${MAX_SERUM_CHROMIUM_UG_DL} µg/dL、${MIN_SERUM_CHROMIUM_NMOL_L}–${MAX_SERUM_CHROMIUM_NMOL_L} nmol/L）です。`,
        } as Record<SerumChromiumErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 升高须结合假体与职业暴露史就医评估 · 切勿自行排铬',
      disclaimerBody:
        '参考区间因实验室与人群而异。正常人血清铬浓度很低，且样本极易受常规不锈钢采血针或非专用采血管污染而假性升高；金属对金属髋关节假体磨损也可使血铬升高；同时三价铬 Cr(III)（必需微量元素）与六价铬 Cr(VI)（剧毒职业危害物）的毒性口径完全不同。若结果升高，须结合人工假体与职业暴露史及时就医评估并排查采样污染，切勿自行服用排铬或螯合药物。',
      presetsLabel: '快捷预设',
      presetNames: {
        typical_0_5ug_l: '0.5 µg/L（一般常见）',
        boundary_1_0ug_l: '1.0 µg/L（19.23 nmol/L）',
        watch_0_25ug_dl: '0.25 µg/dL（2.5 µg/L）',
        implant_5_0ug_l: '5.0 µg/L（假体关注区）',
        alert_134_62nmol: '134.62 nmol/L（7 µg/L）',
        high_20ug_l: '20 µg/L（显著升高）',
      } as Record<SerumChromiumPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '血清铬三单位双向换算（µg/L ↔ µg/dL ↔ nmol/L）',
      unitLabel: '血清铬输入单位',
      inputLabel: '血清铬（Cr）实测值',
      inputHint:
        unit === 'ug_l'
          ? `有效范围：${MIN_SERUM_CHROMIUM_UG_L}–${MAX_SERUM_CHROMIUM_UG_L} µg/L · 1 µg/L = ${SERUM_CHROMIUM_UG_DL_PER_UG_L} µg/dL ≈ ${SERUM_CHROMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`
          : unit === 'ug_dl'
            ? `有效范围：${MIN_SERUM_CHROMIUM_UG_DL}–${MAX_SERUM_CHROMIUM_UG_DL} µg/dL · 1 µg/dL = ${SERUM_CHROMIUM_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_CHROMIUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
            : `有效范围：${MIN_SERUM_CHROMIUM_NMOL_L}–${MAX_SERUM_CHROMIUM_NMOL_L} nmol/L · 1 nmol/L = ${SERUM_CHROMIUM_UG_L_PER_NMOL} µg/L`,
      resultsTitle: '换算结果与常见参考区间定位',
      factorLabels: {
        ug_l: `nmol/L × ${SERUM_CHROMIUM_UG_L_PER_NMOL}`,
        ug_dl: `µg/L × ${SERUM_CHROMIUM_UG_DL_PER_UG_L}`,
        nmol_l: `1 µg/L ≈ ${SERUM_CHROMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
      },
      spectrumTitle: '血清铬参考刻度 (µg/L·分段刻度)',
      criticalWarningTitle:
        '血清铬明显 / 显著升高提示 — 请结合假体与职业暴露史就医评估、排查不锈钢采血污染、切勿自行排铬',
      criticalWarningBody:
        '血清铬达到 ≥ 5.0 µg/L（尤其 ≥ 7.0 µg/L 或 ≥ 134.62 nmol/L）须高度重视，请结合金属对金属髋关节假体磨损史、职业六价铬接触史（电镀、不锈钢焊接、皮革鞣制等）以及是否使用微量元素专用防污染采血器具复核，及时至骨科或临床专科就医评估。严禁自行购买或服用排铬/螯合药物。',
      clinicalNoteTitle:
        '极易受不锈钢采血器具污染 · 金属对金属髋假体磨损 · 三价铬与六价铬毒性口径完全不同',
      clinicalNoteBody:
        '血清铬本底一般很低，普通不锈钢采血针、非微量元素专用采血管极易造成样本污染假性升高；金属对金属髋关节假体磨损也会使血铬升高。此外，三价铬 Cr(III) 与六价铬 Cr(VI) 毒性口径完全不同。参考区间因实验室与人群而异，仅供参考，不能替代医生判断。',
      bands: {
        general_typical: '一般非暴露常见范围（< 1.0 µg/L）',
        mild_watch: '轻度升高 / 排查污染关注区（1.0–4.99 µg/L）',
        implant_watch: '假体磨损 / 暴露重点关注区（5.0–6.99 µg/L）',
        high_alert: '显著升高 / 假体随访警戒区（≥ 7.0 µg/L）',
      } as Record<SerumChromiumBand, string>,
      refSectionTitle:
        '血清铬常见参考区间提示与对照表（因实验室与人群而异）',
      refSectionSubtitle:
        '一般未暴露成人血清铬通常很低（许多临床实验室以约 < 0.5–1.4 µg/L 为常见参考上限）；骨科金属对金属髋关节假体随访常将约 7 µg/L（≈ 134.62 nmol/L）作为重要临床排查参考阈值，且样本极易受不锈钢采血器具污染干扰。下表仅为常见参考分层，不同实验室、人群与标准差异较大，仅供参考，不能替代医生判断。',
      tableTitle: '血清铬（Cr）常见参考分层对照表',
      colCategory: '参考分层',
      colUgL: 'µg/L',
      colUgDl: 'µg/dL',
      colNmol: 'nmol/L',
      colNote: '临床与暴露提示（仅供参考）',
      rowLabels: {
        general_typical: '一般常见范围',
        mild_watch: '轻度升高关注区',
        implant_watch: '假体/暴露关注区',
        high_alert: '随访警戒区间',
      } as Record<SerumChromiumBand, string>,
      rowNotes: {
        general_typical:
          '一般无职业暴露且无金属假体成人常见本底范围（多低于约 1.0 µg/L，部分实验室标 < 0.5–1.4 µg/L）。',
        mild_watch:
          '轻度高于一般本底（1.0–4.99 µg/L）。须核查是否使用防污染微量元素专用采血管以排除不锈钢采血针污染，并留意含铬补充剂或稳定期金属髋假体释放。',
        implant_watch:
          '中度升高并接近常见 ~7.0 µg/L 金属对金属髋假体排查阈值（5.0–6.99 µg/L）。建议排查人工关节磨损或职业接触，并用专用防污染管复采就医评估。',
        high_alert:
          '达到或超过常见金属对金属髋关节假体临床排查参考阈值（约 7.0 µg/L / 134.62 nmol/L）。须结合假体与职业暴露史及时就医评估并核实采样污染，切勿自行排铬。',
      } as Record<SerumChromiumBand, string>,
      formulaSectionTitle: '换算系数口径与临床注意事项',
      caveats: [
        {
          title: '基于铬原子量（Cr ≈ 52.00 g/mol）的换算口径',
          desc: `按铬原子量 ${CR_ATOMIC_WEIGHT.toFixed(2)} g/mol 计算：1 µg/L = ${SERUM_CHROMIUM_UG_DL_PER_UG_L} µg/dL = 1000/${CR_ATOMIC_WEIGHT.toFixed(2)} ≈ ${SERUM_CHROMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L（常用约 19.23 nmol/L），1 µg/dL = ${SERUM_CHROMIUM_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_CHROMIUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L；反向 1 nmol/L = ${SERUM_CHROMIUM_UG_L_PER_NMOL} µg/L = 0.0052 µg/dL。`,
        },
        {
          title: '样本极易受不锈钢采血器具污染',
          desc: '正常人血清铬含量一般很低，普通不锈钢采血针、非微量元素专用采血管或皮肤粉尘极易造成假性升高。意外升高时需用塑料套管针及微量元素专用管复采核实。',
        },
        {
          title: '金属对金属髋假体磨损 & 三价铬 vs 六价铬毒性差异',
          desc: '金属对金属髋关节假体磨损/腐蚀可使血铬与血钴显著升高；同时人体必需的三价铬 Cr(III) 与高毒性的职业六价铬 Cr(VI) 毒性口径完全不同，常规总血清铬检测不区分价态。',
        },
        {
          title: '升高须结合假体与职业暴露史就医评估 · 切勿自行排铬',
          desc: '发现血清铬升高须携带人工假体与职业暴露史及时就医由医生评估，切勿自行购买或服用螯合排铬药物。参考区间因实验室与人群而异，仅供参考，不能替代医生判断。',
        },
      ],
      reportTitle: 'DevToolBox 血清铬单位换算报告',
      reportResultPrefix: '血清铬换算结果（Cr）',
      reportBandPrefix: '常见参考分层定位',
      reportBasisLine: `换算系数口径：铬原子量 Cr ≈ ${CR_ATOMIC_WEIGHT.toFixed(2)} g/mol，1 µg/L = 0.1 µg/dL ≈ 19.23 nmol/L（精确值 1000/${CR_ATOMIC_WEIGHT.toFixed(2)}）`,
      reportDisclaimer:
        '免责声明：参考区间因实验室与人群而异。血清铬一般很低且极易受不锈钢采血器具污染；金属对金属髋关节假体磨损可升高血铬；三价铬与六价铬毒性口径完全不同。升高须结合假体与职业暴露史就医评估、切勿自行排铬。仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的血清铬单位。',
        empty_value: '请输入血清铬数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '血清铬数值必须大于 0。',
        value_out_of_range: `请输入有效血清铬范围：${MIN_SERUM_CHROMIUM_UG_L}–${MAX_SERUM_CHROMIUM_UG_L} µg/L（${MIN_SERUM_CHROMIUM_UG_DL}–${MAX_SERUM_CHROMIUM_UG_DL} µg/dL，${MIN_SERUM_CHROMIUM_NMOL_L}–${MAX_SERUM_CHROMIUM_NMOL_L} nmol/L）。`,
      } as Record<SerumChromiumErrorCode, string>,
    }
  }, [language, unit])

  const handleUnitSwitch = (nextUnit: SerumChromiumUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertSerumChromium(parsed, unit, nextUnit)
      setValue(formatInputForUnit(converted, nextUnit))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: SerumChromiumPreset) => {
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
                {SERUM_CHROMIUM_UNIT_OPTIONS.map(opt => (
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
                htmlFor="serum-chromium-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="serum-chromium-value-input"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {SERUM_CHROMIUM_UNIT_OPTIONS.find(u => u.id === unit)?.label}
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
                {data.isImplantWatchOrAbove && (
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
                  {SERUM_CHROMIUM_REFERENCE_RANGES.map(row => {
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
