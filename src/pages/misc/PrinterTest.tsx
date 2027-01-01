import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  ALL_PATTERN_IDS,
  DEFAULT_GRAYSCALE_STEPS,
  DEFAULT_MARGIN_MM,
  DEFAULT_SCALE_PERCENT,
  GRAYSCALE_STEP_PRESETS,
  MARGIN_PRESETS_MM,
  MAX_MARGIN_MM,
  MIN_MARGIN_MM,
  MONO_PATTERN_IDS,
  PAPER_SIZES,
  PRINTER_PATTERNS,
  type PaperOrientation,
  type PaperSizeId,
  type PatternId,
  type RulerUnit,
  buildColorBars,
  buildDynamicPageCss,
  buildLineWidthSteps,
  buildSolidColorPatches,
  buildTextSizeSamples,
  estimatePrintMarginsAndScale,
  generateGrayscaleRamp,
  generateRulerTicks,
  normalizeSelectedPatterns,
} from '../../lib/printerTest'
import {
  AlertTriangle,
  Check,
  Copy,
  Info,
  Printer,
  RotateCcw,
  Ruler,
  ShieldCheck,
} from 'lucide-react'

interface LocaleStrings {
  privacyNote: string
  disclaimerTitle: string
  disclaimerBody: string
  controlsTitle: string
  paperSizeLabel: string
  orientationLabel: string
  portrait: string
  landscape: string
  marginLabel: string
  marginUnit: string
  rulerUnitLabel: string
  mmLabel: string
  inchLabel: string
  grayscaleStepsLabel: string
  scaleEstimateLabel: string
  scaleEstimateHint: string
  showHeaderStampLabel: string
  patternsTitle: string
  presetAll: string
  presetMono: string
  presetColor: string
  printBtn: string
  copySpecsBtn: string
  copiedBtn: string
  resetBtn: string
  noPatternSelected: string
  printHint: string
  statsTitle: string
  paperDimLabel: string
  contentAreaLabel: string
  printableRatioLabel: string
  fitScaleLabel: string
  edgeClipWarning: string
  overflowWarning: string
  clampedMarginHint: string
  previewTitle: string
  previewSub: string
  sheetTitle: string
  sheetSubtitle: string
  sectionSolid: string
  sectionGrayscale: string
  sectionColorBars: string
  sectionLinesText: string
  sectionRuler: string
  textSampleLine: string
  lineWidthLabel: string
  alignmentLabel: string
  rulerNote: string
  checkNoStreaks: string
  checkColors: string
  checkFineLines: string
  checkMargins: string
  sheetFooterTip: string
  guideTitle: string
  guides: { title: string; body: string }[]
}

