export type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

export type WordCategory = 'programming' | 'animals' | 'food' | 'science' | 'travel'

export type CategoryFilter = WordCategory | 'all'

export type Difficulty = 'easy' | 'medium' | 'hard'

export type DifficultyFilter = Difficulty | 'all'

export type GameStatus = 'playing' | 'won' | 'lost'

export type GuessErrorCode =
  | 'INVALID_STATE'
  | 'GAME_OVER'
  | 'INVALID_LETTER'
  | 'ALREADY_GUESSED'

export interface WordEntry {
  word: string
  category: WordCategory
  difficulty: Difficulty
  hints: Record<SupportedLocale, string>
}

export interface GameState {
  word: string
  category: WordCategory
  difficulty: Difficulty
  hints: Record<SupportedLocale, string>
  guessedLetters: string[]
  wrongCount: number
  maxWrong: number
  status: GameStatus
  hintVisible: boolean
  categoryFilter: CategoryFilter
  difficultyFilter: DifficultyFilter
}

export interface ScoreBoard {
  wins: number
  losses: number
  streak: number
  bestStreak: number
}

export interface GuessResult {
  valid: boolean
  errorCode?: GuessErrorCode
  hit?: boolean
  state: GameState
}

export interface InitialStateOptions {
  categoryFilter?: CategoryFilter
  difficultyFilter?: DifficultyFilter
  wordEntry?: WordEntry
  maxWrong?: number
  hintVisible?: boolean
  excludeWord?: string
  rng?: () => number
}

export const ALPHABET: readonly string[] = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M',
  'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z',
]

export const SUPPORTED_CATEGORIES: readonly WordCategory[] = [
  'programming',
  'animals',
  'food',
  'science',
  'travel',
]

export const SUPPORTED_CATEGORY_FILTERS: readonly CategoryFilter[] = [
  'all',
  ...SUPPORTED_CATEGORIES,
]

export const SUPPORTED_DIFFICULTIES: readonly Difficulty[] = ['easy', 'medium', 'hard']

export const SUPPORTED_DIFFICULTY_FILTERS: readonly DifficultyFilter[] = [
  'all',
  ...SUPPORTED_DIFFICULTIES,
]

export const DEFAULT_MAX_WRONG = 6

export const HANGMAN_STAGE_COUNT = 6

