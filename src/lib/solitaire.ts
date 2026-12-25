export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs'
export type CardColor = 'red' | 'black'
export type Rank = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13
export type DrawMode = 1 | 3
export type GameStatus = 'playing' | 'won'

export interface Card {
  id: string
  suit: Suit
  rank: Rank
  faceUp: boolean
}

export type SourceRef =
  | { zone: 'waste' }
  | { zone: 'foundation'; index: number }
  | { zone: 'tableau'; index: number; cardIndex: number }

export type TargetRef =
  | { zone: 'foundation'; index: number }
  | { zone: 'tableau'; index: number }

export type HintMove =
  | { kind: 'move'; from: SourceRef; to: TargetRef }
  | { kind: 'draw' }

export interface GameSnapshot {
  stock: Card[]
  waste: Card[]
  foundations: [Card[], Card[], Card[], Card[]]
  tableau: [Card[], Card[], Card[], Card[], Card[], Card[], Card[]]
  moves: number
  recycles: number
}

export interface GameState {
  stock: Card[]
  waste: Card[]
  foundations: [Card[], Card[], Card[], Card[]]
  tableau: [Card[], Card[], Card[], Card[], Card[], Card[], Card[]]
  drawMode: DrawMode
  moves: number
  recycles: number
  status: GameStatus
  started: boolean
  history: GameSnapshot[]
}

export const SUITS: readonly Suit[] = ['spades', 'hearts', 'diamonds', 'clubs']
export const RANKS: readonly Rank[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]
export const TABLEAU_COUNT = 7
export const FOUNDATION_COUNT = 4
export const DECK_SIZE = 52
const MAX_HISTORY = 200

const SUIT_SYMBOLS: Record<Suit, string> = {
  spades: '♠',
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
}

const RANK_LABELS: Record<Rank, string> = {
  1: 'A',
  2: '2',
  3: '3',
  4: '4',
  5: '5',
  6: '6',
  7: '7',
  8: '8',
  9: '9',
  10: '10',
  11: 'J',
  12: 'Q',
  13: 'K',
}

export function getSuitColor(suit: Suit): CardColor {
  return suit === 'hearts' || suit === 'diamonds' ? 'red' : 'black'
}

export function getSuitSymbol(suit: Suit): string {
  return SUIT_SYMBOLS[suit]
}

export function formatRank(rank: Rank): string {
  return RANK_LABELS[rank]
}

export function formatCard(card: Pick<Card, 'suit' | 'rank'>): string {
  return `${formatRank(card.rank)}${getSuitSymbol(card.suit)}`
}

export function isValidIntInRange(value: unknown, min: number, max: number): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    Number.isFinite(value) &&
    value >= min &&
    value <= max
  )
}

function cloneCard(card: Card): Card {
  return { id: card.id, suit: card.suit, rank: card.rank, faceUp: card.faceUp }
}

function clonePile(pile: readonly Card[]): Card[] {
  return pile.map(cloneCard)
}

function cloneFoundations(
  foundations: readonly [Card[], Card[], Card[], Card[]]
): [Card[], Card[], Card[], Card[]] {
  return [
    clonePile(foundations[0]),
    clonePile(foundations[1]),
    clonePile(foundations[2]),
    clonePile(foundations[3]),
  ]
}

function cloneTableau(
  tableau: readonly [Card[], Card[], Card[], Card[], Card[], Card[], Card[]]
): [Card[], Card[], Card[], Card[], Card[], Card[], Card[]] {
  return [
    clonePile(tableau[0]),
    clonePile(tableau[1]),
    clonePile(tableau[2]),
    clonePile(tableau[3]),
    clonePile(tableau[4]),
    clonePile(tableau[5]),
    clonePile(tableau[6]),
  ]
}

