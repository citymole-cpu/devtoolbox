/**
 * Pure frontend state machine and word list for the 5-letter Word Guess Game.
 * Zero network requests, zero persistence, zero external dependencies.
 */

export const WORD_LENGTH = 5
export const MAX_ATTEMPTS = 6
export const EPOCH_DATE_KEY = '2026-01-01'

export type LetterState = 'correct' | 'present' | 'absent'
export type KeyState = LetterState | 'unused'
export type GameMode = 'daily' | 'random'
export type GameStatus = 'playing' | 'won' | 'lost'

export type FeedbackCode =
  | 'game-over'
  | 'invalid-length'
  | 'invalid-chars'
  | 'not-in-word-list'
  | 'hard-mode-correct'
  | 'hard-mode-present'

export interface GuessFeedback {
  code: FeedbackCode
  /** 1-based position for hard-mode positional hints */
  position?: number
  /** Letter associated with a hard-mode hint */
  letter?: string
  /** Minimum required count for a repeated-letter hard-mode hint */
  count?: number
}

export interface EvaluatedGuess {
  word: string
  states: LetterState[]
}

export interface GameState {
  mode: GameMode
  target: string
  dateKey: string
  dayNumber: number
  guesses: EvaluatedGuess[]
  currentInput: string
  status: GameStatus
  hardMode: boolean
  lastFeedback: GuessFeedback | null
}

export interface SubmitResult {
  state: GameState
  accepted: boolean
  feedback: GuessFeedback | null
}

export interface SessionStats {
  played: number
  won: number
  currentStreak: number
  maxStreak: number
  distribution: [number, number, number, number, number, number]
}

export interface CreateGameOptions {
  mode?: GameMode
  dateKey?: string
  target?: string
  hardMode?: boolean
  rng?: () => number
  answerWords?: readonly string[]
}

export interface SubmitOptions {
  validGuesses?: ReadonlySet<string>
  strictDictionary?: boolean
}

export interface ShareTextOptions {
  title?: string
  dailyLabel?: string
  randomLabel?: string
  hardModeSuffix?: string
  highContrast?: boolean
}

export const KEYBOARD_ROWS: readonly (readonly string[])[] = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACKSPACE'],
]

/**
 * Curated everyday 5-letter English answer words (uppercase A-Z, unique).
 */
