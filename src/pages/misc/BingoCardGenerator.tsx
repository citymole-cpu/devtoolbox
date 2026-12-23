import { useState, useMemo, useCallback } from 'react'
import {
  Printer,
  Shuffle,
  ShieldCheck,
  AlertCircle,
  Hash,
  Type,
  Sparkles,
  Trash2,
  Star,
  RotateCcw,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  ALLOWED_CARD_COUNTS,
  BINGO_CELLS_WITH_FREE,
  BINGO_TOTAL_CELLS,
  BINGO_PRESETS,
  MAX_CUSTOM_ITEMS,
  parseCustomItems,
  generateBingoCards,
  formatBingoCardsForCopy,
  serializeBingoCard,
  type SupportedLocale,
  type BingoMode,
  type BingoErrorCode,
  type AllowedCardCount,
  type GenerateBingoCardsResult,
} from '../../lib/bingoCardGenerator'

interface BingoCopy {
  privacyBadge: string
  privacyNote: string
  settingsTitle: string
  modeLabel: string
  modeNumbers: string
  modeCustom: string
  modeNumbersHint: string
  cardCountLabel: string
  cardCountUnit: (n: number) => string
  titleLabel: string
  titlePlaceholder: string
  defaultCardTitle: string
  freeCenterLabel: string
  freeCenterHint: string
  freeTextLabel: string
  freeTextPlaceholder: string
  customInputTitle: string
  customInputPlaceholder: string
  customInputHint: (required: number) => string
  customCountBadge: (actual: number, required: number) => string
  removedMeta: (empty: number, dupes: number) => string
  dedupToggle: string
  presetsLabel: string
  clearList: string
  regenerateBtn: string
  resetBtn: string
  printBtn: string
  copyAllBtn: string
  copyCardBtn: string
  previewTip: string
  clearMarksBtn: string
  cardsSummary: (count: number, mode: BingoMode) => string
  cardLabel: (code: string) => string
  errorTitle: string
  rangeNote: string
  uniqueWarning: string
  errors: Record<BingoErrorCode, (detail?: GenerateBingoCardsResult['errorDetail']) => string>
  emptyStateTitle: string
  emptyStateDesc: string
  customListAria: string
  titleInputAria: string
  printHint: string
}

