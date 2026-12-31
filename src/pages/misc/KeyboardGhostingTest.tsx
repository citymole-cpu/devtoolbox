import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Keyboard,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Unlock,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  ANSI_MAIN_ROWS,
  ANSI_NUMPAD_ROWS,
  ROLLOVER_TEST_COMBOS,
  classifyRollover,
  createGhostingState,
  formatGhostingReport,
  getAnsiCoverage,
  getKeyDisplayName,
  handleKeyDown,
  handleKeyUp,
  releaseAllPressedKeys,
  type KeyboardGhostingState,
  type KeyboardLayoutKey,
  type RolloverTier,
} from '../../lib/keyboardGhostingTest'

interface GhostingLocale {
  privacyBadge: string
  privacyNote: string
  osHintTitle: string
  osHintBody: string
  captureOnBtn: string
  captureOffBtn: string
  releaseBtn: string
  resetBtn: string
  copyBtn: string
  statCurrent: string
  statCurrentSub: (count: number) => string
  statPeak: string
  statTested: string
  statTestedSub: (ansi: number, total: number, extra: number, pct: string) => string
  statFiltered: string
  statFilteredSub: (repeats: number, invalid: number, untrackedUp: number) => string
  tierLabels: Record<RolloverTier, string>
  activeKeysTitle: string
  activeKeysEmpty: string
  peakComboTitle: string
  peakComboEmpty: string
  keyboardTitle: string
  keyboardLegendActive: string
  keyboardLegendTested: string
  keyboardLegendIdle: string
  keyboardHint: string
  combosTitle: string
  combosSubtitle: string
  comboDone: string
  comboProgress: (held: number, total: number) => string
  testedTitle: string
  testedSubtitle: (count: number) => string
  testedEmpty: string
  logTitle: string
  logEmpty: string
  logDown: string
  logUp: string
  logBlur: (count: string) => string
  guideTitle: string
  guideItems: string[]
}