export const ANSWER_WORDS: readonly string[] = [
  'ABOUT', 'ABOVE', 'ACORN', 'ACTOR', 'ACUTE', 'ADAPT', 'ADMIT', 'ADOPT', 'ADULT', 'AFTER',
  'AGAIN', 'AGENT', 'AGREE', 'AHEAD', 'ALARM', 'ALBUM', 'ALERT', 'ALIEN', 'ALIGN', 'ALIKE',
  'ALIVE', 'ALLOW', 'ALONE', 'ALONG', 'ALTER', 'AMBER', 'AMEND', 'AMONG', 'AMPLE', 'ANGEL',
  'ANGER', 'ANGLE', 'ANGRY', 'ANKLE', 'APART', 'APPLE', 'APPLY', 'ARENA', 'ARGUE', 'ARISE',
  'ARMOR', 'ARROW', 'ASIDE', 'ASSET', 'ATLAS', 'AUDIO', 'AUDIT', 'AVOID', 'AWAKE', 'AWARD',
  'AWARE', 'BADGE', 'BAKER', 'BASIC', 'BASIN', 'BASIS', 'BATCH', 'BEACH', 'BEARD', 'BEAST',
  'BEGIN', 'BEING', 'BELOW', 'BENCH', 'BERRY', 'BIRTH', 'BLACK', 'BLADE', 'BLAME', 'BLANK',
  'BLAST', 'BLAZE', 'BLEED', 'BLEND', 'BLESS', 'BLIND', 'BLINK', 'BLOCK', 'BLOOD', 'BLOOM',
  'BOARD', 'BOAST', 'BONUS', 'BOOST', 'BOOTH', 'BOUND', 'BRAIN', 'BRAKE', 'BRAND', 'BRASS',
  'BRAVE', 'BREAD', 'BREAK', 'BREED', 'BRICK', 'BRIDE', 'BRIEF', 'BRING', 'BRISK', 'BROAD',
  'BROKE', 'BROOK', 'BROOM', 'BROWN', 'BRUSH', 'BUILD', 'BUILT', 'BUNCH', 'BURST', 'BUYER',
  'CABIN', 'CABLE', 'CAMEL', 'CANAL', 'CANDY', 'CANOE', 'CARGO', 'CARRY', 'CARVE', 'CATCH',
  'CAUSE', 'CEDAR', 'CHAIN', 'CHAIR', 'CHALK', 'CHARM', 'CHART', 'CHASE', 'CHEAP', 'CHECK',
  'CHEEK', 'CHEER', 'CHESS', 'CHEST', 'CHIEF', 'CHILD', 'CHILL', 'CHINA', 'CHIRP', 'CHOIR',
  'CHOSE', 'CIVIL', 'CLAIM', 'CLAMP', 'CLASH', 'CLASS', 'CLEAN', 'CLEAR', 'CLERK', 'CLICK',
  'CLIFF', 'CLIMB', 'CLOCK', 'CLOSE', 'CLOTH', 'CLOUD', 'CLOWN', 'COACH', 'COAST', 'COLOR',
  'COMET', 'COMIC', 'CORAL', 'COUCH', 'COULD', 'COUNT', 'COURT', 'COVER', 'CRACK', 'CRAFT',
  'CRANE', 'CRASH', 'CRATE', 'CRAWL', 'CRAZY', 'CREAM', 'CREEK', 'CRISP', 'CROSS', 'CROWD',
  'CROWN', 'CRUDE', 'CRUSH', 'CRUST', 'CURVE', 'CYCLE', 'DAILY', 'DAIRY', 'DANCE', 'DEALT',
  'DEBUG', 'DELAY', 'DELTA', 'DENSE', 'DEPTH', 'DIARY', 'DIGIT', 'DINER', 'DITCH', 'DIZZY',
  'DOUBT', 'DOUGH', 'DRAFT', 'DRAIN', 'DRAMA', 'DRANK', 'DRAWN', 'DREAM', 'DRESS', 'DRIFT',
  'DRILL', 'DRINK', 'DRIVE', 'DRONE', 'DROVE', 'EAGER', 'EAGLE', 'EARLY', 'EARTH', 'ELBOW',
  'ELDER', 'ELECT', 'ELITE', 'EMPTY', 'ENEMY', 'ENJOY', 'ENTER', 'ENTRY', 'EQUAL', 'EQUIP',
  'ERROR', 'EVENT', 'EVERY', 'EXACT', 'EXIST', 'EXTRA', 'FABLE', 'FAINT', 'FAITH', 'FALSE',
  'FANCY', 'FAULT', 'FAVOR', 'FEAST', 'FENCE', 'FERRY', 'FETCH', 'FEVER', 'FIBER', 'FIELD',
  'FIFTH', 'FIFTY', 'FIGHT', 'FINAL', 'FIRST', 'FIXED', 'FLAME', 'FLASH', 'FLASK', 'FLEET',
  'FLESH', 'FLOAT', 'FLOCK', 'FLOOD', 'FLOOR', 'FLOUR', 'FLUID', 'FLUTE', 'FOCUS', 'FOGGY',
  'FORCE', 'FORGE', 'FORTH', 'FORUM', 'FOUND', 'FRAME', 'FRANK', 'FRESH', 'FRONT', 'FROST',
  'FRUIT', 'FULLY', 'FUNNY', 'GAMER', 'GHOST', 'GIANT', 'GIVEN', 'GLARE', 'GLASS', 'GLEAM',
  'GLIDE', 'GLOBE', 'GLORY', 'GLOVE', 'GOOSE', 'GRACE', 'GRADE', 'GRAIN', 'GRAND', 'GRANT',
  'GRAPE', 'GRAPH', 'GRASP', 'GRASS', 'GRAVE', 'GREAT', 'GREEN', 'GREET', 'GRIEF', 'GRILL',
  'GRIND', 'GROUP', 'GROVE', 'GUARD', 'GUESS', 'GUEST', 'GUIDE', 'GUILT', 'HABIT', 'HAPPY',
  'HARSH', 'HASTE', 'HAVEN', 'HEART', 'HEAVY', 'HEDGE', 'HELLO', 'HENCE', 'HERON', 'HINGE',
  'HOBBY', 'HONEY', 'HONOR', 'HORSE', 'HOTEL', 'HOUND', 'HOUSE', 'HOVER', 'HUMAN', 'HUMOR',
  'HURRY', 'IDEAL', 'IMAGE', 'INDEX', 'INNER', 'INPUT', 'IRONY', 'ISSUE', 'IVORY', 'JELLY',
  'JEWEL', 'JOINT', 'JOLLY', 'JUDGE', 'JUICE', 'KNIFE', 'KNOCK', 'KNOWN', 'LABEL', 'LABOR',
  'LARGE', 'LASER', 'LATER', 'LAUGH', 'LAYER', 'LEARN', 'LEASE', 'LEAST', 'LEAVE', 'LEDGE',
  'LEGAL', 'LEMON', 'LEVEL', 'LEVER', 'LIGHT', 'LIMIT', 'LINEN', 'LIVER', 'LOCAL', 'LODGE',
  'LOGIC', 'LOOSE', 'LOVER', 'LOWER', 'LOYAL', 'LUCKY', 'LUNAR', 'LUNCH', 'LYRIC', 'MAGIC',
  'MAJOR', 'MAKER', 'MANGO', 'MAPLE', 'MARCH', 'MATCH', 'MAYBE', 'MAYOR', 'MEADOW', 'MEDAL',
  'MEDIA', 'MERCY', 'MERGE', 'MERIT', 'MERRY', 'METAL', 'METER', 'MICRO', 'MIGHT', 'MINOR',
  'MIRTH', 'MIXED', 'MODEL', 'MONEY', 'MONTH', 'MORAL', 'MOTOR', 'MOUNT', 'MOUSE', 'MOUTH',
  'MOVIE', 'MUSIC', 'NAKED', 'NAVAL', 'NERVE', 'NEVER', 'NEWER', 'NIGHT', 'NOBLE', 'NOISE',
  'NORTH', 'NOTCH', 'NOVEL', 'NURSE', 'OASIS', 'OCEAN', 'OFFER', 'OFTEN', 'OLIVE', 'ONION',
  'OPERA', 'ORBIT', 'ORDER', 'ORGAN', 'OTHER', 'OTTER', 'OUTER', 'OWNER', 'OXIDE', 'PAINT',
  'PANEL', 'PANIC', 'PAPER', 'PARTY', 'PASTA', 'PATCH', 'PAUSE', 'PEACE', 'PEACH', 'PEARL',
  'PEDAL', 'PENNY', 'PERCH', 'PHASE', 'PHONE', 'PHOTO', 'PIANO', 'PIECE', 'PILOT', 'PINCH',
  'PITCH', 'PIVOT', 'PIXEL', 'PIZZA', 'PLACE', 'PLAIN', 'PLANE', 'PLANT', 'PLATE', 'PLAZA',
  'PLEAD', 'PLUCK', 'PLUMB', 'POINT', 'POLAR', 'PORCH', 'POUND', 'POWER', 'PRESS', 'PRICE',
  'PRIDE', 'PRIME', 'PRINT', 'PRIOR', 'PRIZE', 'PROBE', 'PROOF', 'PROUD', 'PROVE', 'PULSE',
  'PUNCH', 'PUPPY', 'PURSE', 'QUAIL', 'QUEEN', 'QUERY', 'QUEST', 'QUEUE', 'QUICK', 'QUIET',
  'QUILT', 'QUITE', 'QUOTE', 'RADAR', 'RADIO', 'RAINY', 'RAISE', 'RALLY', 'RANCH', 'RANGE',
  'RAPID', 'RATIO', 'REACH', 'REACT', 'READY', 'REALM', 'REBEL', 'REFER', 'RELAX', 'RELAY',
  'REPLY', 'RESET', 'RIDGE', 'RIFLE', 'RIGHT', 'RIGID', 'RIVAL', 'RIVER', 'ROAST', 'ROBIN',
  'ROBOT', 'ROCKY', 'ROOST', 'ROUGH', 'ROUND', 'ROUTE', 'ROYAL', 'RUGBY', 'RULER',
  'RURAL', 'SAINT', 'SALAD', 'SALON', 'SANDY', 'SAUCE', 'SCALE', 'SCARE', 'SCARF', 'SCENE',
  'SCENT', 'SCOPE', 'SCORE', 'SCOUT', 'SCREW', 'SEIZE', 'SENSE', 'SERVE', 'SEVEN', 'SHADE',
  'SHAFT', 'SHAKE', 'SHALL', 'SHAME', 'SHAPE', 'SHARE', 'SHARK', 'SHARP', 'SHEEP', 'SHEER',
  'SHEET', 'SHELF', 'SHELL', 'SHIFT', 'SHINE', 'SHIRT', 'SHOCK', 'SHOOT', 'SHORE', 'SHORT',
  'SHOUT', 'SHOVE', 'SHRUB', 'SIGHT', 'SIGMA', 'SILLY', 'SINCE', 'SIXTH', 'SIXTY', 'SKILL',
  'SKIRT', 'SLATE', 'SLEEP', 'SLICE', 'SLIDE', 'SLOPE', 'SMALL', 'SMART', 'SMILE', 'SMOKE',
  'SNAKE', 'SOLAR', 'SOLID', 'SOLVE', 'SORRY', 'SOUND', 'SOUTH', 'SPACE', 'SPARE', 'SPARK',
  'SPEAK', 'SPEED', 'SPELL', 'SPEND', 'SPICE', 'SPINE', 'SPLIT', 'SPOON', 'SPORT', 'SPRAY',
  'STACK', 'STAFF', 'STAGE', 'STAIR', 'STAKE', 'STALE', 'STAMP', 'STAND', 'STARE', 'START',
  'STATE', 'STEAD', 'STEAK', 'STEAL', 'STEAM', 'STEEL', 'STEEP', 'STEER', 'STERN', 'STICK',
  'STILL', 'STOCK', 'STONE', 'STOOL', 'STORE', 'STORM', 'STORY', 'STOVE', 'STRAP', 'STRAW',
  'STRIP', 'STUDY', 'STUFF', 'STYLE', 'SUGAR', 'SUITE', 'SUNNY', 'SUPER', 'SURGE', 'SWAMP',
  'SWEET', 'SWIFT', 'SWING', 'SWORD', 'TABLE', 'TANGO', 'TASTE', 'TEACH', 'TEMPO', 'TENSE',
  'THEME', 'THERE', 'THICK', 'THING', 'THINK', 'THIRD', 'THORN', 'THOSE', 'THREE', 'THROW',
  'THUMB', 'TIGER', 'TIGHT', 'TIMER', 'TITLE', 'TOAST', 'TODAY', 'TOKEN', 'TONIC', 'TOOTH',
  'TOPIC', 'TORCH', 'TOTAL', 'TOUCH', 'TOUGH', 'TOWER', 'TOXIC', 'TRACE', 'TRACK', 'TRADE',
  'TRAIL', 'TRAIN', 'TRAIT', 'TRASH', 'TREAT', 'TREND', 'TRIAL', 'TRIBE', 'TRICK', 'TROUT',
  'TRUCK', 'TRULY', 'TRUNK', 'TRUST', 'TRUTH', 'TULIP', 'TUNER', 'TURBO', 'TWICE', 'TWIST',
  'ULTRA', 'UNCLE', 'UNDER', 'UNION', 'UNITE', 'UNITY', 'UNTIL', 'UPPER', 'UPSET', 'URBAN',
  'USAGE', 'USHER', 'USUAL', 'VALID', 'VALUE', 'VALVE', 'VAULT', 'VENUE', 'VERSE', 'VIDEO',
  'VIGOR', 'VILLA', 'VIRAL', 'VISIT', 'VITAL', 'VIVID', 'VOCAL', 'VOICE', 'WAGON', 'WAIST',
  'WATCH', 'WATER', 'WEARY', 'WEAVE', 'WEDGE', 'WHALE', 'WHEAT', 'WHEEL', 'WHERE', 'WHICH',
  'WHILE', 'WHITE', 'WHOLE', 'WHOSE', 'WIDEN', 'WIDTH', 'WITCH', 'WOMAN', 'WORLD', 'WORRY',
  'WORSE', 'WORST', 'WORTH', 'WOULD', 'WOUND', 'WRIST', 'WRITE', 'WRONG', 'YACHT', 'YEARN',
  'YIELD', 'YOUNG', 'YOUTH', 'ZEBRA',
].filter(w => w.length === 5)

/**
 * Extra valid 5-letter English guess words (openers, common inflections, everyday terms)
 * accepted during gameplay in addition to ANSWER_WORDS.
 */