export const WORD_BANK: readonly WordEntry[] = [
  // --- Programming (18) ---
  {
    word: 'CODE',
    category: 'programming',
    difficulty: 'easy',
    hints: {
      'zh-CN': '程序员编写的指令文本',
      'en-US': 'Instructions written by a programmer',
      'ja-JP': 'プログラマーが書く命令文',
    },
  },
  {
    word: 'ARRAY',
    category: 'programming',
    difficulty: 'easy',
    hints: {
      'zh-CN': '按索引顺序存储元素的数据结构',
      'en-US': 'Ordered collection indexed by position',
      'ja-JP': '添字で要素にアクセスするデータ構造',
    },
  },
  {
    word: 'STACK',
    category: 'programming',
    difficulty: 'easy',
    hints: {
      'zh-CN': '后进先出（LIFO）的线性数据结构',
      'en-US': 'Last-in, first-out (LIFO) data structure',
      'ja-JP': '後入れ先出し（LIFO）のデータ構造',
    },
  },
  {
    word: 'QUEUE',
    category: 'programming',
    difficulty: 'easy',
    hints: {
      'zh-CN': '先进先出（FIFO）的线性数据结构',
      'en-US': 'First-in, first-out (FIFO) data structure',
      'ja-JP': '先入れ先出し（FIFO）のデータ構造',
    },
  },
  {
    word: 'CACHE',
    category: 'programming',
    difficulty: 'easy',
    hints: {
      'zh-CN': '用于加速重复读取的临时存储',
      'en-US': 'Temporary store that speeds up repeated reads',
      'ja-JP': '再読み込みを高速化する一時保存領域',
    },
  },
  {
    word: 'TOKEN',
    category: 'programming',
    difficulty: 'easy',
    hints: {
      'zh-CN': '身份认证或词法分析中的最小凭证单元',
      'en-US': 'Auth credential string or lexical unit',
      'ja-JP': '認証や字句解析で使われる小さな単位',
    },
  },
  {
    word: 'SOCKET',
    category: 'programming',
    difficulty: 'medium',
    hints: {
      'zh-CN': '用于网络双向通信的端点',
      'en-US': 'Endpoint for two-way network communication',
      'ja-JP': '双方向ネットワーク通信の接続口',
    },
  },
  {
    word: 'BINARY',
    category: 'programming',
    difficulty: 'medium',
    hints: {
      'zh-CN': '仅由 0 和 1 组成的记数制',
      'en-US': 'Number system using only 0 and 1',
      'ja-JP': '0と1だけで表す数の仕組み',
    },
  },
  {
    word: 'KERNEL',
    category: 'programming',
    difficulty: 'medium',
    hints: {
      'zh-CN': '操作系统的最核心部分，负责调度硬件',
      'en-US': 'Core part of an operating system managing hardware',
      'ja-JP': 'ハードウェアを管理するOSの中核部分',
    },
  },
  {
    word: 'SCHEMA',
    category: 'programming',
    difficulty: 'medium',
    hints: {
      'zh-CN': '描述数据库表或 JSON 结构与约束的定义',
      'en-US': 'Blueprint defining structure for data or tables',
      'ja-JP': 'データベースやデータの構造定義',
    },
  },
  {
    word: 'BRANCH',
    category: 'programming',
    difficulty: 'medium',
    hints: {
      'zh-CN': 'Git 中用于并行开发的独立提交线',
      'en-US': 'Independent line of development in Git',
      'ja-JP': 'Gitで並行開発を行うための開発ライン',
    },
  },
  {
    word: 'LAMBDA',
    category: 'programming',
    difficulty: 'medium',
    hints: {
      'zh-CN': '常见于函数式编程的匿名函数概念',
      'en-US': 'Anonymous function expression in programming',
      'ja-JP': '名前を持たない関数（無名関数）の別名',
    },
  },
  {
    word: 'ALGORITHM',
    category: 'programming',
    difficulty: 'hard',
    hints: {
      'zh-CN': '解决特定计算问题的有限清晰步骤',
      'en-US': 'Step-by-step procedure for solving a problem',
      'ja-JP': '問題を解くための明確な手順や計算方法',
    },
  },
  {
    word: 'COMPILER',
    category: 'programming',
    difficulty: 'hard',
    hints: {
      'zh-CN': '将源代码整体翻译为目标代码的工具',
      'en-US': 'Tool translating source code into machine code',
      'ja-JP': 'ソースコードを機械語などに変換するソフト',
    },
  },
  {
    word: 'RECURSION',
    category: 'programming',
    difficulty: 'hard',
    hints: {
      'zh-CN': '函数在自身定义中调用自己的技巧',
      'en-US': 'Technique where a function calls itself',
      'ja-JP': '関数が自分自身を呼び出す手法',
    },
  },
  {
    word: 'ENCRYPTION',
    category: 'programming',
    difficulty: 'hard',
    hints: {
      'zh-CN': '将明文转换为密文以保护机密性的过程',
      'en-US': 'Converting plaintext into unreadable ciphertext',
      'ja-JP': '平文を秘匿化するため暗号文へ変換する処理',
    },
  },
  {
    word: 'MIDDLEWARE',
    category: 'programming',
    difficulty: 'hard',
    hints: {
      'zh-CN': '在请求到达路由处理器之前拦截处理的层',
      'en-US': 'Software layer processing requests between client and handler',
      'ja-JP': 'リクエスト処理の前後で共通処理を行う層',
    },
  },
  {
    word: 'INTERFACE',
    category: 'programming',
    difficulty: 'hard',
    hints: {
      'zh-CN': '定义对象结构或类必须遵循的契约规范',
      'en-US': 'Contract defining methods and properties a type must implement',
      'ja-JP': '型やクラスが実装すべき構造の約束事',
    },
  },

  // --- Animals (18) ---
  {
    word: 'TIGER',
    category: 'animals',
    difficulty: 'easy',
    hints: {
      'zh-CN': '身上有黑色条纹的大型猫科动物',
      'en-US': 'Large striped wild cat native to Asia',
      'ja-JP': '黒い縞模様を持つ大型のネコ科動物',
    },
  },
  {
    word: 'PANDA',
    category: 'animals',
    difficulty: 'easy',
    hints: {
      'zh-CN': '爱吃竹子的黑白相间珍稀动物',
      'en-US': 'Black-and-white bear known for eating bamboo',
      'ja-JP': '竹を食べることで有名な白黒のクマ',
    },
  },
  {
    word: 'KOALA',
    category: 'animals',
    difficulty: 'easy',
    hints: {
      'zh-CN': '栖息在澳大利亚桉树上的有袋动物',
      'en-US': 'Australian marsupial that sleeps in eucalyptus trees',
      'ja-JP': 'ユーカリの木の上で暮らすオーストラリアの動物',
    },
  },
  {
    word: 'WHALE',
    category: 'animals',
    difficulty: 'easy',
    hints: {
      'zh-CN': '海洋中体型最大的哺乳动物',
      'en-US': 'Largest marine mammal in the ocean',
      'ja-JP': '海で暮らす世界最大の哺乳類',
    },
  },
  {
    word: 'EAGLE',
    category: 'animals',
    difficulty: 'easy',
    hints: {
      'zh-CN': '视力极佳、展翅高飞的大型猛禽',
      'en-US': 'Large bird of prey with sharp eyesight',
      'ja-JP': '鋭い視力を持つ大型の猛禽類',
    },
  },
  {
    word: 'ZEBRA',
    category: 'animals',
    difficulty: 'easy',
    hints: {
      'zh-CN': '非洲草原上长着黑白条纹的马科动物',
      'en-US': 'African horse-like animal with bold stripes',
      'ja-JP': '白と黒の縞模様を持つアフリカの動物',
    },
  },
  {
    word: 'DOLPHIN',
    category: 'animals',
    difficulty: 'medium',
    hints: {
      'zh-CN': '聪明且擅长回声定位的海洋哺乳动物',
      'en-US': 'Intelligent sea mammal using echolocation',
      'ja-JP': '知能が高く超音波で周囲を探る海の哺乳類',
    },
  },
  {
    word: 'PENGUIN',
    category: 'animals',
    difficulty: 'medium',
    hints: {
      'zh-CN': '不会飞但极擅长游泳的南半球鸟类',
      'en-US': 'Flightless bird that swims gracefully in cold seas',
      'ja-JP': '飛べないが泳ぎが得意な南半球の鳥',
    },
  },
  {
    word: 'GIRAFFE',
    category: 'animals',
    difficulty: 'medium',
    hints: {
      'zh-CN': '世界上脖子最长的陆生动物',
      'en-US': 'Tallest land animal with a very long neck',
      'ja-JP': '首がとても長い世界で最も背が高い陸上動物',
    },
  },
  {
    word: 'PANTHER',
    category: 'animals',
    difficulty: 'medium',
    hints: {
      'zh-CN': '常指通体漆黑的敏捷大型猫科动物',
      'en-US': 'Sleek, dark-coated big wild cat',
      'ja-JP': '黒い毛並みで知られる敏捷な大型ネコ科動物',
    },
  },
  {
    word: 'OCTOPUS',
    category: 'animals',
    difficulty: 'medium',
    hints: {
      'zh-CN': '有八条腕足且能喷墨逃生的软体动物',
      'en-US': 'Eight-armed sea creature that sprays ink',
      'ja-JP': '8本の腕を持ち墨を吐く海の生き物',
    },
  },
  {
    word: 'HAMSTER',
    category: 'animals',
    difficulty: 'medium',
    hints: {
      'zh-CN': '喜欢在滚轮上奔跑、颊囊会塞食物的小宠物',
      'en-US': 'Small pet rodent with stretchy cheek pouches',
      'ja-JP': '頬袋にエサをためて回し車で遊ぶ小動物',
    },
  },
  {
    word: 'CHAMELEON',
    category: 'animals',
    difficulty: 'hard',
    hints: {
      'zh-CN': '能随环境改变体色并独立转动双眼的爬行动物',
      'en-US': 'Lizard famous for changing its skin color',
      'ja-JP': '周囲に合わせて体色を変えられるトカゲ',
    },
  },
  {
    word: 'BUTTERFLY',
    category: 'animals',
    difficulty: 'hard',
    hints: {
      'zh-CN': '由毛毛虫羽化而成、翅膀绚丽的昆虫',
      'en-US': 'Colorful winged insect transformed from a caterpillar',
      'ja-JP': '幼虫からさなぎを経て羽化する美しい羽の昆虫',
    },
  },
  {
    word: 'KANGAROO',
    category: 'animals',
    difficulty: 'hard',
    hints: {
      'zh-CN': '靠强壮后腿跳跃并有育儿袋的澳大利亚动物',
      'en-US': 'Hopping Australian marsupial with a pouch',
      'ja-JP': 'お腹の袋で子を育て大きく跳ねる動物',
    },
  },
  {
    word: 'CROCODILE',
    category: 'animals',
    difficulty: 'hard',
    hints: {
      'zh-CN': '栖息于淡水河流、拥有强力咬合的古老爬行动物',
      'en-US': 'Large semi-aquatic reptile with powerful jaws',
      'ja-JP': '強靭な顎を持つ水辺の大型爬虫類',
    },
  },
  {
    word: 'FLAMINGO',
    category: 'animals',
    difficulty: 'hard',
    hints: {
      'zh-CN': '浑身粉红、喜欢单腿站立的长腿涉禽',
      'en-US': 'Pink wading bird known for standing on one leg',
      'ja-JP': '片足で立つ姿が有名なピンク色の水鳥',
    },
  },
  {
    word: 'HEDGEHOG',
    category: 'animals',
    difficulty: 'hard',
    hints: {
      'zh-CN': '背部覆满硬刺、遇险时会蜷成球的小动物',
      'en-US': 'Small spiny mammal that rolls into a ball',
      'ja-JP': '背中に針があり危険時に丸くなる小動物',
    },
  },

  // --- Food (18) ---
  {
    word: 'SUSHI',
    category: 'food',
    difficulty: 'easy',
    hints: {
      'zh-CN': '醋饭搭配生鱼片或海苔卷的日本经典料理',
      'en-US': 'Japanese dish of vinegared rice with seafood',
      'ja-JP': '酢飯に魚介などを合わせた日本の代表的な料理',
    },
  },
  {
    word: 'PIZZA',
    category: 'food',
    difficulty: 'easy',
    hints: {
      'zh-CN': '铺满番茄酱与芝士烘烤的圆形意式面饼',
      'en-US': 'Baked Italian flatbread topped with sauce and cheese',
      'ja-JP': 'トマトソースとチーズを乗せて焼くイタリア料理',
    },
  },
  {
    word: 'PASTA',
    category: 'food',
    difficulty: 'easy',
    hints: {
      'zh-CN': '意大利餐桌上最常见的各类面食统称',
      'en-US': 'Staple Italian noodle dishes in many shapes',
      'ja-JP': 'スパゲッティなどのイタリア麺類の総称',
    },
  },
  {
    word: 'MANGO',
    category: 'food',
    difficulty: 'easy',
    hints: {
      'zh-CN': '香甜多汁、果核扁平的金黄色热带水果',
      'en-US': 'Sweet golden tropical stone fruit',
      'ja-JP': '甘く香り高い黄色い南国フルーツ',
    },
  },
  {
    word: 'RAMEN',
    category: 'food',
    difficulty: 'easy',
    hints: {
      'zh-CN': '配有浓郁高汤、叉烧与溏心蛋的日式汤面',
      'en-US': 'Japanese noodle soup served in savory broth',
      'ja-JP': 'スープと中華麺に具材をのせる人気麺料理',
    },
  },
  {
    word: 'BREAD',
    category: 'food',
    difficulty: 'easy',
    hints: {
      'zh-CN': '由面粉发酵烘烤而成的松软主食',
      'en-US': 'Baked staple food made from flour and water',
      'ja-JP': '小麦粉と水を発酵させて焼いた主食',
    },
  },
  {
    word: 'BURGER',
    category: 'food',
    difficulty: 'medium',
    hints: {
      'zh-CN': '两片圆形面包中间夹着肉饼与蔬菜的快餐',
      'en-US': 'Grilled patty served inside a sliced round bun',
      'ja-JP': '丸いパンに肉パティや野菜を挟んだ料理',
    },
  },
  {
    word: 'CHEESE',
    category: 'food',
    difficulty: 'medium',
    hints: {
      'zh-CN': '牛奶发酵浓缩而成的乳制品，可拉丝',
      'en-US': 'Dairy food made from fermented milk curds',
      'ja-JP': '牛乳を発酵・熟成させて作る乳製品',
    },
  },
  {
    word: 'NOODLE',
    category: 'food',
    difficulty: 'medium',
    hints: {
      'zh-CN': '亚洲餐饮中极常见的细长面条',
      'en-US': 'Long thin strip of unleavened dough',
      'ja-JP': '小麦粉やそば粉で作る細長い麺',
    },
  },
  {
    word: 'COFFEE',
    category: 'food',
    difficulty: 'medium',
    hints: {
      'zh-CN': '烘焙咖啡豆冲泡出的提神饮品',
      'en-US': 'Brewed dark drink made from roasted beans',
      'ja-JP': '焙煎した豆を淹れる香り高い飲み物',
    },
  },
  {
    word: 'SALMON',
    category: 'food',
    difficulty: 'medium',
    hints: {
      'zh-CN': '肉质呈橙红色、富含 Omega-3 的海鱼',
      'en-US': 'Pink-fleshed fish rich in omega-3 fatty acids',
      'ja-JP': 'オレンジ色の身が特徴で寿司にも人気の魚',
    },
  },
  {
    word: 'MUFFIN',
    category: 'food',
    difficulty: 'medium',
    hints: {
      'zh-CN': '装在小纸杯中烘烤的松软小蛋糕',
      'en-US': 'Small dome-shaped quick bread or cake',
      'ja-JP': 'カップ型で焼き上げるふんわりした焼き菓子',
    },
  },
  {
    word: 'CHOCOLATE',
    category: 'food',
    difficulty: 'hard',
    hints: {
      'zh-CN': '由可可豆制成、入口即化的甜蜜零食',
      'en-US': 'Sweet treat crafted from roasted cacao beans',
      'ja-JP': 'カカオ豆を原料に作られる甘いお菓子',
    },
  },
  {
    word: 'CROISSANT',
    category: 'food',
    difficulty: 'hard',
    hints: {
      'zh-CN': '外形如新月、层次酥脆的法式黄油面包',
      'en-US': 'Buttery crescent-shaped flaky French pastry',
      'ja-JP': '三日月形でバター香るサクサクのパン',
    },
  },
  {
    word: 'BLUEBERRY',
    category: 'food',
    difficulty: 'hard',
    hints: {
      'zh-CN': '深蓝紫色小浆果，富含花青素与抗氧化物',
      'en-US': 'Small dark-blue berry packed with antioxidants',
      'ja-JP': '抗酸化成分が豊富な濃い青紫色の小さな果実',
    },
  },
  {
    word: 'PINEAPPLE',
    category: 'food',
    difficulty: 'hard',
    hints: {
      'zh-CN': '外皮带刺、顶着绿叶冠的酸甜热带水果',
      'en-US': 'Spiky tropical fruit topped with a leafy crown',
      'ja-JP': 'トゲのある皮と葉の冠を持つ甘酸っぱい南国果実',
    },
  },
  {
    word: 'SPAGHETTI',
    category: 'food',
    difficulty: 'hard',
    hints: {
      'zh-CN': '最经典的实心细长意大利面条',
      'en-US': 'Classic long, thin, solid Italian pasta',
      'ja-JP': '細長く丸い断面が特徴の定番イタリア麺',
    },
  },
  {
    word: 'DUMPLING',
    category: 'food',
    difficulty: 'hard',
    hints: {
      'zh-CN': '面皮包馅、可煮可蒸可煎的传统美食',
      'en-US': 'Savory stuffed dough pocket, boiled or pan-fried',
      'ja-JP': '皮で餡を包んで茹でたり焼いたりする料理',
    },
  },

  // --- Science (18) ---
  {
    word: 'ATOM',
    category: 'science',
    difficulty: 'easy',
    hints: {
      'zh-CN': '化学变化中保持元素性质的基本微粒',
      'en-US': 'Smallest basic unit of a chemical element',
      'ja-JP': '物質を構成する基本的な小さな粒子',
    },
  },
  {
    word: 'LASER',
    category: 'science',
    difficulty: 'easy',
    hints: {
      'zh-CN': '高度相干、亮度极高的受激辐射光束',
      'en-US': 'Highly focused beam of coherent light',
      'ja-JP': '指向性とエネルギーが高い光線',
    },
  },
  {
    word: 'ORBIT',
    category: 'science',
    difficulty: 'easy',
    hints: {
      'zh-CN': '天体绕另一天体运行的弯曲路径',
      'en-US': 'Curved path of a planet around a star',
      'ja-JP': '天体が他の天体の周りを回る道筋',
    },
  },
  {
    word: 'SOLAR',
    category: 'science',
    difficulty: 'easy',
    hints: {
      'zh-CN': '与太阳或太阳能直接相关的形容词',
      'en-US': 'Relating to the sun or its radiant energy',
      'ja-JP': '太陽や太陽光エネルギーに関する語',
    },
  },
  {
    word: 'PRISM',
    category: 'science',
    difficulty: 'easy',
    hints: {
      'zh-CN': '能把白光色散成七色彩虹的透明几何体',
      'en-US': 'Glass shape that splits white light into a rainbow',
      'ja-JP': '白い光を虹色のスペクトルに分ける透明な三角柱',
    },
  },
  {
    word: 'MAGMA',
    category: 'science',
    difficulty: 'easy',
    hints: {
      'zh-CN': '存在于地壳深处的炽热熔融岩石',
      'en-US': 'Hot molten rock beneath the Earth crust',
      'ja-JP': '地下深くにある高温の溶けた岩石',
    },
  },
  {
    word: 'PLANET',
    category: 'science',
    difficulty: 'medium',
    hints: {
      'zh-CN': '绕恒星公转且自身不发光的大天体',
      'en-US': 'Large celestial body orbiting a star',
      'ja-JP': '恒星の周りを公転する大きな天体',
    },
  },
  {
    word: 'GALAXY',
    category: 'science',
    difficulty: 'medium',
    hints: {
      'zh-CN': '由数以亿计恒星与星云组成的庞大系统',
      'en-US': 'Vast system of billions of stars held by gravity',
      'ja-JP': '無数の恒星や星雲が重力で集まった天体集団',
    },
  },
  {
    word: 'PHOTON',
    category: 'science',
    difficulty: 'medium',
    hints: {
      'zh-CN': '传递电磁相互作用、构成光的基本粒子',
      'en-US': 'Elementary quantum particle of light',
      'ja-JP': '光を粒子として見たときの基本単位',
    },
  },
  {
    word: 'FOSSIL',
    category: 'science',
    difficulty: 'medium',
    hints: {
      'zh-CN': '保存于岩层中的远古生物遗骸或遗迹',
      'en-US': 'Preserved remains of ancient life in rock',
      'ja-JP': '地層に残された太古の生物の痕跡',
    },
  },
  {
    word: 'OXYGEN',
    category: 'science',
    difficulty: 'medium',
    hints: {
      'zh-CN': '约占空气体积 21%、维持呼吸必需的气体',
      'en-US': 'Gas making up about 21% of Earth air',
      'ja-JP': '空気の約21%を占め呼吸に不可欠な気体',
    },
  },
  {
    word: 'QUASAR',
    category: 'science',
    difficulty: 'medium',
    hints: {
      'zh-CN': '宇宙深处由超大质量黑洞驱动的极亮天体',
      'en-US': 'Extremely bright distant galactic nucleus',
      'ja-JP': '遠方宇宙で非常に明るく輝く活動銀河核',
    },
  },
  {
    word: 'GRAVITY',
    category: 'science',
    difficulty: 'hard',
    hints: {
      'zh-CN': '使万物相互吸引并让行星绕日运行的力',
      'en-US': 'Fundamental force pulling masses together',
      'ja-JP': '物体同士を引き寄せ惑星を公転させる力',
    },
  },
  {
    word: 'MOLECULE',
    category: 'science',
    difficulty: 'hard',
    hints: {
      'zh-CN': '由两个或多个原子通过化学键结合而成',
      'en-US': 'Group of atoms bonded together chemically',
      'ja-JP': '複数の原子が化学結合してできた粒子',
    },
  },
  {
    word: 'ELECTRON',
    category: 'science',
    difficulty: 'hard',
    hints: {
      'zh-CN': '带负电荷、在原子核外运动的基本粒子',
      'en-US': 'Negatively charged subatomic particle',
      'ja-JP': '負の電荷を持ち原子核の周りを回る粒子',
    },
  },
  {
    word: 'ECLIPSE',
    category: 'science',
    difficulty: 'hard',
    hints: {
      'zh-CN': '日月地排成一线时出现的遮挡天文现象',
      'en-US': 'Event when one celestial body blocks another',
      'ja-JP': '太陽や月が別の天体に隠される天文現象',
    },
  },
  {
    word: 'SPECTRUM',
    category: 'science',
    difficulty: 'hard',
    hints: {
      'zh-CN': '光线按波长或频率展开形成的连续色带',
      'en-US': 'Band of colors separated by wavelength',
      'ja-JP': '光を波長順に分解して並べた帯',
    },
  },
  {
    word: 'TELESCOPE',
    category: 'science',
    difficulty: 'hard',
    hints: {
      'zh-CN': '用于观测遥远星辰与星系的光学仪器',
      'en-US': 'Optical instrument for viewing distant stars',
      'ja-JP': '遠くの星や天体を拡大して観測する器具',
    },
  },

  // --- Travel (18) ---
  {
    word: 'TRAIN',
    category: 'travel',
    difficulty: 'easy',
    hints: {
      'zh-CN': '沿着铁轨高速运行的长途交通工具',
      'en-US': 'Connected rail cars running along steel tracks',
      'ja-JP': '線路の上を走る長距離移動に便利な乗り物',
    },
  },
  {
    word: 'HOTEL',
    category: 'travel',
    difficulty: 'easy',
    hints: {
      'zh-CN': '旅途中提供住宿与客房服务的建筑',
      'en-US': 'Building offering paid lodging for travelers',
      'ja-JP': '旅行者が宿泊する部屋を提供する施設',
    },
  },
  {
    word: 'BEACH',
    category: 'travel',
    difficulty: 'easy',
    hints: {
      'zh-CN': '海边布满细沙、适合散步晒太阳的地带',
      'en-US': 'Sandy shoreline beside an ocean or lake',
      'ja-JP': '海のそばに広がる砂浜のエリア',
    },
  },
  {
    word: 'TOKYO',
    category: 'travel',
    difficulty: 'easy',
    hints: {
      'zh-CN': '位于本州东部的日本首都与国际大都市',
      'en-US': 'Bustling capital city of Japan',
      'ja-JP': '日本の首都で世界有数の大都市',
    },
  },
  {
    word: 'PARIS',
    category: 'travel',
    difficulty: 'easy',
    hints: {
      'zh-CN': '拥有埃菲尔铁塔的法国浪漫之都',
      'en-US': 'French capital home to the Eiffel Tower',
      'ja-JP': 'エッフェル塔で有名なフランスの首都',
    },
  },
  {
    word: 'FERRY',
    category: 'travel',
    difficulty: 'easy',
    hints: {
      'zh-CN': '往返海峡或河流两岸运送旅客车辆的船',
      'en-US': 'Boat carrying passengers across a body of water',
      'ja-JP': '海や川を渡って人や車を運ぶ定期船',
    },
  },
  {
    word: 'ISLAND',
    category: 'travel',
    difficulty: 'medium',
    hints: {
      'zh-CN': '四面环水的陆地，热门海岛度假地',
      'en-US': 'Landmass completely surrounded by water',
      'ja-JP': '四方を海に囲まれた陸地',
    },
  },
  {
    word: 'DESERT',
    category: 'travel',
    difficulty: 'medium',
    hints: {
      'zh-CN': '气候干燥、沙丘绵延的广袤地带',
      'en-US': 'Arid landscape covered with sand and dunes',
      'ja-JP': '雨が非常に少なく砂丘が広がる乾燥地域',
    },
  },
  {
    word: 'CANYON',
    category: 'travel',
    difficulty: 'medium',
    hints: {
      'zh-CN': '河流长期冲刷形成的陡峭深邃山谷',
      'en-US': 'Deep valley with steep cliffs carved by a river',
      'ja-JP': '川の流れに削られてできた深い谷',
    },
  },
  {
    word: 'SUBWAY',
    category: 'travel',
    difficulty: 'medium',
    hints: {
      'zh-CN': '穿梭于城市地下的快捷轨道交通',
      'en-US': 'Underground urban rail transit system',
      'ja-JP': '都市の地下を走る公共交通機関',
    },
  },
  {
    word: 'TICKET',
    category: 'travel',
    difficulty: 'medium',
    hints: {
      'zh-CN': '乘车、登机或进入景区所需的凭证',
      'en-US': 'Pass granting entry to a ride or attraction',
      'ja-JP': '乗り物や施設を利用するための乗車券・入場券',
    },
  },
  {
    word: 'MUSEUM',
    category: 'travel',
    difficulty: 'medium',
    hints: {
      'zh-CN': '收藏并展示历史文物与艺术品的场馆',
      'en-US': 'Place displaying historical or artistic exhibits',
      'ja-JP': '歴史資料や美術品を展示・保存する施設',
    },
  },
  {
    word: 'PASSPORT',
    category: 'travel',
    difficulty: 'hard',
    hints: {
      'zh-CN': '跨国旅行出入境时必备的官方身份本子',
      'en-US': 'Official document required for international travel',
      'ja-JP': '海外旅行の出入国に必要な公的身分証',
    },
  },
  {
    word: 'MOUNTAIN',
    category: 'travel',
    difficulty: 'hard',
    hints: {
      'zh-CN': '高耸于地表、吸引徒步与登山者的地形',
      'en-US': 'Tall natural elevation of the Earth surface',
      'ja-JP': '高くそびえ登山やハイキングで人気の地形',
    },
  },
  {
    word: 'SUITCASE',
    category: 'travel',
    difficulty: 'hard',
    hints: {
      'zh-CN': '远行时用来装衣物和用品的带轮箱子',
      'en-US': 'Wheeled case used to pack clothes for a trip',
      'ja-JP': '旅行の衣類などを詰めるキャスター付きのかばん',
    },
  },
  {
    word: 'COMPASS',
    category: 'travel',
    difficulty: 'hard',
    hints: {
      'zh-CN': '利用磁针始终指向南北方向的导航工具',
      'en-US': 'Navigation tool showing magnetic north',
      'ja-JP': '磁針を使って方角を調べる携帯器具',
    },
  },
  {
    word: 'LUGGAGE',
    category: 'travel',
    difficulty: 'hard',
    hints: {
      'zh-CN': '旅客随身携带或托运的全部行李总称',
      'en-US': 'Suitcases and bags carried by a traveler',
      'ja-JP': '旅行者が持ち運ぶスーツケースなどの手荷物',
    },
  },
  {
    word: 'AIRPORT',
    category: 'travel',
    difficulty: 'hard',
    hints: {
      'zh-CN': '航班起降、办理值机与安检的交通枢纽',
      'en-US': 'Hub where commercial planes land and depart',
      'ja-JP': '飛行機が離着陸し搭乗手続きを行う施設',
    },
  },
]

