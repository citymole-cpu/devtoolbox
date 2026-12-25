import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Anchor,
  Cpu,
  Crosshair,
  Flame,
  Info,
  Play,
  RotateCcw,
  RotateCw,
  ShieldCheck,
  Shuffle,
  Trash2,
  Trophy,
  Waves,
  XCircle,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  BOARD_SIZE,
  COLUMN_LABELS,
  FLEET_SPEC,
  TOTAL_SHIP_CELLS,
  applyScore,
  canPlaceShip,
  clearPlayerFleet,
  computeAccuracy,
  coordToIndex,
  createEmptyScores,
  createInitialState,
  firePlayerShot,
  formatCoord,
  getRemainingShipsCount,
  getShipById,
  getShipCells,
  getShipSpec,
  getSunkShipsCount,
  isFleetComplete,
  placePlayerShip,
  playAiTurn,
  randomizePlayerFleet,
  setDifficulty,
  startBattle,
  type AiDifficulty,
  type BattleshipState,
  type BoardData,
  type Coord,
  type Orientation,
  type ScoreBoard,
  type ShipId,
  type ShotRecord,
  type SupportedLocale,
} from '../../lib/battleship'

interface BattleshipCopy {
  privacyBadge: string
  privacyNote: string
  difficultyLabel: string
  difficultyEasy: string
  difficultyNormal: string
  scoreTitle: string
  winsLabel: string
  lossesLabel: string
  scoreResetBtn: string
  phaseSetup: string
  phasePlayingPlayer: string
  phasePlayingEnemy: string
  phaseWon: string
  phaseLost: string
  fleetReadyHint: (placed: number, total: number) => string
  orientationLabel: string
  orientationHorizontal: string
  orientationVertical: string
  rotateBtn: string
  rotateShortcutHint: string
  randomizeBtn: string
  clearBtn: string
  startBattleBtn: string
  restartBtn: string
  playAgainBtn: string
  shipNames: Record<ShipId, string>
  shipDockTitle: string
  shipPlacedTag: string
  shipLengthTag: (len: number) => string
  playerBoardTitle: string
  enemyBoardTitle: string
  shipsRemaining: (alive: number, total: number) => string
  shipsSunk: (sunk: number) => string
  playerShotsLabel: string
  accuracyLabel: string
  turnsLabel: string
  hitsLabel: string
  lastShotLabel: string
  noneLabel: string
  resultMiss: string
  resultHit: string
  resultSunk: (shipName: string) => string
  shooterYou: string
  shooterEnemy: string
  shotLogTitle: string
  noShotsYet: string
  legendShip: string
  legendHit: string
  legendMiss: string
  legendSunk: string
  setupTip: string
  revealTip: string
  enemyBoardAria: string
  playerBoardAria: string
  cellAria: (board: string, coord: string, status: string) => string
  statusUnknown: string
  statusShip: string
  statusMiss: string
  statusHit: string
  statusSunk: string
  howToTitle: string
  howToItems: string[]
}