const BINGO_I18N: Record<SupportedLocale, BingoCopy> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 零上传零持久化',
    privacyNote:
      '宾果卡洗牌与排版全部在浏览器本地通过 Web Crypto API 完成，零网络请求，词条与卡片不会上传或保存，刷新页面即清空。',
    settingsTitle: '生成设置',
    modeLabel: '卡片模式',
    modeNumbers: '经典数字（1–75）',
    modeCustom: '自定义词条',
    modeNumbersHint: '标准 B/I/N/G/O 五列区间：B(1–15)、I(16–30)、N(31–45)、G(46–60)、O(61–75)，列内不重复。',
    cardCountLabel: '生成张数',
    cardCountUnit: n => `${n} 张`,
    titleLabel: '卡片标题（可选）',
    titlePlaceholder: '例如：团建宾果夜 / 周五派对',
    defaultCardTitle: 'BINGO',
    freeCenterLabel: '中心 FREE 格',
    freeCenterHint: '开启后中间格为免填奖励格（自定义模式需 24 个词条，关闭需 25 个）。',
    freeTextLabel: '中心格文字',
    freeTextPlaceholder: 'FREE',
    customInputTitle: '自定义词条（每行一个，或用逗号/分号/Tab 分隔）',
    customInputPlaceholder: '例如：\n爱喝黑咖啡\n养过猫或狗\n会弹一种乐器\n...',
    customInputHint: required => `至少需要 ${required} 个不重复词条（最多 ${MAX_CUSTOM_ITEMS} 个），保留词条内空格。`,
    customCountBadge: (actual, required) => `${actual} / ${required} 词`,
    removedMeta: (empty, dupes) => {
      const parts: string[] = []
      if (empty > 0) parts.push(`已过滤 ${empty} 个空项`)
      if (dupes > 0) parts.push(`已去重 ${dupes} 项`)
      return parts.join(' · ')
    },
    dedupToggle: '自动去重',
    presetsLabel: '快速示例',
    clearList: '清空词条',
    regenerateBtn: '重新生成',
    resetBtn: '重置',
    printBtn: '打印卡片',
    copyAllBtn: '复制全部文本',
    copyCardBtn: '复制此卡',
    previewTip: '点击格子可临时预览标记（打印时自动输出空白卡片）。',
    clearMarksBtn: '清除标记',
    cardsSummary: (count, mode) =>
      `已生成 ${count} 张 5×5 ${mode === 'numbers' ? '经典数字' : '自定义词条'}宾果卡`,
    cardLabel: code => `NO. ${code}`,
    errorTitle: '无法生成宾果卡',
    rangeNote: 'B:1–15  I:16–30  N:31–45  G:46–60  O:61–75',
    uniqueWarning: '当前随机源未能保证所有卡片完全不同，请点击重新生成。',
    errors: {
      invalid_card_count: detail => `生成张数非法（当前：${String(detail?.actual)}），请选择 ${detail?.min ?? 1}–${detail?.max ?? 20} 之间的整数。`,
      empty_items: detail => `请先输入至少 ${detail?.required ?? BINGO_CELLS_WITH_FREE} 个词条。`,
      too_few_items: detail => `有效词条不足：当前 ${detail?.actual ?? 0} 个，至少需要 ${detail?.required ?? BINGO_CELLS_WITH_FREE} 个。`,
      too_many_items: detail => `词条数量超出上限：当前 ${detail?.actual ?? 0} 个，最多支持 ${detail?.max ?? MAX_CUSTOM_ITEMS} 个。`,
    },
    emptyStateTitle: '尚未生成宾果卡',
    emptyStateDesc: '请先在左侧输入足够的词条或切换到经典数字模式。',
    customListAria: '自定义宾果词条输入框',
    titleInputAria: '宾果卡标题输入框',
    printHint: '打印预览会自动隐藏侧栏、标题与操作按钮，仅输出纯净卡片。',
  },
  'en-US': {
    privacyBadge: '100% Local · No Upload or Storage',
    privacyNote:
      'All shuffling and layout run locally in your browser using the Web Crypto API. Zero network requests, no uploads, and nothing is saved across page refreshes.',
    settingsTitle: 'Card Settings',
    modeLabel: 'Card Mode',
    modeNumbers: 'Classic Numbers (1–75)',
    modeCustom: 'Custom Words',
    modeNumbersHint: 'Standard B/I/N/G/O columns: B(1–15), I(16–30), N(31–45), G(46–60), O(61–75) with no duplicates per column.',
    cardCountLabel: 'Number of Cards',
    cardCountUnit: n => `${n} ${n === 1 ? 'Card' : 'Cards'}`,
    titleLabel: 'Card Title (optional)',
    titlePlaceholder: 'e.g. Friday Bingo Night',
    defaultCardTitle: 'BINGO',
    freeCenterLabel: 'Center FREE Space',
    freeCenterHint: 'Turn on for a free center square (24 custom items required; 25 when off).',
    freeTextLabel: 'Center Label',
    freeTextPlaceholder: 'FREE',
    customInputTitle: 'Custom Terms (one per line, or comma/semicolon/tab separated)',
    customInputPlaceholder: 'e.g.\nDrinks black coffee\nHas a pet\nPlays an instrument\n...',
    customInputHint: required => `At least ${required} unique terms required (up to ${MAX_CUSTOM_ITEMS}). Spaces inside phrases are kept.`,
    customCountBadge: (actual, required) => `${actual} / ${required} items`,
    removedMeta: (empty, dupes) => {
      const parts: string[] = []
      if (empty > 0) parts.push(`${empty} empty ignored`)
      if (dupes > 0) parts.push(`${dupes} duplicates removed`)
      return parts.join(' · ')
    },
    dedupToggle: 'Deduplicate',
    presetsLabel: 'Quick Presets',
    clearList: 'Clear',
    regenerateBtn: 'Regenerate',
    resetBtn: 'Reset',
    printBtn: 'Print Cards',
    copyAllBtn: 'Copy All',
    copyCardBtn: 'Copy Card',
    previewTip: 'Click cells to preview dab marks (printed cards stay clean and blank).',
    clearMarksBtn: 'Clear Marks',
    cardsSummary: (count, mode) =>
      `Generated ${count} 5×5 ${mode === 'numbers' ? 'classic number' : 'custom word'} bingo ${count === 1 ? 'card' : 'cards'}`,
    cardLabel: code => `NO. ${code}`,
    errorTitle: 'Cannot Generate Cards',
    rangeNote: 'B:1–15  I:16–30  N:31–45  G:46–60  O:61–75',
    uniqueWarning: 'Could not guarantee all cards are unique with the current random source. Try regenerating.',
    errors: {
      invalid_card_count: detail => `Invalid card count (${String(detail?.actual)}). Choose an integer between ${detail?.min ?? 1} and ${detail?.max ?? 20}.`,
      empty_items: detail => `Enter at least ${detail?.required ?? BINGO_CELLS_WITH_FREE} terms to generate custom cards.`,
      too_few_items: detail => `Not enough unique terms: ${detail?.actual ?? 0} entered, ${detail?.required ?? BINGO_CELLS_WITH_FREE} required.`,
      too_many_items: detail => `Too many terms: ${detail?.actual ?? 0} entered, maximum is ${detail?.max ?? MAX_CUSTOM_ITEMS}.`,
    },
    emptyStateTitle: 'No Cards Generated Yet',
    emptyStateDesc: 'Add enough custom terms or switch back to Classic Numbers mode.',
    customListAria: 'Custom bingo terms input',
    titleInputAria: 'Bingo card title input',
    printHint: 'Print view hides the sidebar, header, and controls automatically so only the cards print.',
  },
  'ja-JP': {
    privacyBadge: 'ブラウザ完結 · 送信・保存なし',
    privacyNote:
      'シャッフルとカード生成はすべて Web Crypto API を使ってブラウザ内で完結します。通信・アップロード・保存は一切行われず、再読み込みで消去されます。',
    settingsTitle: '生成設定',
    modeLabel: 'カードモード',
    modeNumbers: 'クラシック数字（1–75）',
    modeCustom: 'カスタム単語',
    modeNumbersHint: '標準 B/I/N/G/O 列範囲：B(1–15)、I(16–30)、N(31–45)、G(46–60)、O(61–75)、各列重複なし。',
    cardCountLabel: '生成枚数',
    cardCountUnit: n => `${n} 枚`,
    titleLabel: 'カードタイトル（任意）',
    titlePlaceholder: '例：歓迎会ビンゴ大会',
    defaultCardTitle: 'BINGO',
    freeCenterLabel: '中央 FREE マス',
    freeCenterHint: 'オンにすると中央がフリーマスになります（カスタム時は24語、オフ時は25語必要）。',
    freeTextLabel: '中央ラベル',
    freeTextPlaceholder: 'FREE',
    customInputTitle: 'カスタム単語（1行1語、またはカンマ/セミコロン/タブ区切り）',
    customInputPlaceholder: '例：\nブラックコーヒー派\nペットを飼っている\n楽器が弾ける\n...',
    customInputHint: required => `重複なしで ${required} 語以上必要です（最大 ${MAX_CUSTOM_ITEMS} 語）。語句内のスペースは保持されます。`,
    customCountBadge: (actual, required) => `${actual} / ${required} 語`,
    removedMeta: (empty, dupes) => {
      const parts: string[] = []
      if (empty > 0) parts.push(`空行 ${empty} 件除外`)
      if (dupes > 0) parts.push(`重複 ${dupes} 件除外`)
      return parts.join(' · ')
    },
    dedupToggle: '重複を自動除外',
    presetsLabel: 'サンプル',
    clearList: 'クリア',
    regenerateBtn: '再生成',
    resetBtn: 'リセット',
    printBtn: 'カードを印刷',
    copyAllBtn: 'すべてコピー',
    copyCardBtn: 'コピー',
    previewTip: 'マスをクリックして仮チェックできます（印刷時は白紙カードで出力されます）。',
    clearMarksBtn: 'マーク解除',
    cardsSummary: (count, mode) =>
      `5×5 ${mode === 'numbers' ? 'クラシック数字' : 'カスタム単語'}ビンゴカードを ${count} 枚生成しました`,
    cardLabel: code => `NO. ${code}`,
    errorTitle: 'カードを生成できません',
    rangeNote: 'B:1–15  I:16–30  N:31–45  G:46–60  O:61–75',
    uniqueWarning: '現在の乱数ソースでは全カードの重複回避を保証できませんでした。再生成してください。',
    errors: {
      invalid_card_count: detail => `枚数が不正です（現在：${String(detail?.actual)}）。${detail?.min ?? 1}〜${detail?.max ?? 20} の整数を指定してください。`,
      empty_items: detail => `${detail?.required ?? BINGO_CELLS_WITH_FREE} 語以上の単語を入力してください。`,
      too_few_items: detail => `単語数が不足しています：現在 ${detail?.actual ?? 0} 語、最低 ${detail?.required ?? BINGO_CELLS_WITH_FREE} 語必要です。`,
      too_many_items: detail => `単語数が上限を超えています：現在 ${detail?.actual ?? 0} 語、最大 ${detail?.max ?? MAX_CUSTOM_ITEMS} 語です。`,
    },
    emptyStateTitle: 'ビンゴカードがありません',
    emptyStateDesc: '十分なカスタム単語を入力するか、クラシック数字モードに切り替えてください。',
    customListAria: 'カスタムビンゴ単語入力欄',
    titleInputAria: 'ビンゴカードタイトル入力欄',
    printHint: '印刷時はサイドバー・ヘッダー・操作パネルを自動で非表示にし、カードのみ印刷します。',
  },
}

