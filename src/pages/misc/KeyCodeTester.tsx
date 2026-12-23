import { useState, useEffect, useMemo, useCallback } from 'react'
import {
  Keyboard,
  Search,
  RotateCcw,
  Key,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Info,
  History,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  MAIN_KEYBOARD_ROWS,
  NAV_SYSTEM_KEYS,
  NAV_EDITING_KEYS,
  ARROW_KEYS,
  NUMPAD_KEYS,
  KEYCODE_REFERENCE,
  createInitialKeyboardState,
  resetKeyboardState,
  applyKeyDown,
  applyKeyUp,
  releaseAllPressedKeys,
  getKeyboardStats,
  shouldPreventDefault,
  formatLastEventSummary,
  formatHexKeyCode,
  type KeyCategory,
  type KeyDefinition,
  type KeyboardTestState,
} from '../../lib/keyboardTest'

interface KeyboardLocale {
  privacyBadge: string
  privacyNote: string
  promptTitle: string
  promptHint: string
  preventDefaultLabel: string
  preventDefaultHint: string
  resetBtn: string
  copyLastBtn: string
  testedLabel: string
  progressLabel: string
  activeLabel: string
  maxSimLabel: string
  totalPressesLabel: string
  unknownLabel: string
  completeBanner: string
  layoutTitle: string
  layoutHint: string
  legendIdle: string
  legendTested: string
  legendPressed: string
  lastKeyTitle: string
  eventDown: string
  eventUp: string
  repeatBadge: string
  knownBadge: string
  unknownBadge: string
  fieldKey: string
  fieldCode: string
  fieldKeyCode: string
  fieldWhich: string
  fieldHex: string
  fieldLocation: string
  fieldCategory: string
  modifiersTitle: string
  recentTitle: string
  recentEmpty: string
  unknownTitle: string
  unknownHint: string
  refTitle: string
  refSearchPlaceholder: string
  colName: string
  colCode: string
  colCategory: string
  colDec: string
  colHex: string
  refEmpty: string
  locationLabels: Record<number, string>
  categoryLabels: Record<KeyCategory, string>
}