export function createEmptyScores(): ScoreBoard {
  return { wins: 0, losses: 0, streak: 0, bestStreak: 0 }
}

export function isCategoryFilter(value: unknown): value is CategoryFilter {
  return value === 'all' || SUPPORTED_CATEGORIES.includes(value as WordCategory)
}

export function isDifficultyFilter(value: unknown): value is DifficultyFilter {
  return value === 'all' || SUPPORTED_DIFFICULTIES.includes(value as Difficulty)
}

/** Normalize a single ASCII English letter input to uppercase A-Z, or null if invalid. */
export function normalizeLetter(input: unknown): string | null {
  if (typeof input !== 'string') return null
  if (input.length !== 1) return null
  const upper = input.toUpperCase()
  const code = upper.charCodeAt(0)
  if (code < 65 || code > 90) return null
  return upper
}

export function isValidWord(word: unknown): word is string {
  return typeof word === 'string' && word.length > 0 && /^[A-Z]+$/.test(word)
}

export function filterWordBank(
  categoryFilter: CategoryFilter = 'all',
  difficultyFilter: DifficultyFilter = 'all'
): WordEntry[] {
  const cat = isCategoryFilter(categoryFilter) ? categoryFilter : 'all'
  const diff = isDifficultyFilter(difficultyFilter) ? difficultyFilter : 'all'
  return WORD_BANK.filter(
    entry =>
      (cat === 'all' || entry.category === cat) &&
      (diff === 'all' || entry.difficulty === diff)
  )
}

