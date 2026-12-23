export type AngleMode = 'deg' | 'rad'

export type CalcErrorCode =
  | 'empty'
  | 'too_long'
  | 'syntax_error'
  | 'unmatched_paren'
  | 'unknown_identifier'
  | 'invalid_argument_count'
  | 'division_by_zero'
  | 'domain_error'
  | 'overflow'

export const MAX_EXPRESSION_LENGTH = 500
export const MAX_PARSE_DEPTH = 100
export const MAX_HISTORY_ITEMS = 50
export const MAX_FACTORIAL_INPUT = 170

export interface EvalOptions {
  angleMode?: AngleMode
  ans?: number
}

export type EvalResult =
  | { ok: true; value: number; formatted: string }
  | { ok: false; code: CalcErrorCode; message: string; position?: number }

export interface HistoryEntry {
  id: string
  expression: string
  result: string
  value: number
  angleMode: AngleMode
  timestamp: number
}

type TokenType =
  | 'number'
  | 'ident'
  | 'op'
  | 'lparen'
  | 'rparen'
  | 'comma'
  | 'bang'
  | 'percent'
  | 'degree'
  | 'sqrt'
  | 'pi'
  | 'eof'

interface Token {
  type: TokenType
  value: string
  num?: number
  pos: number
}

class CalcParseError extends Error {
  code: CalcErrorCode
  position?: number

  constructor(code: CalcErrorCode, message: string, position?: number) {
    super(message)
    this.name = 'CalcParseError'
    this.code = code
    this.position = position
  }
}

const KNOWN_CONSTANTS = new Set(['pi', 'e', 'ans'])

const KNOWN_FUNCTIONS = new Set([
  'sin',
  'cos',
  'tan',
  'asin',
  'arcsin',
  'acos',
  'arccos',
  'atan',
  'arctan',
  'ln',
  'log',
  'log10',
  'log2',
  'sqrt',
  'cbrt',
  'abs',
  'exp',
  'fact',
])

const EPS_INT = 1e-12
const EPS_ZERO = 1e-12

function normalizeExpression(raw: string): string {
  return raw
    .replace(/\u2212/g, '-') // Unicode minus −
    .replace(/\u00d7/g, '*') // Multiplication sign ×
    .replace(/\u00b7/g, '*') // Middle dot ·
    .replace(/\u00f7/g, '/') // Division sign ÷
    .replace(/\uff08/g, '(') // Fullwidth (
    .replace(/\uff09/g, ')') // Fullwidth )
    .replace(/\uff0b/g, '+') // Fullwidth +
    .replace(/\uff0d/g, '-') // Fullwidth -
    .replace(/\uff0c/g, ',') // Fullwidth ,
    .replace(/\uff05/g, '%') // Fullwidth %
    .replace(/\uff01/g, '!') // Fullwidth !
    .replace(/\u00b2/g, '^2') // Superscript 2
    .replace(/\u00b3/g, '^3') // Superscript 3
}