const LOCALES: Record<Language, KeyboardLocale> = {
  'zh-CN': {
    privacyBadge: '纯前端检测 · 零上传零保存',
    privacyNote: '所有按键事件仅在当前浏览器内存中实时处理，零网络请求、零持久化，刷新页面即清空。',
    promptTitle: '请按下键盘上的任意按键开始测试',
    promptHint: '支持全尺寸 ANSI 104 键布局高亮、多键同按（无冲）计数、修饰键状态检测与 KeyCode 编码查看。',
    preventDefaultLabel: '拦截常用快捷键默认行为',
    preventDefaultHint: '自动拦截空格、方向键、Tab、PageUp/Down、F5 等避免滚动或刷新（保留 Ctrl/Cmd 浏览器快捷键）',
    resetBtn: '重置测试',
    copyLastBtn: '复制按键信息',
    testedLabel: '已测键位',
    progressLabel: '覆盖进度',
    activeLabel: '当前按下',
    maxSimLabel: '最大同按',
    totalPressesLabel: '总按下次数',
    unknownLabel: '未归类按键',
    completeBanner: '全部 104 个标准键位已检测完成！',
    layoutTitle: '全尺寸键盘布局（ANSI 104 键）',
    layoutHint: '蓝色 = 当前按下，绿色 = 已测通过；小屏可左右滑动查看完整小键盘区。',
    legendIdle: '未测',
    legendTested: '已测',
    legendPressed: '按下中',
    lastKeyTitle: '最后按键信息',
    eventDown: 'KEYDOWN 按下',
    eventUp: 'KEYUP 释放',
    repeatBadge: '长按连发',
    knownBadge: '标准键位',
    unknownBadge: '未知键位',
    fieldKey: 'event.key',
    fieldCode: 'event.code',
    fieldKeyCode: 'event.keyCode',
    fieldWhich: 'event.which',
    fieldHex: '十六进制 (Hex)',
    fieldLocation: '键位区域 (location)',
    fieldCategory: '按键分类',
    modifiersTitle: '修饰键状态',
    recentTitle: '最近按键序列（内存）',
    recentEmpty: '尚无按键记录',
    unknownTitle: '检测到布局外/未知 code 按键',
    unknownHint: '以下 code 未在标准 ANSI 104 键布局中定义（如多媒体键、宏键、特殊区域键），已安全归类且不计入 104 键进度：',
    refTitle: '常见按键 KeyCode 编码速查表',
    refSearchPlaceholder: '搜索按键名称、code、分类或数值...',
    colName: '按键说明',
    colCode: 'event.code',
    colCategory: '分类',
    colDec: 'keyCode (十进制)',
    colHex: '十六进制 (Hex)',
    refEmpty: '未找到匹配的按键编码',
    locationLabels: {
      0: '0 · 标准区',
      1: '1 · 左侧键',
      2: '2 · 右侧键',
      3: '3 · 小键盘区',
    },
    categoryLabels: {
      letter: '字母',
      digit: '数字',
      function: '功能键',
      modifier: '修饰键',
      navigation: '导航/方向',
      editing: '编辑/控制',
      numpad: '小键盘',
      punctuation: '标点符号',
      lock: '锁定键',
      system: '系统键',
      unknown: '未知/扩展',
    },
  },
  'en-US': {
    privacyBadge: 'Client-side only · No upload or storage',
    privacyNote: 'All keystrokes are processed strictly in browser memory with zero network requests and zero persistence. Refreshing clears everything.',
    promptTitle: 'Press any key on your keyboard to start testing',
    promptHint: 'Includes full-size ANSI 104-key highlight, simultaneous rollover (NKRO) counter, modifier tracking, and KeyCode inspector.',
    preventDefaultLabel: 'Prevent default browser keys',
    preventDefaultHint: 'Blocks Space, Arrows, Tab, PageUp/Down, F5, etc. to avoid scrolling/refreshing while preserving Ctrl/Cmd shortcuts',
    resetBtn: 'Reset',
    copyLastBtn: 'Copy key info',
    testedLabel: 'Tested keys',
    progressLabel: 'Coverage',
    activeLabel: 'Held now',
    maxSimLabel: 'Max simultaneous',
    totalPressesLabel: 'Key downs',
    unknownLabel: 'Unknown keys',
    completeBanner: 'All 104 standard layout keys have been tested!',
    layoutTitle: 'Full-Size Keyboard Layout (ANSI 104 Keys)',
    layoutHint: 'Blue = pressed now, Green = tested. Scroll horizontally on narrow screens to view the numpad.',
    legendIdle: 'Untested',
    legendTested: 'Tested',
    legendPressed: 'Pressed',
    lastKeyTitle: 'Last Key Event',
    eventDown: 'KEYDOWN',
    eventUp: 'KEYUP',
    repeatBadge: 'Repeat',
    knownBadge: 'Standard key',
    unknownBadge: 'Unknown code',
    fieldKey: 'event.key',
    fieldCode: 'event.code',
    fieldKeyCode: 'event.keyCode',
    fieldWhich: 'event.which',
    fieldHex: 'Hex',
    fieldLocation: 'Location',
    fieldCategory: 'Category',
    modifiersTitle: 'Modifiers',
    recentTitle: 'Recent Keystrokes (in-memory)',
    recentEmpty: 'No keystrokes yet',
    unknownTitle: 'Unknown / non-layout codes detected',
    unknownHint: 'These codes are outside the standard ANSI 104-key layout (e.g. media, macro, or regional keys). They are safely categorized and excluded from the 104-key count:',
    refTitle: 'Common KeyCode Reference Table',
    refSearchPlaceholder: 'Search name, code, category, or keyCode...',
    colName: 'Key',
    colCode: 'event.code',
    colCategory: 'Category',
    colDec: 'keyCode (Dec)',
    colHex: 'Hex',
    refEmpty: 'No matching key entries found',
    locationLabels: {
      0: '0 · Standard',
      1: '1 · Left',
      2: '2 · Right',
      3: '3 · Numpad',
    },
    categoryLabels: {
      letter: 'Letter',
      digit: 'Digit',
      function: 'Function',
      modifier: 'Modifier',
      navigation: 'Navigation',
      editing: 'Editing',
      numpad: 'Numpad',
      punctuation: 'Punctuation',
      lock: 'Lock',
      system: 'System',
      unknown: 'Unknown',
    },
  },
  'ja-JP': {
    privacyBadge: 'ブラウザ完結 · 送信・保存なし',
    privacyNote: 'すべてのキー入力はブラウザのメモリ内でのみ処理されます。通信や保存は一切行わず、リロードで消去されます。',
    promptTitle: 'キーボードの任意のキーを押してテストを開始',
    promptHint: 'フルサイズ ANSI 104 キー配列の点灯表示、同時押し数（NKRO）、修飾キー検知、KeyCode 確認に対応しています。',
    preventDefaultLabel: 'ブラウザの既定動作を抑止',
    preventDefaultHint: 'Space・矢印・Tab・PageUp/Down・F5 等のスクロール/更新を抑止（Ctrl/Cmd ショートカットは維持）',
    resetBtn: 'リセット',
    copyLastBtn: 'キー情報をコピー',
    testedLabel: '確認済みキー',
    progressLabel: 'カバレッジ',
    activeLabel: '押下中',
    maxSimLabel: '最大同時押し',
    totalPressesLabel: '総押下回数',
    unknownLabel: '未定義キー',
    completeBanner: '標準 104 キーのテストがすべて完了しました！',
    layoutTitle: 'フルサイズキーボード配列（ANSI 104 キー）',
    layoutHint: '青＝押下中、緑＝テスト済み。狭い画面では横スクロールでテンキーを表示できます。',
    legendIdle: '未テスト',
    legendTested: 'テスト済',
    legendPressed: '押下中',
    lastKeyTitle: '直前のキー情報',
    eventDown: 'KEYDOWN 押下',
    eventUp: 'KEYUP 離上',
    repeatBadge: 'リピート',
    knownBadge: '標準キー',
    unknownBadge: '未知コード',
    fieldKey: 'event.key',
    fieldCode: 'event.code',
    fieldKeyCode: 'event.keyCode',
    fieldWhich: 'event.which',
    fieldHex: '16進数 (Hex)',
    fieldLocation: '位置 (location)',
    fieldCategory: 'カテゴリ',
    modifiersTitle: '修飾キー状態',
    recentTitle: '直近の入力履歴（メモリ内）',
    recentEmpty: '履歴はまだありません',
    unknownTitle: '配列外・未知の code を検出しました',
    unknownHint: '以下の code は標準 ANSI 104 キー配列に含まれないため（メディアキー・マクロキー・地域キー等）、安全に分類し 104 キー進捗からは除外しています：',
    refTitle: '主要キー KeyCode 一覧表',
    refSearchPlaceholder: 'キー名・code・カテゴリ・数値で検索...',
    colName: 'キー名',
    colCode: 'event.code',
    colCategory: 'カテゴリ',
    colDec: 'keyCode (10進)',
    colHex: '16進 (Hex)',
    refEmpty: '該当するキーが見つかりません',
    locationLabels: {
      0: '0 · 標準',
      1: '1 · 左側',
      2: '2 · 右側',
      3: '3 · テンキー',
    },
    categoryLabels: {
      letter: '文字',
      digit: '数字',
      function: 'ファンクション',
      modifier: '修飾キー',
      navigation: 'ナビ/矢印',
      editing: '編集/制御',
      numpad: 'テンキー',
      punctuation: '記号',
      lock: 'ロック',
      system: 'システム',
      unknown: '未知/拡張',
    },
  },
}