function clampUnitRandom(raw: number): number {
  if (!Number.isFinite(raw)) return 0
  if (raw < 0) return 0
  if (raw >= 1) return 0.999999999
  return raw
}

/** Pick a word matching category/difficulty using an injectable RNG. */
export function pickWord(
  categoryFilter: CategoryFilter = 'all',
  difficultyFilter: DifficultyFilter = 'all',
  rng: () => number = Math.random,
  excludeWord?: string
): WordEntry {
  const basePool = filterWordBank(categoryFilter, difficultyFilter)
  const fallbackPool = basePool.length > 0 ? basePool : WORD_BANK
  const normalizedExclude = typeof excludeWord === 'string' ? excludeWord.toUpperCase() : ''
  const filtered =
    fallbackPool.length > 1 && normalizedExclude
      ? fallbackPool.filter(item => item.word !== normalizedExclude)
      : fallbackPool
  const pool = filtered.length > 0 ? filtered : fallbackPool
  const idx = Math.floor(clampUnitRandom(rng()) * pool.length)
  return pool[idx]
}

export function getWrongLetters(word: string, guessedLetters: readonly string[]): string[] {
  if (!isValidWord(word) || !Array.isArray(guessedLetters)) return []
  return guessedLetters.filter(ch => !word.includes(ch))
}

