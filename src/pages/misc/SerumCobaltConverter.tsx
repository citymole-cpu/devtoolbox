import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  CO_ATOMIC_WEIGHT,
  MAX_SERUM_COBALT_NMOL_L,
  MAX_SERUM_COBALT_UG_DL,
  MAX_SERUM_COBALT_UG_L,
  MIN_SERUM_COBALT_NMOL_L,
  MIN_SERUM_COBALT_UG_DL,
  MIN_SERUM_COBALT_UG_L,
  SERUM_COBALT_GENERAL_MAX_UG_L,
  SERUM_COBALT_HIGH_MIN_UG_L,
  SERUM_COBALT_IMPLANT_WATCH_MIN_UG_L,
  SERUM_COBALT_NMOL_PER_UG_DL,
  SERUM_COBALT_NMOL_PER_UG_L,
  SERUM_COBALT_REFERENCE_RANGES,
  SERUM_COBALT_UG_DL_PER_UG_L,
  SERUM_COBALT_UG_L_PER_NMOL,
  SERUM_COBALT_UG_L_PER_UG_DL,
  convertSerumCobalt,
  parseAndCalculateSerumCobalt,
  type SerumCobaltBand,
  type SerumCobaltErrorCode,
  type SerumCobaltUnit,
} from '../../lib/serumCobaltConverter'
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

interface SerumCobaltPreset {
  id:
    | 'typical_0_5ug_l'
    | 'boundary_1_0ug_l'
    | 'watch_0_25ug_dl'
    | 'implant_5_0ug_l'
    | 'alert_118_79nmol'
    | 'high_20ug_l'
  unit: SerumCobaltUnit
  value: string
}

