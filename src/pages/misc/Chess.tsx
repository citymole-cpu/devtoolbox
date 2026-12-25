import { useState, useEffect, useCallback, useMemo } from 'react'
import {
  RotateCcw,
  ShieldCheck,
  Users,
  Cpu,
  Trophy,
  Handshake,
  Info,
  Trash2,
  Undo2,
  Eye,
  EyeOff,
  AlertTriangle,
  FlipVertical2,
  X,
} from 'lucide-react'
import { ToolPage } from '../../components/ToolPage'
import { useI18n } from '../../components/I18nProvider'
import {
  FILES,
  PROMOTION_PIECES,
  RANKS,
  applyMove,
  applyScore,
  canUndo,
  chooseAiMove,
  coordToIndex,
  coordsEqual,
  createEmptyScores,
  createInitialState,
  formatCoord,
  getLegalMovesFrom,
  getMaterialAdvantage,
  getMoveHistoryRecords,
  isAiTurn,
  isLightSquare,
  sortCapturedPieces,
  undoMove,
  type AiDifficulty,
  type Color,
  type Coord,
  type GameMode,
  type GameState,
  type LegalMove,
  type Piece,
  type PieceType,
  type PromotionPiece,
  type ScoreBoard,
  type SupportedLocale,
} from '../../lib/chess'

interface ChessCopy {
  privacyBadge: string
  privacyNote: string
  modeLabel: string
  modePvp: string
  modeAi: string
  difficultyLabel: string
  diffEasy: string
  diffNormal: string
  humanSideLabel: string
  sideWhite: string
  sideBlack: string
  whiteFirstHint: string
  scoreTitle: string
  scoreResetBtn: string
  drawLabel: string
  playerWhite: string
  playerBlack: string
  colorWhite: string
  colorBlack: string
  youLabel: string
  aiLabel: string
  statusTurn: (label: string, colorName: string) => string
  statusAiThinking: (colorName: string) => string
  statusCheck: (colorName: string) => string
  statusCheckmate: (label: string, colorName: string) => string
  statusStalemate: string
  statusDrawFifty: string
  statusDrawRepetition: string
  statusDrawInsufficient: string
  selectPieceHint: string
  hintsOn: string
  hintsOff: string
  flipBoardBtn: string
  undoBtn: string
  restartBtn: string
  playAgainBtn: string
  movesCount: (n: number) => string
  lastMoveLabel: string
  noneLabel: string
  halfMoveLabel: (n: number) => string
  capturedTitle: string
  capturedByWhite: string
  capturedByBlack: string
  capturedEmpty: string
  moveHistoryTitle: string
  noMovesYet: string
  promotionTitle: string
  promotionCancel: string
  pieceNames: Record<PieceType, string>
  boardAria: string
  cellAriaEmpty: (coord: string) => string
  cellAriaPiece: (coord: string, colorName: string, pieceName: string) => string
  cellAriaLegalMove: (coord: string, isCapture: boolean) => string
  howToTitle: string
  howToItems: string[]
}