export function getCorrectLetters(word: string, guessedLetters: readonly string[]): string[] {
  if (!isValidWord(word) || !Array.isArray(guessedLetters)) return []
  return guessedLetters.filter(ch => word.includes(ch))
}

export function getMaskedWord(word: string, guessedLetters: readonly string[]): string[] {
  if (!isValidWord(word)) return []
  const guessed = new Set(Array.isArray(guessedLetters) ? guessedLetters : [])
  return word.split('').map(ch => (guessed.has(ch) ? ch : '_'))
}

export function isWordSolved(word: string, guessedLetters: readonly string[]): boolean {
  if (!isValidWord(word) || !Array.isArray(guessedLetters)) return false
  const guessed = new Set(guessedLetters)
  for (let i = 0; i < word.length; i++) {
    if (!guessed.has(word[i])) return false
  }
  return true
}

export function getRemainingAttempts(state: GameState): number {
  if (!state || typeof state.maxWrong !== 'number' || typeof state.wrongCount !== 'number') {
    return 0
  }
  return Math.max(0, state.maxWrong - state.wrongCount)
}

/** Map wrongCount/maxWrong to discrete SVG drawing stage (0..HANGMAN_STAGE_COUNT). */
export function getHangmanStage(wrongCount: number, maxWrong: number = DEFAULT_MAX_WRONG): number {
  if (!Number.isFinite(wrongCount) || wrongCount <= 0) return 0
  if (!Number.isFinite(maxWrong) || maxWrong <= 0) return HANGMAN_STAGE_COUNT
  if (wrongCount >= maxWrong) return HANGMAN_STAGE_COUNT
  return Math.min(
    HANGMAN_STAGE_COUNT,
    Math.ceil((wrongCount / maxWrong) * HANGMAN_STAGE_COUNT)
  )
}