export const EXTRA_VALID_WORDS: readonly string[] = [
  'ABACK', 'ABASE', 'ABATE', 'ABBEY', 'ABBOT', 'ABHOR', 'ABIDE', 'ABLED', 'ABODE', 'ABORT',
  'ABUSE', 'ABYSS', 'ACHED', 'ACHES', 'ACIDS', 'ACMES', 'ACRES', 'ACTED', 'ADDED', 'ADDER',
  'ADEPT', 'ADIEU', 'ADMIN', 'ADORE', 'ADORN', 'AFFIX', 'AFIRE', 'AFOOT', 'AFOUL', 'AGATE',
  'AGILE', 'AGING', 'AGLOW', 'AGONY', 'AIDES', 'AILED', 'AIMED', 'AIRED', 'AISLE', 'ALGAE',
  'ALIAS', 'ALLAY', 'ALLEY', 'ALLOT', 'ALLOY', 'ALOFT', 'ALOUD', 'ALPHA', 'ALTAR', 'AMASS',
  'AMAZE', 'AMBLE', 'AMINO', 'AMISS', 'AMUSE', 'ANGST', 'ANIME', 'ANISE', 'ANNEX', 'ANNOY',
  'ANNUL', 'ANODE', 'ANTIC', 'ANVIL', 'AORTA', 'APHID', 'APPLE', 'APRON', 'APTLY', 'ARBOR',
  'ARDOR', 'AREAS', 'ARENA', 'ARMED', 'AROMA', 'AROSE', 'ARRAY', 'ARSON', 'ARTSY', 'ASCOT',
  'ASHEN', 'ASHES', 'ASKED', 'ASKEW', 'ASPEN', 'ASSAY', 'ATONE', 'ATTIC', 'AUNTS', 'AURAS',
  'AVERT', 'AVIAN', 'AWAIT', 'AWFUL', 'AWOKE', 'AXIAL', 'AXIOM', 'AXLES', 'AZURE', 'BABEL',
  'BACKS', 'BACON', 'BADLY', 'BAGEL', 'BAGGY', 'BAKED', 'BALER', 'BALMY', 'BANAL', 'BANDS',
  'BANJO', 'BANKS', 'BARGE', 'BARKS', 'BARNS', 'BARON', 'BASAL', 'BASED', 'BASES', 'BASIL',
  'BASTE', 'BATHS', 'BATON', 'BATTY', 'BAWDY', 'BAYOU', 'BEADS', 'BEADY',
  'BEAMS', 'BEANS', 'BEARS', 'BEATS', 'BEECH', 'BEEFY', 'BEERS', 'BEETS', 'BEFIT', 'BEGAN',
  'BEGAT', 'BEGET', 'BEGUN', 'BELCH', 'BELIE', 'BELLE', 'BELLS', 'BELLY', 'BELTS', 'BENCH',
  'BENDS', 'BERET', 'BERTH', 'BESET', 'BETEL', 'BEVEL', 'BEZEL', 'BIBLE', 'BICEP', 'BIDDY',
  'BIGOT', 'BIKES', 'BILGE', 'BILLS', 'BILLY', 'BINGE', 'BINGO', 'BIOME', 'BIRCH', 'BIRDS',
  'BISON', 'BITES', 'BITTY', 'BLAND', 'BLARE', 'BLEAK', 'BLEAT', 'BLEEP', 'BLIMP', 'BLIPS',
  'BLISS', 'BLITZ', 'BLOAT', 'BLOGS', 'BLOND', 'BLOWN', 'BLOWS', 'BLUER', 'BLUES', 'BLUFF',
  'BLUNT', 'BLURB', 'BLURT', 'BLUSH', 'BOATS', 'BODED', 'BOGGY', 'BOGUS', 'BOILS', 'BOLTS',
  'BOMBS', 'BONDS', 'BONES', 'BONEY', 'BONGO', 'BOOKS', 'BOOMS', 'BOONS', 'BOOTS', 'BOOTY',
  'BOOZE', 'BOOZY', 'BORAX', 'BORED', 'BORER', 'BORNE', 'BOSOM', 'BOSSY', 'BOTCH', 'BOUGH',
  'BOULE', 'BOWEL', 'BOWLS', 'BOXED', 'BOXER', 'BOXES', 'BRACE', 'BRAGS', 'BRAID', 'BRATS',
  'BRAWL', 'BRAWN', 'BREAD', 'BREWS', 'BRIAR', 'BRIBE', 'BRINE', 'BRINK', 'BRINY', 'BROIL',
  'BROOD', 'BROTH', 'BRUNT', 'BRUTE', 'BUCKS', 'BUDDY', 'BUDGE', 'BUFFS', 'BUGGY', 'BUGLE',
  'BULBS', 'BULGE', 'BULKY', 'BULLS', 'BULLY', 'BUMPS', 'BUMPY', 'BUNNY', 'BURLY', 'BURNS',
  'BURNT', 'BURRO', 'BURST', 'BUSED', 'BUSES', 'BUSHY', 'BUSTS', 'BUTCH', 'BUTTE', 'BUXOM',
  'BYLAW', 'BYTES', 'CABAL', 'CABBY', 'CACHE', 'CACTI', 'CADDY', 'CADET', 'CAFES', 'CAGED',
  'CAGES', 'CAGEY', 'CAIRN', 'CAKED', 'CAKES', 'CALLS', 'CALMS', 'CAMPS', 'CANED', 'CANES',
  'CANNY', 'CAPER', 'CAPES', 'CAPUT', 'CARAT', 'CARDS', 'CARED', 'CARER', 'CARES', 'CAROB',
  'CAROL', 'CARTS', 'CASED', 'CASES', 'CASTE', 'CASTS', 'CATER', 'CATTY', 'CAULK', 'CAVED',
  'CAVES', 'CAVIL', 'CEASE', 'CELLO', 'CELLS', 'CENTS', 'CHAFE', 'CHAFF', 'CHARD', 'CHASM',
  'CHATS', 'CHEAT', 'CHEEP', 'CHEFS', 'CHIDE', 'CHILI', 'CHIME', 'CHIMP', 'CHINS', 'CHIPS',
  'CHOCK', 'CHOKE', 'CHOPS', 'CHORD', 'CHORE', 'CHUCK', 'CHUMP', 'CHUNK', 'CHURN', 'CHUTE',
  'CIDER', 'CIGAR', 'CINCH', 'CIRCA', 'CITED', 'CITES', 'CIVET', 'CIVIC', 'CLACK', 'CLAMS',
  'CLANG', 'CLANK', 'CLAPS', 'CLASP', 'CLAWS', 'CLEAN', 'CLEAT', 'CLEFT', 'CLING', 'CLINK',
  'CLIPS', 'CLOAK', 'CLONE', 'CLOTS', 'CLOUT', 'CLOVE', 'CLUBS', 'CLUCK', 'CLUED', 'CLUES',
  'CLUMP', 'CLUNG', 'COALS', 'COATS', 'COCOA', 'CODED', 'CODER', 'CODES', 'COILS', 'COINS',
  'COLDS', 'COLIC', 'COLON', 'COMAS', 'COMBS', 'COMES', 'COMMA', 'CONCH', 'CONDO', 'CONED',
  'CONES', 'CONIC', 'COOKS', 'COOLS', 'COPED', 'COPES', 'CORAL', 'CORDS', 'CORED', 'CORES',
  'CORGI', 'CORKS', 'CORNY', 'CORPS', 'COSTS', 'COUGH', 'COVES', 'CRABS', 'CRAGS', 'CRAMP',
  'CRANK', 'CRASS', 'CRAVE', 'CRAZE', 'CREAK', 'CREDO', 'CREED', 'CREEP', 'CREME', 'CREPE',
  'CREPT', 'CRESS', 'CREST', 'CRIBS', 'CRICK', 'CRIED', 'CRIER', 'CRIES', 'CRIME', 'CRIMP',
  'CROAK', 'CROCK', 'CRONE', 'CRONY', 'CROOK', 'CROPS', 'CROWS', 'CRUEL',
  'CRUMB', 'CRUMP', 'CUBIC', 'CUFFS', 'CULLS', 'CUMIN', 'CUPID', 'CURED', 'CURER', 'CURES',
  'CURIO', 'CURLS', 'CURLY', 'CURRY', 'CURSE', 'CUTER', 'CYBER', 'CYNIC', 'DADDY', 'DAISY',
  'DALLY', 'DANDY', 'DARES', 'DARKS', 'DARTS', 'DATED', 'DATER', 'DATES', 'DATUM', 'DAUNT',
  'DAWNS', 'DAZED', 'DEALS', 'DEANS', 'DEARS', 'DEATH', 'DEBAR', 'DEBIT', 'DEBTS', 'DECAL',
  'DECAY', 'DECKS', 'DECOR', 'DECOY', 'DECRY', 'DEEDS', 'DEEMS', 'DEFER', 'DEIGN', 'DEITY',
  'DELIS', 'DEMON', 'DEMUR', 'DENIM', 'DENTS', 'DEPOT', 'DERBY', 'DESKS', 'DETER', 'DETOX',
  'DEUCE', 'DEVIL', 'DIALS', 'DICEY', 'DIETS', 'DILLY', 'DIMLY', 'DINGO', 'DINGY', 'DIODE',
  'DIRGE', 'DIRTY', 'DISCO', 'DISCS', 'DISHY', 'DISKS', 'DIVED', 'DIVER', 'DIVES', 'DOCKS',
  'DODGE', 'DODGY', 'DOGMA', 'DOING', 'DOLLS', 'DOLLY', 'DOMES', 'DONOR', 'DONUT', 'DOORS',
  'DOPED', 'DOPEY', 'DOSED', 'DOSES', 'DOTTY', 'DOUSE', 'DOVES', 'DOWDY', 'DOWEL', 'DOWNY',
  'DOWRY', 'DOZEN', 'DOZES', 'DRAGS', 'DRAPE', 'DRAWS', 'DREAD', 'DRESS', 'DRIED', 'DRIER',
  'DRIES', 'DRIPS', 'DROOL', 'DROOP', 'DROPS', 'DROSS', 'DROWN', 'DRUGS', 'DRUID', 'DRUMS',
  'DRUNK', 'DRYER', 'DRYLY', 'DUCHY', 'DUCKS', 'DUCKY', 'DUCTS', 'DULLY', 'DUMMY', 'DUMPS',
  'DUMPY', 'DUNCE', 'DUNES', 'DUSKY', 'DUSTS', 'DUSTY', 'DUTCH', 'DUVET', 'DWARF', 'DWELL',
  'DWELT', 'DYING', 'EARLS', 'EARNS', 'EASED', 'EASEL', 'EASER', 'EASES', 'EATEN', 'EATER',
  'EAVES', 'EBONY', 'ECLAT', 'EDGED', 'EDGER', 'EDGES', 'EDICT', 'EDIFY', 'EDITS', 'EERIE',
  'EGRET', 'EIGHT', 'EJECT', 'ELATE', 'ELOPE', 'ELUDE', 'EMAIL', 'EMBED', 'EMBER', 'EMCEE',
  'EMITS', 'ENACT', 'ENDED', 'ENDOW', 'ENEMA', 'ENNUI', 'ENSUE', 'EPOCH', 'EPOXY', 'ERASE',
  'ERECT', 'ERODE', 'ERUPT', 'ESSAY', 'ESTER', 'ETHER', 'ETHIC', 'ETHOS', 'ETUDE', 'EVADE',
  'EVENS', 'EVICT', 'EVOKE', 'EXALT', 'EXCEL', 'EXERT', 'EXILE', 'EXITS', 'EXPEL', 'EXTOL',
  'EXULT', 'EYING', 'FACED', 'FACES', 'FACET', 'FACTS', 'FADED', 'FADES', 'FAILS', 'FAIRY',
  'FAKES', 'FALLS', 'FAMED', 'FANGS', 'FARCE', 'FARED', 'FARES', 'FARMS', 'FASTS', 'FATAL',
  'FATED', 'FATES', 'FATTY', 'FAUNA', 'FAZED', 'FEARS', 'FEATS', 'FECAL', 'FEEDS', 'FEELS',
  'FEIGN', 'FEINT', 'FELLA', 'FELON', 'FEMME', 'FEMUR', 'FERAL', 'FETAL', 'FETID', 'FETUS',
  'FEUDS', 'FICUS', 'FIEND', 'FIERY', 'FILET', 'FILES', 'FILLS', 'FILLY',
  'FILMS', 'FILMY', 'FILTH', 'FINCH', 'FINDS', 'FINED', 'FINER', 'FINES', 'FIRED', 'FIRES',
  'FIRMS', 'FISHY', 'FISTS', 'FIVER', 'FIVES', 'FIXER', 'FIZZY', 'FJORD', 'FLACK', 'FLAGS',
  'FLAIL', 'FLAIR', 'FLAKE', 'FLAKY', 'FLANK', 'FLAPS', 'FLARE', 'FLATS', 'FLAWS', 'FLEAS',
  'FLECK', 'FLEES', 'FLEWS', 'FLICK', 'FLIED', 'FLIER', 'FLIES', 'FLING', 'FLINT', 'FLIPS',
  'FLIRT', 'FLITS', 'FLOES', 'FLOGS', 'FLOPS', 'FLORA', 'FLOSS', 'FLOWN', 'FLOWS', 'FLUFF',
  'FLUKY', 'FLUME', 'FLUNG', 'FLUNK', 'FLUSH', 'FOAMS', 'FOAMY', 'FOCAL', 'FOILS', 'FOLDS',
  'FOLKS', 'FOLLY', 'FONTS', 'FOODS', 'FOOLS', 'FORAY', 'FORDS', 'FORGO', 'FORKS', 'FORMS',
  'FORTE', 'FORTY', 'FOURS', 'FOWLS', 'FOXES', 'FOYER', 'FRAIL', 'FRATS', 'FRAUD', 'FRAYS',
  'FREAK', 'FREED', 'FREER', 'FREES', 'FRIAR', 'FRIED', 'FRIER', 'FRIES', 'FRILL', 'FRISK',
  'FRITZ', 'FROCK', 'FROGS', 'FROND', 'FROTH', 'FROWN', 'FROZE', 'FUDGE', 'FUELS', 'FUGUE',
  'FUMES', 'FUNDS', 'FUNGI', 'FUNKY', 'FURRY', 'FUSED', 'FUSES', 'FUSSY', 'FUZZY', 'GAFFE',
  'GAILY', 'GAINS', 'GALES', 'GAMES', 'GAMMA', 'GAMUT', 'GANGS', 'GAPED', 'GAPES', 'GASES',
  'GASPS', 'GASSY', 'GATED', 'GATES', 'GAUDY', 'GAUGE', 'GAUNT', 'GAUZE', 'GAVEL', 'GAWKY',
  'GAYER', 'GAYLY', 'GAZED', 'GAZER', 'GAZES', 'GEARS', 'GECKO', 'GEEKS', 'GEEKY', 'GEESE',
  'GENES', 'GENIE', 'GENRE', 'GERMS', 'GETUP', 'GIDDY', 'GIFTS', 'GILDS', 'GILLS', 'GIMPY',
  'GIRLS', 'GIRLY', 'GIRTH', 'GIVES', 'GIZMO', 'GLADE', 'GLAND', 'GLAZE', 'GLEAN', 'GLINT',
  'GLITZ', 'GLOAT', 'GLOOM', 'GLOSS', 'GLOWS', 'GLUED', 'GLUES', 'GLUEY', 'GLYPH', 'GNARL',
  'GNASH', 'GNATS', 'GNOME', 'GOADS', 'GOALS', 'GOATS', 'GODLY', 'GOING', 'GOLEM', 'GOLLY',
  'GONAD', 'GONER', 'GOODS', 'GOODY', 'GOOEY', 'GOOFY', 'GORGE', 'GOUGE', 'GOURD', 'GOWNS',
  'GRABS', 'GRAFT', 'GRAIL', 'GRAMS', 'GRATE', 'GRAVY', 'GRAZE', 'GREED', 'GRIDS', 'GRIME',
  'GRIMY', 'GRINS', 'GRIPE', 'GRIPS', 'GRIST', 'GRITS', 'GROAN', 'GROIN', 'GROOM', 'GROPE',
  'GROSS', 'GROUT', 'GROWL', 'GROWN', 'GROWS', 'GRUBS', 'GRUEL', 'GRUFF', 'GRUNT', 'GUANO',
  'GUAVA', 'GUILE', 'GUISE', 'GULCH', 'GULLY', 'GUMBO', 'GUMMY', 'GUPPY', 'GUSTO', 'GUSTY',
  'GYPSY', 'HACKS', 'HAILS', 'HAIRS', 'HAIRY', 'HALTS', 'HALVE', 'HANDS', 'HANDY', 'HANGS',
  'HARDY', 'HAREM', 'HARMS', 'HARPY', 'HARRY', 'HASTY', 'HATCH', 'HATED', 'HATER', 'HATES',
  'HAUNT', 'HAUTE', 'HAWKS', 'HAZEL', 'HEADS', 'HEADY', 'HEALS', 'HEAPS', 'HEARD', 'HEARS',
  'HEATH', 'HEAVE', 'HEELS', 'HEFTY', 'HEIST', 'HELIX', 'HELPS', 'HERBS', 'HERDS', 'HERON',
  'HIDES', 'HIGHS', 'HIKED', 'HIKER', 'HIKES', 'HILLS', 'HILLY', 'HILTS', 'HINDS', 'HINTS',
  'HIPPO', 'HIPPY', 'HIRED', 'HIRES', 'HITCH', 'HIVES', 'HOARD', 'HOIST', 'HOLDS', 'HOLED',
  'HOLES', 'HOLLY', 'HOMER', 'HOMES', 'HONED', 'HONES', 'HONKS', 'HOODS', 'HOOFS', 'HOOKS',
  'HOOPS', 'HOOTS', 'HOPED', 'HOPES', 'HORDE', 'HORNS', 'HORNY', 'HOSED', 'HOSES', 'HOSTS',
  'HOTLY', 'HOURS', 'HOWDY', 'HOWLS', 'HUFFS', 'HUFFY', 'HULLS', 'HUMID', 'HUMPH', 'HUMPS',
  'HUMUS', 'HUNCH', 'HUNKS', 'HUNTS', 'HURLS', 'HURTS', 'HUSKS', 'HUSKY', 'HUSSY', 'HUTCH',
  'HYDRO', 'HYENA', 'HYMEN', 'HYMNS', 'HYPER', 'ICIER', 'ICILY', 'ICING', 'ICONS', 'IDEAS',
  'IDIOM', 'IDIOT', 'IDLER', 'IDLES', 'IDYLL', 'IGLOO', 'ILIAC', 'IMPEL', 'IMPLY', 'INANE',
  'INBOX', 'INCUR', 'INEPT', 'INERT', 'INFER', 'INGOT', 'INLAY', 'INLET', 'INTER', 'INTRO',
  'IONIC', 'IRATE', 'IRKED', 'IRONS', 'ISLET', 'ITEMS', 'ITCHY', 'JACKS', 'JADED', 'JAZZY',
  'JEANS', 'JEEPS', 'JERKS', 'JERKY', 'JESTS', 'JETTY', 'JIFFY', 'JINKS', 'JOINS', 'JOKED',
  'JOKER', 'JOKES', 'JOLTS', 'JOUST', 'JOWLS', 'JUMBO', 'JUMPS', 'JUMPY', 'JUNTA',
  'JUNTO', 'JUROR', 'KAPPA', 'KARMA', 'KAYAK', 'KEBAB', 'KEELS', 'KEEPS', 'KEYED', 'KHAKI',
  'KICKS', 'KILLS', 'KILNS', 'KILTS', 'KINDS', 'KINGS', 'KINKS', 'KINKY', 'KIOSK', 'KITES',
  'KITTY', 'KNACK', 'KNAVE', 'KNEAD', 'KNEED', 'KNEEL', 'KNEES', 'KNELT', 'KNITS', 'KNOBS',
  'KNOLL', 'KNOTS', 'KNOWS', 'KOALA', 'KRILL', 'LACES', 'LACKS', 'LADEN', 'LADLE', 'LAGER',
  'LAKES', 'LAMBS', 'LAMPS', 'LANCE', 'LANDS', 'LANES', 'LANKY', 'LAPEL', 'LAPSE', 'LARCH',
  'LARDS', 'LARKS', 'LARVA', 'LASTS', 'LATCH', 'LATHE', 'LATTE', 'LAUDS', 'LAWNS', 'LAXLY',
  'LEACH', 'LEADS', 'LEAFY', 'LEAKS', 'LEAKY', 'LEANS', 'LEAPS', 'LEAPT', 'LEASH', 'LEERS',
  'LEERY', 'LEFTS', 'LEFTY', 'LEGGY', 'LENDS', 'LEMUR', 'LEPER', 'LIARS', 'LIBEL',
  'LICKS', 'LIEGE', 'LIFTS', 'LIKED', 'LIKEN', 'LIKES', 'LILAC', 'LIMBO', 'LIMBS', 'LIMES',
  'LIMPS', 'LINED', 'LINER', 'LINES', 'LINGO', 'LINKS', 'LIONS', 'LIPID', 'LISTS', 'LITHE',
  'LIVED', 'LIVEN', 'LIVES', 'LLAMA', 'LOADS', 'LOAFS', 'LOAMY', 'LOANS', 'LOATH', 'LOBBY',
  'LOBES', 'LOCKS', 'LOCUS', 'LOFTS', 'LOFTY', 'LOGOS', 'LOLLY', 'LONER', 'LONGS', 'LOOKS',
  'LOOMS', 'LOOPS', 'LOOPY', 'LOOTS', 'LORDS', 'LORRY', 'LOSER', 'LOSES', 'LOTUS', 'LOUSE',
  'LOUSY', 'LOVED', 'LUBED', 'LUCID', 'LUCKS', 'LUMPS', 'LUMPY', 'LUNGE', 'LUNGS', 'LURCH',
  'LURED', 'LURES', 'LURKS', 'LUSTY', 'LYING', 'LYMPH', 'LYNCH', 'MACAW', 'MACHO', 'MACRO',
  'MADAM', 'MADLY', 'MAFIA', 'MAGMA', 'MAIDS', 'MAILS', 'MAIMS', 'MAINS', 'MAIZE', 'MAKES',
  'MALES', 'MALLS', 'MALTS', 'MAMBO', 'MAMMA', 'MAMMY', 'MANGA', 'MANGE', 'MANIA',
  'MANIC', 'MANLY', 'MANOR', 'MARKS', 'MARRY', 'MARSH', 'MASKS', 'MASON', 'MASSE', 'MATED',
  'MATES', 'MATHS', 'MAUVE', 'MAXIM', 'MEALS', 'MEALY', 'MEANS', 'MEANT', 'MEATS', 'MEATY',
  'MECCA', 'MEETS', 'MELON', 'MELTS', 'MEMOS', 'MENDS', 'MENUS', 'MESAS', 'MESSY', 'METED',
  'MEWED', 'MICED', 'MIDGE', 'MIDST', 'MILKS', 'MILKY', 'MILLS', 'MIMES', 'MIMIC', 'MINCE',
  'MINDS', 'MINED', 'MINER', 'MINES', 'MINIM', 'MINTS', 'MINTY', 'MINUS', 'MIRKY', 'MISER',
  'MISSY', 'MISTS', 'MISTY', 'MITER', 'MITTS', 'MOANS', 'MOATS', 'MOCHA', 'MOCKS', 'MODAL',
  'MODES', 'MOGUL', 'MOIST', 'MOLAR', 'MOLDS', 'MOLDY', 'MOLES', 'MOLTS', 'MOMMY', 'MONKS',
  'MOODS', 'MOODY', 'MOONS', 'MOORS', 'MOOSE', 'MOPED', 'MOPES', 'MOSSY', 'MOTEL', 'MOTIF',
  'MOTTO', 'MOULD', 'MOULT', 'MOUND', 'MOURN', 'MOUSY', 'MOVED', 'MOVER', 'MOVES', 'MOWED',
  'MOWER', 'MUCUS', 'MUDDY', 'MUFFS', 'MUGGY', 'MULCH', 'MULES', 'MUMMY', 'MUNCH', 'MURAL',
  'MURKY', 'MUSHY', 'MUSKY', 'MUSTY', 'MUTED', 'MUTES', 'MYRRH', 'MYTHS', 'NABOB', 'NADIR',
  'NAILS', 'NAIVE', 'NAMED', 'NAMES', 'NANNY', 'NAPPY', 'NASAL', 'NASTY', 'NATAL', 'NAVEL',
  'NEARS', 'NEEDS', 'NEEDY', 'NEIGH', 'NERDS', 'NERDY', 'NERVY', 'NESTS', 'NEWLY', 'NEWSY',
  'NICER', 'NICHE', 'NIECE', 'NIFTY', 'NINJA', 'NINNY', 'NINTH', 'NIPPY', 'NITTY', 'NODES',
  'NOISY', 'NOMAD', 'NOOKS', 'NOOSE', 'NORMS', 'NOSED', 'NOSES', 'NOSEY', 'NOTED', 'NOTES',
  'NOUNS', 'NUDGE', 'NULLS', 'NUMBS', 'NYLON', 'NYMPH', 'OAKEN', 'OARED', 'OASES', 'OATHS',
  'OBESE', 'OBEYS', 'OCCUR', 'ODDER', 'ODDLY', 'ODORS', 'OFFAL', 'OGRES', 'OILED', 'OILER',
  'OINKS', 'OLDEN', 'OLDER', 'OMBRE', 'OMEGA', 'OMENS', 'OMITS', 'ONSET', 'OOZES', 'OPALS',
  'OPENS', 'OPTED', 'OPTIC', 'ORALS', 'OUGHT', 'OUNCE', 'OUSTS', 'OUTDO', 'OUTGO', 'OVARY',
  'OVATE', 'OVENS', 'OVERT', 'OVINE', 'OVOID', 'OWING', 'OWLET', 'OZONE', 'PACED', 'PACER',
  'PACES', 'PACKS', 'PACTS', 'PADDY', 'PADRE', 'PAGAN', 'PAGED', 'PAGER', 'PAGES', 'PAILS',
  'PAINS', 'PAIRS', 'PALED', 'PALER', 'PALES', 'PALMS', 'PALSY', 'PANDA', 'PANES', 'PANGS',
  'PANSY', 'PANTS', 'PAPAL', 'PAPAS', 'PARED', 'PARER', 'PARES', 'PARKA', 'PARKS', 'PARRY',
  'PARSE', 'PARTS', 'PASTE', 'PASTY', 'PATHS', 'PATIO', 'PATSY', 'PATTY',
  'PAVED', 'PAVES', 'PAWED', 'PAWNS', 'PAYED', 'PAYEE', 'PAYER', 'PEAKS', 'PEARS', 'PEASE',
  'PECAN', 'PECKS', 'PEEKS', 'PEELS', 'PEEPS', 'PEERS', 'PENAL', 'PENCE', 'PENNE', 'PEONY',
  'PEPPY', 'PERIL', 'PERKS', 'PERKY', 'PESKY', 'PESTO', 'PESTS', 'PETAL', 'PETTY', 'PHONY',
  'PICKS', 'PICKY', 'PIERS', 'PIETY', 'PIGGY', 'PILED', 'PILES', 'PILLS', 'PINED', 'PINES',
  'PINGS', 'PINKY', 'PINTO', 'PINTS', 'PIOUS', 'PIPED', 'PIPER', 'PIPES', 'PITHY', 'PITTY',
  'PIXIE', 'PLAID', 'PLAIT', 'PLANS', 'PLAYS', 'PLEAS', 'PLEAT', 'PLIED', 'PLIER', 'PLIES',
  'PLODS', 'PLOPS', 'PLOTS', 'PLOWS', 'PLOYS', 'PLUGS', 'PLUMP', 'PLUMS', 'PLUNK',
  'PLUSH', 'POACH', 'POEMS', 'POETS', 'POISE', 'POKED', 'POKER', 'POKES', 'POKEY', 'POLES',
  'POLKA', 'POLLS', 'POLYP', 'PONDS', 'POOCH', 'POOLS', 'POPES', 'POPPY', 'PORES', 'PORKY',
  'PORTS', 'POSED', 'POSER', 'POSES', 'POSIT', 'POSSE', 'POSTS', 'POTTY', 'POUCH', 'POULT',
  'POURS', 'POUTS', 'POUTY', 'PRANK', 'PRAWN', 'PRAYS', 'PREEN', 'PREPS', 'PREYS', 'PRICK',
  'PRIED', 'PRIES', 'PRIMP', 'PRISM', 'PRIVY', 'PRODS', 'PRONE', 'PRONG', 'PROPS', 'PROSE',
  'PROWL', 'PROWS', 'PROXY', 'PRUDE', 'PRUNE', 'PSALM', 'PUBIC', 'PUDGY', 'PUFFS', 'PUFFY',
  'PULLS', 'PULPS', 'PULPY', 'PUMPS', 'PUNKS', 'PUNNY', 'PUPAL', 'PUREE', 'PURER', 'PURGE',
  'PUSHY', 'PUTTS', 'PUTTY', 'PYGMY', 'QUACK', 'QUAKE', 'QUAKY', 'QUALM', 'QUARK', 'QUART',
  'QUASH', 'QUASI', 'QUELL', 'QUIRK', 'QUOTA', 'RABBI', 'RABID', 'RACED', 'RACER', 'RACES',
  'RACKS', 'RADII', 'RAFTS', 'RAGED', 'RAGES', 'RAIDS', 'RAILS', 'RAINS', 'RAKED', 'RAKES',
  'RAMEN', 'RAMPS', 'RANGY', 'RANKS', 'RANTS', 'RARER', 'RASPY', 'RATED', 'RATES', 'RATTY',
  'RAVED', 'RAVEN', 'RAVES', 'RAYON', 'RAZOR', 'READS', 'REAMS', 'REAPS', 'REARS', 'REBAR',
  'REBUS', 'REBUT', 'RECAP', 'RECUR', 'RECUT', 'REEDS', 'REEDY', 'REEFS', 'REEKS', 'REELS',
  'REFIT', 'REGAL', 'REHAB', 'REIGN', 'REINS', 'RELIC', 'REMIT', 'RENAL', 'RENDS', 'RENEW',
  'RENTS', 'REPAY', 'REPEL', 'RERUN', 'RESIN', 'RESTS', 'RETCH', 'RETRO', 'RETRY', 'REUSE',
  'REVEL', 'REVUE', 'RHINO', 'RHYME', 'RIDER', 'RIDES', 'RIDGE', 'RIFTS', 'RILED', 'RILES',
  'RINGS', 'RINSE', 'RIOTS', 'RIPEN', 'RIPER', 'RISEN', 'RISER', 'RISES', 'RISKS', 'RISKY',
  'RITES', 'ROACH', 'ROADS', 'ROAMS', 'ROARS', 'ROATE', 'ROBED', 'ROBES', 'ROCKS', 'RODEO',
  'ROGER', 'ROGUE', 'ROLES', 'ROLLS', 'ROMPS', 'ROOFS', 'ROOKS', 'ROOMS', 'ROOMY', 'ROOTS',
  'ROPED', 'ROPES', 'ROSES', 'ROTOR', 'ROUGE', 'ROUSE', 'ROUTS', 'ROVER', 'ROWED', 'ROWER',
  'RUDDY', 'RUDER', 'RUINS', 'RULED', 'RULES', 'RUMBA', 'RUMOR', 'RUNES', 'RUNGS', 'RUNNY',
  'RUNTS', 'RUPEE', 'RUSTS', 'RUSTY', 'SABER', 'SACKS', 'SADLY', 'SAFER', 'SAFES', 'SAGAS',
  'SAGES', 'SAILS', 'SAKES', 'SALES', 'SALLY', 'SALSA', 'SALTS', 'SALTY', 'SALVE', 'SALVO',
  'SAMBA', 'SANDS', 'SANER', 'SAPPY', 'SASSY', 'SATIN', 'SATYR', 'SAUCY', 'SAUNA', 'SAUTE',
  'SAVED', 'SAVER', 'SAVES', 'SAVOR', 'SAVOY', 'SAVVY', 'SCALD', 'SCALP', 'SCALY', 'SCAMP',
  'SCANS', 'SCANT', 'SCARS', 'SCARY', 'SCOFF', 'SCOLD', 'SCONE', 'SCOOP', 'SCORN', 'SCOUR',
  'SCOWL', 'SCRAM', 'SCRAP', 'SCREE', 'SCRUB', 'SCRUM', 'SCUBA', 'SEALS', 'SEAMS', 'SEAMY',
  'SEARS', 'SEATS', 'SEDAN', 'SEEDS', 'SEEDY', 'SEEKS', 'SEEMS', 'SEEPS', 'SEERS', 'SELLS',
  'SEMIS', 'SENDS', 'SEPIA', 'SERIF', 'SERUM', 'SETUP', 'SEVER', 'SEWED', 'SEWER', 'SHACK',
  'SHADY', 'SHAGS', 'SHAKY', 'SHALE', 'SHALT', 'SHANK', 'SHARD', 'SHAVE', 'SHAWL', 'SHEAR',
  'SHEDS', 'SHEEN', 'SHEIK', 'SHIED', 'SHIES', 'SHIMS', 'SHINS', 'SHINY', 'SHIPS', 'SHIRE',
  'SHIRK', 'SHIVA', 'SHOAL', 'SHOES', 'SHONE', 'SHOOK', 'SHOPS', 'SHORN', 'SHOTS', 'SHOWS',
  'SHOWY', 'SHRED', 'SHREW', 'SHUCK', 'SHUNS', 'SHUNT', 'SHUSH', 'SHUTS', 'SHYER', 'SHYLY',
  'SIDED', 'SIDES', 'SIDLE', 'SIEGE', 'SIEVE', 'SIFTS', 'SIGHS', 'SIGNS', 'SILKS', 'SILKY',
  'SILLS', 'SINEW', 'SINGE', 'SINGS', 'SINKS', 'SINUS', 'SIREN', 'SISSY', 'SITED', 'SITES',
  'SIXES', 'SIZED', 'SIZES', 'SKATE', 'SKEIN', 'SKIDS', 'SKIED', 'SKIER', 'SKIES', 'SKIFF',
  'SKIMP', 'SKINS', 'SKIPS', 'SKITS', 'SKULK', 'SKULL', 'SKUNK', 'SLABS', 'SLACK', 'SLAIN',
  'SLANG', 'SLANT', 'SLAPS', 'SLASH', 'SLATS', 'SLAVE', 'SLAYS', 'SLEDS', 'SLEEK', 'SLEET',
  'SLEPT', 'SLICK', 'SLIMS', 'SLIMY', 'SLING', 'SLINK', 'SLIPS', 'SLITS', 'SLOBS',
  'SLOGS', 'SLOOP', 'SLOPS', 'SLOSH', 'SLOTH', 'SLOTS', 'SLOWS', 'SLUGS', 'SLUMP', 'SLUMS',
  'SLUNG', 'SLUNK', 'SLURP', 'SLURS', 'SLUSH', 'SLYLY', 'SMACK', 'SMASH', 'SMEAR', 'SMELL',
  'SMELT', 'SMIRK', 'SMITE', 'SMITH', 'SMOCK', 'SMOKY', 'SMOTE', 'SNACK', 'SNAFU', 'SNAIL',
  'SNAGS', 'SNAPS', 'SNARE', 'SNARL', 'SNEAK', 'SNEER', 'SNIDE', 'SNIFF', 'SNIPE',
  'SNOBS', 'SNOOP', 'SNORE', 'SNORT', 'SNOUT', 'SNOWY', 'SNUBS', 'SNUCK', 'SNUFF', 'SOAKS',
  'SOAPS', 'SOAPY', 'SOARE', 'SOARS', 'SOBER', 'SOCKS', 'SODAS', 'SOFAS', 'SOGGY', 'SOILS',
  'SOLES', 'SOLOS', 'SONAR', 'SONGS', 'SONIC', 'SOOTH', 'SOOTY', 'SORES', 'SORTS', 'SOULS',
  'SOUPS', 'SOUPY', 'SOURS', 'SOWED', 'SPADE', 'SPANK', 'SPANS', 'SPARS', 'SPASM', 'SPATE',
  'SPAWN', 'SPEAR', 'SPECK', 'SPECS', 'SPELT', 'SPERM', 'SPICY', 'SPIED', 'SPIEL', 'SPIES',
  'SPIKE', 'SPIKY', 'SPILL', 'SPILT', 'SPINS', 'SPIRE', 'SPITE', 'SPITS', 'SPLAT', 'SPOIL',
  'SPOKE', 'SPOOF', 'SPOOK', 'SPOOL', 'SPORE', 'SPOTS', 'SPOUT', 'SPREE', 'SPRIG', 'SPUDS',
  'SPUNK', 'SPURN', 'SPURT', 'SQUAB', 'SQUAD', 'SQUAT', 'SQUIB', 'SQUID', 'STABS', 'STAGS',
  'STAID', 'STAIN', 'STALK', 'STALL', 'STANK', 'STARS', 'STASH', 'STATS', 'STAVE', 'STAYS',
  'STEIN', 'STEMS', 'STEPS', 'STEWS', 'STIFF', 'STILT', 'STING', 'STINK', 'STINT', 'STOIC',
  'STOKE', 'STOLE', 'STOMP', 'STONY', 'STOOD', 'STOPS', 'STORK', 'STOUT', 'STRAW', 'STRAY',
  'STRUT', 'STUBS', 'STUCK', 'STUDS', 'STUMP', 'STUNG', 'STUNK', 'STUNS', 'STUNT', 'STYES',
  'SUAVE', 'SUING', 'SULKS', 'SULKY', 'SULLY', 'SUMAC', 'SUMPS', 'SUNKS', 'SURER',
  'SURFS', 'SURLY', 'SUSHI', 'SWABS', 'SWAGS', 'SWAIN', 'SWAMI', 'SWANS', 'SWAPS', 'SWARM',
  'SWASH', 'SWATH', 'SWATS', 'SWAYS', 'SWEAR', 'SWEAT', 'SWEEP', 'SWELL', 'SWEPT', 'SWIGS',
  'SWILL', 'SWIMS', 'SWINE', 'SWIPE', 'SWIRL', 'SWISH', 'SWOON', 'SWOOP', 'SWORN', 'SWUNG',
  'SYNOD', 'SYRUP', 'TABBY', 'TABOO', 'TACIT', 'TACKS', 'TACKY', 'TACOS', 'TAILS', 'TAINT',
  'TAKEN', 'TAKER', 'TAKES', 'TALES', 'TALKS', 'TALLY', 'TALON', 'TAMED', 'TAMER', 'TAMES',
  'TANGY', 'TANKS', 'TAPED', 'TAPER', 'TAPES', 'TARDY', 'TAROT', 'TARTS', 'TASKS', 'TASTY',
  'TATTY', 'TAUNT', 'TAWNY', 'TAXED', 'TAXES', 'TAXIS', 'TEAMS', 'TEARS', 'TEARY', 'TEASE',
  'TEDDY', 'TEENS', 'TEENY', 'TEETH', 'TELLS', 'TEMPS', 'TEMPT', 'TENDS', 'TENET', 'TENOR',
  'TENTH', 'TENTS', 'TEPEE', 'TEPID', 'TERMS', 'TERSE', 'TESTS', 'TESTY', 'TEXTS', 'THANK',
  'THAWS', 'THEFT', 'THEIR', 'THEMS', 'THESE', 'THETA', 'THICK', 'THIEF', 'THIGH', 'THINS',
  'THONG', 'THOSE', 'THREE', 'THREW', 'THROB', 'THRUM', 'THUDS', 'THUGS', 'THUMP', 'THYME',
  'TIARA', 'TIBIA', 'TICKS', 'TIDAL', 'TIDES', 'TIDY', 'TIERS', 'TILDE', 'TILED', 'TILES',
  'TILLS', 'TILTS', 'TIMED', 'TIMES', 'TIMID', 'TINES', 'TINGE', 'TINTS', 'TIPSY', 'TIRED',
  'TIRES', 'TOADS', 'TOAST', 'TOGAS', 'TOILS', 'TOLDS', 'TOLLS', 'TOMBS', 'TOMES', 'TONAL',
  'TONED', 'TONER', 'TONES', 'TONGS', 'TOOLS', 'TOPAZ', 'TOPPY', 'TORSO', 'TORUS', 'TOTEM',
  'TOURS', 'TOUTS', 'TOWED', 'TOWEL', 'TOWNS', 'TOXIN', 'TRACT', 'TRAMS', 'TRAPS', 'TREAD',
  'TREES', 'TREKS', 'TRICE', 'TRIED', 'TRIER', 'TRIES', 'TRILL', 'TRIMS', 'TRIOS', 'TRIPE',
  'TRIPS', 'TRITE', 'TROLL', 'TROOP', 'TROPE', 'TROTS', 'TROVE', 'TRUCE', 'TRUER', 'TRUMP',
  'TRUSS', 'TUBAS', 'TUBED', 'TUBER', 'TUBES', 'TUCKS', 'TUFTS', 'TUMMY', 'TUMOR', 'TUNED',
  'TUNES', 'TUNIC', 'TURFS', 'TURNS', 'TUTOR', 'TWAIN', 'TWANG', 'TWEAK', 'TWEED', 'TWEET',
  'TWIGS', 'TWILL', 'TWINE', 'TWINS', 'TWIRL', 'TYING', 'UDDER', 'ULCER', 'UMBRA', 'UNARM',
  'UNBOX', 'UNCAP', 'UNCUT', 'UNDID', 'UNDUE', 'UNFED', 'UNFIT', 'UNIFY', 'UNLIT', 'UNMET',
  'UNSET', 'UNTIE', 'UNWED', 'UNZIP', 'UPEND', 'URGED', 'URGES', 'URINE', 'USERS', 'USURP',
  'UTTER', 'VAGUE', 'VALES', 'VALET', 'VAMPS', 'VANES', 'VAPID', 'VAPOR', 'VASES', 'VAUNT',
  'VEERS', 'VEGAN', 'VEILS', 'VEINS', 'VENOM', 'VENTS', 'VERBS', 'VERGE', 'VERSO', 'VEXED',
  'VEXES', 'VIALS', 'VIBES', 'VICAR', 'VICES', 'VIEWS', 'VIGIL', 'VINES', 'VINYL', 'VIOLA',
  'VIPER', 'VIRUS', 'VISOR', 'VISTA', 'VIXEN', 'VODKA', 'VOGUE', 'VOIDS', 'VOLTS', 'VOMIT',
  'VOTED', 'VOTER', 'VOTES', 'VOUCH', 'VOWED', 'VOWEL', 'VYING', 'WACKY', 'WADED', 'WADER',
  'WADES', 'WAFER', 'WAGED', 'WAGER', 'WAGES', 'WAIFS', 'WAILS', 'WAITS', 'WAIVE', 'WAKED',
  'WAKEN', 'WAKES', 'WALKS', 'WALLS', 'WALTZ', 'WANDS', 'WANED', 'WANES', 'WANTS', 'WARDS',
  'WARES', 'WARMS', 'WARNS', 'WARPS', 'WARTS', 'WARTY', 'WASHY', 'WASPS', 'WASTE', 'WATTS',
  'WAVED', 'WAVER', 'WAVES', 'WAXED', 'WAXES', 'WEARS', 'WEEDS', 'WEEDY', 'WEEKS', 'WEEPS',
  'WEIGH', 'WEIRD', 'WELCH', 'WELDS', 'WELLS', 'WELSH', 'WELTS', 'WETLY', 'WHACK', 'WHARF',
  'WHIFF', 'WHIMS', 'WHINE', 'WHINY', 'WHIPS', 'WHIRL', 'WHISK', 'WHIZZ', 'WHOOP', 'WICKS',
  'WIDER', 'WIDOW', 'WIELD', 'WIGHT', 'WILDS', 'WILES', 'WILLS', 'WIMPY', 'WINCE', 'WINCH',
  'WINDS', 'WINDY', 'WINED', 'WINES', 'WINGS', 'WINKS', 'WIPED', 'WIPER', 'WIPES', 'WIRED',
  'WIRES', 'WISER', 'WISPY', 'WITTY', 'WOKEN', 'WOLFS', 'WOODS', 'WOODY', 'WOOED', 'WOOER',
  'WOOZY', 'WORDS', 'WORDY', 'WORKS', 'WORMS', 'WORMY', 'WOVEN', 'WRACK', 'WRAPS', 'WRATH',
  'WREAK', 'WRECK', 'WREST', 'WRING', 'WRYLY', 'YARDS', 'YARNS', 'YAWNS', 'YEARS', 'YEAST',
  'YELLS', 'YOKEL', 'YOLKS', 'YUMMY', 'ZESTY', 'ZILCH', 'ZINCS',
  'ZONAL', 'ZONED', 'ZONES', 'ZOOMS',
].filter(w => w.length === 5)

