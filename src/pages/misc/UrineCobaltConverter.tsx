import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  CO_ATOMIC_WEIGHT,
  MAX_URINE_COBALT_NMOL_L,
  MAX_URINE_COBALT_UG_DL,
  MAX_URINE_COBALT_UG_L,
  MIN_URINE_COBALT_NMOL_L,
  MIN_URINE_COBALT_UG_DL,
  MIN_URINE_COBALT_UG_L,
  URINE_COBALT_GENERAL_MAX_UG_L,
  URINE_COBALT_HIGH_MIN_UG_L,
  URINE_COBALT_NMOL_PER_UG_DL,
  URINE_COBALT_NMOL_PER_UG_L,
  URINE_COBALT_OCCUPATIONAL_WATCH_MIN_UG_L,
  URINE_COBALT_REFERENCE_RANGES,
  URINE_COBALT_UG_DL_PER_UG_L,
  URINE_COBALT_UG_L_PER_NMOL,
  URINE_COBALT_UG_L_PER_UG_DL,
  convertUrineCobalt,
  parseAndCalculateUrineCobalt,
  type UrineCobaltBand,
  type UrineCobaltErrorCode,
  type UrineCobaltUnit,
} from '../../lib/urineCobaltConverter'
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

interface UrineCobaltPreset {
  id:
    | 'typical_1_0ug_l'
    | 'boundary_2_0ug_l'
    | 'watch_0_5ug_dl'
    | 'bei_15_0ug_l'
    | 'high_848_46nmol'
    | 'high_80ug_l'
  unit: UrineCobaltUnit
  value: string
}