const KEY_UNIT_PX = 40
const KEY_GAP_PX = 4

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  return target.isContentEditable
}

interface KeycapProps {
  def: KeyDefinition
  isPressed: boolean
  isTested: boolean
  style?: React.CSSProperties
}

function Keycap({ def, isPressed, isTested, style }: KeycapProps) {
  const baseClass =
    'relative flex flex-col items-center justify-center rounded-md border text-[11px] font-medium select-none transition-all duration-75 leading-tight px-1'
  const stateClass = isPressed
    ? 'bg-brand-600 border-brand-700 text-white shadow-inner translate-y-[1px] dark:bg-brand-500 dark:border-brand-400'
    : isTested
      ? 'bg-emerald-50 border-emerald-400 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-600 dark:text-emerald-200'
      : 'bg-white border-gray-300 text-gray-700 shadow-sm dark:bg-gray-800 dark:border-gray-700 dark:text-gray-200'

  const compactText = def.label.length > 3 ? 'text-[9.5px]' : 'text-[11px]'

  return (
    <div
      title={def.id}
      aria-label={def.id}
      data-key-id={def.id}
      data-state={isPressed ? 'pressed' : isTested ? 'tested' : 'idle'}
      className={`${baseClass} ${stateClass} ${compactText}`}
      style={style}
    >
      {def.subLabel && (
        <span className={`text-[8.5px] leading-none ${isPressed ? 'text-white/80' : 'text-gray-400 dark:text-gray-500'}`}>
          {def.subLabel}
        </span>
      )}
      <span className="truncate max-w-full">{def.label}</span>
      {isTested && !isPressed && (
        <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
      )}
    </div>
  )
}

