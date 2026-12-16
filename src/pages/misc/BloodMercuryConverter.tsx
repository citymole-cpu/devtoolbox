import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  BLOOD_MERCURY_ELEVATED_WATCH_MIN_UG_L,
  BLOOD_MERCURY_GENERAL_MAX_UG_L,
  BLOOD_MERCURY_HIGH_MIN_UG_L,
  BLOOD_MERCURY_NMOL_PER_UG_DL,
  BLOOD_MERCURY_NMOL_PER_UG_L,
  BLOOD_MERCURY_REFERENCE_RANGES,
  BLOOD_MERCURY_UG_DL_PER_UG_L,
  BLOOD_MERCURY_UG_L_PER_NMOL,
  BLOOD_MERCURY_UG_L_PER_UG_DL,
  HG_ATOMIC_WEIGHT,
  MAX_BLOOD_MERCURY_NMOL_L,
  MAX_BLOOD_MERCURY_UG_DL,
  MAX_BLOOD_MERCURY_UG_L,
  MIN_BLOOD_MERCURY_NMOL_L,
  MIN_BLOOD_MERCURY_UG_DL,
  MIN_BLOOD_MERCURY_UG_L,
  convertBloodMercury,
  parseAndCalculateBloodMercury,
  type BloodMercuryBand,
  type BloodMercuryErrorCode,
  type BloodMercuryUnit,
} from '../../lib/bloodMercuryConverter'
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

interface BloodMercuryPreset {
  id:
    | 'typical_2_0ug_l'
    | 'boundary_5_0ug_l'
    | 'fish_0_8ug_dl'
    | 'elevated_10_0ug_l'
    | 'high_99_71nmol'
    | 'high_35ug_l'
  unit: BloodMercuryUnit
  value: string
}