const BINGO_PRINT_CSS = `
@media print {
  @page {
    size: auto;
    margin: 10mm;
  }
  html, body, #root, main {
    height: auto !important;
    min-height: 0 !important;
    overflow: visible !important;
    background: #ffffff !important;
    color: #111827 !important;
  }
  body:has(#bingo-print-area) .h-screen,
  body:has(#bingo-print-area) .overflow-hidden {
    height: auto !important;
    overflow: visible !important;
    display: block !important;
  }
  body:has(#bingo-print-area) aside,
  body:has(#bingo-print-area) header,
  body:has(#bingo-print-area) footer,
  body:has(#bingo-print-area) nav,
  body:has(#bingo-print-area) .bingo-no-print {
    display: none !important;
  }
  body:has(#bingo-print-area) main {
    padding: 0 !important;
    margin: 0 !important;
  }
  body:has(#bingo-print-area) main > div {
    max-width: none !important;
    margin: 0 !important;
  }
  body:has(#bingo-print-area) main > div > div > :not(.flex-1) {
    display: none !important;
  }
  #bingo-print-area {
    display: grid !important;
    gap: 8mm !important;
    width: 100% !important;
  }
  #bingo-print-area[data-count="1"] {
    grid-template-columns: 1fr !important;
    max-width: 155mm !important;
    margin: 0 auto !important;
  }
  #bingo-print-area[data-count="2"] {
    grid-template-columns: 1fr !important;
    max-width: 130mm !important;
    margin: 0 auto !important;
  }
  #bingo-print-area[data-count="4"],
  #bingo-print-area[data-count="6"] {
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  }
  .bingo-print-sheet {
    break-inside: avoid !important;
    page-break-inside: avoid !important;
    border: 2px solid #111827 !important;
    border-radius: 6px !important;
    box-shadow: none !important;
    background: #ffffff !important;
    color: #111827 !important;
    padding: 4mm !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  #bingo-print-area[data-count="6"] .bingo-print-sheet {
    padding: 3mm !important;
  }
  .bingo-print-title {
    color: #111827 !important;
  }
  .bingo-print-meta {
    color: #4b5563 !important;
  }
  .bingo-print-header-cell {
    background: #111827 !important;
    color: #ffffff !important;
    border-color: #111827 !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  .bingo-print-cell {
    border-color: #374151 !important;
    background: #ffffff !important;
    color: #111827 !important;
    box-shadow: none !important;
  }
  #bingo-print-area[data-count="4"] .bingo-print-cell {
    aspect-ratio: auto !important;
    min-height: 18mm !important;
  }
  #bingo-print-area[data-count="6"] .bingo-print-cell {
    aspect-ratio: auto !important;
    min-height: 12mm !important;
    font-size: 11px !important;
  }
  .bingo-print-free {
    background: #f3f4f6 !important;
    color: #111827 !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  .bingo-screen-mark {
    display: none !important;
  }
}
`

