import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  MAX_VITAMIN_B12_NG_L,
  MAX_VITAMIN_B12_PG_ML,
  MAX_VITAMIN_B12_PMOL_L,
  MIN_VITAMIN_B12_NG_L,
  MIN_VITAMIN_B12_PG_ML,
  MIN_VITAMIN_B12_PMOL_L,
  VITAMIN_B12_BORDERLINE_MAX_PG_ML,
  VITAMIN_B12_DEFICIENT_MAX_PG_ML,
  VITAMIN_B12_MOLECULAR_WEIGHT,
  VITAMIN_B12_PG_ML_PER_PMOL,
  VITAMIN_B12_PMOL_PER_PG_ML,
  VITAMIN_B12_REFERENCE_RANGES,
  convertVitaminB12,
  parseAndCalculateVitaminB12,
  type VitaminB12Band,
  type VitaminB12ErrorCode,
  type VitaminB12Unit,
} from '../../lib/vitaminB12Converter'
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

interface VitaminB12Preset {
  id:
    | 'deficient_160pg'
    | 'borderline_250pg'
    | 'sufficient_450pg'
    | 'borderline_185pmol'
    | 'high_supp_1200ng'
  unit: VitaminB12Unit
  value: string
}

const PRESETS: readonly VitaminB12Preset[] = [
  { id: 'deficient_160pg', unit: 'pg_ml', value: '160' },
  { id: 'borderline_250pg', unit: 'pg_ml', value: '250' },
  { id: 'sufficient_450pg', unit: 'pg_ml', value: '450' },
  { id: 'borderline_185pmol', unit: 'pmol_l', value: '185' },
  { id: 'high_supp_1200ng', unit: 'ng_l', value: '1200' },
] as const

const DEFAULT_PRESET = PRESETS[2]

const BAND_BADGE_COLORS: Record<VitaminB12Band, string> = {
  deficient:
    'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/40 dark:text-rose-300 dark:border-rose-800',
  borderline:
    'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800',
  sufficient:
    'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800',
}

interface SpectrumSegment {
  band: VitaminB12Band
  min: number
  max: number
  startPct: number
  widthPct: number
  color: string
  title: string
}

const SPECTRUM_MAX_DISPLAY_PG_ML = 600

const SPECTRUM_SEGMENTS: readonly SpectrumSegment[] = [
  {
    band: 'deficient',
    min: MIN_VITAMIN_B12_PG_ML,
    max: VITAMIN_B12_DEFICIENT_MAX_PG_ML,
    startPct: 0,
    widthPct: 33,
    color: 'bg-rose-500',
    title: '< 200 pg/mL',
  },
  {
    band: 'borderline',
    min: VITAMIN_B12_DEFICIENT_MAX_PG_ML,
    max: VITAMIN_B12_BORDERLINE_MAX_PG_ML,
    startPct: 33,
    widthPct: 22,
    color: 'bg-amber-400',
    title: '200 – 300 pg/mL',
  },
  {
    band: 'sufficient',
    min: VITAMIN_B12_BORDERLINE_MAX_PG_ML,
    max: SPECTRUM_MAX_DISPLAY_PG_ML,
    startPct: 55,
    widthPct: 45,
    color: 'bg-emerald-500',
    title: '> 300 pg/mL',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '10' },
  { pct: 33, label: '200' },
  { pct: 55, label: '300' },
  { pct: 100, label: '600+' },
]

function computeGaugePct(pgMl: number): number {
  for (const seg of SPECTRUM_SEGMENTS) {
    if (pgMl <= seg.max + 1e-9 || seg.band === 'sufficient') {
      const span = seg.max - seg.min
      const ratio =
        span > 0 ? Math.max(0, Math.min(1, (pgMl - seg.min) / span)) : 0
      const pct = seg.startPct + ratio * seg.widthPct
      return Math.max(1, Math.min(99, pct))
    }
  }
  return 99
}

const VITAMIN_B12_UNIT_OPTIONS: readonly {
  id: VitaminB12Unit
  label: string
}[] = [
  { id: 'pg_ml', label: 'pg/mL' },
  { id: 'pmol_l', label: 'pmol/L' },
  { id: 'ng_l', label: 'ng/L' },
]