function makeSnapshot(state: GameState): GameSnapshot {
  return {
    stock: clonePile(state.stock),
    waste: clonePile(state.waste),
    foundations: cloneFoundations(state.foundations),
    tableau: cloneTableau(state.tableau),
    moves: state.moves,
    recycles: state.recycles,
  }
}

function pushHistory(history: readonly GameSnapshot[], snapshot: GameSnapshot): GameSnapshot[] {
  const next = history.length >= MAX_HISTORY ? history.slice(history.length - MAX_HISTORY + 1) : history.slice()
  next.push(snapshot)
  return next
}

export function createDeck(): Card[] {
  const deck: Card[] = []
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({
        id: `${suit}-${rank}`,
        suit,
        rank,
        faceUp: false,
      })
    }
  }
  return deck
}

export function isValidDeck(deck: readonly Card[]): boolean {
  if (!Array.isArray(deck) || deck.length !== DECK_SIZE) return false
  const seen = new Set<string>()
  for (const card of deck) {
    if (!card || !SUITS.includes(card.suit) || !RANKS.includes(card.rank)) return false
    const key = `${card.suit}-${card.rank}`
    if (seen.has(key)) return false
    seen.add(key)
  }
  return seen.size === DECK_SIZE
}

function normalizeRngValue(raw: number): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 0
  if (raw <= 0) return 0
  if (raw >= 1) return 0.999999999999
  return raw
}

export function shuffleCards<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const result = items.slice()
  const safeRng = typeof rng === 'function' ? rng : Math.random
  for (let i = result.length - 1; i > 0; i--) {
    const r = normalizeRngValue(safeRng())
    const j = Math.floor(r * (i + 1))
    const tmp = result[i]
    result[i] = result[j]
    result[j] = tmp
  }
  return result
}

export interface CreateStateOptions {
  drawMode?: DrawMode
  rng?: () => number
  deck?: readonly Card[]
}

export function createInitialState(options: CreateStateOptions = {}): GameState {
  const drawMode: DrawMode = options.drawMode === 3 ? 3 : 1
  const sourceDeck =
    options.deck && isValidDeck(options.deck)
      ? options.deck.map(c => ({ id: `${c.suit}-${c.rank}`, suit: c.suit, rank: c.rank, faceUp: false }))
      : shuffleCards(createDeck(), options.rng)

  const tableau: [Card[], Card[], Card[], Card[], Card[], Card[], Card[]] = [
    [], [], [], [], [], [], [],
  ]
  let cursor = 0
  for (let col = 0; col < TABLEAU_COUNT; col++) {
    for (let row = 0; row <= col; row++) {
      const card = sourceDeck[cursor++]
      tableau[col].push({
        ...card,
        faceUp: row === col,
      })
    }
  }

  const stock = sourceDeck.slice(cursor).map(card => ({ ...card, faceUp: false }))
  const foundations: [Card[], Card[], Card[], Card[]] = [[], [], [], []]

  return {
    stock,
    waste: [],
    foundations,
    tableau,
    drawMode,
    moves: 0,
    recycles: 0,
    status: 'playing',
    started: false,
    history: [],
  }
}

export function getProgressCount(state: GameState): number {
  return state.foundations.reduce((sum, pile) => sum + pile.length, 0)
}

export function isWon(state: GameState): boolean {
  return state.foundations.every(pile => pile.length === RANKS.length)
}

export function canMoveToFoundation(card: Card, foundation: readonly Card[]): boolean {
  if (!card || !card.faceUp) return false
  if (foundation.length === 0) return card.rank === 1
  const top = foundation[foundation.length - 1]
  return top.suit === card.suit && card.rank === top.rank + 1
}

export function canMoveToTableau(card: Card, column: readonly Card[]): boolean {
  if (!card || !card.faceUp) return false
  if (column.length === 0) return card.rank === 13
  const top = column[column.length - 1]
  if (!top.faceUp) return false
  return getSuitColor(top.suit) !== getSuitColor(card.suit) && card.rank === top.rank - 1
}