const PRESETS: readonly BloodMercuryPreset[] = [
  { id: 'typical_2_0ug_l', unit: 'ug_l', value: '2.0' },
  { id: 'boundary_5_0ug_l', unit: 'ug_l', value: '5.0' },
  { id: 'fish_0_8ug_dl', unit: 'ug_dl', value: '0.8' },
  { id: 'elevated_10_0ug_l', unit: 'ug_l', value: '10.0' },
  { id: 'high_99_71nmol', unit: 'nmol_l', value: '99.71' },
  { id: 'high_35ug_l', unit: 'ug_l', value: '35' },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<BloodMercuryBand, string> = {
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
  band: BloodMercuryBand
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
    min: MIN_BLOOD_MERCURY_UG_L,
    max: BLOOD_MERCURY_GENERAL_MAX_UG_L,
    startPct: 0,
    widthPct: 26,
    color: 'bg-emerald-500',
    title: '< 5.00 µg/L',
  },
  {
    band: 'mild_elevated',
    min: BLOOD_MERCURY_GENERAL_MAX_UG_L,
    max: BLOOD_MERCURY_ELEVATED_WATCH_MIN_UG_L,
    startPct: 26,
    widthPct: 24,
    color: 'bg-amber-400',
    title: '5.00 – 9.99 µg/L',
  },
  {
    band: 'elevated_watch',
    min: BLOOD_MERCURY_ELEVATED_WATCH_MIN_UG_L,
    max: BLOOD_MERCURY_HIGH_MIN_UG_L,
    startPct: 50,
    widthPct: 26,
    color: 'bg-orange-500',
    title: '10.00 – 19.99 µg/L',
  },
  {
    band: 'high_alert',
    min: BLOOD_MERCURY_HIGH_MIN_UG_L,
    max: SPECTRUM_MAX_DISPLAY_UG_L,
    startPct: 76,
    widthPct: 24,
    color: 'bg-red-600',
    title: '≥ 20.00 µg/L',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '0.05' },
  { pct: 26, label: '5.0' },
  { pct: 50, label: '10.0' },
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

const BLOOD_MERCURY_UNIT_OPTIONS: readonly {
  id: BloodMercuryUnit
  label: string
}[] = [
  { id: 'ug_l', label: 'µg/L' },
  { id: 'ug_dl', label: 'µg/dL' },
  { id: 'nmol_l', label: 'nmol/L' },
]

function formatInputForUnit(val: number, unit: BloodMercuryUnit): string {
  if (unit === 'ug_l') return val.toFixed(2)
  if (unit === 'ug_dl') return val.toFixed(3)
  return val.toFixed(2)
}

export default function BloodMercuryConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<BloodMercuryUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateBloodMercury({ value, unit }),
    [value, unit]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Cannot Replace Medical Judgment · Investigate Exposure & Never Self-Chelate',
        disclaimerBody:
          'Reference intervals vary by laboratory and population (the general population is typically below ~5 µg/L, frequent consumers of large predatory fish measure higher, and occupational exposure limits follow separate criteria). Methylmercury mainly comes from fish and seafood, with the nervous system and developing fetus being most sensitive, while inorganic mercury is more commonly seen in occupational exposure. If elevated, identify exposure sources and consult a physician—do NOT attempt unsupervised mercury chelation.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          typical_2_0ug_l: '2.0 µg/L (General Ref)',
          boundary_5_0ug_l: '5.0 µg/L (24.93 nmol/L)',
          fish_0_8ug_dl: '0.8 µg/dL (8.0 µg/L)',
          elevated_10_0ug_l: '10.0 µg/L (Elevated)',
          high_99_71nmol: '99.71 nmol/L (20 µg/L)',
          high_35ug_l: '35 µg/L (High)',
        } as Record<BloodMercuryPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle:
          'Whole Blood Total Mercury Converter (µg/L ↔ µg/dL ↔ nmol/L)',
        unitLabel: 'Whole Blood Mercury Input Unit',
        inputLabel: 'Whole Blood Total Mercury (Hg) Value',
        inputHint:
          unit === 'ug_l'
            ? `Valid range: ${MIN_BLOOD_MERCURY_UG_L}–${MAX_BLOOD_MERCURY_UG_L} µg/L · 1 µg/L = ${BLOOD_MERCURY_UG_DL_PER_UG_L} µg/dL ≈ ${BLOOD_MERCURY_NMOL_PER_UG_L.toFixed(2)} nmol/L`
            : unit === 'ug_dl'
              ? `Valid range: ${MIN_BLOOD_MERCURY_UG_DL}–${MAX_BLOOD_MERCURY_UG_DL} µg/dL · 1 µg/dL = ${BLOOD_MERCURY_UG_L_PER_UG_DL} µg/L ≈ ${BLOOD_MERCURY_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
              : `Valid range: ${MIN_BLOOD_MERCURY_NMOL_L}–${MAX_BLOOD_MERCURY_NMOL_L} nmol/L · 1 nmol/L = ${BLOOD_MERCURY_UG_L_PER_NMOL} µg/L`,
        resultsTitle: 'Converted Values & Common Reference Tier',
        factorLabels: {
          ug_l: `nmol/L × ${BLOOD_MERCURY_UG_L_PER_NMOL}`,
          ug_dl: `µg/L × ${BLOOD_MERCURY_UG_DL_PER_UG_L}`,
          nmol_l: `1 µg/L ≈ ${BLOOD_MERCURY_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
        },
        spectrumTitle: 'Whole Blood Mercury Reference Scale (µg/L, piecewise)',
        criticalWarningTitle:
          'Elevated Blood Mercury Alert — Check Exposure Sources, See a Doctor & Never Self-Chelate',
        criticalWarningBody:
          'Whole blood total mercury ≥ 10.0 µg/L (and especially ≥ 20.0 µg/L / ≥ 99.71 nmol/L) warrants prompt investigation of exposure sources—frequent intake of large predatory fish (methylmercury) or workplace/product exposure (inorganic/elemental mercury)—and timely medical evaluation, especially for pregnant women and children. Do NOT take unsupervised chelating agents.',
        clinicalNoteTitle:
          'Methylmercury (Fish · Neuro/Fetal Sensitivity) vs. Inorganic Mercury (Occupational)',
        clinicalNoteBody:
          'Whole blood total mercury captures both organic methylmercury (predominantly from large predatory fish; the nervous system and fetus are most sensitive) and inorganic/elemental mercury (more common in occupational exposure, e.g., smelting, chlor-alkali, dental/industrial settings, or contaminated products). Reference intervals differ by lab, diet, pregnancy status, and occupational rules—cannot replace medical judgment.',
        bands: {
          general_typical: 'Typical General Range (< 5.0 µg/L)',
          mild_elevated: 'Mild Elevation / High Fish Intake (5.0–9.99 µg/L)',
          elevated_watch: 'Marked Elevation / Exposure Review (10.0–19.99 µg/L)',
          high_alert: 'High Elevation (≥ 20.0 µg/L)',
        } as Record<BloodMercuryBand, string>,
        refSectionTitle:
          'Whole Blood Mercury Reference Prompts & Table (Varies by Lab & Population)',
        refSectionSubtitle:
          'In general populations without high seafood or occupational exposure, blood mercury is typically below ~5 µg/L (~24.93 nmol/L). Frequent eaters of large predatory fish often measure higher, and occupational exposure limits apply separate criteria. Reference intervals vary by laboratory and population—for reference only and cannot replace medical judgment.',
        tableTitle: 'Whole Blood Total Mercury (Hg) Reference Tier Table',
        colCategory: 'Reference Tier',
        colUgL: 'µg/L',
        colUgDl: 'µg/dL',
        colNmol: 'nmol/L',
        colNote: 'Clinical Context (Reference Only)',
        rowLabels: {
          general_typical: 'General Typical',
          mild_elevated: 'Mild / Large-Fish Intake',
          elevated_watch: 'Marked / Exposure Review',
          high_alert: 'High Elevation',
        } as Record<BloodMercuryBand, string>,
        rowNotes: {
          general_typical:
            'Common background range for most general populations (< ~5 µg/L). Still choose low-mercury fish during pregnancy and avoid unnecessary mercury exposure.',
          mild_elevated:
            'Above typical background (5.0–9.99 µg/L); frequently observed in people who regularly eat large predatory fish (tuna, swordfish, king mackerel). Pregnant/breastfeeding women and children should review dietary sources with a clinician.',
          elevated_watch:
            'Noticeably elevated (10.0–19.99 µg/L). Investigate dietary methylmercury and potential occupational or unregulated product exposure, and seek medical assessment (occupational thresholds differ by jurisdiction).',
          high_alert:
            'Significantly elevated (≥ 20.0 µg/L). Promptly identify and stop exposure sources and consult a physician for clinical evaluation. Do NOT self-chelate.',
        } as Record<BloodMercuryBand, string>,
        formulaSectionTitle: 'Conversion Basis & Key Clinical Caveats',
        caveats: [
          {
            title: 'Atomic-Weight Conversion Basis (Hg ≈ 200.59 g/mol)',
            desc: `Calculated from mercury atomic weight (${HG_ATOMIC_WEIGHT} g/mol): 1 µg/L = ${BLOOD_MERCURY_UG_DL_PER_UG_L} µg/dL = 1000/${HG_ATOMIC_WEIGHT} ≈ ${BLOOD_MERCURY_NMOL_PER_UG_L.toFixed(2)} nmol/L (≈ 4.99 nmol/L); 1 µg/dL = ${BLOOD_MERCURY_UG_L_PER_UG_DL} µg/L ≈ ${BLOOD_MERCURY_NMOL_PER_UG_DL.toFixed(2)} nmol/L; conversely 1 nmol/L = ${BLOOD_MERCURY_UG_L_PER_NMOL} µg/L = 0.020059 µg/dL.`,
          },
          {
            title: 'General Population vs. Large-Fish Consumers & Occupational Limits',
            desc: 'General populations typically measure below ~5 µg/L, while frequent consumption of large predatory fish yields higher levels. Occupational exposure monitoring uses separate regulatory criteria (and often pairs blood with urine mercury).',
          },
          {
            title: 'Methylmercury (Fish · Neuro/Fetal) vs. Inorganic Hg (Occupation)',
            desc: 'Methylmercury comes primarily from fish and crosses the blood-brain and placental barriers—making the nervous system and fetus most sensitive. Inorganic mercury is more typical of occupational or contaminated-product exposure.',
          },
          {
            title: 'Check Exposure Sources, See a Doctor & Never Self-Chelate',
            desc: 'If elevated, trace dietary, environmental, or workplace exposure sources and consult a physician. Never self-administer chelating drugs. Reference intervals vary by laboratory and population; cannot replace medical judgment.',
          },
        ],
        reportTitle: 'DevToolBox Whole Blood Mercury Conversion Report',
        reportResultPrefix: 'Converted Whole Blood Total Mercury (Hg)',
        reportBandPrefix: 'Common Reference Tier',
        reportBasisLine: `Conversion Basis: Hg = ${HG_ATOMIC_WEIGHT} g/mol, 1 µg/L = 0.1 µg/dL ≈ 4.99 nmol/L (exact 1000/${HG_ATOMIC_WEIGHT})`,
        reportDisclaimer:
          'Disclaimer: Reference intervals vary by lab and population (general population typically < ~5 µg/L; frequent large-fish consumers higher; occupational limits differ). Methylmercury mainly comes from fish with the nervous system and fetus most sensitive; inorganic mercury is more common in occupational exposure. If elevated, check exposure sources and see a doctor—do NOT self-chelate. For reference only, cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported blood mercury unit.',
          empty_value: 'Please enter a blood mercury value.',
          invalid_value: 'Please enter a valid numeric blood mercury value.',
          non_positive_value: 'Blood mercury value must be greater than 0.',
          value_out_of_range: `Blood mercury must be between ${MIN_BLOOD_MERCURY_UG_L}–${MAX_BLOOD_MERCURY_UG_L} µg/L (${MIN_BLOOD_MERCURY_UG_DL}–${MAX_BLOOD_MERCURY_UG_DL} µg/dL, ${MIN_BLOOD_MERCURY_NMOL_L}–${MAX_BLOOD_MERCURY_NMOL_L} nmol/L).`,
        } as Record<BloodMercuryErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の判断に代わるものではありません・曝露源の確認と受診を・自己キレート排泄厳禁',
        disclaimerBody:
          '基準範囲は検査機関や集団により異なります（一般集団の血中総水銀は約 5 µg/L 未満が多く、大型魚を頻繁に食べる方ではより高値となり、職業曝露管理基準は別口径です）。メチル水銀は主に魚介類由来で神経系や胎児が最も感受性が高く、無機水銀は職業曝露で多くみられます。高値の場合は曝露源を調査して医師を受診し、自己判断のキレート・排泄治療は絶対に行わないでください。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          typical_2_0ug_l: '2.0 µg/L（一般目安）',
          boundary_5_0ug_l: '5.0 µg/L（24.93 nmol/L）',
          fish_0_8ug_dl: '0.8 µg/dL（8.0 µg/L）',
          elevated_10_0ug_l: '10.0 µg/L（注意境界）',
          high_99_71nmol: '99.71 nmol/L（20 µg/L）',
          high_35ug_l: '35 µg/L（著明高値）',
        } as Record<BloodMercuryPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle: '全血総水銀（Hg）単位換算（µg/L ↔ µg/dL ↔ nmol/L）',
        unitLabel: '全血水銀 入力単位',
        inputLabel: '全血総水銀（Hg）実測値',
        inputHint:
          unit === 'ug_l'
            ? `有効範囲: ${MIN_BLOOD_MERCURY_UG_L}–${MAX_BLOOD_MERCURY_UG_L} µg/L · 1 µg/L = ${BLOOD_MERCURY_UG_DL_PER_UG_L} µg/dL ≈ ${BLOOD_MERCURY_NMOL_PER_UG_L.toFixed(2)} nmol/L`
            : unit === 'ug_dl'
              ? `有効範囲: ${MIN_BLOOD_MERCURY_UG_DL}–${MAX_BLOOD_MERCURY_UG_DL} µg/dL · 1 µg/dL = ${BLOOD_MERCURY_UG_L_PER_UG_DL} µg/L ≈ ${BLOOD_MERCURY_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
              : `有効範囲: ${MIN_BLOOD_MERCURY_NMOL_L}–${MAX_BLOOD_MERCURY_NMOL_L} nmol/L · 1 nmol/L = ${BLOOD_MERCURY_UG_L_PER_NMOL} µg/L`,
        resultsTitle: '換算結果と一般参考区分',
        factorLabels: {
          ug_l: `nmol/L × ${BLOOD_MERCURY_UG_L_PER_NMOL}`,
          ug_dl: `µg/L × ${BLOOD_MERCURY_UG_DL_PER_UG_L}`,
          nmol_l: `1 µg/L ≈ ${BLOOD_MERCURY_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
        },
        spectrumTitle: '全血水銀 参考スケール (µg/L・区間分割)',
        criticalWarningTitle:
          '血中水銀上昇への注意 — 曝露源の特定と受診・自己キレート治療厳禁',
        criticalWarningBody:
          '全血総水銀が 10.0 µg/L 以上（特に 20.0 µg/L 以上 / 99.71 nmol/L 以上）の場合は、大型回遊魚の頻回摂取（メチル水銀）や作業環境・製品曝露（無機・金属水銀）などの曝露源を速やかに調べ、特に妊婦・小児では早めに医師の評価を受けてください。自己判断でのキレート剤服用は厳禁です。',
        clinicalNoteTitle:
          'メチル水銀（魚類・神経系と胎児が高感受性）vs 無機水銀（職業曝露）',
        clinicalNoteBody:
          '全血総水銀は主に魚類由来の有機水銀（メチル水銀：神経系や胎児が最も影響を受けやすい）と、職業現場や一部製品でみられる無機・金属水銀の双方を反映します。基準範囲は検査機関・食習慣・妊娠状況・職業管理基準により異なり、医師の判断に代わるものではありません。',
        bands: {
          general_typical: '一般集団の目安範囲（< 5.0 µg/L）',
          mild_elevated: '軽度上昇・大型魚多食域（5.0–9.99 µg/L）',
          elevated_watch: '明らかな上昇・曝露確認域（10.0–19.99 µg/L）',
          high_alert: '著明高値域（≥ 20.0 µg/L）',
        } as Record<BloodMercuryBand, string>,
        refSectionTitle:
          '全血水銀の一般参考区分と対照表（検査機関・集団により異なる）',
        refSectionSubtitle:
          '一般集団の血中水銀は約 5 µg/L（約 24.93 nmol/L）未満が多く、大型魚を頻繁に食べる方ではより高値になりやすく、職業曝露限度は別口径の基準が用いられます。基準範囲は検査機関や集団によって異なるため参考用であり、医師の判断に代わるものではありません。',
        tableTitle: '全血総水銀（Hg）参考区分対照表',
        colCategory: '参考区分',
        colUgL: 'µg/L',
        colUgDl: 'µg/dL',
        colNmol: 'nmol/L',
        colNote: '補足説明（参考用）',
        rowLabels: {
          general_typical: '一般目安範囲',
          mild_elevated: '軽度上昇 / 大型魚多食',
          elevated_watch: '明らかな上昇域',
          high_alert: '著明高値域',
        } as Record<BloodMercuryBand, string>,
        rowNotes: {
          general_typical:
            '一般集団でよくみられる背景水準（約 5 µg/L 未満）。妊娠中・授乳中は水銀含有量の低い魚種選択が推奨されます。',
          mild_elevated:
            '一般背景を上回る区分（5.0–9.99 µg/L）。マグロ・メカジキなど大型魚を頻繁に摂取する方でみられやすく、妊婦・小児は食事内容の確認と相談が推奨されます。',
          elevated_watch:
            '明らかな上昇域（10.0–19.99 µg/L）。大型魚由来のメチル水銀や職業・製品曝露の有無を調べ、医師へ相談してください（職業基準は規格により異なります）。',
          high_alert:
            '著明高値域（≥ 20.0 µg/L）。早急に曝露源を特定して遮断し、医師の評価を受けてください。自己判断のキレート・排泄治療は厳禁です。',
        } as Record<BloodMercuryBand, string>,
        formulaSectionTitle: '換算係数口径と臨床上の注意点',
        caveats: [
          {
            title: '水銀原子量（Hg ≈ 200.59 g/mol）に基づく換算口径',
            desc: `水銀原子量 ${HG_ATOMIC_WEIGHT} g/mol より、1 µg/L = ${BLOOD_MERCURY_UG_DL_PER_UG_L} µg/dL = 1000/${HG_ATOMIC_WEIGHT} ≈ ${BLOOD_MERCURY_NMOL_PER_UG_L.toFixed(2)} nmol/L（≈ 4.99 nmol/L）、1 µg/dL = ${BLOOD_MERCURY_UG_L_PER_UG_DL} µg/L ≈ ${BLOOD_MERCURY_NMOL_PER_UG_DL.toFixed(2)} nmol/L、逆に 1 nmol/L = ${BLOOD_MERCURY_UG_L_PER_NMOL} µg/L = 0.020059 µg/dL です。`,
          },
          {
            title: '一般集団 vs 大型魚多食者・職業曝露基準の口径差',
            desc: '一般集団は約 5 µg/L 未満が多く、大型捕食魚を多く食べる人では高くなります。職業曝露管理基準は別口径で運用され、尿中水銀と併せて評価されることもあります。',
          },
          {
            title: 'メチル水銀（魚類・神経/胎児感受性）vs 無機水銀（職業曝露）',
            desc: 'メチル水銀は主に魚介類に由来し脳や胎盤を通過しやすく、神経系と胎児が最も敏感です。無機水銀は主に職業曝露や一部製品曝露に関連します。',
          },
          {
            title: '曝露源調査と受診・自己キレート禁止・検査機関差',
            desc: '上昇時は食事・環境・職業上の曝露源を確認して受診し、自己判断のキレート排泄は行わないでください。基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません。',
          },
        ],
        reportTitle: 'DevToolBox 全血水銀単位換算レポート',
        reportResultPrefix: '換算結果（全血総水銀 Hg）',
        reportBandPrefix: '一般参考区分',
        reportBasisLine: `換算係数口径: Hg = ${HG_ATOMIC_WEIGHT} g/mol、1 µg/L = 0.1 µg/dL ≈ 4.99 nmol/L（厳密値 1000/${HG_ATOMIC_WEIGHT}）`,
        reportDisclaimer:
          '免責事項: 基準範囲は検査機関と集団（一般集団は約 5 µg/L 未満が多く大型魚多食者は高値、職業基準は別口径）により異なります。メチル水銀は主に魚類由来で神経系と胎児が最も敏感、無機水銀は職業曝露で多くみられます。上昇時は曝露源を調べ受診し自己キレート排泄は行わないでください。参考用であり医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応の血中水銀単位です。',
          empty_value: '血中水銀の値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_BLOOD_MERCURY_UG_L}–${MAX_BLOOD_MERCURY_UG_L} µg/L（${MIN_BLOOD_MERCURY_UG_DL}–${MAX_BLOOD_MERCURY_UG_DL} µg/dL、${MIN_BLOOD_MERCURY_NMOL_L}–${MAX_BLOOD_MERCURY_NMOL_L} nmol/L）です。`,
        } as Record<BloodMercuryErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 升高须查暴露源并就医 · 切勿自行驱汞',
      disclaimerBody:
        '参考区间因实验室与人群而异（一般人群血汞多低于约 5 µg/L，常吃大型鱼类者通常更高，而职业接触限值口径不同）。甲基汞主要来自鱼类与海产品，神经系统与胎儿最为敏感；无机汞多见于职业暴露或含汞制品接触。若数值升高，须排查暴露源并及时就医，切勿自行服用驱汞/螯合药物或偏方。',
      presetsLabel: '快捷预设',
      presetNames: {
        typical_2_0ug_l: '2.0 µg/L（一般常见）',
        boundary_5_0ug_l: '5.0 µg/L（24.93 nmol/L）',
        fish_0_8ug_dl: '0.8 µg/dL（8.0 µg/L）',
        elevated_10_0ug_l: '10.0 µg/L（明显升高边界）',
        high_99_71nmol: '99.71 nmol/L（20 µg/L）',
        high_35ug_l: '35 µg/L（显著升高）',
      } as Record<BloodMercuryPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '全血总汞三单位双向换算（µg/L ↔ µg/dL ↔ nmol/L）',
      unitLabel: '全血汞输入单位',
      inputLabel: '全血总汞（Hg）实测值',
      inputHint:
        unit === 'ug_l'
          ? `有效范围：${MIN_BLOOD_MERCURY_UG_L}–${MAX_BLOOD_MERCURY_UG_L} µg/L · 1 µg/L = ${BLOOD_MERCURY_UG_DL_PER_UG_L} µg/dL ≈ ${BLOOD_MERCURY_NMOL_PER_UG_L.toFixed(2)} nmol/L`
          : unit === 'ug_dl'
            ? `有效范围：${MIN_BLOOD_MERCURY_UG_DL}–${MAX_BLOOD_MERCURY_UG_DL} µg/dL · 1 µg/dL = ${BLOOD_MERCURY_UG_L_PER_UG_DL} µg/L ≈ ${BLOOD_MERCURY_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
            : `有效范围：${MIN_BLOOD_MERCURY_NMOL_L}–${MAX_BLOOD_MERCURY_NMOL_L} nmol/L · 1 nmol/L = ${BLOOD_MERCURY_UG_L_PER_NMOL} µg/L`,
      resultsTitle: '换算结果与常见参考区间定位',
      factorLabels: {
        ug_l: `nmol/L × ${BLOOD_MERCURY_UG_L_PER_NMOL}`,
        ug_dl: `µg/L × ${BLOOD_MERCURY_UG_DL_PER_UG_L}`,
        nmol_l: `1 µg/L ≈ ${BLOOD_MERCURY_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
      },
      spectrumTitle: '全血汞参考刻度 (µg/L·分段刻度)',
      criticalWarningTitle:
        '血汞明显 / 显著升高提示 — 请排查暴露源并就医、切勿自行驱汞',
      criticalWarningBody:
        '全血总汞达到 ≥ 10.0 µg/L（尤其 ≥ 20.0 µg/L 或 ≥ 99.71 nmol/L）须高度重视，请尽快排查暴露源——包括频繁食用大型捕食性鱼类（甲基汞）或涉汞作业、含汞化妆品/偏方等接触（无机汞）——并及时就医评估（孕期与儿童尤需关注）。严禁自行购买使用螯合驱汞药物。',
      clinicalNoteTitle:
        '甲基汞（来自鱼类 · 神经系统与胎儿最敏感）vs 无机汞（多见于职业暴露）',
      clinicalNoteBody:
        '全血总汞同时反映有机甲基汞（主要来自鱼类，易透过血脑屏障与胎盘，神经系统与胎儿最敏感）和无机/元素汞（多见于职业暴露或含汞用品接触）。不同实验室、饮食习惯、妊娠状态与职业卫生标准的参考区间存在差异，结果仅供参考，不能替代医生判断。',
      bands: {
        general_typical: '一般人群常见范围（< 5.0 µg/L）',
        mild_elevated: '轻度升高 / 常吃大型鱼类常见区（5.0–9.99 µg/L）',
        elevated_watch: '明显升高 / 重点排查暴露区（10.0–19.99 µg/L）',
        high_alert: '显著升高区间（≥ 20.0 µg/L）',
      } as Record<BloodMercuryBand, string>,
      refSectionTitle:
        '全血汞常见参考区间提示与对照表（因实验室与人群而异）',
      refSectionSubtitle:
        '一般人群血汞多低于约 5 µg/L（约 24.93 nmol/L），常吃大型鱼类者通常更高，而职业接触限值采用独立评价口径。下表仅为常见参考分层，不同实验室、人群与职业标准差异较大，仅供参考，不能替代医生判断。',
      tableTitle: '全血总汞（Hg）常见参考分层对照表',
      colCategory: '参考分层',
      colUgL: 'µg/L',
      colUgDl: 'µg/dL',
      colNmol: 'nmol/L',
      colNote: '临床与生活提示（仅供参考）',
      rowLabels: {
        general_typical: '一般常见范围',
        mild_elevated: '轻度升高 / 大型鱼类',
        elevated_watch: '明显升高排查区',
        high_alert: '显著升高区间',
      } as Record<BloodMercuryBand, string>,
      rowNotes: {
        general_typical:
          '一般人群常见背景水平（多低于约 5 µg/L）。备孕、孕期及哺乳期仍建议优先选择低汞鱼类，减少不必要汞接触。',
        mild_elevated:
          '高于一般人群背景（5.0–9.99 µg/L）；常吃金枪鱼、剑鱼等大型肉食鱼类者较常见，孕妇、哺乳期女性及儿童建议咨询医生调整膳食结构。',
        elevated_watch:
          '明显升高区间（10.0–19.99 µg/L），建议系统排查大型鱼类摄入及潜在职业、含汞护肤品/偏方暴露并就医复查（职业接触限值口径不同，按相应标准执行）。',
        high_alert:
          '显著升高区间（≥ 20.0 µg/L）。须尽快排查并脱离暴露源，及时就医评估神经系统、肾脏等相关指标，切勿自行驱汞。',
      } as Record<BloodMercuryBand, string>,
      formulaSectionTitle: '换算系数口径与临床注意事项',
      caveats: [
        {
          title: '基于汞原子量（Hg ≈ 200.59 g/mol）的换算口径',
          desc: `按汞原子量 ${HG_ATOMIC_WEIGHT} g/mol 计算：1 µg/L = ${BLOOD_MERCURY_UG_DL_PER_UG_L} µg/dL = 1000/${HG_ATOMIC_WEIGHT} ≈ ${BLOOD_MERCURY_NMOL_PER_UG_L.toFixed(2)} nmol/L（常用约 4.99 nmol/L），1 µg/dL = ${BLOOD_MERCURY_UG_L_PER_UG_DL} µg/L ≈ ${BLOOD_MERCURY_NMOL_PER_UG_DL.toFixed(2)} nmol/L；反向 1 nmol/L = ${BLOOD_MERCURY_UG_L_PER_NMOL} µg/L = 0.020059 µg/dL。`,
        },
        {
          title: '一般人群 vs 常吃大型鱼类者 · 职业接触限值口径不同',
          desc: '一般人群血汞多低于约 5 µg/L，常吃大型鱼类者往往更高；涉汞岗位适用专门的职业健康监护限值（常需结合尿汞综合评估），与普通人群参考区间口径不同。',
        },
        {
          title: '甲基汞来自鱼类（神经与胎儿最敏感）vs 无机汞（职业暴露）',
          desc: '甲基汞主要来自鱼类与海产，神经系统与发育中胎儿对甲基汞最为敏感；无机汞更多见于职业暴露或含汞制品接触。升高须进一步区分形态与暴露来源。',
        },
        {
          title: '升高须查暴露源并就医 · 切勿自行驱汞 · 因机构而异',
          desc: '发现血汞升高应排查鱼类饮食、职业暴露与含汞用品并及时就医，切勿自行使用驱汞螯合剂。参考区间因实验室与人群而异，仅供参考，不能替代医生判断。',
        },
      ],
      reportTitle: 'DevToolBox 全血汞单位换算报告',
      reportResultPrefix: '全血总汞换算结果（Hg）',
      reportBandPrefix: '常见参考分层定位',
      reportBasisLine: `换算系数口径：汞原子量 Hg ≈ ${HG_ATOMIC_WEIGHT} g/mol，1 µg/L = 0.1 µg/dL ≈ 4.99 nmol/L（精确值 1000/${HG_ATOMIC_WEIGHT}）`,
      reportDisclaimer:
        '免责声明：参考区间因实验室与人群而异（一般人群多低于约 5 µg/L、常吃大型鱼类者更高，职业接触限值口径不同）。甲基汞主要来自鱼类、神经系统与胎儿最敏感，无机汞多见于职业暴露；升高须查暴露源并就医、不要自行驱汞。仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的血汞单位。',
        empty_value: '请输入全血汞数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '全血汞数值必须大于 0。',
        value_out_of_range: `请输入有效全血汞范围：${MIN_BLOOD_MERCURY_UG_L}–${MAX_BLOOD_MERCURY_UG_L} µg/L（${MIN_BLOOD_MERCURY_UG_DL}–${MAX_BLOOD_MERCURY_UG_DL} µg/dL，${MIN_BLOOD_MERCURY_NMOL_L}–${MAX_BLOOD_MERCURY_NMOL_L} nmol/L）。`,
      } as Record<BloodMercuryErrorCode, string>,
    }
  }, [language, unit])

  const handleUnitSwitch = (nextUnit: BloodMercuryUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertBloodMercury(parsed, unit, nextUnit)
      setValue(formatInputForUnit(converted, nextUnit))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: BloodMercuryPreset) => {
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
                {BLOOD_MERCURY_UNIT_OPTIONS.map(opt => (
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
                htmlFor="blood-mercury-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="blood-mercury-value-input"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {BLOOD_MERCURY_UNIT_OPTIONS.find(u => u.id === unit)?.label}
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
                    <th className="py-2 pr-3 font-medium">{ui.colUgDl}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colNmol}</th>
                    <th className="py-2 font-medium">{ui.colNote}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                  {BLOOD_MERCURY_REFERENCE_RANGES.map(row => {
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
