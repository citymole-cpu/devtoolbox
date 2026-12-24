import { useState, useEffect, useCallback, useRef } from 'react'
import {
  RotateCcw,
  ShieldCheck,
  Trophy,
  Award,
  Footprints,
  Sparkles,
  Info,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Play,
  Flame,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  BOARD_SIZE,
  DEFAULT_TARGET_TILE,
  applyMove,
  continueAfterWin,
  createGame,
  isCellInList,
  type Direction,
  type Game2048State,
  type SupportedLocale,
} from '../../lib/game2048'

interface Game2048Copy {
  privacyBadge: string
  privacyNote: string
  scoreLabel: string
  bestScoreLabel: string
  movesLabel: string
  maxTileLabel: string
  restartBtn: string
  playAgainBtn: string
  continueBtn: string
  goalHint: string
  statusPlaying: string
  statusWon: string
  statusOver: string
  winTitle: string
  winDesc: (score: number, moves: number) => string
  overTitle: string
  overDesc: (score: number, maxTile: number, moves: number) => string
  boardAria: string
  cellEmptyAria: (row: number, col: number) => string
  cellTileAria: (row: number, col: number, value: number) => string
  controlsLabel: string
  controlsAria: Record<Direction, string>
  controlsHint: string
  howToTitle: string
  howToItems: string[]
}

