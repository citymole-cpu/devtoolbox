import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  FOLATE_BORDERLINE_MAX_NG_ML,
  FOLATE_DEFICIENT_MAX_NG_ML,
  FOLATE_MOLECULAR_WEIGHT,
  FOLATE_NG_ML_PER_NMOL,
  FOLATE_NMOL_PER_NG_ML,
  FOLATE_REFERENCE_RANGES,
  MAX_FOLATE_NG_ML,
  MAX_FOLATE_NMOL_L,
  MAX_FOLATE_UG_L,
  MIN_FOLATE_NG_ML,
  MIN_FOLATE_NMOL_L,
  MIN_FOLATE_UG_L,
  convertFolate,
  parseAndCalculateFolate,
  type FolateBand,
  type FolateErrorCode,
  type FolateUnit,
} from '../../lib/folateConverter'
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

interface FolatePreset {
  id:
    | 'deficient_2_2ng'
    | 'borderline_3_8ng'
    | 'sufficient_10ng'
    | 'nmol_15'
    | 'high_supp_28ug'
  unit: FolateUnit
  value: string
}

const PRESETS: readonly FolatePreset[] = [
  { id: 'deficient_2_2ng', unit: 'ng_ml', value: '2.2' },
  { id: 'borderline_3_8ng', unit: 'ng_ml', value: '3.8' },
  { id: 'sufficient_10ng', unit: 'ng_ml', value: '10' },
  { id: 'nmol_15', unit: 'nmol_l', value: '15' },
  { id: 'high_supp_28ug', unit: 'ug_l', value: '28' },
] as const

const DEFAULT_PRESET = PRESETS[2]

const BAND_BADGE_COLORS: Record<FolateBand, string> = {
  deficient:
    'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/40 dark:text-rose-300 dark:border-rose-800',
  borderline:
    'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800',
  sufficient:
    'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800',
}

interface SpectrumSegment {
  band: FolateBand
  min: number
  max: number
  startPct: number
  widthPct: number
  color: string
  title: string
}

const SPECTRUM_MAX_DISPLAY_NG_ML = 15

const SPECTRUM_SEGMENTS: readonly SpectrumSegment[] = [
  {
    band: 'deficient',
    min: MIN_FOLATE_NG_ML,
    max: FOLATE_DEFICIENT_MAX_NG_ML,
    startPct: 0,
    widthPct: 33,
    color: 'bg-rose-500',
    title: '< 3.0 ng/mL',
  },
  {
    band: 'borderline',
    min: FOLATE_DEFICIENT_MAX_NG_ML,
    max: FOLATE_BORDERLINE_MAX_NG_ML,
    startPct: 33,
    widthPct: 22,
    color: 'bg-amber-400',
    title: '3.0 – 4.5 ng/mL',
  },
  {
    band: 'sufficient',
    min: FOLATE_BORDERLINE_MAX_NG_ML,
    max: SPECTRUM_MAX_DISPLAY_NG_ML,
    startPct: 55,
    widthPct: 45,
    color: 'bg-emerald-500',
    title: '> 4.5 ng/mL',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '0.1' },
  { pct: 33, label: '3.0' },
  { pct: 55, label: '4.5' },
  { pct: 100, label: '15+' },
]

function computeGaugePct(ngMl: number): number {
  for (const seg of SPECTRUM_SEGMENTS) {
    if (ngMl <= seg.max + 1e-9 || seg.band === 'sufficient') {
      const span = seg.max - seg.min
      const ratio =
        span > 0 ? Math.max(0, Math.min(1, (ngMl - seg.min) / span)) : 0
      const pct = seg.startPct + ratio * seg.widthPct
      return Math.max(1, Math.min(99, pct))
    }
  }
  return 99
}

const FOLATE_UNIT_OPTIONS: readonly {
  id: FolateUnit
  label: string
}[] = [
  { id: 'ng_ml', label: 'ng/mL' },
  { id: 'nmol_l', label: 'nmol/L' },
  { id: 'ug_l', label: 'µg/L' },
]