export default function KeyCodeTester() {
  const { language } = useI18n()
  const loc = LOCALES[language] ?? LOCALES['zh-CN']

  const [state, setState] = useState<KeyboardTestState>(() => createInitialKeyboardState())
  const [preventDefaults, setPreventDefaults] = useState(true)
  const [filter, setFilter] = useState('')

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isEditableElement(e.target)) return
      if (preventDefaults && shouldPreventDefault(e)) {
        e.preventDefault()
      }
      setState((prev) => applyKeyDown(prev, e))
    }

    const handleKeyUp = (e: KeyboardEvent) => {
      if (isEditableElement(e.target)) return
      if (preventDefaults && shouldPreventDefault(e)) {
        e.preventDefault()
      }
      setState((prev) => applyKeyUp(prev, e))
    }

    const handleBlur = () => {
      setState((prev) => releaseAllPressedKeys(prev))
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    window.addEventListener('blur', handleBlur)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      window.removeEventListener('blur', handleBlur)
    }
  }, [preventDefaults])

  const pressedSet = useMemo(() => new Set(state.pressedKeys), [state.pressedKeys])
  const testedSet = useMemo(() => new Set(state.testedKeys), [state.testedKeys])
  const stats = useMemo(() => getKeyboardStats(state), [state])
  const summaryText = useMemo(() => formatLastEventSummary(state.lastEvent), [state.lastEvent])

  const handleReset = useCallback(() => {
    setState(resetKeyboardState())
  }, [])

  const filteredRef = useMemo(() => {
    const q = filter.trim().toLowerCase()
    if (!q) return KEYCODE_REFERENCE
    return KEYCODE_REFERENCE.filter((item) => {
      const catLabel = loc.categoryLabels[item.category].toLowerCase()
      return (
        item.name.toLowerCase().includes(q) ||
        item.enName.toLowerCase().includes(q) ||
        item.jaName.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        catLabel.includes(q) ||
        String(item.keyCode).includes(q) ||
        formatHexKeyCode(item.keyCode).toLowerCase().includes(q)
      )
    })
  }, [filter, loc.categoryLabels])

  const current = state.lastEvent

  const getRefName = (item: (typeof KEYCODE_REFERENCE)[number]) => {
    if (language === 'en-US') return item.enName
    if (language === 'ja-JP') return item.jaName
    return item.name
  }

  const getLocationLabel = (location: number) =>
    loc.locationLabels[location] ?? String(location)

  const mainRowGapPx = KEY_GAP_PX
  const mainBlockWidthPx = 15 * KEY_UNIT_PX + 14 * mainRowGapPx

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Privacy note */}
        <div className="flex items-start gap-3 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-3.5 text-sm text-emerald-800 dark:text-emerald-200">
          <ShieldCheck className="w-4 h-4 mt-0.5 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
          <div className="min-w-0">
            <span className="font-semibold">{loc.privacyBadge}</span>
            <span className="mx-1.5 opacity-50">—</span>
            <span className="text-emerald-700/90 dark:text-emerald-300/90 text-xs">{loc.privacyNote}</span>
          </div>
        </div>

        {/* Stats & controls */}
        <div className="card p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 flex-1 min-w-[260px]">
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/70 border border-gray-200/80 dark:border-gray-700/80 px-3 py-2">
                <div className="text-[11px] text-gray-500 dark:text-gray-400">{loc.testedLabel}</div>
                <div className="text-base font-bold font-mono text-emerald-600 dark:text-emerald-400">
                  {stats.testedCount} / {stats.totalKeys}
                </div>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/70 border border-gray-200/80 dark:border-gray-700/80 px-3 py-2">
                <div className="text-[11px] text-gray-500 dark:text-gray-400">{loc.progressLabel}</div>
                <div className="text-base font-bold font-mono text-gray-900 dark:text-gray-100">
                  {stats.progressPercent}%
                </div>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/70 border border-gray-200/80 dark:border-gray-700/80 px-3 py-2">
                <div className="text-[11px] text-gray-500 dark:text-gray-400">{loc.activeLabel}</div>
                <div className="text-base font-bold font-mono text-brand-600 dark:text-brand-400">
                  {stats.activeCount}
                </div>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/70 border border-gray-200/80 dark:border-gray-700/80 px-3 py-2">
                <div className="text-[11px] text-gray-500 dark:text-gray-400">{loc.maxSimLabel}</div>
                <div className="text-base font-bold font-mono text-gray-900 dark:text-gray-100">
                  {stats.maxSimultaneous}
                </div>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/70 border border-gray-200/80 dark:border-gray-700/80 px-3 py-2">
                <div className="text-[11px] text-gray-500 dark:text-gray-400">{loc.totalPressesLabel}</div>
                <div className="text-base font-bold font-mono text-gray-900 dark:text-gray-100">
                  {stats.totalKeyDowns}
                </div>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/70 border border-gray-200/80 dark:border-gray-700/80 px-3 py-2">
                <div className="text-[11px] text-gray-500 dark:text-gray-400">{loc.unknownLabel}</div>
                <div className={`text-base font-bold font-mono ${stats.unknownCount > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-gray-900 dark:text-gray-100'}`}>
                  {stats.unknownCount}
                </div>
              </div>
            </div>
          </div>

          {/* Progress bar */}
          <div className="space-y-2">
            <div className="h-2 w-full rounded-full bg-gray-200 dark:bg-gray-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand-500 to-emerald-500 transition-all duration-200"
                style={{ width: `${Math.min(100, stats.progressPercent)}%` }}
              />
            </div>
            {stats.isComplete && (
              <div className="flex items-center gap-2 text-sm font-medium text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4" />
                <span>{loc.completeBanner}</span>
              </div>
            )}
          </div>

          {/* Controls row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-gray-100 dark:border-gray-800">
            <label className="inline-flex items-start sm:items-center gap-2 cursor-pointer text-xs text-gray-600 dark:text-gray-300">
              <input
                type="checkbox"
                checked={preventDefaults}
                onChange={(e) => setPreventDefaults(e.target.checked)}
                className="mt-0.5 sm:mt-0 rounded border-gray-300 dark:border-gray-600 text-brand-600 focus:ring-brand-500"
              />
              <span>
                <span className="font-medium text-gray-800 dark:text-gray-100">{loc.preventDefaultLabel}</span>
                <span className="hidden md:inline text-gray-500 dark:text-gray-400"> — {loc.preventDefaultHint}</span>
              </span>
            </label>
            <div className="flex items-center gap-2">
              <CopyButton text={summaryText} label={loc.copyLastBtn} />
              <button
                type="button"
                onClick={handleReset}
                className="btn-secondary btn-sm inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{loc.resetBtn}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Full-size keyboard visual */}
        <div className="card p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <Keyboard className="w-4 h-4 text-brand-500" />
                {loc.layoutTitle}
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{loc.layoutHint}</p>
            </div>
            <div className="flex items-center gap-3 text-xs text-gray-600 dark:text-gray-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800" />
                {loc.legendIdle}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded border border-emerald-400 dark:border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60" />
                {loc.legendTested}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded border border-brand-700 bg-brand-600 dark:bg-brand-500" />
                {loc.legendPressed}
              </span>
            </div>
          </div>

          <div className="overflow-x-auto pb-2">
            <div
              className="inline-flex items-start gap-4 p-3 rounded-xl bg-gray-100 dark:bg-gray-950/70 border border-gray-200 dark:border-gray-800"
              style={{ minWidth: 'fit-content' }}
            >
              {/* Main block (6 rows) */}
              <div className="flex flex-col" style={{ gap: `${KEY_GAP_PX}px`, width: `${mainBlockWidthPx}px` }}>
                {MAIN_KEYBOARD_ROWS.map((row, rowIdx) => {
                  if (rowIdx === 0) {
                    // Function row with subtle standard spacing groups (Esc | F1-F4 | F5-F8 | F9-F12)
                    return (
                      <div
                        key={rowIdx}
                        className="flex items-center justify-between"
                        style={{ height: `${KEY_UNIT_PX}px`, marginBottom: '6px' }}
                      >
                        <Keycap
                          def={row[0]}
                          isPressed={pressedSet.has(row[0].id)}
                          isTested={testedSet.has(row[0].id)}
                          style={{ width: `${KEY_UNIT_PX}px`, height: `${KEY_UNIT_PX}px` }}
                        />
                        <div className="flex" style={{ gap: `${KEY_GAP_PX}px` }}>
                          {row.slice(1, 5).map((k) => (
                            <Keycap
                              key={k.id}
                              def={k}
                              isPressed={pressedSet.has(k.id)}
                              isTested={testedSet.has(k.id)}
                              style={{ width: `${KEY_UNIT_PX}px`, height: `${KEY_UNIT_PX}px` }}
                            />
                          ))}
                        </div>
                        <div className="flex" style={{ gap: `${KEY_GAP_PX}px` }}>
                          {row.slice(5, 9).map((k) => (
                            <Keycap
                              key={k.id}
                              def={k}
                              isPressed={pressedSet.has(k.id)}
                              isTested={testedSet.has(k.id)}
                              style={{ width: `${KEY_UNIT_PX}px`, height: `${KEY_UNIT_PX}px` }}
                            />
                          ))}
                        </div>
                        <div className="flex" style={{ gap: `${KEY_GAP_PX}px` }}>
                          {row.slice(9, 13).map((k) => (
                            <Keycap
                              key={k.id}
                              def={k}
                              isPressed={pressedSet.has(k.id)}
                              isTested={testedSet.has(k.id)}
                              style={{ width: `${KEY_UNIT_PX}px`, height: `${KEY_UNIT_PX}px` }}
                            />
                          ))}
                        </div>
                      </div>
                    )
                  }

                  return (
                    <div key={rowIdx} className="flex" style={{ gap: `${KEY_GAP_PX}px`, height: `${KEY_UNIT_PX}px` }}>
                      {row.map((k) => {
                        const unit = k.width ?? 1
                        const widthPx = unit * KEY_UNIT_PX + (unit - 1) * KEY_GAP_PX
                        return (
                          <Keycap
                            key={k.id}
                            def={k}
                            isPressed={pressedSet.has(k.id)}
                            isTested={testedSet.has(k.id)}
                            style={{ width: `${widthPx}px`, height: `${KEY_UNIT_PX}px`, flexShrink: 0 }}
                          />
                        )
                      })}
                    </div>
                  )
                })}
              </div>

              {/* Navigation & Arrow cluster */}
              <div className="flex flex-col" style={{ gap: `${KEY_GAP_PX}px` }}>
                {/* PrtSc / ScrLk / Pause */}
                <div
                  className="grid grid-cols-3"
                  style={{ gap: `${KEY_GAP_PX}px`, height: `${KEY_UNIT_PX}px`, marginBottom: '6px' }}
                >
                  {NAV_SYSTEM_KEYS.map((k) => (
                    <Keycap
                      key={k.id}
                      def={k}
                      isPressed={pressedSet.has(k.id)}
                      isTested={testedSet.has(k.id)}
                      style={{ width: `${KEY_UNIT_PX}px`, height: `${KEY_UNIT_PX}px` }}
                    />
                  ))}
                </div>
                {/* Ins / Home / PgUp / Del / End / PgDn */}
                <div
                  className="grid grid-cols-3"
                  style={{ gap: `${KEY_GAP_PX}px` }}
                >
                  {NAV_EDITING_KEYS.map((k) => (
                    <Keycap
                      key={k.id}
                      def={k}
                      isPressed={pressedSet.has(k.id)}
                      isTested={testedSet.has(k.id)}
                      style={{ width: `${KEY_UNIT_PX}px`, height: `${KEY_UNIT_PX}px` }}
                    />
                  ))}
                </div>
                {/* Spacer row matching ASDF row */}
                <div style={{ height: `${KEY_UNIT_PX}px` }} />
                {/* Inverted-T Arrows */}
                <div
                  className="grid grid-cols-3 grid-rows-2"
                  style={{ gap: `${KEY_GAP_PX}px` }}
                >
                  {ARROW_KEYS.map((k) => (
                    <Keycap
                      key={k.id}
                      def={k}
                      isPressed={pressedSet.has(k.id)}
                      isTested={testedSet.has(k.id)}
                      style={{
                        width: `${KEY_UNIT_PX}px`,
                        height: `${KEY_UNIT_PX}px`,
                        gridColumnStart: k.colStart,
                        gridRowStart: k.rowStart,
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* Numpad cluster */}
              <div className="flex flex-col">
                <div style={{ height: `${KEY_UNIT_PX + 10}px` }} />
                <div
                  className="grid grid-cols-4 grid-rows-5"
                  style={{ gap: `${KEY_GAP_PX}px` }}
                >
                  {NUMPAD_KEYS.map((k) => {
                    const colSpan = k.width ?? 1
                    const rowSpan = k.rowSpan ?? 1
                    const widthPx = colSpan * KEY_UNIT_PX + (colSpan - 1) * KEY_GAP_PX
                    const heightPx = rowSpan * KEY_UNIT_PX + (rowSpan - 1) * KEY_GAP_PX
                    return (
                      <Keycap
                        key={k.id}
                        def={k}
                        isPressed={pressedSet.has(k.id)}
                        isTested={testedSet.has(k.id)}
                        style={{
                          width: `${widthPx}px`,
                          height: `${heightPx}px`,
                          gridColumnStart: k.colStart,
                          gridColumnEnd: `span ${colSpan}`,
                          gridRowStart: k.rowStart,
                          gridRowEnd: `span ${rowSpan}`,
                        }}
                      />
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Last key event card */}
        <div className="card p-5 sm:p-6">
          {!current ? (
            <div className="flex flex-col items-center justify-center py-8 text-center space-y-2.5">
              <Keyboard className="w-12 h-12 text-brand-500" />
              <p className="text-base font-semibold text-gray-900 dark:text-gray-100">{loc.promptTitle}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 max-w-lg">{loc.promptHint}</p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{loc.lastKeyTitle}</h2>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      state.lastEventType === 'keydown'
                        ? 'bg-brand-100 text-brand-700 dark:bg-brand-950 dark:text-brand-300'
                        : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300'
                    }`}
                  >
                    {state.lastEventType === 'keydown' ? loc.eventDown : loc.eventUp}
                  </span>
                  {current.repeat && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                      {loc.repeatBadge}
                    </span>
                  )}
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      current.isKnown
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                    }`}
                  >
                    {current.isKnown ? loc.knownBadge : loc.unknownBadge}
                  </span>
                </div>
                <div className="flex items-baseline gap-2 font-mono">
                  <span className="text-xs text-gray-400">keyCode</span>
                  <span className="text-3xl font-black text-brand-600 dark:text-brand-400">{current.keyCode}</span>
                  <span className="text-sm font-semibold text-gray-500 dark:text-gray-400">{current.hexCode}</span>
                </div>
              </div>

              {/* Event fields */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200/70 dark:border-gray-700/70">
                  <span className="text-[11px] text-gray-500 dark:text-gray-400 block mb-0.5">{loc.fieldKey}</span>
                  <span className="font-mono font-bold text-sm text-gray-900 dark:text-gray-100 break-all">
                    {current.displayKey}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200/70 dark:border-gray-700/70">
                  <span className="text-[11px] text-gray-500 dark:text-gray-400 block mb-0.5">{loc.fieldCode}</span>
                  <span className="font-mono font-bold text-sm text-gray-900 dark:text-gray-100 break-all">
                    {current.code || '(empty)'}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200/70 dark:border-gray-700/70">
                  <span className="text-[11px] text-gray-500 dark:text-gray-400 block mb-0.5">{loc.fieldKeyCode}</span>
                  <span className="font-mono font-bold text-sm text-gray-900 dark:text-gray-100">
                    {current.keyCode}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200/70 dark:border-gray-700/70">
                  <span className="text-[11px] text-gray-500 dark:text-gray-400 block mb-0.5">{loc.fieldWhich}</span>
                  <span className="font-mono font-bold text-sm text-gray-900 dark:text-gray-100">
                    {current.which}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200/70 dark:border-gray-700/70">
                  <span className="text-[11px] text-gray-500 dark:text-gray-400 block mb-0.5">{loc.fieldLocation}</span>
                  <span className="font-medium text-xs text-gray-900 dark:text-gray-100">
                    {getLocationLabel(current.location)}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200/70 dark:border-gray-700/70">
                  <span className="text-[11px] text-gray-500 dark:text-gray-400 block mb-0.5">{loc.fieldCategory}</span>
                  <span className="font-medium text-xs text-gray-900 dark:text-gray-100">
                    {loc.categoryLabels[current.category]}
                  </span>
                </div>
              </div>

              {/* Modifiers */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400 mr-1">{loc.modifiersTitle}:</span>
                {[
                  { label: 'Ctrl', active: current.modifiers.ctrlKey },
                  { label: 'Shift', active: current.modifiers.shiftKey },
                  { label: 'Alt', active: current.modifiers.altKey },
                  { label: 'Meta (Win/Cmd)', active: current.modifiers.metaKey },
                ].map((mod) => (
                  <span
                    key={mod.label}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                      mod.active
                        ? 'bg-brand-600 text-white shadow-sm'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-500'
                    }`}
                  >
                    {mod.label}: {mod.active ? 'ON' : 'OFF'}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Unknown codes panel (only when triggered) */}
        {state.unknownCodes.length > 0 && (
          <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 p-4 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-800 dark:text-amber-300">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{loc.unknownTitle}</span>
            </div>
            <p className="text-xs text-amber-700 dark:text-amber-300/90">{loc.unknownHint}</p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {state.unknownCodes.map((code) => (
                <span
                  key={code}
                  className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-900/60 border border-amber-300/70 dark:border-amber-700 font-mono text-xs text-amber-900 dark:text-amber-200"
                >
                  {code}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Recent keystrokes history */}
        <div className="card p-4 space-y-2.5">
          <h3 className="text-xs font-semibold text-gray-700 dark:text-gray-200 flex items-center gap-1.5">
            <History className="w-3.5 h-3.5 text-brand-500" />
            {loc.recentTitle}
          </h3>
          {state.history.length === 0 ? (
            <p className="text-xs text-gray-400 dark:text-gray-500">{loc.recentEmpty}</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {state.history.map((item, idx) => (
                <span
                  key={`${item.code}-${idx}`}
                  title={`${item.code} (keyCode ${item.keyCode})`}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border font-mono text-xs ${
                    item.isKnown
                      ? 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-800 dark:text-gray-100'
                      : 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-200'
                  }`}
                >
                  <span className="font-semibold">{item.displayKey}</span>
                  <span className="text-[10px] text-gray-400">{item.keyCode}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Preserved searchable KeyCode reference table */}
        <div className="card overflow-hidden">
          <div className="p-4 bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <Key className="w-4 h-4 text-brand-500" />
              {loc.refTitle}
            </h3>
            <div className="relative w-full sm:w-72">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-gray-400" />
              <input
                type="text"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder={loc.refSearchPlaceholder}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500/40"
              />
            </div>
          </div>

          <div className="max-h-80 overflow-y-auto overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50/80 dark:bg-gray-900/80 text-gray-500 dark:text-gray-400 sticky top-0 border-b border-gray-200 dark:border-gray-800">
                <tr>
                  <th className="p-3">{loc.colName}</th>
                  <th className="p-3">{loc.colCode}</th>
                  <th className="p-3">{loc.colCategory}</th>
                  <th className="p-3">{loc.colDec}</th>
                  <th className="p-3">{loc.colHex}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {filteredRef.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-gray-400 dark:text-gray-500">
                      <Info className="w-4 h-4 inline-block mr-1.5 -mt-0.5" />
                      {loc.refEmpty}
                    </td>
                  </tr>
                ) : (
                  filteredRef.map((item) => (
                    <tr key={item.code} className="hover:bg-gray-50/70 dark:hover:bg-gray-800/50">
                      <td className="p-3 font-medium text-gray-800 dark:text-gray-200">{getRefName(item)}</td>
                      <td className="p-3 font-mono text-gray-500 dark:text-gray-400">{item.code}</td>
                      <td className="p-3 text-gray-500 dark:text-gray-400">{loc.categoryLabels[item.category]}</td>
                      <td className="p-3 font-mono font-bold text-brand-600 dark:text-brand-400">{item.keyCode}</td>
                      <td className="p-3 font-mono text-gray-500 dark:text-gray-400">{formatHexKeyCode(item.keyCode)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