const COPY: Record<SupportedLocale, ChessCopy> = {
  'zh-CN': {
    privacyBadge: '纯本地运行 · 零上传零持久化',
    privacyNote:
      '棋局规则判定（王车易位、吃过路兵、兵升变、将军/将死/逼和/三次重复/50 回合和棋）与 AI 搜索均完全在浏览器本地计算，零网络请求；战绩与走法记录仅保留在当前页面内存中，不写入 localStorage，刷新即重置。',
    modeLabel: '对战模式',
    modePvp: '双人对弈',
    modeAi: '对阵电脑',
    difficultyLabel: 'AI 难度',
    diffEasy: '简单（1 层）',
    diffNormal: '标准（2 层）',
    humanSideLabel: '你的棋子',
    sideWhite: '执白（先手）',
    sideBlack: '执黑（后手）',
    whiteFirstHint: '白方先手（第 1 行），黑方后手（第 8 行）',
    scoreTitle: '本页战绩统计',
    scoreResetBtn: '清零战绩',
    drawLabel: '和棋',
    playerWhite: '白方',
    playerBlack: '黑方',
    colorWhite: '白棋',
    colorBlack: '黑棋',
    youLabel: '你',
    aiLabel: '电脑',
    statusTurn: (label, colorName) => `轮到 ${label}（${colorName}）走棋`,
    statusAiThinking: (colorName) => `电脑（${colorName}）正在思考...`,
    statusCheck: (colorName) => `${colorName}被将军！`,
    statusCheckmate: (label, colorName) => `将死！${label}（${colorName}）获胜`,
    statusStalemate: '逼和！无合法走法且未被将军',
    statusDrawFifty: '和棋：已达 50 回合无吃子无兵移动规则',
    statusDrawRepetition: '和棋：同一局面三次重复',
    statusDrawInsufficient: '和棋：双方子力不足以将死',
    selectPieceHint: '点击己方棋子查看合法落点，再次点击目标格完成走棋。',
    hintsOn: '提示已开',
    hintsOff: '提示已关',
    flipBoardBtn: '翻转棋盘',
    undoBtn: '悔棋',
    restartBtn: '重新开始',
    playAgainBtn: '再来一局',
    movesCount: (n) => `第 ${n} 回合`,
    lastMoveLabel: '上一步',
    noneLabel: '无',
    halfMoveLabel: (n) => `无吃子/动兵半步：${n}/100`,
    capturedTitle: '吃子记录',
    capturedByWhite: '白方已吃',
    capturedByBlack: '黑方已吃',
    capturedEmpty: '暂无',
    moveHistoryTitle: '走法记录（SAN）',
    noMovesYet: '尚未落子',
    promotionTitle: '选择兵升变的棋子',
    promotionCancel: '取消',
    pieceNames: {
      king: '王',
      queen: '后',
      rook: '车',
      bishop: '象',
      knight: '马',
      pawn: '兵',
    },
    boardAria: '8×8 国际象棋棋盘',
    cellAriaEmpty: (coord) => `${coord} 空格`,
    cellAriaPiece: (coord, colorName, pieceName) => `${coord} ${colorName}${pieceName}`,
    cellAriaLegalMove: (coord, isCapture) => (isCapture ? `${coord} 可吃子` : `${coord} 可走`),
    howToTitle: '规则与操作说明',
    howToItems: [
      '白方先行，六种棋子按国际象棋标准规则移动；不能走出让自己被将军的着法（含绝对牵制）。',
      '支持王车易位（O-O / O-O-O）：王与车均未移动、中间无子、王当前不在将军中，且王经过与落下的格子均不受攻击。',
      '支持吃过路兵：对方兵首次前进两格停在己方兵旁时，己方兵可在紧接着的一步斜吃过路兵。',
      '兵到达底线时弹出升变选择，可升变为后、车、象或马。',
      '对阵电脑支持简单（1 层评分）与标准（2 层 Alpha-Beta 搜索 + 位置分）两档；悔棋在 AI 模式下一次退回你的上一回合。',
    ],
  },
  'en-US': {
    privacyBadge: '100% Local · No Upload or Persistence',
    privacyNote:
      'All chess rules (castling, en passant, promotion, check/checkmate/stalemate, threefold repetition, 50-move rule) and the AI run locally in your browser with zero network requests. Scores and move logs stay strictly in page memory and reset on refresh.',
    modeLabel: 'Mode',
    modePvp: '2 Players',
    modeAi: 'vs AI',
    difficultyLabel: 'AI Level',
    diffEasy: 'Easy (1-ply)',
    diffNormal: 'Normal (2-ply)',
    humanSideLabel: 'Your Color',
    sideWhite: 'White (First)',
    sideBlack: 'Black (Second)',
    whiteFirstHint: 'White moves first (Rank 1), Black responds (Rank 8)',
    scoreTitle: 'Session Score',
    scoreResetBtn: 'Reset Score',
    drawLabel: 'Draws',
    playerWhite: 'White',
    playerBlack: 'Black',
    colorWhite: 'White',
    colorBlack: 'Black',
    youLabel: 'You',
    aiLabel: 'AI',
    statusTurn: (label, colorName) => `${label} (${colorName}) to move`,
    statusAiThinking: (colorName) => `AI (${colorName}) is thinking...`,
    statusCheck: (colorName) => `${colorName} is in check!`,
    statusCheckmate: (label, colorName) => `Checkmate! ${label} (${colorName}) wins`,
    statusStalemate: 'Stalemate! No legal moves and not in check',
    statusDrawFifty: 'Draw by 50-move rule',
    statusDrawRepetition: 'Draw by threefold repetition',
    statusDrawInsufficient: 'Draw by insufficient material',
    selectPieceHint: 'Select a piece to highlight legal moves, then click a target square.',
    hintsOn: 'Hints On',
    hintsOff: 'Hints Off',
    flipBoardBtn: 'Flip Board',
    undoBtn: 'Undo',
    restartBtn: 'Restart',
    playAgainBtn: 'Play Again',
    movesCount: (n) => `Move ${n}`,
    lastMoveLabel: 'Last move',
    noneLabel: 'None',
    halfMoveLabel: (n) => `Half-move clock: ${n}/100`,
    capturedTitle: 'Captured Pieces',
    capturedByWhite: 'Captured by White',
    capturedByBlack: 'Captured by Black',
    capturedEmpty: 'None yet',
    moveHistoryTitle: 'Move History (SAN)',
    noMovesYet: 'No moves yet',
    promotionTitle: 'Promote pawn to',
    promotionCancel: 'Cancel',
    pieceNames: {
      king: 'King',
      queen: 'Queen',
      rook: 'Rook',
      bishop: 'Bishop',
      knight: 'Knight',
      pawn: 'Pawn',
    },
    boardAria: '8×8 Chessboard',
    cellAriaEmpty: (coord) => `${coord} empty`,
    cellAriaPiece: (coord, colorName, pieceName) => `${coord} ${colorName} ${pieceName}`,
    cellAriaLegalMove: (coord, isCapture) => (isCapture ? `${coord} capture` : `${coord} legal move`),
    howToTitle: 'Rules & Tips',
    howToItems: [
      'White moves first. All six piece types follow standard FIDE rules; moves that leave your king in check are illegal.',
      'Castling (O-O / O-O-O) is allowed when neither king nor rook has moved, squares between are empty, and the king is not in or passing through check.',
      'En passant capture is supported immediately after an enemy pawn advances two squares beside yours.',
      'Reaching the far rank with a pawn opens the promotion picker (Queen, Rook, Bishop, or Knight).',
      'AI offers Easy (1-ply evaluation) and Normal (2-ply Alpha-Beta with piece-square tables). Undo in AI mode rewinds to your previous turn.',
    ],
  },
  'ja-JP': {
    privacyBadge: '完全ローカル動作・送信／保存なし',
    privacyNote:
      'キャスリング、アンパッサン、プロモーション、チェック／チェックメイト／ステイルメイト、三回同形、50 手ルールおよび AI 探索はすべてブラウザ内で動作します。通信は一切なく、戦績・棋譜はページ内メモリのみで管理され、更新でリセットされます。',
    modeLabel: '対戦モード',
    modePvp: '2 人対戦',
    modeAi: 'CPU 対戦',
    difficultyLabel: 'AI 強さ',
    diffEasy: 'かんたん（1 手）',
    diffNormal: 'ふつう（2 手）',
    humanSideLabel: 'あなたの手番',
    sideWhite: '白（先手）',
    sideBlack: '黒（後手）',
    whiteFirstHint: '白が先手（1 段目）、黒が後手（8 段目）',
    scoreTitle: 'このページの戦績',
    scoreResetBtn: '戦績リセット',
    drawLabel: '引き分け',
    playerWhite: '白',
    playerBlack: '黒',
    colorWhite: '白',
    colorBlack: '黒',
    youLabel: 'あなた',
    aiLabel: 'CPU',
    statusTurn: (label, colorName) => `${label}（${colorName}）の手番です`,
    statusAiThinking: (colorName) => `CPU（${colorName}）が思考中...`,
    statusCheck: (colorName) => `${colorName}に王手！`,
    statusCheckmate: (label, colorName) => `チェックメイト！${label}（${colorName}）の勝ち`,
    statusStalemate: 'ステイルメイト（引き分け）',
    statusDrawFifty: '引き分け：50 手ルール',
    statusDrawRepetition: '引き分け：三回同形（千日手）',
    statusDrawInsufficient: '引き分け：戦力不足',
    selectPieceHint: '自分の駒をクリックして合法手を表示し、移動先をクリックしてください。',
    hintsOn: 'ヒント表示',
    hintsOff: 'ヒント非表示',
    flipBoardBtn: '盤面反転',
    undoBtn: '待った',
    restartBtn: 'やり直す',
    playAgainBtn: 'もう一局',
    movesCount: (n) => `${n} 手目`,
    lastMoveLabel: '直前の手',
    noneLabel: 'なし',
    halfMoveLabel: (n) => `50 手カウント：${n}/100`,
    capturedTitle: '取った駒',
    capturedByWhite: '白が取った駒',
    capturedByBlack: '黒が取った駒',
    capturedEmpty: 'なし',
    moveHistoryTitle: '棋譜（SAN）',
    noMovesYet: 'まだ着手はありません',
    promotionTitle: 'プロモーション（昇格）の駒を選択',
    promotionCancel: 'キャンセル',
    pieceNames: {
      king: 'キング',
      queen: 'クイーン',
      rook: 'ルーク',
      bishop: 'ビショップ',
      knight: 'ナイト',
      pawn: 'ポーン',
    },
    boardAria: '8×8 チェス盤',
    cellAriaEmpty: (coord) => `${coord} 空きマス`,
    cellAriaPiece: (coord, colorName, pieceName) => `${coord} ${colorName}の${pieceName}`,
    cellAriaLegalMove: (coord, isCapture) => (isCapture ? `${coord} 取れるマス` : `${coord} 移動可能`),
    howToTitle: 'ルールと操作',
    howToItems: [
      '白が先手です。6 種類の駒は標準ルールで動き、自分のキングが王手になる手は指せません。',
      'キャスリング（O-O / O-O-O）：キングとルークが未移動で間が空いており、王手状態や通過マスへの攻撃がない場合に可能です。',
      'アンパッサン：相手のポーンが 2 マス進んで並んだ直後の 1 手のみ斜めに取れます。',
      'ポーンが最終段に達するとクイーン・ルーク・ビショップ・ナイトへの昇格選択が開きます。',
      'CPU 戦は「かんたん（1 手）」と「ふつう（2 手 Alpha-Beta 探索）」に対応。待ったは自分の直前の手番まで戻ります。',
    ],
  },
}