export function isValidState(state: unknown): state is GameState {
  if (!state || typeof state !== 'object') return false
  const s = state as GameState
  return (
    isValidWord(s.word) &&
    Array.isArray(s.guessedLetters) &&
    typeof s.wrongCount === 'number' &&
    Number.isInteger(s.wrongCount) &&
    s.wrongCount >= 0 &&
    typeof s.maxWrong === 'number' &&
    Number.isInteger(s.maxWrong) &&
    s.maxWrong > 0 &&
    (s.status === 'playing' || s.status === 'won' || s.status === 'lost')
  )
}

export function createInitialState(options: InitialStateOptions = {}): GameState {
  const categoryFilter: CategoryFilter = isCategoryFilter(options.categoryFilter)
    ? options.categoryFilter
    : 'all'
  const difficultyFilter: DifficultyFilter = isDifficultyFilter(options.difficultyFilter)
    ? options.difficultyFilter
    : 'all'
  const maxWrong =
    typeof options.maxWrong === 'number' &&
    Number.isInteger(options.maxWrong) &&
    options.maxWrong >= 1 &&
    options.maxWrong <= 12
      ? options.maxWrong
      : DEFAULT_MAX_WRONG

  const entry =
    options.wordEntry && isValidWord(options.wordEntry.word)
      ? options.wordEntry
      : pickWord(categoryFilter, difficultyFilter, options.rng, options.excludeWord)

  return {
    word: entry.word.toUpperCase(),
    category: entry.category,
    difficulty: entry.difficulty,
    hints: { ...entry.hints },
    guessedLetters: [],
    wrongCount: 0,
    maxWrong,
    status: 'playing',
    hintVisible: options.hintVisible !== undefined ? options.hintVisible : true,
    categoryFilter,
    difficultyFilter,
  }
}