const COPY: Record<SupportedLocale, Game2048Copy> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 零上传零持久化',
    privacyNote:
      '滑动合并、随机出块与分数统计全部在浏览器本地完成，零网络请求、不写入 localStorage；最佳分数仅在当前页面内暂存，刷新即重置。',
    scoreLabel: '当前分数',
    bestScoreLabel: '本页最佳',
    movesLabel: '步数',
    maxTileLabel: '最大数字',
    restartBtn: '重新开始',
    playAgainBtn: '再来一局',
    continueBtn: '继续挑战',
    goalHint: '合并相同数字，冲刺 2048！',
    statusPlaying: '使用方向键、WASD、触屏滑动或下方方向按钮移动方块',
    statusWon: '已达成 2048！可继续挑战更高分或重新开局',
    statusOver: '棋盘已满且无可合并方块，游戏结束',
    winTitle: '恭喜达成 2048！',
    winDesc: (score, moves) => `当前得分 ${score}，共用 ${moves} 步。你可以继续冲刺 4096，或重新开始一局。`,
    overTitle: '游戏结束',
    overDesc: (score, maxTile, moves) => `最终得分 ${score}，最大数字 ${maxTile}，共移动 ${moves} 步。`,
    boardAria: '4×4 2048 数字合并棋盘',
    cellEmptyAria: (row, col) => `第 ${row} 行第 ${col} 列，空格`,
    cellTileAria: (row, col, value) => `第 ${row} 行第 ${col} 列，数字 ${value}`,
    controlsLabel: '方向控制',
    controlsAria: {
      up: '向上滑动',
      down: '向下滑动',
      left: '向左滑动',
      right: '向右滑动',
    },
    controlsHint: '键盘：↑ ↓ ← → 或 W A S D；触屏：在棋盘上滑动',
    howToTitle: '玩法说明',
    howToItems: [
      '每次向任意方向滑动，所有数字方块都会滑向该方向边缘并填满空位。',
      '两个相同数字相撞时会合并为两倍数值，并累加合并后的数值作为得分。',
      '每一步内每个方块最多只合并一次（例如 [2, 2, 2, 2] 左滑得到 [4, 4, 0, 0]，得分 +8）。',
      '每次有效移动后会在随机空位生成新的 2（90%）或 4（10%）；合成 2048 即可获胜并可继续挑战。',
    ],
  },
  'en-US': {
    privacyBadge: '100% Local · Zero Upload or Storage',
    privacyNote:
      'All tile sliding, merging, spawning, and scoring run locally in your browser with zero network requests and no localStorage writes. Best score is kept in memory only and resets on refresh.',
    scoreLabel: 'Score',
    bestScoreLabel: 'Session Best',
    movesLabel: 'Moves',
    maxTileLabel: 'Max Tile',
    restartBtn: 'Restart',
    playAgainBtn: 'Play Again',
    continueBtn: 'Keep Playing',
    goalHint: 'Merge matching numbers to reach 2048!',
    statusPlaying: 'Use Arrow keys, WASD, swipe gestures, or the directional pad below',
    statusWon: 'You reached 2048! Keep playing for a higher tile or start a new game',
    statusOver: 'No valid moves remaining — game over',
    winTitle: 'You Reached 2048!',
    winDesc: (score, moves) => `Score: ${score} in ${moves} moves. Keep pushing for 4096 or restart.`,
    overTitle: 'Game Over',
    overDesc: (score, maxTile, moves) => `Final score ${score}, max tile ${maxTile}, in ${moves} moves.`,
    boardAria: '4×4 2048 number merge board',
    cellEmptyAria: (row, col) => `Row ${row}, Column ${col}, empty`,
    cellTileAria: (row, col, value) => `Row ${row}, Column ${col}, tile ${value}`,
    controlsLabel: 'Controls',
    controlsAria: {
      up: 'Slide up',
      down: 'Slide down',
      left: 'Slide left',
      right: 'Slide right',
    },
    controlsHint: 'Keyboard: ↑ ↓ ← → or W A S D · Touch: swipe on the board',
    howToTitle: 'How to Play',
    howToItems: [
      'Slide in any direction to move all tiles toward that edge.',
      'Two tiles with the same number merge into one tile with double the value, adding the new value to your score.',
      'Each tile can merge at most once per move (e.g. [2, 2, 2, 2] sliding left becomes [4, 4, 0, 0] with +8 points).',
      'Every valid move spawns a new 2 (90%) or 4 (10%) in a random empty cell. Reach 2048 to win, then keep going!',
    ],
  },
  'ja-JP': {
    privacyBadge: '完全ローカル動作 · 通信・保存なし',
    privacyNote:
      'スライド・合体判定・スコア計算はすべてブラウザ内で完結します。外部通信や localStorage への保存は一切行わず、ベストスコアは現在のページ内のみ保持されます（更新でリセット）。',
    scoreLabel: 'スコア',
    bestScoreLabel: 'ベスト',
    movesLabel: '手数',
    maxTileLabel: '最大タイル',
    restartBtn: 'やり直す',
    playAgainBtn: 'もう一度遊ぶ',
    continueBtn: '続ける',
    goalHint: '同じ数字を合体させて 2048 を目指そう！',
    statusPlaying: '矢印キー・WASD・スワイプ・下の方向ボタンで移動',
    statusWon: '2048 達成！このまま続けるか新しく始められます',
    statusOver: '移動できる手がありません — ゲームオーバー',
    winTitle: '2048 達成おめでとう！',
    winDesc: (score, moves) => `スコア ${score}（${moves} 手）。4096 に挑戦するかリスタートできます。`,
    overTitle: 'ゲームオーバー',
    overDesc: (score, maxTile, moves) => `最終スコア ${score}、最大タイル ${maxTile}（${moves} 手）。`,
    boardAria: '4×4 2048 数字パズル盤面',
    cellEmptyAria: (row, col) => `${row} 行 ${col} 列、空きマス`,
    cellTileAria: (row, col, value) => `${row} 行 ${col} 列、数字 ${value}`,
    controlsLabel: '操作ボタン',
    controlsAria: {
      up: '上へ移動',
      down: '下へ移動',
      left: '左へ移動',
      right: '右へ移動',
    },
    controlsHint: 'キーボード：↑ ↓ ← → または W A S D・タッチ：盤面をスワイプ',
    howToTitle: '遊び方',
    howToItems: [
      '任意の方向にスライドすると、すべてのタイルがその方向へ寄ります。',
      '同じ数字のタイルがぶつかると合体して 2 倍になり、その値がスコアに加算されます。',
      '1 回の移動で各タイルは最大 1 回だけ合体します（例：[2, 2, 2, 2] を左移動すると [4, 4, 0, 0]、+8 点）。',
      '有効な移動のたびに空きマスへ 2（90%）または 4（10%）が出現します。2048 を作るとクリアとなり、続行も可能です。',
    ],
  },
}

const KEY_TO_DIRECTION: Record<string, Direction> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  a: 'left',
  A: 'left',
  d: 'right',
  D: 'right',
  w: 'up',
  W: 'up',
  s: 'down',
  S: 'down',
}

const SWIPE_THRESHOLD_PX = 24

