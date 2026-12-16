import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  AS_ATOMIC_WEIGHT,
  MAX_URINE_ARSENIC_UG_DL,
  MAX_URINE_ARSENIC_UG_L,
  MAX_URINE_ARSENIC_UMOL_L,
  MIN_URINE_ARSENIC_UG_DL,
  MIN_URINE_ARSENIC_UG_L,
  MIN_URINE_ARSENIC_UMOL_L,
  URINE_ARSENIC_GENERAL_MAX_UG_L,
  URINE_ARSENIC_HIGH_MIN_UG_L,
  URINE_ARSENIC_OCCUPATIONAL_BEI_UG_L,
  URINE_ARSENIC_REFERENCE_RANGES,
  URINE_ARSENIC_UG_DL_PER_UG_L,
  URINE_ARSENIC_UG_L_PER_UMOL,
  URINE_ARSENIC_UMOL_PER_UG_L,
  convertUrineArsenic,
  parseAndCalculateUrineArsenic,
  type UrineArsenicBand,
  type UrineArsenicErrorCode,
  type UrineArsenicUnit,
} from '../../lib/urineArsenicConverter'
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

interface UrineArsenicPreset {
  id:
    | 'healthy_5ug_l'
    | 'boundary_10ug_l'
    | 'seafood_25ug_l'
    | 'bei_3_5ug_dl'
    | 'high_1_3348umol'
    | 'high_200ug_l'
  unit: UrineArsenicUnit
  value: string
}