export const VALID_GUESSES: ReadonlySet<string> = new Set([
  ...ANSWER_WORDS,
  ...EXTRA_VALID_WORDS,
])

const WORD_REGEX = /^[A-Z]{5}$/
const SINGLE_LETTER_REGEX = /^[A-Z]$/
const DATE_KEY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/

export function normalizeWord(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  return raw.trim().toUpperCase()
}

export function normalizeLetter(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const upper = raw.trim().toUpperCase()
  return SINGLE_LETTER_REGEX.test(upper) ? upper : null
}

export function isValidWordFormat(word: unknown): word is string {
  return typeof word === 'string' && WORD_REGEX.test(word)
}

export function isValidWord(
  raw: unknown,
  validGuesses: ReadonlySet<string> = VALID_GUESSES,
): boolean {
  const normalized = normalizeWord(raw)
  return isValidWordFormat(normalized) && validGuesses.has(normalized)
}

/**
 * Two-pass duplicate-letter evaluation rule:
 * 1) Mark exact positional matches as 'correct' and tally remaining target letters.
 * 2) Mark remaining letters as 'present' only up to the remaining tally, else 'absent'.
 * Returns null for invalid inputs.
 */
export function evaluateGuess(guessRaw: unknown, targetRaw: unknown): LetterState[] | null {
  const guess = normalizeWord(guessRaw)
  const target = normalizeWord(targetRaw)
  if (!isValidWordFormat(guess) || !isValidWordFormat(target)) {
    return null
  }

  const states: LetterState[] = new Array(WORD_LENGTH).fill('absent')
  const remaining: Record<string, number> = {}

  // Pass 1: exact matches
  for (let i = 0; i < WORD_LENGTH; i++) {
    if (guess[i] === target[i]) {
      states[i] = 'correct'
    } else {
      const ch = target[i]
      remaining[ch] = (remaining[ch] ?? 0) + 1
    }
  }

  // Pass 2: present (misplaced) matches bounded by remaining counts
  for (let i = 0; i < WORD_LENGTH; i++) {
    if (states[i] === 'correct') continue
    const ch = guess[i]
    const count = remaining[ch] ?? 0
    if (count > 0) {
      states[i] = 'present'
      remaining[ch] = count - 1
    }
  }

  return states
}