const LOCALES: Record<Language, GhostingLocale> = {
  'zh-CN': {
    privacyBadge: '纯本地 · 零保存 · 零上传',
    privacyNote: '所有按键事件仅在浏览器当前页面内存中统计，不会写入 localStorage 或上传到任何服务器。',
    osHintTitle: '浏览器 / 系统快捷键提示',
    osHintBody:
      '浏览器或操作系统会优先拦截部分系统级组合键（如 Ctrl+W、Ctrl+T、Ctrl+N、Alt+Tab、Win/Cmd、PrintScreen、F11/F12），未在页面中亮起不一定是键盘冲突。可按下方“捕获按键”切换是否阻止默认滚动/切焦点行为。',
    captureOnBtn: '捕获中（阻止默认行为）',
    captureOffBtn: '已暂停阻止默认行为',
    releaseBtn: '释放卡住按键',
    resetBtn: '重置统计',
    copyBtn: '复制报告',
    statCurrent: '当前同时按下',
    statCurrentSub: count => (count === 0 ? '同时按住多个键即可开始检测' : `正在按住 ${count} 个唯一按键`),
    statPeak: '历史峰值（无冲）',
    statTested: '已测按键覆盖',
    statTestedSub: (ansi, total, extra, pct) =>
      extra > 0
        ? `ANSI ${ansi}/${total}（${pct}%）+ 其他键 ${extra}`
        : `ANSI ${ansi}/${total}（${pct}%）`,
    statFiltered: '过滤事件统计',
    statFilteredSub: (repeats, invalid, untrackedUp) =>
      `重复 ${repeats} · 无效 ${invalid} · 未跟踪松开 ${untrackedUp}`,
    tierLabels: {
      none: '尚未开始',
      basic: '基础（1–2 键）',
      limited: '受限无冲（3–5 键，常见薄膜）',
      six_kro: '约 6KRO（6–9 键）',
      nkro: '10+ 键无冲（疑似 NKRO）',
    },
    activeKeysTitle: '当前按住的按键（按按下顺序）',
    activeKeysEmpty: '请同时按住任意多个按键查看实时列表',
    peakComboTitle: '达到峰值时的按键组合',
    peakComboEmpty: '暂无峰值记录',
    keyboardTitle: '键盘冲突可视化（ANSI 104 键）',
    keyboardLegendActive: '当前按下',
    keyboardLegendTested: '本次已测',
    keyboardLegendIdle: '未测试',
    keyboardHint: '若同时按住 3 个及以上按键时某个键始终无法亮起，可能是键盘矩阵存在冲突（Ghosting）或受 USB 6KRO 限制。',
    combosTitle: '推荐冲突 / 无冲测试组合',
    combosSubtitle: '同时按住该组合内的全部按键即可自动标记为已通过观测。',
    comboDone: '已观测通过',
    comboProgress: (held, total) => `当前 ${held}/${total}`,
    testedTitle: '本次已测按键列表',
    testedSubtitle: count => `共记录 ${count} 个唯一归一化按键`,
    testedEmpty: '暂未记录任何按键',
    logTitle: '最近按键事件流',
    logEmpty: '暂无事件',
    logDown: '按下',
    logUp: '松开',
    logBlur: count => `失焦释放 ${count} 键`,
    guideTitle: '测试建议与原理说明',
    guideItems: [
      '同时按住游戏常用键位（如 Shift + W + A + D + Space），观察是否全部实时高亮。',
      '普通薄膜键盘常见 2–3 键无冲（部分游戏区防冲突）；标准 USB HID 报告协议常见上限为 6KRO（同时识别 6 个普通键 + 修饰键）。',
      '机械键盘通常支持 NKRO（10 键以上或全键无冲），可在页面中尝试双掌同按 10 个以上字母键查看峰值。',
      '若切换窗口（如 Alt+Tab）导致按键未收到松开事件，工具会在窗口失焦时自动释放当前按下列表，同时保留历史峰值。',
    ],
  },
  'en-US': {
    privacyBadge: 'Local Only · No Storage · No Upload',
    privacyNote: 'All key events are tracked purely in memory on this page. Nothing is written to localStorage or uploaded anywhere.',
    osHintTitle: 'Browser / OS Shortcut Notice',
    osHintBody:
      'Your browser or operating system intercepts certain shortcuts before this page sees them (e.g., Ctrl+W, Ctrl+T, Ctrl+N, Alt+Tab, Win/Cmd, PrintScreen, F11/F12). A missing highlight on those combos does not necessarily mean keyboard ghosting.',
    captureOnBtn: 'Capture On (Prevent Default)',
    captureOffBtn: 'Default Prevent Paused',
    releaseBtn: 'Release Stuck Keys',
    resetBtn: 'Reset',
    copyBtn: 'Copy Report',
    statCurrent: 'Held Right Now',
    statCurrentSub: count => (count === 0 ? 'Hold multiple keys simultaneously to test' : `${count} unique key(s) held`),
    statPeak: 'Peak Simultaneous',
    statTested: 'Keys Tested',
    statTestedSub: (ansi, total, extra, pct) =>
      extra > 0
        ? `ANSI ${ansi}/${total} (${pct}%) + ${extra} extra`
        : `ANSI ${ansi}/${total} (${pct}%)`,
    statFiltered: 'Filtered Events',
    statFilteredSub: (repeats, invalid, untrackedUp) =>
      `Repeats ${repeats} · Invalid ${invalid} · Untracked up ${untrackedUp}`,
    tierLabels: {
      none: 'Not tested yet',
      basic: 'Basic (1–2 keys)',
      limited: 'Limited (3–5 keys, typical membrane)',
      six_kro: 'Around 6KRO (6–9 keys)',
      nkro: '10+ key rollover (likely NKRO)',
    },
    activeKeysTitle: 'Currently Held Keys (in press order)',
    activeKeysEmpty: 'Hold multiple keys at once to inspect live detection',
    peakComboTitle: 'Combination at Peak',
    peakComboEmpty: 'No peak recorded yet',
    keyboardTitle: 'Visual Keyboard Rollover Map (ANSI 104)',
    keyboardLegendActive: 'Pressed',
    keyboardLegendTested: 'Tested',
    keyboardLegendIdle: 'Untested',
    keyboardHint: 'If a key fails to light up while holding 3 or more keys together, your keyboard matrix may be ghosting or limited by USB 6KRO.',
    combosTitle: 'Recommended Rollover Test Combos',
    combosSubtitle: 'Hold every key in a combo simultaneously to mark it observed.',
    comboDone: 'Observed',
    comboProgress: (held, total) => `${held}/${total} held`,
    testedTitle: 'Tested Keys List',
    testedSubtitle: count => `${count} unique normalized key code(s) recorded`,
    testedEmpty: 'No keys recorded yet',
    logTitle: 'Recent Key Event Log',
    logEmpty: 'No events yet',
    logDown: 'DOWN',
    logUp: 'UP',
    logBlur: count => `Blur released ${count}`,
    guideTitle: 'Testing Tips & Notes',
    guideItems: [
      'Hold common gaming clusters such as Shift + W + A + D + Space and verify every key lights up simultaneously.',
      'Many membrane keyboards are limited to 2–3 key rollover outside gaming clusters; standard USB HID keyboards often cap at 6KRO (6 regular keys plus modifiers).',
      'Mechanical keyboards frequently support NKRO (10+ simultaneous keys). Try pressing 10+ letter keys together to observe your peak count.',
      'If switching windows (e.g., Alt+Tab) swallows a keyup event, currently held keys are released automatically on window blur while keeping your peak record.',
    ],
  },
  'ja-JP': {
    privacyBadge: 'ローカル処理・保存なし・送信なし',
    privacyNote: 'キーイベントはこのページのメモリ内でのみ集計され、localStorage への保存や外部送信は一切行われません。',
    osHintTitle: 'ブラウザ／OS ショートカットの注意',
    osHintBody:
      'Ctrl+W、Ctrl+T、Ctrl+N、Alt+Tab、Win/Cmd、PrintScreen、F11/F12 などの一部ショートカットはブラウザや OS が先に処理するため、反応しない場合でもキーボードの干渉（ゴースティング）とは限りません。',
    captureOnBtn: 'キャプチャ有効（既定動作を抑制）',
    captureOffBtn: '既定動作の抑制を一時停止',
    releaseBtn: '押しっぱなし解除',
    resetBtn: 'リセット',
    copyBtn: 'レポートをコピー',
    statCurrent: '現在の同時押し数',
    statCurrentSub: count => (count === 0 ? '複数キーを同時に押してテスト開始' : `${count} 個のユニークキーを押下中`),
    statPeak: '最大同時押し数',
    statTested: 'テスト済みキー',
    statTestedSub: (ansi, total, extra, pct) =>
      extra > 0
        ? `ANSI ${ansi}/${total}（${pct}%）+ その他 ${extra}`
        : `ANSI ${ansi}/${total}（${pct}%）`,
    statFiltered: '除外イベント数',
    statFilteredSub: (repeats, invalid, untrackedUp) =>
      `リピート ${repeats} · 無効 ${invalid} · 未追跡解放 ${untrackedUp}`,
    tierLabels: {
      none: '未テスト',
      basic: '基本（1〜2 キー）',
      limited: '制限あり（3〜5 キー、一般的なメンブレン）',
      six_kro: '6KRO 相当（6〜9 キー）',
      nkro: '10+ キーロールオーバー（NKRO の可能性）',
    },
    activeKeysTitle: '現在押しているキー（押下順）',
    activeKeysEmpty: '複数キーを同時に押し続けるとここに表示されます',
    peakComboTitle: '最大同時押し時の組み合わせ',
    peakComboEmpty: '記録なし',
    keyboardTitle: 'ロールオーバー可視化（ANSI 104 キー）',
    keyboardLegendActive: '押下中',
    keyboardLegendTested: 'テスト済み',
    keyboardLegendIdle: '未テスト',
    keyboardHint: '3 キー以上同時に押した際、点灯しないキーがある場合はマトリクス干渉（ゴースティング）または USB 6KRO 制限の可能性があります。',
    combosTitle: '推奨テスト組み合わせ',
    combosSubtitle: '組み合わせ内の全キーを同時に押すと観測済みになります。',
    comboDone: '観測済み',
    comboProgress: (held, total) => `${held}/${total} 押下中`,
    testedTitle: 'テスト済みキー一覧',
    testedSubtitle: count => `${count} 個のユニークな正規化キーを記録`,
    testedEmpty: 'まだキーが記録されていません',
    logTitle: '直近キーイベント履歴',
    logEmpty: 'イベントなし',
    logDown: '押下',
    logUp: '解放',
    logBlur: count => `フォーカス解除で ${count} キー解放`,
    guideTitle: 'テストのヒントと補足',
    guideItems: [
      'Shift + W + A + D + Space などゲームでよく使う組み合わせを同時押しし、全キーが点灯するか確認します。',
      '一般的なメンブレンキーボードは 2〜3 キー制限が多く、標準 USB HID は通常 6KRO（通常キー 6 個＋修飾キー）が上限です。',
      'メカニカルキーボードは NKRO（10 キー以上／全キー同時押し）対応モデルが多く、10 個以上の文字キーを同時押ししてピーク値を確認できます。',
      'ウィンドウ切替（Alt+Tab 等）で解放イベントを取り逃しても、フォーカス喪失時に押下中リストを自動解除し最大記録は保持します。',
    ],
  },
}