const PRESETS: readonly UrineArsenicPreset[] = [
  { id: 'healthy_5ug_l', unit: 'ug_l', value: '5.0' },
  { id: 'boundary_10ug_l', unit: 'ug_l', value: '10.0' },
  { id: 'seafood_25ug_l', unit: 'ug_l', value: '25.0' },
  { id: 'bei_3_5ug_dl', unit: 'ug_dl', value: '3.5' },
  { id: 'high_1_3348umol', unit: 'umol_l', value: '1.3348' },
  { id: 'high_200ug_l', unit: 'ug_l', value: '200' },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<UrineArsenicBand, string> = {
  general_typical:
    'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800',
  mild_seafood_watch:
    'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800',
  occupational_watch:
    'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/40 dark:text-orange-300 dark:border-orange-800',
  high_alert:
    'bg-red-100 text-red-900 border-red-300 dark:bg-red-950/60 dark:text-red-200 dark:border-red-800',
}

interface SpectrumSegment {
  band: UrineArsenicBand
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
    min: MIN_URINE_ARSENIC_UG_L,
    max: URINE_ARSENIC_GENERAL_MAX_UG_L,
    startPct: 0,
    widthPct: 24,
    color: 'bg-emerald-500',
    title: '< 10.00 µg/L',
  },
  {
    band: 'mild_seafood_watch',
    min: URINE_ARSENIC_GENERAL_MAX_UG_L,
    max: URINE_ARSENIC_OCCUPATIONAL_BEI_UG_L,
    startPct: 24,
    widthPct: 26,
    color: 'bg-amber-400',
    title: '10.00 – 34.99 µg/L',
  },
  {
    band: 'occupational_watch',
    min: URINE_ARSENIC_OCCUPATIONAL_BEI_UG_L,
    max: URINE_ARSENIC_HIGH_MIN_UG_L,
    startPct: 50,
    widthPct: 26,
    color: 'bg-orange-500',
    title: '35.00 – 99.99 µg/L',
  },
  {
    band: 'high_alert',
    min: URINE_ARSENIC_HIGH_MIN_UG_L,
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
  { pct: 50, label: '35' },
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

const URINE_ARSENIC_UNIT_OPTIONS: readonly {
  id: UrineArsenicUnit
  label: string
}[] = [
  { id: 'ug_l', label: 'µg/L' },
  { id: 'ug_dl', label: 'µg/dL' },
  { id: 'umol_l', label: 'µmol/L' },
]

function formatInputForUnit(val: number, unit: UrineArsenicUnit): string {
  if (unit === 'umol_l') return val.toFixed(4)
  if (unit === 'ug_dl') return val.toFixed(3)
  return val.toFixed(2)
}

export default function UrineArsenicConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<UrineArsenicUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateUrineArsenic({ value, unit }),
    [value, unit]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Cannot Replace Medical Judgment · Speciate Inorganic Arsenic & Never Self-Chelate',
        disclaimerBody:
          'Reference intervals vary by laboratory, speciation method, and population. Total urinary arsenic is heavily affected by seafood—arsenobetaine in fish and shellfish is virtually nontoxic yet can sharply elevate total arsenic. Evaluation must distinguish inorganic arsenic species (and methylated metabolites) with creatinine correction and exposure history. If elevated, investigate drinking water or occupational exposure and consult a physician—do NOT self-administer chelation therapy.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          healthy_5ug_l: '5.0 µg/L (Baseline Ref)',
          boundary_10ug_l: '10.0 µg/L (0.1335 µmol/L)',
          seafood_25ug_l: '25.0 µg/L (Mild / Seafood)',
          bei_3_5ug_dl: '3.5 µg/dL (35 µg/L BEI)',
          high_1_3348umol: '1.3348 µmol/L (100 µg/L)',
          high_200ug_l: '200 µg/L (High Alert)',
        } as Record<UrineArsenicPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle:
          'Urinary Arsenic (As) Converter (µg/L ↔ µg/dL ↔ µmol/L)',
        unitLabel: 'Urinary Arsenic Input Unit',
        inputLabel: 'Urinary Arsenic (As) Measured Value',
        inputHint:
          unit === 'umol_l'
            ? `Valid range: ${MIN_URINE_ARSENIC_UMOL_L}–${MAX_URINE_ARSENIC_UMOL_L} µmol/L · 1 µmol/L = ${URINE_ARSENIC_UG_L_PER_UMOL} µg/L = ${(URINE_ARSENIC_UG_L_PER_UMOL * URINE_ARSENIC_UG_DL_PER_UG_L).toFixed(3)} µg/dL`
            : `Valid range: ${unit === 'ug_l' ? `${MIN_URINE_ARSENIC_UG_L}–${MAX_URINE_ARSENIC_UG_L} µg/L` : `${MIN_URINE_ARSENIC_UG_DL}–${MAX_URINE_ARSENIC_UG_DL} µg/dL`} · 1 µg/L = ${URINE_ARSENIC_UG_DL_PER_UG_L} µg/dL ≈ ${URINE_ARSENIC_UMOL_PER_UG_L.toFixed(4)} µmol/L`,
        resultsTitle: 'Converted Values & Common Reference Tier',
        factorLabels: {
          ug_l: `µmol/L × ${URINE_ARSENIC_UG_L_PER_UMOL}`,
          ug_dl: `1 µg/L = ${URINE_ARSENIC_UG_DL_PER_UG_L} µg/dL`,
          umol_l: `1 µg/L ≈ ${URINE_ARSENIC_UMOL_PER_UG_L.toFixed(4)} µmol/L`,
        },
        spectrumTitle: 'Urinary Arsenic Reference Scale (µg/L, piecewise)',
        criticalWarningTitle:
          'Elevated Urinary Arsenic — Speciate Inorganic As, Check Water/Occupational Exposure & See a Doctor (Never Self-Chelate)',
        criticalWarningBody:
          'Urinary arsenic ≥ 35.0 µg/L (especially ≥ 100.0 µg/L / ≥ 1.3348 µmol/L) requires reviewing recent seafood intake (arsenobetaine), performing arsenic speciation (inorganic As + MMA + DMA vs. arsenobetaine) with urine creatinine correction, and checking drinking water, herbal/folk remedies, and occupational exposure. Consult a physician promptly and NEVER attempt unsupervised chelation.',
        clinicalNoteTitle:
          'Seafood Arsenobetaine vs. Inorganic Arsenic · Creatinine Correction & Speciation',
        clinicalNoteBody:
          'Arsenobetaine found in fish, shrimp, and shellfish is virtually nontoxic and rapidly excreted unchanged in urine, yet dramatically raises total urinary arsenic. Clinical assessment requires distinguishing inorganic arsenic (and its methylated metabolites MMA/DMA) via speciation, applying urine creatinine correction for hydration variability, and reviewing water/occupational exposure history. Reference intervals vary by lab and population; cannot replace medical judgment.',
        bands: {
          general_typical: 'Unexposed Baseline (< 10.0 µg/L)',
          mild_seafood_watch: 'Mild / Possible Seafood Effect (10.0–34.99 µg/L)',
          occupational_watch: 'At/Above Inorganic As BEI (35.0–99.99 µg/L)',
          high_alert: 'Marked Elevation Alert (≥ 100.0 µg/L)',
        } as Record<UrineArsenicBand, string>,
        refSectionTitle:
          'Urinary Arsenic Reference Prompts & Table (Varies by Lab & Speciation)',
        refSectionSubtitle:
          'Unexposed individuals without recent seafood intake typically have urinary arsenic below ~10 µg/L (~0.1335 µmol/L). For occupational inorganic arsenic exposure, biological exposure indices (e.g., ACGIH BEI for inorganic arsenic plus methylated metabolites) commonly reference 35 µg/L. Total arsenic is strongly influenced by seafood; reference intervals vary by lab and population and cannot replace medical judgment.',
        tableTitle: 'Urinary Arsenic (As) Reference Tier Table',
        colCategory: 'Reference Tier',
        colUgL: 'µg/L',
        colUgDl: 'µg/dL',
        colUmol: 'µmol/L',
        colNote: 'Clinical & Exposure Context (Reference Only)',
        rowLabels: {
          general_typical: 'Unexposed Baseline',
          mild_seafood_watch: 'Mild / Seafood Watch',
          occupational_watch: 'Occupational BEI Tier',
          high_alert: 'Marked Elevation Alert',
        } as Record<UrineArsenicBand, string>,
        rowNotes: {
          general_typical:
            'Typical background in unexposed adults without recent seafood (< ~10 µg/L; some labs cite < 10–15 µg/L). Generally low concern without exposure symptoms.',
          mild_seafood_watch:
            'Mild elevation (10.0–34.99 µg/L), frequently seen after seafood consumption due to nontoxic arsenobetaine; remains below the common 35 µg/L inorganic As + methylated metabolites occupational BEI.',
          occupational_watch:
            'Reaches or exceeds common inorganic arsenic + methylated metabolites occupational biological limit (~35 µg/L). Needs arsenic speciation, urine creatinine correction, and water/workplace/diet exposure review with a clinician.',
          high_alert:
            'Markedly elevated (≥ 100.0 µg/L). While recent seafood can spike total As into the hundreds, non-seafood elevation demands urgent drinking-water/occupational investigation and medical care. Never self-chelate.',
        } as Record<UrineArsenicBand, string>,
        formulaSectionTitle: 'Conversion Basis & Key Clinical Caveats',
        caveats: [
          {
            title: 'Atomic-Weight Conversion Basis (As ≈ 74.92 g/mol)',
            desc: `Calculated from arsenic atomic weight (${AS_ATOMIC_WEIGHT} g/mol): 1 µg/L = 0.1 µg/dL = 1/${AS_ATOMIC_WEIGHT} ≈ ${URINE_ARSENIC_UMOL_PER_UG_L.toFixed(4)} µmol/L (commonly ≈ 0.0133 µmol/L); conversely 1 µmol/L = ${URINE_ARSENIC_UG_L_PER_UMOL} µg/L = ${(URINE_ARSENIC_UG_L_PER_UMOL * URINE_ARSENIC_UG_DL_PER_UG_L).toFixed(3)} µg/dL.`,
          },
          {
            title: 'Seafood Arsenobetaine Heavily Inflates Total Arsenic',
            desc: 'Arsenobetaine in marine fish, shrimp, crabs, and shellfish is essentially nontoxic yet markedly elevates total urinary arsenic for 24–72 hours after a meal—avoid seafood 2–3 days before testing when possible.',
          },
          {
            title: 'Speciate Inorganic As & Apply Creatinine Correction',
            desc: 'Spot urinary arsenic varies with hydration and must be interpreted alongside creatinine-corrected values (µg/g creatinine), arsenic speciation (inorganic As vs. organic arsenobetaine), and exposure history.',
          },
          {
            title: 'Check Water/Occupational Sources, See a Doctor & Never Self-Chelate',
            desc: 'If elevated without recent seafood, investigate well/drinking water and occupational exposure and seek medical evaluation—never self-chelate. Reference intervals vary by lab and population; cannot replace medical judgment.',
          },
        ],
        reportTitle: 'DevToolBox Urinary Arsenic Conversion Report',
        reportResultPrefix: 'Converted Urinary Arsenic (As)',
        reportBandPrefix: 'Common Reference Tier',
        reportBasisLine: `Conversion Basis: As = ${AS_ATOMIC_WEIGHT} g/mol, 1 µg/L = 0.1 µg/dL ≈ 0.0133 µmol/L (exact 1/${AS_ATOMIC_WEIGHT})`,
        reportDisclaimer:
          'Disclaimer: Reference intervals vary by lab, speciation method, and population. Seafood arsenobetaine is virtually nontoxic yet greatly elevates total urinary arsenic; evaluation requires inorganic arsenic speciation, creatinine correction, and exposure history. If elevated, check water/occupational exposure and see a doctor—do NOT self-chelate. For reference only, cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported urinary arsenic unit.',
          empty_value: 'Please enter a urinary arsenic value.',
          invalid_value: 'Please enter a valid numeric urinary arsenic value.',
          non_positive_value: 'Urinary arsenic value must be greater than 0.',
          value_out_of_range: `Urinary arsenic must be between ${MIN_URINE_ARSENIC_UG_L}–${MAX_URINE_ARSENIC_UG_L} µg/L (${MIN_URINE_ARSENIC_UG_DL}–${MAX_URINE_ARSENIC_UG_DL} µg/dL, ${MIN_URINE_ARSENIC_UMOL_L}–${MAX_URINE_ARSENIC_UMOL_L} µmol/L).`,
        } as Record<UrineArsenicErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の判断に代わるものではありません・無機ヒ素分画とクレアチニン補正を重視・自己キレート厳禁',
        disclaimerBody:
          '基準範囲は検査機関・測定法（総ヒ素か分画か）・集団により異なります。海産物に含まれるアルセノベタインはほぼ無毒でありながら尿中総ヒ素を大幅に押し上げます。評価には無機ヒ素形態（および代謝物）の分別、尿クレアチニン補正、曝露歴の確認が不可欠です。高値時は飲用水源や職業曝露を確認のうえ医師を受診し、自己判断でキレート駆除を行わないでください。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          healthy_5ug_l: '5.0 µg/L（一般目安）',
          boundary_10ug_l: '10.0 µg/L（0.1335 µmol/L）',
          seafood_25ug_l: '25.0 µg/L（軽度 / 海産物影響）',
          bei_3_5ug_dl: '3.5 µg/dL（35 µg/L 職業基準目安）',
          high_1_3348umol: '1.3348 µmol/L（100 µg/L）',
          high_200ug_l: '200 µg/L（著明高値）',
        } as Record<UrineArsenicPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle: '尿中ヒ素（As）単位換算（µg/L ↔ µg/dL ↔ µmol/L）',
        unitLabel: '尿中ヒ素 入力単位',
        inputLabel: '尿中ヒ素（As）実測値',
        inputHint:
          unit === 'umol_l'
            ? `有効範囲: ${MIN_URINE_ARSENIC_UMOL_L}–${MAX_URINE_ARSENIC_UMOL_L} µmol/L · 1 µmol/L = ${URINE_ARSENIC_UG_L_PER_UMOL} µg/L = ${(URINE_ARSENIC_UG_L_PER_UMOL * URINE_ARSENIC_UG_DL_PER_UG_L).toFixed(3)} µg/dL`
            : `有効範囲: ${unit === 'ug_l' ? `${MIN_URINE_ARSENIC_UG_L}–${MAX_URINE_ARSENIC_UG_L} µg/L` : `${MIN_URINE_ARSENIC_UG_DL}–${MAX_URINE_ARSENIC_UG_DL} µg/dL`} · 1 µg/L = ${URINE_ARSENIC_UG_DL_PER_UG_L} µg/dL ≈ ${URINE_ARSENIC_UMOL_PER_UG_L.toFixed(4)} µmol/L`,
        resultsTitle: '換算結果と一般参考区分',
        factorLabels: {
          ug_l: `µmol/L × ${URINE_ARSENIC_UG_L_PER_UMOL}`,
          ug_dl: `1 µg/L = ${URINE_ARSENIC_UG_DL_PER_UG_L} µg/dL`,
          umol_l: `1 µg/L ≈ ${URINE_ARSENIC_UMOL_PER_UG_L.toFixed(4)} µmol/L`,
        },
        spectrumTitle: '尿中ヒ素 参考スケール (µg/L・区間分割)',
        criticalWarningTitle:
          '尿中ヒ素上昇への注意 — 無機ヒ素分画確認・水源/職業曝露調査と受診・自己キレート厳禁',
        criticalWarningBody:
          '尿中ヒ素が 35.0 µg/L 以上（特に 100.0 µg/L 以上 / 1.3348 µmol/L 以上）の場合は、直近の魚介類・海藻摂取（アルセノベタイン）の有無を確認し、無機ヒ素およびメチル化代謝物（MMA/DMA）の分画検査と尿クレアチニン補正、井戸水・職業曝露の調査を行い医師を受診してください。自己判断でのキレート剤使用は厳禁です。',
        clinicalNoteTitle:
          '海産物アルセノベタインによる総ヒ素上昇 · 無機ヒ素分画とクレアチニン補正の重要性',
        clinicalNoteBody:
          '魚介類や海藻に含まれるアルセノベタインはほぼ無毒ですが尿中総ヒ素を大きく上昇させます。臨床評価では総ヒ素だけで判断せず、無機ヒ素形態の分画測定、尿濃縮度による影響を抑えるクレアチニン補正、飲用水・職業・食事曝露歴を組み合わせて評価します。基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません。',
        bands: {
          general_typical: '非曝露一般目安（< 10.0 µg/L）',
          mild_seafood_watch: '軽度上昇・海産物影響域（10.0–34.99 µg/L）',
          occupational_watch: '無機ヒ素職業基準目安到達域（35.0–99.99 µg/L）',
          high_alert: '著明高値警戒域（≥ 100.0 µg/L）',
        } as Record<UrineArsenicBand, string>,
        refSectionTitle:
          '尿中ヒ素の参考区分と対照表（検査機関・分画法・集団により異なる）',
        refSectionSubtitle:
          '直近の海産物摂取がない非曝露成人では約 10 µg/L（約 0.1335 µmol/L）未満が多くみられます。職業曝露では無機ヒ素およびメチル化代謝物の生物学的曝露指標（例：ACGIH BEI 35 µg/L）が参考口径とされますが、総ヒ素は海産物の影響を大きく受けます。基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません。',
        tableTitle: '尿中ヒ素（As）参考区分対照表',
        colCategory: '参考区分',
        colUgL: 'µg/L',
        colUgDl: 'µg/dL',
        colUmol: 'µmol/L',
        colNote: '臨床・曝露確認のポイント（参考用）',
        rowLabels: {
          general_typical: '非曝露一般目安',
          mild_seafood_watch: '軽度 / 海産物影響',
          occupational_watch: '職業限度目安域',
          high_alert: '著明高値警戒域',
        } as Record<UrineArsenicBand, string>,
        rowNotes: {
          general_typical:
            '海産物非摂取時の一般目安範囲（約 10 µg/L 未満、検査機関により < 10–15 µg/L 等）。特記すべき曝露歴・症状がなければ通常大きな懸念は少ない水準です。',
          mild_seafood_watch:
            '軽度上昇域（10.0–34.99 µg/L）。無毒なアルセノベタインを含む魚介類摂取後によくみられ、無機ヒ素＋メチル化代謝物の代表的職業曝露指標（35 µg/L）未満の水準です。',
          occupational_watch:
            '無機ヒ素＋メチル化代謝物の代表的職業生物学的基準（約 35 µg/L）以上に相当します。無機ヒ素分画測定、尿クレアチニン補正、水源・職場・食事曝露歴の確認が必要です。',
          high_alert:
            '著明高値域（≥ 100.0 µg/L）。直近の魚介類摂取でも総ヒ素は数百 µg/L に達し得ますが、海産物で説明できない場合は直ちに飲用水源・職業曝露を確認して受診してください。自己キレート厳禁です。',
        } as Record<UrineArsenicBand, string>,
        formulaSectionTitle: '換算係数口径と臨床上の注意点',
        caveats: [
          {
            title: 'ヒ素原子量（As ≈ 74.92 g/mol）に基づく換算口径',
            desc: `ヒ素原子量 ${AS_ATOMIC_WEIGHT} g/mol より、1 µg/L = 0.1 µg/dL = 1/${AS_ATOMIC_WEIGHT} ≈ ${URINE_ARSENIC_UMOL_PER_UG_L.toFixed(4)} µmol/L（常用約 0.0133 µmol/L）、逆に 1 µmol/L = ${URINE_ARSENIC_UG_L_PER_UMOL} µg/L = ${(URINE_ARSENIC_UG_L_PER_UMOL * URINE_ARSENIC_UG_DL_PER_UG_L).toFixed(3)} µg/dL です。`,
          },
          {
            title: '海産物アルセノベタインはほぼ無毒でも総ヒ素を大きく上昇',
            desc: '魚類・甲殻類・貝類に含まれるアルセノベタインは実質的に無毒で速やかに尿排泄されますが、摂取後 24–72 時間は総ヒ素を大幅に押し上げるため注意が必要です。',
          },
          {
            title: '無機ヒ素形態の分別・クレアチニン補正・曝露歴の組み合わせ評価',
            desc: '随時尿濃度は飲水量で変動するため、尿クレアチニン補正値（µg/g Cr）、無機ヒ素＋代謝物と有機ヒ素の分画、生活・職場曝露歴を合わせて評価します。',
          },
          {
            title: '上昇時は水源/職業曝露を調査し受診・自己駆除厳禁・機関差あり',
            desc: '上昇時は飲用水源や職業曝露を確認し医師を受診してください。自己判断でのキレート駆除は危険です。基準範囲は検査機関・集団により異なり医師の判断に代わるものではありません。',
          },
        ],
        reportTitle: 'DevToolBox 尿中ヒ素単位換算レポート',
        reportResultPrefix: '換算結果（尿中ヒ素 As）',
        reportBandPrefix: '一般参考区分',
        reportBasisLine: `換算係数口径: As = ${AS_ATOMIC_WEIGHT} g/mol、1 µg/L = 0.1 µg/dL ≈ 0.0133 µmol/L（厳密値 1/${AS_ATOMIC_WEIGHT}）`,
        reportDisclaimer:
          '免責事項: 基準範囲は検査機関・測定法・集団により異なります。海産物のアルセノベタインはほぼ無毒ながら総ヒ素を大幅に上昇させるため、無機ヒ素分画・クレアチニン補正・曝露歴の併用評価が必要です。上昇時は水源/職業曝露を確認して受診し、自己駆除は行わないでください。参考用であり医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応の尿中ヒ素単位です。',
          empty_value: '尿中ヒ素の値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_URINE_ARSENIC_UG_L}–${MAX_URINE_ARSENIC_UG_L} µg/L（${MIN_URINE_ARSENIC_UG_DL}–${MAX_URINE_ARSENIC_UG_DL} µg/dL、${MIN_URINE_ARSENIC_UMOL_L}–${MAX_URINE_ARSENIC_UMOL_L} µmol/L）です。`,
        } as Record<UrineArsenicErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 评估须区分无机砷形态并结合肌酐校正 · 切勿自行驱砷',
      disclaimerBody:
        '参考区间因实验室、检测方法与人群而异。海鲜中的砷甜菜碱基本无毒，却会在检测尿总砷时大幅抬高数值；临床评估须区分无机砷及其代谢物形态，并结合尿肌酐校正与饮食、饮水、职业暴露史综合解读。若尿砷升高，须排查饮用水源与职业暴露并及时就医，切勿自行购买或使用驱砷药物。',
      presetsLabel: '快捷预设',
      presetNames: {
        healthy_5ug_l: '5.0 µg/L（未暴露常见）',
        boundary_10ug_l: '10.0 µg/L（0.1335 µmol/L）',
        seafood_25ug_l: '25.0 µg/L（轻度 / 海鲜影响）',
        bei_3_5ug_dl: '3.5 µg/dL（35 µg/L 职业限值口径）',
        high_1_3348umol: '1.3348 µmol/L（100 µg/L）',
        high_200ug_l: '200 µg/L（显著升高）',
      } as Record<UrineArsenicPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '尿砷三单位双向换算（µg/L ↔ µg/dL ↔ µmol/L）',
      unitLabel: '尿砷输入单位',
      inputLabel: '尿砷（As）实测值',
      inputHint:
        unit === 'umol_l'
          ? `有效范围：${MIN_URINE_ARSENIC_UMOL_L}–${MAX_URINE_ARSENIC_UMOL_L} µmol/L · 1 µmol/L = ${URINE_ARSENIC_UG_L_PER_UMOL} µg/L = ${(URINE_ARSENIC_UG_L_PER_UMOL * URINE_ARSENIC_UG_DL_PER_UG_L).toFixed(3)} µg/dL`
          : `有效范围：${unit === 'ug_l' ? `${MIN_URINE_ARSENIC_UG_L}–${MAX_URINE_ARSENIC_UG_L} µg/L` : `${MIN_URINE_ARSENIC_UG_DL}–${MAX_URINE_ARSENIC_UG_DL} µg/dL`} · 1 µg/L = ${URINE_ARSENIC_UG_DL_PER_UG_L} µg/dL ≈ ${URINE_ARSENIC_UMOL_PER_UG_L.toFixed(4)} µmol/L`,
      resultsTitle: '换算结果与常见参考区间定位',
      factorLabels: {
        ug_l: `µmol/L × ${URINE_ARSENIC_UG_L_PER_UMOL}`,
        ug_dl: `1 µg/L = ${URINE_ARSENIC_UG_DL_PER_UG_L} µg/dL`,
        umol_l: `1 µg/L ≈ ${URINE_ARSENIC_UMOL_PER_UG_L.toFixed(4)} µmol/L`,
      },
      spectrumTitle: '尿砷参考刻度 (µg/L·分段刻度)',
      criticalWarningTitle:
        '尿砷升高提示 — 请区分无机砷形态、结合肌酐校正并排查水源/职业暴露后就医，切勿自行驱砷',
      criticalWarningBody:
        '尿砷达到 ≥ 35.0 µg/L（尤其 ≥ 100.0 µg/L 或 ≥ 1.3348 µmol/L）须高度重视：首先排查近期海鲜摄入（砷甜菜碱假性抬高总砷），必要时复测砷形态分析（区分无机砷及甲基化代谢物 MMA/DMA 与有机砷），并结合尿肌酐校正、饮用水源（如井水）及职业/含砷制剂暴露史及时就医。严禁自行驱砷或滥用螯合剂。',
      clinicalNoteTitle:
        '海鲜砷甜菜碱几乎无毒却会大幅抬高总砷 · 须结合形态分析、肌酐校正与暴露史',
      clinicalNoteBody:
        '鱼虾贝蟹等海产品富含砷甜菜碱，其几乎无毒且随尿快速排出，但会让尿总砷显著升高（可达数百 µg/L）。真正反映毒理学风险的是无机砷及其甲基化代谢物；点尿还受饮水浓缩稀释影响，解读时应结合尿肌酐校正值（µg/g Cr）与近期饮食、水源和职业暴露史。参考区间因实验室与人群而异，仅供参考，不能替代医生判断。',
      bands: {
        general_typical: '未暴露人群常见范围（< 10.0 µg/L）',
        mild_seafood_watch: '轻度升高 / 常见海鲜影响区（10.0–34.99 µg/L）',
        occupational_watch: '达无机砷职业接触参考限值区（35.0–99.99 µg/L）',
        high_alert: '显著升高警戒区间（≥ 100.0 µg/L）',
      } as Record<UrineArsenicBand, string>,
      refSectionTitle:
        '尿砷常见参考提示与对照表（总砷受海鲜影响大 · 因实验室与人群而异）',
      refSectionSubtitle:
        '未近期食用海鲜的未暴露人群尿砷多低于约 10 µg/L（约 0.1335 µmol/L）；在职业医学中，尿无机砷及其甲基化代谢物的常见生物接触限值口径（如 ACGIH BEI）多以 35 µg/L 为参考。因尿总砷极易被海鲜中的无毒砷甜菜碱大幅抬高，下表仅供参考，解读须以具体检测项目及临床医生判断为准。',
      tableTitle: '尿砷（As）常见参考分层对照表',
      colCategory: '参考分层',
      colUgL: 'µg/L',
      colUgDl: 'µg/dL',
      colUmol: 'µmol/L',
      colNote: '临床与暴露评估提示（仅供参考）',
      rowLabels: {
        general_typical: '未暴露常见范围',
        mild_seafood_watch: '轻度 / 海鲜影响区',
        occupational_watch: '职业接触参考区',
        high_alert: '显著升高警戒区',
      } as Record<UrineArsenicBand, string>,
      rowNotes: {
        general_typical:
          '未近期进食海鲜且无职业/水源砷暴露人群常见水平（多低于约 10 µg/L，部分实验室总砷参考上限为 < 10–15 µg/L）。无明显暴露史或不适时一般风险较低。',
        mild_seafood_watch:
          '轻度升高区间（10.0–34.99 µg/L），常因近 1–3 天进食海鲜摄入无毒砷甜菜碱所致，且低于常见的无机砷及其代谢物职业接触生物限值（35 µg/L）。建议结合饮食史与肌酐校正复核。',
        occupational_watch:
          '达到或超过常见无机砷及其甲基化代谢物职业接触生物限值口径（35 µg/L）。若无明确海鲜进食史，须进行砷形态分析（区分无机砷与砷甜菜碱）、结合尿肌酐校正及水源/职业暴露史并就医评估。',
        high_alert:
          '显著升高区间（≥ 100.0 µg/L）。虽然大量食用海鲜也可使总砷升至数百 µg/L 仍属无毒砷甜菜碱，但若不能由海鲜解释，须立即排查饮用水源（如高砷井水）与职业暴露并尽快就医，切勿自行驱砷。',
      } as Record<UrineArsenicBand, string>,
      formulaSectionTitle: '换算系数口径与临床注意事项',
      caveats: [
        {
          title: '基于砷原子量（As ≈ 74.92 g/mol）的换算口径',
          desc: `按砷原子量约 ${AS_ATOMIC_WEIGHT} g/mol 计算：1 µg/L = 0.1 µg/dL = 1/${AS_ATOMIC_WEIGHT} ≈ ${URINE_ARSENIC_UMOL_PER_UG_L.toFixed(4)} µmol/L（常用约 0.0133 µmol/L）；反向 1 µmol/L = ${URINE_ARSENIC_UG_L_PER_UMOL} µg/L = ${(URINE_ARSENIC_UG_L_PER_UMOL * URINE_ARSENIC_UG_DL_PER_UG_L).toFixed(3)} µg/dL。`,
        },
        {
          title: '海鲜中的砷甜菜碱基本无毒却大幅抬高总砷',
          desc: '海鱼、虾蟹、贝类等海产中的砷甜菜碱几乎无毒，却会在进食后 24–72 小时内使尿总砷大幅升高；评估前建议停食海鲜 2–3 天或直接检测砷形态。',
        },
        {
          title: '评估须区分无机砷形态并结合肌酐校正与暴露史',
          desc: '不能仅凭单次尿总砷判断中毒，须通过砷形态分析区分无机砷及其代谢物（MMA/DMA）与无毒有机砷，并结合尿肌酐校正及饮水/职业暴露史解读。',
        },
        {
          title: '升高须查水源/职业暴露并就医 · 不要自行驱砷 · 因机构而异',
          desc: '排除海鲜因素后仍升高，须排查饮用水源和职业暴露并及时就医，严禁自行服用驱砷药物。参考区间因实验室与人群而异，仅供参考，不能替代医生判断。',
        },
      ],
      reportTitle: 'DevToolBox 尿砷单位换算报告',
      reportResultPrefix: '尿砷换算结果（As）',
      reportBandPrefix: '常见参考分层定位',
      reportBasisLine: `换算系数口径：砷原子量 As ≈ ${AS_ATOMIC_WEIGHT} g/mol，1 µg/L = 0.1 µg/dL ≈ 0.0133 µmol/L（精确值 1/${AS_ATOMIC_WEIGHT}）`,
      reportDisclaimer:
        '免责声明：参考区间因实验室与人群而异。海鲜中的砷甜菜碱基本无毒却会大幅抬高尿总砷，评估须区分无机砷形态并结合尿肌酐校正与暴露史；升高须查水源/职业暴露并就医，不要自行驱砷。仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的尿砷单位。',
        empty_value: '请输入尿砷数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '尿砷数值必须大于 0。',
        value_out_of_range: `请输入有效尿砷范围：${MIN_URINE_ARSENIC_UG_L}–${MAX_URINE_ARSENIC_UG_L} µg/L（${MIN_URINE_ARSENIC_UG_DL}–${MAX_URINE_ARSENIC_UG_DL} µg/dL，${MIN_URINE_ARSENIC_UMOL_L}–${MAX_URINE_ARSENIC_UMOL_L} µmol/L）。`,
      } as Record<UrineArsenicErrorCode, string>,
    }
  }, [language, unit])

  const handleUnitSwitch = (nextUnit: UrineArsenicUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertUrineArsenic(parsed, unit, nextUnit)
      setValue(formatInputForUnit(converted, nextUnit))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: UrineArsenicPreset) => {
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
      `  µmol/L: ${data.umolL.toFixed(4)} µmol/L`,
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
                {URINE_ARSENIC_UNIT_OPTIONS.map(opt => (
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
                htmlFor="urine-arsenic-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="urine-arsenic-value-input"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {URINE_ARSENIC_UNIT_OPTIONS.find(u => u.id === unit)?.label}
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
                      unit === 'umol_l'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      µmol/L
                    </div>
                    <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.umolL.toFixed(4)}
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
                      {data.ugL.toFixed(2)} µg/L ({data.ugDl.toFixed(3)} µg/dL ·{' '}
                      {data.umolL.toFixed(4)} µmol/L)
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
                    <th className="py-2 pr-3 font-medium">{ui.colUmol}</th>
                    <th className="py-2 font-medium">{ui.colNote}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                  {URINE_ARSENIC_REFERENCE_RANGES.map(row => {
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