const KEY_PRIORITY: Record<KeyState, number> = {
  unused: 0,
  absent: 1,
  present: 2,
  correct: 3,
}

export function getKeyboardStates(guesses: readonly EvaluatedGuess[]): Record<string, KeyState> {
  const map: Record<string, KeyState> = {}
  for (let code = 65; code <= 90; code++) {
    map[String.fromCharCode(code)] = 'unused'
  }
  for (const row of guesses) {
    if (!row || typeof row.word !== 'string' || !Array.isArray(row.states)) continue
    const len = Math.min(row.word.length, row.states.length, WORD_LENGTH)
    for (let i = 0; i < len; i++) {
      const ch = row.word[i].toUpperCase()
      const state = row.states[i]
      if (!SINGLE_LETTER_REGEX.test(ch)) continue
      if (state !== 'correct' && state !== 'present' && state !== 'absent') continue
      if (KEY_PRIORITY[state] > KEY_PRIORITY[map[ch]]) {
        map[ch] = state
      }
    }
  }
  return map
}

export function isValidDateKey(dateKey: unknown): dateKey is string {
  if (typeof dateKey !== 'string') return false
  const match = DATE_KEY_REGEX.exec(dateKey)
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false
  if (month < 1 || month > 12 || day < 1 || day > 31) return false
  const d = new Date(Date.UTC(year, month - 1, day))
  return (
    d.getUTCFullYear() === year &&
    d.getUTCMonth() === month - 1 &&
    d.getUTCDate() === day
  )
}