function formatInputForUnit(val: number): string {
  return val.toFixed(2)
}

export default function FolateConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<FolateUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateFolate({ value, unit }),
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
          'Serum folate reference intervals vary by laboratory and assay method (commonly < 3.0 ng/mL suggests deficiency, 3.0–4.5 ng/mL is borderline, and > 4.5 ng/mL is generally sufficient). Serum folate is strongly influenced by recent food intake or supplements and is NOT the same marker as red blood cell (RBC) folate. Pregnancy folate needs and supplementation dosages must follow a physician’s guidance.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          deficient_2_2ng: '2.2 ng/mL (Deficient)',
          borderline_3_8ng: '3.8 ng/mL (Borderline)',
          sufficient_10ng: '10 ng/mL (Sufficient)',
          nmol_15: '15 nmol/L (Reference)',
          high_supp_28ug: '28 µg/L (Post-Supplement)',
        } as Record<FolatePreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle: 'Serum Folate Converter (ng/mL ↔ nmol/L ↔ µg/L)',
        unitLabel: 'Serum Folate Input Unit',
        inputLabel: 'Serum Folate Value',
        inputHint:
          unit === 'ng_ml'
            ? `Valid range: ${MIN_FOLATE_NG_ML}–${MAX_FOLATE_NG_ML} ng/mL · 1 ng/mL = 1 µg/L ≈ ${FOLATE_NMOL_PER_NG_ML} nmol/L`
            : unit === 'nmol_l'
              ? `Valid range: ${MIN_FOLATE_NMOL_L.toFixed(2)}–${MAX_FOLATE_NMOL_L} nmol/L · 1 nmol/L ≈ ${FOLATE_NG_ML_PER_NMOL.toFixed(3)} ng/mL`
              : `Valid range: ${MIN_FOLATE_UG_L}–${MAX_FOLATE_UG_L} µg/L · 1 µg/L = 1 ng/mL ≈ ${FOLATE_NMOL_PER_NG_ML} nmol/L`,
        resultsTitle: 'Converted Values & Reference Tier',
        factorLabels: {
          ng_ml: `nmol/L ÷ ${FOLATE_NMOL_PER_NG_ML}`,
          nmol_l: `ng/mL × ${FOLATE_NMOL_PER_NG_ML}`,
          ug_l: '1 µg/L = 1 ng/mL',
        },
        spectrumTitle: 'Reference Scale (ng/mL, piecewise)',
        deficientAlertTitle: 'Low Serum Folate (< 3.0 ng/mL)',
        deficientAlertBody:
          'Levels below ~3.0 ng/mL (~6.80 nmol/L) commonly suggest folate deficiency. Physicians typically evaluate RBC folate, Vitamin B12 (to avoid masking B12 deficiency), CBC, diet, and absorption before recommending supplementation.',
        borderlineAlertTitle:
          'Borderline Zone (3.0–4.5 ng/mL): Interpret with Diet & RBC Folate',
        borderlineAlertBody:
          'Values in the 3.0–4.5 ng/mL (6.80–10.20 nmol/L) borderline zone are sensitive to recent meals. Clinicians often check red blood cell (RBC) folate, homocysteine, and Vitamin B12 to assess longer-term tissue status.',
        highSuppNoteTitle: 'Elevated Serum Folate (> 20 ng/mL) Caveat',
        highSuppNoteBody:
          'Recent folic acid supplements, fortified foods, or multivitamins can raise serum folate above typical upper limits. Unexplained persistent elevation or high-dose use should be discussed with a physician.',
        dietRbcCaveatTitle:
          'Recent Diet Impact · Distinct from RBC Folate · Pregnancy Guidance',
        dietRbcCaveatBody:
          'Serum folate reflects recent intake and fluctuates quickly after meals; red blood cell (RBC) folate reflects ~3-month tissue stores and is a different test. Preconception and pregnancy folate requirements and dosing must follow medical advice. Lab cutoffs vary.',
        bands: {
          deficient: 'Suggests Deficiency (< 3.00 ng/mL)',
          borderline: 'Borderline Range (3.00–4.50 ng/mL)',
          sufficient: 'Usually Sufficient (> 4.50 ng/mL)',
        } as Record<FolateBand, string>,
        refSectionTitle: 'Common Serum Folate Reference Tiers',
        refSectionSubtitle:
          'Common clinical reference tiers use ~< 3.0 ng/mL as low/deficient, 3.0–4.5 ng/mL as borderline, and > 4.5 ng/mL as generally sufficient. Cutoffs differ across laboratories and guidelines; always check your lab report.',
        tableTitle: 'Serum Folate Reference Tier Table',
        colCategory: 'Tier / Category',
        colNgMl: 'ng/mL',
        colNmolL: 'nmol/L',
        colUgL: 'µg/L',
        colNote: 'Clinical Context (Reference Only)',
        rowLabels: {
          deficient: 'Suggests Deficiency',
          borderline: 'Borderline Zone',
          sufficient: 'Usually Sufficient',
        } as Record<FolateBand, string>,
        rowNotes: {
          deficient:
            'Below ~3.0 ng/mL (~6.80 nmol/L); suggests folate depletion/deficiency. Evaluate alongside RBC folate, Vitamin B12, CBC, and clinical history with a physician.',
          borderline:
            '3.0–4.5 ng/mL (6.80–10.20 nmol/L); indeterminate gray zone easily affected by recent diet. Consider RBC folate and Vitamin B12 assessment.',
          sufficient:
            'Above ~4.5 ng/mL (~10.20 nmol/L); generally adequate in non-fasting/routine screening, though recent intake can transiently elevate serum levels and pregnancy targets differ.',
        } as Record<FolateBand, string>,
        formulaSectionTitle: 'Conversion Basis & Clinical Caveats',
        caveats: [
          {
            title: 'Standard Clinical Conversion Factor (2.266)',
            desc: `Based on folic acid molecular weight (~${FOLATE_MOLECULAR_WEIGHT} g/mol): 1 ng/mL = 1 µg/L ≈ ${FOLATE_NMOL_PER_NG_ML} nmol/L (theoretical ratio 1000/${FOLATE_MOLECULAR_WEIGHT} ≈ 2.2655); inversely 1 nmol/L = 1/${FOLATE_NMOL_PER_NG_ML} ≈ ${FOLATE_NG_ML_PER_NMOL.toFixed(3)} ng/mL.`,
          },
          {
            title: 'Strongly Affected by Recent Diet',
            desc: 'A single folate-rich meal or supplement shortly before blood draw can noticeably increase serum folate, sometimes masking underlying depletion. Fasting status matters.',
          },
          {
            title: 'Not the Same as RBC Folate',
            desc: 'Serum folate reflects short-term circulating levels, whereas red blood cell (RBC) folate reflects ~120-day tissue folate stores. Their numbers and reference ranges are not interchangeable.',
          },
          {
            title: 'Pregnancy Needs & Lab Variability · Reference Only',
            desc: 'Preconception and pregnancy folate requirements and supplement dosing must follow your doctor’s advice (and check Vitamin B12 before high-dose folic acid). Lab intervals vary; this tool cannot replace medical judgment.',
          },
        ],
        reportTitle: 'DevToolBox Serum Folate Conversion Report',
        reportResultPrefix: 'Converted Serum Folate',
        reportBandPrefix: 'Reference Tier',
        reportBasisLine: `Conversion Basis: 1 ng/mL = 1 µg/L ≈ ${FOLATE_NMOL_PER_NG_ML} nmol/L (Folic Acid MW ≈ ${FOLATE_MOLECULAR_WEIGHT} g/mol)`,
        reportDisclaimer:
          'Disclaimer: Serum folate is strongly influenced by recent diet and is distinct from RBC folate; pregnancy folate needs and supplementation must follow medical advice. Reference intervals vary by lab; for reference only, cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported folate unit.',
          empty_value: 'Please enter a serum folate value.',
          invalid_value: 'Please enter a valid numeric folate value.',
          non_positive_value: 'Folate value must be greater than 0.',
          value_out_of_range: `Folate must be between ${MIN_FOLATE_NG_ML}–${MAX_FOLATE_NG_ML} ng/mL (${MIN_FOLATE_NMOL_L.toFixed(2)}–${MAX_FOLATE_NMOL_L} nmol/L, ${MIN_FOLATE_UG_L}–${MAX_FOLATE_UG_L} µg/L).`,
        } as Record<FolateErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の診断に代わるものではありません・基準範囲は検査機関により異なります',
        disclaimerBody:
          '血清葉酸の基準範囲は検査機関・測定法により異なります（目安として約 < 3.0 ng/mL で欠乏示唆、3.0–4.5 ng/mL は境界域、> 4.5 ng/mL は概ね充足）。血清葉酸は直近の食事やサプリメントの影響を大きく受け、赤血球葉酸（RBC 葉酸）とは別指標です。妊娠中・妊活中の必要量や補充については必ず医師の指示に従ってください。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          deficient_2_2ng: '2.2 ng/mL（欠乏示唆）',
          borderline_3_8ng: '3.8 ng/mL（境界域）',
          sufficient_10ng: '10 ng/mL（充足目安）',
          nmol_15: '15 nmol/L（参考例）',
          high_supp_28ug: '28 µg/L（補充後高値例）',
        } as Record<FolatePreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle: '血清葉酸 単位換算（ng/mL ↔ nmol/L ↔ µg/L）',
        unitLabel: '血清葉酸 入力単位',
        inputLabel: '血清葉酸 実測値',
        inputHint:
          unit === 'ng_ml'
            ? `有効範囲: ${MIN_FOLATE_NG_ML}–${MAX_FOLATE_NG_ML} ng/mL · 1 ng/mL = 1 µg/L ≈ ${FOLATE_NMOL_PER_NG_ML} nmol/L`
            : unit === 'nmol_l'
              ? `有効範囲: ${MIN_FOLATE_NMOL_L.toFixed(2)}–${MAX_FOLATE_NMOL_L} nmol/L · 1 nmol/L ≈ ${FOLATE_NG_ML_PER_NMOL.toFixed(3)} ng/mL`
              : `有効範囲: ${MIN_FOLATE_UG_L}–${MAX_FOLATE_UG_L} µg/L · 1 µg/L = 1 ng/mL ≈ ${FOLATE_NMOL_PER_NG_ML} nmol/L`,
        resultsTitle: '換算結果と参考区分',
        factorLabels: {
          ng_ml: `nmol/L ÷ ${FOLATE_NMOL_PER_NG_ML}`,
          nmol_l: `ng/mL × ${FOLATE_NMOL_PER_NG_ML}`,
          ug_l: '1 µg/L = 1 ng/mL',
        },
        spectrumTitle: '参考スケール (ng/mL・区間分割)',
        deficientAlertTitle: '低値・欠乏示唆域（< 3.0 ng/mL）',
        deficientAlertBody:
          '約 3.0 ng/mL（約 6.80 nmol/L）未満は葉酸欠乏を示唆することがあります。医師は赤血球葉酸、ビタミン B12（欠乏のマスクを防ぐため）、血算・食生活などを総合的に評価します。',
        borderlineAlertTitle:
          '境界域（3.0–4.5 ng/mL）：食事の影響と赤血球葉酸の併用評価',
        borderlineAlertBody:
          '3.0–4.5 ng/mL（6.80–10.20 nmol/L）は直近の食事で変動しやすい境界域です。長期的な葉酸状態を確認するには赤血球葉酸やホモシステイン・ビタミン B12 との併用評価が行われます。',
        highSuppNoteTitle: '高値域（> 20 ng/mL）の注意点',
        highSuppNoteBody:
          '葉酸サプリや強化食品の摂取後は一般的な上限を超えることがあります。高用量の葉酸補充はビタミン B12 欠乏をマスクする可能性があるため、自己判断での多量摂取は避け医師にご相談ください。',
        dietRbcCaveatTitle:
          '直近食事の影響・赤血球葉酸との違い・妊娠中の補充注意',
        dietRbcCaveatBody:
          '血清葉酸は直近の食事・サプリ摂取で速やかに変動し、組織内蓄積を反映する赤血球葉酸とは別指標です。妊娠前・妊娠中の葉酸必要量と補充量は医師の指示に従ってください。基準範囲は検査機関により異なります。',
        bands: {
          deficient: '欠乏示唆域（< 3.00 ng/mL）',
          borderline: '境界域（3.00–4.50 ng/mL）',
          sufficient: '概ね充足域（> 4.50 ng/mL）',
        } as Record<FolateBand, string>,
        refSectionTitle: '血清葉酸の一般的な参考区分と対照表',
        refSectionSubtitle:
          '一般的な目安として約 < 3.0 ng/mL が欠乏示唆、3.0–4.5 ng/mL が境界域、> 4.5 ng/mL が概ね充足とされますが、基準範囲は検査機関により異なります。検査報告書の基準値をご確認ください。',
        tableTitle: '血清葉酸 参考区分対照表',
        colCategory: '参考区分',
        colNgMl: 'ng/mL',
        colNmolL: 'nmol/L',
        colUgL: 'µg/L',
        colNote: '補足説明（参考用）',
        rowLabels: {
          deficient: '欠乏示唆域',
          borderline: '境界域',
          sufficient: '概ね充足域',
        } as Record<FolateBand, string>,
        rowNotes: {
          deficient:
            '約 < 3.0 ng/mL（< 6.80 nmol/L）。葉酸欠乏の可能性があり、医師による赤血球葉酸・ビタミン B12・血算等の確認が推奨されます。',
          borderline:
            '3.0–4.5 ng/mL（6.80–10.20 nmol/L）。直近食事で変動しやすい境界域のため、赤血球葉酸やビタミン B12 とあわせて解釈します。',
          sufficient:
            '約 > 4.5 ng/mL（> 10.20 nmol/L）。成人一般では概ね充足とみなされますが、直近の食事や補充で上昇しやすく、妊娠時の目標値は医師と確認が必要です。',
        } as Record<FolateBand, string>,
        formulaSectionTitle: '換算係数口径と臨床上の注意点',
        caveats: [
          {
            title: '標準的な臨床換算係数口径（2.266）',
            desc: `葉酸分子量（約 ${FOLATE_MOLECULAR_WEIGHT} g/mol）に基づき、1 ng/mL = 1 µg/L ≈ ${FOLATE_NMOL_PER_NG_ML} nmol/L（厳密比 1000/${FOLATE_MOLECULAR_WEIGHT} ≈ 2.2655）、逆換算 1 nmol/L = 1/${FOLATE_NMOL_PER_NG_ML} ≈ ${FOLATE_NG_ML_PER_NMOL.toFixed(3)} ng/mL を採用しています。`,
          },
          {
            title: '直近の食事・摂取の影響を受けやすい',
            desc: '採血前の食事や葉酸サプリメントにより血清葉酸値は速やかに上昇するため、空腹状態かどうかも医師の解釈に影響します。',
          },
          {
            title: '赤血球葉酸（RBC 葉酸）とは別指標',
            desc: '血清葉酸が直近の摂取状況を反映するのに対し、赤血球葉酸は過去数か月の体内貯蔵を反映する別の検査項目であり、数値の直接比較や換算はできません。',
          },
          {
            title: '妊娠中の補充は医師指導必須・検査機関差あり',
            desc: '妊娠前後の葉酸需要や補充量は医師の指導に従ってください。基準範囲は施設・測定法により異なり、本ツールは医師の判断に代わるものではありません。',
          },
        ],
        reportTitle: 'DevToolBox 血清葉酸 単位換算レポート',
        reportResultPrefix: '換算結果（血清葉酸）',
        reportBandPrefix: '参考区分',
        reportBasisLine: `換算係数口径: 1 ng/mL = 1 µg/L ≈ ${FOLATE_NMOL_PER_NG_ML} nmol/L（葉酸分子量 ≈ ${FOLATE_MOLECULAR_WEIGHT} g/mol）`,
        reportDisclaimer:
          '免責事項: 血清葉酸は直近の食事の影響を受けやすく赤血球葉酸とは別指標です。妊娠中の需要・補充は医師の指示に従ってください。基準範囲は検査機関により異なり、医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応の葉酸単位です。',
          empty_value: '血清葉酸の値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_FOLATE_NG_ML}–${MAX_FOLATE_NG_ML} ng/mL（${MIN_FOLATE_NMOL_L.toFixed(2)}–${MAX_FOLATE_NMOL_L} nmol/L、${MIN_FOLATE_UG_L}–${MAX_FOLATE_UG_L} µg/L）です。`,
        } as Record<FolateErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 参考区间因实验室而异',
      disclaimerBody:
        '血清叶酸参考区间因医院实验室与检测方法而异（常见参考约 < 3 ng/mL 提示缺乏、3–4.5 ng/mL 为临界区间、> 4.5 ng/mL 多属充足）。血清叶酸受近期饮食影响很大，且与红细胞叶酸不是同一指标（不可直接混用对比）。备孕及孕期叶酸需求与补充剂量必须遵医嘱。本工具仅供参考，不能替代医生判断。',
      presetsLabel: '快捷预设',
      presetNames: {
        deficient_2_2ng: '2.2 ng/mL（提示缺乏）',
        borderline_3_8ng: '3.8 ng/mL（临界区间）',
        sufficient_10ng: '10 ng/mL（常见充足）',
        nmol_15: '15 nmol/L（参考示例）',
        high_supp_28ug: '28 µg/L（补充后升高）',
      } as Record<FolatePreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '血清叶酸三单位双向换算（ng/mL ↔ nmol/L ↔ µg/L）',
      unitLabel: '血清叶酸输入单位',
      inputLabel: '血清叶酸实测值',
      inputHint:
        unit === 'ng_ml'
          ? `有效范围：${MIN_FOLATE_NG_ML}–${MAX_FOLATE_NG_ML} ng/mL · 1 ng/mL = 1 µg/L ≈ ${FOLATE_NMOL_PER_NG_ML} nmol/L`
          : unit === 'nmol_l'
            ? `有效范围：${MIN_FOLATE_NMOL_L.toFixed(2)}–${MAX_FOLATE_NMOL_L} nmol/L · 1 nmol/L ≈ ${FOLATE_NG_ML_PER_NMOL.toFixed(3)} ng/mL`
            : `有效范围：${MIN_FOLATE_UG_L}–${MAX_FOLATE_UG_L} µg/L · 1 µg/L = 1 ng/mL ≈ ${FOLATE_NMOL_PER_NG_ML} nmol/L`,
      resultsTitle: '换算结果与参考分级定位',
      factorLabels: {
        ng_ml: `nmol/L ÷ ${FOLATE_NMOL_PER_NG_ML}`,
        nmol_l: `ng/mL × ${FOLATE_NMOL_PER_NG_ML}`,
        ug_l: '1 µg/L = 1 ng/mL',
      },
      spectrumTitle: '参考刻度 (ng/mL·分段刻度)',
      deficientAlertTitle: '提示缺乏区间（< 3 ng/mL）',
      deficientAlertBody:
        '血清叶酸低于约 3 ng/mL（约 6.80 nmol/L）常提示叶酸缺乏可能。医生通常会结合红细胞叶酸、维生素 B12（避免单纯大剂量补叶酸掩盖 B12 缺乏）、血常规与饮食吸收情况综合评估，请勿自行盲目用药。',
      borderlineAlertTitle:
        '临界参考区间（3–4.5 ng/mL）：受近期饮食影响大，建议结合其他指标',
      borderlineAlertBody:
        '3–4.5 ng/mL（约 6.80–10.20 nmol/L）处于临界灰区，极易受采血前数日饮食或补充剂影响。临床常结合红细胞叶酸、同型半胱氨酸及维生素 B12 共同判断体内真实叶酸储备。',
      highSuppNoteTitle: '明显升高（> 20 ng/mL）常见提示',
      highSuppNoteBody:
        '口服叶酸补充剂、复合维生素或强化食品后，血清叶酸常明显高于常规参考上限。长期大剂量补充叶酸可能掩盖维生素 B12 缺乏，如有备孕/孕期或用药需求请遵医嘱。',
      dietRbcCaveatTitle:
        '近期饮食影响大 · 与红细胞叶酸不同 · 孕期补充须遵医嘱',
      dietRbcCaveatBody:
        '血清叶酸仅反映近期摄入与循环水平，单次进食富含叶酸食物即可明显升高；红细胞叶酸反映近 3 个月组织储备，两者不是同一指标。备孕与孕期叶酸需求及补充方案须遵医嘱，各实验室参考区间存在差异。',
      bands: {
        deficient: '提示缺乏区间（< 3.00 ng/mL）',
        borderline: '临界参考区间（3.00–4.50 ng/mL）',
        sufficient: '多属充足区间（> 4.50 ng/mL）',
      } as Record<FolateBand, string>,
      refSectionTitle: '血清叶酸常见参考分级与对照表',
      refSectionSubtitle:
        '常见临床参考一般以约 < 3 ng/mL 提示缺乏、3–4.5 ng/mL 为临界、> 4.5 ng/mL 多属充足（因实验室检测方法与人群而异，请以化验单所附参考区间为准）。',
      tableTitle: '血清叶酸常见参考分级对照表',
      colCategory: '参考分级',
      colNgMl: 'ng/mL',
      colNmolL: 'nmol/L',
      colUgL: 'µg/L',
      colNote: '临床提示（仅供参考）',
      rowLabels: {
        deficient: '提示缺乏',
        borderline: '临界区间',
        sufficient: '多属充足',
      } as Record<FolateBand, string>,
      rowNotes: {
        deficient:
          '约 < 3 ng/mL（< 6.80 nmol/L），多提示叶酸缺乏可能，建议结合红细胞叶酸、维生素 B12、血常规与膳食情况由医生评估。',
        borderline:
          '3–4.5 ng/mL（6.80–10.20 nmol/L）临界区间，受近期饮食影响较大，必要时结合红细胞叶酸与同型半胱氨酸进一步判断。',
        sufficient:
          '约 > 4.5 ng/mL（> 10.20 nmol/L），一般成人多属充足；但近期进食或补充剂会抬高血清数值，备孕及孕期目标值须遵医嘱。',
      } as Record<FolateBand, string>,
      formulaSectionTitle: '换算系数口径与临床注意事项',
      caveats: [
        {
          title: '换算系数口径（1 ng/mL = 1 µg/L ≈ 2.266 nmol/L）',
          desc: `按叶酸分子量约 ${FOLATE_MOLECULAR_WEIGHT} g/mol 取临床标准换算系数：1 ng/mL = 1 µg/L ≈ ${FOLATE_NMOL_PER_NG_ML} nmol/L（理论比值 1000/${FOLATE_MOLECULAR_WEIGHT} ≈ 2.2655）；反向 1 nmol/L = 1/${FOLATE_NMOL_PER_NG_ML} ≈ ${FOLATE_NG_ML_PER_NMOL.toFixed(3)} ng/mL。`,
        },
        {
          title: '血清叶酸受近期饮食影响大',
          desc: '采血前几天进食深绿色蔬菜、动物肝脏或含叶酸补充剂，均可使血清叶酸迅速升高，因此单次非空腹血清值未必反映长期叶酸状态。',
        },
        {
          title: '与红细胞叶酸（RBC Folate）不是同一指标',
          desc: '血清叶酸反映短期循环水平，红细胞叶酸反映红细胞寿命周期（约 120 天）内的组织叶酸储备，两者参考范围与临床意义不同，不可直接替代或等量换算。',
        },
        {
          title: '孕期需求与补充须遵医嘱 · 参考区间因实验室而异',
          desc: '备孕与孕期对叶酸的需求显著提高，具体补充剂量及是否合并其他营养素须遵医嘱（避免自行大剂量补充掩盖 B12 缺乏）。各医院参考区间不同，仅供参考，不能替代医生判断。',
        },
      ],
      reportTitle: 'DevToolBox 血清叶酸单位换算报告',
      reportResultPrefix: '血清叶酸换算结果',
      reportBandPrefix: '参考分级定位',
      reportBasisLine: `换算系数口径：1 ng/mL = 1 µg/L ≈ ${FOLATE_NMOL_PER_NG_ML} nmol/L（叶酸分子量 ≈ ${FOLATE_MOLECULAR_WEIGHT} g/mol）`,
      reportDisclaimer:
        '免责声明：血清叶酸受近期饮食影响大，且与红细胞叶酸不是同一指标；孕期需求与补充须遵医嘱。参考区间因实验室而异，仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的叶酸单位。',
        empty_value: '请输入血清叶酸数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '血清叶酸数值必须大于 0。',
        value_out_of_range: `请输入有效范围：${MIN_FOLATE_NG_ML}–${MAX_FOLATE_NG_ML} ng/mL（${MIN_FOLATE_NMOL_L.toFixed(2)}–${MAX_FOLATE_NMOL_L} nmol/L，${MIN_FOLATE_UG_L}–${MAX_FOLATE_UG_L} µg/L）。`,
      } as Record<FolateErrorCode, string>,
    }
  }, [language, unit])

  const handleUnitSwitch = (nextUnit: FolateUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertFolate(parsed, unit, nextUnit)
      setValue(formatInputForUnit(converted))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: FolatePreset) => {
    setUnit(preset.unit)
    setValue(preset.value)
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
  }

  const gaugePct = useMemo(() => {
    if (!data) return 0
    return computeGaugePct(data.rawNgMl)
  }, [data])

  const reportText = useMemo(() => {
    if (!data) return ''
    return [
      ui.reportTitle,
      '------------------------------',
      `${ui.reportResultPrefix}:`,
      `  ng/mL:  ${data.ngMl.toFixed(2)} ng/mL`,
      `  nmol/L: ${data.nmolL.toFixed(2)} nmol/L`,
      `  µg/L:   ${data.ugL.toFixed(2)} µg/L`,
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
                {FOLATE_UNIT_OPTIONS.map(opt => (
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
                htmlFor="folate-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="folate-value-input"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {FOLATE_UNIT_OPTIONS.find(u => u.id === unit)?.label}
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
                      unit === 'ng_ml'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      ng/mL
                    </div>
                    <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.ngMl.toFixed(2)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.ng_ml}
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
                </div>

                {/* Spectrum Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span>{ui.spectrumTitle}</span>
                    <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                      {data.ngMl.toFixed(2)} ng/mL ({data.nmolL.toFixed(2)}{' '}
                      nmol/L · {data.ugL.toFixed(2)} µg/L)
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
                      {ui.dietRbcCaveatTitle}
                    </div>
                    <p className="leading-relaxed">
                      {ui.dietRbcCaveatBody}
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
                    <th className="py-2 pr-3 font-medium">{ui.colNgMl}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colNmolL}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colUgL}</th>
                    <th className="py-2 font-medium">{ui.colNote}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                  {FOLATE_REFERENCE_RANGES.map(row => {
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
                          {row.ngMlRange}
                        </td>
                        <td className="py-2.5 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                          {row.nmolLRange}
                        </td>
                        <td className="py-2.5 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                          {row.ugLRange}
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