const TEXT: Record<Language, LocaleStrings> = {
  'zh-CN': {
    privacyNote:
      '100% 浏览器本地纯前端矢量生成，零外部素材、零数据上传、零持久化（不保存任何设置或记录，不写入 localStorage）。',
    disclaimerTitle: '打印前提示：建议先用普通纸试打',
    disclaimerBody:
      '实际打印效果取决于打印机硬件、墨水/碳粉余量、纸张材质及驱动设置。调用打印时请将缩放设为「100% / 实际大小」、开启「背景图形」，并关闭浏览器「页眉和页脚」以获得准确色块与标尺尺寸。',
    controlsTitle: '测试页参数',
    paperSizeLabel: '纸张规格',
    orientationLabel: '打印方向',
    portrait: '纵向',
    landscape: '横向',
    marginLabel: '页边距 (mm)',
    marginUnit: 'mm',
    rulerUnitLabel: '标尺单位',
    mmLabel: '毫米 (mm)',
    inchLabel: '英寸 (in)',
    grayscaleStepsLabel: '灰阶阶梯数',
    scaleEstimateLabel: '缩放预估检查 (%)',
    scaleEstimateHint: '仅用于估算内容是否超出纸张或需要缩小；打印时请尽量保持 100%。',
    showHeaderStampLabel: '在测试页顶部打印规格与时间戳',
    patternsTitle: '测试图案组合',
    presetAll: '全部',
    presetMono: '仅黑白',
    presetColor: '仅彩色',
    printBtn: '打印测试页',
    copySpecsBtn: '复制规格摘要',
    copiedBtn: '已复制',
    resetBtn: '重置',
    noPatternSelected: '请至少选择一项测试图案后再打印。',
    printHint: '打印时仅输出右侧测试页区域，自动隐藏导航栏、侧边栏与控制面板。',
    statsTitle: '版面与边距估算',
    paperDimLabel: '纸张尺寸',
    contentAreaLabel: '可打印内容区',
    printableRatioLabel: '可用面积占比',
    fitScaleLabel: '安全区建议缩放',
    edgeClipWarning: '当前边距小于常见打印机不可打印边缘（约 4.2 mm），四边标尺或边框可能被裁切。',
    overflowWarning: '按当前缩放比例预估，内容将超出纸张范围，建议调回 100% 或增大页边距。',
    clampedMarginHint: '输入值已自动钳制到安全范围内。',
    previewTitle: '测试页实时预览',
    previewSub: '所见即所得矢量排版，打印输出保持白底黑字与原始色值',
    sheetTitle: '打印机综合测试页',
    sheetSubtitle: 'DevToolBox · 纯本地矢量测试页',
    sectionSolid: '1. 纯色块（CMYK / RGB / 50% 灰）',
    sectionGrayscale: '2. 灰阶阶梯',
    sectionColorBars: '3. CMYK / RGB 浓度色条（100% – 10%）',
    sectionLinesText: '4. 细线与文字清晰度',
    sectionRuler: '5. 校准标尺（请以 100% 打印后用直尺实测）',
    textSampleLine: '清晰度测试 Clarity Check 0123456789 #@%&+=',
    lineWidthLabel: '线宽阶梯 (pt / mm)',
    alignmentLabel: '对角与十字对齐线',
    rulerNote: '100% 实际大小打印时，上方与下方刻度可与物理直尺核对缩放偏差。',
    checkNoStreaks: '色块无白条/横纹',
    checkColors: '颜色还原正常',
    checkFineLines: '细线与小字清晰',
    checkMargins: '四边标尺未被裁切',
    sheetFooterTip: '实际效果取决于打印机与驱动设置 · 建议先用普通纸试打 · 不保存任何用户数据',
    guideTitle: '如何看懂打印机测试页？',
    guides: [
      {
        title: '色块出现白线或断层',
        body: '通常是喷墨打印头堵塞或激光鼓/粉盒局部不均所致，可先在驱动中执行「喷嘴检查」或「打印头清洗」。',
      },
      {
        title: '灰阶或浅色块分不开',
        body: '若 10% 浅色块消失或 90%–100% 糊成一片，请检查是否开启了「省墨/草稿模式」，或更换纸张类型设置。',
      },
      {
        title: '标尺实际长度不对',
        body: '用物理直尺测量刻度若偏短，多半是打印对话框勾选了「适合页面」。请改选「100% / 实际大小」并重新试打。',
      },
    ],
  },
  'en-US': {
    privacyNote:
      '100% client-side vector rendering in your browser. Zero external assets, zero uploads, and zero persistence (no settings saved, no localStorage writes).',
    disclaimerTitle: 'Before printing: test on plain paper first',
    disclaimerBody:
      'Actual output depends on your printer hardware, ink/toner levels, paper stock, and driver settings. Set Scale to "100% / Actual size", enable "Background graphics", and turn off browser "Headers and footers" for accurate color blocks and ruler measurements.',
    controlsTitle: 'Test Page Settings',
    paperSizeLabel: 'Paper Size',
    orientationLabel: 'Orientation',
    portrait: 'Portrait',
    landscape: 'Landscape',
    marginLabel: 'Margin (mm)',
    marginUnit: 'mm',
    rulerUnitLabel: 'Ruler Unit',
    mmLabel: 'Millimeters (mm)',
    inchLabel: 'Inches (in)',
    grayscaleStepsLabel: 'Grayscale Steps',
    scaleEstimateLabel: 'Scale Check (%)',
    scaleEstimateHint: 'Estimates fit/overflow at a given print scale; keep 100% when printing.',
    showHeaderStampLabel: 'Print spec summary & timestamp on sheet',
    patternsTitle: 'Patterns Included',
    presetAll: 'All',
    presetMono: 'Mono Only',
    presetColor: 'Color Only',
    printBtn: 'Print Test Page',
    copySpecsBtn: 'Copy Specs',
    copiedBtn: 'Copied',
    resetBtn: 'Reset',
    noPatternSelected: 'Select at least one test pattern before printing.',
    printHint: 'Only the test sheet prints; sidebar, navigation, and controls are hidden automatically.',
    statsTitle: 'Layout & Margin Estimate',
    paperDimLabel: 'Paper Size',
    contentAreaLabel: 'Printable Area',
    printableRatioLabel: 'Usable Ratio',
    fitScaleLabel: 'Suggested Safe Scale',
    edgeClipWarning:
      'Margin is smaller than a typical unprintable edge (~4.2 mm). Outer borders or ticks may be clipped.',
    overflowWarning:
      'At this scale estimate, content exceeds the paper bounds. Return to 100% or increase margins.',
    clampedMarginHint: 'Input was clamped to the safe supported range.',
    previewTitle: 'Live Test Sheet Preview',
    previewSub: 'Vector layout rendered on pure white paper background for accurate print output',
    sheetTitle: 'Printer Test Page',
    sheetSubtitle: 'DevToolBox · Client-Side Vector Test Sheet',
    sectionSolid: '1. Solid Color Blocks (CMYK / RGB / 50% Gray)',
    sectionGrayscale: '2. Grayscale Step Ramp',
    sectionColorBars: '3. CMYK / RGB Density Bars (100% – 10%)',
    sectionLinesText: '4. Fine Lines & Text Sharpness',
    sectionRuler: '5. Calibration Ruler (Print at 100% & verify with a physical ruler)',
    textSampleLine: 'Sharpness Check 0123456789 AaBbCc #@%&+=',
    lineWidthLabel: 'Line Width Ladder (pt / mm)',
    alignmentLabel: 'Diagonal & Crosshair Alignment',
    rulerNote: 'When printed at 100% Actual Size, measure these ticks against a physical ruler.',
    checkNoStreaks: 'No streaks or bands',
    checkColors: 'Accurate colors',
    checkFineLines: 'Crisp fine lines & text',
    checkMargins: 'Margins unclipped',
    sheetFooterTip: 'Output depends on printer & driver settings · Test on plain paper first · Nothing stored',
    guideTitle: 'How to read your printed test page',
    guides: [
      {
        title: 'White lines or banding in solid blocks',
        body: 'Often caused by clogged ink nozzles or uneven toner distribution. Try running your driver’s nozzle check or head cleaning routine.',
      },
      {
        title: 'Grayscale or light tints blend together',
        body: 'If 10% tints vanish or 90%–100% crush to black, verify draft/toner-saver mode is off and paper type matches your loaded stock.',
      },
      {
        title: 'Ruler ticks do not match a physical ruler',
        body: 'Shrunk ticks usually mean "Fit to page" is enabled in the print dialog. Switch to "100% / Actual size" and reprint.',
      },
    ],
  },
  'ja-JP': {
    privacyNote:
      'ブラウザ内で完結する純フロントエンドのベクター生成。外部素材・送信・永続保存（localStorage 書込み）は一切ありません。',
    disclaimerTitle: '印刷前の注意：まず普通紙で試し刷りしてください',
    disclaimerBody:
      '実際の印刷結果はプリンター本体・インク／トナー残量・用紙・ドライバー設定に依存します。印刷時は倍率を「100%／実際のサイズ」にし、「背景のグラフィック」を有効、ブラウザの「ヘッダーとフッター」を無効にすると正確な色と目盛りで印刷できます。',
    controlsTitle: 'テストページ設定',
    paperSizeLabel: '用紙サイズ',
    orientationLabel: '印刷の向き',
    portrait: '縦',
    landscape: '横',
    marginLabel: '余白 (mm)',
    marginUnit: 'mm',
    rulerUnitLabel: '定規の単位',
    mmLabel: 'ミリメートル (mm)',
    inchLabel: 'インチ (in)',
    grayscaleStepsLabel: 'グレースケール段数',
    scaleEstimateLabel: '倍率シミュレーション (%)',
    scaleEstimateHint: 'はみ出し確認用の推定値です。実印刷時は 100% を推奨します。',
    showHeaderStampLabel: '上部に仕様と日時を印刷する',
    patternsTitle: 'テストパターン選択',
    presetAll: 'すべて',
    presetMono: 'モノクロのみ',
    presetColor: 'カラーのみ',
    printBtn: 'テストページを印刷',
    copySpecsBtn: '仕様をコピー',
    copiedBtn: 'コピー済',
    resetBtn: 'リセット',
    noPatternSelected: '印刷する前に少なくとも 1 つのパターンを選択してください。',
    printHint: '印刷時は右側のテストページ領域のみ出力し、ナビゲーションや操作パネルは自動で非表示になります。',
    statsTitle: 'レイアウト・余白の推定',
    paperDimLabel: '用紙サイズ',
    contentAreaLabel: '印刷可能領域',
    printableRatioLabel: '有効面積比率',
    fitScaleLabel: '安全領域推奨倍率',
    edgeClipWarning:
      '現在の余白は一般的な印刷不可領域（約 4.2 mm）未満のため、外枠や目盛りが欠ける恐れがあります。',
    overflowWarning:
      'この倍率推定では用紙サイズからはみ出します。100% に戻すか余白を広げてください。',
    clampedMarginHint: '入力値は安全な範囲に自動調整されました。',
    previewTitle: 'テストページ プレビュー',
    previewSub: 'ダークモード中でも白背景・原色のベクター形式で正確に印刷されます',
    sheetTitle: 'プリンター総合テストページ',
    sheetSubtitle: 'DevToolBox · ローカルベクターテストシート',
    sectionSolid: '1. ベタ色ブロック（CMYK / RGB / 50% グレー）',
    sectionGrayscale: '2. グレースケール階段',
    sectionColorBars: '3. CMYK / RGB 濃度カラーバー（100% – 10%）',
    sectionLinesText: '4. 細線・文字シャープネス',
    sectionRuler: '5. キャリブレーション定規（100% 印刷後に定規で実測）',
    textSampleLine: '鮮鋭度テスト Sharpness 0123456789 #@%&+=',
    lineWidthLabel: '線幅サンプル (pt / mm)',
    alignmentLabel: '対角・十字アライメント線',
    rulerNote: '100% 実寸で印刷し、物理定規で目盛りを比較して縮小補正の有無を確認できます。',
    checkNoStreaks: 'スジ・白抜けなし',
    checkColors: '発色バランス良好',
    checkFineLines: '細線・小文字が鮮明',
    checkMargins: '四辺の欠けなし',
    sheetFooterTip: '結果はプリンター・ドライバー設定に依存します · 普通紙での試し刷り推奨 · データ保存なし',
    guideTitle: 'テストページの見方',
    guides: [
      {
        title: '色ブロックに白スジ・ムラが出る',
        body: 'ノズルの目詰まりやトナーの偏りが原因の場合があります。ドライバーのノズルチェックやヘッドクリーニングをお試しください。',
      },
      {
        title: 'グレースケールや淡い色の境目が分からない',
        body: '10% が消えたり 90%〜100% が潰れる場合は、省トナー／ドラフト設定がオンになっていないか、用紙種類設定が合っているか確認してください。',
      },
      {
        title: '定規の目盛りが実物と合わない',
        body: '短く印刷されている場合は「用紙に合わせる」縮小が働いている可能性が高いです。「100%／実際のサイズ」に変更して再印刷してください。',
      },
    ],
  },
}