export function getDateKey(date: Date = new Date()): string {
  if (!(date instanceof Date) || !Number.isFinite(date.getTime())) {
    return EPOCH_DATE_KEY
  }
  const y = String(date.getFullYear()).padStart(4, '0')
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function dateKeyToUtcDays(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number)
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000)
}

export function getDayNumber(dateKey: string): number {
  const safeKey = isValidDateKey(dateKey) ? dateKey : EPOCH_DATE_KEY
  return dateKeyToUtcDays(safeKey) - dateKeyToUtcDays(EPOCH_DATE_KEY) + 1
}

function fnv1aHash(str: string): number {
  let hash = 0x811c9dc5
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return hash >>> 0
}

/**
 * Deterministically picks the daily target word for a given YYYY-MM-DD key.
 * Falls back to EPOCH_DATE_KEY when dateKey is invalid.
 */
export function getDailyWord(
  dateKey: string,
  answerWords: readonly string[] = ANSWER_WORDS,
): string {
  const safeKey = isValidDateKey(dateKey) ? dateKey : EPOCH_DATE_KEY
  const list = answerWords.length > 0 ? answerWords : ANSWER_WORDS
  const hash = fnv1aHash(`word-guess:${safeKey}`)
  return list[hash % list.length]
}

export function pickRandomWord(
  rng: () => number = Math.random,
  answerWords: readonly string[] = ANSWER_WORDS,
): string {
  const list = answerWords.length > 0 ? answerWords : ANSWER_WORDS
  let value: number
  try {
    value = typeof rng === 'function' ? rng() : Math.random()
  } catch {
    value = Math.random()
  }
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    value = 0
  }
  const clamped = Math.min(Math.max(value, 0), 0.999999999999)
  return list[Math.floor(clamped * list.length)]
}