const COPY: Record<SupportedLocale, BattleshipCopy> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 零上传零持久化',
    privacyNote:
      '布舰判定、开炮结算与追击 AI 完全在浏览器本地计算，零网络请求；本页胜负战绩仅保存在当前页面内存中，不写入 localStorage，刷新即重置。',
    difficultyLabel: '电脑难度',
    difficultyEasy: '简单（随机）',
    difficultyNormal: '标准（命中追击）',
    scoreTitle: '本页战绩',
    winsLabel: '胜场',
    lossesLabel: '负场',
    scoreResetBtn: '清零',
    phaseSetup: '布舰阶段：调整己方舰队位置后点击「开始海战」',
    phasePlayingPlayer: '轮到你开炮：点击敌方海域格子发射炮弹',
    phasePlayingEnemy: '敌方舰队瞄准中…',
    phaseWon: '胜利！你已击沉敌方全部 5 艘战舰',
    phaseLost: '战败！己方舰队已全部沉没',
    fleetReadyHint: (placed, total) => `已部署 ${placed} / ${total} 艘舰船`,
    orientationLabel: '摆放方向',
    orientationHorizontal: '横向',
    orientationVertical: '纵向',
    rotateBtn: '旋转方向',
    rotateShortcutHint: '按 R 键可快速切换横/竖',
    randomizeBtn: '随机布舰',
    clearBtn: '清空棋盘',
    startBattleBtn: '开始海战',
    restartBtn: '重新开局',
    playAgainBtn: '再来一局',
    shipNames: {
      carrier: '航空母舰',
      battleship: '战列舰',
      cruiser: '巡洋舰',
      submarine: '潜艇',
      destroyer: '驱逐舰',
    },
    shipDockTitle: '选择舰船并点击己方棋盘放置（点击已放舰船可重排）',
    shipPlacedTag: '已就位',
    shipLengthTag: (len) => `${len} 格`,
    playerBoardTitle: '己方海域',
    enemyBoardTitle: '敌方海域',
    shipsRemaining: (alive, total) => `存活 ${alive}/${total}`,
    shipsSunk: (sunk) => `击沉 ${sunk}`,
    playerShotsLabel: '开炮数',
    accuracyLabel: '命中率',
    turnsLabel: '回合数',
    hitsLabel: '命中数',
    lastShotLabel: '最近一炮',
    noneLabel: '暂无',
    resultMiss: '未命中',
    resultHit: '命中！',
    resultSunk: (shipName) => `击沉 ${shipName}！`,
    shooterYou: '你',
    shooterEnemy: '电脑',
    shotLogTitle: '近期炮击记录',
    noShotsYet: '战斗尚未开始，暂无炮击记录。',
    legendShip: '己方战舰',
    legendHit: '命中',
    legendMiss: '落空',
    legendSunk: '已击沉',
    setupTip: '已为你预生成一套随机阵型，可直接开战或点击舰船手动调整。',
    revealTip: '已为你显示敌方剩余未沉没战舰位置。',
    enemyBoardAria: '敌方 10×10 海战棋盘',
    playerBoardAria: '己方 10×10 海战棋盘',
    cellAria: (board, coord, status) => `${board} ${coord}：${status}`,
    statusUnknown: '未知水域',
    statusShip: '战舰',
    statusMiss: '未命中',
    statusHit: '已命中',
    statusSunk: '已击沉',
    howToTitle: '玩法说明',
    howToItems: [
      '经典 10×10 双棋盘海战规则：双方各部署 5 艘舰船（航母 5 格、战列舰 4 格、巡洋舰 3 格、潜艇 3 格、驱逐舰 2 格，共 17 格），舰船不可重叠或越界。',
      '布舰阶段可点击「随机布舰」一键排阵，也可点击下方船坞或棋盘上的舰船，按 R 键切换横向/纵向后点击己方格子重新放置。',
      '开战后双方轮流开炮（每回合各发一炮）：点击敌方未知格攻击，命中显示火焰标记，击沉整艘舰船时自动标红全舰。',
      '标准难度下电脑会在命中后自动追击相邻格，并在连续命中两格后沿直线方向延伸搜索，率先击沉对方全部 5 艘舰船者获胜。',
    ],
  },
  'en-US': {
    privacyBadge: 'Local Only · No Upload · No Storage',
    privacyNote:
      'Fleet placement, hit/sink detection, and chase AI run strictly in your browser with zero network requests. Session wins and losses live in page memory only and are never written to localStorage.',
    difficultyLabel: 'AI Level',
    difficultyEasy: 'Easy (Random)',
    difficultyNormal: 'Normal (Hunt & Chase)',
    scoreTitle: 'Session Score',
    winsLabel: 'Wins',
    lossesLabel: 'Losses',
    scoreResetBtn: 'Reset',
    phaseSetup: 'Setup Phase: Arrange your fleet, then click Start Battle',
    phasePlayingPlayer: 'Your Turn: Click a tile on the enemy grid to fire',
    phasePlayingEnemy: 'Enemy fleet is aiming…',
    phaseWon: 'Victory! You sank all 5 enemy ships',
    phaseLost: 'Defeat! Your entire fleet has been sunk',
    fleetReadyHint: (placed, total) => `${placed} / ${total} ships deployed`,
    orientationLabel: 'Orientation',
    orientationHorizontal: 'Horizontal',
    orientationVertical: 'Vertical',
    rotateBtn: 'Rotate',
    rotateShortcutHint: 'Press R to toggle horizontal / vertical',
    randomizeBtn: 'Randomize',
    clearBtn: 'Clear Grid',
    startBattleBtn: 'Start Battle',
    restartBtn: 'New Game',
    playAgainBtn: 'Play Again',
    shipNames: {
      carrier: 'Carrier',
      battleship: 'Battleship',
      cruiser: 'Cruiser',
      submarine: 'Submarine',
      destroyer: 'Destroyer',
    },
    shipDockTitle: 'Select a ship and click your board to place it (click a placed ship to move)',
    shipPlacedTag: 'Placed',
    shipLengthTag: (len) => `${len} cells`,
    playerBoardTitle: 'Your Waters',
    enemyBoardTitle: 'Enemy Waters',
    shipsRemaining: (alive, total) => `${alive}/${total} afloat`,
    shipsSunk: (sunk) => `${sunk} sunk`,
    playerShotsLabel: 'Shots',
    accuracyLabel: 'Accuracy',
    turnsLabel: 'Turns',
    hitsLabel: 'Hits',
    lastShotLabel: 'Last Shot',
    noneLabel: 'None',
    resultMiss: 'Miss',
    resultHit: 'Hit!',
    resultSunk: (shipName) => `Sunk ${shipName}!`,
    shooterYou: 'You',
    shooterEnemy: 'AI',
    shotLogTitle: 'Recent Shots',
    noShotsYet: 'No shots fired yet.',
    legendShip: 'Your Ship',
    legendHit: 'Hit',
    legendMiss: 'Miss',
    legendSunk: 'Sunk',
    setupTip: 'A random fleet is ready for you — launch immediately or customize placement.',
    revealTip: 'Remaining enemy ships are now revealed.',
    enemyBoardAria: 'Enemy 10x10 Battleship grid',
    playerBoardAria: 'Your 10x10 Battleship grid',
    cellAria: (board, coord, status) => `${board} ${coord}: ${status}`,
    statusUnknown: 'Unknown water',
    statusShip: 'Ship',
    statusMiss: 'Miss',
    statusHit: 'Hit',
    statusSunk: 'Sunk',
    howToTitle: 'How to Play',
    howToItems: [
      'Classic 10×10 Battleship: each fleet has 5 ships (Carrier 5, Battleship 4, Cruiser 3, Submarine 3, Destroyer 2 — 17 cells total). Ships cannot overlap or go out of bounds.',
      'During Setup, click Randomize for an instant formation, or pick any ship from the dock / board, press R to rotate, and click your grid to reposition.',
      'Once battle starts, you and the AI take alternating shots. Click any unknown square on the enemy grid; hits ignite and sunk ships turn solid red.',
      'Normal AI uses checkerboard hunting and switches to adjacent-cell chasing (and line extension on 2+ hits). Sink all 5 enemy ships first to win.',
    ],
  },
  'ja-JP': {
    privacyBadge: 'ローカル完結 · 通信なし · 保存なし',
    privacyNote:
      '艦船配置・命中／撃沈判定・追撃 AI はすべてブラウザ内でローカルに計算され、通信は一切発生しません。勝敗成績はこのページのメモリ内のみに保持され、localStorage には保存されません。',
    difficultyLabel: 'AI 難易度',
    difficultyEasy: 'かんたん（ランダム）',
    difficultyNormal: 'ふつう（命中追撃）',
    scoreTitle: 'このページの成績',
    winsLabel: '勝ち',
    lossesLabel: '負け',
    scoreResetBtn: 'リセット',
    phaseSetup: '配置フェーズ：自軍の艦隊を配置して「戦闘開始」を押してください',
    phasePlayingPlayer: 'あなたのターン：敵海域のマスをクリックして砲撃',
    phasePlayingEnemy: '敵艦隊が照準を合わせています…',
    phaseWon: '勝利！敵の艦隊 5 隻をすべて撃沈しました',
    phaseLost: '敗北…自軍の艦隊が全滅しました',
    fleetReadyHint: (placed, total) => `配置済み ${placed} / ${total} 隻`,
    orientationLabel: '配置方向',
    orientationHorizontal: '横向き',
    orientationVertical: '縦向き',
    rotateBtn: '回転',
    rotateShortcutHint: 'R キーで横／縦を切替',
    randomizeBtn: 'ランダム配置',
    clearBtn: '盤面をクリア',
    startBattleBtn: '戦闘開始',
    restartBtn: 'やり直す',
    playAgainBtn: 'もう一度遊ぶ',
    shipNames: {
      carrier: '空母',
      battleship: '戦艦',
      cruiser: '巡洋艦',
      submarine: '潜水艦',
      destroyer: '駆逐艦',
    },
    shipDockTitle: '艦船を選んで自軍盤面をクリック配置（配置済みの艦船もクリックで再配置可能）',
    shipPlacedTag: '配置済',
    shipLengthTag: (len) => `${len} マス`,
    playerBoardTitle: '自軍海域',
    enemyBoardTitle: '敵海域',
    shipsRemaining: (alive, total) => `残存 ${alive}/${total}`,
    shipsSunk: (sunk) => `撃沈 ${sunk}`,
    playerShotsLabel: '砲撃数',
    accuracyLabel: '命中率',
    turnsLabel: 'ターン数',
    hitsLabel: '命中数',
    lastShotLabel: '直前の砲撃',
    noneLabel: 'なし',
    resultMiss: 'ハズレ',
    resultHit: '命中！',
    resultSunk: (shipName) => `${shipName} 撃沈！`,
    shooterYou: 'あなた',
    shooterEnemy: 'AI',
    shotLogTitle: '最近の砲撃ログ',
    noShotsYet: 'まだ砲撃は行われていません。',
    legendShip: '自軍艦船',
    legendHit: '命中',
    legendMiss: 'ハズレ',
    legendSunk: '撃沈',
    setupTip: 'ランダム艦隊を初期配置済みです。そのまま開始するか手動で調整できます。',
    revealTip: '残存していた敵艦船の位置を表示しています。',
    enemyBoardAria: '敵軍 10×10 戦艦ゲーム盤面',
    playerBoardAria: '自軍 10×10 戦艦ゲーム盤面',
    cellAria: (board, coord, status) => `${board} ${coord}：${status}`,
    statusUnknown: '未調査',
    statusShip: '艦船',
    statusMiss: 'ハズレ',
    statusHit: '命中',
    statusSunk: '撃沈',
    howToTitle: '遊び方',
    howToItems: [
      '定番の 10×10 戦艦ゲーム（バトルシップ）ルールです。両軍に 5 隻（空母 5・戦艦 4・巡洋艦 3・潜水艦 3・駆逐艦 2、合計 17 マス）を重複・はみ出しなしで配置します。',
      '配置フェーズでは「ランダム配置」で一括配置できるほか、下のドックや盤面上の艦船を選び、R キーで向きを切り替えて自由に移動できます。',
      '戦闘開始後は交互に 1 発ずつ砲撃します。敵海域の未調査マスをクリックして攻撃し、命中は炎マーク、全マス撃沈で赤く表示されます。',
      '「ふつう」の AI は命中後に隣接マスを追撃し、2 マス命中すると直線方向へ延長探索します。先に敵の 5 隻をすべて沈めた方が勝利です。',
    ],
  },
}

