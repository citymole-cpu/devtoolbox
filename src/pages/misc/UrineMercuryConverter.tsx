import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  HG_ATOMIC_WEIGHT,
  MAX_URINE_MERCURY_NMOL_L,
  MAX_URINE_MERCURY_UG_DL,
  MAX_URINE_MERCURY_UG_L,
  MIN_URINE_MERCURY_NMOL_L,
  MIN_URINE_MERCURY_UG_DL,
  MIN_URINE_MERCURY_UG_L,
  URINE_MERCURY_GENERAL_MAX_UG_L,
  URINE_MERCURY_HIGH_MIN_UG_L,
  URINE_MERCURY_NMOL_PER_UG_DL,
  URINE_MERCURY_NMOL_PER_UG_L,
  URINE_MERCURY_OCCUPATIONAL_WATCH_MIN_UG_L,
  URINE_MERCURY_REFERENCE_RANGES,
  URINE_MERCURY_UG_DL_PER_UG_L,
  URINE_MERCURY_UG_L_PER_NMOL,
  URINE_MERCURY_UG_L_PER_UG_DL,
  convertUrineMercury,
  parseAndCalculateUrineMercury,
  type UrineMercuryBand,
  type UrineMercuryErrorCode,
  type UrineMercuryUnit,
} from '../../lib/urineMercuryConverter'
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

interface UrineMercuryPreset {
  id:
    | 'typical_2_0ug_l'
    | 'boundary_5_0ug_l'
    | 'watch_1_0ug_dl'
    | 'bei_20_0ug_l'
    | 'high_249_27nmol'
    | 'high_80ug_l'
  unit: UrineMercuryUnit
  value: string
}