const PRESETS: readonly SerumCobaltPreset[] = [
  { id: 'typical_0_5ug_l', unit: 'ug_l', value: '0.5' },
  { id: 'boundary_1_0ug_l', unit: 'ug_l', value: '1.0' },
  { id: 'watch_0_25ug_dl', unit: 'ug_dl', value: '0.25' },
  { id: 'implant_5_0ug_l', unit: 'ug_l', value: '5.0' },
  { id: 'alert_118_79nmol', unit: 'nmol_l', value: '118.79' },
  { id: 'high_20ug_l', unit: 'ug_l', value: '20' },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<SerumCobaltBand, string> = {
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
  band: SerumCobaltBand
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
    min: MIN_SERUM_COBALT_UG_L,
    max: SERUM_COBALT_GENERAL_MAX_UG_L,
    startPct: 0,
    widthPct: 24,
    color: 'bg-emerald-500',
    title: '< 1.00 µg/L',
  },
  {
    band: 'mild_watch',
    min: SERUM_COBALT_GENERAL_MAX_UG_L,
    max: SERUM_COBALT_IMPLANT_WATCH_MIN_UG_L,
    startPct: 24,
    widthPct: 28,
    color: 'bg-amber-400',
    title: '1.00 – 4.99 µg/L',
  },
  {
    band: 'implant_watch',
    min: SERUM_COBALT_IMPLANT_WATCH_MIN_UG_L,
    max: SERUM_COBALT_HIGH_MIN_UG_L,
    startPct: 52,
    widthPct: 22,
    color: 'bg-orange-500',
    title: '5.00 – 6.99 µg/L',
  },
  {
    band: 'high_alert',
    min: SERUM_COBALT_HIGH_MIN_UG_L,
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

const SERUM_COBALT_UNIT_OPTIONS: readonly {
  id: SerumCobaltUnit
  label: string
}[] = [
  { id: 'ug_l', label: 'µg/L' },
  { id: 'ug_dl', label: 'µg/dL' },
  { id: 'nmol_l', label: 'nmol/L' },
]

function formatInputForUnit(val: number, unit: SerumCobaltUnit): string {
  if (unit === 'ug_l') return val.toFixed(2)
  if (unit === 'ug_dl') return val.toFixed(3)
  return val.toFixed(2)
}

export default function SerumCobaltConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<SerumCobaltUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateSerumCobalt({ value, unit }),
    [value, unit]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Cannot Replace Medical Judgment · Serum ≠ Whole-Blood Thresholds · Never Self-Chelate',
        disclaimerBody:
          'Reference intervals vary by laboratory and population, and serum vs. whole-blood cobalt matrices/cutoffs are NOT directly interchangeable. Blood cobalt is normally very low in unexposed individuals; metal-on-metal (MoM) hip prosthesis wear is a common cause of elevation, and severely high levels can affect the myocardium, thyroid, and nervous system. If elevated, seek medical evaluation combining prosthesis type and symptoms—do NOT attempt unsupervised cobalt chelation.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          typical_0_5ug_l: '0.5 µg/L (General Ref)',
          boundary_1_0ug_l: '1.0 µg/L (16.97 nmol/L)',
          watch_0_25ug_dl: '0.25 µg/dL (2.5 µg/L)',
          implant_5_0ug_l: '5.0 µg/L (Implant Watch)',
          alert_118_79nmol: '118.79 nmol/L (7 µg/L)',
          high_20ug_l: '20 µg/L (High Alert)',
        } as Record<SerumCobaltPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle:
          'Serum / Whole-Blood Cobalt (Co) Converter (µg/L ↔ µg/dL ↔ nmol/L)',
        unitLabel: 'Serum / Blood Cobalt Input Unit',
        inputLabel: 'Serum / Blood Cobalt (Co) Value',
        inputHint:
          unit === 'ug_l'
            ? `Valid range: ${MIN_SERUM_COBALT_UG_L}–${MAX_SERUM_COBALT_UG_L} µg/L · 1 µg/L = ${SERUM_COBALT_UG_DL_PER_UG_L} µg/dL ≈ ${SERUM_COBALT_NMOL_PER_UG_L.toFixed(2)} nmol/L`
            : unit === 'ug_dl'
              ? `Valid range: ${MIN_SERUM_COBALT_UG_DL}–${MAX_SERUM_COBALT_UG_DL} µg/dL · 1 µg/dL = ${SERUM_COBALT_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_COBALT_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
              : `Valid range: ${MIN_SERUM_COBALT_NMOL_L}–${MAX_SERUM_COBALT_NMOL_L} nmol/L · 1 nmol/L = ${SERUM_COBALT_UG_L_PER_NMOL} µg/L`,
        resultsTitle: 'Converted Values & Common Reference Tier',
        factorLabels: {
          ug_l: `nmol/L × ${SERUM_COBALT_UG_L_PER_NMOL}`,
          ug_dl: `µg/L × ${SERUM_COBALT_UG_DL_PER_UG_L}`,
          nmol_l: `1 µg/L ≈ ${SERUM_COBALT_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
        },
        spectrumTitle: 'Serum / Blood Cobalt Reference Scale (µg/L, piecewise)',
        criticalWarningTitle:
          'Elevated Blood Cobalt Alert — Evaluate Prosthesis Type & Symptoms with a Physician · Never Self-Chelate',
        criticalWarningBody:
          'Blood/serum cobalt ≥ 5.0 µg/L (and especially ≥ 7.0 µg/L / ≥ 118.78 nmol/L) requires medical/orthopedic evaluation combining metal-on-metal hip prosthesis type, wear imaging, and clinical symptoms. Very high systemic cobalt can injure the myocardium (cardiomyopathy), thyroid (hypothyroidism), and peripheral/cranial nerves (vision or hearing loss). Do NOT take unsupervised chelating agents.',
        clinicalNoteTitle:
          'Serum vs. Whole Blood Not Directly Interchangeable · Systemic Organ Risks',
        clinicalNoteBody:
          'Although unit math (µg/L ↔ µg/dL ↔ nmol/L) is identical, serum and whole-blood cobalt concentrations and clinical cutoffs are NOT directly interchangeable—always match your lab report specimen type. General unexposed blood cobalt is very low; metal-on-metal hip prosthesis wear is a frequent cause of elevation, and marked toxicity can involve heart muscle, thyroid, and nerves. Reference intervals vary by lab and population.',
        bands: {
          general_typical: 'Typical Unexposed Range (< 1.0 µg/L)',
          mild_watch: 'Mild Elevation / Follow-Up (1.0–4.99 µg/L)',
          implant_watch: 'Prosthesis / Exposure Watch Tier (5.0–6.99 µg/L)',
          high_alert: 'Elevated Surveillance Alert (≥ 7.0 µg/L)',
        } as Record<SerumCobaltBand, string>,
        refSectionTitle:
          'Serum / Blood Cobalt Reference Prompts & Table (Varies by Lab & Population)',
        refSectionSubtitle:
          'In unexposed general populations, blood/serum cobalt is very low (many clinical labs cite < 0.5–1.0 µg/L). Metal-on-metal (MoM) hip arthroplasty surveillance commonly uses ~7 µg/L (≈ 118.78 nmol/L) as an investigation threshold, while severe cobaltism can affect the myocardium, thyroid, and nerves. Note that serum and whole-blood thresholds are NOT directly interchangeable. Reference intervals vary by lab and population—cannot replace medical judgment.',
        tableTitle: 'Serum / Blood Cobalt (Co) Reference Tier Table',
        colCategory: 'Reference Tier',
        colUgL: 'µg/L',
        colUgDl: 'µg/dL',
        colNmol: 'nmol/L',
        colNote: 'Clinical & Exposure Context (Reference Only)',
        rowLabels: {
          general_typical: 'Unexposed Baseline',
          mild_watch: 'Mild / Follow-Up',
          implant_watch: 'Implant Watch Tier',
          high_alert: 'Surveillance Alert Tier',
        } as Record<SerumCobaltBand, string>,
        rowNotes: {
          general_typical:
            'Typical background range in unexposed adults without metal implants (< ~1.0 µg/L; many labs cite < 0.5–1.0 µg/L).',
          mild_watch:
            'Mildly above unexposed baseline (1.00–4.99 µg/L). May occur with well-functioning MoM hip prostheses, Vitamin B12 / cobalt supplements, or minor occupational exposure; confirm serum vs. whole-blood matrix.',
          implant_watch:
            'Moderate elevation approaching the ~7.0 µg/L metal-on-metal hip surveillance threshold (5.00–6.99 µg/L). Evaluate prosthesis type, wear status, symptoms, and repeat testing in the same specimen matrix.',
          high_alert:
            'Reaches or exceeds common ~7.0 µg/L (≈ 118.78 nmol/L) MoM hip investigation threshold. Excessively high cobalt can affect myocardium, thyroid, and nerves—seek prompt physician evaluation with implant type & symptoms. Never self-chelate.',
        } as Record<SerumCobaltBand, string>,
        formulaSectionTitle: 'Conversion Basis & Key Clinical Caveats',
        caveats: [
          {
            title: 'Atomic-Weight Conversion Basis (Co ≈ 58.93 g/mol)',
            desc: `Calculated from cobalt atomic weight (${CO_ATOMIC_WEIGHT.toFixed(2)} g/mol): 1 µg/L = ${SERUM_COBALT_UG_DL_PER_UG_L} µg/dL = 1000/${CO_ATOMIC_WEIGHT.toFixed(2)} ≈ ${SERUM_COBALT_NMOL_PER_UG_L.toFixed(2)} nmol/L (commonly ≈ 16.97 nmol/L); 1 µg/dL = ${SERUM_COBALT_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_COBALT_NMOL_PER_UG_DL.toFixed(2)} nmol/L; conversely 1 nmol/L = ${SERUM_COBALT_UG_L_PER_NMOL} µg/L = 0.005893 µg/dL.`,
          },
          {
            title: 'Serum & Whole-Blood Matrices Are NOT Directly Interchangeable',
            desc: 'While unit conversion math is identical, cobalt distributes differently between serum/plasma and red blood cells/whole blood. Do not directly compare a serum result against a whole-blood cutoff (or vice versa) without lab-specific guidance.',
          },
          {
            title: 'Metal-on-Metal Hip Wear & Systemic Organ Toxicity',
            desc: 'General population blood cobalt is very low. Metal-on-metal (MoM) hip prosthesis wear is a major non-occupational cause of elevated blood cobalt; excessively high systemic levels can involve the myocardium, thyroid, and nervous system.',
          },
          {
            title: 'Evaluate Prosthesis Type & Symptoms · Never Self-Chelate',
            desc: 'Elevated cobalt must be evaluated by a physician combining prosthesis type, clinical symptoms, and repeat lab work—never attempt unsupervised chelation. Reference intervals vary by lab and population; cannot replace medical judgment.',
          },
        ],
        reportTitle: 'DevToolBox Serum / Blood Cobalt Conversion Report',
        reportResultPrefix: 'Converted Serum / Blood Cobalt (Co)',
        reportBandPrefix: 'Common Reference Tier',
        reportBasisLine: `Conversion Basis: Co = ${CO_ATOMIC_WEIGHT.toFixed(2)} g/mol, 1 µg/L = 0.1 µg/dL ≈ 16.97 nmol/L (exact 1000/${CO_ATOMIC_WEIGHT.toFixed(2)}); serum vs. whole-blood matrices are not directly interchangeable`,
        reportDisclaimer:
          'Disclaimer: Reference intervals vary by lab and population, and serum vs. whole-blood cobalt thresholds are NOT directly interchangeable. General blood cobalt is very low; metal-on-metal hip prosthesis wear is a common cause of elevation, and excessive cobalt can affect myocardium, thyroid, and nerves. Elevated results require medical evaluation combining prosthesis type and symptoms—do NOT self-chelate. For reference only, cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported serum/blood cobalt unit.',
          empty_value: 'Please enter a serum/blood cobalt value.',
          invalid_value: 'Please enter a valid numeric cobalt value.',
          non_positive_value: 'Cobalt value must be greater than 0.',
          value_out_of_range: `Cobalt value must be between ${MIN_SERUM_COBALT_UG_L}–${MAX_SERUM_COBALT_UG_L} µg/L (${MIN_SERUM_COBALT_UG_DL}–${MAX_SERUM_COBALT_UG_DL} µg/dL, ${MIN_SERUM_COBALT_NMOL_L}–${MAX_SERUM_COBALT_NMOL_L} nmol/L).`,
        } as Record<SerumCobaltErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の判断に代わるものではありません・血清と全血の基準は直接互換不可・自己キレート厳禁',
        disclaimerBody:
          '基準範囲は検査機関や集団により異なり、血清と全血では測定系・基準閾値が直接互換ではありません。一般集団の血中コバルトは非常に低値であり、メタルオンメタル（MoM）人工股関節の摩耗は代表的な上昇要因です。著明高値では心筋・甲状腺・神経系への影響が知られています。上昇時はインプラント種類と症状を踏まえて受診し、自己判断のキレート治療は行わないでください。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          typical_0_5ug_l: '0.5 µg/L（一般目安）',
          boundary_1_0ug_l: '1.0 µg/L（16.97 nmol/L）',
          watch_0_25ug_dl: '0.25 µg/dL（2.5 µg/L）',
          implant_5_0ug_l: '5.0 µg/L（人工関節注視）',
          alert_118_79nmol: '118.79 nmol/L（7 µg/L）',
          high_20ug_l: '20 µg/L（著明高値）',
        } as Record<SerumCobaltPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle:
          '血清・全血コバルト（Co）単位換算（µg/L ↔ µg/dL ↔ nmol/L）',
        unitLabel: '血清・全血コバルト 入力単位',
        inputLabel: '血清・全血コバルト（Co）実測値',
        inputHint:
          unit === 'ug_l'
            ? `有効範囲: ${MIN_SERUM_COBALT_UG_L}–${MAX_SERUM_COBALT_UG_L} µg/L · 1 µg/L = ${SERUM_COBALT_UG_DL_PER_UG_L} µg/dL ≈ ${SERUM_COBALT_NMOL_PER_UG_L.toFixed(2)} nmol/L`
            : unit === 'ug_dl'
              ? `有効範囲: ${MIN_SERUM_COBALT_UG_DL}–${MAX_SERUM_COBALT_UG_DL} µg/dL · 1 µg/dL = ${SERUM_COBALT_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_COBALT_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
              : `有効範囲: ${MIN_SERUM_COBALT_NMOL_L}–${MAX_SERUM_COBALT_NMOL_L} nmol/L · 1 nmol/L = ${SERUM_COBALT_UG_L_PER_NMOL} µg/L`,
        resultsTitle: '換算結果と一般参考区分',
        factorLabels: {
          ug_l: `nmol/L × ${SERUM_COBALT_UG_L_PER_NMOL}`,
          ug_dl: `µg/L × ${SERUM_COBALT_UG_DL_PER_UG_L}`,
          nmol_l: `1 µg/L ≈ ${SERUM_COBALT_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
        },
        spectrumTitle: '血清・全血コバルト 参考スケール (µg/L・区間分割)',
        criticalWarningTitle:
          '血中コバルト上昇への注意 — 人工関節の種類・症状と併せて受診を（自己キレート厳禁）',
        criticalWarningBody:
          '血中・血清コバルトが 5.0 µg/L 以上（特に 7.0 µg/L 以上 / 118.78 nmol/L 以上）の場合は、メタルオンメタル人工股関節の種類や摩耗所見・臨床症状と併せて医師の診察を受けてください。過度な高値では心筋障害・甲状腺機能低下・末梢/脳神経障害（視力・聴力など）を来すことがあります。自己判断でのキレート剤服用は厳禁です。',
        clinicalNoteTitle:
          '血清と全血の基準は直接互換不可 · 心筋・甲状腺・神経への影響',
        clinicalNoteBody:
          '単位換算の計算式は同一ですが、コバルトは赤血球と血清で分布が異なるため血清値と全血値の基準閾値は直接互換ではありません。必ず検査報告書の検体種別（血清か全血か）を揃えて評価してください。一般集団の血中コバルトは非常に低く、人工股関節摩耗などで上昇し得ます。基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません。',
        bands: {
          general_typical: '非曝露一般集団の目安範囲（< 1.0 µg/L）',
          mild_watch: '軽度上昇・経過確認域（1.0–4.99 µg/L）',
          implant_watch: '人工関節・曝露注意域（5.0–6.99 µg/L）',
          high_alert: '高値精査アラート域（≥ 7.0 µg/L）',
        } as Record<SerumCobaltBand, string>,
        refSectionTitle:
          '血清・全血コバルトの一般参考区分と対照表（検査機関・集団により異なる）',
        refSectionSubtitle:
          '非曝露の一般集団では血中・血清コバルトは非常に低値（多くの施設で < 0.5–1.0 µg/L）です。メタルオンメタル人工股関節の経過観察では約 7 µg/L（≈ 118.78 nmol/L）前後が精査目安として参照されることがあり、著明高値では心筋・甲状腺・神経系へ影響し得ます。なお血清と全血の基準は直接互換ではありません。参考用であり医師の判断に代わるものではありません。',
        tableTitle: '血清・全血コバルト（Co）参考区分対照表',
        colCategory: '参考区分',
        colUgL: 'µg/L',
        colUgDl: 'µg/dL',
        colNmol: 'nmol/L',
        colNote: '臨床・曝露上の補足（参考用）',
        rowLabels: {
          general_typical: '非曝露目安範囲',
          mild_watch: '軽度上昇・確認域',
          implant_watch: '人工関節注視域',
          high_alert: '精査アラート域',
        } as Record<SerumCobaltBand, string>,
        rowNotes: {
          general_typical:
            '金属インプラント・職業曝露のない一般成人の背景水準（約 1.0 µg/L 未満、多くは < 0.5–1.0 µg/L）。',
          mild_watch:
            '一般背景をやや上回る区分（1.00–4.99 µg/L）。良好な MoM 人工股関節からの微量溶出、ビタミン B12・サプリ摂取、または軽微な曝露で見られることがあり、血清か全血かの検体区分も確認してください。',
          implant_watch:
            '一般的な MoM 人工股関節精査目安（約 7.0 µg/L）に近づく中等度上昇域（5.00–6.99 µg/L）。人工関節の種類・症状・職業曝露を確認し、同一検体種別でフォローしてください。',
          high_alert:
            '一般的な MoM 人工股関節精査目安（≥ 7.0 µg/L / ≥ 118.78 nmol/L）に達する高値域。過度に高いと心筋・甲状腺・神経系に波及し得るため、人工関節の種類と症状を揃えて受診してください。自己キレート厳禁。',
        } as Record<SerumCobaltBand, string>,
        formulaSectionTitle: '換算係数口径と臨床上の注意点',
        caveats: [
          {
            title: 'コバルト原子量（Co ≈ 58.93 g/mol）に基づく換算口径',
            desc: `コバルト原子量 ${CO_ATOMIC_WEIGHT.toFixed(2)} g/mol より、1 µg/L = ${SERUM_COBALT_UG_DL_PER_UG_L} µg/dL = 1000/${CO_ATOMIC_WEIGHT.toFixed(2)} ≈ ${SERUM_COBALT_NMOL_PER_UG_L.toFixed(2)} nmol/L（常用約 16.97 nmol/L）、1 µg/dL = ${SERUM_COBALT_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_COBALT_NMOL_PER_UG_DL.toFixed(2)} nmol/L、逆に 1 nmol/L = ${SERUM_COBALT_UG_L_PER_NMOL} µg/L = 0.005893 µg/dL です。`,
          },
          {
            title: '血清と全血の測定口径は直接互換ではない',
            desc: '単位換算式は同じですが、コバルトは赤血球と血清で濃度分布が異なるため、血清値と全血値の基準範囲やカットオフをそのまま相互流用・比較することはできません。',
          },
          {
            title: '人工股関節摩耗と心筋・甲状腺・神経への影響',
            desc: '一般集団の血中コバルトはごく低値であり、メタルオンメタル人工股関節摩耗は代表的な上昇原因です。著明な高値が持続すると心筋・甲状腺・神経系に影響する恐れがあります。',
          },
          {
            title: '人工関節の種類・症状と併せて受診 · 自己キレート厳禁',
            desc: '上昇時は必ずインプラント種類と症状を踏まえて医師の診察を受け、自己判断でキレート排泄を行わないでください。基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません。',
          },
        ],
        reportTitle: 'DevToolBox 血清・全血コバルト単位換算レポート',
        reportResultPrefix: '換算結果（血清・全血コバルト Co）',
        reportBandPrefix: '一般参考区分',
        reportBasisLine: `換算係数口径: Co = ${CO_ATOMIC_WEIGHT.toFixed(2)} g/mol、1 µg/L = 0.1 µg/dL ≈ 16.97 nmol/L（厳密値 1000/${CO_ATOMIC_WEIGHT.toFixed(2)}）、血清と全血の口径は直接互換不可`,
        reportDisclaimer:
          '免責事項: 基準範囲は検査機関・集団により異なり、血清と全血の基準は直接互換ではありません。一般集団の血中コバルトは低く、金属製人工股関節摩耗が代表的な上昇原因で、著明高値は心筋・甲状腺・神経に影響し得ます。上昇時は人工関節の種類と症状を併せて受診し、自己キレートは行わないでください。参考用であり医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応の血清・全血コバルト単位です。',
          empty_value: '血清・全血コバルトの値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_SERUM_COBALT_UG_L}–${MAX_SERUM_COBALT_UG_L} µg/L（${MIN_SERUM_COBALT_UG_DL}–${MAX_SERUM_COBALT_UG_DL} µg/dL、${MIN_SERUM_COBALT_NMOL_L}–${MAX_SERUM_COBALT_NMOL_L} nmol/L）です。`,
        } as Record<SerumCobaltErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 血清与全血口径不可直接互换 · 切勿自行排钴',
      disclaimerBody:
        '参考区间因实验室与人群而异，且血清钴与全血钴的参考口径不可直接互换（判读前须核对化验单样本类型）。一般人群血钴很低；金属对金属（MoM）髋关节假体磨损是常见升高原因，过高可累及心肌、甲状腺与神经系统。若数值升高须结合假体类型与症状及时就医评估，切勿自行购买或服用排钴/螯合药物。',
      presetsLabel: '快捷预设',
      presetNames: {
        typical_0_5ug_l: '0.5 µg/L（一般常见）',
        boundary_1_0ug_l: '1.0 µg/L（16.97 nmol/L）',
        watch_0_25ug_dl: '0.25 µg/dL（2.5 µg/L）',
        implant_5_0ug_l: '5.0 µg/L（假体关注区）',
        alert_118_79nmol: '118.79 nmol/L（7 µg/L）',
        high_20ug_l: '20 µg/L（显著升高）',
      } as Record<SerumCobaltPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '血清 / 全血钴三单位双向换算（µg/L ↔ µg/dL ↔ nmol/L）',
      unitLabel: '血清 / 全血钴输入单位',
      inputLabel: '血清 / 全血钴（Co）实测值',
      inputHint:
        unit === 'ug_l'
          ? `有效范围：${MIN_SERUM_COBALT_UG_L}–${MAX_SERUM_COBALT_UG_L} µg/L · 1 µg/L = ${SERUM_COBALT_UG_DL_PER_UG_L} µg/dL ≈ ${SERUM_COBALT_NMOL_PER_UG_L.toFixed(2)} nmol/L`
          : unit === 'ug_dl'
            ? `有效范围：${MIN_SERUM_COBALT_UG_DL}–${MAX_SERUM_COBALT_UG_DL} µg/dL · 1 µg/dL = ${SERUM_COBALT_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_COBALT_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
            : `有效范围：${MIN_SERUM_COBALT_NMOL_L}–${MAX_SERUM_COBALT_NMOL_L} nmol/L · 1 nmol/L = ${SERUM_COBALT_UG_L_PER_NMOL} µg/L`,
      resultsTitle: '换算结果与常见参考区间定位',
      factorLabels: {
        ug_l: `nmol/L × ${SERUM_COBALT_UG_L_PER_NMOL}`,
        ug_dl: `µg/L × ${SERUM_COBALT_UG_DL_PER_UG_L}`,
        nmol_l: `1 µg/L ≈ ${SERUM_COBALT_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
      },
      spectrumTitle: '血清 / 全血钴参考刻度 (µg/L·分段刻度)',
      criticalWarningTitle:
        '血钴明显 / 显著升高提示 — 请结合假体类型与症状就医评估 · 切勿自行排钴',
      criticalWarningBody:
        '血钴达到 ≥ 5.0 µg/L（尤其 ≥ 7.0 µg/L 或 ≥ 118.78 nmol/L）须高度重视，请结合金属对金属髋关节假体类型、影像学磨损评估及临床症状及时前往骨科或专科就医。过高血钴可累及心肌（心肌病）、甲状腺（甲减）及外周/颅神经（如视力或听力减退）。严禁自行购买或服用螯合排钴药物。',
      clinicalNoteTitle:
        '血清与全血口径不可直接互换 · 过高可累及心肌/甲状腺/神经',
      clinicalNoteBody:
        '虽然 µg/L ↔ µg/dL ↔ nmol/L 的数学换算关系一致，但钴在血清与红细胞中的分配不同，血清钴与全血钴的参考阈值及随访口径不可直接互换，请务必核对化验单样本类型。一般人群血钴很低，金属对金属髋关节假体磨损是常见升高原因；参考区间因实验室与人群而异，仅供参考，不能替代医生判断。',
      bands: {
        general_typical: '一般非暴露常见范围（< 1.0 µg/L）',
        mild_watch: '轻度升高 / 随访关注区（1.0–4.99 µg/L）',
        implant_watch: '假体磨损 / 暴露关注区（5.0–6.99 µg/L）',
        high_alert: '显著升高 / 随访警戒区（≥ 7.0 µg/L）',
      } as Record<SerumCobaltBand, string>,
      refSectionTitle:
        '血清 / 全血钴常见参考区间提示与对照表（因实验室与人群而异）',
      refSectionSubtitle:
        '一般无明确暴露人群血钴很低（多数实验室参考 < 0.5–1.0 µg/L）；金属对金属（MoM）髋关节假体随访常以约 7 µg/L（≈ 118.78 nmol/L）作为重点排查参考口径，而过高全身钴负荷可累及心肌、甲状腺与神经系统。注意血清与全血口径不可直接互换；下表仅供参考，不能替代医生判断。',
      tableTitle: '血清 / 全血钴（Co）常见参考分层对照表',
      colCategory: '参考分层',
      colUgL: 'µg/L',
      colUgDl: 'µg/dL',
      colNmol: 'nmol/L',
      colNote: '临床与暴露提示（仅供参考）',
      rowLabels: {
        general_typical: '一般常见范围',
        mild_watch: '轻度升高关注区',
        implant_watch: '假体磨损关注区',
        high_alert: '随访警戒区间',
      } as Record<SerumCobaltBand, string>,
      rowNotes: {
        general_typical:
          '一般无金属假体与职业暴露人群的常见背景范围（多低于约 1.0 µg/L，部分实验室标 < 0.5–1.0 µg/L）。',
        mild_watch:
          '高于一般背景（1.00–4.99 µg/L）。可见于在位良好金属对金属髋关节假体释放、维生素 B12 / 含钴补充剂或轻度接触，判读时须核对血清或全血口径。',
        implant_watch:
          '中度升高并接近常见约 7.0 µg/L 金属对金属髋关节假体排查口径（5.00–6.99 µg/L）。建议结合假体类型、临床症状及同一标本类型复查评估。',
        high_alert:
          '达到或超过常见约 7.0 µg/L（≈ 118.78 nmol/L）金属对金属髋关节随访排查阈值。过高血钴可累及心肌、甲状腺与神经系统，请结合假体类型与症状及时就医，切勿自行排钴。',
      } as Record<SerumCobaltBand, string>,
      formulaSectionTitle: '换算系数口径与临床注意事项',
      caveats: [
        {
          title: '基于钴原子量（Co ≈ 58.93 g/mol）的换算口径',
          desc: `按钴原子量 ${CO_ATOMIC_WEIGHT.toFixed(2)} g/mol 计算：1 µg/L = ${SERUM_COBALT_UG_DL_PER_UG_L} µg/dL = 1000/${CO_ATOMIC_WEIGHT.toFixed(2)} ≈ ${SERUM_COBALT_NMOL_PER_UG_L.toFixed(2)} nmol/L（常用约 16.97 nmol/L），1 µg/dL = ${SERUM_COBALT_UG_L_PER_UG_DL} µg/L ≈ ${SERUM_COBALT_NMOL_PER_UG_DL.toFixed(2)} nmol/L；反向 1 nmol/L = ${SERUM_COBALT_UG_L_PER_NMOL} µg/L = 0.005893 µg/dL。`,
        },
        {
          title: '血清与全血口径不可直接互换',
          desc: '单位换算系数在数学上相同，但钴在血清与红细胞中的分布不同，血清钴与全血钴的参考区间和随访阈值不可直接混用或互换对照，须严格按化验单标本类型判读。',
        },
        {
          title: '金属对金属假体磨损与多系统受累风险',
          desc: '一般人群血钴很低；金属对金属髋关节假体磨损是血钴升高的常见原因。血钴过高时可累及心肌、甲状腺及神经系统（如感觉神经病变、视听受损）。',
        },
        {
          title: '结合假体类型与症状就医 · 切勿自行排钴',
          desc: '血钴升高须结合假体类型与临床症状由医生综合评估，不要自行服用排钴螯合剂。参考区间因实验室与人群而异，仅供参考，不能替代医生判断。',
        },
      ],
      reportTitle: 'DevToolBox 血清 / 全血钴单位换算报告',
      reportResultPrefix: '血清 / 全血钴换算结果（Co）',
      reportBandPrefix: '常见参考分层定位',
      reportBasisLine: `换算系数口径：钴原子量 Co ≈ ${CO_ATOMIC_WEIGHT.toFixed(2)} g/mol，1 µg/L = 0.1 µg/dL ≈ 16.97 nmol/L（精确值 1000/${CO_ATOMIC_WEIGHT.toFixed(2)}）；血清与全血口径不可直接互换`,
      reportDisclaimer:
        '免责声明：参考区间因实验室与人群而异，且血清与全血口径不可直接互换。一般人群血钴很低，金属对金属髋关节假体磨损是常见升高原因，过高可累及心肌、甲状腺与神经。升高须结合假体类型与症状就医评估、切勿自行排钴。仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的血清 / 全血钴单位。',
        empty_value: '请输入血清 / 全血钴数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '血清 / 全血钴数值必须大于 0。',
        value_out_of_range: `请输入有效血钴范围：${MIN_SERUM_COBALT_UG_L}–${MAX_SERUM_COBALT_UG_L} µg/L（${MIN_SERUM_COBALT_UG_DL}–${MAX_SERUM_COBALT_UG_DL} µg/dL，${MIN_SERUM_COBALT_NMOL_L}–${MAX_SERUM_COBALT_NMOL_L} nmol/L）。`,
      } as Record<SerumCobaltErrorCode, string>,
    }
  }, [language, unit])

  const handleUnitSwitch = (nextUnit: SerumCobaltUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertSerumCobalt(parsed, unit, nextUnit)
      setValue(formatInputForUnit(converted, nextUnit))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: SerumCobaltPreset) => {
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
                {SERUM_COBALT_UNIT_OPTIONS.map(opt => (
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
                htmlFor="serum-cobalt-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="serum-cobalt-value-input"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {SERUM_COBALT_UNIT_OPTIONS.find(u => u.id === unit)?.label}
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
                  {SERUM_COBALT_REFERENCE_RANGES.map(row => {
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
