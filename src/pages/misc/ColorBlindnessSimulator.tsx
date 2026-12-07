import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  analyzePaletteDistinguishability,
  COLOR_VISION_TYPES,
  EXAMPLE_PALETTES,
  getContrastingTextColor,
  parseHexColor,
  simulateAllVisionTypes,
  simulateRgbaBuffer,
  type ColorVisionType,
  type HexParseError,
  type RgbColor,
} from '../../lib/colorBlindnessSimulator'
import { copyToClipboard } from '../../lib/utils'
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  Image as ImageIcon,
  Lightbulb,
  Palette,
  Plus,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react'

interface ColorItem {
  id: number
  input: string
}

interface ImageDimensions {
  width: number
  height: number
}

const MAX_CANVAS_SIDE = 900
const MAX_COLORS = 8

const VISION_PERCENTAGES: Record<ColorVisionType, string> = {
  protanopia: '~1% male',
  deuteranopia: '~1% male (~5% deuteranomaly)',
  tritanopia: '<0.01%',
  achromatopsia: '~0.003%',
}

export default function ColorBlindnessSimulator() {
  const { language } = useI18n()

  const [mode, setMode] = useState<'color' | 'image'>('color')

  // Multi-color list state
  const nextIdRef = useRef(5)
  const [colorItems, setColorItems] = useState<ColorItem[]>([
    { id: 1, input: '#EF4444' },
    { id: 2, input: '#22C55E' },
    { id: 3, input: '#3B82F6' },
    { id: 4, input: '#F59E0B' },
  ])
  const [newColorInput, setNewColorInput] = useState('#8B5CF6')
  const [newColorError, setNewColorError] = useState<HexParseError | null>(null)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  // Image simulation state
  const [imageSrc, setImageSrc] = useState<string | null>(null)
  const [imageName, setImageName] = useState<string>('')
  const [imageDims, setImageDims] = useState<ImageDimensions | null>(null)
  const [imageError, setImageError] = useState<string | null>(null)
  const [activeImageFilter, setActiveImageFilter] = useState<ColorVisionType>('protanopia')
  const [isDragging, setIsDragging] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const origCanvasRef = useRef<HTMLCanvasElement>(null)
  const activeSimCanvasRef = useRef<HTMLCanvasElement>(null)
  const gridCanvasRefs = useRef<Record<ColorVisionType, HTMLCanvasElement | null>>({
    protanopia: null,
    deuteranopia: null,
    tritanopia: null,
    achromatopsia: null,
  })
  const sourceImageDataRef = useRef<ImageData | null>(null)

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        modeColor: 'Color & Palette Simulation',
        modeImage: 'Image Simulation',
        presetsTitle: 'Example Palettes (One-Click Fill)',
        presetNames: {
          'red-green-alert': 'Red-Green Alert',
          'blue-purple-gradient': 'Blue-Purple Gradient',
          'traffic-light': 'Traffic Lights',
          'chart-palette': 'Chart Palette (Safe)',
        } as Record<string, string>,
        colorListTitle: 'Color List (Multi-Color Comparison)',
        colorListHint: 'Pick or type Hex values (#RGB or #RRGGBB). Up to 8 colors.',
        addColorPlaceholder: 'Enter Hex e.g. #8B5CF6',
        addColorBtn: 'Add Color',
        resetColorsBtn: 'Reset',
        removeColor: 'Remove color',
        colorLabelPrefix: 'Color',
        comparisonTitle: 'Side-by-Side Vision Simulation',
        normalVision: 'Original (Normal)',
        copyAll: 'Copy All Hex Values',
        copiedBadge: 'Copied',
        clickToCopy: 'Click to copy Hex',
        noValidColors: 'Add at least one valid Hex color above to preview simulations.',
        visionInfo: {
          protanopia: {
            name: 'Protanopia',
            short: 'Red-Blind',
            desc: 'L-cone deficiency: reds appear dark olive/brown and are easily confused with greens.',
          },
          deuteranopia: {
            name: 'Deuteranopia',
            short: 'Green-Blind',
            desc: 'M-cone deficiency: greens and reds shift toward similar yellow-brown tones.',
          },
          tritanopia: {
            name: 'Tritanopia',
            short: 'Blue-Blind',
            desc: 'S-cone deficiency: blues shift toward cyan/teal and yellows appear pinkish/gray.',
          },
          achromatopsia: {
            name: 'Achromatopsia',
            short: 'Monochromacy',
            desc: 'Complete color blindness: only brightness/luminance contrast is perceived.',
          },
        } as Record<ColorVisionType, { name: string; short: string; desc: string }>,
        adviceTitle: 'Distinguishable Palette Advice',
        adviceNeedTwo: 'Add at least 2 valid colors to evaluate pair-wise distinguishability.',
        adviceStatuses: {
          good: 'Distinguishable',
          caution: 'Low Contrast Pairs',
          poor: 'Hard to Distinguish',
        },
        minDeltaE: 'Min ΔE',
        confusablePairLabel: 'Confusable pair',
        adviceTipsTitle: 'Recommendations for Color-Blind Friendly Palettes',
        adviceTips: [
          'Avoid relying solely on Red vs. Green (protanopia & deuteranopia merge them into olive/yellow). Pair Blue with Orange or Gold instead.',
          'Ensure sufficient lightness/luminance contrast (ΔE ≥ 20 or WCAG contrast ≥ 3:1) so colors stay distinct even in Achromatopsia.',
          'Reinforce color coding with secondary cues: icons, shapes, line dashes, patterns, or direct text labels.',
          'Proven safe chart sets include Okabe-Ito (#0072B2, #E69F00, #009E73, #CC79A7, #D55E00) and IBM / Viridis palettes.',
        ],
        allGoodMessage: 'All color pairs remain well separated across Protanopia, Deuteranopia, and Tritanopia.',
        imageUploadTitle: 'Upload an Image (100% Local Canvas Processing)',
        imageUploadHint: 'Click to choose or drag & drop PNG, JPG, WEBP, GIF, or SVG. Files never leave your browser.',
        chooseImageBtn: 'Choose Image',
        loadSampleBtn: 'Load Sample Chart',
        clearImageBtn: 'Clear Image',
        activeFilterLabel: 'Side-by-Side Focus Filter',
        beforeLabel: 'Original Image',
        afterLabel: 'Simulated',
        downloadBtn: 'Download Simulated PNG',
        allFourTitle: 'All 4 Vision Types Overview',
        imageReadError: 'Failed to load image. Please choose a valid image file.',
        errors: {
          empty: 'Please enter a Hex color value (e.g. #FF5733).',
          invalid: 'Invalid Hex color. Use 3 or 6 hex digits such as #F00 or #FF5733.',
        } as Record<HexParseError, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        modeColor: 'カラー・配色シミュレーション',
        modeImage: '画像シミュレーション',
        presetsTitle: 'サンプル配色（ワンクリック入力）',
        presetNames: {
          'red-green-alert': '赤緑アラート',
          'blue-purple-gradient': '青紫グラデーション',
          'traffic-light': '信号機カラー',
          'chart-palette': 'チャート配色（識別配慮）',
        } as Record<string, string>,
        colorListTitle: 'カラーリスト（複数色の比較）',
        colorListHint: 'カラーピッカーまたは Hex 値（#RGB / #RRGGBB）を入力。最大 8 色まで追加できます。',
        addColorPlaceholder: 'Hex を入力（例: #8B5CF6）',
        addColorBtn: '色を追加',
        resetColorsBtn: 'リセット',
        removeColor: '色を削除',
        colorLabelPrefix: '色',
        comparisonTitle: '色覚シミュレーション並列比較',
        normalVision: '元の色（一般色覚）',
        copyAll: 'すべての Hex をコピー',
        copiedBadge: 'コピー済',
        clickToCopy: 'クリックして Hex をコピー',
        noValidColors: '上に有効な Hex カラーを 1 つ以上入力するとシミュレーションが表示されます。',
        visionInfo: {
          protanopia: {
            name: '1型2色覚（赤色盲）',
            short: 'Protanopia',
            desc: 'L錐体の欠損により、赤が暗いオリーブ・茶色に見え、緑と区別しづらくなります。',
          },
          deuteranopia: {
            name: '2型2色覚（緑色盲）',
            short: 'Deuteranopia',
            desc: 'M錐体の欠損により、赤と緑が似た黄土色〜茶色寄りに見えます。',
          },
          tritanopia: {
            name: '3型2色覚（青色盲）',
            short: 'Tritanopia',
            desc: 'S錐体の欠損により、青がシアン・青緑寄りになり、黄色とピンク/灰色の区別が難しくなります。',
          },
          achromatopsia: {
            name: '全色覚異常（全色盲）',
            short: 'Achromatopsia',
            desc: '色相の識別ができず、明暗（輝度コントラスト）のみで認識されます。',
          },
        } as Record<ColorVisionType, { name: string; short: string; desc: string }>,
        adviceTitle: '識別しやすい配色のアドバイス',
        adviceNeedTwo: '2 色以上の有効な色を追加すると、色覚タイプ別の識別性チェックを行います。',
        adviceStatuses: {
          good: '識別良好',
          caution: 'やや近い色あり',
          poor: '混同しやすい配色',
        },
        minDeltaE: '最小 ΔE',
        confusablePairLabel: '混同しやすいペア',
        adviceTipsTitle: '色覚多様性に配慮した配色のヒント',
        adviceTips: [
          '赤と緑の組み合わせのみに依存しないようにしましょう（1型・2型では近い黄褐色に見えます）。青とオレンジの組み合わせが効果的です。',
          '明度（輝度）差をしっかり確保すると（ΔE ≥ 20 や WCAG コントラスト比 ≥ 3:1）、全色盲環境でも区別しやすくなります。',
          '色だけでなく、アイコン・形状・破線・ハッチング・テキストラベルなど複数の視覚的手がかりを併用しましょう。',
          'データ可視化では Okabe-Ito パレット（#0072B2, #E69F00, #009E73, #CC79A7, #D55E00）などのユニバーサル配色が推奨されます。',
        ],
        allGoodMessage: '1型・2型・3型色覚のいずれでも各色の色差が十分に保たれています。',
        imageUploadTitle: '画像をアップロード（ブラウザ内 Canvas 処理）',
        imageUploadHint: 'クリックまたはドラッグ＆ドロップで PNG / JPG / WEBP / GIF / SVG を読み込みます。サーバー送信はありません。',
        chooseImageBtn: '画像を選択',
        loadSampleBtn: 'サンプル画像を読み込む',
        clearImageBtn: '画像をクリア',
        activeFilterLabel: 'ビフォー・アフター比較フィルタ',
        beforeLabel: '元画像',
        afterLabel: 'シミュレーション後',
        downloadBtn: '変換後画像を PNG 保存',
        allFourTitle: '4 種類の色覚シミュレーション一覧',
        imageReadError: '画像を読み込めませんでした。有効な画像ファイルを選択してください。',
        errors: {
          empty: 'Hex カラーコードを入力してください（例: #FF5733）。',
          invalid: '無効な Hex 形式です。#F00 や #FF5733 の形式で入力してください。',
        } as Record<HexParseError, string>,
      }
    }

    return {
      modeColor: '颜色与配色对比模拟',
      modeImage: '图片上传模拟',
      presetsTitle: '示例配色（一键填入）',
      presetNames: {
        'red-green-alert': '红绿警示',
        'blue-purple-gradient': '蓝紫渐变',
        'traffic-light': '交通信号灯',
        'chart-palette': '图表配色（色觉友好）',
      } as Record<string, string>,
      colorListTitle: '多色对比列表',
      colorListHint: '使用拾色器选色或输入 Hex 色值（支持 #RGB / #RRGGBB），最多支持 8 个颜色并排对比。',
      addColorPlaceholder: '输入 Hex 色值，如 #8B5CF6',
      addColorBtn: '添加颜色',
      resetColorsBtn: '重置示例',
      removeColor: '删除此颜色',
      colorLabelPrefix: '颜色',
      comparisonTitle: '原色与四种色觉模拟并排对比',
      normalVision: '正常视觉（原色）',
      copyAll: '复制全部模拟 Hex',
      copiedBadge: '已复制',
      clickToCopy: '点击复制 Hex',
      noValidColors: '请在上方输入或选择一个有效的 Hex 颜色。',
      visionInfo: {
        protanopia: {
          name: '红色盲（Protanopia）',
          short: 'L 视锥细胞缺失',
          desc: '对红色不敏感，红色会偏暗并呈黄褐色/橄榄色，容易与绿色混淆。',
        },
        deuteranopia: {
          name: '绿色盲（Deuteranopia）',
          short: 'M 视锥细胞缺失',
          desc: '最常见的色觉异常，红绿色均偏移为相近的黄褐或灰黄色调。',
        },
        tritanopia: {
          name: '蓝色盲（Tritanopia）',
          short: 'S 视锥细胞缺失',
          desc: '难以区分蓝与绿、黄与紫，蓝色偏移为青绿，黄色偏粉灰。',
        },
        achromatopsia: {
          name: '全色盲（Achromatopsia）',
          short: '仅保留明度感知',
          desc: '无法分辨任何色相，只能依靠亮度/灰度明暗差异来区分元素。',
        },
      } as Record<ColorVisionType, { name: string; short: string; desc: string }>,
      adviceTitle: '模拟后仍可区分的配色建议',
      adviceNeedTwo: '至少保留 2 个有效颜色，即可自动分析四种色觉模拟下的可区分度。',
      adviceStatuses: {
        good: '易于区分',
        caution: '存在相近色',
        poor: '易混淆风险',
      },
      minDeltaE: '最小色差 ΔE',
      confusablePairLabel: '易混淆组合',
      adviceTipsTitle: '色觉友好配色优化建议',
      adviceTips: [
        '避免仅用「红 vs 绿」传递关键状态（红/绿色盲下会趋于相近的黄褐色），推荐改用「蓝 vs 橙/金」搭配。',
        '拉开明度/亮度差（建议色差 ΔE ≥ 20 或对比度 ≥ 3:1），即使在全色盲下也能通过深浅清晰分辨。',
        '结合非颜色视觉线索：为不同状态或数据系列附加图标、形状、虚线样式或直接的文字标签。',
        '数据图表推荐采用经过验证的色觉友好色板（如 Okabe-Ito：#0072B2、#E69F00、#009E73、#CC79A7、#D55E00）。',
      ],
      allGoodMessage: '当前配色在红色盲、绿色盲与蓝色盲下均保持了充足的色差，易于区分。',
      imageUploadTitle: '上传本地图片（纯前端 Canvas 处理，绝不上传服务器）',
      imageUploadHint: '点击选择或拖拽 PNG、JPG、WEBP、GIF、SVG 图片到此处，所有像素转换均在浏览器本地完成。',
      chooseImageBtn: '选择图片',
      loadSampleBtn: '加载内置测试图',
      clearImageBtn: '清除图片',
      activeFilterLabel: '左右对照模式 · 选择模拟类型',
      beforeLabel: '原图（正常视觉）',
      afterLabel: '模拟效果',
      downloadBtn: '下载模拟后 PNG',
      allFourTitle: '四种色觉异常效果总览',
      imageReadError: '图片读取失败，请确认文件为有效的图片格式。',
      errors: {
        empty: '请输入 Hex 颜色值（如 #FF5733）。',
        invalid: '颜色格式无效，请输入 3 位或 6 位 Hex 值（如 #F00 或 #FF5733）。',
      } as Record<HexParseError, string>,
    }
  }, [language])

  // Parse each color item
  const parsedItems = useMemo(() => {
    return colorItems.map(item => ({
      ...item,
      parsed: parseHexColor(item.input),
    }))
  }, [colorItems])

  const validColors = useMemo(() => {
    return parsedItems
      .filter(
        (item): item is ColorItem & { parsed: { ok: true; hex: string; rgb: RgbColor } } =>
          item.parsed.ok
      )
      .map(item => ({
        id: item.id,
        hex: item.parsed.hex,
        rgb: item.parsed.rgb,
        simulations: simulateAllVisionTypes(item.parsed.rgb),
      }))
  }, [parsedItems])

  const distinguishability = useMemo(
    () => analyzePaletteDistinguishability(validColors.map(c => ({ hex: c.hex, rgb: c.rgb }))),
    [validColors]
  )

  const hasAnyConfusable = useMemo(
    () =>
      distinguishability
        .filter(d => d.type !== 'achromatopsia')
        .some(d => d.confusablePairs.length > 0),
    [distinguishability]
  )

  const handleUpdateColor = (id: number, value: string) => {
    setColorItems(prev => prev.map(item => (item.id === id ? { ...item, input: value } : item)))
  }

  const handleRemoveColor = (id: number) => {
    setColorItems(prev => (prev.length > 1 ? prev.filter(item => item.id !== id) : prev))
  }

  const handleAddColor = () => {
    const res = parseHexColor(newColorInput)
    if (!res.ok) {
      if ('error' in res) setNewColorError(res.error)
      return
    }
    if (colorItems.length >= MAX_COLORS) return
    const nextId = nextIdRef.current++
    setColorItems(prev => [...prev, { id: nextId, input: res.hex }])
    setNewColorError(null)
  }

  const handleApplyPreset = (colors: string[]) => {
    setColorItems(
      colors.map((c, idx) => ({
        id: nextIdRef.current + idx,
        input: c,
      }))
    )
    nextIdRef.current += colors.length
  }

  const handleCopySingleHex = async (hex: string, key: string) => {
    const ok = await copyToClipboard(hex)
    if (ok) {
      setCopiedKey(key)
      setTimeout(() => setCopiedKey(prev => (prev === key ? null : prev)), 1400)
    }
  }

  const allSummaryText = useMemo(() => {
    if (validColors.length === 0) return ''
    return validColors
      .map(c => {
        const sims = COLOR_VISION_TYPES.map(
          t => `${ui.visionInfo[t].name}: ${c.simulations[t].hex}`
        ).join(' | ')
        return `${c.hex} -> ${sims}`
      })
      .join('\n')
  }, [validColors, ui])

  // Render image onto canvases when imageSrc changes
  const renderAllImageCanvases = useCallback((imgData: ImageData) => {
    const { width, height } = imgData

    const origCanvas = origCanvasRef.current
    if (origCanvas) {
      origCanvas.width = width
      origCanvas.height = height
      const ctx = origCanvas.getContext('2d')
      ctx?.putImageData(imgData, 0, 0)
    }

    for (const type of COLOR_VISION_TYPES) {
      const targetCanvas = gridCanvasRefs.current[type]
      if (!targetCanvas) continue
      targetCanvas.width = width
      targetCanvas.height = height
      const ctx = targetCanvas.getContext('2d')
      if (!ctx) continue
      const out = ctx.createImageData(width, height)
      simulateRgbaBuffer(imgData.data, out.data, type)
      ctx.putImageData(out, 0, 0)
    }
  }, [])

  const renderActiveFilterCanvas = useCallback(
    (imgData: ImageData, filter: ColorVisionType) => {
      const canvas = activeSimCanvasRef.current
      if (!canvas) return
      canvas.width = imgData.width
      canvas.height = imgData.height
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      const out = ctx.createImageData(imgData.width, imgData.height)
      simulateRgbaBuffer(imgData.data, out.data, filter)
      ctx.putImageData(out, 0, 0)
    },
    []
  )

  useEffect(() => {
    if (!imageSrc) {
      sourceImageDataRef.current = null
      return
    }
    let cancelled = false
    const img = new Image()
    img.onload = () => {
      if (cancelled) return
      const scale = Math.min(1, MAX_CANVAS_SIDE / Math.max(img.width, img.height))
      const width = Math.max(1, Math.round(img.width * scale))
      const height = Math.max(1, Math.round(img.height * scale))

      const offscreen = document.createElement('canvas')
      offscreen.width = width
      offscreen.height = height
      const ctx = offscreen.getContext('2d')
      if (!ctx) {
        setImageError(ui.imageReadError)
        return
      }
      ctx.drawImage(img, 0, 0, width, height)
      const data = ctx.getImageData(0, 0, width, height)
      sourceImageDataRef.current = data
      setImageDims({ width: img.width, height: img.height })
      setImageError(null)
      renderAllImageCanvases(data)
      renderActiveFilterCanvas(data, activeImageFilter)
    }
    img.onerror = () => {
      if (cancelled) return
      setImageError(ui.imageReadError)
    }
    img.src = imageSrc
    return () => {
      cancelled = true
    }
  }, [imageSrc, renderAllImageCanvases, renderActiveFilterCanvas, activeImageFilter, ui.imageReadError])

  useEffect(() => {
    if (sourceImageDataRef.current && mode === 'image') {
      renderAllImageCanvases(sourceImageDataRef.current)
      renderActiveFilterCanvas(sourceImageDataRef.current, activeImageFilter)
    }
  }, [activeImageFilter, mode, renderAllImageCanvases, renderActiveFilterCanvas])

  const handleImageFile = (file: File | undefined) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setImageError(ui.imageReadError)
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageSrc(reader.result)
        setImageName(file.name)
        setImageError(null)
      }
    }
    reader.onerror = () => setImageError(ui.imageReadError)
    reader.readAsDataURL(file)
  }

  const handleLoadSampleImage = () => {
    const canvas = document.createElement('canvas')
    canvas.width = 640
    canvas.height = 380
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.fillStyle = '#0F172A'
    ctx.fillRect(0, 0, 640, 380)

    // Color spectrum bar
    const swatches = ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#06B6D4', '#3B82F6', '#8B5CF6', '#EC4899']
    swatches.forEach((col, i) => {
      ctx.fillStyle = col
      ctx.fillRect(24 + i * 74, 24, 68, 64)
    })

    // Red-Green Alert Badges & Traffic Lights
    ctx.fillStyle = '#EF4444'
    ctx.beginPath()
    ctx.arc(90, 175, 42, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#FACC15'
    ctx.beginPath()
    ctx.arc(195, 175, 42, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#22C55E'
    ctx.beginPath()
    ctx.arc(300, 175, 42, 0, Math.PI * 2)
    ctx.fill()

    // Status bars
    const bars = [
      { label: 'Error', color: '#DC2626', w: 220, y: 128 },
      { label: 'Warn', color: '#EAB308', w: 170, y: 168 },
      { label: 'Success', color: '#16A34A', w: 250, y: 208 },
    ]
    ctx.font = 'bold 15px sans-serif'
    bars.forEach(b => {
      ctx.fillStyle = b.color
      ctx.fillRect(380, b.y, b.w, 26)
      ctx.fillStyle = '#FFFFFF'
      ctx.fillText(b.label, 390, b.y + 18)
    })

    // Blue-Purple vs Okabe-Ito comparison strip
    const bottomColors = ['#2563EB', '#6366F1', '#9333EA', '#0072B2', '#E69F00', '#009E73']
    bottomColors.forEach((col, i) => {
      ctx.fillStyle = col
      ctx.fillRect(24 + i * 100, 268, 92, 86)
    })

    setImageSrc(canvas.toDataURL('image/png'))
    setImageName('sample-color-vision-chart.png')
    setImageError(null)
  }

  const handleDownloadSimulated = () => {
    const canvas = activeSimCanvasRef.current
    if (!canvas) return
    const url = canvas.toDataURL('image/png')
    const a = document.createElement('a')
    a.href = url
    const base = imageName ? imageName.replace(/\.[^.]+$/, '') : 'simulated'
    a.download = `${base}-${activeImageFilter}.png`
    a.click()
  }

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* Mode Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 p-1">
            <button
              type="button"
              onClick={() => setMode('color')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                mode === 'color'
                  ? 'bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 shadow-sm'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
              }`}
            >
              <Palette className="w-4 h-4" />
              <span>{ui.modeColor}</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('image')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                mode === 'image'
                  ? 'bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 shadow-sm'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'
              }`}
            >
              <ImageIcon className="w-4 h-4" />
              <span>{ui.modeImage}</span>
            </button>
          </div>

          {mode === 'color' && validColors.length > 0 && (
            <CopyButton text={allSummaryText} label={ui.copyAll} />
          )}
        </div>

        {mode === 'color' ? (
          <>
            {/* Color Input & Presets Card */}
            <div className="card p-5 flex flex-col gap-5">
              {/* 4 Example Palettes */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-gray-400">
                  <Sparkles className="w-3.5 h-3.5 text-brand-500" />
                  <span>{ui.presetsTitle}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {EXAMPLE_PALETTES.map(preset => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleApplyPreset(preset.colors)}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 hover:border-brand-400 dark:hover:border-brand-500 transition-colors text-xs font-medium"
                    >
                      <span className="inline-flex items-center -space-x-1">
                        {preset.colors.map(hex => (
                          <span
                            key={hex}
                            className="w-3.5 h-3.5 rounded-full border border-white dark:border-gray-900"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </span>
                      <span>{ui.presetNames[preset.id]}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Multi-Color Comparison List */}
              <div className="flex flex-col gap-3 pt-2 border-t border-gray-100 dark:border-gray-800">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {ui.colorListTitle}
                    </h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      {ui.colorListHint}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleApplyPreset(['#EF4444', '#22C55E', '#3B82F6', '#F59E0B'])}
                    className="btn-secondary btn-sm inline-flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{ui.resetColorsBtn}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {parsedItems.map((item, idx) => {
                    const invalid = !item.parsed.ok
                    const pickerVal = item.parsed.ok ? item.parsed.hex : '#000000'
                    return (
                      <div
                        key={item.id}
                        className="flex flex-col gap-1.5 p-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/50"
                      >
                        <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                          <span className="font-medium">
                            {ui.colorLabelPrefix} #{idx + 1}
                          </span>
                          {colorItems.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveColor(item.id)}
                              aria-label={ui.removeColor}
                              title={ui.removeColor}
                              className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-800 text-gray-400 hover:text-red-500 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            aria-label={`${ui.colorLabelPrefix} ${idx + 1}`}
                            value={pickerVal}
                            onChange={e => handleUpdateColor(item.id, e.target.value.toUpperCase())}
                            className="w-10 h-9 rounded-lg cursor-pointer border border-gray-300 dark:border-gray-700 p-0.5 bg-transparent flex-shrink-0"
                          />
                          <input
                            type="text"
                            value={item.input}
                            onChange={e => handleUpdateColor(item.id, e.target.value)}
                            spellCheck={false}
                            placeholder="#RRGGBB"
                            className={`input-field font-mono text-sm flex-1 min-w-0 ${
                              invalid
                                ? 'border-red-400 dark:border-red-600 focus:ring-red-500'
                                : ''
                            }`}
                          />
                        </div>
                        {!item.parsed.ok && 'error' in item.parsed && (
                          <div className="flex items-start gap-1.5 text-xs text-red-600 dark:text-red-400">
                            <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                            <span>{ui.errors[item.parsed.error]}</span>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>

                {/* Add New Color Bar */}
                {colorItems.length < MAX_COLORS && (
                  <div className="flex flex-wrap items-start gap-2.5 pt-1">
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        aria-label={ui.addColorBtn}
                        value={
                          parseHexColor(newColorInput).ok
                            ? (parseHexColor(newColorInput) as { ok: true; hex: string }).hex
                            : '#8B5CF6'
                        }
                        onChange={e => {
                          setNewColorInput(e.target.value.toUpperCase())
                          setNewColorError(null)
                        }}
                        className="w-10 h-9 rounded-lg cursor-pointer border border-gray-300 dark:border-gray-700 p-0.5 bg-transparent flex-shrink-0"
                      />
                      <input
                        type="text"
                        value={newColorInput}
                        onChange={e => {
                          const val = e.target.value
                          setNewColorInput(val)
                          const parsed = parseHexColor(val)
                          setNewColorError(parsed.ok || !('error' in parsed) ? null : parsed.error)
                        }}
                        onKeyDown={e => {
                          if (e.key === 'Enter') handleAddColor()
                        }}
                        placeholder={ui.addColorPlaceholder}
                        spellCheck={false}
                        className={`input-field font-mono text-sm w-44 ${
                          newColorError ? 'border-red-400 dark:border-red-600 focus:ring-red-500' : ''
                        }`}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleAddColor}
                      className="btn-primary btn-sm inline-flex items-center gap-1.5 h-9"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{ui.addColorBtn}</span>
                    </button>
                    {newColorError && (
                      <div className="flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400 self-center">
                        <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                        <span>{ui.errors[newColorError]}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Side-by-Side Swatches Comparison */}
            <div className="card p-5 flex flex-col gap-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                <Eye className="w-4 h-4 text-brand-500" />
                <span>{ui.comparisonTitle}</span>
              </div>

              {validColors.length === 0 ? (
                <div className="py-8 text-center text-sm text-gray-500 dark:text-gray-400">
                  {ui.noValidColors}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <div className="min-w-[680px] flex flex-col gap-3">
                    {/* Column Headers */}
                    <div className="grid grid-cols-5 gap-3 text-xs">
                      <div className="p-2.5 rounded-lg bg-gray-100 dark:bg-gray-800/80">
                        <div className="font-semibold text-gray-900 dark:text-gray-100">
                          {ui.normalVision}
                        </div>
                        <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                          RGB
                        </div>
                      </div>
                      {COLOR_VISION_TYPES.map(type => (
                        <div
                          key={type}
                          className="p-2.5 rounded-lg bg-gray-100 dark:bg-gray-800/80"
                        >
                          <div className="font-semibold text-gray-900 dark:text-gray-100">
                            {ui.visionInfo[type].name}
                          </div>
                          <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                            {ui.visionInfo[type].short} · {VISION_PERCENTAGES[type]}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Rows */}
                    {validColors.map(color => (
                      <div key={color.id} className="grid grid-cols-5 gap-3">
                        {/* Original Swatch */}
                        <button
                          type="button"
                          onClick={() => handleCopySingleHex(color.hex, `orig-${color.id}`)}
                          title={ui.clickToCopy}
                          className="group flex flex-col rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 text-left hover:ring-2 hover:ring-brand-500 transition-all"
                        >
                          <div
                            className="h-16 w-full flex items-end justify-between p-2"
                            style={{
                              backgroundColor: color.hex,
                              color: getContrastingTextColor(color.rgb),
                            }}
                          >
                            <span className="text-xs font-mono font-semibold">{color.hex}</span>
                            {copiedKey === `orig-${color.id}` ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <Copy className="w-3.5 h-3.5 opacity-0 group-hover:opacity-80 transition-opacity" />
                            )}
                          </div>
                          <div className="px-2.5 py-1.5 bg-white dark:bg-gray-900 text-[11px] font-mono text-gray-500 dark:text-gray-400 flex items-center justify-between w-full">
                            <span>
                              {color.rgb.r}, {color.rgb.g}, {color.rgb.b}
                            </span>
                            {copiedKey === `orig-${color.id}` && (
                              <span className="text-emerald-600 dark:text-emerald-400 font-sans font-medium">
                                {ui.copiedBadge}
                              </span>
                            )}
                          </div>
                        </button>

                        {/* 4 Simulated Swatches */}
                        {COLOR_VISION_TYPES.map(type => {
                          const sim = color.simulations[type]
                          const key = `${type}-${color.id}`
                          const isCopied = copiedKey === key
                          return (
                            <button
                              key={type}
                              type="button"
                              onClick={() => handleCopySingleHex(sim.hex, key)}
                              title={ui.clickToCopy}
                              className="group flex flex-col rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 text-left hover:ring-2 hover:ring-brand-500 transition-all"
                            >
                              <div
                                className="h-16 w-full flex items-end justify-between p-2"
                                style={{
                                  backgroundColor: sim.hex,
                                  color: getContrastingTextColor(sim.rgb),
                                }}
                              >
                                <span className="text-xs font-mono font-semibold">{sim.hex}</span>
                                {isCopied ? (
                                  <Check className="w-3.5 h-3.5" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5 opacity-0 group-hover:opacity-80 transition-opacity" />
                                )}
                              </div>
                              <div className="px-2.5 py-1.5 bg-white dark:bg-gray-900 text-[11px] font-mono text-gray-500 dark:text-gray-400 flex items-center justify-between w-full">
                                <span>
                                  {sim.rgb.r}, {sim.rgb.g}, {sim.rgb.b}
                                </span>
                                {isCopied && (
                                  <span className="text-emerald-600 dark:text-emerald-400 font-sans font-medium">
                                    {ui.copiedBadge}
                                  </span>
                                )}
                              </div>
                            </button>
                          )
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Matrix Explanations */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-gray-100 dark:border-gray-800">
                {COLOR_VISION_TYPES.map(type => (
                  <div
                    key={type}
                    className="p-3 rounded-lg bg-gray-50 dark:bg-gray-900/60 border border-gray-100 dark:border-gray-800 text-xs"
                  >
                    <div className="font-semibold text-gray-800 dark:text-gray-200">
                      {ui.visionInfo[type].name}
                    </div>
                    <p className="text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">
                      {ui.visionInfo[type].desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Distinguishability & Palette Advice */}
            <div className="card p-5 flex flex-col gap-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                <Lightbulb className="w-4 h-4 text-amber-500" />
                <span>{ui.adviceTitle}</span>
              </div>

              {validColors.length < 2 ? (
                <div className="text-sm text-gray-500 dark:text-gray-400">{ui.adviceNeedTwo}</div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {distinguishability.map(item => {
                      const badgeCls =
                        item.status === 'good'
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : item.status === 'caution'
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                            : 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                      const Icon =
                        item.status === 'good'
                          ? CheckCircle2
                          : item.status === 'caution'
                            ? AlertTriangle
                            : ShieldAlert

                      return (
                        <div
                          key={item.type}
                          className="p-3.5 rounded-xl border border-gray-200 dark:border-gray-800 flex flex-col gap-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                              {ui.visionInfo[item.type].name}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${badgeCls}`}
                            >
                              <Icon className="w-3 h-3" />
                              <span>{ui.adviceStatuses[item.status]}</span>
                            </span>
                          </div>
                          <div className="text-xs font-mono text-gray-500 dark:text-gray-400">
                            {ui.minDeltaE}:{' '}
                            {Number.isFinite(item.minDeltaE) ? item.minDeltaE.toFixed(1) : '-'}
                          </div>
                          {item.confusablePairs.length > 0 && (
                            <div className="flex flex-col gap-1.5 pt-1 border-t border-gray-100 dark:border-gray-800">
                              {item.confusablePairs.slice(0, 3).map(pair => (
                                <div
                                  key={`${pair.indexA}-${pair.indexB}`}
                                  className="flex items-center justify-between gap-2 text-[11px]"
                                >
                                  <div className="flex items-center gap-1.5">
                                    <span
                                      className="w-3.5 h-3.5 rounded border border-black/15"
                                      style={{ backgroundColor: pair.simHexA }}
                                    />
                                    <span
                                      className="w-3.5 h-3.5 rounded border border-black/15"
                                      style={{ backgroundColor: pair.simHexB }}
                                    />
                                    <span className="font-mono text-gray-600 dark:text-gray-300">
                                      #{pair.indexA + 1} ↔ #{pair.indexB + 1}
                                    </span>
                                  </div>
                                  <span className="font-mono text-gray-400">
                                    ΔE {pair.deltaE.toFixed(1)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>

                  {!hasAnyConfusable && (
                    <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300">
                      <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                      <span>{ui.allGoodMessage}</span>
                    </div>
                  )}
                </>
              )}

              <div className="rounded-xl bg-gray-50 dark:bg-gray-900/60 border border-gray-100 dark:border-gray-800 p-4 flex flex-col gap-2">
                <div className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                  {ui.adviceTipsTitle}
                </div>
                <ul className="list-disc list-inside space-y-1 text-xs text-gray-600 dark:text-gray-400 leading-relaxed">
                  {ui.adviceTips.map((tip, i) => (
                    <li key={i}>{tip}</li>
                  ))}
                </ul>
              </div>
            </div>
          </>
        ) : (
          /* Image Simulation Mode */
          <>
            <div className="card p-5 flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.imageUploadTitle}
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.imageUploadHint}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleLoadSampleImage}
                    className="btn-secondary btn-sm inline-flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{ui.loadSampleBtn}</span>
                  </button>
                  {imageSrc && (
                    <button
                      type="button"
                      onClick={() => {
                        setImageSrc(null)
                        setImageName('')
                        setImageDims(null)
                        setImageError(null)
                      }}
                      className="btn-secondary btn-sm inline-flex items-center gap-1.5 text-gray-600 dark:text-gray-300"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{ui.clearImageBtn}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Dropzone */}
              <div
                onDragOver={e => {
                  e.preventDefault()
                  setIsDragging(true)
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={e => {
                  e.preventDefault()
                  setIsDragging(false)
                  handleImageFile(e.dataTransfer.files?.[0])
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`cursor-pointer rounded-xl border-2 border-dashed p-6 text-center transition-colors flex flex-col items-center justify-center gap-2 ${
                  isDragging
                    ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-950/20'
                    : 'border-gray-300 dark:border-gray-700 hover:border-brand-400 dark:hover:border-brand-500'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={e => handleImageFile(e.target.files?.[0])}
                  className="hidden"
                />
                <Upload className="w-7 h-7 text-gray-400" />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-200">
                  {ui.chooseImageBtn}
                </span>
                {imageName && imageDims && (
                  <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                    {imageName} ({imageDims.width} × {imageDims.height})
                  </span>
                )}
              </div>

              {imageError && (
                <div className="flex items-center gap-2 text-xs text-red-600 dark:text-red-400">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{imageError}</span>
                </div>
              )}
            </div>

            {imageSrc && (
              <>
                {/* Side-by-Side Detailed Comparison */}
                <div className="card p-5 flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                        {ui.activeFilterLabel}:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {COLOR_VISION_TYPES.map(type => (
                          <button
                            key={type}
                            type="button"
                            onClick={() => setActiveImageFilter(type)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                              activeImageFilter === type
                                ? 'bg-brand-600 text-white border-brand-600'
                                : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-brand-400'
                            }`}
                          >
                            {ui.visionInfo[type].name}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleDownloadSimulated}
                      className="btn-secondary btn-sm inline-flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{ui.downloadBtn}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                      <div className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                        {ui.beforeLabel}
                      </div>
                      <div className="rounded-xl overflow-hidden border border-gray-200 dark:border-gray-800 bg-gray-100 dark:bg-gray-950 flex items-center justify-center p-2">
                        <canvas
                          ref={origCanvasRef}
                          className="max-w-full max-h-[380px] object-contain rounded"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <div className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                        {ui.afterLabel} · {ui.visionInfo[activeImageFilter].name}
                      </div>
                      <div className="rounded-xl overflow-hidden border border-gray-200 dark:border-gray-800 bg-gray-100 dark:bg-gray-950 flex items-center justify-center p-2">
                        <canvas
                          ref={activeSimCanvasRef}
                          className="max-w-full max-h-[380px] object-contain rounded"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* All 4 Vision Types Grid */}
                <div className="card p-5 flex flex-col gap-4">
                  <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.allFourTitle}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {COLOR_VISION_TYPES.map(type => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setActiveImageFilter(type)}
                        className={`flex flex-col gap-2 p-2.5 rounded-xl border text-left transition-all ${
                          activeImageFilter === type
                            ? 'border-brand-500 ring-2 ring-brand-500/30'
                            : 'border-gray-200 dark:border-gray-800 hover:border-brand-400'
                        }`}
                      >
                        <div className="rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-950 flex items-center justify-center">
                          <canvas
                            ref={el => {
                              gridCanvasRefs.current[type] = el
                            }}
                            className="w-full max-h-44 object-contain"
                          />
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                            {ui.visionInfo[type].name}
                          </div>
                          <div className="text-[11px] text-gray-500 dark:text-gray-400">
                            {ui.visionInfo[type].short}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </ToolPage>
  )
}