function getRoundedHullClass(board: BoardData, row: number, col: number): string {
  const shipId = board.shipMap[coordToIndex({ row, col })]
  if (!shipId) return ''
  const ship = getShipById(board, shipId)
  if (!ship) return ''
  const isStart = ship.row === row && ship.col === col
  const endRow = ship.orientation === 'vertical' ? ship.row + ship.length - 1 : ship.row
  const endCol = ship.orientation === 'horizontal' ? ship.col + ship.length - 1 : ship.col
  const isEnd = endRow === row && endCol === col
  if (ship.orientation === 'horizontal') {
    if (isStart && isEnd) return 'rounded-full'
    if (isStart) return 'rounded-l-full rounded-r-sm'
    if (isEnd) return 'rounded-r-full rounded-l-sm'
    return 'rounded-none'
  }
  if (isStart && isEnd) return 'rounded-full'
  if (isStart) return 'rounded-t-full rounded-b-sm'
  if (isEnd) return 'rounded-b-full rounded-t-sm'
  return 'rounded-none'
}

export default function BattleshipGame() {
  const { language } = useI18n()
  const locale: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const copy = COPY[locale]

  const [state, setState] = useState<BattleshipState>(() =>
    createInitialState({ difficulty: 'normal', autoPlacePlayer: true }),
  )
  const [scores, setScores] = useState<ScoreBoard>(() => createEmptyScores())
  const [selectedShip, setSelectedShip] = useState<ShipId>('carrier')
  const [orientation, setOrientation] = useState<Orientation>('horizontal')
  const [hoverCoord, setHoverCoord] = useState<Coord | null>(null)
  const aiTimerRef = useRef<number | null>(null)

  const clearAiTimer = useCallback(() => {
    if (aiTimerRef.current !== null) {
      window.clearTimeout(aiTimerRef.current)
      aiTimerRef.current = null
    }
  }, [])

  useEffect(() => clearAiTimer, [clearAiTimer])

  // Keyboard shortcut: R to rotate orientation during setup
  useEffect(() => {
    if (state.phase !== 'setup') return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault()
        setOrientation((prev) => (prev === 'horizontal' ? 'vertical' : 'horizontal'))
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [state.phase])

  // Trigger AI turn when it is the enemy's turn
  useEffect(() => {
    if (state.phase !== 'playing' || state.currentTurn !== 'enemy') {
      clearAiTimer()
      return
    }
    clearAiTimer()
    aiTimerRef.current = window.setTimeout(() => {
      setState((prev) => {
        if (prev.phase !== 'playing' || prev.currentTurn !== 'enemy') return prev
        const res = playAiTurn(prev)
        if (!res.valid) return prev
        if (res.gameOver && res.winner) {
          setScores((sc) => applyScore(sc, res.winner!))
        }
        return res.state
      })
    }, 380)
    return clearAiTimer
  }, [state.phase, state.currentTurn, state.turnCount, clearAiTimer])

  const previewCells = useMemo(() => {
    if (state.phase !== 'setup' || !hoverCoord) return new Map<number, boolean>()
    const spec = getShipSpec(selectedShip)
    if (!spec) return new Map<number, boolean>()
    const cells = getShipCells(hoverCoord.row, hoverCoord.col, spec.length, orientation)
    const valid = canPlaceShip(
      state.playerBoard,
      selectedShip,
      hoverCoord.row,
      hoverCoord.col,
      orientation,
      true,
    )
    const map = new Map<number, boolean>()
    if (cells) {
      for (const c of cells) {
        map.set(coordToIndex(c), valid)
      }
    } else {
      // Show invalid preview for cells that still fall inside the board
      const dr = orientation === 'vertical' ? 1 : 0
      const dc = orientation === 'horizontal' ? 1 : 0
      for (let i = 0; i < spec.length; i++) {
        const r = hoverCoord.row + dr * i
        const c = hoverCoord.col + dc * i
        if (r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE) {
          map.set(coordToIndex({ row: r, col: c }), false)
        }
      }
    }
    return map
  }, [state.phase, state.playerBoard, hoverCoord, selectedShip, orientation])

  const fleetComplete = isFleetComplete(state.playerBoard)
  const playerAlive = getRemainingShipsCount(state.playerBoard)
  const enemyAlive = getRemainingShipsCount(state.enemyBoard)
  const enemySunk = getSunkShipsCount(state.enemyBoard)
  const accuracy = computeAccuracy(state.playerShots, state.playerHits)

  const handleRestart = useCallback(() => {
    clearAiTimer()
    setHoverCoord(null)
    setState((prev) =>
      createInitialState({ difficulty: prev.difficulty, autoPlacePlayer: true }),
    )
  }, [clearAiTimer])

  const handleDifficultyChange = useCallback((diff: AiDifficulty) => {
    setState((prev) => setDifficulty(prev, diff))
  }, [])

  const handleRandomize = useCallback(() => {
    setState((prev) => randomizePlayerFleet(prev))
  }, [])

  const handleClear = useCallback(() => {
    setState((prev) => clearPlayerFleet(prev))
    setSelectedShip('carrier')
  }, [])

  const handleStartBattle = useCallback(() => {
    setHoverCoord(null)
    setState((prev) => {
      const res = startBattle(prev)
      return res.valid ? res.state : prev
    })
  }, [])

  const handlePlayerCellClick = useCallback(
    (row: number, col: number) => {
      if (state.phase !== 'setup') return
      const res = placePlayerShip(state, selectedShip, row, col, orientation)
      if (res.valid) {
        setState(res.state)
        // Auto-select next unplaced ship for smooth manual placement flow
        const nextUnplaced = FLEET_SPEC.find((s) => !getShipById(res.state.playerBoard, s.id))
        if (nextUnplaced) {
          setSelectedShip(nextUnplaced.id)
        }
        return
      }
      // If clicking directly on an existing different ship, select it for easy relocation
      const occupant = state.playerBoard.shipMap[coordToIndex({ row, col })]
      if (occupant && occupant !== selectedShip) {
        setSelectedShip(occupant)
        const existing = getShipById(state.playerBoard, occupant)
        if (existing) setOrientation(existing.orientation)
      }
    },
    [state, selectedShip, orientation],
  )

  const handleEnemyCellClick = useCallback(
    (row: number, col: number) => {
      if (state.phase !== 'playing' || state.currentTurn !== 'player') return
      const res = firePlayerShot(state, { row, col })
      if (!res.valid) return
      setState(res.state)
      if (res.gameOver && res.winner) {
        setScores((sc) => applyScore(sc, res.winner!))
      }
    },
    [state],
  )

  const formatShotResult = useCallback(
    (record: ShotRecord | null) => {
      if (!record) return copy.noneLabel
      const coord = formatCoord(record.coord)
      if (record.result === 'miss') return `${coord} · ${copy.resultMiss}`
      if (record.result === 'hit') return `${coord} · ${copy.resultHit}`
      const name = record.shipId ? copy.shipNames[record.shipId] : ''
      return `${coord} · ${copy.resultSunk(name)}`
    },
    [copy],
  )

  const recentShots = useMemo(() => state.history.slice(-12).reverse(), [state.history])

  const statusBanner = useMemo(() => {
    if (state.phase === 'setup') {
      return {
        text: copy.phaseSetup,
        cls: 'bg-sky-50 border-sky-200 text-sky-900 dark:bg-sky-950/40 dark:border-sky-800 dark:text-sky-100',
        icon: <Anchor className="w-5 h-5 shrink-0 text-sky-600 dark:text-sky-400" />,
      }
    }
    if (state.phase === 'won') {
      return {
        text: copy.phaseWon,
        cls: 'bg-emerald-50 border-emerald-300 text-emerald-900 dark:bg-emerald-950/50 dark:border-emerald-700 dark:text-emerald-100',
        icon: <Trophy className="w-5 h-5 shrink-0 text-emerald-600 dark:text-emerald-400" />,
      }
    }
    if (state.phase === 'lost') {
      return {
        text: copy.phaseLost,
        cls: 'bg-rose-50 border-rose-300 text-rose-900 dark:bg-rose-950/50 dark:border-rose-700 dark:text-rose-100',
        icon: <XCircle className="w-5 h-5 shrink-0 text-rose-600 dark:text-rose-400" />,
      }
    }
    if (state.currentTurn === 'player') {
      return {
        text: copy.phasePlayingPlayer,
        cls: 'bg-brand-50 border-brand-200 text-brand-900 dark:bg-brand-950/40 dark:border-brand-700 dark:text-brand-100',
        icon: <Crosshair className="w-5 h-5 shrink-0 text-brand-600 dark:text-brand-400" />,
      }
    }
    return {
      text: copy.phasePlayingEnemy,
      cls: 'bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-100',
      icon: <Cpu className="w-5 h-5 shrink-0 text-amber-600 dark:text-amber-400 animate-pulse" />,
    }
  }, [state.phase, state.currentTurn, copy])

  const renderBoard = (kind: 'player' | 'enemy') => {
    const board = kind === 'player' ? state.playerBoard : state.enemyBoard
    const isEnemy = kind === 'enemy'
    const isInteractive = isEnemy
      ? state.phase === 'playing' && state.currentTurn === 'player'
      : state.phase === 'setup'
    const revealShips = !isEnemy || state.phase === 'lost' || state.phase === 'won'
    const boardTitle = isEnemy ? copy.enemyBoardTitle : copy.playerBoardTitle
    const boardAria = isEnemy ? copy.enemyBoardAria : copy.playerBoardAria
    const lastShot = isEnemy ? state.lastPlayerShot : state.lastEnemyShot

    return (
      <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3 sm:p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            {isEnemy ? (
              <Crosshair className="w-4 h-4 text-rose-500" />
            ) : (
              <Anchor className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            )}
            <h2 className="font-semibold text-sm sm:text-base">{boardTitle}</h2>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-medium">
              {copy.shipsRemaining(isEnemy ? enemyAlive : playerAlive, FLEET_SPEC.length)}
            </span>
            {isEnemy && (
              <span className="px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300 font-medium">
                {copy.shipsSunk(enemySunk)}
              </span>
            )}
          </div>
        </div>

        {/* 10x10 Grid */}
        <div
          className="select-none max-w-[440px] mx-auto"
          onMouseLeave={!isEnemy ? () => setHoverCoord(null) : undefined}
        >
          {/* Column headers */}
          <div className="grid grid-cols-[1.5rem_repeat(10,minmax(0,1fr))] gap-[2px] mb-[2px]">
            <div />
            {COLUMN_LABELS.map((colLabel) => (
              <div
                key={colLabel}
                className="text-center text-[11px] font-mono font-medium text-gray-500 dark:text-gray-400 leading-5"
              >
                {colLabel}
              </div>
            ))}
          </div>

          <div role="grid" aria-label={boardAria} className="flex flex-col gap-[2px]">
            {Array.from({ length: BOARD_SIZE }, (_, row) => (
              <div
                key={row}
                role="row"
                className="grid grid-cols-[1.5rem_repeat(10,minmax(0,1fr))] gap-[2px]"
              >
                <div className="flex items-center justify-center text-[11px] font-mono font-medium text-gray-500 dark:text-gray-400">
                  {row + 1}
                </div>
                {Array.from({ length: BOARD_SIZE }, (_, col) => {
                  const idx = coordToIndex({ row, col })
                  const shot = board.shots[idx]
                  const shipId = board.shipMap[idx]
                  const hasShip = shipId !== null && revealShips
                  const isPreview = !isEnemy && previewCells.has(idx)
                  const previewValid = isPreview ? previewCells.get(idx) === true : false
                  const isLastShot =
                    lastShot !== null &&
                    lastShot.coord.row === row &&
                    lastShot.coord.col === col
                  const isSelectedShipCell =
                    !isEnemy && state.phase === 'setup' && shipId !== null && shipId === selectedShip
                  const hullClass = hasShip ? getRoundedHullClass(board, row, col) : ''

                  let statusText = copy.statusUnknown
                  if (shot === 'sunk') statusText = copy.statusSunk
                  else if (shot === 'hit') statusText = copy.statusHit
                  else if (shot === 'miss') statusText = copy.statusMiss
                  else if (hasShip) statusText = copy.statusShip

                  const cellBg =
                    shot === 'sunk'
                      ? 'bg-rose-900/90 dark:bg-rose-950'
                      : shot === 'hit'
                        ? 'bg-orange-500/20 dark:bg-orange-900/40'
                        : shot === 'miss'
                          ? 'bg-sky-200/60 dark:bg-slate-800/80'
                          : isEnemy
                            ? 'bg-sky-100/80 dark:bg-slate-800/70 hover:bg-sky-200/90 dark:hover:bg-slate-700/90'
                            : 'bg-sky-100/80 dark:bg-slate-800/70'

                  const disabled = isEnemy
                    ? !isInteractive || shot !== 'unknown'
                    : !isInteractive

                  return (
                    <button
                      key={col}
                      type="button"
                      role="gridcell"
                      disabled={disabled}
                      onClick={() =>
                        isEnemy
                          ? handleEnemyCellClick(row, col)
                          : handlePlayerCellClick(row, col)
                      }
                      onMouseEnter={
                        !isEnemy && state.phase === 'setup'
                          ? () => setHoverCoord({ row, col })
                          : undefined
                      }
                      aria-label={copy.cellAria(boardTitle, formatCoord({ row, col }), statusText)}
                      className={[
                        'relative aspect-square w-full flex items-center justify-center rounded-[4px] border transition-colors',
                        isLastShot
                          ? 'border-yellow-400 dark:border-yellow-300 ring-2 ring-yellow-400/70 z-10'
                          : 'border-sky-200/90 dark:border-slate-700/80',
                        cellBg,
                        isEnemy && isInteractive && shot === 'unknown'
                          ? 'cursor-crosshair'
                          : !isEnemy && isInteractive
                            ? 'cursor-pointer'
                            : 'cursor-default',
                        'focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
                      ].join(' ')}
                    >
                      {/* Ship Hull Segment */}
                      {hasShip && (
                        <span
                          className={[
                            'absolute inset-[3px] transition-colors',
                            hullClass,
                            shot === 'sunk'
                              ? 'bg-rose-700 dark:bg-rose-800 border border-rose-400/70'
                              : isSelectedShipCell
                                ? 'bg-indigo-600/85 dark:bg-indigo-500/85 ring-1 ring-indigo-300'
                                : isEnemy
                                  ? 'bg-slate-500/65 dark:bg-slate-400/45 border border-dashed border-slate-600/60 dark:border-slate-300/60'
                                  : 'bg-slate-600 dark:bg-slate-500 border border-slate-700/60 dark:border-slate-300/40',
                          ].join(' ')}
                        />
                      )}

                      {/* Placement Hover Preview */}
                      {isPreview && (
                        <span
                          className={[
                            'absolute inset-[2px] rounded-[4px] border-2 pointer-events-none z-10',
                            previewValid
                              ? 'bg-emerald-400/40 border-emerald-500'
                              : 'bg-rose-500/40 border-rose-500',
                          ].join(' ')}
                        />
                      )}

                      {/* Shot Markers */}
                      {shot === 'miss' && (
                        <span className="relative z-20 w-2.5 h-2.5 rounded-full bg-slate-400/90 dark:bg-slate-400 border border-white/80 dark:border-slate-900" />
                      )}
                      {shot === 'hit' && (
                        <Flame className="relative z-20 w-3.5 h-3.5 sm:w-4 sm:h-4 text-orange-500 fill-amber-400 drop-shadow-sm" />
                      )}
                      {shot === 'sunk' && (
                        <XCircle className="relative z-20 w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-100" />
                      )}
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Fleet Status Pills */}
        <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-800 flex flex-wrap gap-1.5">
          {FLEET_SPEC.map((spec) => {
            const placed = getShipById(board, spec.id)
            const sunk = placed?.sunk === true
            return (
              <span
                key={spec.id}
                className={[
                  'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium border',
                  sunk
                    ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 line-through'
                    : placed
                      ? 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      : 'bg-gray-50 dark:bg-gray-800/40 border-dashed border-gray-300 dark:border-gray-700 text-gray-400',
                ].join(' ')}
              >
                <span>{copy.shipNames[spec.id]}</span>
                <span className="inline-flex gap-[2px]">
                  {Array.from({ length: spec.length }, (_, i) => (
                    <span
                      key={i}
                      className={[
                        'w-1.5 h-1.5 rounded-[1px]',
                        sunk
                          ? 'bg-rose-500'
                          : placed && !isEnemy && i < placed.hits
                            ? 'bg-orange-500'
                            : placed
                              ? 'bg-slate-500 dark:bg-slate-400'
                              : 'bg-gray-300 dark:bg-gray-600',
                      ].join(' ')}
                    />
                  ))}
                </span>
              </span>
            )
          })}
        </div>

        {isEnemy && state.phase === 'lost' && (
          <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">{copy.revealTip}</p>
        )}
      </div>
    )
  }

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Privacy Notice */}
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/25 px-4 py-3 flex items-start gap-2.5 text-sm">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          <div className="text-emerald-900 dark:text-emerald-100">
            <span className="font-semibold mr-2">{copy.privacyBadge}</span>
            <span className="text-emerald-800/90 dark:text-emerald-200/90">{copy.privacyNote}</span>
          </div>
        </div>

        {/* Top Controls + Session Score */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-3">
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {copy.difficultyLabel}
              </span>
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 p-0.5 bg-gray-50 dark:bg-gray-800">
                {(['easy', 'normal'] as const).map((diff) => {
                  const active = state.difficulty === diff
                  return (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => handleDifficultyChange(diff)}
                      className={[
                        'px-2.5 py-1 rounded-md text-xs font-medium transition-colors',
                        active
                          ? 'bg-white dark:bg-gray-900 text-brand-700 dark:text-brand-300 shadow-sm'
                          : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200',
                      ].join(' ')}
                    >
                      {diff === 'easy' ? copy.difficultyEasy : copy.difficultyNormal}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {state.phase === 'setup' && (
                <>
                  <button
                    type="button"
                    onClick={handleRandomize}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-xs font-medium transition-colors"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    {copy.randomizeBtn}
                  </button>
                  <button
                    type="button"
                    onClick={handleClear}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-xs font-medium transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {copy.clearBtn}
                  </button>
                  <button
                    type="button"
                    disabled={!fleetComplete}
                    onClick={handleStartBattle}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 disabled:bg-gray-300 dark:disabled:bg-gray-700 disabled:cursor-not-allowed text-white text-xs font-semibold transition-colors shadow-sm"
                  >
                    <Play className="w-3.5 h-3.5" />
                    {copy.startBattleBtn}
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={handleRestart}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-xs font-medium transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {state.phase === 'won' || state.phase === 'lost'
                  ? copy.playAgainBtn
                  : copy.restartBtn}
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-4 py-3 flex items-center gap-4">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {copy.scoreTitle}
            </span>
            <div className="flex items-center gap-3 text-sm font-semibold tabular-nums">
              <span className="text-emerald-600 dark:text-emerald-400">
                {copy.winsLabel} {scores.wins}
              </span>
              <span className="text-gray-300 dark:text-gray-700">|</span>
              <span className="text-rose-600 dark:text-rose-400">
                {copy.lossesLabel} {scores.losses}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setScores(createEmptyScores())}
              className="text-xs text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 underline underline-offset-2"
            >
              {copy.scoreResetBtn}
            </button>
          </div>
        </div>

        {/* Status Banner */}
        <div
          className={[
            'rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm font-medium',
            statusBanner.cls,
          ].join(' ')}
        >
          <div className="flex items-center gap-2.5">
            {statusBanner.icon}
            <span>{statusBanner.text}</span>
          </div>
          {state.phase === 'setup' ? (
            <span className="text-xs opacity-85">
              {copy.fleetReadyHint(state.playerBoard.ships.length, FLEET_SPEC.length)}
            </span>
          ) : (
            <span className="text-xs font-mono opacity-90">
              {copy.lastShotLabel}: {copy.shooterYou} {formatShotResult(state.lastPlayerShot)}
              {state.lastEnemyShot ? ` · ${copy.shooterEnemy} ${formatShotResult(state.lastEnemyShot)}` : ''}
            </span>
          )}
        </div>

        {/* Setup Ship Dock */}
        {state.phase === 'setup' && (
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs sm:text-sm text-gray-600 dark:text-gray-300 flex items-center gap-2">
                <Waves className="w-4 h-4 text-sky-500 shrink-0" />
                <span>{copy.shipDockTitle}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setOrientation((prev) => (prev === 'horizontal' ? 'vertical' : 'horizontal'))
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 text-sky-800 dark:text-sky-200 text-xs font-medium hover:bg-sky-100 dark:hover:bg-sky-900/50 transition-colors"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  {copy.orientationLabel}:{' '}
                  {orientation === 'horizontal'
                    ? copy.orientationHorizontal
                    : copy.orientationVertical}
                </button>
                <span className="hidden sm:inline text-[11px] text-gray-400">
                  {copy.rotateShortcutHint}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {FLEET_SPEC.map((spec) => {
                const placed = Boolean(getShipById(state.playerBoard, spec.id))
                const selected = selectedShip === spec.id
                return (
                  <button
                    key={spec.id}
                    type="button"
                    onClick={() => setSelectedShip(spec.id)}
                    className={[
                      'rounded-lg border p-2.5 text-left transition-all flex flex-col gap-1.5',
                      selected
                        ? 'border-indigo-500 bg-indigo-50/80 dark:bg-indigo-950/40 ring-2 ring-indigo-400/40'
                        : 'border-gray-200 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-800/50 hover:border-gray-300 dark:hover:border-gray-600',
                    ].join(' ')}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold text-gray-800 dark:text-gray-100 truncate">
                        {copy.shipNames[spec.id]}
                      </span>
                      <span className="text-[10px] text-gray-500 dark:text-gray-400 shrink-0">
                        {copy.shipLengthTag(spec.length)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex gap-1">
                        {Array.from({ length: spec.length }, (_, i) => (
                          <span
                            key={i}
                            className={[
                              'w-3 h-2.5 rounded-[2px]',
                              selected
                                ? 'bg-indigo-500'
                                : placed
                                  ? 'bg-slate-500 dark:bg-slate-400'
                                  : 'bg-gray-300 dark:bg-gray-600',
                            ].join(' ')}
                          />
                        ))}
                      </div>
                      {placed && (
                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                          {copy.shipPlacedTag}
                        </span>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">{copy.setupTip}</p>
          </div>
        )}

        {/* Dual 10x10 Boards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {renderBoard('player')}
          {renderBoard('enemy')}
        </div>

        {/* Legend + Stats + Recent Shot Log */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
                <div className="text-xs text-gray-500 dark:text-gray-400">{copy.turnsLabel}</div>
                <div className="text-xl font-bold tabular-nums mt-0.5">{state.turnCount}</div>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
                <div className="text-xs text-gray-500 dark:text-gray-400">{copy.playerShotsLabel}</div>
                <div className="text-xl font-bold tabular-nums mt-0.5">{state.playerShots}</div>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
                <div className="text-xs text-gray-500 dark:text-gray-400">{copy.hitsLabel}</div>
                <div className="text-xl font-bold tabular-nums mt-0.5">
                  {state.playerHits}
                  <span className="text-xs font-normal text-gray-400 ml-1">/{TOTAL_SHIP_CELLS}</span>
                </div>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3">
                <div className="text-xs text-gray-500 dark:text-gray-400">{copy.accuracyLabel}</div>
                <div className="text-xl font-bold tabular-nums mt-0.5">{accuracy}%</div>
              </div>
            </div>

            <div className="pt-2 border-t border-gray-100 dark:border-gray-800 flex flex-wrap gap-3 text-xs text-gray-600 dark:text-gray-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded bg-slate-600 dark:bg-slate-500 inline-block" />
                {copy.legendShip}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-orange-500 fill-amber-400" />
                {copy.legendHit}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-400 inline-block" />
                {copy.legendMiss}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded bg-rose-800 inline-block" />
                {copy.legendSunk}
              </span>
            </div>
          </div>

          <div className="lg:col-span-2 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 flex flex-col gap-2">
            <h3 className="text-sm font-semibold">{copy.shotLogTitle}</h3>
            {recentShots.length === 0 ? (
              <p className="text-xs text-gray-500 dark:text-gray-400 py-4">{copy.noShotsYet}</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {recentShots.map((rec) => {
                  const badgeCls =
                    rec.result === 'sunk'
                      ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                      : rec.result === 'hit'
                        ? 'border-orange-200 dark:border-orange-800 bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/40 text-gray-600 dark:text-gray-300'
                  return (
                    <div
                      key={`${rec.turn}-${rec.shooter}`}
                      className={[
                        'rounded-lg border px-2.5 py-1.5 text-xs flex items-center justify-between gap-2',
                        badgeCls,
                      ].join(' ')}
                    >
                      <span className="font-mono text-[11px] opacity-75">#{rec.turn}</span>
                      <span className="font-medium truncate">
                        {rec.shooter === 'player' ? copy.shooterYou : copy.shooterEnemy} ·{' '}
                        {formatShotResult(rec)}
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* How to Play */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 sm:p-5">
          <div className="flex items-center gap-2 mb-2.5">
            <Info className="w-4 h-4 text-brand-600 dark:text-brand-400" />
            <h3 className="text-sm font-semibold">{copy.howToTitle}</h3>
          </div>
          <ul className="space-y-1.5 text-xs sm:text-sm text-gray-600 dark:text-gray-300 list-disc list-inside leading-relaxed">
            {copy.howToItems.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </ToolPage>
  )
}