function tokenize(input: string): Token[] {
  const tokens: Token[] = []
  let i = 0
  const len = input.length

  while (i < len) {
    const ch = input[i]

    if (/\s/.test(ch)) {
      i++
      continue
    }

    // Number literal (integer, decimal, optional exponent)
    if (/[0-9]/.test(ch) || (ch === '.' && i + 1 < len && /[0-9]/.test(input[i + 1]))) {
      const start = i
      let hasDot = false
      while (i < len && /[0-9.]/.test(input[i])) {
        if (input[i] === '.') {
          if (hasDot) {
            throw new CalcParseError('syntax_error', `Invalid number at position ${i}`, i)
          }
          hasDot = true
        }
        i++
      }
      if (i < len && (input[i] === 'e' || input[i] === 'E')) {
        // Check if followed by optional sign and digits (scientific notation)
        // vs implicit multiplication with Euler's number `e` (e.g., `2e`).
        let j = i + 1
        if (j < len && (input[j] === '+' || input[j] === '-')) j++
        if (j < len && /[0-9]/.test(input[j])) {
          i = j
          while (i < len && /[0-9]/.test(input[i])) i++
        }
      }
      const rawNum = input.slice(start, i)
      const num = Number(rawNum)
      if (!Number.isFinite(num)) {
        if (rawNum.length > 0 && !Number.isNaN(num)) {
          throw new CalcParseError('overflow', 'Number literal overflows IEEE-754 range', start)
        }
        throw new CalcParseError('syntax_error', `Invalid number "${rawNum}"`, start)
      }
      tokens.push({ type: 'number', value: rawNum, num, pos: start })
      continue
    }

    // Standalone dot is invalid
    if (ch === '.') {
      throw new CalcParseError('syntax_error', `Unexpected decimal point at position ${i}`, i)
    }

    // Symbols
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ type: 'op', value: ch, pos: i })
      i++
      continue
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen', value: ch, pos: i })
      i++
      continue
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen', value: ch, pos: i })
      i++
      continue
    }
    if (ch === ',') {
      tokens.push({ type: 'comma', value: ch, pos: i })
      i++
      continue
    }
    if (ch === '!') {
      tokens.push({ type: 'bang', value: ch, pos: i })
      i++
      continue
    }
    if (ch === '%') {
      tokens.push({ type: 'percent', value: ch, pos: i })
      i++
      continue
    }
    if (ch === '°') {
      tokens.push({ type: 'degree', value: ch, pos: i })
      i++
      continue
    }
    if (ch === '√') {
      tokens.push({ type: 'sqrt', value: ch, pos: i })
      i++
      continue
    }
    if (ch === 'π') {
      tokens.push({ type: 'pi', value: 'pi', pos: i })
      i++
      continue
    }

    // Identifiers (function names / constants)
    if (/[a-zA-Z_]/.test(ch)) {
      const start = i
      while (i < len && /[a-zA-Z0-9_]/.test(input[i])) i++
      const word = input.slice(start, i)
      tokens.push({ type: 'ident', value: word.toLowerCase(), pos: start })
      continue
    }

    throw new CalcParseError('syntax_error', `Unexpected character "${ch}" at position ${i}`, i)
  }

  tokens.push({ type: 'eof', value: '', pos: len })
  return tokens
}

function canEndOperand(token: Token): boolean {
  return (
    token.type === 'number' ||
    token.type === 'pi' ||
    token.type === 'ident' ||
    token.type === 'rparen' ||
    token.type === 'bang' ||
    token.type === 'percent' ||
    token.type === 'degree'
  )
}

function canStartImplicitMul(prev: Token, next: Token): boolean {
  if (!canEndOperand(prev)) return false
  // Do not treat `sin(` as implicit multiplication
  if (prev.type === 'ident' && KNOWN_FUNCTIONS.has(prev.value) && next.type === 'lparen') {
    return false
  }
  return (
    next.type === 'lparen' ||
    next.type === 'pi' ||
    next.type === 'sqrt' ||
    next.type === 'ident' ||
    (next.type === 'number' && prev.type !== 'number')
  )
}

function computeFactorial(n: number, pos?: number): number {
  if (!Number.isFinite(n)) {
    throw new CalcParseError('overflow', 'Factorial input is not finite', pos)
  }
  const rounded = Math.round(n)
  if (n < -EPS_INT || Math.abs(n - rounded) > EPS_INT) {
    throw new CalcParseError(
      'domain_error',
      'Factorial is only defined for non-negative integers',
      pos
    )
  }
  if (rounded > MAX_FACTORIAL_INPUT) {
    throw new CalcParseError(
      'overflow',
      `Factorial input exceeds maximum (${MAX_FACTORIAL_INPUT})`,
      pos
    )
  }
  let acc = 1
  for (let k = 2; k <= rounded; k++) {
    acc *= k
  }
  return acc
}