function formatInputForUnit(val: number, unit: VitaminB12Unit): string {
  if (unit === 'pmol_l') return val.toFixed(2)
  return val.toFixed(1)
}

export default function VitaminB12Converter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<VitaminB12Unit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateVitaminB12({ value, unit }),
    [value, unit]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Cannot Replace Medical Judgment · Lab Reference Ranges Vary',
        disclaimerBody:
          'Serum Vitamin B12 reference intervals vary across laboratories and assay methods (commonly < 200 pg/mL suggests deficiency, 200–300 pg/mL is borderline, and > 300 pg/mL is usually sufficient). Borderline results should be interpreted with methylmalonic acid (MMA), homocysteine, and clinical symptoms. Oral or injectable B12 supplementation raises serum B12 levels. Always consult a physician.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          deficient_160pg: '160 pg/mL (Deficient)',
          borderline_250pg: '250 pg/mL (Borderline)',
          sufficient_450pg: '450 pg/mL (Sufficient)',
          borderline_185pmol: '185 pmol/L (Borderline)',
          high_supp_1200ng: '1200 ng/L (Post-Supplement)',
        } as Record<VitaminB12Preset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle: 'Serum Vitamin B12 Converter (pg/mL ↔ pmol/L ↔ ng/L)',
        unitLabel: 'Serum Vitamin B12 Input Unit',
        inputLabel: 'Serum Vitamin B12 Value',
        inputHint:
          unit === 'pg_ml'
            ? `Valid range: ${MIN_VITAMIN_B12_PG_ML}–${MAX_VITAMIN_B12_PG_ML} pg/mL · 1 pg/mL = 1 ng/L ≈ ${VITAMIN_B12_PMOL_PER_PG_ML} pmol/L`
            : unit === 'pmol_l'
              ? `Valid range: ${MIN_VITAMIN_B12_PMOL_L}–${MAX_VITAMIN_B12_PMOL_L} pmol/L · 1 pmol/L ≈ ${VITAMIN_B12_PG_ML_PER_PMOL.toFixed(3)} pg/mL`
              : `Valid range: ${MIN_VITAMIN_B12_NG_L}–${MAX_VITAMIN_B12_NG_L} ng/L · 1 ng/L = 1 pg/mL ≈ ${VITAMIN_B12_PMOL_PER_PG_ML} pmol/L`,
        resultsTitle: 'Converted Values & Reference Tier',
        factorLabels: {
          pg_ml: `pmol/L ÷ ${VITAMIN_B12_PMOL_PER_PG_ML}`,
          pmol_l: `pg/mL × ${VITAMIN_B12_PMOL_PER_PG_ML}`,
          ng_l: '1 ng/L = 1 pg/mL',
        },
        spectrumTitle: 'Reference Scale (pg/mL, piecewise)',
        deficientAlertTitle: 'Low Serum Vitamin B12 (< 200 pg/mL)',
        deficientAlertBody:
          'Levels below ~200 pg/mL (~147.6 pmol/L) suggest possible Vitamin B12 deficiency. Physicians typically evaluate complete blood count (MCV), methylmalonic acid (MMA), homocysteine, and absorption factors before guiding treatment.',
        borderlineAlertTitle:
          'Borderline Zone (200–300 pg/mL): Interpret with MMA & Homocysteine',
        borderlineAlertBody:
          'Total serum B12 in the 200–300 pg/mL (147.6–221.4 pmol/L) borderline range cannot rule out functional B12 deficiency on its own. Clinicians commonly combine methylmalonic acid (MMA), total homocysteine, and neurological/hematologic symptoms to decide.',
        highSuppNoteTitle: 'Elevated Serum B12 (> 950 pg/mL) Caveat',
        highSuppNoteBody:
          'Recent B12 supplements, multivitamins, or B12 injections commonly raise serum B12 levels well above typical reference ranges. Unexplained markedly elevated B12 without supplementation should be reviewed by a physician.',
        supplementationCaveatTitle: 'Supplementation Effect & Lab Variability',
        supplementationCaveatBody:
          'Taking Vitamin B12 supplements increases serum B12 concentration and may mask underlying malabsorption if tested without pausing or reviewing supplementation history. Reference cutoffs differ by lab.',
        bands: {
          deficient: 'Low / Suggests Deficiency (< 200.0 pg/mL)',
          borderline: 'Borderline Range (200.0–300.0 pg/mL)',
          sufficient: 'Usually Sufficient (> 300.0 pg/mL)',
        } as Record<VitaminB12Band, string>,
        refSectionTitle: 'Common Serum Vitamin B12 Reference Tiers',
        refSectionSubtitle:
          'General clinical guidance often uses < 200 pg/mL as low/deficient, 200–300 pg/mL as borderline, and > 300 pg/mL as usually sufficient. Exact cutoffs vary by laboratory assay; always refer to your lab report.',
        tableTitle: 'Serum Vitamin B12 Reference Tier Table',
        colCategory: 'Tier / Category',
        colPgMl: 'pg/mL',
        colPmolL: 'pmol/L',
        colNgL: 'ng/L',
        colNote: 'Clinical Context (Reference Only)',
        rowLabels: {
          deficient: 'Suggests Deficiency',
          borderline: 'Borderline Zone',
          sufficient: 'Usually Sufficient',
        } as Record<VitaminB12Band, string>,
        rowNotes: {
          deficient:
            'Below ~200 pg/mL (~147.6 pmol/L); suggests deficiency. Evaluate alongside CBC, MMA, homocysteine, diet, and absorption status with a physician.',
          borderline:
            '200–300 pg/mL (147.6–221.4 pmol/L); gray zone where functional deficiency may still exist. Must be interpreted with MMA, homocysteine, and clinical symptoms.',
          sufficient:
            'Above ~300 pg/mL (~221.4 pmol/L); generally adequate in most adults, though recent supplementation elevates readings and individual lab upper limits vary.',
        } as Record<VitaminB12Band, string>,
        formulaSectionTitle: 'Conversion Basis & Clinical Caveats',
        caveats: [
          {
            title: 'Standard Clinical Conversion Factor (0.738)',
            desc: `Based on cyanocobalamin molecular weight (~${VITAMIN_B12_MOLECULAR_WEIGHT} g/mol): 1 pg/mL = 1 ng/L ≈ ${VITAMIN_B12_PMOL_PER_PG_ML} pmol/L (exact mass ratio 1000/${VITAMIN_B12_MOLECULAR_WEIGHT} ≈ 0.7378); inversely 1 pmol/L = 1/${VITAMIN_B12_PMOL_PER_PG_ML} ≈ ${VITAMIN_B12_PG_ML_PER_PMOL.toFixed(3)} pg/mL.`,
          },
          {
            title: 'Borderline Zone Requires MMA & Homocysteine',
            desc: 'Serum total B12 between 200 and 300 pg/mL does not reliably exclude tissue deficiency. Combining methylmalonic acid (MMA) and homocysteine with clinical symptoms improves diagnostic accuracy.',
          },
          {
            title: 'Supplementation Raises Serum B12 Levels',
            desc: 'Oral supplements, fortified foods, or intramuscular B12 injections increase serum B12 rapidly. Inform your physician of any supplement intake before interpreting results.',
          },
          {
            title: 'Reference Ranges Vary by Lab · Reference Only',
            desc: 'Different laboratories and immunoassay platforms use different cutoffs. Results here are for unit conversion and reference only and cannot replace medical judgment.',
          },
        ],
        reportTitle: 'DevToolBox Serum Vitamin B12 Conversion Report',
        reportResultPrefix: 'Converted Serum Vitamin B12',
        reportBandPrefix: 'Reference Tier',
        reportBasisLine: `Conversion Basis: 1 pg/mL = 1 ng/L ≈ ${VITAMIN_B12_PMOL_PER_PG_ML} pmol/L (Cyanocobalamin MW ≈ ${VITAMIN_B12_MOLECULAR_WEIGHT} g/mol)`,
        reportDisclaimer:
          'Disclaimer: Borderline values (200–300 pg/mL) must be interpreted with MMA, homocysteine, and clinical symptoms; supplementation raises serum levels. Reference intervals vary by lab; for reference only, cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported Vitamin B12 unit.',
          empty_value: 'Please enter a serum Vitamin B12 value.',
          invalid_value: 'Please enter a valid numeric Vitamin B12 value.',
          non_positive_value: 'Vitamin B12 value must be greater than 0.',
          value_out_of_range: `Vitamin B12 must be between ${MIN_VITAMIN_B12_PG_ML}–${MAX_VITAMIN_B12_PG_ML} pg/mL (${MIN_VITAMIN_B12_PMOL_L}–${MAX_VITAMIN_B12_PMOL_L} pmol/L, ${MIN_VITAMIN_B12_NG_L}–${MAX_VITAMIN_B12_NG_L} ng/L).`,
        } as Record<VitaminB12ErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の診断に代わるものではありません・基準範囲は検査機関により異なります',
        disclaimerBody:
          '血清ビタミン B12 の基準範囲は検査機関・測定法により異なります（目安として約 < 200 pg/mL で欠乏示唆、200–300 pg/mL は境界域、> 300 pg/mL は概ね充足）。境界域ではメチルマロン酸（MMA）・ホモシステインおよび臨床症状とあわせた評価が必要です。サプリメントや注射による補充後は血中値が上昇します。必ず医師にご相談ください。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          deficient_160pg: '160 pg/mL（欠乏示唆）',
          borderline_250pg: '250 pg/mL（境界域）',
          sufficient_450pg: '450 pg/mL（充足目安）',
          borderline_185pmol: '185 pmol/L（境界域）',
          high_supp_1200ng: '1200 ng/L（補充後高値例）',
        } as Record<VitaminB12Preset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle: '血清ビタミン B12 単位換算（pg/mL ↔ pmol/L ↔ ng/L）',
        unitLabel: '血清ビタミン B12 入力単位',
        inputLabel: '血清ビタミン B12 実測値',
        inputHint:
          unit === 'pg_ml'
            ? `有効範囲: ${MIN_VITAMIN_B12_PG_ML}–${MAX_VITAMIN_B12_PG_ML} pg/mL · 1 pg/mL = 1 ng/L ≈ ${VITAMIN_B12_PMOL_PER_PG_ML} pmol/L`
            : unit === 'pmol_l'
              ? `有効範囲: ${MIN_VITAMIN_B12_PMOL_L}–${MAX_VITAMIN_B12_PMOL_L} pmol/L · 1 pmol/L ≈ ${VITAMIN_B12_PG_ML_PER_PMOL.toFixed(3)} pg/mL`
              : `有効範囲: ${MIN_VITAMIN_B12_NG_L}–${MAX_VITAMIN_B12_NG_L} ng/L · 1 ng/L = 1 pg/mL ≈ ${VITAMIN_B12_PMOL_PER_PG_ML} pmol/L`,
        resultsTitle: '換算結果と参考区分',
        factorLabels: {
          pg_ml: `pmol/L ÷ ${VITAMIN_B12_PMOL_PER_PG_ML}`,
          pmol_l: `pg/mL × ${VITAMIN_B12_PMOL_PER_PG_ML}`,
          ng_l: '1 ng/L = 1 pg/mL',
        },
        spectrumTitle: '参考スケール (pg/mL・区間分割)',
        deficientAlertTitle: '低値・欠乏示唆域（< 200 pg/mL）',
        deficientAlertBody:
          '約 200 pg/mL（約 147.6 pmol/L）未満はビタミン B12 欠乏を示唆することがあります。医師は血算（MCV）、メチルマロン酸（MMA）、ホモシステイン、吸収要因などを総合的に評価します。',
        borderlineAlertTitle:
          '境界域（200–300 pg/mL）：MMA・ホモシステインと臨床症状の併用解釈',
        borderlineAlertBody:
          '200–300 pg/mL（147.6–221.4 pmol/L）の境界域では総血清 B12 のみで機能的欠乏を除外できません。メチルマロン酸（MMA）、総ホモシステイン、神経・血液学的所見とあわせて判断します。',
        highSuppNoteTitle: '高値域（> 950 pg/mL）の注意点',
        highSuppNoteBody:
          '経口サプリメントや B12 注射による補充後は一般的な上限を大きく超えることがあります。補充歴がないのに著明な高値が続く場合は医師にご相談ください。',
        supplementationCaveatTitle: '補充による数値上昇・施設差に関する注意',
        supplementationCaveatBody:
          'ビタミン B12 補充により血中濃度は速やかに上昇し、基礎疾患の評価に影響する場合があります。基準範囲は検査機関により異なります。',
        bands: {
          deficient: '欠乏示唆域（< 200.0 pg/mL）',
          borderline: '境界域（200.0–300.0 pg/mL）',
          sufficient: '概ね充足域（> 300.0 pg/mL）',
        } as Record<VitaminB12Band, string>,
        refSectionTitle: '血清ビタミン B12 の一般的な参考区分と対照表',
        refSectionSubtitle:
          '一般的な目安として < 200 pg/mL が欠乏示唆、200–300 pg/mL が境界域、> 300 pg/mL が概ね充足とされますが、基準範囲は検査機関により異なります。検査報告書の基準値をご確認ください。',
        tableTitle: '血清ビタミン B12 参考区分対照表',
        colCategory: '参考区分',
        colPgMl: 'pg/mL',
        colPmolL: 'pmol/L',
        colNgL: 'ng/L',
        colNote: '補足説明（参考用）',
        rowLabels: {
          deficient: '欠乏示唆域',
          borderline: '境界域',
          sufficient: '概ね充足域',
        } as Record<VitaminB12Band, string>,
        rowNotes: {
          deficient:
            '約 200 pg/mL（約 147.6 pmol/L）未満。ビタミン B12 欠乏の可能性があり、医師による血算・MMA・ホモシステイン等の精査が推奨されます。',
          borderline:
            '200–300 pg/mL（147.6–221.4 pmol/L）。組織レベルの欠乏が否定できないグレーゾーンのため、MMA・ホモシステイン・臨床症状とあわせて解釈します。',
          sufficient:
            '約 300 pg/mL（約 221.4 pmol/L）超。多くの成人で概ね充足とみなされますが、補充後は上昇するため摂取歴の確認が必要です。',
        } as Record<VitaminB12Band, string>,
        formulaSectionTitle: '換算係数口径と臨床上の注意点',
        caveats: [
          {
            title: '標準的な臨床換算係数口径（0.738）',
            desc: `シアノコバラミン分子量（約 ${VITAMIN_B12_MOLECULAR_WEIGHT} g/mol）に基づき、1 pg/mL = 1 ng/L ≈ ${VITAMIN_B12_PMOL_PER_PG_ML} pmol/L（厳密比 1000/${VITAMIN_B12_MOLECULAR_WEIGHT} ≈ 0.7378）、逆換算 1 pmol/L = 1/${VITAMIN_B12_PMOL_PER_PG_ML} ≈ ${VITAMIN_B12_PG_ML_PER_PMOL.toFixed(3)} pg/mL を採用しています。`,
          },
          {
            title: '境界域は MMA・ホモシステイン・症状と併用評価',
            desc: '200–300 pg/mL の境界域は血清 B12 単独では欠乏を否定できません。メチルマロン酸（MMA）やホモシステインおよび臨床症状とあわせて医師が評価します。',
          },
          {
            title: 'サプリメント・注射による補充後は数値が上昇',
            desc: 'B12 サプリやマルチビタミン・注射を受けると血中 B12 値は上昇します。採血前の補充有無を必ず医師にお伝えください。',
          },
          {
            title: '基準範囲は検査機関により異なる・医師判断の代替不可',
            desc: '検査機関や測定法によって基準範囲は異なります。本ツールの結果は参考情報であり、医師の診断・判断に代わるものではありません。',
          },
        ],
        reportTitle: 'DevToolBox 血清ビタミン B12 単位換算レポート',
        reportResultPrefix: '換算結果（血清ビタミン B12）',
        reportBandPrefix: '参考区分',
        reportBasisLine: `換算係数口径: 1 pg/mL = 1 ng/L ≈ ${VITAMIN_B12_PMOL_PER_PG_ML} pmol/L（シアノコバラミン分子量 ≈ ${VITAMIN_B12_MOLECULAR_WEIGHT} g/mol）`,
        reportDisclaimer:
          '免責事項: 境界域（200–300 pg/mL）は MMA・ホモシステインおよび臨床症状との併用解釈が必要であり、補充後は数値が上昇します。基準範囲は検査機関により異なり、医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応のビタミン B12 単位です。',
          empty_value: '血清ビタミン B12 の値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_VITAMIN_B12_PG_ML}–${MAX_VITAMIN_B12_PG_ML} pg/mL（${MIN_VITAMIN_B12_PMOL_L}–${MAX_VITAMIN_B12_PMOL_L} pmol/L、${MIN_VITAMIN_B12_NG_L}–${MAX_VITAMIN_B12_NG_L} ng/L）です。`,
        } as Record<VitaminB12ErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 参考区间因实验室而异',
      disclaimerBody:
        '血清维生素 B12 参考区间因医院实验室与检测方法而异（常见参考约 < 200 pg/mL 提示缺乏、200–300 pg/mL 为临界区间、> 300 pg/mL 多属充足）。临界值必须结合甲基丙二酸（MMA）、同型半胱氨酸及临床症状综合解读；口服或注射补充维生素 B12 后血清数值会明显升高。本结果仅供参考，不能替代医生判断。',
      presetsLabel: '快捷预设',
      presetNames: {
        deficient_160pg: '160 pg/mL（提示缺乏）',
        borderline_250pg: '250 pg/mL（临界区间）',
        sufficient_450pg: '450 pg/mL（常见充足）',
        borderline_185pmol: '185 pmol/L（临界区间）',
        high_supp_1200ng: '1200 ng/L（补充后升高）',
      } as Record<VitaminB12Preset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '血清维生素 B12 三单位双向换算（pg/mL ↔ pmol/L ↔ ng/L）',
      unitLabel: '血清维生素 B12 输入单位',
      inputLabel: '血清维生素 B12 实测值',
      inputHint:
        unit === 'pg_ml'
          ? `有效范围：${MIN_VITAMIN_B12_PG_ML}–${MAX_VITAMIN_B12_PG_ML} pg/mL · 1 pg/mL = 1 ng/L ≈ ${VITAMIN_B12_PMOL_PER_PG_ML} pmol/L`
          : unit === 'pmol_l'
            ? `有效范围：${MIN_VITAMIN_B12_PMOL_L}–${MAX_VITAMIN_B12_PMOL_L} pmol/L · 1 pmol/L ≈ ${VITAMIN_B12_PG_ML_PER_PMOL.toFixed(3)} pg/mL`
            : `有效范围：${MIN_VITAMIN_B12_NG_L}–${MAX_VITAMIN_B12_NG_L} ng/L · 1 ng/L = 1 pg/mL ≈ ${VITAMIN_B12_PMOL_PER_PG_ML} pmol/L`,
      resultsTitle: '换算结果与参考分级定位',
      factorLabels: {
        pg_ml: `pmol/L ÷ ${VITAMIN_B12_PMOL_PER_PG_ML}`,
        pmol_l: `pg/mL × ${VITAMIN_B12_PMOL_PER_PG_ML}`,
        ng_l: '1 ng/L = 1 pg/mL',
      },
      spectrumTitle: '参考刻度 (pg/mL·分段刻度)',
      deficientAlertTitle: '提示缺乏区间（< 200 pg/mL）',
      deficientAlertBody:
        '血清维生素 B12 低于约 200 pg/mL（约 147.6 pmol/L）常提示缺乏可能。医生通常会结合血常规（如红细胞平均体积 MCV）、甲基丙二酸（MMA）、同型半胱氨酸、膳食及胃肠吸收情况综合评估，切勿自行盲目用药。',
      borderlineAlertTitle:
        '临界值（200–300 pg/mL）须结合甲基丙二酸 / 同型半胱氨酸与临床症状解读',
      borderlineAlertBody:
        '200–300 pg/mL（147.6–221.4 pmol/L）属于灰区临界范围，单靠总维生素 B12 无法完全排除组织或功能性缺乏；临床常结合甲基丙二酸（MMA）、同型半胱氨酸升高及乏力、手足麻木等症状共同判断。',
      highSuppNoteTitle: '明显升高（> 950 pg/mL）常见原因提示',
      highSuppNoteBody:
        '口服含维生素 B12 补充剂、复合维生素或注射补充 B12 后，血清数值常明显高于常规参考上限。若近期未补充却持续显著偏高，建议结合肝肾功能及血液系统检查并咨询医生。',
      supplementationCaveatTitle: '补充后数值升高 · 参考区间因实验室而异',
      supplementationCaveatBody:
        '近期服用或注射维生素 B12 会使检测值升高，解读化验单时应主动向医生说明补充史；各实验室所用试剂盒与参考区间略有差异，仅供参考，不能替代医生判断。',
      bands: {
        deficient: '提示缺乏区间（< 200.0 pg/mL）',
        borderline: '临界参考区间（200.0–300.0 pg/mL）',
        sufficient: '多属充足区间（> 300.0 pg/mL）',
      } as Record<VitaminB12Band, string>,
      refSectionTitle: '血清维生素 B12 常见参考分级与对照表',
      refSectionSubtitle:
        '常见临床参考一般以 < 200 pg/mL 提示缺乏、200–300 pg/mL 为临界、> 300 pg/mL 多属充足（因实验室检测方法与参考人群而异，请以化验单所附参考区间为准）。',
      tableTitle: '血清维生素 B12 常见参考分级对照表',
      colCategory: '参考分级',
      colPgMl: 'pg/mL',
      colPmolL: 'pmol/L',
      colNgL: 'ng/L',
      colNote: '临床提示（仅供参考）',
      rowLabels: {
        deficient: '提示缺乏',
        borderline: '临界区间',
        sufficient: '多属充足',
      } as Record<VitaminB12Band, string>,
      rowNotes: {
        deficient:
          '约 < 200 pg/mL（< 147.6 pmol/L），多提示维生素 B12 缺乏，建议结合血常规、甲基丙二酸、同型半胱氨酸及临床症状由医生评估原因。',
        borderline:
          '200–300 pg/mL（147.6–221.4 pmol/L）临界灰区，不能单凭此值排除功能性缺乏，须结合甲基丙二酸（MMA）、同型半胱氨酸与临床症状解读。',
        sufficient:
          '约 > 300 pg/mL（> 221.4 pmol/L），多数成人属充足范围；但近期补充 B12 后数值会升高，且各实验室参考上限存在差异。',
      } as Record<VitaminB12Band, string>,
      formulaSectionTitle: '换算系数口径与临床注意事项',
      caveats: [
        {
          title: '换算系数口径（1 pg/mL = 1 ng/L ≈ 0.738 pmol/L）',
          desc: `按氰钴胺分子量约 ${VITAMIN_B12_MOLECULAR_WEIGHT} g/mol 取临床常用换算系数：1 pg/mL = 1 ng/L ≈ ${VITAMIN_B12_PMOL_PER_PG_ML} pmol/L（理论比值 1000/${VITAMIN_B12_MOLECULAR_WEIGHT} ≈ 0.7378）；反向 1 pmol/L = 1/${VITAMIN_B12_PMOL_PER_PG_ML} ≈ ${VITAMIN_B12_PG_ML_PER_PMOL.toFixed(3)} pg/mL。`,
        },
        {
          title: '临界值须结合甲基丙二酸 / 同型半胱氨酸与症状解读',
          desc: '处于 200–300 pg/mL 临界区间时，血清总 B12 未必反映细胞内实际利用状况，须结合甲基丙二酸（MMA）、同型半胱氨酸及神经/血液学症状由医生综合判断。',
        },
        {
          title: '补充维生素 B12 后血清数值会升高',
          desc: '口服 B12、复合维生素或肌注补充均会显著抬高血清 B12 测定值，可能掩盖既往缺乏或吸收障碍问题，就诊与复查时请如实告知补充情况。',
        },
        {
          title: '参考区间因实验室而异 · 仅供参考不能替代医生判断',
          desc: '不同医院检验科及化学发光/免疫分析平台的参考下限与上限不尽相同。本工具换算与分级仅供科普参考，不能替代医生诊断与治疗建议。',
        },
      ],
      reportTitle: 'DevToolBox 血清维生素 B12 单位换算报告',
      reportResultPrefix: '血清维生素 B12 换算结果',
      reportBandPrefix: '参考分级定位',
      reportBasisLine: `换算系数口径：1 pg/mL = 1 ng/L ≈ ${VITAMIN_B12_PMOL_PER_PG_ML} pmol/L（氰钴胺分子量 ≈ ${VITAMIN_B12_MOLECULAR_WEIGHT} g/mol）`,
      reportDisclaimer:
        '免责声明：临界值（200–300 pg/mL）须结合甲基丙二酸/同型半胱氨酸与临床症状解读，补充后数值会升高；参考区间因实验室而异，仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的维生素 B12 单位。',
        empty_value: '请输入血清维生素 B12 数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '血清维生素 B12 数值必须大于 0。',
        value_out_of_range: `请输入有效范围：${MIN_VITAMIN_B12_PG_ML}–${MAX_VITAMIN_B12_PG_ML} pg/mL（${MIN_VITAMIN_B12_PMOL_L}–${MAX_VITAMIN_B12_PMOL_L} pmol/L，${MIN_VITAMIN_B12_NG_L}–${MAX_VITAMIN_B12_NG_L} ng/L）。`,
      } as Record<VitaminB12ErrorCode, string>,
    }
  }, [language, unit])

  const handleUnitSwitch = (nextUnit: VitaminB12Unit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertVitaminB12(parsed, unit, nextUnit)
      setValue(formatInputForUnit(converted, nextUnit))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: VitaminB12Preset) => {
    setUnit(preset.unit)
    setValue(preset.value)
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
  }

  const gaugePct = useMemo(() => {
    if (!data) return 0
    return computeGaugePct(data.rawPgMl)
  }, [data])

  const reportText = useMemo(() => {
    if (!data) return ''
    return [
      ui.reportTitle,
      '------------------------------',
      `${ui.reportResultPrefix}:`,
      `  pg/mL:  ${data.pgMl.toFixed(1)} pg/mL`,
      `  pmol/L: ${data.pmolL.toFixed(2)} pmol/L`,
      `  ng/L:   ${data.ngL.toFixed(1)} ng/L`,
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
                {VITAMIN_B12_UNIT_OPTIONS.map(opt => (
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
                htmlFor="vitamin-b12-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="vitamin-b12-value-input"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {VITAMIN_B12_UNIT_OPTIONS.find(u => u.id === unit)?.label}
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
                      unit === 'pg_ml'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      pg/mL
                    </div>
                    <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.pgMl.toFixed(1)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.pg_ml}
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border p-3.5 ${
                      unit === 'pmol_l'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      pmol/L
                    </div>
                    <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.pmolL.toFixed(2)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.pmol_l}
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border p-3.5 ${
                      unit === 'ng_l'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      ng/L
                    </div>
                    <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.ngL.toFixed(1)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.ng_l}
                    </div>
                  </div>
                </div>

                {/* Spectrum Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span>{ui.spectrumTitle}</span>
                    <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                      {data.pgMl.toFixed(1)} pg/mL ({data.pmolL.toFixed(2)}{' '}
                      pmol/L · {data.ngL.toFixed(1)} ng/L)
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
                {data.band === 'deficient' && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/35 p-3 text-xs text-rose-800 dark:text-rose-200">
                    <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <div className="font-semibold">
                        {ui.deficientAlertTitle}
                      </div>
                      <p className="leading-relaxed">
                        {ui.deficientAlertBody}
                      </p>
                    </div>
                  </div>
                )}

                {data.band === 'borderline' && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 p-3 text-xs text-amber-800 dark:text-amber-200">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <div className="font-semibold">
                        {ui.borderlineAlertTitle}
                      </div>
                      <p className="leading-relaxed">
                        {ui.borderlineAlertBody}
                      </p>
                    </div>
                  </div>
                )}

                {data.isHighSupplementationRange && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50/70 dark:bg-sky-950/25 p-3 text-xs text-sky-800 dark:text-sky-200">
                    <Info className="w-4 h-4 text-sky-600 dark:text-sky-400 flex-shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <div className="font-semibold">
                        {ui.highSuppNoteTitle}
                      </div>
                      <p className="leading-relaxed">{ui.highSuppNoteBody}</p>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/25 p-3 text-xs text-amber-800 dark:text-amber-200">
                  <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <div className="font-semibold">
                      {ui.supplementationCaveatTitle}
                    </div>
                    <p className="leading-relaxed">
                      {ui.supplementationCaveatBody}
                    </p>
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
                    <th className="py-2 pr-3 font-medium">{ui.colPgMl}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colPmolL}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colNgL}</th>
                    <th className="py-2 font-medium">{ui.colNote}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                  {VITAMIN_B12_REFERENCE_RANGES.map(row => {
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
                          {row.pgMlRange}
                        </td>
                        <td className="py-2.5 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                          {row.pmolLRange}
                        </td>
                        <td className="py-2.5 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                          {row.ngLRange}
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