export function applyGuess(state: GameState, rawLetter: unknown): GuessResult {
  if (!isValidState(state)) {
    return { valid: false, errorCode: 'INVALID_STATE', state }
  }
  if (state.status !== 'playing') {
    return { valid: false, errorCode: 'GAME_OVER', state }
  }
  const letter = normalizeLetter(rawLetter)
  if (letter === null) {
    return { valid: false, errorCode: 'INVALID_LETTER', state }
  }
  if (state.guessedLetters.includes(letter)) {
    return { valid: false, errorCode: 'ALREADY_GUESSED', state }
  }

  const nextGuessed = [...state.guessedLetters, letter]
  const hit = state.word.includes(letter)
  const nextWrongCount = hit ? state.wrongCount : state.wrongCount + 1

  let nextStatus: GameStatus = 'playing'
  if (isWordSolved(state.word, nextGuessed)) {
    nextStatus = 'won'
  } else if (nextWrongCount >= state.maxWrong) {
    nextStatus = 'lost'
  }

  return {
    valid: true,
    hit,
    state: {
      ...state,
      guessedLetters: nextGuessed,
      wrongCount: nextWrongCount,
      status: nextStatus,
    },
  }
}

export function applyScore(scores: ScoreBoard, status: GameStatus): ScoreBoard {
  if (status === 'won') {
    const streak = scores.streak + 1
    return {
      wins: scores.wins + 1,
      losses: scores.losses,
      streak,
      bestStreak: Math.max(scores.bestStreak, streak),
    }
  }
  if (status === 'lost') {
    return {
      wins: scores.wins,
      losses: scores.losses + 1,
      streak: 0,
      bestStreak: scores.bestStreak,
    }
  }
  return scores
}