function normalizeDeg(deg: number): number {
  const m = deg % 360
  return m < 0 ? m + 360 : m
}

function evalTrig(name: 'sin' | 'cos' | 'tan', x: number, angleMode: AngleMode, pos?: number): number {
  if (angleMode === 'deg') {
    const d = normalizeDeg(x)
    const mod180 = d % 180
    if (name === 'sin') {
      if (Math.abs(mod180) < EPS_ZERO || Math.abs(mod180 - 180) < EPS_ZERO) return 0
      if (Math.abs(d - 90) < EPS_ZERO) return 1
      if (Math.abs(d - 270) < EPS_ZERO) return -1
      return Math.sin((x * Math.PI) / 180)
    }
    if (name === 'cos') {
      if (Math.abs(mod180 - 90) < EPS_ZERO) return 0
      if (Math.abs(d) < EPS_ZERO || Math.abs(d - 360) < EPS_ZERO) return 1
      if (Math.abs(d - 180) < EPS_ZERO) return -1
      return Math.cos((x * Math.PI) / 180)
    }
    // tan
    if (Math.abs(mod180 - 90) < EPS_ZERO) {
      throw new CalcParseError('domain_error', `tan(${x}°) is undefined`, pos)
    }
    if (Math.abs(mod180) < EPS_ZERO || Math.abs(mod180 - 180) < EPS_ZERO) return 0
    return Math.tan((x * Math.PI) / 180)
  }

  // rad mode
  const halfPiRatio = x / (Math.PI / 2)
  const nearest = Math.round(halfPiRatio)
  const isMultipleOfHalfPi = Math.abs(halfPiRatio - nearest) < EPS_ZERO

  if (isMultipleOfHalfPi) {
    const k = ((nearest % 4) + 4) % 4
    if (name === 'sin') {
      if (k === 0 || k === 2) return 0
      if (k === 1) return 1
      if (k === 3) return -1
    }
    if (name === 'cos') {
      if (k === 1 || k === 3) return 0
      if (k === 0) return 1
      if (k === 2) return -1
    }
    // tan
    if (k === 1 || k === 3) {
      throw new CalcParseError('domain_error', 'tan is undefined at odd multiples of π/2', pos)
    }
    return 0
  }

  if (name === 'sin') return Math.sin(x)
  if (name === 'cos') return Math.cos(x)
  return Math.tan(x)
}

function evalFunction(name: string, args: number[], angleMode: AngleMode, pos?: number): number {
  if (args.length !== 1) {
    throw new CalcParseError(
      'invalid_argument_count',
      `Function "${name}" expects 1 argument, got ${args.length}`,
      pos
    )
  }
  const x = args[0]

  switch (name) {
    case 'sin':
    case 'cos':
    case 'tan':
      return evalTrig(name, x, angleMode, pos)
    case 'asin':
    case 'arcsin': {
      if (x < -1 || x > 1) {
        throw new CalcParseError('domain_error', `${name} domain is [-1, 1]`, pos)
      }
      const rad = Math.asin(x)
      return angleMode === 'deg' ? (rad * 180) / Math.PI : rad
    }
    case 'acos':
    case 'arccos': {
      if (x < -1 || x > 1) {
        throw new CalcParseError('domain_error', `${name} domain is [-1, 1]`, pos)
      }
      const rad = Math.acos(x)
      return angleMode === 'deg' ? (rad * 180) / Math.PI : rad
    }
    case 'atan':
    case 'arctan': {
      const rad = Math.atan(x)
      return angleMode === 'deg' ? (rad * 180) / Math.PI : rad
    }
    case 'ln':
      if (x <= 0) {
        throw new CalcParseError('domain_error', 'ln domain is x > 0', pos)
      }
      return Math.log(x)
    case 'log':
    case 'log10':
      if (x <= 0) {
        throw new CalcParseError('domain_error', `${name} domain is x > 0`, pos)
      }
      return Math.log10(x)
    case 'log2':
      if (x <= 0) {
        throw new CalcParseError('domain_error', 'log2 domain is x > 0', pos)
      }
      return Math.log2(x)
    case 'sqrt':
      if (x < 0) {
        throw new CalcParseError('domain_error', 'sqrt domain is x >= 0', pos)
      }
      return Math.sqrt(x)
    case 'cbrt':
      return Math.cbrt(x)
    case 'abs':
      return Math.abs(x)
    case 'exp':
      return Math.exp(x)
    case 'fact':
      return computeFactorial(x, pos)
    default:
      throw new CalcParseError('unknown_identifier', `Unknown function "${name}"`, pos)
  }
}