/**
 * Crisp inline Staunton-style SVG chess pieces (zero external images, identical across OS/fonts).
 */
function ChessPieceSvg({
  piece,
  className = 'w-full h-full',
}: {
  piece: Piece
  className?: string
}) {
  const isWhite = piece.color === 'white'
  const fill = isWhite ? '#f8fafc' : '#1e293b'
  const stroke = isWhite ? '#1e293b' : '#f1f5f9'
  const accent = isWhite ? '#cbd5e1' : '#334155'

  return (
    <svg
      viewBox="0 0 45 45"
      className={className}
      aria-hidden="true"
      style={{ filter: isWhite ? 'drop-shadow(0 1px 1px rgba(15,23,42,0.35))' : 'drop-shadow(0 1px 1px rgba(0,0,0,0.45))' }}
    >
      {piece.type === 'pawn' && (
        <path
          d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z"
          fill={fill}
          stroke={stroke}
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {piece.type === 'rook' && (
        <g fill={fill} stroke={stroke} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5" />
          <path d="M34 14l-3 3H14l-3-3" />
          <path d="M31 17v12.5H14V17" fill={fill} />
          <path d="M31 29.5l1.5 2.5h-20l1.5-2.5" />
          <path d="M11 14h23" fill="none" stroke={accent} strokeWidth="1.2" />
        </g>
      )}

      {piece.type === 'knight' && (
        <g fill={fill} stroke={stroke} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" />
          <path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3" />
          <circle cx="15" cy="14.5" r="1" fill={stroke} stroke="none" />
          <path d="M24.55 10.4l-.45 1.45.5.15c3.15 1 5.65 2.49 7.9 6.75S35.75 29.06 35.25 39l-.05.5h2.25l.05-.5c.5-10.06-.88-16.85-3.25-21.34-2.37-4.49-5.79-6.64-9.19-7.16l-.51-.1z" fill={accent} stroke="none" />
        </g>
      )}

      {piece.type === 'bishop' && (
        <g fill={fill} stroke={stroke} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z" />
          <path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z" />
          <circle cx="22.5" cy="8" r="2.5" />
          <path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" fill="none" stroke={stroke} strokeWidth="1.5" />
        </g>
      )}

      {piece.type === 'queen' && (
        <g fill={fill} stroke={stroke} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="6" cy="12" r="2" />
          <circle cx="14" cy="9" r="2" />
          <circle cx="22.5" cy="8" r="2" />
          <circle cx="31" cy="9" r="2" />
          <circle cx="39" cy="12" r="2" />
          <path d="M9 26c8.5-1.5 21-1.5 27 0l2-12-7 11V11l-5.5 13.5-3-15-3 15-5.5-14V25L7 14l2 12z" />
          <path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" />
          <path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" fill="none" stroke={isWhite ? '#1e293b' : '#cbd5e1'} strokeWidth="1.3" />
        </g>
      )}

      {piece.type === 'king' && (
        <g fill={fill} stroke={stroke} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22.5 11.63V6M20 8h5" fill="none" />
          <path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" />
          <path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" />
          <path d="M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0" fill="none" stroke={isWhite ? '#1e293b' : '#cbd5e1'} strokeWidth="1.2" />
        </g>
      )}
    </svg>
  )
}

export default function Chess() {
  const { language } = useI18n()
  const locale: SupportedLocale =
    language === 'en-US' || language === 'ja-JP' ? language : 'zh-CN'
  const copy = COPY[locale]

  const [game, setGame] = useState<GameState>(() =>
    createInitialState({ mode: 'ai', humanColor: 'white', aiDifficulty: 'normal' }),
  )
  const [scores, setScores] = useState<ScoreBoard>(() => createEmptyScores())
  const [selected, setSelected] = useState<Coord | null>(null)
  const [showHints, setShowHints] = useState(true)
  const [flipped, setFlipped] = useState(false)
  const [pendingPromo, setPendingPromo] = useState<{ from: Coord; to: Coord } | null>(null)

  const aiThinking = isAiTurn(game)

  const colorLabel = useCallback(
    (c: Color) => (c === 'white' ? copy.colorWhite : copy.colorBlack),
    [copy.colorWhite, copy.colorBlack],
  )

  const playerLabel = useCallback(
    (c: Color) => {
      if (game.mode === 'ai') {
        return c === game.humanColor ? copy.youLabel : copy.aiLabel
      }
      return c === 'white' ? copy.playerWhite : copy.playerBlack
    },
    [game.mode, game.humanColor, copy.youLabel, copy.aiLabel, copy.playerWhite, copy.playerBlack],
  )

  // Schedule AI move with slight natural delay
  useEffect(() => {
    if (!aiThinking) return
    const timer = window.setTimeout(() => {
      setGame((prev) => {
        if (!isAiTurn(prev)) return prev
        const chosen = chooseAiMove(prev)
        if (!chosen) return prev
        const res = applyMove(prev, chosen.from, chosen.to, chosen.promotion ?? undefined)
        if (!res.valid) return prev
        if (prev.status === 'playing' && res.state.status !== 'playing') {
          setScores((s) => applyScore(s, res.state))
        }
        return res.state
      })
      setSelected(null)
    }, 320)
    return () => window.clearTimeout(timer)
  }, [aiThinking, game.fullMoveNumber, game.currentPlayer])

  const selectedMoves = useMemo<LegalMove[]>(() => {
    if (!selected || game.status !== 'playing' || aiThinking) return []
    return getLegalMovesFrom(game, selected)
  }, [selected, game, aiThinking])

  const legalTargetMap = useMemo(() => {
    const map = new Map<string, LegalMove>()
    for (const m of selectedMoves) {
      map.set(`${m.to.row},${m.to.col}`, m)
    }
    return map
  }, [selectedMoves])

  const moveRecords = useMemo(() => getMoveHistoryRecords(game), [game])
  const movePairs = useMemo(() => {
    const pairs: { num: number; white?: string; black?: string }[] = []
    for (const rec of moveRecords) {
      if (rec.color === 'white') {
        pairs.push({ num: rec.moveNumber, white: rec.notation })
      } else {
        const last = pairs[pairs.length - 1]
        if (last && last.num === rec.moveNumber && !last.black) {
          last.black = rec.notation
        } else {
          pairs.push({ num: rec.moveNumber, black: rec.notation })
        }
      }
    }
    return pairs
  }, [moveRecords])

  const material = useMemo(() => getMaterialAdvantage(game.board), [game.board])
  const sortedCapByWhite = useMemo(
    () => sortCapturedPieces(game.capturedByWhite),
    [game.capturedByWhite],
  )
  const sortedCapByBlack = useMemo(
    () => sortCapturedPieces(game.capturedByBlack),
    [game.capturedByBlack],
  )

  const commitMove = useCallback((from: Coord, to: Coord, promotion?: PromotionPiece) => {
    setGame((prev) => {
      const res = applyMove(prev, from, to, promotion)
      if (!res.valid) return prev
      if (prev.status === 'playing' && res.state.status !== 'playing') {
        setScores((s) => applyScore(s, res.state))
      }
      return res.state
    })
    setSelected(null)
    setPendingPromo(null)
  }, [])

  const handleSquareClick = useCallback(
    (coord: Coord) => {
      if (game.status !== 'playing' || aiThinking || pendingPromo) return
      const clickedPiece = game.board[coordToIndex(coord.row, coord.col)]

      // If clicking a legal target square of currently selected piece
      if (selected) {
        const move = legalTargetMap.get(`${coord.row},${coord.col}`)
        if (move) {
          if (move.promotion) {
            setPendingPromo({ from: selected, to: coord })
          } else {
            commitMove(selected, coord)
          }
          return
        }
        // Deselect if clicking the same square
        if (coordsEqual(selected, coord)) {
          setSelected(null)
          return
        }
      }

      // Select own piece
      if (clickedPiece && clickedPiece.color === game.currentPlayer) {
        setSelected(coord)
      } else {
        setSelected(null)
      }
    },
    [game, aiThinking, pendingPromo, selected, legalTargetMap, commitMove],
  )

  const startNewGame = useCallback(
    (mode: GameMode, humanColor: Color, aiDifficulty: AiDifficulty) => {
      setGame(createInitialState({ mode, humanColor, aiDifficulty }))
      setSelected(null)
      setPendingPromo(null)
      if (mode === 'ai') {
        setFlipped(humanColor === 'black')
      }
    },
    [],
  )

  const handleModeChange = (mode: GameMode) => {
    startNewGame(mode, game.humanColor, game.aiDifficulty)
  }

  const handleColorChange = (color: Color) => {
    startNewGame(game.mode, color, game.aiDifficulty)
  }

  const handleDifficultyChange = (difficulty: AiDifficulty) => {
    setGame((prev) => ({ ...prev, aiDifficulty: difficulty }))
  }

  const handleRestart = () => {
    startNewGame(game.mode, game.humanColor, game.aiDifficulty)
  }

  const handleUndo = () => {
    if (!canUndo(game)) return
    setPendingPromo(null)
    setSelected(null)
    setGame((prev) => undoMove(prev).state)
  }

  const displayRows = useMemo(
    () => (flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7]),
    [flipped],
  )
  const displayCols = useMemo(
    () => (flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7]),
    [flipped],
  )

  const statusText = useMemo(() => {
    if (game.status === 'checkmate' && game.winner) {
      return copy.statusCheckmate(playerLabel(game.winner), colorLabel(game.winner))
    }
    if (game.status === 'stalemate') {
      return copy.statusStalemate
    }
    if (game.status === 'draw') {
      if (game.drawReason === 'fifty_move') return copy.statusDrawFifty
      if (game.drawReason === 'threefold_repetition') return copy.statusDrawRepetition
      return copy.statusDrawInsufficient
    }
    if (aiThinking) {
      return copy.statusAiThinking(colorLabel(game.currentPlayer))
    }
    return copy.statusTurn(playerLabel(game.currentPlayer), colorLabel(game.currentPlayer))
  }, [game, aiThinking, copy, playerLabel, colorLabel])

  const lastMoveStr = game.lastMove
    ? `${formatCoord(game.lastMove.from)}→${formatCoord(game.lastMove.to)}`
    : copy.noneLabel

  return (
    <ToolPage>
      <div className="space-y-5">
        {/* Privacy Notice */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 text-xs text-emerald-800 dark:text-emerald-200">
          <span className="inline-flex items-center gap-1.5 font-semibold shrink-0">
            <ShieldCheck className="w-4 h-4" />
            {copy.privacyBadge}
          </span>
          <span className="text-emerald-700/90 dark:text-emerald-300/90">{copy.privacyNote}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Board Column */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-4">
            {/* Status Banner */}
            <div
              className={`rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 transition-colors ${
                game.status === 'checkmate'
                  ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-100'
                  : game.status === 'stalemate' || game.status === 'draw'
                    ? 'border-sky-300 dark:border-sky-700 bg-sky-50 dark:bg-sky-950/40 text-sky-900 dark:text-sky-100'
                    : game.inCheck
                      ? 'border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-100'
                      : 'border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100'
              }`}
            >
              <div className="flex items-center gap-2.5">
                {game.status === 'checkmate' ? (
                  <Trophy className="w-5 h-5 text-amber-500 shrink-0" />
                ) : game.status === 'stalemate' || game.status === 'draw' ? (
                  <Handshake className="w-5 h-5 text-sky-500 shrink-0" />
                ) : game.inCheck ? (
                  <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0" />
                ) : (
                  <span
                    className={`w-3.5 h-3.5 rounded-full border shrink-0 ${
                      game.currentPlayer === 'white'
                        ? 'bg-slate-50 border-slate-500'
                        : 'bg-slate-900 border-slate-300'
                    }`}
                  />
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-sm sm:text-base">{statusText}</span>
                  {game.status === 'playing' && game.inCheck && (
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-rose-600 text-white">
                      {copy.statusCheck(colorLabel(game.currentPlayer))}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                <span>{copy.movesCount(game.fullMoveNumber)}</span>
                <span>·</span>
                <span>
                  {copy.lastMoveLabel}: <span className="font-mono font-medium">{lastMoveStr}</span>
                </span>
              </div>
            </div>

            {/* Chessboard Card */}
            <div className="relative rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3 sm:p-5 shadow-sm">
              <div className="mx-auto w-full max-w-[560px]">
                <div
                  role="grid"
                  aria-label={copy.boardAria}
                  className="grid grid-cols-8 aspect-square w-full overflow-hidden rounded-lg border-2 border-stone-700 dark:border-stone-600 shadow-inner select-none"
                >
                  {displayRows.map((row, displayR) =>
                    displayCols.map((col, displayC) => {
                      const coord = { row, col }
                      const light = isLightSquare(row, col)
                      const piece = game.board[coordToIndex(row, col)]
                      const isSelected = coordsEqual(selected, coord)
                      const isLastFrom = coordsEqual(game.lastMove?.from, coord)
                      const isLastTo = coordsEqual(game.lastMove?.to, coord)
                      const isKingChecked = coordsEqual(game.kingInCheckCoord, coord)
                      const legalMove = showHints ? legalTargetMap.get(`${row},${col}`) : undefined
                      const isCapture = Boolean(legalMove?.capture)
                      const sqName = formatCoord(coord)

                      let bgClass = light
                        ? 'bg-[#f0d9b5] dark:bg-[#d8c19d]'
                        : 'bg-[#b58863] dark:bg-[#8c6443]'
                      if (isLastFrom || isLastTo) {
                        bgClass = light
                          ? 'bg-[#f7ec74] dark:bg-[#d9c94f]'
                          : 'bg-[#dac34b] dark:bg-[#a9942d]'
                      }
                      if (isSelected) {
                        bgClass = 'bg-emerald-300 dark:bg-emerald-600'
                      }
                      if (isKingChecked) {
                        bgClass = 'bg-rose-400 dark:bg-rose-600'
                      }

                      const ariaLabel = legalMove
                        ? `${copy.cellAriaLegalMove(sqName, isCapture)}${
                            piece
                              ? ` (${colorLabel(piece.color)} ${copy.pieceNames[piece.type]})`
                              : ''
                          }`
                        : piece
                          ? copy.cellAriaPiece(sqName, colorLabel(piece.color), copy.pieceNames[piece.type])
                          : copy.cellAriaEmpty(sqName)

                      return (
                        <button
                          key={sqName}
                          type="button"
                          role="gridcell"
                          aria-label={ariaLabel}
                          aria-pressed={isSelected}
                          onClick={() => handleSquareClick(coord)}
                          className={`relative flex items-center justify-center w-full h-full focus:outline-none focus:ring-2 focus:ring-inset focus:ring-indigo-500 transition-colors ${bgClass} ${
                            game.status === 'playing' && !aiThinking
                              ? 'cursor-pointer'
                              : 'cursor-default'
                          }`}
                        >
                          {/* Rank label on left edge */}
                          {displayC === 0 && (
                            <span
                              className={`absolute top-0.5 left-1 text-[10px] font-bold leading-none pointer-events-none ${
                                light ? 'text-[#8c6443]' : 'text-[#f0d9b5]'
                              }`}
                            >
                              {RANKS[row]}
                            </span>
                          )}
                          {/* File label on bottom edge */}
                          {displayR === 7 && (
                            <span
                              className={`absolute bottom-0.5 right-1 text-[10px] font-bold leading-none pointer-events-none ${
                                light ? 'text-[#8c6443]' : 'text-[#f0d9b5]'
                              }`}
                            >
                              {FILES[col]}
                            </span>
                          )}

                          {/* Piece */}
                          {piece && (
                            <div className="w-[84%] h-[84%] z-10 transition-transform duration-100 hover:scale-105">
                              <ChessPieceSvg piece={piece} />
                            </div>
                          )}

                          {/* Legal Move Highlight */}
                          {legalMove && !isCapture && (
                            <span className="absolute w-[28%] h-[28%] rounded-full bg-slate-900/30 dark:bg-slate-950/45 z-20 pointer-events-none" />
                          )}
                          {legalMove && isCapture && (
                            <span className="absolute inset-[6%] rounded-full border-4 border-slate-900/35 dark:border-rose-200/70 z-20 pointer-events-none" />
                          )}
                        </button>
                      )
                    }),
                  )}
                </div>

                {/* Promotion Modal Overlay */}
                {pendingPromo && (
                  <div className="absolute inset-0 z-30 flex items-center justify-center rounded-2xl bg-slate-950/55 backdrop-blur-[2px] p-4">
                    <div className="w-full max-w-xs rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-4 shadow-xl space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                          {copy.promotionTitle}
                        </h3>
                        <button
                          type="button"
                          onClick={() => setPendingPromo(null)}
                          className="p-1 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                          aria-label={copy.promotionCancel}
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-4 gap-2">
                        {PROMOTION_PIECES.map((promoType) => (
                          <button
                            key={promoType}
                            type="button"
                            onClick={() => commitMove(pendingPromo.from, pendingPromo.to, promoType)}
                            className="flex flex-col items-center gap-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 hover:border-indigo-400 p-2 transition-colors"
                          >
                            <div className="w-10 h-10">
                              <ChessPieceSvg
                                piece={{ color: game.currentPlayer, type: promoType }}
                              />
                            </div>
                            <span className="text-[11px] font-medium text-gray-700 dark:text-gray-200">
                              {copy.pieceNames[promoType]}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Action Bar */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-gray-500 dark:text-gray-400">{copy.selectPieceHint}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowHints((h) => !h)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    >
                      {showHints ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      {showHints ? copy.hintsOn : copy.hintsOff}
                    </button>
                    <button
                      type="button"
                      onClick={() => setFlipped((f) => !f)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                    >
                      <FlipVertical2 className="w-3.5 h-3.5" />
                      {copy.flipBoardBtn}
                    </button>
                    <button
                      type="button"
                      onClick={handleUndo}
                      disabled={!canUndo(game) || aiThinking}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                      {copy.undoBtn}
                    </button>
                    <button
                      type="button"
                      onClick={handleRestart}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 text-xs font-medium text-white transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      {game.status === 'playing' ? copy.restartBtn : copy.playAgainBtn}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Panel */}
          <div className="lg:col-span-5 xl:col-span-4 space-y-4">
            {/* Settings Card */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-4">
              <div>
                <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-2">
                  {copy.modeLabel}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleModeChange('ai')}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                      game.mode === 'ai'
                        ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-200'
                        : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    <Cpu className="w-3.5 h-3.5" />
                    {copy.modeAi}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleModeChange('pvp')}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                      game.mode === 'pvp'
                        ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-200'
                        : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    {copy.modePvp}
                  </button>
                </div>
              </div>

              {game.mode === 'ai' && (
                <>
                  <div>
                    <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-2">
                      {copy.humanSideLabel}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleColorChange('white')}
                        className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                          game.humanColor === 'white'
                            ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-200'
                            : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300'
                        }`}
                      >
                        {copy.sideWhite}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleColorChange('black')}
                        className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                          game.humanColor === 'black'
                            ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-200'
                            : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300'
                        }`}
                      >
                        {copy.sideBlack}
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-2">
                      {copy.difficultyLabel}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleDifficultyChange('easy')}
                        className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                          game.aiDifficulty === 'easy'
                            ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-200'
                            : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300'
                        }`}
                      >
                        {copy.diffEasy}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDifficultyChange('normal')}
                        className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                          game.aiDifficulty === 'normal'
                            ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-200'
                            : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300'
                        }`}
                      >
                        {copy.diffNormal}
                      </button>
                    </div>
                  </div>
                </>
              )}

              <p className="text-[11px] text-gray-500 dark:text-gray-400 flex items-center justify-between">
                <span>{copy.whiteFirstHint}</span>
                <span className="font-mono">{copy.halfMoveLabel(game.halfMoveClock)}</span>
              </p>
            </div>

            {/* Session Scoreboard */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                  {copy.scoreTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => setScores(createEmptyScores())}
                  className="inline-flex items-center gap-1 text-[11px] text-gray-400 hover:text-rose-500 transition-colors"
                >
                  <Trash2 className="w-3 h-3" />
                  {copy.scoreResetBtn}
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-gray-50 dark:bg-gray-800 p-2.5">
                  <div className="text-[11px] text-gray-500 dark:text-gray-400">
                    {copy.playerWhite}
                  </div>
                  <div className="text-xl font-bold font-mono text-gray-900 dark:text-gray-100">
                    {scores.white}
                  </div>
                </div>
                <div className="rounded-lg bg-gray-50 dark:bg-gray-800 p-2.5">
                  <div className="text-[11px] text-gray-500 dark:text-gray-400">
                    {copy.drawLabel}
                  </div>
                  <div className="text-xl font-bold font-mono text-gray-900 dark:text-gray-100">
                    {scores.draws}
                  </div>
                </div>
                <div className="rounded-lg bg-gray-50 dark:bg-gray-800 p-2.5">
                  <div className="text-[11px] text-gray-500 dark:text-gray-400">
                    {copy.playerBlack}
                  </div>
                  <div className="text-xl font-bold font-mono text-gray-900 dark:text-gray-100">
                    {scores.black}
                  </div>
                </div>
              </div>
            </div>

            {/* Captured Pieces */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-3">
              <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                {copy.capturedTitle}
              </h3>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400">
                  <span>{copy.capturedByWhite}</span>
                  {material.diff > 0 && (
                    <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                      +{material.diff}
                    </span>
                  )}
                </div>
                <div className="min-h-[28px] rounded-lg bg-gray-50 dark:bg-gray-800/80 px-2 py-1 flex flex-wrap items-center gap-0.5">
                  {sortedCapByWhite.length === 0 ? (
                    <span className="text-[11px] text-gray-400">{copy.capturedEmpty}</span>
                  ) : (
                    sortedCapByWhite.map((pt, idx) => (
                      <div key={`${pt}-${idx}`} className="w-5 h-5" title={copy.pieceNames[pt]}>
                        <ChessPieceSvg piece={{ color: 'black', type: pt }} />
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400">
                  <span>{copy.capturedByBlack}</span>
                  {material.diff < 0 && (
                    <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                      +{Math.abs(material.diff)}
                    </span>
                  )}
                </div>
                <div className="min-h-[28px] rounded-lg bg-gray-50 dark:bg-gray-800/80 px-2 py-1 flex flex-wrap items-center gap-0.5">
                  {sortedCapByBlack.length === 0 ? (
                    <span className="text-[11px] text-gray-400">{copy.capturedEmpty}</span>
                  ) : (
                    sortedCapByBlack.map((pt, idx) => (
                      <div key={`${pt}-${idx}`} className="w-5 h-5" title={copy.pieceNames[pt]}>
                        <ChessPieceSvg piece={{ color: 'white', type: pt }} />
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Move History (SAN) */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-2">
              <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                {copy.moveHistoryTitle}
              </h3>
              <div className="max-h-48 overflow-y-auto rounded-lg border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-950/40 p-2">
                {movePairs.length === 0 ? (
                  <p className="text-xs text-gray-400 text-center py-4">{copy.noMovesYet}</p>
                ) : (
                  <div className="space-y-1 font-mono text-xs">
                    {movePairs.map((pair) => (
                      <div
                        key={pair.num}
                        className="grid grid-cols-12 items-center px-2 py-0.5 rounded hover:bg-gray-100 dark:hover:bg-gray-800/70"
                      >
                        <span className="col-span-2 text-gray-400">{pair.num}.</span>
                        <span className="col-span-5 text-gray-800 dark:text-gray-100 font-medium">
                          {pair.white ?? ''}
                        </span>
                        <span className="col-span-5 text-gray-600 dark:text-gray-300 font-medium">
                          {pair.black ?? ''}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Rules Card */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-2">
              <h3 className="text-xs font-semibold text-gray-700 dark:text-gray-200 inline-flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-indigo-500" />
                {copy.howToTitle}
              </h3>
              <ul className="space-y-1.5 text-xs text-gray-600 dark:text-gray-400 list-disc pl-4">
                {copy.howToItems.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