/**
 * Hard mode validation: every revealed 'correct' letter must stay at its exact
 * position, and every revealed 'present' / 'correct' count from prior rows must
 * be present in the new guess.
 */
export function validateHardModeGuess(
  guess: string,
  previousGuesses: readonly EvaluatedGuess[],
): GuessFeedback | null {
  for (const prev of previousGuesses) {
    // 1) Positional 'correct' checks
    for (let i = 0; i < WORD_LENGTH; i++) {
      if (prev.states[i] === 'correct' && guess[i] !== prev.word[i]) {
        return {
          code: 'hard-mode-correct',
          position: i + 1,
          letter: prev.word[i],
        }
      }
    }

    // 2) Required letter multiplicity checks (correct + present in prev row)
    const requiredCounts: Record<string, number> = {}
    for (let i = 0; i < WORD_LENGTH; i++) {
      if (prev.states[i] === 'correct' || prev.states[i] === 'present') {
        const ch = prev.word[i]
        requiredCounts[ch] = (requiredCounts[ch] ?? 0) + 1
      }
    }
    const guessCounts: Record<string, number> = {}
    for (let i = 0; i < WORD_LENGTH; i++) {
      const ch = guess[i]
      guessCounts[ch] = (guessCounts[ch] ?? 0) + 1
    }
    for (const [letter, needed] of Object.entries(requiredCounts)) {
      if ((guessCounts[letter] ?? 0) < needed) {
        return {
          code: 'hard-mode-present',
          letter,
          count: needed,
        }
      }
    }
  }
  return null
}