const BASE_PRINT_CSS = `
@media print {
  html, body, #root, main {
    height: auto !important;
    min-height: 0 !important;
    overflow: visible !important;
    background: #ffffff !important;
    color: #111827 !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  body:has(#printer-test-print-area) .h-screen,
  body:has(#printer-test-print-area) .overflow-hidden {
    height: auto !important;
    overflow: visible !important;
    display: block !important;
  }
  body:has(#printer-test-print-area) aside,
  body:has(#printer-test-print-area) header,
  body:has(#printer-test-print-area) footer,
  body:has(#printer-test-print-area) nav,
  body:has(#printer-test-print-area) .printer-no-print {
    display: none !important;
  }
  body:has(#printer-test-print-area) main {
    padding: 0 !important;
    margin: 0 !important;
  }
  body:has(#printer-test-print-area) main > div {
    max-width: none !important;
    margin: 0 !important;
    padding: 0 !important;
  }
  body:has(#printer-test-print-area) main > div > div > :not(.flex-1) {
    display: none !important;
  }
  body:has(#printer-test-print-area) .printer-preview-shell {
    padding: 0 !important;
    border: none !important;
    background: #ffffff !important;
    box-shadow: none !important;
    display: block !important;
  }
  body:has(#printer-test-print-area) .printer-sheet-frame {
    box-shadow: none !important;
    border: none !important;
    border-radius: 0 !important;
    max-width: none !important;
    width: 100% !important;
    aspect-ratio: auto !important;
    padding: 0 !important;
  }
  #printer-test-print-area {
    width: 100% !important;
    max-width: none !important;
    min-height: 0 !important;
    padding: 0 !important;
    margin: 0 !important;
    background: #ffffff !important;
    color: #111827 !important;
    box-shadow: none !important;
    border: none !important;
    break-inside: avoid;
    page-break-inside: avoid;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  #printer-test-print-area * {
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
}
`