const PRESETS: readonly UrineCobaltPreset[] = [
  { id: 'typical_1_0ug_l', unit: 'ug_l', value: '1.0' },
  { id: 'boundary_2_0ug_l', unit: 'ug_l', value: '2.0' },
  { id: 'watch_0_5ug_dl', unit: 'ug_dl', value: '0.5' },
  { id: 'bei_15_0ug_l', unit: 'ug_l', value: '15.0' },
  { id: 'high_848_46nmol', unit: 'nmol_l', value: '848.46' },
  { id: 'high_80ug_l', unit: 'ug_l', value: '80' },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<UrineCobaltBand, string> = {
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
  band: UrineCobaltBand
  min: number
  max: number
  startPct: number
  widthPct: number
  color: string
  title: string
}

const SPECTRUM_MAX_DISPLAY_UG_L = 80

const SPECTRUM_SEGMENTS: readonly SpectrumSegment[] = [
  {
    band: 'general_typical',
    min: MIN_URINE_COBALT_UG_L,
    max: URINE_COBALT_GENERAL_MAX_UG_L,
    startPct: 0,
    widthPct: 24,
    color: 'bg-emerald-500',
    title: '< 2.00 µg/L',
  },
  {
    band: 'mild_watch',
    min: URINE_COBALT_GENERAL_MAX_UG_L,
    max: URINE_COBALT_OCCUPATIONAL_WATCH_MIN_UG_L,
    startPct: 24,
    widthPct: 26,
    color: 'bg-amber-400',
    title: '2.00 – 14.99 µg/L',
  },
  {
    band: 'occupational_watch',
    min: URINE_COBALT_OCCUPATIONAL_WATCH_MIN_UG_L,
    max: URINE_COBALT_HIGH_MIN_UG_L,
    startPct: 50,
    widthPct: 26,
    color: 'bg-orange-500',
    title: '15.00 – 49.99 µg/L',
  },
  {
    band: 'high_alert',
    min: URINE_COBALT_HIGH_MIN_UG_L,
    max: SPECTRUM_MAX_DISPLAY_UG_L,
    startPct: 76,
    widthPct: 24,
    color: 'bg-red-600',
    title: '≥ 50.00 µg/L',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '0.05' },
  { pct: 24, label: '2.0' },
  { pct: 50, label: '15.0' },
  { pct: 76, label: '50.0' },
  { pct: 100, label: '80+' },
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

const URINE_COBALT_UNIT_OPTIONS: readonly {
  id: UrineCobaltUnit
  label: string
}[] = [
  { id: 'ug_l', label: 'µg/L' },
  { id: 'ug_dl', label: 'µg/dL' },
  { id: 'nmol_l', label: 'nmol/L' },
]

function formatInputForUnit(val: number, unit: UrineCobaltUnit): string {
  if (unit === 'ug_l') return val.toFixed(2)
  if (unit === 'ug_dl') return val.toFixed(3)
  return val.toFixed(2)
}

export default function UrineCobaltConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<UrineCobaltUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateUrineCobalt({ value, unit }),
    [value, unit]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Cannot Replace Medical Judgment · Check Occupational/Prosthesis Exposure & Never Self-Chelate',
        disclaimerBody:
          'Reference intervals vary by laboratory and population. Urinary cobalt is widely used for occupational cobalt monitoring (cemented carbide / hard metal, battery manufacturing) and metal-on-metal (MoM) hip prosthesis wear follow-up. Vitamin B12 supplementation contains cobalt and may raise urinary cobalt—this does NOT equal cobalt poisoning. Evaluate spot urine results together with urine creatinine correction (µg/g Cr) and exposure history. If elevated, investigate occupational or implant exposure and consult a physician—do NOT attempt unsupervised cobalt chelation.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          typical_1_0ug_l: '1.0 µg/L (General Ref)',
          boundary_2_0ug_l: '2.0 µg/L (33.94 nmol/L)',
          watch_0_5ug_dl: '0.5 µg/dL (5.0 µg/L)',
          bei_15_0ug_l: '15.0 µg/L (BEI Watch)',
          high_848_46nmol: '848.46 nmol/L (50 µg/L)',
          high_80ug_l: '80 µg/L (High Alert)',
        } as Record<UrineCobaltPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle:
          'Urinary Cobalt (Co) Converter (µg/L ↔ µg/dL ↔ nmol/L)',
        unitLabel: 'Urinary Cobalt Input Unit',
        inputLabel: 'Urinary Cobalt (Co) Value',
        inputHint:
          unit === 'ug_l'
            ? `Valid range: ${MIN_URINE_COBALT_UG_L}–${MAX_URINE_COBALT_UG_L} µg/L · 1 µg/L = ${URINE_COBALT_UG_DL_PER_UG_L} µg/dL ≈ ${URINE_COBALT_NMOL_PER_UG_L.toFixed(2)} nmol/L`
            : unit === 'ug_dl'
              ? `Valid range: ${MIN_URINE_COBALT_UG_DL}–${MAX_URINE_COBALT_UG_DL} µg/dL · 1 µg/dL = ${URINE_COBALT_UG_L_PER_UG_DL} µg/L ≈ ${URINE_COBALT_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
              : `Valid range: ${MIN_URINE_COBALT_NMOL_L}–${MAX_URINE_COBALT_NMOL_L} nmol/L · 1 nmol/L = ${URINE_COBALT_UG_L_PER_NMOL} µg/L`,
        resultsTitle: 'Converted Values & Common Reference Tier',
        factorLabels: {
          ug_l: `nmol/L × ${URINE_COBALT_UG_L_PER_NMOL}`,
          ug_dl: `µg/L × ${URINE_COBALT_UG_DL_PER_UG_L}`,
          nmol_l: `1 µg/L ≈ ${URINE_COBALT_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
        },
        spectrumTitle: 'Urinary Cobalt Reference Scale (µg/L, piecewise)',
        criticalWarningTitle:
          'Elevated Urinary Cobalt Alert — Check Occupational/Prosthesis Exposure, Pair with Creatinine Correction & See a Doctor',
        criticalWarningBody:
          'Urinary cobalt ≥ 15.0 µg/L (and especially ≥ 50.0 µg/L / ≥ 848.46 nmol/L) requires prompt review of occupational cobalt exposure (hard-metal / cemented carbide grinding, battery production, pigments) or metal-on-metal prosthesis wear, repeat testing with urine creatinine correction (µg/g Cr), and clinical evaluation. Do NOT take unsupervised chelating agents.',
        clinicalNoteTitle:
          'Vitamin B12 Supplementation ≠ Cobalt Poisoning · Creatinine Correction & Exposure History',
        clinicalNoteBody:
          'Vitamin B12 (cobalamin) contains a cobalt atom in its corrin ring; routine B12 supplements or injections can raise urinary cobalt without representing inorganic cobalt toxicity. Spot urine µg/L also varies with hydration—always interpret alongside urine creatinine correction (µg/g Cr), occupational exposure, and metal-on-metal implant history. Reference intervals vary by lab and population; cannot replace medical judgment.',
        bands: {
          general_typical: 'Typical Unexposed Range (< 2.0 µg/L)',
          mild_watch: 'Mild Elevation / Watch Tier (2.0–14.99 µg/L)',
          occupational_watch: 'Occupational BEI / Implant Watch (15.0–49.99 µg/L)',
          high_alert: 'Marked Elevation / High Alert (≥ 50.0 µg/L)',
        } as Record<UrineCobaltBand, string>,
        refSectionTitle:
          'Urinary Cobalt Reference Prompts & Table (Varies by Lab & Population)',
        refSectionSubtitle:
          'In unexposed general populations, urinary cobalt is typically below ~1.0–2.0 µg/L. In occupational health monitoring for cobalt and inorganic compounds (e.g., ACGIH BEI), ~15 µg/L at end of shift at end of workweek is commonly referenced; metal-on-metal (MoM) hip prosthesis follow-up also uses serial cobalt monitoring alongside blood/serum levels. Reference intervals vary by laboratory and population—for reference only and cannot replace medical judgment.',
        tableTitle: 'Urinary Cobalt (Co) Reference Tier Table',
        colCategory: 'Reference Tier',
        colUgL: 'µg/L',
        colUgDl: 'µg/dL',
        colNmol: 'nmol/L',
        colNote: 'Clinical & Exposure Context (Reference Only)',
        rowLabels: {
          general_typical: 'Unexposed Baseline',
          mild_watch: 'Mild / Watch Tier',
          occupational_watch: 'BEI / Implant Watch Tier',
          high_alert: 'High Alert Tier',
        } as Record<UrineCobaltBand, string>,
        rowNotes: {
          general_typical:
            'Typical background range for most unexposed general populations (< ~2.0 µg/L; many labs cite < 1.0 µg/L).',
          mild_watch:
            'Mildly above unexposed baseline (2.0–14.99 µg/L). Check hydration with urine creatinine correction (µg/g Cr), Vitamin B12 supplementation (does not equal cobalt poisoning), mild MoM prosthesis wear, or low-level exposure.',
          occupational_watch:
            'Reaches or exceeds common ~15 µg/L occupational BEI end-of-workweek reference or notable metal-on-metal implant wear range. Review hard-metal/battery workplace controls or orthopedic follow-up, repeat with creatinine correction, and consult a clinician.',
          high_alert:
            'Substantially above ~15 µg/L occupational BEI (≥ 50 µg/L). Promptly investigate hard-metal/battery occupational exposure or metal-on-metal prosthesis wear, pair with creatinine correction, and seek medical evaluation. Never self-chelate.',
        } as Record<UrineCobaltBand, string>,
        formulaSectionTitle: 'Conversion Basis & Key Clinical Caveats',
        caveats: [
          {
            title: 'Atomic-Weight Conversion Basis (Co ≈ 58.93 g/mol)',
            desc: `Calculated from cobalt atomic weight (${CO_ATOMIC_WEIGHT.toFixed(2)} g/mol): 1 µg/L = ${URINE_COBALT_UG_DL_PER_UG_L} µg/dL = 1000/${CO_ATOMIC_WEIGHT.toFixed(2)} ≈ ${URINE_COBALT_NMOL_PER_UG_L.toFixed(2)} nmol/L (commonly ≈ 16.97 nmol/L); 1 µg/dL = ${URINE_COBALT_UG_L_PER_UG_DL} µg/L ≈ ${URINE_COBALT_NMOL_PER_UG_DL.toFixed(2)} nmol/L; conversely 1 nmol/L = ${URINE_COBALT_UG_L_PER_NMOL} µg/L = 0.005893 µg/dL.`,
          },
          {
            title: 'Occupational Exposure & Metal-on-Metal Prosthesis Monitoring',
            desc: 'Urinary cobalt is commonly monitored in hard-metal (tungsten carbide-cobalt), battery manufacturing, and pigment/alloy workers, as well as during follow-up for metal-on-metal (MoM) hip prostheses (often paired with blood/serum cobalt).',
          },
          {
            title: 'Vitamin B12 Supplementation Does NOT Equal Cobalt Poisoning',
            desc: 'Vitamin B12 (cobalamin) naturally contains cobalt. Oral or injected B12 supplementation can raise total urinary cobalt without indicating toxic free/inorganic cobalt exposure—always review supplement history before interpreting mild elevations.',
          },
          {
            title: 'Creatinine Correction, Medical Evaluation & Never Self-Chelate',
            desc: 'Always interpret spot urine results with urine creatinine correction (µg/g Cr) and exposure history. If elevated, check occupational or implant sources and see a physician—never self-chelate. Reference intervals vary by lab and population; cannot replace medical judgment.',
          },
        ],
        reportTitle: 'DevToolBox Urinary Cobalt Conversion Report',
        reportResultPrefix: 'Converted Urinary Cobalt (Co)',
        reportBandPrefix: 'Common Reference Tier',
        reportBasisLine: `Conversion Basis: Co = ${CO_ATOMIC_WEIGHT.toFixed(2)} g/mol, 1 µg/L = 0.1 µg/dL ≈ 16.97 nmol/L (exact 1000/${CO_ATOMIC_WEIGHT.toFixed(2)})`,
        reportDisclaimer:
          'Disclaimer: Reference intervals vary by lab and population. Urine cobalt is used for occupational cobalt monitoring (hard metal, battery) and metal-on-metal prosthesis follow-up; Vitamin B12 supplementation does not equal cobalt poisoning. Evaluate with urine creatinine correction and exposure history. If elevated, check occupational/implant exposure and see a doctor—do NOT self-chelate. For reference only, cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported urinary cobalt unit.',
          empty_value: 'Please enter a urinary cobalt value.',
          invalid_value: 'Please enter a valid numeric urinary cobalt value.',
          non_positive_value: 'Urinary cobalt value must be greater than 0.',
          value_out_of_range: `Urinary cobalt must be between ${MIN_URINE_COBALT_UG_L}–${MAX_URINE_COBALT_UG_L} µg/L (${MIN_URINE_COBALT_UG_DL}–${MAX_URINE_COBALT_UG_DL} µg/dL, ${MIN_URINE_COBALT_NMOL_L}–${MAX_URINE_COBALT_NMOL_L} nmol/L).`,
        } as Record<UrineCobaltErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の判断に代わるものではありません・職業/人工関節曝露確認と受診を・自己キレート厳禁',
        disclaimerBody:
          '基準範囲は検査機関や集団により異なります。尿中コバルトは超硬合金・電池製造等の職業曝露モニタリングやメタルオンメタル（MoM）人工関節摩耗の経過観察に用いられます。なおビタミン B12 補充（シアノコバラミン等）は分子内にコバルトを含むため尿中コバルトが上昇し得ますが、コバルト中毒とは異なります。随時尿は尿中クレアチニン補正（µg/g Cr）と曝露歴を併せて評価し、高値時は職業曝露・インプラント歴を確認して受診し、自己判断のキレート治療は行わないでください。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          typical_1_0ug_l: '1.0 µg/L（一般目安）',
          boundary_2_0ug_l: '2.0 µg/L（33.94 nmol/L）',
          watch_0_5ug_dl: '0.5 µg/dL（5.0 µg/L）',
          bei_15_0ug_l: '15.0 µg/L（BEI 参考目安）',
          high_848_46nmol: '848.46 nmol/L（50 µg/L）',
          high_80ug_l: '80 µg/L（著明高値）',
        } as Record<UrineCobaltPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle:
          '尿中コバルト（Co）単位換算（µg/L ↔ µg/dL ↔ nmol/L）',
        unitLabel: '尿中コバルト 入力単位',
        inputLabel: '尿中コバルト（Co）実測値',
        inputHint:
          unit === 'ug_l'
            ? `有効範囲: ${MIN_URINE_COBALT_UG_L}–${MAX_URINE_COBALT_UG_L} µg/L · 1 µg/L = ${URINE_COBALT_UG_DL_PER_UG_L} µg/dL ≈ ${URINE_COBALT_NMOL_PER_UG_L.toFixed(2)} nmol/L`
            : unit === 'ug_dl'
              ? `有効範囲: ${MIN_URINE_COBALT_UG_DL}–${MAX_URINE_COBALT_UG_DL} µg/dL · 1 µg/dL = ${URINE_COBALT_UG_L_PER_UG_DL} µg/L ≈ ${URINE_COBALT_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
              : `有効範囲: ${MIN_URINE_COBALT_NMOL_L}–${MAX_URINE_COBALT_NMOL_L} nmol/L · 1 nmol/L = ${URINE_COBALT_UG_L_PER_NMOL} µg/L`,
        resultsTitle: '換算結果と一般参考区分',
        factorLabels: {
          ug_l: `nmol/L × ${URINE_COBALT_UG_L_PER_NMOL}`,
          ug_dl: `µg/L × ${URINE_COBALT_UG_DL_PER_UG_L}`,
          nmol_l: `1 µg/L ≈ ${URINE_COBALT_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
        },
        spectrumTitle: '尿中コバルト 参考スケール (µg/L・区間分割)',
        criticalWarningTitle:
          '尿中コバルト上昇への注意 — 職業・人工関節曝露確認、クレアチニン補正評価と受診を（自己キレート厳禁）',
        criticalWarningBody:
          '尿中コバルトが 15.0 µg/L 以上（特に 50.0 µg/L 以上 / 848.46 nmol/L 以上）の場合は、超硬合金・電池製造等の職業曝露やメタルオンメタル人工関節摩耗を速やかに確認し、尿中クレアチニン補正（µg/g Cr）再検と併せて受診してください。自己判断でのキレート剤服用は厳禁です。',
        clinicalNoteTitle:
          'ビタミン B12 補充はコバルト中毒ではない · クレアチニン補正と曝露歴の併用評価',
        clinicalNoteBody:
          'ビタミン B12 にはコバルト原子が含まれるため、補充により尿中総コバルトが上昇することがありますが、無機コバルト中毒と同一視できません。また随時尿 µg/L は尿の濃縮・希釈の影響を受けるため、必ず尿中クレアチニン補正（µg/g Cr）と職業・人工関節・サプリ歴を併せて評価してください。基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません。',
        bands: {
          general_typical: '非曝露一般集団の目安範囲（< 2.0 µg/L）',
          mild_watch: '軽度上昇・経過確認域（2.0–14.99 µg/L）',
          occupational_watch: '職業 BEI・人工関節確認域（15.0–49.99 µg/L）',
          high_alert: '著明高値警戒域（≥ 50.0 µg/L）',
        } as Record<UrineCobaltBand, string>,
        refSectionTitle:
          '尿中コバルトの一般参考区分と対照表（検査機関・集団により異なる）',
        refSectionSubtitle:
          '非曝露の一般集団では尿中コバルトは約 1.0–2.0 µg/L 未満が多く、コバルトの職業曝露指標（ACGIH BEI 等）では週末作業終了時約 15 µg/L が目安とされます。メタルオンメタル人工関節の経過観察でも血清・尿中コバルトが確認されます。基準範囲は検査機関・集団により異なるため参考用であり、医師の判断に代わるものではありません。',
        tableTitle: '尿中コバルト（Co）参考区分対照表',
        colCategory: '参考区分',
        colUgL: 'µg/L',
        colUgDl: 'µg/dL',
        colNmol: 'nmol/L',
        colNote: '臨床・曝露上の補足（参考用）',
        rowLabels: {
          general_typical: '非曝露目安範囲',
          mild_watch: '軽度上昇・確認域',
          occupational_watch: 'BEI・人工関節確認域',
          high_alert: '著明高値警戒域',
        } as Record<UrineCobaltBand, string>,
        rowNotes: {
          general_typical:
            '非曝露の一般成人でよくみられる背景水準（約 2.0 µg/L 未満、多くは < 1.0 µg/L）。',
          mild_watch:
            '一般背景をやや上回る区分（2.0–14.99 µg/L）。クレアチニン補正（µg/g Cr）、ビタミン B12 補充（コバルト中毒ではありません）、人工関節の軽度摩耗や軽微な曝露を確認してください。',
          occupational_watch:
            '一般的な職業生物学的曝露指標（約 15 µg/L）や人工関節摩耗の要経過観察域に達する区分。超硬合金・電池作業の換気や保護具、整形外科フォローを確認し、クレアチニン補正再検と受診を行ってください。',
          high_alert:
            '一般的な職業 BEI 目安を大きく上回る高値域（≥ 50 µg/L）。早急に職業曝露源や人工関節摩耗を調べ、クレアチニン補正と併せて受診してください。自己判断のキレート治療は厳禁です。',
        } as Record<UrineCobaltBand, string>,
        formulaSectionTitle: '換算係数口径と臨床上の注意点',
        caveats: [
          {
            title: 'コバルト原子量（Co ≈ 58.93 g/mol）に基づく換算口径',
            desc: `コバルト原子量 ${CO_ATOMIC_WEIGHT.toFixed(2)} g/mol より、1 µg/L = ${URINE_COBALT_UG_DL_PER_UG_L} µg/dL = 1000/${CO_ATOMIC_WEIGHT.toFixed(2)} ≈ ${URINE_COBALT_NMOL_PER_UG_L.toFixed(2)} nmol/L（常用約 16.97 nmol/L）、1 µg/dL = ${URINE_COBALT_UG_L_PER_UG_DL} µg/L ≈ ${URINE_COBALT_NMOL_PER_UG_DL.toFixed(2)} nmol/L、逆に 1 nmol/L = ${URINE_COBALT_UG_L_PER_NMOL} µg/L = 0.005893 µg/dL です。`,
          },
          {
            title: '職業曝露モニタリングと人工関節摩耗の経過観察',
            desc: '尿中コバルトは超硬合金（タングステンカーバイド・コバルト）加工や電池製造の職業曝露監視、およびメタルオンメタル人工関節の摩耗フォローに用いられます。',
          },
          {
            title: 'ビタミン B12 補充はコバルト中毒ではない',
            desc: 'ビタミン B12（コバラミン）は構造中にコバルトを含むためサプリや注射で尿中コバルトが上昇し得ますが、無機コバルト中毒とは異なります。解釈前に摂取歴を確認してください。',
          },
          {
            title: 'クレアチニン補正・受診評価・自己キレート厳禁',
            desc: '高値時は必ず尿中クレアチニン補正（µg/g Cr）と曝露歴を確認して受診し、自己判断のキレート排泄は行わないでください。基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません。',
          },
        ],
        reportTitle: 'DevToolBox 尿中コバルト単位換算レポート',
        reportResultPrefix: '換算結果（尿中コバルト Co）',
        reportBandPrefix: '一般参考区分',
        reportBasisLine: `換算係数口径: Co = ${CO_ATOMIC_WEIGHT.toFixed(2)} g/mol、1 µg/L = 0.1 µg/dL ≈ 16.97 nmol/L（厳密値 1000/${CO_ATOMIC_WEIGHT.toFixed(2)}）`,
        reportDisclaimer:
          '免責事項: 基準範囲は検査機関・集団により異なります。尿中コバルトは超硬合金・電池等の職業曝露監視や金属製人工関節摩耗の経過観察に用いられ、ビタミン B12 補充はコバルト中毒と異なります。クレアチニン補正と曝露歴を併せて評価し、上昇時は職業・人工関節曝露を確認して受診し自己キレート排泄は行わないでください。参考用であり医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応の尿中コバルト単位です。',
          empty_value: '尿中コバルトの値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_URINE_COBALT_UG_L}–${MAX_URINE_COBALT_UG_L} µg/L（${MIN_URINE_COBALT_UG_DL}–${MAX_URINE_COBALT_UG_DL} µg/dL、${MIN_URINE_COBALT_NMOL_L}–${MAX_URINE_COBALT_NMOL_L} nmol/L）です。`,
        } as Record<UrineCobaltErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 升高须查职业/假体暴露并就医 · 切勿自行排钴',
      disclaimerBody:
        '参考区间因实验室与人群而异。尿钴常用于钴职业接触监测（如硬质合金、电池制造等）及金属对金属人工关节假体磨损随访。注意：维生素 B12 补充剂含钴原子，可能使尿钴升高，但维生素 B12 补充不等于钴中毒。单次随机尿须结合尿肌酐校正（µg/g Cr）与暴露史综合评估；若升高须排查职业或假体暴露并就医，切勿自行购买或服用排钴/螯合药物。',
      presetsLabel: '快捷预设',
      presetNames: {
        typical_1_0ug_l: '1.0 µg/L（一般常见）',
        boundary_2_0ug_l: '2.0 µg/L（33.94 nmol/L）',
        watch_0_5ug_dl: '0.5 µg/dL（5.0 µg/L）',
        bei_15_0ug_l: '15.0 µg/L（BEI 参考阈值）',
        high_848_46nmol: '848.46 nmol/L（50 µg/L）',
        high_80ug_l: '80 µg/L（显著升高）',
      } as Record<UrineCobaltPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '尿钴三单位双向换算（µg/L ↔ µg/dL ↔ nmol/L）',
      unitLabel: '尿钴输入单位',
      inputLabel: '尿钴（Co）实测值',
      inputHint:
        unit === 'ug_l'
          ? `有效范围：${MIN_URINE_COBALT_UG_L}–${MAX_URINE_COBALT_UG_L} µg/L · 1 µg/L = ${URINE_COBALT_UG_DL_PER_UG_L} µg/dL ≈ ${URINE_COBALT_NMOL_PER_UG_L.toFixed(2)} nmol/L`
          : unit === 'ug_dl'
            ? `有效范围：${MIN_URINE_COBALT_UG_DL}–${MAX_URINE_COBALT_UG_DL} µg/dL · 1 µg/dL = ${URINE_COBALT_UG_L_PER_UG_DL} µg/L ≈ ${URINE_COBALT_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
            : `有效范围：${MIN_URINE_COBALT_NMOL_L}–${MAX_URINE_COBALT_NMOL_L} nmol/L · 1 nmol/L = ${URINE_COBALT_UG_L_PER_NMOL} µg/L`,
      resultsTitle: '换算结果与常见参考区间定位',
      factorLabels: {
        ug_l: `nmol/L × ${URINE_COBALT_UG_L_PER_NMOL}`,
        ug_dl: `µg/L × ${URINE_COBALT_UG_DL_PER_UG_L}`,
        nmol_l: `1 µg/L ≈ ${URINE_COBALT_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
      },
      spectrumTitle: '尿钴参考刻度 (µg/L·分段刻度)',
      criticalWarningTitle:
        '尿钴明显 / 显著升高提示 — 请排查职业或假体暴露、结合肌酐校正就医 · 切勿自行排钴',
      criticalWarningBody:
        '尿钴达到 ≥ 15.0 µg/L（尤其 ≥ 50.0 µg/L 或 ≥ 848.46 nmol/L）须高度重视，请尽快排查钴职业接触源（如硬质合金加工、电池正极材料制造、钴颜料/电镀等）或金属对金属髋关节假体磨损史，并结合同期尿肌酐校正（µg/g Cr）复查及就医评估。严禁自行购买或使用螯合排钴药物。',
      clinicalNoteTitle:
        '维生素 B12 补充不等于钴中毒 · 须结合肌酐校正与暴露史评估',
      clinicalNoteBody:
        '维生素 B12（钴胺素）分子天然含钴，服用或注射维生素 B12 补充剂可使尿总钴升高，但这不等于游离/无机钴中毒。随机尿数值易受饮水浓缩或采样污染影响，须结合尿肌酐校正（µg/g Cr）及职业、假体与补充剂史综合判读。参考区间因实验室与人群而异，仅供参考，不能替代医生判断。',
      bands: {
        general_typical: '一般非暴露常见范围（< 2.0 µg/L）',
        mild_watch: '轻度升高 / 关注复查区（2.0–14.99 µg/L）',
        occupational_watch: '职业 BEI / 假体随访关注区（15.0–49.99 µg/L）',
        high_alert: '显著升高 / 高警戒区间（≥ 50.0 µg/L）',
      } as Record<UrineCobaltBand, string>,
      refSectionTitle:
        '尿钴常见参考区间提示与对照表（因实验室与人群而异）',
      refSectionSubtitle:
        '一般无明确钴暴露人群尿钴多低于约 1.0–2.0 µg/L；涉钴职业健康监护常参考周末班末尿钴约 15 µg/L 口径（如 ACGIH BEI）；金属对金属（MoM）假体磨损随访亦常同步监测血钴与尿钴。下表仅为常见参考分层，不同实验室、人群与标准差异较大，仅供参考，不能替代医生判断。',
      tableTitle: '尿钴（Co）常见参考分层对照表',
      colCategory: '参考分层',
      colUgL: 'µg/L',
      colUgDl: 'µg/dL',
      colNmol: 'nmol/L',
      colNote: '临床与暴露提示（仅供参考）',
      rowLabels: {
        general_typical: '一般常见范围',
        mild_watch: '轻度升高关注区',
        occupational_watch: '职业/假体关注区',
        high_alert: '显著升高警戒区',
      } as Record<UrineCobaltBand, string>,
      rowNotes: {
        general_typical:
          '一般非职业暴露人群常见背景范围（多低于约 2.0 µg/L，部分实验室标 < 1.0 µg/L）。',
        mild_watch:
          '高于一般背景（2.0–14.99 µg/L）。可能与尿液浓缩、维生素 B12 补充（不等于钴中毒）、金属对金属假体轻度磨损或低水平接触有关，建议结合尿肌酐校正（µg/g Cr）及暴露史复核。',
        occupational_watch:
          '达到或超过常见周末班末职业监测参考口径（约 15 µg/L）或提示金属对金属假体明显磨损。须核查硬质合金、电池等岗位通风防护或骨科假体随访，结合尿肌酐校正复查并就医评估。',
        high_alert:
          '显著高于常见职业监测阈值（≥ 50 µg/L）。须尽快排查并脱离钴职业暴露源或评估金属对金属假体磨损与全身影响，结合尿肌酐校正及时就医，切勿自行排钴。',
      } as Record<UrineCobaltBand, string>,
      formulaSectionTitle: '换算系数口径与临床注意事项',
      caveats: [
        {
          title: '基于钴原子量（Co ≈ 58.93 g/mol）的换算口径',
          desc: `按钴原子量 ${CO_ATOMIC_WEIGHT.toFixed(2)} g/mol 计算：1 µg/L = ${URINE_COBALT_UG_DL_PER_UG_L} µg/dL = 1000/${CO_ATOMIC_WEIGHT.toFixed(2)} ≈ ${URINE_COBALT_NMOL_PER_UG_L.toFixed(2)} nmol/L（常用约 16.97 nmol/L），1 µg/dL = ${URINE_COBALT_UG_L_PER_UG_DL} µg/L ≈ ${URINE_COBALT_NMOL_PER_UG_DL.toFixed(2)} nmol/L；反向 1 nmol/L = ${URINE_COBALT_UG_L_PER_NMOL} µg/L = 0.005893 µg/dL。`,
        },
        {
          title: '钴职业接触监测与金属对金属假体随访',
          desc: '尿钴常用于硬质合金（碳化钨-钴）、锂电池正极材料、钴盐颜料等职业接触监测，以及金属对金属（MoM）人工髋关节假体磨损的随访评估。',
        },
        {
          title: '维生素 B12 补充不等于钴中毒',
          desc: '维生素 B12（钴胺素）结构中含钴元素，口服或注射维生素 B12 可引起尿总钴一定程度升高，但这不等于无机钴中毒，判读轻度升高时须核对营养补充剂史。',
        },
        {
          title: '结合肌酐校正就医评估 · 切勿自行排钴',
          desc: '发现尿钴升高应排查职业或假体暴露并结合尿肌酐校正（µg/g Cr）就医评估，切勿自行服用排钴螯合剂。参考区间因实验室与人群而异，仅供参考，不能替代医生判断。',
        },
      ],
      reportTitle: 'DevToolBox 尿钴单位换算报告',
      reportResultPrefix: '尿钴换算结果（Co）',
      reportBandPrefix: '常见参考分层定位',
      reportBasisLine: `换算系数口径：钴原子量 Co ≈ ${CO_ATOMIC_WEIGHT.toFixed(2)} g/mol，1 µg/L = 0.1 µg/dL ≈ 16.97 nmol/L（精确值 1000/${CO_ATOMIC_WEIGHT.toFixed(2)}）`,
      reportDisclaimer:
        '免责声明：参考区间因实验室与人群而异。尿钴常用于钴职业接触监测（硬质合金、电池）与金属对金属假体磨损随访，维生素 B12 补充不等于钴中毒；须结合尿肌酐校正与暴露史评估。升高须查职业/假体暴露并就医、切勿自行排钴。仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的尿钴单位。',
        empty_value: '请输入尿钴数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '尿钴数值必须大于 0。',
        value_out_of_range: `请输入有效尿钴范围：${MIN_URINE_COBALT_UG_L}–${MAX_URINE_COBALT_UG_L} µg/L（${MIN_URINE_COBALT_UG_DL}–${MAX_URINE_COBALT_UG_DL} µg/dL，${MIN_URINE_COBALT_NMOL_L}–${MAX_URINE_COBALT_NMOL_L} nmol/L）。`,
      } as Record<UrineCobaltErrorCode, string>,
    }
  }, [language, unit])

  const handleUnitSwitch = (nextUnit: UrineCobaltUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertUrineCobalt(parsed, unit, nextUnit)
      setValue(formatInputForUnit(converted, nextUnit))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: UrineCobaltPreset) => {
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
                {URINE_COBALT_UNIT_OPTIONS.map(opt => (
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
                htmlFor="urine-cobalt-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="urine-cobalt-value-input"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {URINE_COBALT_UNIT_OPTIONS.find(u => u.id === unit)?.label}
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
                  {URINE_COBALT_REFERENCE_RANGES.map(row => {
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