class Parser {
  private tokens: Token[]
  private pos = 0
  private depth = 0
  private angleMode: AngleMode
  private ans?: number

  constructor(tokens: Token[], options: Required<Pick<EvalOptions, 'angleMode'>> & Pick<EvalOptions, 'ans'>) {
    this.tokens = tokens
    this.angleMode = options.angleMode
    this.ans = options.ans
  }

  private peek(): Token {
    return this.tokens[this.pos] ?? { type: 'eof', value: '', pos: -1 }
  }

  private prev(): Token {
    return this.tokens[this.pos - 1]
  }

  private consume(): Token {
    const tok = this.peek()
    this.pos++
    return tok
  }

  private ensureFinite(value: number, pos?: number): number {
    if (Number.isNaN(value)) {
      throw new CalcParseError('domain_error', 'Result is undefined (NaN)', pos)
    }
    if (!Number.isFinite(value)) {
      throw new CalcParseError('overflow', 'Result overflows finite number range', pos)
    }
    return Object.is(value, -0) ? 0 : value
  }

  private enterDepth(pos: number): void {
    this.depth++
    if (this.depth > MAX_PARSE_DEPTH) {
      throw new CalcParseError('syntax_error', 'Expression nesting depth exceeded', pos)
    }
  }

  private exitDepth(): void {
    this.depth--
  }

  parse(): number {
    const value = this.parseExpr()
    const next = this.peek()
    if (next.type === 'rparen') {
      throw new CalcParseError('unmatched_paren', 'Unexpected closing parenthesis ")"', next.pos)
    }
    if (next.type !== 'eof') {
      throw new CalcParseError('syntax_error', `Unexpected token "${next.value}" at position ${next.pos}`, next.pos)
    }
    return this.ensureFinite(value)
  }

  private parseExpr(): number {
    let left = this.parseTerm()
    while (this.peek().type === 'op' && (this.peek().value === '+' || this.peek().value === '-')) {
      const op = this.consume()
      const right = this.parseTerm()
      left = op.value === '+' ? left + right : left - right
      left = this.ensureFinite(left, op.pos)
    }
    return left
  }

  private parseTerm(): number {
    let left = this.parseUnary()
    while (true) {
      const next = this.peek()
      if (next.type === 'op' && (next.value === '*' || next.value === '/')) {
        const op = this.consume()
        const right = this.parseUnary()
        if (op.value === '/') {
          if (right === 0) {
            throw new CalcParseError('division_by_zero', 'Division by zero', op.pos)
          }
          left = left / right
        } else {
          left = left * right
        }
        left = this.ensureFinite(left, op.pos)
      } else if (this.pos > 0 && canStartImplicitMul(this.prev(), next)) {
        const right = this.parseUnary()
        left = this.ensureFinite(left * right, next.pos)
      } else {
        break
      }
    }
    return left
  }

  private parseUnary(): number {
    const tok = this.peek()
    if (tok.type === 'op' && (tok.value === '+' || tok.value === '-')) {
      this.consume()
      this.enterDepth(tok.pos)
      try {
        const val = this.parseUnary()
        return this.ensureFinite(tok.value === '-' ? -val : val, tok.pos)
      } finally {
        this.exitDepth()
      }
    }
    return this.parsePower()
  }

