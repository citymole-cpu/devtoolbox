import { lazy } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { Layout } from './components/Layout'

// Lazy load all tool pages
const Home = lazy(() => import('./pages/Home'))

// JSON Tools
const JsonFormatter = lazy(() => import('./pages/json/JsonFormatter'))
const JsonTreeView = lazy(() => import('./pages/json/JsonTreeView'))
const JsonMinifyEscape = lazy(() => import('./pages/json/JsonMinifyEscape'))
const JsonMock = lazy(() => import('./pages/json/MockGenerator'))
const JsonEscape = lazy(() => import('./pages/json/JsonEscape'))
const JsonPath = lazy(() => import('./pages/json/JsonPath'))
const JsonDiff = lazy(() => import('./pages/json/JsonDiff'))
const JsonToTypescript = lazy(() => import('./pages/json/JsonToTypescript'))
const JsonToGo = lazy(() => import('./pages/json/JsonToGo'))
const JsonToJava = lazy(() => import('./pages/json/JsonToJava'))
const JsonToCSharp = lazy(() => import('./pages/json/JsonToCSharp'))
const JsonToRust = lazy(() => import('./pages/json/JsonToRust'))
const JsonToPython = lazy(() => import('./pages/json/JsonToPython'))
const JsonToZod = lazy(() => import('./pages/json/JsonToZod'))
const JsonSchema = lazy(() => import('./pages/json/JsonSchema'))

// Convert Tools
const CurlToCode = lazy(() => import('./pages/convert/CurlToCode'))
const DockerRunToCompose = lazy(() => import('./pages/convert/DockerRunToCompose'))
const JsonToSql = lazy(() => import('./pages/convert/JsonToSql'))
const SqlInClauseGenerator = lazy(() => import('./pages/convert/SqlInClauseGenerator'))
const CsvToSqlInsertGenerator = lazy(() => import('./pages/convert/CsvToSqlInsertGenerator'))
const DotenvExampleGenerator = lazy(() => import('./pages/convert/DotenvExampleGenerator'))
const HtmlMarkdown = lazy(() => import('./pages/convert/HtmlMarkdown'))
const MarkdownToHtml = lazy(() => import('./pages/convert/MarkdownToHtml'))
const HtmlToJsx = lazy(() => import('./pages/convert/HtmlToJsx'))
const ConvertJsonToTypescript = lazy(() => import('./pages/convert/JsonToTypescript'))
const JsonYaml = lazy(() => import('./pages/convert/JsonYaml'))
const JsonXml = lazy(() => import('./pages/convert/JsonXml'))
const JsonCsv = lazy(() => import('./pages/convert/JsonCsv'))
const JsonToExcel = lazy(() => import('./pages/convert/JsonToExcel'))
const JsonToMarkdownTable = lazy(() => import('./pages/convert/JsonToMarkdownTable'))
const CsvToMarkdownTable = lazy(() => import('./pages/convert/CsvToMarkdownTable'))
const JsonToml = lazy(() => import('./pages/convert/JsonToml'))
const PropertiesJson = lazy(() => import('./pages/convert/PropertiesJson'))
const Radix = lazy(() => import('./pages/convert/Radix'))
const BaseConverter = lazy(() => import('./pages/convert/BaseConverter'))
const RomanNumeralConverter = lazy(() => import('./pages/convert/RomanNumeralConverter'))
const TimestampConverter = lazy(() => import('./pages/convert/TimestampConverter'))
const DiscordTimestampGenerator = lazy(() => import('./pages/convert/DiscordTimestampGenerator'))
const TimezoneConverter = lazy(() => import('./pages/convert/TimezoneConverter'))
const RmbCapital = lazy(() => import('./pages/convert/RmbCapital'))
const CurrencyCapital = lazy(() => import('./pages/convert/CurrencyCapital'))
const QueryString = lazy(() => import('./pages/convert/QueryString'))

// Network Tools
const HttpClient = lazy(() => import('./pages/net/HttpClient'))
const CidrCalc = lazy(() => import('./pages/net/CidrCalc'))
const WebSocketTester = lazy(() => import('./pages/net/WebSocketTester'))
const RobotsGenerator = lazy(() => import('./pages/net/RobotsGenerator'))
const SitemapGenerator = lazy(() => import('./pages/net/SitemapGenerator'))
const MetaTagsGenerator = lazy(() => import('./pages/net/MetaTagsGenerator'))
const Htpasswd = lazy(() => import('./pages/net/Htpasswd'))
const DnsLookup = lazy(() => import('./pages/net/DnsLookup'))
const IpLookup = lazy(() => import('./pages/net/IpLookup'))
const UrlParser = lazy(() => import('./pages/net/UrlParser'))
const UtmBuilder = lazy(() => import('./pages/net/UtmBuilder'))
const NginxReverseProxyGenerator = lazy(() => import('./pages/net/NginxReverseProxyGenerator'))
const CspHeaderGenerator = lazy(() => import('./pages/net/CspHeaderGenerator'))
const MacAddressGenerator = lazy(() => import('./pages/net/MacAddressGenerator'))
const Ipv6Converter = lazy(() => import('./pages/net/Ipv6Converter'))
const DownloadTimeCalculator = lazy(() => import('./pages/net/DownloadTimeCalculator'))

// Encode Tools
const Base64 = lazy(() => import('./pages/encode/Base64'))
const Base32Base58 = lazy(() => import('./pages/encode/Base32Base58'))
const UrlEncode = lazy(() => import('./pages/encode/UrlEncode'))
const Unicode = lazy(() => import('./pages/encode/Unicode'))
const HtmlEntities = lazy(() => import('./pages/encode/HtmlEntities'))
const Jwt = lazy(() => import('./pages/encode/Jwt'))
const JwtGenerator = lazy(() => import('./pages/encode/JwtGenerator'))
const Morse = lazy(() => import('./pages/encode/Morse'))

// Crypto Tools
const Md5 = lazy(() => import('./pages/crypto/Md5'))
const Sha = lazy(() => import('./pages/crypto/Sha'))
const Hmac = lazy(() => import('./pages/crypto/Hmac'))
const Aes = lazy(() => import('./pages/crypto/Aes'))
const Des = lazy(() => import('./pages/crypto/Des'))
const Rsa = lazy(() => import('./pages/crypto/Rsa'))
const Crc32 = lazy(() => import('./pages/crypto/Crc32'))
const Uuid = lazy(() => import('./pages/crypto/Uuid'))
const FileHash = lazy(() => import('./pages/crypto/FileHash'))
const SriHash = lazy(() => import('./pages/crypto/SriHash'))
const PasswordStrength = lazy(() => import('./pages/crypto/PasswordStrength'))
const Bcrypt = lazy(() => import('./pages/crypto/Bcrypt'))
const TotpGenerator = lazy(() => import('./pages/crypto/TotpGenerator'))
const UuidGenerator = lazy(() => import('./pages/dev/UuidGenerator'))
const NanoidUlidGenerator = lazy(() => import('./pages/crypto/NanoidUlidGenerator'))

// Format Tools
const HtmlFormat = lazy(() => import('./pages/format/HtmlFormat'))
const CssFormat = lazy(() => import('./pages/format/CssFormat'))
const CssGenerator = lazy(() => import('./pages/format/CssGenerator'))
const CssVisualGenerator = lazy(() => import('./pages/format/CssVisualGenerator'))
const JsFormat = lazy(() => import('./pages/format/JsFormat'))
const CodeMinifier = lazy(() => import('./pages/format/Minifier'))
const CodeFormatUniversal = lazy(() => import('./pages/format/CodeFormatUniversal'))
const HeaderCookieFormat = lazy(() => import('./pages/format/HeaderCookieFormat'))
const SqlFormat = lazy(() => import('./pages/format/SqlFormat'))
const XmlFormat = lazy(() => import('./pages/format/XmlFormat'))

// CSS Layout Tools
const FlexboxGenerator = lazy(() => import('./pages/css/FlexboxGenerator'))
const GridGenerator = lazy(() => import('./pages/css/GridGenerator'))
const CssGradientGenerator = lazy(() => import('./pages/css/CssGradientGenerator'))
const CssEasingGenerator = lazy(() => import('./pages/css/CssEasingGenerator'))
const BoxShadowGenerator = lazy(() => import('./pages/css/BoxShadowGenerator'))
const ColorPaletteGenerator = lazy(() => import('./pages/css/ColorPaletteGenerator'))
const CssClampGenerator = lazy(() => import('./pages/css/CssClampGenerator'))
const CssBorderRadiusGenerator = lazy(() => import('./pages/css/CssBorderRadiusGenerator'))

// Text Tools
const TextDiff = lazy(() => import('./pages/text/TextDiff'))
const TextReplace = lazy(() => import('./pages/text/TextReplace'))
const IdCardValidator = lazy(() => import('./pages/text/IdCardValidator'))
const TextArrange = lazy(() => import('./pages/text/TextArrange'))
const AsciiArt = lazy(() => import('./pages/text/AsciiArt'))
const Pinyin = lazy(() => import('./pages/text/Pinyin'))
const RegexTester = lazy(() => import('./pages/text/RegexTester'))
const TextStats = lazy(() => import('./pages/text/TextStats'))
const BatchProcess = lazy(() => import('./pages/text/BatchProcess'))
const TextSort = lazy(() => import('./pages/text/TextSort'))
const Markdown = lazy(() => import('./pages/text/Markdown'))
const CaseConverter = lazy(() => import('./pages/text/CaseConverter'))
const ChineseConvert = lazy(() => import('./pages/text/ChineseConvert'))
const DbcSbc = lazy(() => import('./pages/text/DbcSbc'))
const TextReverse = lazy(() => import('./pages/text/TextReverse'))
const MarsText = lazy(() => import('./pages/text/MarsText'))
const RandomGenerator = lazy(() => import('./pages/text/RandomGenerator'))
const LoremIpsum = lazy(() => import('./pages/text/LoremIpsum'))
const SlugGenerator = lazy(() => import('./pages/text/SlugGenerator'))
const MarkdownTable = lazy(() => import('./pages/text/MarkdownTable'))
const YamlToJson = lazy(() => import('./pages/text/YamlToJson'))
const JsonToYaml = lazy(() => import('./pages/text/JsonToYaml'))
const TextPasswordGenerator = lazy(() => import('./pages/text/PasswordGenerator'))
const DiffChecker = lazy(() => import('./pages/text/DiffChecker'))
const WordCounter = lazy(() => import('./pages/text/WordCounter'))
const TextColorConverter = lazy(() => import('./pages/text/ColorConverter'))
const TextBase64Encoder = lazy(() => import('./pages/text/Base64Encoder'))
const TextJsonToCsv = lazy(() => import('./pages/text/JsonToCsv'))
const CsvToJson = lazy(() => import('./pages/text/CsvToJson'))
const TypingTest = lazy(() => import('./pages/text/TypingTest'))
const HtmlToMarkdown = lazy(() => import('./pages/text/HtmlToMarkdown'))
const HtmlToText = lazy(() => import('./pages/text/HtmlToText'))
const WordFrequency = lazy(() => import('./pages/text/WordFrequency'))
const LlmTokenCounter = lazy(() => import('./pages/text/LlmTokenCounter'))
const TextRepeater = lazy(() => import('./pages/text/TextRepeater'))