function getTileClasses(value: number): string {
  switch (value) {
    case 2:
      return 'bg-[#eee4da] text-[#776e65] dark:bg-slate-700 dark:text-slate-100'
    case 4:
      return 'bg-[#ede0c8] text-[#776e65] dark:bg-slate-600 dark:text-amber-50'
    case 8:
      return 'bg-[#f2b179] text-white dark:bg-amber-600 dark:text-white'
    case 16:
      return 'bg-[#f59563] text-white dark:bg-orange-600 dark:text-white'
    case 32:
      return 'bg-[#f67c5f] text-white dark:bg-orange-700 dark:text-white'
    case 64:
      return 'bg-[#f65e3b] text-white dark:bg-red-600 dark:text-white'
    case 128:
      return 'bg-[#edcf72] text-white dark:bg-yellow-500 dark:text-slate-950 shadow-[0_0_16px_rgba(237,207,114,0.45)]'
    case 256:
      return 'bg-[#edcc61] text-white dark:bg-amber-400 dark:text-slate-950 shadow-[0_0_18px_rgba(237,204,97,0.5)]'
    case 512:
      return 'bg-[#edc850] text-white dark:bg-yellow-400 dark:text-slate-950 shadow-[0_0_20px_rgba(237,200,80,0.55)]'
    case 1024:
      return 'bg-[#edc53f] text-white dark:bg-amber-300 dark:text-slate-950 shadow-[0_0_22px_rgba(237,197,63,0.6)]'
    case 2048:
      return 'bg-[#edc22e] text-white dark:bg-yellow-300 dark:text-slate-950 shadow-[0_0_26px_rgba(237,194,46,0.75)] ring-2 ring-amber-200 dark:ring-yellow-100'
    default:
      return 'bg-[#3c3a32] text-white dark:bg-fuchsia-600 dark:text-white shadow-[0_0_24px_rgba(192,38,211,0.55)]'
  }
}

function getTileFontSizeClass(value: number): string {
  if (value >= 10000) return 'text-lg sm:text-xl'
  if (value >= 1024) return 'text-xl sm:text-2xl'
  if (value >= 128) return 'text-2xl sm:text-3xl'
  return 'text-3xl sm:text-4xl'
}