  private parsePower(): number {
    const base = this.parsePostfix()
    if (this.peek().type === 'op' && this.peek().value === '^') {
      const op = this.consume()
      this.enterDepth(op.pos)
      try {
        const exp = this.parseUnary()
        if (base === 0 && exp < 0) {
          throw new CalcParseError('division_by_zero', '0 raised to a negative power is undefined', op.pos)
        }
        if (base < 0 && !Number.isInteger(exp)) {
          throw new CalcParseError('domain_error', 'Negative base with fractional exponent is not real', op.pos)
        }
        return this.ensureFinite(Math.pow(base, exp), op.pos)
      } finally {
        this.exitDepth()
      }
    }
    return base
  }

  private parsePostfix(): number {
    let val = this.parsePrimary()
    while (true) {
      const next = this.peek()
      if (next.type === 'bang') {
        this.consume()
        val = this.ensureFinite(computeFactorial(val, next.pos), next.pos)
      } else if (next.type === 'percent') {
        this.consume()
        val = this.ensureFinite(val / 100, next.pos)
      } else if (next.type === 'degree') {
        this.consume()
        // Convert degrees to radians when evaluating in rad mode;
        // keep degree value when evaluating in deg mode so sin(30°) === 0.5 in both modes.
        val = this.angleMode === 'rad' ? this.ensureFinite((val * Math.PI) / 180, next.pos) : val
      } else {
        break
      }
    }
    return val
  }

  private parsePrimary(): number {
    const tok = this.peek()

    if (tok.type === 'number') {
      this.consume()
      return tok.num!
    }

    if (tok.type === 'pi') {
      this.consume()
      return Math.PI
    }

    if (tok.type === 'sqrt') {
      this.consume()
      this.enterDepth(tok.pos)
      try {
        const operand = this.peek().type === 'lparen' ? this.parsePrimary() : this.parseUnary()
        if (operand < 0) {
          throw new CalcParseError('domain_error', 'sqrt domain is x >= 0', tok.pos)
        }
        return this.ensureFinite(Math.sqrt(operand), tok.pos)
      } finally {
        this.exitDepth()
      }
    }

    if (tok.type === 'lparen') {
      this.consume()
      this.enterDepth(tok.pos)
      try {
        if (this.peek().type === 'rparen') {
          throw new CalcParseError('syntax_error', 'Empty parentheses "()"', tok.pos)
        }
        const val = this.parseExpr()
        const close = this.peek()
        if (close.type !== 'rparen') {
          throw new CalcParseError('unmatched_paren', 'Missing closing parenthesis ")"', tok.pos)
        }
        this.consume()
        return val
      } finally {
        this.exitDepth()
      }
    }

    if (tok.type === 'ident') {
      this.consume()
      const name = tok.value

      if (KNOWN_FUNCTIONS.has(name)) {
        const next = this.peek()
        if (next.type !== 'lparen') {
          throw new CalcParseError('syntax_error', `Expected "(" after function "${name}"`, tok.pos)
        }
        this.consume() // consume '('
        this.enterDepth(tok.pos)
        try {
          const args: number[] = []
          if (this.peek().type === 'rparen') {
            this.consume()
            return evalFunction(name, args, this.angleMode, tok.pos)
          }
          args.push(this.parseExpr())
          while (this.peek().type === 'comma') {
            this.consume()
            args.push(this.parseExpr())
          }
          const close = this.peek()
          if (close.type !== 'rparen') {
            throw new CalcParseError('unmatched_paren', `Missing ")" for function "${name}"`, tok.pos)
          }
          this.consume()
          return this.ensureFinite(evalFunction(name, args, this.angleMode, tok.pos), tok.pos)
        } finally {
          this.exitDepth()
        }
      }

      if (KNOWN_CONSTANTS.has(name)) {
        if (name === 'pi') return Math.PI
        if (name === 'e') return Math.E
        if (name === 'ans') {
          if (this.ans === undefined || !Number.isFinite(this.ans)) {
            return 0
          }
          return this.ans
        }
      }

      throw new CalcParseError('unknown_identifier', `Unknown identifier "${name}"`, tok.pos)
    }

    if (tok.type === 'rparen') {
      throw new CalcParseError('unmatched_paren', 'Unexpected closing parenthesis ")"', tok.pos)
    }

    throw new CalcParseError(
      'syntax_error',
      tok.type === 'eof'
        ? 'Unexpected end of expression'
        : `Unexpected token "${tok.value}" at position ${tok.pos}`,
      tok.pos
    )
  }
}