const PASS_THROUGH_CODES = new Set(['F5', 'F11', 'F12'])

function shouldPreventDefault(e: KeyboardEvent): boolean {
  // Never block DevTools, reload, copy/paste, tab/window close, or OS-level meta combos.
  if (PASS_THROUGH_CODES.has(e.code)) return false
  if (e.metaKey) return false
  if (e.ctrlKey && ['KeyR', 'KeyT', 'KeyW', 'KeyN', 'KeyL', 'KeyQ', 'Tab'].includes(e.code)) {
    return false
  }
  if (e.ctrlKey && e.shiftKey && ['KeyI', 'KeyJ', 'KeyC', 'KeyR', 'KeyN'].includes(e.code)) {
    return false
  }
  return true
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable
}

function KeyCap({
  item,
  isPressed,
  isTested,
}: {
  item: KeyboardLayoutKey
  isPressed: boolean
  isTested: boolean
}) {
  const width = item.width ?? 1
  const gapAfter = item.gapAfter ?? 0

  if (item.spacer) {
    return (
      <div
        className="shrink-0"
        style={{ width: `calc(${width} * var(--key-unit, 2.25rem) + ${(width - 1) * 4}px)` }}
        aria-hidden="true"
      />
    )
  }

  const stateClass = isPressed
    ? 'bg-emerald-500 text-white border-emerald-600 shadow-inner scale-[0.97] dark:bg-emerald-500 dark:border-emerald-400'
    : isTested
      ? 'bg-sky-50 text-sky-900 border-sky-300 dark:bg-sky-900/40 dark:text-sky-100 dark:border-sky-700'
      : 'bg-white text-gray-700 border-gray-300 dark:bg-gray-800 dark:text-gray-200 dark:border-gray-600'

  return (
    <div
      className="flex shrink-0 items-center"
      style={{
        marginRight: gapAfter > 0 ? `calc(${gapAfter} * var(--key-unit, 2.25rem))` : undefined,
      }}
    >
      <div
        title={item.code}
        className={`flex h-9 select-none items-center justify-center rounded-md border px-1 text-[11px] font-medium leading-none transition-all duration-75 ${stateClass}`}
        style={{
          width: `calc(${width} * var(--key-unit, 2.25rem) + ${(width - 1) * 4}px)`,
        }}
      >
        <span className="truncate">{item.label}</span>
      </div>
    </div>
  )
}