const PRESETS: readonly UrineMercuryPreset[] = [
  { id: 'typical_2_0ug_l', unit: 'ug_l', value: '2.0' },
  { id: 'boundary_5_0ug_l', unit: 'ug_l', value: '5.0' },
  { id: 'watch_1_0ug_dl', unit: 'ug_dl', value: '1.0' },
  { id: 'bei_20_0ug_l', unit: 'ug_l', value: '20.0' },
  { id: 'high_249_27nmol', unit: 'nmol_l', value: '249.27' },
  { id: 'high_80ug_l', unit: 'ug_l', value: '80' },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<UrineMercuryBand, string> = {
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
  band: UrineMercuryBand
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
    min: MIN_URINE_MERCURY_UG_L,
    max: URINE_MERCURY_GENERAL_MAX_UG_L,
    startPct: 0,
    widthPct: 24,
    color: 'bg-emerald-500',
    title: '< 5.00 µg/L',
  },
  {
    band: 'mild_watch',
    min: URINE_MERCURY_GENERAL_MAX_UG_L,
    max: URINE_MERCURY_OCCUPATIONAL_WATCH_MIN_UG_L,
    startPct: 24,
    widthPct: 26,
    color: 'bg-amber-400',
    title: '5.00 – 19.99 µg/L',
  },
  {
    band: 'occupational_watch',
    min: URINE_MERCURY_OCCUPATIONAL_WATCH_MIN_UG_L,
    max: URINE_MERCURY_HIGH_MIN_UG_L,
    startPct: 50,
    widthPct: 26,
    color: 'bg-orange-500',
    title: '20.00 – 49.99 µg/L',
  },
  {
    band: 'high_alert',
    min: URINE_MERCURY_HIGH_MIN_UG_L,
    max: SPECTRUM_MAX_DISPLAY_UG_L,
    startPct: 76,
    widthPct: 24,
    color: 'bg-red-600',
    title: '≥ 50.00 µg/L',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '0.05' },
  { pct: 24, label: '5.0' },
  { pct: 50, label: '20.0' },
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

const URINE_MERCURY_UNIT_OPTIONS: readonly {
  id: UrineMercuryUnit
  label: string
}[] = [
  { id: 'ug_l', label: 'µg/L' },
  { id: 'ug_dl', label: 'µg/dL' },
  { id: 'nmol_l', label: 'nmol/L' },
]

function formatInputForUnit(val: number, unit: UrineMercuryUnit): string {
  if (unit === 'ug_l') return val.toFixed(2)
  if (unit === 'ug_dl') return val.toFixed(3)
  return val.toFixed(2)
}

export default function UrineMercuryConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<UrineMercuryUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateUrineMercury({ value, unit }),
    [value, unit]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Cannot Replace Medical Judgment · Check Occupational/Product Sources & Never Self-Chelate',
        disclaimerBody:
          'Reference intervals vary by laboratory and population. Urinary mercury primarily reflects inorganic or elemental mercury exposure (e.g., occupational settings or mercury-containing products such as skin-lightening creams, folk remedies, and broken thermometers/lamps), whereas methylmercury from fish is better assessed via blood or hair mercury. Evaluate spot urine results together with urine creatinine correction. If elevated, investigate occupational and product exposure sources and consult a physician—do NOT attempt unsupervised mercury chelation.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          typical_2_0ug_l: '2.0 µg/L (General Ref)',
          boundary_5_0ug_l: '5.0 µg/L (24.93 nmol/L)',
          watch_1_0ug_dl: '1.0 µg/dL (10.0 µg/L)',
          bei_20_0ug_l: '20.0 µg/L (BEI Watch)',
          high_249_27nmol: '249.27 nmol/L (50 µg/L)',
          high_80ug_l: '80 µg/L (High Alert)',
        } as Record<UrineMercuryPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle:
          'Urinary Total Mercury Converter (µg/L ↔ µg/dL ↔ nmol/L)',
        unitLabel: 'Urinary Mercury Input Unit',
        inputLabel: 'Urinary Total Mercury (Hg) Value',
        inputHint:
          unit === 'ug_l'
            ? `Valid range: ${MIN_URINE_MERCURY_UG_L}–${MAX_URINE_MERCURY_UG_L} µg/L · 1 µg/L = ${URINE_MERCURY_UG_DL_PER_UG_L} µg/dL ≈ ${URINE_MERCURY_NMOL_PER_UG_L.toFixed(2)} nmol/L`
            : unit === 'ug_dl'
              ? `Valid range: ${MIN_URINE_MERCURY_UG_DL}–${MAX_URINE_MERCURY_UG_DL} µg/dL · 1 µg/dL = ${URINE_MERCURY_UG_L_PER_UG_DL} µg/L ≈ ${URINE_MERCURY_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
              : `Valid range: ${MIN_URINE_MERCURY_NMOL_L}–${MAX_URINE_MERCURY_NMOL_L} nmol/L · 1 nmol/L = ${URINE_MERCURY_UG_L_PER_NMOL} µg/L`,
        resultsTitle: 'Converted Values & Common Reference Tier',
        factorLabels: {
          ug_l: `nmol/L × ${URINE_MERCURY_UG_L_PER_NMOL}`,
          ug_dl: `µg/L × ${URINE_MERCURY_UG_DL_PER_UG_L}`,
          nmol_l: `1 µg/L ≈ ${URINE_MERCURY_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
        },
        spectrumTitle: 'Urinary Mercury Reference Scale (µg/L, piecewise)',
        criticalWarningTitle:
          'Elevated Urinary Mercury Alert — Investigate Occupational & Product Sources, See a Doctor & Never Self-Chelate',
        criticalWarningBody:
          'Urinary mercury ≥ 20.0 µg/L (and especially ≥ 50.0 µg/L / ≥ 249.26 nmol/L) requires prompt investigation of inorganic/elemental mercury exposure—workplace inhalation/contact, mercury-containing cosmetics/folk remedies, or broken mercury devices—plus repeat testing with urine creatinine correction and medical evaluation. Do NOT take unsupervised chelating agents.',
        clinicalNoteTitle:
          'Inorganic/Elemental Hg (Urine) vs. Methylmercury (Blood/Hair) · Creatinine Correction',
        clinicalNoteBody:
          'Urinary mercury mainly reflects inorganic and elemental mercury (occupational exposure or mercury-containing products). Organic methylmercury from fish is minimally excreted in urine and is better evaluated using whole blood or hair mercury. Spot urine values vary with hydration and should be interpreted alongside urine creatinine correction (µg/g Cr). Reference intervals vary by lab and population; cannot replace medical judgment.',
        bands: {
          general_typical: 'Typical Unexposed Range (< 5.0 µg/L)',
          mild_watch: 'Mild Elevation / Watch Tier (5.0–19.99 µg/L)',
          occupational_watch: 'Occupational BEI Watch Tier (20.0–49.99 µg/L)',
          high_alert: 'Marked Elevation Alert (≥ 50.0 µg/L)',
        } as Record<UrineMercuryBand, string>,
        refSectionTitle:
          'Urinary Mercury Reference Prompts & Table (Varies by Lab & Population)',
        refSectionSubtitle:
          'In unexposed general populations, urinary mercury is typically below ~4–5 µg/L (some laboratories cite < 10 µg/L). Occupational exposure monitoring (e.g., ACGIH BEI for elemental/inorganic Hg) commonly references ~20 µg/g creatinine (or ~20 µg/L at 1 g/L Cr). Reference intervals vary by laboratory and population—for reference only and cannot replace medical judgment.',
        tableTitle: 'Urinary Total Mercury (Hg) Reference Tier Table',
        colCategory: 'Reference Tier',
        colUgL: 'µg/L',
        colUgDl: 'µg/dL',
        colNmol: 'nmol/L',
        colNote: 'Clinical & Exposure Context (Reference Only)',
        rowLabels: {
          general_typical: 'Unexposed Baseline',
          mild_watch: 'Mild / Watch Tier',
          occupational_watch: 'Occupational BEI Tier',
          high_alert: 'Marked Elevation Alert',
        } as Record<UrineMercuryBand, string>,
        rowNotes: {
          general_typical:
            'Typical background range for most unexposed general populations (< ~5 µg/L). Note that eating fish raises blood/hair methylmercury rather than urine mercury.',
          mild_watch:
            'Mildly above typical unexposed baseline (5.0–19.99 µg/L). Verify urine concentration with creatinine correction (µg/g Cr) and review dental amalgam or minor product contact.',
          occupational_watch:
            'Reaches or exceeds common ~20 µg/L (≈ 20 µg/g Cr) occupational biological threshold. Check workplace ventilation/PPE and mercury-containing products, repeat with creatinine correction, and consult a clinician.',
          high_alert:
            'Markedly elevated (≥ 50.0 µg/L). Promptly identify and stop inorganic/elemental mercury sources and seek medical evaluation (renal/neurological assessment). Never self-chelate.',
        } as Record<UrineMercuryBand, string>,
        formulaSectionTitle: 'Conversion Basis & Key Clinical Caveats',
        caveats: [
          {
            title: 'Atomic-Weight Conversion Basis (Hg ≈ 200.59 g/mol)',
            desc: `Calculated from mercury atomic weight (${HG_ATOMIC_WEIGHT} g/mol): 1 µg/L = ${URINE_MERCURY_UG_DL_PER_UG_L} µg/dL = 1000/${HG_ATOMIC_WEIGHT} ≈ ${URINE_MERCURY_NMOL_PER_UG_L.toFixed(2)} nmol/L (≈ 4.99 nmol/L); 1 µg/dL = ${URINE_MERCURY_UG_L_PER_UG_DL} µg/L ≈ ${URINE_MERCURY_NMOL_PER_UG_DL.toFixed(2)} nmol/L; conversely 1 nmol/L = ${URINE_MERCURY_UG_L_PER_NMOL} µg/L = 0.020059 µg/dL.`,
          },
          {
            title: 'Urine Hg (Inorganic/Elemental) vs. Blood/Hair Hg (Methylmercury)',
            desc: 'Urine mercury primarily reflects inorganic mercury salts and elemental mercury vapor (occupational exposure, mercury-containing creams, or broken devices). Methylmercury from fish is excreted mainly via feces/bile, so blood or hair mercury is preferred for fish exposure.',
          },
          {
            title: 'Creatinine Correction & Hydration Variability',
            desc: 'Spot urine concentrations fluctuate with fluid intake. Clinical and occupational guidelines routinely pair µg/L with urine creatinine correction (µg/g creatinine) or 24-hour urine collection; overly dilute or concentrated specimens can skew µg/L readings.',
          },
          {
            title: 'Investigate Exposure, See a Doctor & Never Self-Chelate',
            desc: 'If elevated, trace occupational and household/cosmetic exposure sources and seek medical evaluation. Never take over-the-counter or unsupervised chelators. Reference intervals vary by laboratory and population; cannot replace medical judgment.',
          },
        ],
        reportTitle: 'DevToolBox Urinary Mercury Conversion Report',
        reportResultPrefix: 'Converted Urinary Total Mercury (Hg)',
        reportBandPrefix: 'Common Reference Tier',
        reportBasisLine: `Conversion Basis: Hg = ${HG_ATOMIC_WEIGHT} g/mol, 1 µg/L = 0.1 µg/dL ≈ 4.99 nmol/L (exact 1000/${HG_ATOMIC_WEIGHT})`,
        reportDisclaimer:
          'Disclaimer: Reference intervals vary by lab and population. Urine mercury mainly reflects inorganic/elemental mercury exposure (occupational, mercury-containing products); methylmercury from fish is better assessed via blood or hair mercury. Evaluate with urine creatinine correction. If elevated, check occupational/product sources and see a doctor—do NOT self-chelate. For reference only, cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported urinary mercury unit.',
          empty_value: 'Please enter a urinary mercury value.',
          invalid_value: 'Please enter a valid numeric urinary mercury value.',
          non_positive_value: 'Urinary mercury value must be greater than 0.',
          value_out_of_range: `Urinary mercury must be between ${MIN_URINE_MERCURY_UG_L}–${MAX_URINE_MERCURY_UG_L} µg/L (${MIN_URINE_MERCURY_UG_DL}–${MAX_URINE_MERCURY_UG_DL} µg/dL, ${MIN_URINE_MERCURY_NMOL_L}–${MAX_URINE_MERCURY_NMOL_L} nmol/L).`,
        } as Record<UrineMercuryErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の判断に代わるものではありません・職業/製品曝露源の確認と受診を・自己キレート厳禁',
        disclaimerBody:
          '基準範囲は検査機関や集団により異なります。尿中水銀は主に無機水銀・金属（元素）水銀曝露（職業曝露や水銀含有製品・化粧品・民間薬・破損水銀機器など）を反映し、魚類由来のメチル水銀評価には血中水銀・毛髪水銀が適しています。随時尿は尿中クレアチニン補正と併せて評価してください。高値の場合は職業・製品曝露源を調べて受診し、自己判断のキレート・排泄治療は絶対に行わないでください。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          typical_2_0ug_l: '2.0 µg/L（一般目安）',
          boundary_5_0ug_l: '5.0 µg/L（24.93 nmol/L）',
          watch_1_0ug_dl: '1.0 µg/dL（10.0 µg/L）',
          bei_20_0ug_l: '20.0 µg/L（職業基準目安）',
          high_249_27nmol: '249.27 nmol/L（50 µg/L）',
          high_80ug_l: '80 µg/L（著明高値）',
        } as Record<UrineMercuryPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle: '尿中総水銀（Hg）単位換算（µg/L ↔ µg/dL ↔ nmol/L）',
        unitLabel: '尿中水銀 入力単位',
        inputLabel: '尿中総水銀（Hg）実測値',
        inputHint:
          unit === 'ug_l'
            ? `有効範囲: ${MIN_URINE_MERCURY_UG_L}–${MAX_URINE_MERCURY_UG_L} µg/L · 1 µg/L = ${URINE_MERCURY_UG_DL_PER_UG_L} µg/dL ≈ ${URINE_MERCURY_NMOL_PER_UG_L.toFixed(2)} nmol/L`
            : unit === 'ug_dl'
              ? `有効範囲: ${MIN_URINE_MERCURY_UG_DL}–${MAX_URINE_MERCURY_UG_DL} µg/dL · 1 µg/dL = ${URINE_MERCURY_UG_L_PER_UG_DL} µg/L ≈ ${URINE_MERCURY_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
              : `有効範囲: ${MIN_URINE_MERCURY_NMOL_L}–${MAX_URINE_MERCURY_NMOL_L} nmol/L · 1 nmol/L = ${URINE_MERCURY_UG_L_PER_NMOL} µg/L`,
        resultsTitle: '換算結果と一般参考区分',
        factorLabels: {
          ug_l: `nmol/L × ${URINE_MERCURY_UG_L_PER_NMOL}`,
          ug_dl: `µg/L × ${URINE_MERCURY_UG_DL_PER_UG_L}`,
          nmol_l: `1 µg/L ≈ ${URINE_MERCURY_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
        },
        spectrumTitle: '尿中水銀 参考スケール (µg/L・区間分割)',
        criticalWarningTitle:
          '尿中水銀上昇への注意 — 職業・製品曝露源の確認、クレアチニン補正評価と受診を（自己キレート厳禁）',
        criticalWarningBody:
          '尿中水銀が 20.0 µg/L 以上（特に 50.0 µg/L 以上 / 249.26 nmol/L 以上）の場合は、無機・金属水銀への曝露源（作業環境、水銀含有美白クリーム・民間薬、破損した体温計や蛍光灯など）を速やかに調べ、尿中クレアチニン補正と併せて医師の診察を受けてください。自己判断でのキレート剤服用は厳禁です。',
        clinicalNoteTitle:
          '無機・元素水銀（尿中水銀）vs メチル水銀（血中・毛髪水銀）· クレアチニン補正',
        clinicalNoteBody:
          '尿中水銀は主に無機水銀・金属（元素）水銀曝露（職業現場や水銀含有製品）を反映します。魚介類由来のメチル水銀は尿中排泄が少なく、血中水銀または毛髪水銀での評価が適しています。また随時尿は飲水量で濃度が変動するため、尿中クレアチニン補正（µg/g Cr）と併せた解釈が必要です。基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません。',
        bands: {
          general_typical: '非曝露一般集団の目安範囲（< 5.0 µg/L）',
          mild_watch: '軽度上昇・経過確認域（5.0–19.99 µg/L）',
          occupational_watch: '職業曝露参考閾値域（20.0–49.99 µg/L）',
          high_alert: '著明高値警戒域（≥ 50.0 µg/L）',
        } as Record<UrineMercuryBand, string>,
        refSectionTitle:
          '尿中水銀の一般参考区分と対照表（検査機関・集団により異なる）',
        refSectionSubtitle:
          '非曝露の一般集団では尿中水銀は約 4–5 µg/L 未満（施設により < 10 µg/L 等）が多く、職業曝露の生物学的指標（ACGIH BEI 等）では約 20 µg/g クレアチニン（1 g/L 換算で約 20 µg/L）などが参照されます。基準範囲は検査機関・集団により異なるため参考用であり、医師の判断に代わるものではありません。',
        tableTitle: '尿中総水銀（Hg）参考区分対照表',
        colCategory: '参考区分',
        colUgL: 'µg/L',
        colUgDl: 'µg/dL',
        colNmol: 'nmol/L',
        colNote: '臨床・曝露上の補足（参考用）',
        rowLabels: {
          general_typical: '非曝露目安範囲',
          mild_watch: '軽度上昇・確認域',
          occupational_watch: '職業基準目安域',
          high_alert: '著明高値警戒域',
        } as Record<UrineMercuryBand, string>,
        rowNotes: {
          general_typical:
            '非曝露の一般成人でよくみられる背景水準（約 5 µg/L 未満）。魚類由来のメチル水銀は主に血中・毛髪水銀に反映されます。',
          mild_watch:
            '一般背景をやや上回る区分（5.0–19.99 µg/L）。尿濃縮の影響を除外するためクレアチニン補正（µg/g Cr）と、歯科アマルガムや製品接触の有無を確認してください。',
          occupational_watch:
            '一般的な職業曝露参考閾値（約 20 µg/L / 20 µg/g Cr）に達する区分。職場の換気・保護具や水銀含有製品を確認し、クレアチニン補正再検と医師相談を行ってください。',
          high_alert:
            '著明高値域（≥ 50.0 µg/L）。早急に無機・元素水銀の曝露源を特定して遮断し、腎機能・神経学的評価を含め受診してください。自己判断のキレート治療は厳禁です。',
        } as Record<UrineMercuryBand, string>,
        formulaSectionTitle: '換算係数口径と臨床上の注意点',
        caveats: [
          {
            title: '水銀原子量（Hg ≈ 200.59 g/mol）に基づく換算口径',
            desc: `水銀原子量 ${HG_ATOMIC_WEIGHT} g/mol より、1 µg/L = ${URINE_MERCURY_UG_DL_PER_UG_L} µg/dL = 1000/${HG_ATOMIC_WEIGHT} ≈ ${URINE_MERCURY_NMOL_PER_UG_L.toFixed(2)} nmol/L（≈ 4.99 nmol/L）、1 µg/dL = ${URINE_MERCURY_UG_L_PER_UG_DL} µg/L ≈ ${URINE_MERCURY_NMOL_PER_UG_DL.toFixed(2)} nmol/L、逆に 1 nmol/L = ${URINE_MERCURY_UG_L_PER_NMOL} µg/L = 0.020059 µg/dL です。`,
          },
          {
            title: '尿中水銀（無機/元素水銀）vs 血中・毛髪水銀（メチル水銀）',
            desc: '尿中水銀は主に無機水銀・金属水銀（職業曝露や水銀含有製品）を反映します。魚介類由来のメチル水銀は尿中にほとんど出ないため、魚類曝露の評価には血中水銀や毛髪水銀が適しています。',
          },
          {
            title: '尿中クレアチニン補正と職業基準口径の重要性',
            desc: '随時尿の µg/L は尿量（希釈・濃縮）に左右されるため、臨床・産業保健では尿中クレアチニン補正値（µg/g Cr）や 24 時間蓄尿と併せて評価されます。職業基準は規格・国により異なります。',
          },
          {
            title: '曝露源調査と受診・自己キレート禁止・検査機関差',
            desc: '高値時は職業環境や水銀含有製品の曝露源を確認して受診し、自己判断のキレート排泄は絶対に行わないでください。基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません。',
          },
        ],
        reportTitle: 'DevToolBox 尿中水銀単位換算レポート',
        reportResultPrefix: '換算結果（尿中総水銀 Hg）',
        reportBandPrefix: '一般参考区分',
        reportBasisLine: `換算係数口径: Hg = ${HG_ATOMIC_WEIGHT} g/mol、1 µg/L = 0.1 µg/dL ≈ 4.99 nmol/L（厳密値 1000/${HG_ATOMIC_WEIGHT}）`,
        reportDisclaimer:
          '免責事項: 基準範囲は検査機関・集団により異なります。尿中水銀は主に無機/元素水銀曝露（職業・水銀含有製品）を反映し、魚類由来メチル水銀は血中/毛髪水銀での評価が適しています。クレアチニン補正と併せて評価し、上昇時は職業・製品曝露源を調べ受診し自己キレート排泄は行わないでください。参考用であり医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応の尿中水銀単位です。',
          empty_value: '尿中水銀の値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_URINE_MERCURY_UG_L}–${MAX_URINE_MERCURY_UG_L} µg/L（${MIN_URINE_MERCURY_UG_DL}–${MAX_URINE_MERCURY_UG_DL} µg/dL、${MIN_URINE_MERCURY_NMOL_L}–${MAX_URINE_MERCURY_NMOL_L} nmol/L）です。`,
        } as Record<UrineMercuryErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 升高须查职业与产品暴露源并就医 · 切勿自行驱汞',
      disclaimerBody:
        '参考区间因实验室与人群而异。尿汞主要反映无机汞或元素汞暴露（如职业涉汞接触、含汞美白祛斑品/偏方、破损体温计/汞灯等），而来自鱼类的有机甲基汞极少经尿排出，评估鱼类摄入更宜看全血汞或发汞。单次随机尿汞受饮水浓缩/稀释影响，须结合尿肌酐校正（如 µg/g 肌酐）评估；若数值升高，须排查职业与含汞产品暴露源并及时就医，切勿自行服用驱汞/螯合药物或偏方。',
      presetsLabel: '快捷预设',
      presetNames: {
        typical_2_0ug_l: '2.0 µg/L（一般常见）',
        boundary_5_0ug_l: '5.0 µg/L（24.93 nmol/L）',
        watch_1_0ug_dl: '1.0 µg/dL（10.0 µg/L）',
        bei_20_0ug_l: '20.0 µg/L（职业限值参考）',
        high_249_27nmol: '249.27 nmol/L（50 µg/L）',
        high_80ug_l: '80 µg/L（显著升高）',
      } as Record<UrineMercuryPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '尿汞三单位双向换算（µg/L ↔ µg/dL ↔ nmol/L）',
      unitLabel: '尿汞输入单位',
      inputLabel: '尿总汞（Hg）实测值',
      inputHint:
        unit === 'ug_l'
          ? `有效范围：${MIN_URINE_MERCURY_UG_L}–${MAX_URINE_MERCURY_UG_L} µg/L · 1 µg/L = ${URINE_MERCURY_UG_DL_PER_UG_L} µg/dL ≈ ${URINE_MERCURY_NMOL_PER_UG_L.toFixed(2)} nmol/L`
          : unit === 'ug_dl'
            ? `有效范围：${MIN_URINE_MERCURY_UG_DL}–${MAX_URINE_MERCURY_UG_DL} µg/dL · 1 µg/dL = ${URINE_MERCURY_UG_L_PER_UG_DL} µg/L ≈ ${URINE_MERCURY_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
            : `有效范围：${MIN_URINE_MERCURY_NMOL_L}–${MAX_URINE_MERCURY_NMOL_L} nmol/L · 1 nmol/L = ${URINE_MERCURY_UG_L_PER_NMOL} µg/L`,
      resultsTitle: '换算结果与常见参考区间定位',
      factorLabels: {
        ug_l: `nmol/L × ${URINE_MERCURY_UG_L_PER_NMOL}`,
        ug_dl: `µg/L × ${URINE_MERCURY_UG_DL_PER_UG_L}`,
        nmol_l: `1 µg/L ≈ ${URINE_MERCURY_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
      },
      spectrumTitle: '尿汞参考刻度 (µg/L·分段刻度)',
      criticalWarningTitle:
        '尿汞明显 / 显著升高提示 — 请排查职业与产品暴露源、结合肌酐校正就医、切勿自行驱汞',
      criticalWarningBody:
        '尿汞达到 ≥ 20.0 µg/L（尤其 ≥ 50.0 µg/L 或 ≥ 249.26 nmol/L）须高度重视，请尽快排查无机汞/元素汞暴露源——如涉汞作业环境、含汞化妆品/偏方/中成药、破损含汞器具等——并结合同期尿肌酐校正（µg/g Cr）复查及就医评估（关注肾脏与神经系统）。严禁自行购买或使用螯合驱汞药物。',
      clinicalNoteTitle:
        '尿汞反映无机/元素汞（职业·含汞产品）vs 甲基汞（鱼类）看血汞/发汞 · 须结合肌酐校正',
      clinicalNoteBody:
        '尿汞主要反映无机汞与元素汞蒸气暴露（职业接触、含汞护肤品/偏方、破损水银体温计等）；鱼类中的有机甲基汞主要经胆汁/粪便排泄，评估鱼类汞暴露更宜检测血汞或发汞。此外，随机尿液稀释或浓缩会影响 µg/L 数值，临床常结合尿肌酐校正（µg/g Cr）综合判读。参考区间因实验室与人群而异，仅供参考，不能替代医生判断。',
      bands: {
        general_typical: '一般非暴露常见范围（< 5.0 µg/L）',
        mild_watch: '轻度升高 / 关注复查区（5.0–19.99 µg/L）',
        occupational_watch: '职业接触参考阈值区（20.0–49.99 µg/L）',
        high_alert: '显著升高警戒区间（≥ 50.0 µg/L）',
      } as Record<UrineMercuryBand, string>,
      refSectionTitle:
        '尿汞常见参考区间提示与对照表（因实验室与人群而异）',
      refSectionSubtitle:
        '一般无明确汞暴露人群尿汞多低于约 4–5 µg/L（部分实验室标 < 10 µg/L）；涉汞职业健康监护常采用独立生物限值口径（如 ACGIH BEI 对无机/元素汞常用约 20 µg/g 肌酐，即约 1 g/L 尿肌酐下约 20 µg/L）。下表仅为常见参考分层，不同实验室、人群与标准差异较大，仅供参考，不能替代医生判断。',
      tableTitle: '尿总汞（Hg）常见参考分层对照表',
      colCategory: '参考分层',
      colUgL: 'µg/L',
      colUgDl: 'µg/dL',
      colNmol: 'nmol/L',
      colNote: '临床与暴露提示（仅供参考）',
      rowLabels: {
        general_typical: '一般常见范围',
        mild_watch: '轻度升高关注区',
        occupational_watch: '职业参考阈值区',
        high_alert: '显著升高警戒区',
      } as Record<UrineMercuryBand, string>,
      rowNotes: {
        general_typical:
          '一般非职业暴露人群常见背景范围（多低于约 5 µg/L）。注意：常吃大型鱼类导致的甲基汞暴露主要看血汞或发汞，尿汞通常不明显升高。',
        mild_watch:
          '高于一般背景（5.0–19.99 µg/L）。可能与尿液浓缩、银汞合金补牙或轻微含汞物品接触有关，建议结合尿肌酐校正（µg/g Cr）及暴露史复核。',
        occupational_watch:
          '达到或接近常见职业接触生物限值参考口径（约 20 µg/L 或约 20 µg/g Cr）。须排查职业接触防护及含汞护肤品/偏方，结合尿肌酐校正复查并就医评估。',
        high_alert:
          '显著升高区间（≥ 50.0 µg/L）。须尽快排查并脱离职业或含汞产品暴露源，结合尿肌酐校正及肾功能、神经系统检查就医评估，切勿自行驱汞。',
      } as Record<UrineMercuryBand, string>,
      formulaSectionTitle: '换算系数口径与临床注意事项',
      caveats: [
        {
          title: '基于汞原子量（Hg ≈ 200.59 g/mol）的换算口径',
          desc: `按汞原子量 ${HG_ATOMIC_WEIGHT} g/mol 计算：1 µg/L = ${URINE_MERCURY_UG_DL_PER_UG_L} µg/dL = 1000/${HG_ATOMIC_WEIGHT} ≈ ${URINE_MERCURY_NMOL_PER_UG_L.toFixed(2)} nmol/L（常用约 4.99 nmol/L），1 µg/dL = ${URINE_MERCURY_UG_L_PER_UG_DL} µg/L ≈ ${URINE_MERCURY_NMOL_PER_UG_DL.toFixed(2)} nmol/L；反向 1 nmol/L = ${URINE_MERCURY_UG_L_PER_NMOL} µg/L = 0.020059 µg/dL。`,
        },
        {
          title: '尿汞看无机/元素汞 vs 甲基汞（鱼类）看血汞/发汞',
          desc: '尿汞主要反映无机汞与元素汞蒸气暴露（职业接触、含汞产品如违规美白产品或偏方、破损水银温度计等）；来自鱼类海产的甲基汞极少经尿排泄，评估鱼类暴露应看血汞或发汞。',
        },
        {
          title: '须结合尿肌酐校正评估 · 职业限值口径不同',
          desc: '随机尿 µg/L 易受饮水量导致的尿液稀释或浓缩影响，临床与职业卫生标准（如 µg/g 肌酐或 24 小时尿汞）常须结合同期尿肌酐校正评估，不可单看一次浓/稀尿液读数。',
        },
        {
          title: '升高须查职业与产品暴露源并就医 · 切勿自行驱汞',
          desc: '发现尿汞升高应排查职业环境与含汞日用品/偏方并及时就医，切勿自行服用驱汞螯合剂。参考区间因实验室与人群而异，仅供参考，不能替代医生判断。',
        },
      ],
      reportTitle: 'DevToolBox 尿汞单位换算报告',
      reportResultPrefix: '尿总汞换算结果（Hg）',
      reportBandPrefix: '常见参考分层定位',
      reportBasisLine: `换算系数口径：汞原子量 Hg ≈ ${HG_ATOMIC_WEIGHT} g/mol，1 µg/L = 0.1 µg/dL ≈ 4.99 nmol/L（精确值 1000/${HG_ATOMIC_WEIGHT}）`,
      reportDisclaimer:
        '免责声明：参考区间因实验室与人群而异。尿汞主要反映无机汞/元素汞暴露（如职业、含汞产品），甲基汞（鱼类）更宜看血汞/发汞；须结合尿肌酐校正评估。升高须查职业与产品暴露源并就医、切勿自行驱汞。仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的尿汞单位。',
        empty_value: '请输入尿汞数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '尿汞数值必须大于 0。',
        value_out_of_range: `请输入有效尿汞范围：${MIN_URINE_MERCURY_UG_L}–${MAX_URINE_MERCURY_UG_L} µg/L（${MIN_URINE_MERCURY_UG_DL}–${MAX_URINE_MERCURY_UG_DL} µg/dL，${MIN_URINE_MERCURY_NMOL_L}–${MAX_URINE_MERCURY_NMOL_L} nmol/L）。`,
      } as Record<UrineMercuryErrorCode, string>,
    }
  }, [language, unit])

  const handleUnitSwitch = (nextUnit: UrineMercuryUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertUrineMercury(parsed, unit, nextUnit)
      setValue(formatInputForUnit(converted, nextUnit))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: UrineMercuryPreset) => {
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
                {URINE_MERCURY_UNIT_OPTIONS.map(opt => (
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
                htmlFor="urine-mercury-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="urine-mercury-value-input"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {URINE_MERCURY_UNIT_OPTIONS.find(u => u.id === unit)?.label}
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
                  {URINE_MERCURY_REFERENCE_RANGES.map(row => {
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