// Media Tools
const ImageCrop = lazy(() => import('./pages/image/ImageCrop'))
const ImageResize = lazy(() => import('./pages/image/ImageResize'))
const ExifViewer = lazy(() => import('./pages/image/ExifViewer'))
const SignatureExtract = lazy(() => import('./pages/image/SignatureExtract'))
const ImageToPdf = lazy(() => import('./pages/image/ImageToPdf'))
const DoodleBoard = lazy(() => import('./pages/image/DoodleBoard'))
const AvatarFrame = lazy(() => import('./pages/image/AvatarFrame'))
const IdPhotoStandard = lazy(() => import('./pages/image/IdPhotoStandard'))
const ImageGrayscale = lazy(() => import('./pages/image/ImageGrayscale'))
const FaviconGen = lazy(() => import('./pages/media/FaviconGen'))
const GifFrames = lazy(() => import('./pages/media/GifFrames'))
const ImageConvert = lazy(() => import('./pages/media/ImageConvert'))
const NineGrid = lazy(() => import('./pages/media/NineGrid'))
const Watermark = lazy(() => import('./pages/media/Watermark'))
const ImageTransform = lazy(() => import('./pages/media/ImageTransform'))
const ImageFilters = lazy(() => import('./pages/media/ImageFilters'))
const ImagePicker = lazy(() => import('./pages/media/ImagePicker'))
const Placeholder = lazy(() => import('./pages/media/Placeholder'))
const TextToImage = lazy(() => import('./pages/media/TextToImage'))
const SignaturePad = lazy(() => import('./pages/media/SignaturePad'))
const IdPhoto = lazy(() => import('./pages/media/IdPhoto'))
const ImageBase64 = lazy(() => import('./pages/media/ImageBase64'))
const ImageCompress = lazy(() => import('./pages/media/ImageCompress'))
const MediaBarcodeGenerator = lazy(() => import('./pages/media/BarcodeGenerator'))
const SvgViewer = lazy(() => import('./pages/media/SvgViewer'))
const SvgOptimizer = lazy(() => import('./pages/media/SvgOptimizer'))
const ImageCompressor = lazy(() => import('./pages/media/ImageCompressor'))
const AspectRatioCalculator = lazy(() => import('./pages/media/AspectRatioCalculator'))

// Reference Tools
const GitCommands = lazy(() => import('./pages/ref/GitCommands'))
const GitignoreGenerator = lazy(() => import('./pages/ref/GitignoreGenerator'))
const HttpStatus = lazy(() => import('./pages/ref/HttpStatus'))
const MimeType = lazy(() => import('./pages/ref/MimeType'))
const Ports = lazy(() => import('./pages/ref/Ports'))
const AsciiTable = lazy(() => import('./pages/ref/AsciiTable'))
const LinuxCommands = lazy(() => import('./pages/ref/LinuxCommands'))
const ChmodCalculator = lazy(() => import('./pages/ref/ChmodCalculator'))
const MirrorRegistry = lazy(() => import('./pages/ref/MirrorRegistry'))
const PublicDns = lazy(() => import('./pages/ref/PublicDns'))
const EmojiSymbols = lazy(() => import('./pages/ref/EmojiSymbols'))
const KeyboardSymbols = lazy(() => import('./pages/ref/KeyboardSymbols'))
const OperatorPrecedence = lazy(() => import('./pages/ref/OperatorPrecedence'))
const PeriodicTable = lazy(() => import('./pages/ref/PeriodicTable'))
const AndroidPermissions = lazy(() => import('./pages/ref/AndroidPermissions'))
const JsEvents = lazy(() => import('./pages/ref/JsEvents'))
const WebFonts = lazy(() => import('./pages/ref/WebFonts'))
const SemverChecker = lazy(() => import('./pages/ref/SemverChecker'))