export default function Game2048() {
  const { language } = useI18n()
  const copy = COPY[language] ?? COPY['zh-CN']

  const [game, setGame] = useState<Game2048State>(() =>
    createGame({ size: BOARD_SIZE, targetTile: DEFAULT_TARGET_TILE }),
  )
  const [animSeq, setAnimSeq] = useState(0)
  const touchStartRef = useRef<{ x: number; y: number } | null>(null)

  const handleMove = useCallback((direction: Direction) => {
    setGame((prev) => {
      const result = applyMove(prev, direction)
      if (!result.moved) return prev
      setAnimSeq((s) => s + 1)
      return result.state
    })
  }, [])

  const handleRestart = useCallback(() => {
    setGame((prev) =>
      createGame({
        size: BOARD_SIZE,
        targetTile: DEFAULT_TARGET_TILE,
        bestScore: prev.bestScore,
      }),
    )
    setAnimSeq((s) => s + 1)
  }, [])

  const handleContinue = useCallback(() => {
    setGame((prev) => continueAfterWin(prev))
  }, [])

  // Keyboard controls (Arrow keys + WASD)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (target) {
        const tag = target.tagName
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) {
          return
        }
      }
      const direction = KEY_TO_DIRECTION[event.key]
      if (!direction) return
      if (event.key.startsWith('Arrow')) {
        event.preventDefault()
      }
      handleMove(direction)
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleMove])

  const handleTouchStart = useCallback((event: React.TouchEvent<HTMLDivElement>) => {
    if (event.touches.length !== 1) {
      touchStartRef.current = null
      return
    }
    const touch = event.touches[0]
    touchStartRef.current = { x: touch.clientX, y: touch.clientY }
  }, [])

  const handleTouchEnd = useCallback(
    (event: React.TouchEvent<HTMLDivElement>) => {
      const start = touchStartRef.current
      touchStartRef.current = null
      if (!start || event.changedTouches.length !== 1) return
      const touch = event.changedTouches[0]
      const dx = touch.clientX - start.x
      const dy = touch.clientY - start.y
      const absX = Math.abs(dx)
      const absY = Math.abs(dy)
      if (Math.max(absX, absY) < SWIPE_THRESHOLD_PX) return
      if (absX > absY) {
        handleMove(dx > 0 ? 'right' : 'left')
      } else {
        handleMove(dy > 0 ? 'down' : 'up')
      }
    },
    [handleMove],
  )

  const handleTouchCancel = useCallback(() => {
    touchStartRef.current = null
  }, [])

  const statusText =
    game.status === 'won'
      ? copy.statusWon
      : game.status === 'over'
        ? copy.statusOver
        : copy.statusPlaying

  const canInteract = game.status === 'playing'

  return (
    <ToolPage>
      <style>{`
        @keyframes g2048-pop {
          0% { transform: scale(0.55); opacity: 0.35; }
          65% { transform: scale(1.08); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes g2048-merge {
          0% { transform: scale(0.88); }
          50% { transform: scale(1.16); }
          100% { transform: scale(1); }
        }
        @keyframes g2048-score-float {
          0% { opacity: 1; transform: translateY(0); }
          100% { opacity: 0; transform: translateY(-20px); }
        }
        .g2048-spawn {
          animation: g2048-pop 160ms ease-out;
        }
        .g2048-merge {
          animation: g2048-merge 190ms ease-out;
        }
        .g2048-delta {
          animation: g2048-score-float 650ms ease-out forwards;
        }
        @media (prefers-reduced-motion: reduce) {
          .g2048-spawn,
          .g2048-merge,
          .g2048-delta {
            animation: none !important;
          }
        }
      `}</style>

      <div className="flex flex-col gap-5 max-w-2xl mx-auto w-full">
        {/* Privacy notice */}
        <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 text-xs sm:text-sm text-emerald-800 dark:text-emerald-200">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
          <div className="flex flex-col gap-0.5">
            <span className="font-semibold">{copy.privacyBadge}</span>
            <span className="text-emerald-700/90 dark:text-emerald-300/90 text-xs">
              {copy.privacyNote}
            </span>
          </div>
        </div>

        {/* Stats & controls card */}
        <div className="card p-4 sm:p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
              <Flame className="w-4 h-4 text-amber-500 shrink-0" />
              <span>{copy.goalHint}</span>
            </div>
            <button
              type="button"
              onClick={handleRestart}
              className="btn-primary btn-sm shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{copy.restartBtn}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="relative px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800">
              <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                <Trophy className="w-3.5 h-3.5" />
                <span>{copy.scoreLabel}</span>
              </div>
              <div className="text-xl font-bold font-mono tabular-nums mt-0.5 text-gray-900 dark:text-gray-100">
                {game.score}
              </div>
              {game.lastScoreDelta > 0 && (
                <span
                  key={`delta-${animSeq}`}
                  aria-hidden="true"
                  className="g2048-delta pointer-events-none absolute right-2.5 top-2 text-xs font-bold font-mono text-amber-600 dark:text-amber-400"
                >
                  +{game.lastScoreDelta}
                </span>
              )}
            </div>

            <div className="px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800">
              <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                <Award className="w-3.5 h-3.5" />
                <span>{copy.bestScoreLabel}</span>
              </div>
              <div className="text-xl font-bold font-mono tabular-nums mt-0.5 text-gray-900 dark:text-gray-100">
                {game.bestScore}
              </div>
            </div>

            <div className="px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800">
              <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                <Footprints className="w-3.5 h-3.5" />
                <span>{copy.movesLabel}</span>
              </div>
              <div className="text-xl font-bold font-mono tabular-nums mt-0.5 text-gray-900 dark:text-gray-100">
                {game.moves}
              </div>
            </div>

            <div className="px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800">
              <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{copy.maxTileLabel}</span>
              </div>
              <div className="text-xl font-bold font-mono tabular-nums mt-0.5 text-gray-900 dark:text-gray-100">
                {game.maxTile}
              </div>
            </div>
          </div>

          <p className="text-xs text-gray-500 dark:text-gray-400" aria-live="polite">
            {statusText}
          </p>
        </div>

        {/* Game board card */}
        <div className="card p-4 sm:p-6 flex flex-col items-center gap-5">
          <div className="relative w-full max-w-[420px]">
            <div
              role="grid"
              aria-label={copy.boardAria}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              onTouchCancel={handleTouchCancel}
              className="grid grid-cols-4 gap-2.5 sm:gap-3 p-2.5 sm:p-3 rounded-xl bg-[#bbada0] dark:bg-gray-800 select-none touch-none shadow-inner"
            >
              {game.board.map((row, rIdx) =>
                row.map((value, cIdx) => {
                  const isSpawned =
                    game.spawnedCell !== null &&
                    game.spawnedCell.row === rIdx &&
                    game.spawnedCell.col === cIdx
                  const isMerged = isCellInList(game.mergedCells, rIdx, cIdx)
                  const animClass = isMerged
                    ? 'g2048-merge'
                    : isSpawned
                      ? 'g2048-spawn'
                      : ''
                  const tileKey =
                    isMerged || isSpawned
                      ? `${rIdx}-${cIdx}-${value}-${animSeq}`
                      : `${rIdx}-${cIdx}-${value}`

                  return (
                    <div
                      key={`${rIdx}-${cIdx}`}
                      role="gridcell"
                      aria-label={
                        value === 0
                          ? copy.cellEmptyAria(rIdx + 1, cIdx + 1)
                          : copy.cellTileAria(rIdx + 1, cIdx + 1, value)
                      }
                      className="aspect-square rounded-lg bg-[#cdc1b4] dark:bg-gray-900/70 flex items-center justify-center overflow-hidden"
                    >
                      {value > 0 && (
                        <div
                          key={tileKey}
                          className={`w-full h-full rounded-lg flex items-center justify-center font-bold font-mono tabular-nums transition-colors duration-150 ${getTileClasses(value)} ${getTileFontSizeClass(value)} ${animClass}`}
                        >
                          {value}
                        </div>
                      )}
                    </div>
                  )
                }),
              )}
            </div>

            {/* Win overlay */}
            {game.status === 'won' && (
              <div
                role="dialog"
                aria-live="assertive"
                className="absolute inset-0 rounded-xl bg-amber-500/85 dark:bg-amber-900/90 backdrop-blur-[2px] flex flex-col items-center justify-center gap-3 p-6 text-center text-white"
              >
                <Trophy className="w-10 h-10 text-yellow-100" />
                <h2 className="text-2xl font-bold">{copy.winTitle}</h2>
                <p className="text-sm text-amber-50 max-w-xs">
                  {copy.winDesc(game.score, game.moves)}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5 mt-1">
                  <button
                    type="button"
                    onClick={handleContinue}
                    className="btn bg-white text-amber-700 hover:bg-amber-50 font-semibold focus:ring-white"
                  >
                    <Play className="w-4 h-4" />
                    <span>{copy.continueBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRestart}
                    className="btn bg-amber-700/80 text-white hover:bg-amber-800 border border-white/30 focus:ring-white"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>{copy.restartBtn}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Game Over overlay */}
            {game.status === 'over' && (
              <div
                role="dialog"
                aria-live="assertive"
                className="absolute inset-0 rounded-xl bg-gray-900/80 dark:bg-gray-950/85 backdrop-blur-[2px] flex flex-col items-center justify-center gap-3 p-6 text-center text-white"
              >
                <h2 className="text-2xl font-bold">{copy.overTitle}</h2>
                <p className="text-sm text-gray-200 max-w-xs">
                  {copy.overDesc(game.score, game.maxTile, game.moves)}
                </p>
                <button
                  type="button"
                  onClick={handleRestart}
                  className="btn-primary mt-1"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{copy.playAgainBtn}</span>
                </button>
              </div>
            )}
          </div>

          {/* Directional pad for mouse / mobile accessibility */}
          <div className="flex flex-col items-center gap-2">
            <div className="grid grid-cols-3 gap-2" role="group" aria-label={copy.controlsLabel}>
              <div />
              <button
                type="button"
                onClick={() => handleMove('up')}
                disabled={!canInteract}
                aria-label={copy.controlsAria.up}
                className="btn-secondary p-3 rounded-xl"
              >
                <ArrowUp className="w-5 h-5" />
              </button>
              <div />
              <button
                type="button"
                onClick={() => handleMove('left')}
                disabled={!canInteract}
                aria-label={copy.controlsAria.left}
                className="btn-secondary p-3 rounded-xl"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => handleMove('down')}
                disabled={!canInteract}
                aria-label={copy.controlsAria.down}
                className="btn-secondary p-3 rounded-xl"
              >
                <ArrowDown className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => handleMove('right')}
                disabled={!canInteract}
                aria-label={copy.controlsAria.right}
                className="btn-secondary p-3 rounded-xl"
              >
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
              {copy.controlsHint}
            </p>
          </div>
        </div>

        {/* How to play */}
        <div className="card p-4 sm:p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-800 dark:text-gray-200 mb-2.5">
            <Info className="w-4 h-4 text-brand-600 dark:text-brand-400" />
            <span>{copy.howToTitle}</span>
          </div>
          <ul className="list-disc list-inside space-y-1.5 text-sm text-gray-600 dark:text-gray-400">
            {copy.howToItems.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </ToolPage>
  )
}