export function isValidTableauRun(column: readonly Card[], startIndex: number): boolean {
  if (!isValidIntInRange(startIndex, 0, column.length - 1)) return false
  for (let i = startIndex; i < column.length; i++) {
    const cur = column[i]
    if (!cur || !cur.faceUp) return false
    if (i > startIndex) {
      const prev = column[i - 1]
      if (getSuitColor(prev.suit) === getSuitColor(cur.suit)) return false
      if (prev.rank !== cur.rank + 1) return false
    }
  }
  return true
}

function getSourceCards(state: GameState, from: SourceRef): Card[] | null {
  if (!from || typeof from !== 'object') return null

  if (from.zone === 'waste') {
    if (state.waste.length === 0) return null
    const top = state.waste[state.waste.length - 1]
    return top.faceUp ? [top] : null
  }

  if (from.zone === 'foundation') {
    if (!isValidIntInRange(from.index, 0, FOUNDATION_COUNT - 1)) return null
    const pile = state.foundations[from.index]
    if (pile.length === 0) return null
    const top = pile[pile.length - 1]
    return top.faceUp ? [top] : null
  }

  if (from.zone === 'tableau') {
    if (!isValidIntInRange(from.index, 0, TABLEAU_COUNT - 1)) return null
    const col = state.tableau[from.index]
    if (!isValidTableauRun(col, from.cardIndex)) return null
    return col.slice(from.cardIndex)
  }

  return null
}

export function isSameSource(a: SourceRef | null, b: SourceRef | null): boolean {
  if (!a || !b) return false
  if (a.zone !== b.zone) return false
  if (a.zone === 'waste') return true
  if (a.zone === 'foundation' && b.zone === 'foundation') return a.index === b.index
  if (a.zone === 'tableau' && b.zone === 'tableau') {
    return a.index === b.index && a.cardIndex === b.cardIndex
  }
  return false
}

export function canExecuteMove(state: GameState, from: SourceRef, to: TargetRef): boolean {
  if (state.status !== 'playing') return false
  if (!to || typeof to !== 'object') return false
  const cards = getSourceCards(state, from)
  if (!cards || cards.length === 0) return false

  if (to.zone === 'foundation') {
    if (!isValidIntInRange(to.index, 0, FOUNDATION_COUNT - 1)) return false
    if (from.zone === 'foundation') return false
    if (cards.length !== 1) return false
    return canMoveToFoundation(cards[0], state.foundations[to.index])
  }

  if (to.zone === 'tableau') {
    if (!isValidIntInRange(to.index, 0, TABLEAU_COUNT - 1)) return false
    if (from.zone === 'tableau' && from.index === to.index) return false
    return canMoveToTableau(cards[0], state.tableau[to.index])
  }

  return false
}

export function drawFromStock(state: GameState): GameState {
  if (state.status !== 'playing') return state

  if (state.stock.length === 0) {
    if (state.waste.length === 0) return state
    const snapshot = makeSnapshot(state)
    const recycledStock = clonePile(state.waste).reverse().map(c => ({ ...c, faceUp: false }))
    return {
      ...state,
      stock: recycledStock,
      waste: [],
      moves: state.moves + 1,
      recycles: state.recycles + 1,
      started: true,
      history: pushHistory(state.history, snapshot),
    }
  }

  const snapshot = makeSnapshot(state)
  const count = Math.min(state.drawMode, state.stock.length)
  const nextStock = clonePile(state.stock)
  const nextWaste = clonePile(state.waste)

  for (let i = 0; i < count; i++) {
    const card = nextStock.pop()
    if (!card) break
    nextWaste.push({ ...card, faceUp: true })
  }

  return {
    ...state,
    stock: nextStock,
    waste: nextWaste,
    moves: state.moves + 1,
    started: true,
    history: pushHistory(state.history, snapshot),
  }
}