export function createGameState(options: CreateGameOptions = {}): GameState {
  const mode: GameMode = options.mode === 'random' ? 'random' : 'daily'
  const dateKey = isValidDateKey(options.dateKey) ? options.dateKey : getDateKey()
  const dayNumber = getDayNumber(dateKey)
  const answerWords = options.answerWords && options.answerWords.length > 0
    ? options.answerWords
    : ANSWER_WORDS

  const explicitTarget = normalizeWord(options.target)
  const target = isValidWordFormat(explicitTarget)
    ? explicitTarget
    : mode === 'daily'
      ? getDailyWord(dateKey, answerWords)
      : pickRandomWord(options.rng, answerWords)

  return {
    mode,
    target,
    dateKey,
    dayNumber,
    guesses: [],
    currentInput: '',
    status: 'playing',
    hardMode: Boolean(options.hardMode),
    lastFeedback: null,
  }
}

export function inputLetter(state: GameState, rawLetter: unknown): GameState {
  if (state.status !== 'playing') return state
  if (state.currentInput.length >= WORD_LENGTH) return state
  const letter = normalizeLetter(rawLetter)
  if (!letter) return state
  return {
    ...state,
    currentInput: state.currentInput + letter,
    lastFeedback: null,
  }
}

export function deleteLetter(state: GameState): GameState {
  if (state.status !== 'playing') return state
  if (state.currentInput.length === 0) return state
  return {
    ...state,
    currentInput: state.currentInput.slice(0, -1),
    lastFeedback: null,
  }
}

export function setHardMode(state: GameState, enabled: boolean): GameState {
  if (state.status !== 'playing') return state
  if (state.guesses.length > 0) return state
  if (state.hardMode === Boolean(enabled)) return state
  return {
    ...state,
    hardMode: Boolean(enabled),
    lastFeedback: null,
  }
}

export function submitGuess(state: GameState, options: SubmitOptions = {}): SubmitResult {
  if (state.status !== 'playing') {
    return {
      state,
      accepted: false,
      feedback: { code: 'game-over' },
    }
  }

  const guess = normalizeWord(state.currentInput)
  if (guess.length !== WORD_LENGTH) {
    const feedback: GuessFeedback = { code: 'invalid-length' }
    return {
      state: { ...state, lastFeedback: feedback },
      accepted: false,
      feedback,
    }
  }

  if (!isValidWordFormat(guess)) {
    const feedback: GuessFeedback = { code: 'invalid-chars' }
    return {
      state: { ...state, lastFeedback: feedback },
      accepted: false,
      feedback,
    }
  }

  const strictDictionary = options.strictDictionary !== false
  const validGuesses = options.validGuesses ?? VALID_GUESSES
  if (strictDictionary && !validGuesses.has(guess)) {
    const feedback: GuessFeedback = { code: 'not-in-word-list' }
    return {
      state: { ...state, lastFeedback: feedback },
      accepted: false,
      feedback,
    }
  }

  if (state.hardMode && state.guesses.length > 0) {
    const hardErr = validateHardModeGuess(guess, state.guesses)
    if (hardErr) {
      return {
        state: { ...state, lastFeedback: hardErr },
        accepted: false,
        feedback: hardErr,
      }
    }
  }

  const states = evaluateGuess(guess, state.target)
  if (!states) {
    const feedback: GuessFeedback = { code: 'invalid-chars' }
    return {
      state: { ...state, lastFeedback: feedback },
      accepted: false,
      feedback,
    }
  }

  const nextGuesses: EvaluatedGuess[] = [...state.guesses, { word: guess, states }]
  const won = states.every(s => s === 'correct')
  const lost = !won && nextGuesses.length >= MAX_ATTEMPTS
  const nextStatus: GameStatus = won ? 'won' : lost ? 'lost' : 'playing'

  return {
    state: {
      ...state,
      guesses: nextGuesses,
      currentInput: '',
      status: nextStatus,
      lastFeedback: null,
    },
    accepted: true,
    feedback: null,
  }
}

export function createEmptyStats(): SessionStats {
  return {
    played: 0,
    won: 0,
    currentStreak: 0,
    maxStreak: 0,
    distribution: [0, 0, 0, 0, 0, 0],
  }
}

export function recordGameResult(
  stats: SessionStats,
  status: GameStatus,
  attempts: number,
): SessionStats {
  if (status !== 'won' && status !== 'lost') return stats
  if (!Number.isInteger(attempts) || attempts < 1 || attempts > MAX_ATTEMPTS) return stats

  const nextDistribution: [number, number, number, number, number, number] = [...stats.distribution]
  const played = stats.played + 1

  if (status === 'won') {
    const won = stats.won + 1
    const currentStreak = stats.currentStreak + 1
    const maxStreak = Math.max(stats.maxStreak, currentStreak)
    nextDistribution[attempts - 1] += 1
    return {
      played,
      won,
      currentStreak,
      maxStreak,
      distribution: nextDistribution,
    }
  }

  return {
    played,
    won: stats.won,
    currentStreak: 0,
    maxStreak: stats.maxStreak,
    distribution: nextDistribution,
  }
}

export function getWinRate(stats: SessionStats): number {
  if (!Number.isFinite(stats.played) || stats.played <= 0) return 0
  if (!Number.isFinite(stats.won) || stats.won <= 0) return 0
  return Math.min(100, Math.round((stats.won / stats.played) * 100))
}

export function buildShareText(state: GameState, options: ShareTextOptions = {}): string {
  const title = options.title ?? 'Word Guess'
  const modeText =
    state.mode === 'daily'
      ? `${options.dailyLabel ?? 'Daily'} #${state.dayNumber}`
      : options.randomLabel ?? 'Random'
  const scoreText = state.status === 'won' ? `${state.guesses.length}/${MAX_ATTEMPTS}` : `X/${MAX_ATTEMPTS}`
  const hardSuffix = state.hardMode ? (options.hardModeSuffix ?? '*') : ''
  const highContrast = Boolean(options.highContrast)

  const greenSquare = highContrast ? '🟧' : '🟩'
  const yellowSquare = highContrast ? '🟦' : '🟨'
  const graySquare = '⬛'

  const rows = state.guesses.map(g =>
    g.states
      .map(s => (s === 'correct' ? greenSquare : s === 'present' ? yellowSquare : graySquare))
      .join(''),
  )

  return [`${title} ${modeText} ${scoreText}${hardSuffix}`, '', ...rows].join('\n')
}