export default function PrinterTest() {
  const { language } = useI18n()
  const t = TEXT[language] ?? TEXT['zh-CN']

  const [paperId, setPaperId] = useState<PaperSizeId>('a4')
  const [orientation, setOrientation] = useState<PaperOrientation>('portrait')
  const [marginInput, setMarginInput] = useState<string>(String(DEFAULT_MARGIN_MM))
  const [scaleInput, setScaleInput] = useState<string>(String(DEFAULT_SCALE_PERCENT))
  const [rulerUnit, setRulerUnit] = useState<RulerUnit>('mm')
  const [grayscaleSteps, setGrayscaleSteps] = useState<number>(DEFAULT_GRAYSCALE_STEPS)
  const [showHeaderStamp, setShowHeaderStamp] = useState<boolean>(true)
  const [selectedPatterns, setSelectedPatterns] = useState<PatternId[]>([...ALL_PATTERN_IDS])
  const [copied, setCopied] = useState(false)

  const estimate = useMemo(
    () =>
      estimatePrintMarginsAndScale({
        paperId,
        orientation,
        marginMm: marginInput,
        scalePercent: scaleInput,
      }),
    [paperId, orientation, marginInput, scaleInput]
  )

  const dynamicPageCss = useMemo(
    () => buildDynamicPageCss(paperId, orientation, estimate.clampedMarginMm),
    [paperId, orientation, estimate.clampedMarginMm]
  )

  const activeSet = useMemo(() => new Set<PatternId>(selectedPatterns), [selectedPatterns])
  const solidPatches = useMemo(() => buildSolidColorPatches(), [])
  const grayscaleRamp = useMemo(() => generateGrayscaleRamp(grayscaleSteps), [grayscaleSteps])
  const colorBars = useMemo(() => buildColorBars(), [])
  const lineSteps = useMemo(() => buildLineWidthSteps(), [])
  const textSamples = useMemo(() => buildTextSizeSamples(), [])

  const horizontalRulerLengthMm = useMemo(
    () => Math.min(estimate.contentWidthMm, rulerUnit === 'mm' ? 180 : 177.8),
    [estimate.contentWidthMm, rulerUnit]
  )
  const horizontalTicks = useMemo(
    () => generateRulerTicks(horizontalRulerLengthMm, rulerUnit),
    [horizontalRulerLengthMm, rulerUnit]
  )

  const isLandscape = estimate.paper.orientation === 'landscape'
  const printableAreaPct = (estimate.printableAreaRatio * 100).toFixed(1)
  const timestamp = useMemo(() => {
    const now = new Date()
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`
  }, [paperId, orientation, marginInput, rulerUnit, grayscaleSteps, selectedPatterns])

  const togglePattern = (id: PatternId) => {
    setSelectedPatterns((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id)
      }
      return normalizeSelectedPatterns([...prev, id])
    })
  }

  const handlePrint = () => {
    if (selectedPatterns.length === 0) return
    window.print()
  }

  const handleReset = () => {
    setPaperId('a4')
    setOrientation('portrait')
    setMarginInput(String(DEFAULT_MARGIN_MM))
    setScaleInput(String(DEFAULT_SCALE_PERCENT))
    setRulerUnit('mm')
    setGrayscaleSteps(DEFAULT_GRAYSCALE_STEPS)
    setShowHeaderStamp(true)
    setSelectedPatterns([...ALL_PATTERN_IDS])
    setCopied(false)
  }

  const handleCopySpecs = async () => {
    const patternNames = PRINTER_PATTERNS.filter((p) => activeSet.has(p.id))
      .map((p) => p.labels[language] ?? p.labels['zh-CN'])
      .join(', ')
    const lines = [
      `${t.sheetTitle} (${t.sheetSubtitle})`,
      `${t.paperDimLabel}: ${estimate.paper.id.toUpperCase()} (${estimate.paper.orientation}) ${estimate.paper.widthMm} x ${estimate.paper.heightMm} mm (${estimate.paper.widthIn} x ${estimate.paper.heightIn} in)`,
      `${t.marginLabel}: ${estimate.clampedMarginMm} mm`,
      `${t.contentAreaLabel}: ${estimate.contentWidthMm} x ${estimate.contentHeightMm} mm (${estimate.contentWidthIn} x ${estimate.contentHeightIn} in)`,
      `${t.printableRatioLabel}: ${printableAreaPct}%`,
      `${t.scaleEstimateLabel}: ${estimate.clampedScalePercent}% (${t.fitScaleLabel}: ${estimate.fitScalePercent}%)`,
      `${t.rulerUnitLabel}: ${rulerUnit}`,
      `${t.patternsTitle}: ${patternNames || '-'}`,
    ]
    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard API may be unavailable in restricted contexts.
    }
  }

  return (
    <ToolPage>
      <style>{`${BASE_PRINT_CSS}\n@media print {\n  ${dynamicPageCss}\n}`}</style>

      <div className="space-y-5">
        {/* Privacy note */}
        <div className="printer-no-print flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-xs text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>{t.privacyNote}</span>
        </div>

        {/* Driver / plain paper tip */}
        <div className="printer-no-print flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs leading-relaxed text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <p className="font-semibold">{t.disclaimerTitle}</p>
            <p className="mt-0.5 opacity-90">{t.disclaimerBody}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[340px_1fr]">
          {/* Controls Panel */}
          <div className="printer-no-print space-y-5">
            <div className="card space-y-5 p-5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                  <Printer className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                  {t.controlsTitle}
                </h2>
                <button type="button" onClick={handleReset} className="btn-ghost btn-sm">
                  <RotateCcw className="h-3.5 w-3.5" />
                  {t.resetBtn}
                </button>
              </div>

              {/* Paper size */}
              <div>
                <label className="label text-xs">{t.paperSizeLabel}</label>
                <select
                  value={paperId}
                  onChange={(e) => setPaperId(e.target.value as PaperSizeId)}
                  className="select-field w-full text-sm"
                >
                  {PAPER_SIZES.map((spec) => (
                    <option key={spec.id} value={spec.id}>
                      {spec.label[language] ?? spec.label['zh-CN']}
                    </option>
                  ))}
                </select>
              </div>

              {/* Orientation & Ruler unit */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="label text-xs">{t.orientationLabel}</span>
                  <div className="grid grid-cols-2 gap-1 rounded-lg border bg-gray-50 p-1 dark:bg-gray-950">
                    {(['portrait', 'landscape'] as const).map((orient) => (
                      <button
                        key={orient}
                        type="button"
                        onClick={() => setOrientation(orient)}
                        className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                          orientation === orient
                            ? 'bg-brand-600 text-white shadow-sm'
                            : 'text-gray-600 hover:bg-gray-200/60 dark:text-gray-300 dark:hover:bg-gray-800'
                        }`}
                      >
                        {orient === 'portrait' ? t.portrait : t.landscape}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="label text-xs">{t.rulerUnitLabel}</span>
                  <div className="grid grid-cols-2 gap-1 rounded-lg border bg-gray-50 p-1 dark:bg-gray-950">
                    {(['mm', 'inch'] as const).map((unit) => (
                      <button
                        key={unit}
                        type="button"
                        onClick={() => setRulerUnit(unit)}
                        className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                          rulerUnit === unit
                            ? 'bg-brand-600 text-white shadow-sm'
                            : 'text-gray-600 hover:bg-gray-200/60 dark:text-gray-300 dark:hover:bg-gray-800'
                        }`}
                      >
                        {unit === 'mm' ? 'mm' : 'inch'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Margins */}
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="label mb-0 text-xs">{t.marginLabel}</label>
                  <span className="font-mono text-xs text-gray-500">
                    {estimate.clampedMarginMm} {t.marginUnit}
                  </span>
                </div>
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {MARGIN_PRESETS_MM.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setMarginInput(String(preset))}
                      className={`rounded-md border px-2 py-1 font-mono text-xs transition-colors ${
                        estimate.clampedMarginMm === preset
                          ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-950/40 dark:text-brand-300'
                          : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min={MIN_MARGIN_MM}
                  max={MAX_MARGIN_MM}
                  step={0.5}
                  value={marginInput}
                  onChange={(e) => setMarginInput(e.target.value)}
                  className="input-field font-mono text-xs"
                />
                {estimate.wasMarginClamped && (
                  <p className="mt-1 text-[11px] text-amber-600 dark:text-amber-400">
                    {t.clampedMarginHint}
                  </p>
                )}
              </div>

              {/* Scale estimate & Grayscale steps */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label text-xs">{t.scaleEstimateLabel}</label>
                  <input
                    type="number"
                    min={25}
                    max={200}
                    step={5}
                    value={scaleInput}
                    onChange={(e) => setScaleInput(e.target.value)}
                    className="input-field font-mono text-xs"
                  />
                </div>
                <div>
                  <span className="label text-xs">{t.grayscaleStepsLabel}</span>
                  <div className="grid grid-cols-3 gap-1 rounded-lg border bg-gray-50 p-1 dark:bg-gray-950">
                    {GRAYSCALE_STEP_PRESETS.map((step) => (
                      <button
                        key={step}
                        type="button"
                        onClick={() => setGrayscaleSteps(step)}
                        className={`rounded-md py-1.5 font-mono text-xs font-medium transition-colors ${
                          grayscaleSteps === step
                            ? 'bg-brand-600 text-white shadow-sm'
                            : 'text-gray-600 hover:bg-gray-200/60 dark:text-gray-300 dark:hover:bg-gray-800'
                        }`}
                      >
                        {step}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <p className="-mt-3 text-[11px] text-gray-500 dark:text-gray-400">
                {t.scaleEstimateHint}
              </p>

              {/* Patterns selection */}
              <div className="space-y-2 border-t pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="label mb-0 text-xs">{t.patternsTitle}</span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => setSelectedPatterns([...ALL_PATTERN_IDS])}
                      className="rounded border px-2 py-0.5 text-[11px] text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
                    >
                      {t.presetAll}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedPatterns([...MONO_PATTERN_IDS])}
                      className="rounded border px-2 py-0.5 text-[11px] text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
                    >
                      {t.presetMono}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedPatterns(['solid-blocks', 'color-bars'])}
                      className="rounded border px-2 py-0.5 text-[11px] text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
                    >
                      {t.presetColor}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  {PRINTER_PATTERNS.map((pattern) => {
                    const checked = activeSet.has(pattern.id)
                    return (
                      <label
                        key={pattern.id}
                        className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 text-xs transition-colors ${
                          checked
                            ? 'border-brand-400/70 bg-brand-50/50 dark:border-brand-700/70 dark:bg-brand-950/20'
                            : 'hover:bg-gray-50 dark:hover:bg-gray-800/50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => togglePattern(pattern.id)}
                          className="mt-0.5 h-3.5 w-3.5 rounded accent-brand-600"
                        />
                        <div className="min-w-0">
                          <div className="font-medium text-gray-900 dark:text-gray-100">
                            {pattern.labels[language] ?? pattern.labels['zh-CN']}
                          </div>
                          <div className="mt-0.5 text-[11px] text-gray-500 dark:text-gray-400">
                            {pattern.purpose[language] ?? pattern.purpose['zh-CN']}
                          </div>
                        </div>
                      </label>
                    )
                  })}
                </div>

                <label className="flex cursor-pointer items-center gap-2 pt-1 text-xs text-gray-700 dark:text-gray-300">
                  <input
                    type="checkbox"
                    checked={showHeaderStamp}
                    onChange={(e) => setShowHeaderStamp(e.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-brand-600"
                  />
                  <span>{t.showHeaderStampLabel}</span>
                </label>
              </div>

              {/* Action buttons */}
              <div className="space-y-2 border-t pt-4">
                <button
                  type="button"
                  onClick={handlePrint}
                  disabled={selectedPatterns.length === 0}
                  className="btn-primary w-full"
                >
                  <Printer className="h-4 w-4" />
                  {t.printBtn}
                </button>
                <button
                  type="button"
                  onClick={handleCopySpecs}
                  className="btn-secondary w-full"
                >
                  {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                  {copied ? t.copiedBtn : t.copySpecsBtn}
                </button>
                {selectedPatterns.length === 0 && (
                  <p className="text-center text-xs text-red-600 dark:text-red-400">
                    {t.noPatternSelected}
                  </p>
                )}
                <p className="text-center text-[11px] text-gray-500 dark:text-gray-400">
                  {t.printHint}
                </p>
              </div>
            </div>

            {/* Layout estimate summary */}
            <div className="card space-y-3 p-4 text-xs">
              <h3 className="flex items-center gap-1.5 font-semibold text-gray-900 dark:text-gray-100">
                <Ruler className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" />
                {t.statsTitle}
              </h3>
              <dl className="grid grid-cols-2 gap-2.5">
                <div className="rounded-lg bg-gray-50 p-2.5 dark:bg-gray-950">
                  <dt className="text-[11px] text-gray-500">{t.paperDimLabel}</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-gray-900 dark:text-gray-100">
                    {estimate.paper.widthMm} × {estimate.paper.heightMm} mm
                  </dd>
                  <dd className="font-mono text-[10px] text-gray-500">
                    {estimate.paper.widthIn} × {estimate.paper.heightIn} in
                  </dd>
                </div>
                <div className="rounded-lg bg-gray-50 p-2.5 dark:bg-gray-950">
                  <dt className="text-[11px] text-gray-500">{t.contentAreaLabel}</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-gray-900 dark:text-gray-100">
                    {estimate.contentWidthMm} × {estimate.contentHeightMm} mm
                  </dd>
                  <dd className="font-mono text-[10px] text-gray-500">
                    {estimate.contentWidthIn} × {estimate.contentHeightIn} in
                  </dd>
                </div>
                <div className="rounded-lg bg-gray-50 p-2.5 dark:bg-gray-950">
                  <dt className="text-[11px] text-gray-500">{t.printableRatioLabel}</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-gray-900 dark:text-gray-100">
                    {printableAreaPct}%
                  </dd>
                </div>
                <div className="rounded-lg bg-gray-50 p-2.5 dark:bg-gray-950">
                  <dt className="text-[11px] text-gray-500">{t.fitScaleLabel}</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-gray-900 dark:text-gray-100">
                    {estimate.fitScalePercent}%
                  </dd>
                </div>
              </dl>

              {estimate.willClipAtEdge && (
                <p className="rounded-lg border border-amber-200 bg-amber-50 p-2 text-[11px] text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300">
                  {t.edgeClipWarning}
                </p>
              )}
              {estimate.willOverflowPage && (
                <p className="rounded-lg border border-red-200 bg-red-50 p-2 text-[11px] text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
                  {t.overflowWarning}
                </p>
              )}
            </div>
          </div>

          {/* Printable Preview Shell */}
          <div className="printer-preview-shell card flex flex-col items-center gap-3 bg-gray-100/80 p-4 dark:bg-gray-900/60 sm:p-6">
            <div className="printer-no-print flex w-full flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <h2 className="font-semibold text-gray-900 dark:text-gray-100">{t.previewTitle}</h2>
                <p className="text-[11px] text-gray-500 dark:text-gray-400">{t.previewSub}</p>
              </div>
              <span className="badge border bg-white font-mono text-gray-700 dark:bg-gray-950 dark:text-gray-300">
                {estimate.paper.id.toUpperCase()} · {estimate.paper.orientation} · {estimate.clampedMarginMm} mm
              </span>
            </div>

            {/* White paper sheet frame */}
            <div
              className="printer-sheet-frame relative w-full rounded border border-gray-300 bg-white text-gray-900 shadow-lg"
              style={{
                maxWidth: isLandscape ? '920px' : '720px',
                padding: '18px',
              }}
            >
              {/* Actual printable region */}
              <div
                id="printer-test-print-area"
                className="relative flex flex-col gap-3 bg-white text-gray-900"
                style={{
                  border: activeSet.has('margin-ruler') ? '1px solid #374151' : '1px dashed #cbd5e1',
                  padding: activeSet.has('margin-ruler') ? '10px' : '8px',
                  printColorAdjust: 'exact',
                  WebkitPrintColorAdjust: 'exact',
                }}
              >
                {/* Corner registration marks when margin-ruler is enabled */}
                {activeSet.has('margin-ruler') && (
                  <>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -left-[1px] -top-[1px] h-3.5 w-3.5 border-l-2 border-t-2 border-black"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-[1px] -top-[1px] h-3.5 w-3.5 border-r-2 border-t-2 border-black"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-[1px] -left-[1px] h-3.5 w-3.5 border-b-2 border-l-2 border-black"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-[1px] -right-[1px] h-3.5 w-3.5 border-b-2 border-r-2 border-black"
                    />
                  </>
                )}

                {/* Sheet Header */}
                {showHeaderStamp && (
                  <div className="flex flex-wrap items-end justify-between gap-2 border-b border-gray-800 pb-2">
                    <div>
                      <h3 className="text-base font-bold tracking-tight text-black">{t.sheetTitle}</h3>
                      <p className="text-[10px] text-gray-600">{t.sheetSubtitle}</p>
                    </div>
                    <div className="text-right font-mono text-[9.5px] leading-tight text-gray-700">
                      <div>
                        {estimate.paper.id.toUpperCase()} ({estimate.paper.orientation}) · {estimate.paper.widthMm}×{estimate.paper.heightMm} mm · M:{estimate.clampedMarginMm} mm
                      </div>
                      <div>
                        {timestamp} · {t.rulerUnitLabel}: {rulerUnit}
                      </div>
                    </div>
                  </div>
                )}

                {selectedPatterns.length === 0 && (
                  <div className="flex min-h-[260px] items-center justify-center rounded border border-dashed border-gray-300 text-sm text-gray-400">
                    {t.noPatternSelected}
                  </div>
                )}

                {/* 1. Solid Color Blocks */}
                {activeSet.has('solid-blocks') && (
                  <section className="space-y-1.5">
                    <h4 className="text-[10.5px] font-bold uppercase tracking-wide text-gray-800">
                      {t.sectionSolid}
                    </h4>
                    <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
                      {solidPatches.map((patch) => (
                        <div
                          key={patch.id}
                          className="flex h-16 flex-col justify-between rounded-sm border border-gray-400/70 p-1.5"
                          style={{
                            backgroundColor: patch.hex,
                            color: patch.textHex,
                            printColorAdjust: 'exact',
                            WebkitPrintColorAdjust: 'exact',
                          }}
                        >
                          <span className="text-xs font-bold leading-none">{patch.shortLabel}</span>
                          <div className="font-mono text-[8px] leading-tight opacity-95">
                            <div>{patch.hex}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* 2. Grayscale Step Ramp */}
                {activeSet.has('grayscale-ramp') && (
                  <section className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[10.5px] font-bold uppercase tracking-wide text-gray-800">
                        {t.sectionGrayscale} ({grayscaleRamp.length})
                      </h4>
                      <span className="font-mono text-[9px] text-gray-500">0% → 100% K</span>
                    </div>
                    <div
                      className="grid overflow-hidden rounded-sm border border-gray-700"
                      style={{
                        gridTemplateColumns: `repeat(${grayscaleRamp.length}, minmax(0, 1fr))`,
                      }}
                    >
                      {grayscaleRamp.map((step) => (
                        <div
                          key={step.index}
                          className="flex h-12 flex-col items-center justify-between border-r border-gray-400/40 px-0.5 py-1 last:border-r-0"
                          style={{
                            backgroundColor: step.hex,
                            color: step.textHex,
                            printColorAdjust: 'exact',
                            WebkitPrintColorAdjust: 'exact',
                          }}
                        >
                          <span className="font-mono text-[8px] font-semibold leading-none">
                            {Math.round(step.inkPercent)}%
                          </span>
                          <span className="font-mono text-[7px] leading-none opacity-85">
                            {step.luminance}
                          </span>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* 3. CMYK / RGB Density Color Bars */}
                {activeSet.has('color-bars') && (
                  <section className="space-y-1.5">
                    <h4 className="text-[10.5px] font-bold uppercase tracking-wide text-gray-800">
                      {t.sectionColorBars}
                    </h4>
                    <div className="space-y-1">
                      <div className="grid grid-cols-[24px_repeat(5,1fr)] gap-1 text-center font-mono text-[8.5px] text-gray-600">
                        <span />
                        {colorBars[0].swatches.map((sw) => (
                          <span key={sw.densityPercent}>{sw.densityPercent}%</span>
                        ))}
                      </div>
                      {colorBars.map((row) => (
                        <div
                          key={row.id}
                          className="grid grid-cols-[24px_repeat(5,1fr)] items-center gap-1"
                        >
                          <span className="font-mono text-[10px] font-bold text-gray-900">
                            {row.label}
                          </span>
                          {row.swatches.map((sw) => (
                            <div
                              key={sw.densityPercent}
                              className="flex h-5 items-center justify-center rounded-[1px] border border-gray-300 font-mono text-[7.5px]"
                              style={{
                                backgroundColor: sw.hex,
                                color: sw.textHex,
                                printColorAdjust: 'exact',
                                WebkitPrintColorAdjust: 'exact',
                              }}
                            >
                              {sw.hex}
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* 4. Fine Lines & Text Sharpness */}
                {activeSet.has('fine-lines-text') && (
                  <section className="space-y-1.5">
                    <h4 className="text-[10.5px] font-bold uppercase tracking-wide text-gray-800">
                      {t.sectionLinesText}
                    </h4>
                    <div className="grid grid-cols-1 gap-2 rounded-sm border border-gray-300 p-2 sm:grid-cols-2">
                      {/* Line width ladder */}
                      <div className="space-y-1">
                        <div className="text-[9px] font-semibold text-gray-600">{t.lineWidthLabel}</div>
                        <div className="space-y-1">
                          {lineSteps.map((step) => (
                            <div key={step.id} className="flex items-center gap-2">
                              <span className="w-16 shrink-0 font-mono text-[8px] text-gray-700">
                                {step.widthPt}pt ({step.widthMm.toFixed(2)})
                              </span>
                              <svg
                                className="h-2.5 flex-1 overflow-visible"
                                viewBox="0 0 100 10"
                                preserveAspectRatio="none"
                              >
                                <line
                                  x1="0"
                                  y1="5"
                                  x2="100"
                                  y2="5"
                                  stroke="#000000"
                                  strokeWidth={`${step.widthPt}pt`}
                                />
                              </svg>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Alignment crosshair + text sharpness */}
                      <div className="flex flex-col justify-between gap-2">
                        <div>
                          <div className="mb-1 text-[9px] font-semibold text-gray-600">
                            {t.alignmentLabel}
                          </div>
                          <svg
                            viewBox="0 0 220 54"
                            className="h-14 w-full border border-gray-300 bg-white"
                          >
                            {/* Vertical hairlines */}
                            {[15, 25, 35, 45, 55, 65, 75, 85, 95].map((x) => (
                              <line
                                key={`v-${x}`}
                                x1={x}
                                y1="4"
                                x2={x}
                                y2="50"
                                stroke="#000000"
                                strokeWidth={x % 20 === 15 ? '0.6' : '0.3'}
                              />
                            ))}
                            {/* Diagonal fan */}
                            {[0, 1, 2, 3, 4].map((i) => (
                              <line
                                key={`d-${i}`}
                                x1="112"
                                y1="48"
                                x2={130 + i * 20}
                                y2="6"
                                stroke="#000000"
                                strokeWidth="0.45"
                              />
                            ))}
                            {/* Concentric target */}
                            <circle cx="195" cy="27" r="18" fill="none" stroke="#000000" strokeWidth="0.5" />
                            <circle cx="195" cy="27" r="12" fill="none" stroke="#000000" strokeWidth="0.4" />
                            <circle cx="195" cy="27" r="6" fill="none" stroke="#000000" strokeWidth="0.35" />
                            <line x1="173" y1="27" x2="217" y2="27" stroke="#000000" strokeWidth="0.35" />
                            <line x1="195" y1="5" x2="195" y2="49" stroke="#000000" strokeWidth="0.35" />
                          </svg>
                        </div>

                        <div className="space-y-0.5 border-t border-gray-200 pt-1">
                          {textSamples.map((sample) => (
                            <div
                              key={sample.pt}
                              className="flex items-baseline gap-1.5 leading-tight text-black"
                            >
                              <span className="w-8 shrink-0 font-mono text-[7px] text-gray-500">
                                {sample.pt}pt
                              </span>
                              <span
                                style={{
                                  fontSize: `${sample.pt}pt`,
                                  fontWeight: sample.weight,
                                  lineHeight: 1.15,
                                }}
                                className="truncate"
                              >
                                {t.textSampleLine}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </section>
                )}

                {/* 5. Calibration Margin Ruler */}
                {activeSet.has('margin-ruler') && (
                  <section className="space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-[10.5px] font-bold uppercase tracking-wide text-gray-800">
                        {t.sectionRuler}
                      </h4>
                      <span className="font-mono text-[8.5px] text-gray-600">
                        {rulerUnit === 'mm'
                          ? `${horizontalRulerLengthMm.toFixed(0)} mm`
                          : `${(horizontalRulerLengthMm / 25.4).toFixed(1)} in`}
                      </span>
                    </div>
                    <div className="overflow-hidden border border-gray-700 bg-white px-1 py-1">
                      <svg
                        viewBox={`0 0 ${horizontalRulerLengthMm} 16`}
                        className="block h-auto w-full"
                        style={{
                          maxWidth: `${horizontalRulerLengthMm}mm`,
                        }}
                        aria-label={t.sectionRuler}
                      >
                        <line
                          x1="0"
                          y1="0.3"
                          x2={horizontalRulerLengthMm}
                          y2="0.3"
                          stroke="#000000"
                          strokeWidth="0.4"
                        />
                        {horizontalTicks.map((tick) => {
                          const y2 = tick.level === 'major' ? 8.5 : tick.level === 'mid' ? 5.8 : 3.5
                          const strokeWidth = tick.level === 'major' ? 0.35 : 0.2
                          return (
                            <g key={tick.index}>
                              <line
                                x1={tick.positionMm}
                                y1="0"
                                x2={tick.positionMm}
                                y2={y2}
                                stroke="#000000"
                                strokeWidth={strokeWidth}
                              />
                              {tick.label !== null && (
                                <text
                                  x={Math.min(
                                    Math.max(tick.positionMm, 1.8),
                                    horizontalRulerLengthMm - 2.5
                                  )}
                                  y="14"
                                  textAnchor="middle"
                                  fontSize="3.4"
                                  fontFamily="monospace"
                                  fill="#111827"
                                >
                                  {tick.label}
                                </text>
                              )}
                            </g>
                          )
                        })}
                      </svg>
                    </div>
                    <p className="text-[8.5px] text-gray-500">{t.rulerNote}</p>
                  </section>
                )}

                {/* Visual checklist footer on the printed sheet */}
                <div className="mt-1 flex flex-wrap items-center justify-between gap-2 border-t border-gray-400 pt-1.5 text-[8.5px] text-gray-700">
                  <div className="flex flex-wrap gap-3">
                    <span>□ {t.checkNoStreaks}</span>
                    <span>□ {t.checkColors}</span>
                    <span>□ {t.checkFineLines}</span>
                    <span>□ {t.checkMargins}</span>
                  </div>
                  <span className="text-[8px] text-gray-500">{t.sheetFooterTip}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Guide section */}
        <section className="printer-no-print card p-5">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
            <Info className="h-4 w-4 text-brand-600 dark:text-brand-400" />
            {t.guideTitle}
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {t.guides.map((g) => (
              <div key={g.title} className="rounded-lg border bg-gray-50/70 p-3.5 dark:bg-gray-950/60">
                <h3 className="text-xs font-semibold text-gray-900 dark:text-gray-100">{g.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-gray-600 dark:text-gray-400">{g.body}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </ToolPage>
  )
}