const COLUMN_HEADER_COLORS = [
  'bg-rose-600 text-white border-rose-700',
  'bg-amber-500 text-white border-amber-600',
  'bg-emerald-600 text-white border-emerald-700',
  'bg-sky-600 text-white border-sky-700',
  'bg-violet-600 text-white border-violet-700',
]

export default function BingoCardGenerator() {
  const { language } = useI18n()
  const locale: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const copy = BINGO_I18N[locale]

  const [mode, setMode] = useState<BingoMode>('numbers')
  const [cardCount, setCardCount] = useState<AllowedCardCount>(4)
  const [freeCenter, setFreeCenter] = useState<boolean>(true)
  const [freeLabel, setFreeLabel] = useState<string>('FREE')
  const [cardTitle, setCardTitle] = useState<string>('')
  const [customRaw, setCustomRaw] = useState<string>(() =>
    BINGO_PRESETS[0].items[locale].join('\n')
  )
  const [deduplicateCustom, setDeduplicateCustom] = useState<boolean>(true)
  const [regenKey, setRegenKey] = useState<number>(0)
  const [markedCells, setMarkedCells] = useState<Set<string>>(() => new Set())

  const parsedCustom = useMemo(
    () =>
      parseCustomItems(customRaw, {
        deduplicate: deduplicateCustom,
        freeCenter,
        maxItems: MAX_CUSTOM_ITEMS,
      }),
    [customRaw, deduplicateCustom, freeCenter]
  )

  const result = useMemo<GenerateBingoCardsResult>(() => {
    // Include regenKey so Regenerate produces a fresh batch via Web Crypto RNG.
    void regenKey
    return generateBingoCards({
      mode,
      cardCount,
      freeCenter,
      freeLabel: freeLabel.trim() || 'FREE',
      title: cardTitle.trim() || copy.defaultCardTitle,
      customItems: mode === 'custom' ? parsedCustom.items : undefined,
      deduplicateCustom,
    })
  }, [
    regenKey,
    mode,
    cardCount,
    freeCenter,
    freeLabel,
    cardTitle,
    copy.defaultCardTitle,
    parsedCustom.items,
    deduplicateCustom,
  ])

  const allCopyText = useMemo(
    () => (result.ok ? formatBingoCardsForCopy(result.cards) : ''),
    [result]
  )

  const handleRegenerate = useCallback(() => {
    setRegenKey(k => k + 1)
    setMarkedCells(new Set())
  }, [])

  const handleReset = useCallback(() => {
    setMode('numbers')
    setCardCount(4)
    setFreeCenter(true)
    setFreeLabel('FREE')
    setCardTitle('')
    setDeduplicateCustom(true)
    setCustomRaw(BINGO_PRESETS[0].items[locale].join('\n'))
    setMarkedCells(new Set())
    setRegenKey(k => k + 1)
  }, [locale])

  const handleApplyPreset = useCallback(
    (presetId: string) => {
      const preset = BINGO_PRESETS.find(p => p.id === presetId)
      if (!preset) return
      setCustomRaw(preset.items[locale].join('\n'))
      setMarkedCells(new Set())
      setRegenKey(k => k + 1)
    },
    [locale]
  )

  const handleToggleMark = useCallback((cardIndex: number, row: number, col: number) => {
    const key = `${cardIndex}:${row}:${col}`
    setMarkedCells(prev => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }, [])

  const handlePrint = useCallback(() => {
    window.print()
  }, [])

  const requiredCustomCount = freeCenter ? BINGO_CELLS_WITH_FREE : BINGO_TOTAL_CELLS
  const removedInfo = copy.removedMeta(parsedCustom.removedEmpty, parsedCustom.removedDuplicates)

  return (
    <ToolPage>
      <style>{BINGO_PRINT_CSS}</style>

      <div className="space-y-6">
        {/* Privacy notice */}
        <div className="bingo-no-print flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
          <ShieldCheck className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
          <div className="space-y-0.5">
            <div className="font-semibold">{copy.privacyBadge}</div>
            <p className="text-xs leading-relaxed opacity-90">{copy.privacyNote}</p>
          </div>
        </div>

        {/* Settings Panel */}
        <div className="bingo-no-print card p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold">{copy.settingsTitle}</h2>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRegenerate}
                disabled={!result.ok}
                className="btn-primary btn-sm"
              >
                <Shuffle className="h-3.5 w-3.5" />
                {copy.regenerateBtn}
              </button>
              <button
                type="button"
                onClick={handlePrint}
                disabled={!result.ok}
                className="btn-secondary btn-sm"
              >
                <Printer className="h-3.5 w-3.5" />
                {copy.printBtn}
              </button>
              <CopyButton text={allCopyText} label={copy.copyAllBtn} />
              <button type="button" onClick={handleReset} className="btn-ghost btn-sm">
                <RotateCcw className="h-3.5 w-3.5" />
                {copy.resetBtn}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Mode Switch */}
            <div className="space-y-2">
              <label className="label">{copy.modeLabel}</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMode('numbers')
                    setMarkedCells(new Set())
                  }}
                  aria-pressed={mode === 'numbers'}
                  className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors ${
                    mode === 'numbers'
                      ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-500 dark:bg-brand-950/50 dark:text-brand-300'
                      : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800'
                  }`}
                >
                  <Hash className="h-4 w-4" />
                  <span>{copy.modeNumbers}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('custom')
                    setMarkedCells(new Set())
                  }}
                  aria-pressed={mode === 'custom'}
                  className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors ${
                    mode === 'custom'
                      ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-500 dark:bg-brand-950/50 dark:text-brand-300'
                      : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800'
                  }`}
                >
                  <Type className="h-4 w-4" />
                  <span>{copy.modeCustom}</span>
                </button>
              </div>
              {mode === 'numbers' && (
                <p className="text-xs text-gray-500 dark:text-gray-400">{copy.modeNumbersHint}</p>
              )}
            </div>

            {/* Card Count Selector */}
            <div className="space-y-2">
              <label className="label">{copy.cardCountLabel}</label>
              <div className="grid grid-cols-4 gap-2">
                {ALLOWED_CARD_COUNTS.map(count => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => {
                      setCardCount(count)
                      setMarkedCells(new Set())
                    }}
                    aria-pressed={cardCount === count}
                    className={`rounded-lg border px-3 py-2.5 text-sm font-semibold transition-colors ${
                      cardCount === count
                        ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-500 dark:bg-brand-950/50 dark:text-brand-300'
                        : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800'
                    }`}
                  >
                    {copy.cardCountUnit(count)}
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">{copy.printHint}</p>
            </div>

            {/* Card Title */}
            <div className="space-y-1.5">
              <label htmlFor="bingo-title" className="label">
                {copy.titleLabel}
              </label>
              <input
                id="bingo-title"
                type="text"
                value={cardTitle}
                onChange={e => setCardTitle(e.target.value)}
                maxLength={40}
                placeholder={copy.titlePlaceholder}
                aria-label={copy.titleInputAria}
                className="input-field"
              />
            </div>

            {/* FREE Center Toggle + Label */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="label">{copy.freeCenterLabel}</label>
                <label className="flex h-[38px] cursor-pointer items-center gap-2.5 rounded-lg border border-gray-200 bg-white px-3 text-sm dark:border-gray-800 dark:bg-gray-900">
                  <input
                    type="checkbox"
                    checked={freeCenter}
                    onChange={e => {
                      setFreeCenter(e.target.checked)
                      setMarkedCells(new Set())
                    }}
                    className="h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span className="truncate font-medium">{copy.freeCenterLabel}</span>
                </label>
                <p className="text-xs text-gray-500 dark:text-gray-400">{copy.freeCenterHint}</p>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="bingo-free-label" className="label">
                  {copy.freeTextLabel}
                </label>
                <input
                  id="bingo-free-label"
                  type="text"
                  value={freeLabel}
                  onChange={e => setFreeLabel(e.target.value)}
                  disabled={!freeCenter}
                  maxLength={12}
                  placeholder={copy.freeTextPlaceholder}
                  className="input-field disabled:opacity-50"
                />
              </div>
            </div>
          </div>

          {/* Custom Terms Editor */}
          {mode === 'custom' && (
            <div className="space-y-3 border-t pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor="bingo-custom-items" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    {copy.customInputTitle}
                  </label>
                  <span
                    className={`badge ${
                      parsedCustom.ok
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                    }`}
                  >
                    {copy.customCountBadge(parsedCustom.items.length, requiredCustomCount)}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex cursor-pointer items-center gap-1.5 text-xs text-gray-600 dark:text-gray-400">
                    <input
                      type="checkbox"
                      checked={deduplicateCustom}
                      onChange={e => setDeduplicateCustom(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                    />
                    <span>{copy.dedupToggle}</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setCustomRaw('')}
                    className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {copy.clearList}
                  </button>
                </div>
              </div>

              <textarea
                id="bingo-custom-items"
                value={customRaw}
                onChange={e => {
                  setCustomRaw(e.target.value)
                  setMarkedCells(new Set())
                }}
                rows={6}
                placeholder={copy.customInputPlaceholder}
                aria-label={copy.customListAria}
                className="input-field font-sans leading-relaxed"
              />

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400">
                <span>
                  {copy.customInputHint(requiredCustomCount)}
                  {removedInfo ? `（${removedInfo}）` : ''}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 font-medium text-gray-600 dark:text-gray-300">
                    <Sparkles className="h-3 w-3" />
                    {copy.presetsLabel}:
                  </span>
                  {BINGO_PRESETS.map(preset => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleApplyPreset(preset.id)}
                      className="rounded-md border border-gray-200 bg-gray-50 px-2 py-0.5 text-xs text-gray-700 hover:border-brand-300 hover:text-brand-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:border-brand-600"
                    >
                      {preset.label[locale]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Error Alert */}
        {!result.ok && result.error && (
          <div
            role="alert"
            className="bingo-no-print flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-600 dark:text-red-400" />
            <div>
              <div className="font-semibold">{copy.errorTitle}</div>
              <p className="mt-0.5 text-xs">{copy.errors[result.error](result.errorDetail)}</p>
            </div>
          </div>
        )}

        {/* Toolbar above cards */}
        {result.ok && (
          <div className="bingo-no-print flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-gray-700 dark:text-gray-200">
                {copy.cardsSummary(result.cards.length, result.mode)}
              </span>
              <span>·</span>
              <span>{copy.previewTip}</span>
              {!result.allUnique && (
                <span className="text-amber-600 dark:text-amber-400">({copy.uniqueWarning})</span>
              )}
            </div>
            {markedCells.size > 0 && (
              <button
                type="button"
                onClick={() => setMarkedCells(new Set())}
                className="font-medium text-brand-600 hover:underline dark:text-brand-400"
              >
                {copy.clearMarksBtn} ({markedCells.size})
              </button>
            )}
          </div>
        )}

        {/* Printable Bingo Cards Area */}
        {result.ok ? (
          <div
            id="bingo-print-area"
            data-count={String(result.cards.length)}
            className={`grid gap-6 ${
              result.cards.length === 1
                ? 'mx-auto max-w-xl grid-cols-1'
                : 'grid-cols-1 md:grid-cols-2'
            }`}
          >
            {result.cards.map(card => (
              <section
                key={`${regenKey}-${card.code}`}
                className="bingo-print-sheet rounded-2xl border-2 border-gray-800 bg-white p-4 shadow-sm dark:border-gray-600 dark:bg-gray-900 sm:p-5"
              >
                {/* Card Header */}
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="bingo-print-title truncate text-lg font-extrabold tracking-wide text-gray-900 dark:text-gray-100">
                      {card.title || copy.defaultCardTitle}
                    </h3>
                    <div className="bingo-print-meta text-[11px] font-medium text-gray-500 dark:text-gray-400">
                      {copy.cardLabel(card.code)}
                      {card.mode === 'numbers' ? ` · ${copy.rangeNote}` : ''}
                    </div>
                  </div>
                  <div className="bingo-no-print flex-shrink-0">
                    <CopyButton
                      text={serializeBingoCard(card)}
                      label={copy.copyCardBtn}
                    />
                  </div>
                </div>

                {/* B I N G O Header Row */}
                <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                  {card.columns.map((letter, colIdx) => (
                    <div
                      key={letter}
                      className={`bingo-print-header-cell flex items-center justify-center rounded-md border py-1.5 text-center text-lg font-black tracking-widest sm:text-xl ${COLUMN_HEADER_COLORS[colIdx]}`}
                    >
                      {letter}
                    </div>
                  ))}
                </div>

                {/* 5x5 Cells */}
                <div className="mt-1.5 grid grid-cols-5 gap-1.5 sm:mt-2 sm:gap-2">
                  {card.grid.flatMap(row =>
                    row.map(cell => {
                      const markKey = `${card.index}:${cell.row}:${cell.col}`
                      const isMarked = markedCells.has(markKey)
                      const isLongText = cell.value.length >= 6
                      return (
                        <button
                          key={`${cell.row}-${cell.col}`}
                          type="button"
                          onClick={() => handleToggleMark(card.index, cell.row, cell.col)}
                          aria-pressed={isMarked}
                          className={`bingo-print-cell relative flex aspect-square items-center justify-center rounded-md border p-1 text-center transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500/40 ${
                            cell.isFree
                              ? 'bingo-print-free border-brand-500 bg-brand-50 font-extrabold text-brand-700 dark:border-brand-600 dark:bg-brand-950/60 dark:text-brand-300'
                              : 'border-gray-300 bg-white font-semibold text-gray-900 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-950/60 dark:text-gray-100 dark:hover:bg-gray-800'
                          }`}
                        >
                          {cell.isFree ? (
                            <span className="flex flex-col items-center justify-center gap-0.5 leading-tight">
                              <Star className="h-3.5 w-3.5 fill-current opacity-80 sm:h-4 sm:w-4" />
                              <span className="text-[11px] font-black tracking-wide sm:text-xs">
                                {cell.value}
                              </span>
                            </span>
                          ) : (
                            <span
                              className={`break-words leading-tight ${
                                card.mode === 'numbers'
                                  ? 'text-xl font-bold tabular-nums sm:text-2xl'
                                  : isLongText
                                    ? 'text-[10px] sm:text-xs'
                                    : 'text-xs sm:text-sm'
                              }`}
                            >
                              {cell.value}
                            </span>
                          )}
                          {isMarked && (
                            <span
                              aria-hidden="true"
                              className="bingo-screen-mark pointer-events-none absolute inset-1 rounded-full border-4 border-brand-500/70 bg-brand-500/15"
                            />
                          )}
                        </button>
                      )
                    })
                  )}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <div className="bingo-no-print card flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
            <AlertCircle className="h-8 w-8 text-gray-400" />
            <div className="text-sm font-semibold text-gray-700 dark:text-gray-300">
              {copy.emptyStateTitle}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">{copy.emptyStateDesc}</p>
          </div>
        )}
      </div>
    </ToolPage>
  )
}