export default function KeyboardGhostingTest() {
  const { language } = useI18n()
  const ui = LOCALES[language] ?? LOCALES['zh-CN']

  const [state, setState] = useState<KeyboardGhostingState>(() => createGhostingState())
  const [captureEnabled, setCaptureEnabled] = useState(true)
  const captureRef = useRef(captureEnabled)
  captureRef.current = captureEnabled

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isEditableTarget(e.target)) return
      if (captureRef.current && shouldPreventDefault(e)) {
        e.preventDefault()
      }
      setState(prev =>
        handleKeyDown(prev, {
          code: e.code,
          key: e.key,
          repeat: e.repeat,
          timestampMs: Date.now(),
        }).state,
      )
    }

    const onKeyUp = (e: KeyboardEvent) => {
      if (isEditableTarget(e.target)) return
      if (captureRef.current && shouldPreventDefault(e)) {
        e.preventDefault()
      }
      setState(prev =>
        handleKeyUp(prev, {
          code: e.code,
          key: e.key,
          timestampMs: Date.now(),
        }).state,
      )
    }

    const onBlur = () => {
      setState(prev => releaseAllPressedKeys(prev, Date.now()))
    }

    const onVisibilityChange = () => {
      if (document.hidden) {
        setState(prev => releaseAllPressedKeys(prev, Date.now()))
      }
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [])

  const handleReset = useCallback(() => {
    setState(createGhostingState())
  }, [])

  const handleRelease = useCallback(() => {
    setState(prev => releaseAllPressedKeys(prev, Date.now()))
  }, [])

  const pressedSet = useMemo(() => new Set(state.pressed), [state.pressed])
  const testedSet = useMemo(() => new Set(state.tested), [state.tested])
  const coverage = useMemo(() => getAnsiCoverage(state.tested), [state.tested])
  const tier = useMemo(() => classifyRollover(state.peakCount), [state.peakCount])
  const reportText = useMemo(() => formatGhostingReport(state, language), [state, language])

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Privacy & Shortcut Notice */}
        <div className="grid gap-3 md:grid-cols-2">
          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-200">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div>
              <p className="font-semibold">{ui.privacyBadge}</p>
              <p className="mt-0.5 text-xs opacity-90">{ui.privacyNote}</p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-sm text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <div>
              <p className="font-semibold">{ui.osHintTitle}</p>
              <p className="mt-0.5 text-xs opacity-90">{ui.osHintBody}</p>
            </div>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCaptureEnabled(v => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors ${
              captureEnabled
                ? 'border-brand-500 bg-brand-500/10 text-brand-700 hover:bg-brand-500/20 dark:border-brand-400 dark:text-brand-300'
                : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700'
            }`}
          >
            {captureEnabled ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {captureEnabled ? ui.captureOnBtn : ui.captureOffBtn}
          </button>

          <button
            type="button"
            onClick={handleRelease}
            disabled={state.pressed.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            <Unlock className="h-4 w-4" />
            {ui.releaseBtn}
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            <RotateCcw className="h-4 w-4" />
            {ui.resetBtn}
          </button>

          <div className="ml-auto">
            <CopyButton text={reportText} label={ui.copyBtn} />
          </div>
        </div>

        {/* Summary Stat Cards */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
            <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {ui.statCurrent}
            </div>
            <div
              className={`mt-1 font-mono text-3xl font-bold ${
                state.pressed.length > 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-gray-900 dark:text-gray-100'
              }`}
            >
              {state.pressed.length}
            </div>
            <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {ui.statCurrentSub(state.pressed.length)}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
            <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {ui.statPeak}
            </div>
            <div className="mt-1 font-mono text-3xl font-bold text-brand-600 dark:text-brand-400">
              {state.peakCount}
            </div>
            <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {ui.tierLabels[tier]}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
            <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {ui.statTested}
            </div>
            <div className="mt-1 font-mono text-3xl font-bold text-sky-600 dark:text-sky-400">
              {state.tested.length}
            </div>
            <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {ui.statTestedSub(
                coverage.testedAnsiCount,
                coverage.totalAnsiCount,
                coverage.extraCount,
                coverage.percent.toFixed(1),
              )}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
            <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {ui.statFiltered}
            </div>
            <div className="mt-1 font-mono text-3xl font-bold text-gray-900 dark:text-gray-100">
              {state.ignoredRepeats + state.ignoredInvalid}
            </div>
            <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {ui.statFilteredSub(
                state.ignoredRepeats,
                state.ignoredInvalid,
                state.ignoredUntrackedUps,
              )}
            </div>
          </div>
        </div>

        {/* Live Active Keys & Peak Combo */}
        <div className="grid gap-3 lg:grid-cols-2">
          <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <Keyboard className="h-4 w-4 text-emerald-500" />
              {ui.activeKeysTitle}
            </div>
            {state.pressed.length === 0 ? (
              <p className="text-xs text-gray-500 dark:text-gray-400">{ui.activeKeysEmpty}</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {state.pressed.map(code => (
                  <span
                    key={code}
                    className="inline-flex items-center gap-1 rounded-md border border-emerald-500 bg-emerald-500 px-2.5 py-1 text-xs font-semibold text-white shadow-sm"
                  >
                    <span>{getKeyDisplayName(code)}</span>
                    <span className="font-mono text-[10px] opacity-80">{code}</span>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
              <CheckCircle2 className="h-4 w-4 text-brand-500" />
              {ui.peakComboTitle}
            </div>
            {state.peakCombo.length === 0 ? (
              <p className="text-xs text-gray-500 dark:text-gray-400">{ui.peakComboEmpty}</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {state.peakCombo.map(code => (
                  <span
                    key={code}
                    className="inline-flex items-center gap-1 rounded-md border border-brand-300 bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-800 dark:border-brand-700 dark:bg-brand-950/50 dark:text-brand-200"
                  >
                    <span>{getKeyDisplayName(code)}</span>
                    <span className="font-mono text-[10px] opacity-75">{code}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Visual ANSI 104 Keyboard */}
        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-900/70">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {ui.keyboardTitle}
            </h2>
            <div className="flex flex-wrap items-center gap-3 text-xs text-gray-600 dark:text-gray-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded border border-emerald-600 bg-emerald-500" />
                {ui.keyboardLegendActive}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded border border-sky-300 bg-sky-50 dark:border-sky-700 dark:bg-sky-900/40" />
                {ui.keyboardLegendTested}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded border border-gray-300 bg-white dark:border-gray-600 dark:bg-gray-800" />
                {ui.keyboardLegendIdle}
              </span>
            </div>
          </div>

          <div className="overflow-x-auto pb-1">
            <div
              className="flex min-w-[920px] items-start gap-4"
              style={{ ['--key-unit' as string]: '2.2rem' }}
            >
              {/* Main + Nav/Arrows */}
              <div className="flex flex-col gap-1">
                {ANSI_MAIN_ROWS.map((row, idx) => (
                  <div key={idx} className="flex items-center gap-1">
                    {row.map(item => (
                      <KeyCap
                        key={item.code}
                        item={item}
                        isPressed={pressedSet.has(item.code)}
                        isTested={testedSet.has(item.code)}
                      />
                    ))}
                  </div>
                ))}
              </div>

              {/* Numpad (aligned below F-row) */}
              <div className="flex flex-col gap-1 pt-10">
                {ANSI_NUMPAD_ROWS.map((row, idx) => (
                  <div key={idx} className="flex items-center gap-1">
                    {row.map(item => (
                      <KeyCap
                        key={item.code}
                        item={item}
                        isPressed={pressedSet.has(item.code)}
                        isTested={testedSet.has(item.code)}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <p className="mt-2.5 text-xs text-gray-500 dark:text-gray-400">{ui.keyboardHint}</p>
        </div>

        {/* Recommended Combos */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
            {ui.combosTitle}
          </h2>
          <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{ui.combosSubtitle}</p>

          <div className="mt-3 grid gap-2.5 md:grid-cols-2">
            {ROLLOVER_TEST_COMBOS.map(combo => {
              const done = state.completedComboIds.includes(combo.id)
              const heldCount = combo.codes.filter(c => pressedSet.has(c)).length
              return (
                <div
                  key={combo.id}
                  className={`rounded-lg border p-3 transition-colors ${
                    done
                      ? 'border-emerald-300 bg-emerald-50/60 dark:border-emerald-800 dark:bg-emerald-950/25'
                      : 'border-gray-200 bg-gray-50/50 dark:border-gray-700 dark:bg-gray-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                      {combo.labels[language] ?? combo.labels['en-US']}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        done
                          ? 'bg-emerald-600 text-white'
                          : 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                      }`}
                    >
                      {done ? ui.comboDone : ui.comboProgress(heldCount, combo.codes.length)}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {combo.codes.map(code => {
                      const active = pressedSet.has(code)
                      return (
                        <span
                          key={code}
                          className={`rounded border px-1.5 py-0.5 font-mono text-[11px] ${
                            active
                              ? 'border-emerald-500 bg-emerald-500 text-white'
                              : 'border-gray-300 bg-white text-gray-700 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300'
                          }`}
                        >
                          {getKeyDisplayName(code)}
                        </span>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Tested Keys List & Event Log */}
        <div className="grid gap-3 lg:grid-cols-3">
          <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 lg:col-span-2">
            <div className="mb-2 flex items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.testedTitle}
              </h2>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                {ui.testedSubtitle(state.tested.length)}
              </span>
            </div>
            {state.tested.length === 0 ? (
              <p className="text-xs text-gray-500 dark:text-gray-400">{ui.testedEmpty}</p>
            ) : (
              <div className="flex max-h-56 flex-wrap gap-1.5 overflow-y-auto">
                {state.tested.map(code => {
                  const active = pressedSet.has(code)
                  return (
                    <span
                      key={code}
                      title={code}
                      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-xs ${
                        active
                          ? 'border-emerald-500 bg-emerald-500 font-semibold text-white'
                          : 'border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-200'
                      }`}
                    >
                      <span>{getKeyDisplayName(code)}</span>
                      <span className="font-mono text-[10px] opacity-65">{code}</span>
                    </span>
                  )
                })}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
            <h2 className="mb-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
              {ui.logTitle}
            </h2>
            {state.recentEvents.length === 0 ? (
              <p className="text-xs text-gray-500 dark:text-gray-400">{ui.logEmpty}</p>
            ) : (
              <ul className="max-h-56 space-y-1 overflow-y-auto font-mono text-[11px]">
                {state.recentEvents.map(ev => (
                  <li
                    key={ev.seq}
                    className="flex items-center justify-between gap-2 rounded bg-gray-50 px-2 py-1 dark:bg-gray-800/70"
                  >
                    <span
                      className={`shrink-0 font-semibold ${
                        ev.action === 'down'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : ev.action === 'up'
                            ? 'text-sky-600 dark:text-sky-400'
                            : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {ev.action === 'down'
                        ? ui.logDown
                        : ev.action === 'up'
                          ? ui.logUp
                          : ui.logBlur(ev.displayName)}
                    </span>
                    {ev.action !== 'blur' && (
                      <span className="truncate text-gray-700 dark:text-gray-300">
                        {ev.displayName} ({ev.code})
                      </span>
                    )}
                    <span className="shrink-0 text-gray-400">#{ev.activeCount}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Guide */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <h2 className="mb-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
            {ui.guideTitle}
          </h2>
          <ul className="list-disc space-y-1 pl-5 text-xs leading-relaxed text-gray-600 dark:text-gray-400">
            {ui.guideItems.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </ToolPage>
  )
}