/**
 * Format a finite numeric result cleanly for display, removing IEEE-754 noise.
 */
export function formatCalcNumber(value: number): string {
  if (!Number.isFinite(value)) return String(value)
  if (value === 0 || Math.abs(value) === 0) return '0'

  const cleaned = Number(value.toPrecision(12))
  if (cleaned === 0) return '0'

  const abs = Math.abs(cleaned)
  if (abs >= 1e12 || (abs > 0 && abs < 1e-7)) {
    return cleaned
      .toExponential(10)
      .replace(/\.?0+e/, 'e')
  }

  // Convert cleaned number without trailing zeros
  const str = cleaned.toString()
  if (str.includes('e') || str.includes('E')) {
    return str
  }
  return str
}

/**
 * Safely evaluate a scientific calculator expression without eval/Function.
 */
export function evaluateExpression(raw: string, options: EvalOptions = {}): EvalResult {
  const angleMode: AngleMode = options.angleMode ?? 'deg'
  const normalized = normalizeExpression(raw).trim()

  if (!normalized) {
    return {
      ok: false,
      code: 'empty',
      message: 'Expression is empty',
    }
  }

  if (normalized.length > MAX_EXPRESSION_LENGTH) {
    return {
      ok: false,
      code: 'too_long',
      message: `Expression exceeds maximum length (${MAX_EXPRESSION_LENGTH})`,
    }
  }

  try {
    const tokens = tokenize(normalized)
    const parser = new Parser(tokens, { angleMode, ans: options.ans })
    const value = parser.parse()
    return {
      ok: true,
      value,
      formatted: formatCalcNumber(value),
    }
  } catch (err) {
    if (err instanceof CalcParseError) {
      return {
        ok: false,
        code: err.code,
        message: err.message,
        position: err.position,
      }
    }
    return {
      ok: false,
      code: 'syntax_error',
      message: err instanceof Error ? err.message : 'Syntax error',
    }
  }
}

/**
 * Append a calculation entry to in-memory history, newest first, capped at maxItems.
 */
export function appendHistory(
  history: HistoryEntry[],
  entry: Omit<HistoryEntry, 'id' | 'timestamp'>,
  maxItems: number = MAX_HISTORY_ITEMS
): HistoryEntry[] {
  const timestamp = Date.now()
  const id = `${timestamp}-${Math.random().toString(36).slice(2, 8)}`
  const next: HistoryEntry = { ...entry, id, timestamp }
  return [next, ...history].slice(0, maxItems)
}

export interface ScientificPreset {
  expression: string
  angleMode: AngleMode
  labelKey: 'trig' | 'log' | 'power' | 'factorial' | 'percent' | 'physics'
}

export const SCIENTIFIC_PRESETS: ScientificPreset[] = [
  { expression: 'sin(30°) + cos(60°)', angleMode: 'deg', labelKey: 'trig' },
  { expression: 'log10(100) + ln(e^3)', angleMode: 'deg', labelKey: 'log' },
  { expression: '2^10 + sqrt(144)', angleMode: 'deg', labelKey: 'power' },
  { expression: '5! / (3! * 2!)', angleMode: 'deg', labelKey: 'factorial' },
  { expression: '250 * (1 + 15%)', angleMode: 'deg', labelKey: 'percent' },
  { expression: 'sin(pi / 6) * 2', angleMode: 'rad', labelKey: 'physics' },
]