// Misc Tools
const QrDecode = lazy(() => import('./pages/misc/QrDecode'))
const UnitConverter = lazy(() => import('./pages/misc/UnitConverter'))
const TimeUnitConverter = lazy(() => import('./pages/misc/TimeUnitConverter'))
const SizeConverter = lazy(() => import('./pages/misc/SizeConverter'))
const WorldClock = lazy(() => import('./pages/misc/WorldClock'))
const ColorConverter = lazy(() => import('./pages/misc/ColorConverter'))
const ColorPicker = lazy(() => import('./pages/misc/ColorPicker'))
const ContrastChecker = lazy(() => import('./pages/misc/ContrastChecker'))
const ColorBlindnessSimulator = lazy(() => import('./pages/misc/ColorBlindnessSimulator'))
const CronGenerator = lazy(() => import('./pages/misc/CronGenerator'))
const PasswordGenerator = lazy(() => import('./pages/misc/PasswordGenerator'))
const QrCode = lazy(() => import('./pages/misc/QrCode'))
const QrCodeGenerator = lazy(() => import('./pages/misc/QrCodeGenerator'))
const UserAgent = lazy(() => import('./pages/misc/UserAgent'))
const ScreenResolutionChecker = lazy(() => import('./pages/misc/ScreenResolutionChecker'))
const BarcodeGenerator = lazy(() => import('./pages/misc/BarcodeGenerator'))
const LunarCalendar = lazy(() => import('./pages/misc/LunarCalendar'))
const KeyCodeTester = lazy(() => import('./pages/misc/KeyCodeTester'))
const ChartGenerator = lazy(() => import('./pages/misc/ChartGenerator'))
const PerceptionLab = lazy(() => import('./pages/misc/PerceptionLab'))
const DiskBandwidthCalc = lazy(() => import('./pages/misc/DiskBandwidthCalc'))
const HealthCalculator = lazy(() => import('./pages/misc/HealthCalculator'))
const TimerLuckyDraw = lazy(() => import('./pages/misc/TimerLuckyDraw'))
const Stopwatch = lazy(() => import('./pages/misc/Stopwatch'))
const PomodoroTimer = lazy(() => import('./pages/misc/PomodoroTimer'))
const OnlineMetronome = lazy(() => import('./pages/misc/OnlineMetronome'))
const SpinTheWheel = lazy(() => import('./pages/misc/SpinTheWheel'))
const RandomNumberGenerator = lazy(() => import('./pages/misc/RandomNumberGenerator'))
const CoinFlip = lazy(() => import('./pages/misc/CoinFlip'))
const ScientificCalculator = lazy(() => import('./pages/misc/ScientificCalculator'))
const ClickSpeedTest = lazy(() => import('./pages/misc/ClickSpeedTest'))
const MouseTest = lazy(() => import('./pages/misc/MouseTest'))
const TeamGenerator = lazy(() => import('./pages/misc/TeamGenerator'))
const BingoCardGenerator = lazy(() => import('./pages/misc/BingoCardGenerator'))
const SecretSantaGenerator = lazy(() => import('./pages/misc/SecretSantaGenerator'))
const RandomNameGenerator = lazy(() => import('./pages/misc/RandomNameGenerator'))
const WordSearchGenerator = lazy(() => import('./pages/misc/WordSearchGenerator'))
const SudokuGenerator = lazy(() => import('./pages/misc/SudokuGenerator'))
const CrosswordGenerator = lazy(() => import('./pages/misc/CrosswordGenerator'))
const MazeGenerator = lazy(() => import('./pages/misc/MazeGenerator'))
const Minesweeper = lazy(() => import('./pages/misc/Minesweeper'))
const MemoryMatchGame = lazy(() => import('./pages/misc/MemoryMatchGame'))
const Game2048 = lazy(() => import('./pages/misc/Game2048'))
const SnakeGame = lazy(() => import('./pages/misc/SnakeGame'))
const TicTacToe = lazy(() => import('./pages/misc/TicTacToe'))
const HangmanGame = lazy(() => import('./pages/misc/HangmanGame'))
const Gomoku = lazy(() => import('./pages/misc/Gomoku'))
const Reversi = lazy(() => import('./pages/misc/Reversi'))
const SlidingPuzzle = lazy(() => import('./pages/misc/SlidingPuzzle'))
const ConnectFour = lazy(() => import('./pages/misc/ConnectFour'))
const Checkers = lazy(() => import('./pages/misc/Checkers'))
const TileMatchingGame = lazy(() => import('./pages/misc/TileMatchingGame'))
const BlockFallGame = lazy(() => import('./pages/misc/BlockFallGame'))
const BattleshipGame = lazy(() => import('./pages/misc/BattleshipGame'))
const Chess = lazy(() => import('./pages/misc/Chess'))
const Solitaire = lazy(() => import('./pages/misc/Solitaire'))
const BubbleShooter = lazy(() => import('./pages/misc/BubbleShooter'))
const MatchThree = lazy(() => import('./pages/misc/MatchThree'))
const BrickBreaker = lazy(() => import('./pages/misc/BrickBreaker'))
const TowerDefense = lazy(() => import('./pages/misc/TowerDefense'))
const EndlessRunner = lazy(() => import('./pages/misc/EndlessRunner'))
const SpaceShooter = lazy(() => import('./pages/misc/SpaceShooter'))
const WhackAMole = lazy(() => import('./pages/misc/WhackAMole'))
const FruitSlicer = lazy(() => import('./pages/misc/FruitSlicer'))
const PoolBilliards = lazy(() => import('./pages/misc/PoolBilliards'))
const Pinball = lazy(() => import('./pages/misc/Pinball'))
const MiniGolf = lazy(() => import('./pages/misc/MiniGolf'))
const BowlingGame = lazy(() => import('./pages/misc/BowlingGame'))
const DartsGame = lazy(() => import('./pages/misc/DartsGame'))
const AirHockey = lazy(() => import('./pages/misc/AirHockey'))
const TableTennis = lazy(() => import('./pages/misc/TableTennis'))
const BasketballShooting = lazy(() => import('./pages/misc/BasketballShooting'))
const ArcheryGame = lazy(() => import('./pages/misc/ArcheryGame'))
const FlyingBirdGame = lazy(() => import('./pages/misc/FlyingBirdGame'))
const WordGuessGame = lazy(() => import('./pages/misc/WordGuessGame'))
const PenaltyKickGame = lazy(() => import('./pages/misc/PenaltyKickGame'))
const FishingGame = lazy(() => import('./pages/misc/FishingGame'))
const RacingGame = lazy(() => import('./pages/misc/RacingGame'))
const VirtualPiano = lazy(() => import('./pages/misc/VirtualPiano'))
const TriviaQuizGame = lazy(() => import('./pages/misc/TriviaQuizGame'))
const JigsawPuzzleGame = lazy(() => import('./pages/misc/JigsawPuzzleGame'))
const VirtualGuitar = lazy(() => import('./pages/misc/VirtualGuitar'))
const OnlineTuner = lazy(() => import('./pages/misc/OnlineTuner'))
const SpeechToText = lazy(() => import('./pages/misc/SpeechToText'))
const DrumMachine = lazy(() => import('./pages/misc/DrumMachine'))
const VirtualXylophone = lazy(() => import('./pages/misc/VirtualXylophone'))
const VirtualUkulele = lazy(() => import('./pages/misc/VirtualUkulele'))
const ChordFinder = lazy(() => import('./pages/misc/ChordFinder'))
const ChordIdentifier = lazy(() => import('./pages/misc/ChordIdentifier'))
const TapTempo = lazy(() => import('./pages/misc/TapTempo'))
const VirtualHarmonica = lazy(() => import('./pages/misc/VirtualHarmonica'))
const VirtualKalimba = lazy(() => import('./pages/misc/VirtualKalimba'))
const ScaleFinder = lazy(() => import('./pages/misc/ScaleFinder'))
const CircleOfFifths = lazy(() => import('./pages/misc/CircleOfFifths'))
const IntervalTrainer = lazy(() => import('./pages/misc/IntervalTrainer'))
const SongTransposer = lazy(() => import('./pages/misc/SongTransposer'))
const EarTraining = lazy(() => import('./pages/misc/EarTraining'))
const ChordProgressionGenerator = lazy(() => import('./pages/misc/ChordProgressionGenerator'))
const GuitarFretboardTrainer = lazy(() => import('./pages/misc/GuitarFretboardTrainer'))
const NoteFrequencyCalculator = lazy(() => import('./pages/misc/NoteFrequencyCalculator'))
const VirtualBass = lazy(() => import('./pages/misc/VirtualBass'))
const OnlineVoiceRecorder = lazy(() => import('./pages/misc/OnlineVoiceRecorder'))
const VirtualViolin = lazy(() => import('./pages/misc/VirtualViolin'))
const MicrophoneTest = lazy(() => import('./pages/misc/MicrophoneTest'))
const WebcamTest = lazy(() => import('./pages/misc/WebcamTest'))
const SpeakerTest = lazy(() => import('./pages/misc/SpeakerTest'))
const GamepadTest = lazy(() => import('./pages/misc/GamepadTest'))
const DeadPixelTest = lazy(() => import('./pages/misc/DeadPixelTest'))
const RefreshRateTest = lazy(() => import('./pages/misc/RefreshRateTest'))
const TouchScreenTest = lazy(() => import('./pages/misc/TouchScreenTest'))
const SpacebarCounter = lazy(() => import('./pages/misc/SpacebarCounter'))
const DoubleClickTest = lazy(() => import('./pages/misc/DoubleClickTest'))
const BatteryTest = lazy(() => import('./pages/misc/BatteryTest'))
const AimTrainer = lazy(() => import('./pages/misc/AimTrainer'))
const MousePollingRateTest = lazy(() => import('./pages/misc/MousePollingRateTest'))
const ScrollWheelTest = lazy(() => import('./pages/misc/ScrollWheelTest'))
const KeyboardGhostingTest = lazy(() => import('./pages/misc/KeyboardGhostingTest'))
const MouseDpiTest = lazy(() => import('./pages/misc/MouseDpiTest'))
const MonitorTest = lazy(() => import('./pages/misc/MonitorTest'))
const FpsTest = lazy(() => import('./pages/misc/FpsTest'))
const PrinterTest = lazy(() => import('./pages/misc/PrinterTest'))
const VibrationTest = lazy(() => import('./pages/misc/VibrationTest'))
const GyroscopeTest = lazy(() => import('./pages/misc/GyroscopeTest'))
const CpuBenchmark = lazy(() => import('./pages/misc/CpuBenchmark'))
const GpuTest = lazy(() => import('./pages/misc/GpuTest'))
const BluetoothTest = lazy(() => import('./pages/misc/BluetoothTest'))
const UsbTest = lazy(() => import('./pages/misc/UsbTest'))
const StylusTest = lazy(() => import('./pages/misc/StylusTest'))
const GridPaperGenerator = lazy(() => import('./pages/misc/GridPaperGenerator'))
const FileInspector = lazy(() => import('./pages/misc/FileInspector'))
const MockDataGenerator = lazy(() => import('./pages/misc/MockDataGenerator'))
const RenovationCalc = lazy(() => import('./pages/misc/RenovationCalc'))
const MortgageCalculator = lazy(() => import('./pages/misc/MortgageCalculator'))
const MortgagePrepaymentCalculator = lazy(() => import('./pages/misc/MortgagePrepaymentCalculator'))
const MortgageRepaymentComparison = lazy(() => import('./pages/misc/MortgageRepaymentComparison'))
const HousingFundLoanCalculator = lazy(() => import('./pages/misc/HousingFundLoanCalculator'))
const CarLoanCalculator = lazy(() => import('./pages/misc/CarLoanCalculator'))
const CompoundInterest = lazy(() => import('./pages/misc/CompoundInterest'))
const SavingsGoalCalculator = lazy(() => import('./pages/misc/SavingsGoalCalculator'))
const MonthlyBudgetPlanner = lazy(() => import('./pages/misc/MonthlyBudgetPlanner'))
const DepositInterestCalculator = lazy(() => import('./pages/misc/DepositInterestCalculator'))
const CurrencyConverter = lazy(() => import('./pages/misc/CurrencyConverter'))
const DiscountCalculator = lazy(() => import('./pages/misc/DiscountCalculator'))
const PercentageCalculator = lazy(() => import('./pages/misc/PercentageCalculator'))
const GpaCalculator = lazy(() => import('./pages/misc/GpaCalculator'))
const GradeCalculator = lazy(() => import('./pages/misc/GradeCalculator'))
const FractionCalculator = lazy(() => import('./pages/misc/FractionCalculator'))
const PrimeNumberChecker = lazy(() => import('./pages/misc/PrimeNumberChecker'))
const TipCalculator = lazy(() => import('./pages/misc/TipCalculator'))
const SalaryCalculator = lazy(() => import('./pages/misc/SalaryCalculator'))
const OvertimePayCalculator = lazy(() => import('./pages/misc/OvertimePayCalculator'))
const AnnualLeaveCalculator = lazy(() => import('./pages/misc/AnnualLeaveCalculator'))
const IncomeTaxCalculator = lazy(() => import('./pages/misc/IncomeTaxCalculator'))
const LaborRemunerationTaxCalculator = lazy(() => import('./pages/misc/LaborRemunerationTaxCalculator'))
const SpecialDeductionCalculator = lazy(() => import('./pages/misc/SpecialDeductionCalculator'))
const VatCalculator = lazy(() => import('./pages/misc/VatCalculator'))
const YearEndBonusCalculator = lazy(() => import('./pages/misc/YearEndBonusCalculator'))
const YearEndBonusTaxComparison = lazy(() => import('./pages/misc/YearEndBonusTaxComparison'))
const CreditCardInstallment = lazy(() => import('./pages/misc/CreditCardInstallment'))
const TravelBudgetCalculator = lazy(() => import('./pages/misc/TravelBudgetCalculator'))
const DateCalculator = lazy(() => import('./pages/misc/DateCalculator'))
const AgeCalculator = lazy(() => import('./pages/misc/AgeCalculator'))
const DueDateCalculator = lazy(() => import('./pages/misc/DueDateCalculator'))
const PregnancyWeightGainCalculator = lazy(() => import('./pages/misc/PregnancyWeightGainCalculator'))
const OvulationCalculator = lazy(() => import('./pages/misc/OvulationCalculator'))
const MenstrualCycleCalculator = lazy(() => import('./pages/misc/MenstrualCycleCalculator'))
const SleepCycleCalculator = lazy(() => import('./pages/misc/SleepCycleCalculator'))
const SleepDebtCalculator = lazy(() => import('./pages/misc/SleepDebtCalculator'))
const CaffeineCalculator = lazy(() => import('./pages/misc/CaffeineCalculator'))
const BmiCalculator = lazy(() => import('./pages/misc/BmiCalculator'))
const BodyFatCalculator = lazy(() => import('./pages/misc/BodyFatCalculator'))
const WaistHipRatioCalculator = lazy(() => import('./pages/misc/WaistHipRatioCalculator'))
const BmrCalculator = lazy(() => import('./pages/misc/BmrCalculator'))
const TdeeCalculator = lazy(() => import('./pages/misc/TdeeCalculator'))
const DailyCalorieCalculator = lazy(() => import('./pages/misc/DailyCalorieCalculator'))
const MacroCalculator = lazy(() => import('./pages/misc/MacroCalculator'))
const ExerciseCalorieCalculator = lazy(() => import('./pages/misc/ExerciseCalorieCalculator'))
const WeightLossPlanCalculator = lazy(() => import('./pages/misc/WeightLossPlanCalculator'))
const RunningPaceCalculator = lazy(() => import('./pages/misc/RunningPaceCalculator'))
const StepsCalculator = lazy(() => import('./pages/misc/StepsCalculator'))
const HeartRateZoneCalculator = lazy(() => import('./pages/misc/HeartRateZoneCalculator'))
const Vo2MaxCalculator = lazy(() => import('./pages/misc/Vo2MaxCalculator'))
const OneRepMaxCalculator = lazy(() => import('./pages/misc/OneRepMaxCalculator'))
const WaterIntakeCalculator = lazy(() => import('./pages/misc/WaterIntakeCalculator'))
const IdealWeightCalculator = lazy(() => import('./pages/misc/IdealWeightCalculator'))
const ProteinIntakeCalculator = lazy(() => import('./pages/misc/ProteinIntakeCalculator'))
const BloodAlcoholCalculator = lazy(() => import('./pages/misc/BloodAlcoholCalculator'))
const BloodPressureCalculator = lazy(() => import('./pages/misc/BloodPressureCalculator'))
const BodySurfaceAreaCalculator = lazy(() => import('./pages/misc/BodySurfaceAreaCalculator'))
const EgfrCalculator = lazy(() => import('./pages/misc/EgfrCalculator'))
const BloodSugarConverter = lazy(() => import('./pages/misc/BloodSugarConverter'))
const CholesterolConverter = lazy(() => import('./pages/misc/CholesterolConverter'))
const UricAcidConverter = lazy(() => import('./pages/misc/UricAcidConverter'))
const CreatinineConverter = lazy(() => import('./pages/misc/CreatinineConverter'))
const HemoglobinConverter = lazy(() => import('./pages/misc/HemoglobinConverter'))
const BilirubinConverter = lazy(() => import('./pages/misc/BilirubinConverter'))
const CalciumConverter = lazy(() => import('./pages/misc/CalciumConverter'))
const PotassiumConverter = lazy(() => import('./pages/misc/PotassiumConverter'))
const SodiumConverter = lazy(() => import('./pages/misc/SodiumConverter'))
const MagnesiumConverter = lazy(() => import('./pages/misc/MagnesiumConverter'))
const PhosphateConverter = lazy(() => import('./pages/misc/PhosphateConverter'))
const ChlorideConverter = lazy(() => import('./pages/misc/ChlorideConverter'))
const Hba1cConverter = lazy(() => import('./pages/misc/Hba1cConverter'))
const IronConverter = lazy(() => import('./pages/misc/IronConverter'))
const ZincConverter = lazy(() => import('./pages/misc/ZincConverter'))
const CopperConverter = lazy(() => import('./pages/misc/CopperConverter'))
const SeleniumConverter = lazy(() => import('./pages/misc/SeleniumConverter'))
const ManganeseConverter = lazy(() => import('./pages/misc/ManganeseConverter'))
const UrineIodineConverter = lazy(() => import('./pages/misc/UrineIodineConverter'))
const BloodLeadConverter = lazy(() => import('./pages/misc/BloodLeadConverter'))
const BloodCadmiumConverter = lazy(() => import('./pages/misc/BloodCadmiumConverter'))
const UrineCadmiumConverter = lazy(() => import('./pages/misc/UrineCadmiumConverter'))
const BloodMercuryConverter = lazy(() => import('./pages/misc/BloodMercuryConverter'))
const UrineMercuryConverter = lazy(() => import('./pages/misc/UrineMercuryConverter'))
const SerumAluminumConverter = lazy(() => import('./pages/misc/SerumAluminumConverter'))
const UrineArsenicConverter = lazy(() => import('./pages/misc/UrineArsenicConverter'))
const SerumNickelConverter = lazy(() => import('./pages/misc/SerumNickelConverter'))
const UrineNickelConverter = lazy(() => import('./pages/misc/UrineNickelConverter'))
const UrineChromiumConverter = lazy(() => import('./pages/misc/UrineChromiumConverter'))
const SerumChromiumConverter = lazy(() => import('./pages/misc/SerumChromiumConverter'))
const UrineCobaltConverter = lazy(() => import('./pages/misc/UrineCobaltConverter'))
const SerumCobaltConverter = lazy(() => import('./pages/misc/SerumCobaltConverter'))
const UrineVanadiumConverter = lazy(() => import('./pages/misc/UrineVanadiumConverter'))
const SerumVanadiumConverter = lazy(() => import('./pages/misc/SerumVanadiumConverter'))
const UrineMolybdenumConverter = lazy(() => import('./pages/misc/UrineMolybdenumConverter'))
const SerumMolybdenumConverter = lazy(() => import('./pages/misc/SerumMolybdenumConverter'))
const UrineTungstenConverter = lazy(() => import('./pages/misc/UrineTungstenConverter'))
const SerumTungstenConverter = lazy(() => import('./pages/misc/SerumTungstenConverter'))
const UrineAntimonyConverter = lazy(() => import('./pages/misc/UrineAntimonyConverter'))
const SerumAntimonyConverter = lazy(() => import('./pages/misc/SerumAntimonyConverter'))
const UrineBismuthConverter = lazy(() => import('./pages/misc/UrineBismuthConverter'))
const SerumBismuthConverter = lazy(() => import('./pages/misc/SerumBismuthConverter'))
const UrineThalliumConverter = lazy(() => import('./pages/misc/UrineThalliumConverter'))
const SerumThalliumConverter = lazy(() => import('./pages/misc/SerumThalliumConverter'))
const UrineTinConverter = lazy(() => import('./pages/misc/UrineTinConverter'))
const SerumTinConverter = lazy(() => import('./pages/misc/SerumTinConverter'))
const VitaminDConverter = lazy(() => import('./pages/misc/VitaminDConverter'))
const VitaminB12Converter = lazy(() => import('./pages/misc/VitaminB12Converter'))
const FolateConverter = lazy(() => import('./pages/misc/FolateConverter'))
const VitaminEConverter = lazy(() => import('./pages/misc/VitaminEConverter'))
const VitaminAConverter = lazy(() => import('./pages/misc/VitaminAConverter'))
const VitaminCConverter = lazy(() => import('./pages/misc/VitaminCConverter'))
const VitaminB6Converter = lazy(() => import('./pages/misc/VitaminB6Converter'))
const LungCapacityCalculator = lazy(() => import('./pages/misc/LungCapacityCalculator'))
const IntermittentFastingCalculator = lazy(() => import('./pages/misc/IntermittentFastingCalculator'))
const SmokingCessationSavingsCalculator = lazy(() => import('./pages/misc/SmokingCessationSavingsCalculator'))
const LifeExpectancyEstimator = lazy(() => import('./pages/misc/LifeExpectancyEstimator'))
const VisionConverter = lazy(() => import('./pages/misc/VisionConverter'))
const BloodTypeInheritanceCalculator = lazy(() => import('./pages/misc/BloodTypeInheritanceCalculator'))
const BiorhythmCalculator = lazy(() => import('./pages/misc/BiorhythmCalculator'))
const FuelCalculator = lazy(() => import('./pages/misc/FuelCalculator'))
const ElectricityBillCalculator = lazy(() => import('./pages/misc/ElectricityBillCalculator'))
const WaterBillCalculator = lazy(() => import('./pages/misc/WaterBillCalculator'))
const GasBillCalculator = lazy(() => import('./pages/misc/GasBillCalculator'))
const RentSplitCalculator = lazy(() => import('./pages/misc/RentSplitCalculator'))
const HousePurchaseTaxCalculator = lazy(() => import('./pages/misc/HousePurchaseTaxCalculator'))
const RentVsBuyCalculator = lazy(() => import('./pages/misc/RentVsBuyCalculator'))
const RentalYieldCalculator = lazy(() => import('./pages/misc/RentalYieldCalculator'))
const PensionCalculator = lazy(() => import('./pages/misc/PensionCalculator'))
const SocialInsuranceCalculator = lazy(() => import('./pages/misc/SocialInsuranceCalculator'))
const RetirementAgeCalculator = lazy(() => import('./pages/misc/RetirementAgeCalculator'))
const VehiclePurchaseTaxCalculator = lazy(() => import('./pages/misc/VehiclePurchaseTaxCalculator'))
const CarTotalCostCalculator = lazy(() => import('./pages/misc/CarTotalCostCalculator'))
const GasVsEvCostCalculator = lazy(() => import('./pages/misc/GasVsEvCostCalculator'))
const UsedCarValueEstimator = lazy(() => import('./pages/misc/UsedCarValueEstimator'))
const CommuteCostCalculator = lazy(() => import('./pages/misc/CommuteCostCalculator'))
const PetCostCalculator = lazy(() => import('./pages/misc/PetCostCalculator'))
const RenovationBudgetPlanner = lazy(() => import('./pages/misc/RenovationBudgetPlanner'))
const WeddingBudgetPlanner = lazy(() => import('./pages/misc/WeddingBudgetPlanner'))
const EducationFundPlanner = lazy(() => import('./pages/misc/EducationFundPlanner'))
const ChildRaisingCostCalculator = lazy(() => import('./pages/misc/ChildRaisingCostCalculator'))
const EmergencyFundPlanner = lazy(() => import('./pages/misc/EmergencyFundPlanner'))
const DownPaymentSavingsPlanner = lazy(() => import('./pages/misc/DownPaymentSavingsPlanner'))
const InsuranceBudgetPlanner = lazy(() => import('./pages/misc/InsuranceBudgetPlanner'))
const DividendYieldCalculator = lazy(() => import('./pages/misc/DividendYieldCalculator'))
const CarInsuranceCalculator = lazy(() => import('./pages/misc/CarInsuranceCalculator'))
const NetWorthCalculator = lazy(() => import('./pages/misc/NetWorthCalculator'))
const SubscriptionCostCalculator = lazy(() => import('./pages/misc/SubscriptionCostCalculator'))
const TakeoutVsCookingCalculator = lazy(() => import('./pages/misc/TakeoutVsCookingCalculator'))
const GymMembershipCalculator = lazy(() => import('./pages/misc/GymMembershipCalculator'))
const CoffeeTeaAnnualCostCalculator = lazy(() => import('./pages/misc/CoffeeTeaAnnualCostCalculator'))
const CreditCardCashbackCalculator = lazy(() => import('./pages/misc/CreditCardCashbackCalculator'))
const MovingCostCalculator = lazy(() => import('./pages/misc/MovingCostCalculator'))
const FreelanceRateCalculator = lazy(() => import('./pages/misc/FreelanceRateCalculator'))
const StudyAbroadCostPlanner = lazy(() => import('./pages/misc/StudyAbroadCostPlanner'))
const DrivingLicenseCostCalculator = lazy(() => import('./pages/misc/DrivingLicenseCostCalculator'))
const HousekeepingCostCalculator = lazy(() => import('./pages/misc/HousekeepingCostCalculator'))
const SavingsInvestmentComparison = lazy(() => import('./pages/misc/SavingsInvestmentComparison'))
const OwnCarVsRideHailing = lazy(() => import('./pages/misc/OwnCarVsRideHailing'))
const PostgraduateExamCostPlanner = lazy(() => import('./pages/misc/PostgraduateExamCostPlanner'))
const CivilServiceExamCostPlanner = lazy(() => import('./pages/misc/CivilServiceExamCostPlanner'))
const MaternityLeaveBenefitCalculator = lazy(() => import('./pages/misc/MaternityLeaveBenefitCalculator'))
const HomeEvChargerCostCalculator = lazy(() => import('./pages/misc/HomeEvChargerCostCalculator'))
const EvPurchaseCostComparison = lazy(() => import('./pages/misc/EvPurchaseCostComparison'))
const ElderlyCareCostPlanner = lazy(() => import('./pages/misc/ElderlyCareCostPlanner'))
const PostpartumNewbornCostPlanner = lazy(() => import('./pages/misc/PostpartumNewbornCostPlanner'))
const ExtracurricularTuitionPlanner = lazy(() => import('./pages/misc/ExtracurricularTuitionPlanner'))
const SummerCampCostPlanner = lazy(() => import('./pages/misc/SummerCampCostPlanner'))
const AnnualHealthCheckupCostPlanner = lazy(() => import('./pages/misc/AnnualHealthCheckupCostPlanner'))
const PetMedicalInsuranceCostPlanner = lazy(() => import('./pages/misc/PetMedicalInsuranceCostPlanner'))
const BroadbandMobilePlanCostComparison = lazy(() => import('./pages/misc/BroadbandMobilePlanCostComparison'))
const FamilyAnnualTravelBudgetPlanner = lazy(() => import('./pages/misc/FamilyAnnualTravelBudgetPlanner'))
const ChildGrowthAssessmentCalculator = lazy(() => import('./pages/misc/ChildGrowthAssessmentCalculator'))
const ChildHeightPredictor = lazy(() => import('./pages/misc/ChildHeightPredictor'))
const KidsLuckyMoneyAllowancePlanner = lazy(() => import('./pages/misc/KidsLuckyMoneyAllowancePlanner'))
const FamilyRedPacketAnnualPlanner = lazy(() => import('./pages/misc/FamilyRedPacketAnnualPlanner'))
const TextToSpeech = lazy(() => import('./pages/misc/TextToSpeech'))
const DiceRoller = lazy(() => import('./pages/misc/DiceRoller'))

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />

        {/* JSON */}
        <Route path="/json/formatter" element={<JsonFormatter />} />
        <Route path="/json/tree-view" element={<JsonTreeView />} />
        <Route path="/json/minify-escape" element={<JsonMinifyEscape />} />
        <Route path="/json/mock-generator" element={<JsonMock />} />
        <Route path="/json/escape" element={<JsonEscape />} />
        <Route path="/json/path" element={<JsonPath />} />
        <Route path="/json/diff" element={<JsonDiff />} />
        <Route path="/json/to-typescript" element={<JsonToTypescript />} />
        <Route path="/json/to-go" element={<JsonToGo />} />
        <Route path="/json/to-java" element={<JsonToJava />} />
        <Route path="/json/to-csharp" element={<JsonToCSharp />} />
        <Route path="/json/json-to-rust" element={<JsonToRust />} />
        <Route path="/json/json-to-python" element={<JsonToPython />} />
        <Route path="/json/json-to-zod" element={<JsonToZod />} />
        <Route path="/json/schema" element={<JsonSchema />} />

        {/* Convert */}
        <Route path="/convert/curl-to-code" element={<CurlToCode />} />
        <Route path="/convert/docker-run-to-compose" element={<DockerRunToCompose />} />
        <Route path="/convert/json-to-sql" element={<JsonToSql />} />
        <Route path="/convert/sql-in-clause-generator" element={<SqlInClauseGenerator />} />
        <Route path="/convert/csv-to-sql-insert-generator" element={<CsvToSqlInsertGenerator />} />
        <Route path="/convert/dotenv-example-generator" element={<DotenvExampleGenerator />} />
        <Route path="/convert/html-markdown" element={<HtmlMarkdown />} />
        <Route path="/convert/markdown-to-html" element={<MarkdownToHtml />} />
        <Route path="/convert/html-jsx" element={<HtmlToJsx />} />
        <Route path="/convert/json-typescript" element={<ConvertJsonToTypescript />} />
        <Route path="/convert/json-yaml" element={<JsonYaml />} />
        <Route path="/convert/json-xml" element={<JsonXml />} />
        <Route path="/convert/json-csv" element={<JsonCsv />} />
        <Route path="/convert/json-to-excel" element={<JsonToExcel />} />
        <Route path="/convert/json-to-markdown-table" element={<JsonToMarkdownTable />} />
        <Route path="/convert/csv-to-markdown-table" element={<CsvToMarkdownTable />} />
        <Route path="/convert/json-toml" element={<JsonToml />} />
        <Route path="/convert/properties-json" element={<PropertiesJson />} />
        <Route path="/convert/radix" element={<Radix />} />
        <Route path="/convert/base-converter" element={<BaseConverter />} />
        <Route path="/convert/roman-numeral-converter" element={<RomanNumeralConverter />} />
        <Route path="/convert/timestamp" element={<TimestampConverter />} />
        <Route path="/convert/discord-timestamp-generator" element={<DiscordTimestampGenerator />} />
        <Route path="/convert/timezone" element={<TimezoneConverter />} />
        <Route path="/convert/rmb-capital" element={<RmbCapital />} />
        <Route path="/convert/currency-capital" element={<CurrencyCapital />} />
        <Route path="/convert/query-string" element={<QueryString />} />

        {/* Network */}
        <Route path="/net/http-client" element={<HttpClient />} />
        <Route path="/net/cidr" element={<CidrCalc />} />
        <Route path="/net/websocket" element={<WebSocketTester />} />
        <Route path="/net/robots" element={<RobotsGenerator />} />
        <Route path="/net/sitemap-generator" element={<SitemapGenerator />} />
        <Route path="/net/meta-tags" element={<MetaTagsGenerator />} />
        <Route path="/net/htpasswd" element={<Htpasswd />} />
        <Route path="/net/dns" element={<DnsLookup />} />
        <Route path="/net/ip" element={<IpLookup />} />
        <Route path="/net/url-parser" element={<UrlParser />} />
        <Route path="/net/utm-builder" element={<UtmBuilder />} />
        <Route path="/net/nginx-reverse-proxy-generator" element={<NginxReverseProxyGenerator />} />
        <Route path="/net/csp-header-generator" element={<CspHeaderGenerator />} />
        <Route path="/net/mac-address-generator" element={<MacAddressGenerator />} />
        <Route path="/net/ipv6-converter" element={<Ipv6Converter />} />
        <Route path="/net/download-time-calculator" element={<DownloadTimeCalculator />} />

        {/* Encode */}
        <Route path="/encode/base64" element={<Base64 />} />
        <Route path="/encode/base32-base58" element={<Base32Base58 />} />
        <Route path="/encode/url" element={<UrlEncode />} />
        <Route path="/encode/unicode" element={<Unicode />} />
        <Route path="/encode/html-entities" element={<HtmlEntities />} />
        <Route path="/encode/jwt" element={<Jwt />} />
        <Route path="/jwt/generator" element={<JwtGenerator />} />
        <Route path="/encode/morse" element={<Morse />} />

        {/* Crypto */}
        <Route path="/crypto/md5" element={<Md5 />} />
        <Route path="/crypto/sha" element={<Sha />} />
        <Route path="/crypto/hmac" element={<Hmac />} />
        <Route path="/crypto/aes" element={<Aes />} />
        <Route path="/crypto/des" element={<Des />} />
        <Route path="/crypto/rsa" element={<Rsa />} />
        <Route path="/crypto/crc32" element={<Crc32 />} />
        <Route path="/crypto/uuid" element={<Uuid />} />
        <Route path="/crypto/file-hash" element={<FileHash />} />
        <Route path="/crypto/sri-hash" element={<SriHash />} />
        <Route path="/crypto/password-strength" element={<PasswordStrength />} />
        <Route path="/crypto/bcrypt" element={<Bcrypt />} />
        <Route path="/crypto/totp" element={<TotpGenerator />} />
        <Route path="/dev/uuid-generator" element={<UuidGenerator />} />
        <Route path="/crypto/nanoid-ulid-generator" element={<NanoidUlidGenerator />} />

        {/* Format */}
        <Route path="/format/html" element={<HtmlFormat />} />
        <Route path="/format/css" element={<CssFormat />} />
        <Route path="/format/css-generator" element={<CssGenerator />} />
        <Route path="/format/css-visual" element={<CssVisualGenerator />} />
        <Route path="/format/javascript" element={<JsFormat />} />
        <Route path="/format/minify" element={<CodeMinifier />} />
        <Route path="/format/universal" element={<CodeFormatUniversal />} />
        <Route path="/format/header-cookie" element={<HeaderCookieFormat />} />
        <Route path="/format/sql" element={<SqlFormat />} />
        <Route path="/format/xml" element={<XmlFormat />} />

        {/* CSS Layout */}
        <Route path="/css/flexbox" element={<FlexboxGenerator />} />
        <Route path="/css/grid" element={<GridGenerator />} />
        <Route path="/css/gradient-generator" element={<CssGradientGenerator />} />
        <Route path="/css/easing-generator" element={<CssEasingGenerator />} />
        <Route path="/css/box-shadow-generator" element={<BoxShadowGenerator />} />
        <Route path="/css/color-palette-generator" element={<ColorPaletteGenerator />} />
        <Route path="/css/clamp-generator" element={<CssClampGenerator />} />
        <Route path="/css/border-radius-generator" element={<CssBorderRadiusGenerator />} />

        {/* Text */}
        <Route path="/text/diff" element={<TextDiff />} />
        <Route path="/text/replace" element={<TextReplace />} />
        <Route path="/text/idcard" element={<IdCardValidator />} />
        <Route path="/text/arrange" element={<TextArrange />} />
        <Route path="/text/ascii-art" element={<AsciiArt />} />
        <Route path="/text/pinyin" element={<Pinyin />} />
        <Route path="/text/regex-tester" element={<RegexTester />} />
        <Route path="/text/regex" element={<Navigate to="/text/regex-tester" replace />} />
        <Route path="/text/stats" element={<TextStats />} />
        <Route path="/text/batch-process" element={<BatchProcess />} />
        <Route path="/text/sort" element={<TextSort />} />
        <Route path="/text/markdown" element={<Markdown />} />
        <Route path="/text/case-converter" element={<CaseConverter />} />
        <Route path="/text/chinese-convert" element={<ChineseConvert />} />
        <Route path="/text/dbc-sbc" element={<DbcSbc />} />
        <Route path="/text/reverse" element={<TextReverse />} />
        <Route path="/text/mars" element={<MarsText />} />
        <Route path="/text/random-generator" element={<RandomGenerator />} />
        <Route path="/text/lorem-ipsum" element={<LoremIpsum />} />
        <Route path="/text/slug" element={<SlugGenerator />} />
        <Route path="/text/markdown-table" element={<MarkdownTable />} />
        <Route path="/text/yaml-to-json" element={<YamlToJson />} />
        <Route path="/text/json-to-yaml" element={<JsonToYaml />} />
        <Route path="/text/password-generator" element={<TextPasswordGenerator />} />
        <Route path="/text/diff-checker" element={<DiffChecker />} />
        <Route path="/text/word-counter" element={<WordCounter />} />
        <Route path="/text/color-converter" element={<TextColorConverter />} />
        <Route path="/text/base64-encoder" element={<TextBase64Encoder />} />
        <Route path="/text/json-to-csv" element={<TextJsonToCsv />} />
        <Route path="/text/csv-to-json" element={<CsvToJson />} />
        <Route path="/text/typing-test" element={<TypingTest />} />
        <Route path="/text/html-to-markdown" element={<HtmlToMarkdown />} />
        <Route path="/text/html-to-text" element={<HtmlToText />} />
        <Route path="/text/word-frequency" element={<WordFrequency />} />
        <Route path="/text/llm-token-counter" element={<LlmTokenCounter />} />
        <Route path="/text/text-repeater" element={<TextRepeater />} />

        {/* Media */}
        <Route path="/media/image-crop" element={<ImageCrop />} />
        <Route path="/media/image-resize" element={<ImageResize />} />
        <Route path="/media/exif" element={<ExifViewer />} />
        <Route path="/media/signature-extract" element={<SignatureExtract />} />
        <Route path="/media/image-to-pdf" element={<ImageToPdf />} />
        <Route path="/media/doodle-board" element={<DoodleBoard />} />
        <Route path="/media/avatar-frame" element={<AvatarFrame />} />
        <Route path="/media/id-photo-std" element={<IdPhotoStandard />} />
        <Route path="/media/grayscale" element={<ImageGrayscale />} />
        <Route path="/media/favicon-gen" element={<FaviconGen />} />
        <Route path="/media/gif-frames" element={<GifFrames />} />
        <Route path="/media/image-convert" element={<ImageConvert />} />
        <Route path="/media/nine-grid" element={<NineGrid />} />
        <Route path="/media/watermark" element={<Watermark />} />
        <Route path="/media/image-transform" element={<ImageTransform />} />
        <Route path="/media/image-filters" element={<ImageFilters />} />
        <Route path="/media/image-picker" element={<ImagePicker />} />
        <Route path="/media/placeholder" element={<Placeholder />} />
        <Route path="/media/text-to-image" element={<TextToImage />} />
        <Route path="/media/signature-pad" element={<SignaturePad />} />
        <Route path="/media/id-photo" element={<IdPhoto />} />
        <Route path="/media/image-base64" element={<ImageBase64 />} />
        <Route path="/media/image-compress" element={<ImageCompress />} />
        <Route path="/media/barcode-generator" element={<MediaBarcodeGenerator />} />
        <Route path="/media/svg-viewer" element={<SvgViewer />} />
        <Route path="/media/svg-optimizer" element={<SvgOptimizer />} />
        <Route path="/media/image-compressor" element={<ImageCompressor />} />
        <Route path="/media/aspect-ratio-calculator" element={<AspectRatioCalculator />} />

        {/* Reference */}
        <Route path="/ref/git-commands" element={<GitCommands />} />
        <Route path="/ref/gitignore" element={<GitignoreGenerator />} />
        <Route path="/ref/http-status" element={<HttpStatus />} />
        <Route path="/ref/mime-type" element={<MimeType />} />
        <Route path="/ref/ports" element={<Ports />} />
        <Route path="/ref/ascii" element={<AsciiTable />} />
        <Route path="/ref/linux-commands" element={<LinuxCommands />} />
        <Route path="/ref/chmod" element={<ChmodCalculator />} />
        <Route path="/ref/mirrors" element={<MirrorRegistry />} />
        <Route path="/ref/dns" element={<PublicDns />} />
        <Route path="/ref/emojis" element={<EmojiSymbols />} />
        <Route path="/ref/keyboard-symbols" element={<KeyboardSymbols />} />
        <Route path="/ref/precedence" element={<OperatorPrecedence />} />
        <Route path="/ref/periodic-table" element={<PeriodicTable />} />
        <Route path="/ref/android-permissions" element={<AndroidPermissions />} />
        <Route path="/ref/js-events" element={<JsEvents />} />
        <Route path="/ref/web-fonts" element={<WebFonts />} />
        <Route path="/ref/semver-checker" element={<SemverChecker />} />

        {/* Misc */}
        <Route path="/misc/qr-decode" element={<QrDecode />} />
        <Route path="/misc/unit-converter" element={<UnitConverter />} />
        <Route path="/misc/time-unit-converter" element={<TimeUnitConverter />} />
        <Route path="/misc/size-converter" element={<SizeConverter />} />
        <Route path="/misc/world-clock" element={<WorldClock />} />
        <Route path="/misc/timestamp" element={<Navigate to="/convert/timestamp" replace />} />
        <Route path="/misc/color" element={<ColorConverter />} />
        <Route path="/misc/color-picker" element={<ColorPicker />} />
        <Route path="/misc/contrast-checker" element={<ContrastChecker />} />
        <Route path="/misc/cron" element={<CronGenerator />} />
        <Route path="/misc/password" element={<PasswordGenerator />} />
        <Route path="/misc/qrcode" element={<QrCode />} />
        <Route path="/misc/qr-code-generator" element={<QrCodeGenerator />} />
        <Route path="/misc/user-agent" element={<UserAgent />} />
        <Route path="/misc/screen-resolution-checker" element={<ScreenResolutionChecker />} />
        <Route path="/misc/barcode" element={<BarcodeGenerator />} />
        <Route path="/misc/lunar" element={<LunarCalendar />} />
        <Route path="/misc/keycode" element={<KeyCodeTester />} />
        <Route path="/misc/charts" element={<ChartGenerator />} />
        <Route path="/misc/perception" element={<PerceptionLab />} />
        <Route path="/misc/disk-calc" element={<DiskBandwidthCalc />} />
        <Route path="/misc/health" element={<HealthCalculator />} />
        <Route path="/misc/timer-lucky" element={<TimerLuckyDraw />} />
        <Route path="/misc/stopwatch" element={<Stopwatch />} />
        <Route path="/misc/pomodoro-timer" element={<PomodoroTimer />} />
        <Route path="/misc/online-metronome" element={<OnlineMetronome />} />
        <Route path="/misc/spin-the-wheel" element={<SpinTheWheel />} />
        <Route path="/misc/random-number-generator" element={<RandomNumberGenerator />} />
        <Route path="/misc/coin-flip" element={<CoinFlip />} />
        <Route path="/misc/scientific-calculator" element={<ScientificCalculator />} />
        <Route path="/misc/click-speed-test" element={<ClickSpeedTest />} />
        <Route path="/misc/mouse-test" element={<MouseTest />} />
        <Route path="/misc/team-generator" element={<TeamGenerator />} />
        <Route path="/misc/bingo-card-generator" element={<BingoCardGenerator />} />
        <Route path="/misc/secret-santa-generator" element={<SecretSantaGenerator />} />
        <Route path="/misc/random-name-generator" element={<RandomNameGenerator />} />
        <Route path="/misc/word-search-generator" element={<WordSearchGenerator />} />
        <Route path="/misc/sudoku-generator" element={<SudokuGenerator />} />
        <Route path="/misc/crossword-generator" element={<CrosswordGenerator />} />
        <Route path="/misc/maze-generator" element={<MazeGenerator />} />
        <Route path="/misc/minesweeper" element={<Minesweeper />} />
        <Route path="/misc/memory-match-game" element={<MemoryMatchGame />} />
        <Route path="/misc/2048-game" element={<Game2048 />} />
        <Route path="/misc/snake-game" element={<SnakeGame />} />
        <Route path="/misc/tic-tac-toe" element={<TicTacToe />} />
        <Route path="/misc/hangman-game" element={<HangmanGame />} />
        <Route path="/misc/gomoku" element={<Gomoku />} />
        <Route path="/misc/reversi" element={<Reversi />} />
        <Route path="/misc/sliding-puzzle" element={<SlidingPuzzle />} />
        <Route path="/misc/connect-four" element={<ConnectFour />} />
        <Route path="/misc/checkers" element={<Checkers />} />
        <Route path="/misc/tile-matching-game" element={<TileMatchingGame />} />
        <Route path="/misc/block-fall-game" element={<BlockFallGame />} />
        <Route path="/misc/battleship-game" element={<BattleshipGame />} />
        <Route path="/misc/chess" element={<Chess />} />
        <Route path="/misc/solitaire" element={<Solitaire />} />
        <Route path="/misc/bubble-shooter" element={<BubbleShooter />} />
        <Route path="/misc/match-three" element={<MatchThree />} />
        <Route path="/misc/brick-breaker" element={<BrickBreaker />} />
        <Route path="/misc/tower-defense" element={<TowerDefense />} />
        <Route path="/misc/endless-runner" element={<EndlessRunner />} />
        <Route path="/misc/space-shooter" element={<SpaceShooter />} />
        <Route path="/misc/whack-a-mole" element={<WhackAMole />} />
        <Route path="/misc/fruit-slicer" element={<FruitSlicer />} />
        <Route path="/misc/pool-billiards" element={<PoolBilliards />} />
        <Route path="/misc/pinball" element={<Pinball />} />
        <Route path="/misc/mini-golf" element={<MiniGolf />} />
        <Route path="/misc/bowling-game" element={<BowlingGame />} />
        <Route path="/misc/darts-game" element={<DartsGame />} />
        <Route path="/misc/air-hockey" element={<AirHockey />} />
        <Route path="/misc/table-tennis" element={<TableTennis />} />
        <Route path="/misc/basketball-shooting" element={<BasketballShooting />} />
        <Route path="/misc/archery-game" element={<ArcheryGame />} />
        <Route path="/misc/flying-bird-game" element={<FlyingBirdGame />} />
        <Route path="/misc/word-guess-game" element={<WordGuessGame />} />
        <Route path="/misc/penalty-kick-game" element={<PenaltyKickGame />} />
        <Route path="/misc/fishing-game" element={<FishingGame />} />
        <Route path="/misc/racing-game" element={<RacingGame />} />
        <Route path="/misc/virtual-piano" element={<VirtualPiano />} />
        <Route path="/misc/trivia-quiz-game" element={<TriviaQuizGame />} />
        <Route path="/misc/jigsaw-puzzle-game" element={<JigsawPuzzleGame />} />
        <Route path="/misc/virtual-guitar" element={<VirtualGuitar />} />
        <Route path="/misc/online-tuner" element={<OnlineTuner />} />
        <Route path="/misc/speech-to-text" element={<SpeechToText />} />
        <Route path="/misc/drum-machine" element={<DrumMachine />} />
        <Route path="/misc/virtual-xylophone" element={<VirtualXylophone />} />
        <Route path="/misc/virtual-ukulele" element={<VirtualUkulele />} />
        <Route path="/misc/chord-finder" element={<ChordFinder />} />
        <Route path="/misc/chord-identifier" element={<ChordIdentifier />} />
        <Route path="/misc/tap-tempo" element={<TapTempo />} />
        <Route path="/misc/virtual-harmonica" element={<VirtualHarmonica />} />
        <Route path="/misc/virtual-kalimba" element={<VirtualKalimba />} />
        <Route path="/misc/scale-finder" element={<ScaleFinder />} />
        <Route path="/misc/circle-of-fifths" element={<CircleOfFifths />} />
        <Route path="/misc/interval-trainer" element={<IntervalTrainer />} />
        <Route path="/misc/song-transposer" element={<SongTransposer />} />
        <Route path="/misc/ear-training" element={<EarTraining />} />
        <Route path="/misc/chord-progression-generator" element={<ChordProgressionGenerator />} />
        <Route path="/misc/guitar-fretboard-trainer" element={<GuitarFretboardTrainer />} />
        <Route path="/misc/note-frequency-calculator" element={<NoteFrequencyCalculator />} />
        <Route path="/misc/virtual-bass" element={<VirtualBass />} />
        <Route path="/misc/online-voice-recorder" element={<OnlineVoiceRecorder />} />
        <Route path="/misc/virtual-violin" element={<VirtualViolin />} />
        <Route path="/misc/microphone-test" element={<MicrophoneTest />} />
        <Route path="/misc/webcam-test" element={<WebcamTest />} />
        <Route path="/misc/speaker-test" element={<SpeakerTest />} />
        <Route path="/misc/gamepad-test" element={<GamepadTest />} />
        <Route path="/misc/dead-pixel-test" element={<DeadPixelTest />} />
        <Route path="/misc/refresh-rate-test" element={<RefreshRateTest />} />
        <Route path="/misc/touch-screen-test" element={<TouchScreenTest />} />
        <Route path="/misc/spacebar-counter" element={<SpacebarCounter />} />
        <Route path="/misc/double-click-test" element={<DoubleClickTest />} />
        <Route path="/misc/battery-test" element={<BatteryTest />} />
        <Route path="/misc/aim-trainer" element={<AimTrainer />} />
        <Route path="/misc/mouse-polling-rate-test" element={<MousePollingRateTest />} />
        <Route path="/misc/scroll-wheel-test" element={<ScrollWheelTest />} />
        <Route path="/misc/keyboard-ghosting-test" element={<KeyboardGhostingTest />} />
        <Route path="/misc/mouse-dpi-test" element={<MouseDpiTest />} />
        <Route path="/misc/monitor-test" element={<MonitorTest />} />
        <Route path="/misc/fps-test" element={<FpsTest />} />
        <Route path="/misc/printer-test" element={<PrinterTest />} />
        <Route path="/misc/vibration-test" element={<VibrationTest />} />
        <Route path="/misc/gyroscope-test" element={<GyroscopeTest />} />
        <Route path="/misc/cpu-benchmark" element={<CpuBenchmark />} />
        <Route path="/misc/gpu-test" element={<GpuTest />} />
        <Route path="/misc/bluetooth-test" element={<BluetoothTest />} />
        <Route path="/misc/usb-test" element={<UsbTest />} />
        <Route path="/misc/stylus-test" element={<StylusTest />} />
        <Route path="/misc/grid-paper" element={<GridPaperGenerator />} />
        <Route path="/misc/file-inspector" element={<FileInspector />} />
        <Route path="/misc/mock-data" element={<MockDataGenerator />} />
        <Route path="/misc/renovation-calc" element={<RenovationCalc />} />
        <Route path="/misc/mortgage-calculator" element={<MortgageCalculator />} />
        <Route path="/misc/mortgage-prepayment-calculator" element={<MortgagePrepaymentCalculator />} />
        <Route path="/misc/mortgage-repayment-comparison" element={<MortgageRepaymentComparison />} />
        <Route path="/misc/housing-fund-loan-calculator" element={<HousingFundLoanCalculator />} />
        <Route path="/misc/car-loan-calculator" element={<CarLoanCalculator />} />
        <Route path="/misc/compound-interest" element={<CompoundInterest />} />
        <Route path="/misc/savings-goal-calculator" element={<SavingsGoalCalculator />} />
        <Route path="/misc/monthly-budget-planner" element={<MonthlyBudgetPlanner />} />
        <Route path="/misc/deposit-interest-calculator" element={<DepositInterestCalculator />} />
        <Route path="/misc/currency-converter" element={<CurrencyConverter />} />
        <Route path="/misc/discount-calculator" element={<DiscountCalculator />} />
        <Route path="/misc/percentage-calculator" element={<PercentageCalculator />} />
        <Route path="/misc/gpa-calculator" element={<GpaCalculator />} />
        <Route path="/misc/grade-calculator" element={<GradeCalculator />} />
        <Route path="/misc/fraction-calculator" element={<FractionCalculator />} />
        <Route path="/misc/prime-number-checker" element={<PrimeNumberChecker />} />
        <Route path="/misc/tip-calculator" element={<TipCalculator />} />
        <Route path="/misc/salary-calculator" element={<SalaryCalculator />} />
        <Route path="/misc/overtime-pay-calculator" element={<OvertimePayCalculator />} />
        <Route path="/misc/annual-leave-calculator" element={<AnnualLeaveCalculator />} />
        <Route path="/misc/income-tax-calculator" element={<IncomeTaxCalculator />} />
        <Route path="/misc/labor-remuneration-tax-calculator" element={<LaborRemunerationTaxCalculator />} />
        <Route path="/misc/special-deduction-calculator" element={<SpecialDeductionCalculator />} />
        <Route path="/misc/vat-calculator" element={<VatCalculator />} />
        <Route path="/misc/year-end-bonus-calculator" element={<YearEndBonusCalculator />} />
        <Route path="/misc/year-end-bonus-tax-comparison" element={<YearEndBonusTaxComparison />} />
        <Route path="/misc/credit-card-installment" element={<CreditCardInstallment />} />
        <Route path="/misc/travel-budget-calculator" element={<TravelBudgetCalculator />} />
        <Route path="/misc/date-calculator" element={<DateCalculator />} />
        <Route path="/misc/age-calculator" element={<AgeCalculator />} />
        <Route path="/misc/due-date-calculator" element={<DueDateCalculator />} />
        <Route path="/misc/pregnancy-weight-gain-calculator" element={<PregnancyWeightGainCalculator />} />
        <Route path="/misc/ovulation-calculator" element={<OvulationCalculator />} />
        <Route path="/misc/menstrual-cycle-calculator" element={<MenstrualCycleCalculator />} />
        <Route path="/misc/sleep-cycle-calculator" element={<SleepCycleCalculator />} />
        <Route path="/misc/sleep-debt-calculator" element={<SleepDebtCalculator />} />
        <Route path="/misc/caffeine-calculator" element={<CaffeineCalculator />} />
        <Route path="/misc/bmi-calculator" element={<BmiCalculator />} />
        <Route path="/misc/body-fat-calculator" element={<BodyFatCalculator />} />
        <Route path="/misc/waist-hip-ratio-calculator" element={<WaistHipRatioCalculator />} />
        <Route path="/misc/bmr-calculator" element={<BmrCalculator />} />
        <Route path="/misc/tdee-calculator" element={<TdeeCalculator />} />
        <Route path="/misc/daily-calorie-calculator" element={<DailyCalorieCalculator />} />
        <Route path="/misc/macro-calculator" element={<MacroCalculator />} />
        <Route path="/misc/exercise-calorie-calculator" element={<ExerciseCalorieCalculator />} />
        <Route path="/misc/weight-loss-plan-calculator" element={<WeightLossPlanCalculator />} />
        <Route path="/misc/running-pace-calculator" element={<RunningPaceCalculator />} />
        <Route path="/misc/steps-calculator" element={<StepsCalculator />} />
        <Route path="/misc/heart-rate-zone-calculator" element={<HeartRateZoneCalculator />} />
        <Route path="/misc/vo2-max-calculator" element={<Vo2MaxCalculator />} />
        <Route path="/misc/one-rep-max-calculator" element={<OneRepMaxCalculator />} />
        <Route path="/misc/water-intake-calculator" element={<WaterIntakeCalculator />} />
        <Route path="/misc/ideal-weight-calculator" element={<IdealWeightCalculator />} />
        <Route path="/misc/protein-intake-calculator" element={<ProteinIntakeCalculator />} />
        <Route path="/misc/blood-alcohol-calculator" element={<BloodAlcoholCalculator />} />
        <Route path="/misc/blood-pressure-calculator" element={<BloodPressureCalculator />} />
        <Route path="/misc/body-surface-area-calculator" element={<BodySurfaceAreaCalculator />} />
        <Route path="/misc/egfr-calculator" element={<EgfrCalculator />} />
        <Route path="/misc/blood-sugar-converter" element={<BloodSugarConverter />} />
        <Route path="/misc/cholesterol-converter" element={<CholesterolConverter />} />
        <Route path="/misc/uric-acid-converter" element={<UricAcidConverter />} />
        <Route path="/misc/creatinine-converter" element={<CreatinineConverter />} />
        <Route path="/misc/hemoglobin-converter" element={<HemoglobinConverter />} />
        <Route path="/misc/bilirubin-converter" element={<BilirubinConverter />} />
        <Route path="/misc/calcium-converter" element={<CalciumConverter />} />
        <Route path="/misc/potassium-converter" element={<PotassiumConverter />} />
        <Route path="/misc/sodium-converter" element={<SodiumConverter />} />
        <Route path="/misc/magnesium-converter" element={<MagnesiumConverter />} />
        <Route path="/misc/phosphate-converter" element={<PhosphateConverter />} />
        <Route path="/misc/chloride-converter" element={<ChlorideConverter />} />
        <Route path="/misc/hba1c-converter" element={<Hba1cConverter />} />
        <Route path="/misc/iron-converter" element={<IronConverter />} />
        <Route path="/misc/zinc-converter" element={<ZincConverter />} />
        <Route path="/misc/copper-converter" element={<CopperConverter />} />
        <Route path="/misc/selenium-converter" element={<SeleniumConverter />} />
        <Route path="/misc/manganese-converter" element={<ManganeseConverter />} />
        <Route path="/misc/urine-iodine-converter" element={<UrineIodineConverter />} />
        <Route path="/misc/blood-lead-converter" element={<BloodLeadConverter />} />
        <Route path="/misc/blood-cadmium-converter" element={<BloodCadmiumConverter />} />
        <Route path="/misc/urine-cadmium-converter" element={<UrineCadmiumConverter />} />
        <Route path="/misc/blood-mercury-converter" element={<BloodMercuryConverter />} />
        <Route path="/misc/urine-mercury-converter" element={<UrineMercuryConverter />} />
        <Route path="/misc/serum-aluminum-converter" element={<SerumAluminumConverter />} />
        <Route path="/misc/urine-arsenic-converter" element={<UrineArsenicConverter />} />
        <Route path="/misc/serum-nickel-converter" element={<SerumNickelConverter />} />
        <Route path="/misc/urine-nickel-converter" element={<UrineNickelConverter />} />
        <Route path="/misc/urine-chromium-converter" element={<UrineChromiumConverter />} />
        <Route path="/misc/serum-chromium-converter" element={<SerumChromiumConverter />} />
        <Route path="/misc/urine-cobalt-converter" element={<UrineCobaltConverter />} />
        <Route path="/misc/serum-cobalt-converter" element={<SerumCobaltConverter />} />
        <Route path="/misc/urine-vanadium-converter" element={<UrineVanadiumConverter />} />
        <Route path="/misc/serum-vanadium-converter" element={<SerumVanadiumConverter />} />
        <Route path="/misc/urine-molybdenum-converter" element={<UrineMolybdenumConverter />} />
        <Route path="/misc/serum-molybdenum-converter" element={<SerumMolybdenumConverter />} />
        <Route path="/misc/urine-tungsten-converter" element={<UrineTungstenConverter />} />
        <Route path="/misc/serum-tungsten-converter" element={<SerumTungstenConverter />} />
        <Route path="/misc/urine-antimony-converter" element={<UrineAntimonyConverter />} />
        <Route path="/misc/serum-antimony-converter" element={<SerumAntimonyConverter />} />
        <Route path="/misc/urine-bismuth-converter" element={<UrineBismuthConverter />} />
        <Route path="/misc/serum-bismuth-converter" element={<SerumBismuthConverter />} />
        <Route path="/misc/urine-thallium-converter" element={<UrineThalliumConverter />} />
        <Route path="/misc/serum-thallium-converter" element={<SerumThalliumConverter />} />
        <Route path="/misc/urine-tin-converter" element={<UrineTinConverter />} />
        <Route path="/misc/serum-tin-converter" element={<SerumTinConverter />} />
        <Route path="/misc/vitamin-d-converter" element={<VitaminDConverter />} />
        <Route path="/misc/vitamin-b12-converter" element={<VitaminB12Converter />} />
        <Route path="/misc/folate-converter" element={<FolateConverter />} />
        <Route path="/misc/vitamin-e-converter" element={<VitaminEConverter />} />
        <Route path="/misc/vitamin-a-converter" element={<VitaminAConverter />} />
        <Route path="/misc/vitamin-c-converter" element={<VitaminCConverter />} />
        <Route path="/misc/vitamin-b6-converter" element={<VitaminB6Converter />} />
        <Route path="/misc/lung-capacity-calculator" element={<LungCapacityCalculator />} />
        <Route path="/misc/intermittent-fasting-calculator" element={<IntermittentFastingCalculator />} />
        <Route path="/misc/smoking-cessation-savings-calculator" element={<SmokingCessationSavingsCalculator />} />
        <Route path="/misc/life-expectancy-estimator" element={<LifeExpectancyEstimator />} />
        <Route path="/misc/vision-converter" element={<VisionConverter />} />
        <Route path="/misc/blood-type-inheritance-calculator" element={<BloodTypeInheritanceCalculator />} />
        <Route path="/misc/biorhythm-calculator" element={<BiorhythmCalculator />} />
        <Route path="/misc/fuel-calculator" element={<FuelCalculator />} />
        <Route path="/misc/electricity-bill-calculator" element={<ElectricityBillCalculator />} />
        <Route path="/misc/water-bill-calculator" element={<WaterBillCalculator />} />
        <Route path="/misc/gas-bill-calculator" element={<GasBillCalculator />} />
        <Route path="/misc/rent-split-calculator" element={<RentSplitCalculator />} />
        <Route path="/misc/house-purchase-tax-calculator" element={<HousePurchaseTaxCalculator />} />
        <Route path="/misc/rent-vs-buy-calculator" element={<RentVsBuyCalculator />} />
        <Route path="/misc/rental-yield-calculator" element={<RentalYieldCalculator />} />
        <Route path="/misc/pension-calculator" element={<PensionCalculator />} />
        <Route path="/misc/social-insurance-calculator" element={<SocialInsuranceCalculator />} />
        <Route path="/misc/retirement-age-calculator" element={<RetirementAgeCalculator />} />
        <Route path="/misc/vehicle-purchase-tax-calculator" element={<VehiclePurchaseTaxCalculator />} />
        <Route path="/misc/car-total-cost-calculator" element={<CarTotalCostCalculator />} />
        <Route path="/misc/gas-vs-ev-cost-calculator" element={<GasVsEvCostCalculator />} />
        <Route path="/misc/used-car-value-estimator" element={<UsedCarValueEstimator />} />
        <Route path="/misc/commute-cost-calculator" element={<CommuteCostCalculator />} />
        <Route path="/misc/pet-cost-calculator" element={<PetCostCalculator />} />
        <Route path="/misc/renovation-budget-planner" element={<RenovationBudgetPlanner />} />
        <Route path="/misc/wedding-budget-planner" element={<WeddingBudgetPlanner />} />
        <Route path="/misc/education-fund-planner" element={<EducationFundPlanner />} />
        <Route path="/misc/child-raising-cost-calculator" element={<ChildRaisingCostCalculator />} />
        <Route path="/misc/emergency-fund-planner" element={<EmergencyFundPlanner />} />
        <Route path="/misc/down-payment-savings-planner" element={<DownPaymentSavingsPlanner />} />
        <Route path="/misc/insurance-budget-planner" element={<InsuranceBudgetPlanner />} />
        <Route path="/misc/dividend-yield-calculator" element={<DividendYieldCalculator />} />
        <Route path="/misc/car-insurance-calculator" element={<CarInsuranceCalculator />} />
        <Route path="/misc/net-worth-calculator" element={<NetWorthCalculator />} />
        <Route path="/misc/subscription-cost-calculator" element={<SubscriptionCostCalculator />} />
        <Route path="/misc/takeout-vs-cooking-calculator" element={<TakeoutVsCookingCalculator />} />
        <Route path="/misc/gym-membership-calculator" element={<GymMembershipCalculator />} />
        <Route path="/misc/coffee-tea-annual-cost-calculator" element={<CoffeeTeaAnnualCostCalculator />} />
        <Route path="/misc/credit-card-cashback-calculator" element={<CreditCardCashbackCalculator />} />
        <Route path="/misc/moving-cost-calculator" element={<MovingCostCalculator />} />
        <Route path="/misc/freelance-rate-calculator" element={<FreelanceRateCalculator />} />
        <Route path="/misc/study-abroad-cost-planner" element={<StudyAbroadCostPlanner />} />
        <Route path="/misc/driving-license-cost-calculator" element={<DrivingLicenseCostCalculator />} />
        <Route path="/misc/housekeeping-cost-calculator" element={<HousekeepingCostCalculator />} />
        <Route path="/misc/savings-investment-comparison" element={<SavingsInvestmentComparison />} />
        <Route path="/misc/own-car-vs-ride-hailing" element={<OwnCarVsRideHailing />} />
        <Route path="/misc/postgraduate-exam-cost-planner" element={<PostgraduateExamCostPlanner />} />
        <Route path="/misc/civil-service-exam-cost-planner" element={<CivilServiceExamCostPlanner />} />
        <Route path="/misc/maternity-leave-benefit-calculator" element={<MaternityLeaveBenefitCalculator />} />
        <Route path="/misc/home-ev-charger-cost-calculator" element={<HomeEvChargerCostCalculator />} />
        <Route path="/misc/ev-purchase-cost-comparison" element={<EvPurchaseCostComparison />} />
        <Route path="/misc/elderly-care-cost-planner" element={<ElderlyCareCostPlanner />} />
        <Route path="/misc/postpartum-newborn-cost-planner" element={<PostpartumNewbornCostPlanner />} />
        <Route path="/misc/extracurricular-tuition-planner" element={<ExtracurricularTuitionPlanner />} />
        <Route path="/misc/summer-camp-cost-planner" element={<SummerCampCostPlanner />} />
        <Route path="/misc/annual-health-checkup-cost-planner" element={<AnnualHealthCheckupCostPlanner />} />
        <Route path="/misc/pet-medical-insurance-cost-planner" element={<PetMedicalInsuranceCostPlanner />} />
        <Route path="/misc/broadband-mobile-plan-cost-comparison" element={<BroadbandMobilePlanCostComparison />} />
        <Route path="/misc/family-annual-travel-budget-planner" element={<FamilyAnnualTravelBudgetPlanner />} />
        <Route path="/misc/child-growth-assessment-calculator" element={<ChildGrowthAssessmentCalculator />} />
        <Route path="/misc/child-height-predictor" element={<ChildHeightPredictor />} />
        <Route path="/misc/kids-lucky-money-allowance-planner" element={<KidsLuckyMoneyAllowancePlanner />} />
        <Route path="/misc/family-red-packet-annual-planner" element={<FamilyRedPacketAnnualPlanner />} />
        <Route path="/misc/text-to-speech" element={<TextToSpeech />} />
        <Route path="/misc/color-blindness-simulator" element={<ColorBlindnessSimulator />} />
        <Route path="/misc/dice-roller" element={<DiceRoller />} />

        {/* 未知路径兜底回首页 */}
        <Route path="*" element={<Home />} />
      </Route>
    </Routes>
  )
}