export function moveCard(state: GameState, from: SourceRef, to: TargetRef): GameState {
  if (!canExecuteMove(state, from, to)) return state

  const snapshot = makeSnapshot(state)
  const nextStock = clonePile(state.stock)
  const nextWaste = clonePile(state.waste)
  const nextFoundations = cloneFoundations(state.foundations)
  const nextTableau = cloneTableau(state.tableau)

  let moving: Card[] = []
  if (from.zone === 'waste') {
    const card = nextWaste.pop()
    if (!card) return state
    moving = [card]
  } else if (from.zone === 'foundation') {
    const card = nextFoundations[from.index].pop()
    if (!card) return state
    moving = [card]
  } else {
    const col = nextTableau[from.index]
    moving = col.splice(from.cardIndex)
    if (col.length > 0 && !col[col.length - 1].faceUp) {
      col[col.length - 1] = { ...col[col.length - 1], faceUp: true }
    }
  }

  if (to.zone === 'foundation') {
    nextFoundations[to.index].push(...moving.map(c => ({ ...c, faceUp: true })))
  } else {
    nextTableau[to.index].push(...moving.map(c => ({ ...c, faceUp: true })))
  }

  const nextState: GameState = {
    ...state,
    stock: nextStock,
    waste: nextWaste,
    foundations: nextFoundations,
    tableau: nextTableau,
    moves: state.moves + 1,
    started: true,
    status: 'playing',
    history: pushHistory(state.history, snapshot),
  }

  if (isWon(nextState)) {
    nextState.status = 'won'
  }
  return nextState
}

export function findFoundationTargetForSource(state: GameState, from: SourceRef): number {
  if (state.status !== 'playing') return -1
  if (from.zone === 'foundation') return -1
  const cards = getSourceCards(state, from)
  if (!cards || cards.length !== 1) return -1
  for (let i = 0; i < FOUNDATION_COUNT; i++) {
    if (canMoveToFoundation(cards[0], state.foundations[i])) {
      return i
    }
  }
  return -1
}

export function autoMoveToFoundation(state: GameState, from: SourceRef): GameState {
  const targetIndex = findFoundationTargetForSource(state, from)
  if (targetIndex < 0) return state
  return moveCard(state, from, { zone: 'foundation', index: targetIndex })
}

export function findBestTargetForSource(state: GameState, from: SourceRef): TargetRef | null {
  if (state.status !== 'playing') return null
  const fIdx = findFoundationTargetForSource(state, from)
  if (fIdx >= 0) return { zone: 'foundation', index: fIdx }

  for (let col = 0; col < TABLEAU_COUNT; col++) {
    if (from.zone === 'tableau' && from.index === col) continue
    const target: TargetRef = { zone: 'tableau', index: col }
    if (canExecuteMove(state, from, target)) {
      return target
    }
  }
  return null
}

export function canAutoComplete(state: GameState): boolean {
  if (state.status !== 'playing') return false
  if (state.stock.length > 0 || state.waste.length > 0) return false
  if (isWon(state)) return false
  for (let col = 0; col < TABLEAU_COUNT; col++) {
    for (const card of state.tableau[col]) {
      if (!card.faceUp) return false
    }
  }
  return true
}

export function stepAutoComplete(state: GameState): GameState {
  if (state.status !== 'playing') return state

  let bestFrom: SourceRef | null = null
  let bestTarget = -1
  let bestRank = 99

  if (state.waste.length > 0) {
    const from: SourceRef = { zone: 'waste' }
    const target = findFoundationTargetForSource(state, from)
    const card = state.waste[state.waste.length - 1]
    if (target >= 0 && card.rank < bestRank) {
      bestFrom = from
      bestTarget = target
      bestRank = card.rank
    }
  }

  for (let col = 0; col < TABLEAU_COUNT; col++) {
    const pile = state.tableau[col]
    if (pile.length === 0) continue
    const cardIndex = pile.length - 1
    const from: SourceRef = { zone: 'tableau', index: col, cardIndex }
    const target = findFoundationTargetForSource(state, from)
    const card = pile[cardIndex]
    if (target >= 0 && card.rank < bestRank) {
      bestFrom = from
      bestTarget = target
      bestRank = card.rank
    }
  }

  if (!bestFrom || bestTarget < 0) return state
  return moveCard(state, bestFrom, { zone: 'foundation', index: bestTarget })
}

export function findHint(state: GameState): HintMove | null {
  if (state.status !== 'playing') return null

  // 1. Prefer moving waste or tableau top card to foundation.
  if (state.waste.length > 0) {
    const from: SourceRef = { zone: 'waste' }
    const target = findFoundationTargetForSource(state, from)
    if (target >= 0) return { kind: 'move', from, to: { zone: 'foundation', index: target } }
  }
  for (let col = 0; col < TABLEAU_COUNT; col++) {
    const pile = state.tableau[col]
    if (pile.length === 0) continue
    const from: SourceRef = { zone: 'tableau', index: col, cardIndex: pile.length - 1 }
    const target = findFoundationTargetForSource(state, from)
    if (target >= 0) return { kind: 'move', from, to: { zone: 'foundation', index: target } }
  }

  // 2. Move a tableau run that uncovers a face-down card or frees an empty column for a King.
  for (let col = 0; col < TABLEAU_COUNT; col++) {
    const pile = state.tableau[col]
    const firstFaceUp = pile.findIndex(c => c.faceUp)
    if (firstFaceUp < 0) continue
    const card = pile[firstFaceUp]
    const revealsFaceDown = firstFaceUp > 0 && !pile[firstFaceUp - 1].faceUp
    for (let dst = 0; dst < TABLEAU_COUNT; dst++) {
      if (dst === col) continue
      const dstPile = state.tableau[dst]
      // Skip moving a base King from one empty-under column to another empty column.
      if (firstFaceUp === 0 && card.rank === 13 && dstPile.length === 0) continue
      if (revealsFaceDown || (firstFaceUp === 0 && dstPile.length > 0)) {
        const from: SourceRef = { zone: 'tableau', index: col, cardIndex: firstFaceUp }
        const to: TargetRef = { zone: 'tableau', index: dst }
        if (canExecuteMove(state, from, to)) {
          return { kind: 'move', from, to }
        }
      }
    }
  }

  // 3. Move waste top card to tableau.
  if (state.waste.length > 0) {
    const from: SourceRef = { zone: 'waste' }
    for (let dst = 0; dst < TABLEAU_COUNT; dst++) {
      const to: TargetRef = { zone: 'tableau', index: dst }
      if (canExecuteMove(state, from, to)) {
        return { kind: 'move', from, to }
      }
    }
  }

  // 4. Draw from stock or recycle waste.
  if (state.stock.length > 0 || state.waste.length > 0) {
    return { kind: 'draw' }
  }

  return null
}

export function canUndo(state: GameState): boolean {
  return state.status === 'playing' && state.history.length > 0
}

export function undoMove(state: GameState): GameState {
  if (!canUndo(state)) return state
  const previous = state.history[state.history.length - 1]
  return {
    ...state,
    stock: clonePile(previous.stock),
    waste: clonePile(previous.waste),
    foundations: cloneFoundations(previous.foundations),
    tableau: cloneTableau(previous.tableau),
    moves: previous.moves,
    recycles: previous.recycles,
    status: 'playing',
    started: true,
    history: state.history.slice(0, -1),
  }
}

export function formatDuration(totalSeconds: number): string {
  const safe = Number.isFinite(totalSeconds) && totalSeconds > 0 ? Math.floor(totalSeconds) : 0
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  const seconds = safe % 60
  const mm = String(minutes).padStart(2, '0')
  const ss = String(seconds).padStart(2, '0')
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${mm}:${ss}`
  }
  return `${mm}:${ss}`
}
