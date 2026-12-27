/**
 * Pure frontend core engine for Trivia Quiz Game (知识问答游戏).
 * Zero network requests, zero persistence, zero external dependencies.
 * All state transitions are immutable and reject invalid inputs safely
 * by returning the exact original state reference.
 */

export type QuizCategory = 'history' | 'geography' | 'science' | 'daily'
export type QuizCategoryFilter = 'all' | QuizCategory
export type QuizDifficulty = 'easy' | 'medium' | 'hard'
export type QuizPhase = 'idle' | 'answering' | 'feedback' | 'finished'
export type AnswerOutcome = 'correct' | 'wrong' | 'timeout' | 'skipped'
export type QuizRating = 'S' | 'A' | 'B' | 'C' | 'D'

export interface TriviaQuestion {
  readonly id: string
  readonly category: QuizCategory
  readonly difficulty: QuizDifficulty
  readonly question: string
  readonly options: readonly [string, string, string, string]
  readonly correctIndex: 0 | 1 | 2 | 3
  readonly explanation: string
}

export interface QuizConfig {
  readonly category: QuizCategoryFilter
  readonly questionCount: number
  readonly timeLimitSeconds: number
}

export interface AnswerRecord {
  readonly question: TriviaQuestion
  readonly selectedIndex: number | null
  readonly outcome: AnswerOutcome
  readonly earnedScore: number
  readonly baseScore: number
  readonly speedBonus: number
  readonly streakBonus: number
  readonly streakAfter: number
  readonly timeSpentMs: number
  readonly usedFiftyFifty: boolean
}

export interface QuizGameState {
  readonly phase: QuizPhase
  readonly config: QuizConfig
  readonly questions: readonly TriviaQuestion[]
  readonly currentIndex: number
  readonly timeLimitMs: number
  readonly remainingMs: number
  readonly score: number
  readonly streak: number
  readonly maxStreak: number
  readonly correctCount: number
  readonly wrongCount: number
  readonly timeoutCount: number
  readonly skippedCount: number
  readonly fiftyFiftyRemaining: number
  readonly skipRemaining: number
  readonly eliminatedOptions: readonly number[]
  readonly usedFiftyFiftyOnCurrent: boolean
  readonly lastRecord: AnswerRecord | null
  readonly records: readonly AnswerRecord[]
}

export interface ScoreBreakdown {
  readonly baseScore: number
  readonly speedBonus: number
  readonly streakBonus: number
  readonly totalScore: number
}

export interface CategoryStat {
  readonly category: QuizCategory
  readonly total: number
  readonly correct: number
  readonly accuracy: number
}

export interface QuizSummary {
  readonly totalQuestions: number
  readonly answeredCount: number
  readonly correctCount: number
  readonly wrongCount: number
  readonly timeoutCount: number
  readonly skippedCount: number
  readonly accuracy: number
  readonly score: number
  readonly maxStreak: number
  readonly averageTimeMs: number
  readonly rating: QuizRating
  readonly categoryStats: readonly CategoryStat[]
}

export const QUIZ_CATEGORIES: readonly QuizCategory[] = [
  'history',
  'geography',
  'science',
  'daily',
]

export const QUESTION_COUNT_OPTIONS: readonly number[] = [5, 10, 15, 20]
export const TIME_LIMIT_OPTIONS: readonly number[] = [10, 15, 20, 30]

export const DEFAULT_CONFIG: QuizConfig = {
  category: 'all',
  questionCount: 10,
  timeLimitSeconds: 15,
}

export const BASE_SCORE = 100
export const MAX_SPEED_BONUS = 50
export const STREAK_STEP_BONUS = 20
export const MAX_STREAK_BONUS_LEVEL = 5
export const FIXED_TICK_MS = 100

/**
 * 80 original, fact-checked common-knowledge questions (20 per category).
 */
export const QUESTION_BANK: readonly TriviaQuestion[] = [
  // ==================== 历史 (history, 20) ====================
  {
    id: 'his-01',
    category: 'history',
    difficulty: 'easy',
    question: '中国历史上第一个统一的中央集权封建王朝是？',
    options: ['商朝', '秦朝', '汉朝', '唐朝'],
    correctIndex: 1,
    explanation: '公元前221年，秦始皇嬴政完成统一六国大业，建立秦朝，确立了中央集权的郡县制度。',
  },
  {
    id: 'his-02',
    category: 'history',
    difficulty: 'easy',
    question: '汉武帝时期两次出使西域、为丝绸之路开通奠定基础的是？',
    options: ['张骞', '班超', '卫青', '霍去病'],
    correctIndex: 0,
    explanation: '西汉外交家、探险家张骞于公元前138年和前119年两次出使西域，沟通了中原与西域的联系。',
  },
  {
    id: 'his-03',
    category: 'history',
    difficulty: 'easy',
    question: '东汉时期系统总结并改进造纸术的人物是？',
    options: ['张衡', '毕昇', '蔡伦', '祖冲之'],
    correctIndex: 2,
    explanation: '东汉蔡伦用树皮、麻头、破布和旧渔网等廉价原料改进了造纸工艺，后世称为“蔡侯纸”。',
  },
  {
    id: 'his-04',
    category: 'history',
    difficulty: 'easy',
    question: '中国第一部纪传体通史《史记》的作者是？',
    options: ['班固', '司马迁', '司马光', '陈寿'],
    correctIndex: 1,
    explanation: '西汉史学家司马迁撰写《史记》，记述了从黄帝到汉武帝时期约三千年的历史。',
  },
  {
    id: 'his-05',
    category: 'history',
    difficulty: 'medium',
    question: '贯通南北的隋朝大运河是在哪位皇帝在位时期开凿的？',
    options: ['隋文帝', '唐太宗', '汉武帝', '隋炀帝'],
    correctIndex: 3,
    explanation: '隋炀帝杨广在位期间征发民力开凿大运河，以洛阳为中心，连接海河、黄河、淮河、长江与钱塘江五大水系。',
  },
  {
    id: 'his-06',
    category: 'history',
    difficulty: 'easy',
    question: '泥活字印刷术是由北宋哪位工匠发明的？',
    options: ['毕昇', '沈括', '鲁班', '宋应星'],
    correctIndex: 0,
    explanation: '北宋庆历年间（1041—1048年），平民工匠毕昇发明了胶泥活字印刷术，沈括在《梦溪笔谈》中记载了这一发明。',
  },
  {
    id: 'his-07',
    category: 'history',
    difficulty: 'easy',
    question: '郑和七下西洋发生在哪个朝代？',
    options: ['唐朝', '宋朝', '明朝', '清朝'],
    correctIndex: 2,
    explanation: '1405年至1433年，明代航海家郑和奉命七次率船队远航西洋，最远到达非洲东海岸和红海沿岸。',
  },
  {
    id: 'his-08',
    category: 'history',
    difficulty: 'medium',
    question: '古希腊时期撰写《几何原本》的数学家是？',
    options: ['阿基米德', '欧几里得', '毕达哥拉斯', '亚里士多德'],
    correctIndex: 1,
    explanation: '欧几里得生活于公元前300年前后的亚历山大港，其《几何原本》是公理化几何学的奠基之作。',
  },
  {
    id: 'his-09',
    category: 'history',
    difficulty: 'easy',
    question: '文艺复兴时期创作名画《蒙娜丽莎》的意大利艺术家是？',
    options: ['列奥纳多·达·芬奇', '米开朗基罗', '拉斐尔', '波提切利'],
    correctIndex: 0,
    explanation: '《蒙娜丽莎》是意大利文艺复兴三杰之一达·芬奇的代表作，现收藏于法国卢浮宫博物馆。',
  },
  {
    id: 'his-10',
    category: 'history',
    difficulty: 'easy',
    question: '1492年率船队横渡大西洋抵达美洲的航海家是？',
    options: ['麦哲伦', '达·伽马', '迪亚士', '克里斯托弗·哥伦布'],
    correctIndex: 3,
    explanation: '1492年，哥伦布在西班牙王室支持下向西横渡大西洋，抵达加勒比海诸岛，开启了欧洲与美洲的大规模接触。',
  },
  {
    id: 'his-11',
    category: 'history',
    difficulty: 'easy',
    question: '18世纪下半叶开始的第一轮工业革命最早发源于哪个国家？',
    options: ['法国', '英国', '德国', '美国'],
    correctIndex: 1,
    explanation: '第一次工业革命以蒸汽机改良和纺织业机械化为标志，18世纪60年代首先在英国兴起。',
  },
  {
    id: 'his-12',
    category: 'history',
    difficulty: 'medium',
    question: '法国大革命爆发的标志性事件“攻占巴士底狱”发生在哪一年？',
    options: ['1776年', '1783年', '1789年', '1815年'],
    correctIndex: 2,
    explanation: '1789年7月14日，巴黎民众攻占了象征王权专制的巴士底狱，这一天后来成为法国国庆日。',
  },
  {
    id: 'his-13',
    category: 'history',
    difficulty: 'medium',
    question: '中国近代史上林则徐主持的“虎门销烟”发生在哪一年？',
    options: ['1839年', '1840年', '1842年', '1851年'],
    correctIndex: 0,
    explanation: '1839年6月，钦差大臣林则徐在广东虎门集中销毁收缴的鸦片，沉重打击了鸦片走私。',
  },
  {
    id: 'his-14',
    category: 'history',
    difficulty: 'easy',
    question: '古埃及法老最具代表性的巨型陵墓建筑形式是？',
    options: ['斗兽场', '金字塔', '神庙剧场', '凯旋门'],
    correctIndex: 1,
    explanation: '古埃及金字塔是古王国时期法老的陵墓，其中吉萨的胡夫金字塔规模最大。',
  },
  {
    id: 'his-15',
    category: 'history',
    difficulty: 'medium',
    question: '两河流域古巴比伦王国颁布的著名成文法典是？',
    options: ['十二铜表法', '查士丁尼法典', '汉谟拉比法典', '大宪章'],
    correctIndex: 2,
    explanation: '《汉谟拉比法典》刻在黑色玄武岩石柱上，是古代世界现存较早且保存较完整的成文法典之一。',
  },
  {
    id: 'his-16',
    category: 'history',
    difficulty: 'easy',
    question: '中国文学史上被称为“诗圣”的唐代诗人是？',
    options: ['李白', '杜甫', '白居易', '王维'],
    correctIndex: 1,
    explanation: '杜甫的诗作深刻反映社会现实，被誉为“诗史”，他本人被尊为“诗圣”；李白则被称为“诗仙”。',
  },
  {
    id: 'his-17',
    category: 'history',
    difficulty: 'easy',
    question: '1919年五四爱国运动首先爆发于哪座城市？',
    options: ['北京', '上海', '南京', '广州'],
    correctIndex: 0,
    explanation: '1919年5月4日，北京青年学生率先举行游行示威，反对巴黎和会损害中国主权，五四运动由此爆发。',
  },
  {
    id: 'his-18',
    category: 'history',
    difficulty: 'easy',
    question: '1969年阿波罗11号登月任务中，第一位踏上月球表面的宇航员是？',
    options: ['加加林', '奥尔德林', '柯林斯', '尼尔·阿姆斯特朗'],
    correctIndex: 3,
    explanation: '1969年7月20日（UTC），美国宇航员尼尔·阿姆斯特朗成为人类历史上首位踏上月球表面的人。',
  },
  {
    id: 'his-19',
    category: 'history',
    difficulty: 'medium',
    question: '编写大型药物学巨著《本草纲目》的明代医药学家是？',
    options: ['华佗', '张仲景', '李时珍', '孙思邈'],
    correctIndex: 2,
    explanation: '明代李时珍历时近三十年编成《本草纲目》，系统总结了16世纪以前中国的药物学成果。',
  },
  {
    id: 'his-20',
    category: 'history',
    difficulty: 'hard',
    question: '古希腊雅典卫城上建于公元前5世纪、供奉女神雅典娜的著名神庙是？',
    options: ['万神庙', '帕特农神庙', '阿波罗神庙', '宙斯神庙'],
    correctIndex: 1,
    explanation: '帕特农神庙建于公元前447—前432年，是古希腊多立克式建筑艺术的巅峰代表。',
  },

  // ==================== 地理 (geography, 20) ====================
  {
    id: 'geo-01',
    category: 'geography',
    difficulty: 'easy',
    question: '世界上陆地面积最大的大洲是？',
    options: ['亚洲', '非洲', '北美洲', '南美洲'],
    correctIndex: 0,
    explanation: '亚洲面积约4457万平方千米，约占世界陆地总面积的30%，是面积最大、人口最多的大洲。',
  },
  {
    id: 'geo-02',
    category: 'geography',
    difficulty: 'easy',
    question: '世界上面积最大、深度最深的大洋是？',
    options: ['大西洋', '印度洋', '太平洋', '北冰洋'],
    correctIndex: 2,
    explanation: '太平洋总面积超过1.6亿平方千米，约占地球海洋总面积的近一半，也是平均深度最大的大洋。',
  },
  {
    id: 'geo-03',
    category: 'geography',
    difficulty: 'easy',
    question: '世界陆地海拔最高峰珠穆朗玛峰位于哪条山脉？',
    options: ['安第斯山脉', '喜马拉雅山脉', '阿尔卑斯山脉', '落基山脉'],
    correctIndex: 1,
    explanation: '珠穆朗玛峰位于中国与尼泊尔边境的喜马拉雅山脉中段，海拔8848.86米。',
  },
  {
    id: 'geo-04',
    category: 'geography',
    difficulty: 'easy',
    question: '世界上面积最大的热带沙漠是？',
    options: ['塔克拉玛干沙漠', '阿拉伯沙漠', '戈壁沙漠', '撒哈拉沙漠'],
    correctIndex: 3,
    explanation: '撒哈拉沙漠横跨非洲北部，面积约900万平方千米以上，是地球上最大的热带荒漠。',
  },
  {
    id: 'geo-05',
    category: 'geography',
    difficulty: 'medium',
    question: '世界上流域面积和年径流量最大的河流是？',
    options: ['尼罗河', '亚马孙河', '长江', '密西西比河'],
    correctIndex: 1,
    explanation: '位于南美洲的亚马孙河流经热带雨林气候区，流量居全球之首，流域面积近700万平方千米。',
  },
  {
    id: 'geo-06',
    category: 'geography',
    difficulty: 'easy',
    question: '中国以及亚洲的第一长河是？',
    options: ['长江', '黄河', '珠江', '澜沧江'],
    correctIndex: 0,
    explanation: '长江全长约6300千米，发源于青藏高原唐古拉山脉，自西向东注入东海。',
  },
  {
    id: 'geo-07',
    category: 'geography',
    difficulty: 'easy',
    question: '日本的首都是哪座城市？',
    options: ['大阪', '京都', '东京', '横滨'],
    correctIndex: 2,
    explanation: '东京位于日本本州岛东部关东平原，是日本的政治、经济和文化中心。',
  },
  {
    id: 'geo-08',
    category: 'geography',
    difficulty: 'medium',
    question: '澳大利亚的法定首都是哪座城市？',
    options: ['悉尼', '堪培拉', '墨尔本', '布里斯班'],
    correctIndex: 1,
    explanation: '堪培拉是为了平衡悉尼与墨尔本争当首都的意见而新建的城市，自1927年起成为澳大利亚联邦政府所在地。',
  },
  {
    id: 'geo-09',
    category: 'geography',
    difficulty: 'easy',
    question: '位于埃及、连接地中海和红海的著名人工运河是？',
    options: ['苏伊士运河', '巴拿马运河', '基尔运河', '京杭大运河'],
    correctIndex: 0,
    explanation: '苏伊士运河1869年通航，使欧洲到亚洲的海运不必绕道非洲南端好望角，大幅缩短航程。',
  },
  {
    id: 'geo-10',
    category: 'geography',
    difficulty: 'easy',
    question: '位于中美洲、连接大西洋和太平洋的著名人工运河是？',
    options: ['苏伊士运河', '曼彻斯特运河', '科林斯运河', '巴拿马运河'],
    correctIndex: 3,
    explanation: '巴拿马运河1914年正式通航，是连接大西洋（加勒比海）与太平洋的重要航运咽喉。',
  },
  {
    id: 'geo-11',
    category: 'geography',
    difficulty: 'easy',
    question: '世界上陆地面积最小的主权国家是？',
    options: ['摩纳哥', '圣马力诺', '梵蒂冈', '瑙鲁'],
    correctIndex: 2,
    explanation: '梵蒂冈城国位于意大利罗马城内西北角，面积约0.44平方千米，是全球面积最小的主权国家。',
  },
  {
    id: 'geo-12',
    category: 'geography',
    difficulty: 'medium',
    question: '已知地球上最深的海沟是位于西太平洋的哪条海沟？',
    options: ['汤加海沟', '马里亚纳海沟', '爪哇海沟', '波多黎各海沟'],
    correctIndex: 1,
    explanation: '马里亚纳海沟中的挑战者深渊最大深度接近11000米，是目前地球已知海洋最深处。',
  },
  {
    id: 'geo-13',
    category: 'geography',
    difficulty: 'medium',
    question: '按水域表面积计算，世界上最大的淡水湖是？',
    options: ['苏必利尔湖', '贝加尔湖', '维多利亚湖', '青海湖'],
    correctIndex: 0,
    explanation: '北美洲五大湖之一的苏必利尔湖表面积约8.2万平方千米，是面积最大的淡水湖；贝加尔湖则是蓄水量和深度第一。',
  },
  {
    id: 'geo-14',
    category: 'geography',
    difficulty: 'medium',
    question: '赤道没有穿过以下哪个大洲？',
    options: ['非洲', '亚洲', '南美洲', '欧洲'],
    correctIndex: 3,
    explanation: '赤道穿过非洲、亚洲、大洋洲（岛屿）和南美洲，完全位于北半球的欧洲不被赤道穿过。',
  },
  {
    id: 'geo-15',
    category: 'geography',
    difficulty: 'easy',
    question: '世界上领土面积最大的国家是？',
    options: ['加拿大', '俄罗斯', '中国', '美国'],
    correctIndex: 1,
    explanation: '俄罗斯横跨欧亚大陆北部，陆地面积超过1700万平方千米，居世界第一位。',
  },
  {
    id: 'geo-16',
    category: 'geography',
    difficulty: 'easy',
    question: '中国陆地面积最大的省级行政区是？',
    options: ['西藏自治区', '内蒙古自治区', '新疆维吾尔自治区', '青海省'],
    correctIndex: 2,
    explanation: '新疆维吾尔自治区总面积约166万平方千米，约占中国陆地总面积的六分之一。',
  },
  {
    id: 'geo-17',
    category: 'geography',
    difficulty: 'easy',
    question: '世界上面积最大的岛屿是？',
    options: ['马达加斯加岛', '格陵兰岛', '台湾岛', '加里曼丹岛'],
    correctIndex: 1,
    explanation: '格陵兰岛位于北美洲东北部、北冰洋与大西洋之间，面积约216万平方千米，是世界第一大岛。',
  },
  {
    id: 'geo-18',
    category: 'geography',
    difficulty: 'medium',
    question: '非洲最高峰乞力马扎罗山位于哪个国家境内？',
    options: ['肯尼亚', '埃及', '坦桑尼亚', '南非'],
    correctIndex: 2,
    explanation: '乞力马扎罗山位于坦桑尼亚东北部靠近肯尼亚边境处，海拔约5895米，是非洲最高峰。',
  },
  {
    id: 'geo-19',
    category: 'geography',
    difficulty: 'easy',
    question: '中国地理位置最南端的省级行政区是？',
    options: ['广东省', '广西壮族自治区', '福建省', '海南省'],
    correctIndex: 3,
    explanation: '海南省管辖南海广大海域及岛礁，其最南端曾母暗沙附近是中国领土最南端区域。',
  },
  {
    id: 'geo-20',
    category: 'geography',
    difficulty: 'hard',
    question: '安第斯山脉纵贯哪一个大洲的西部？',
    options: ['南美洲', '北美洲', '非洲', '欧洲'],
    correctIndex: 0,
    explanation: '安第斯山脉沿南美洲西海岸绵延约7000千米以上，是地球上陆地最长的山脉。',
  },

  // ==================== 科学 (science, 20) ====================
  {
    id: 'sci-01',
    category: 'science',
    difficulty: 'easy',
    question: '地球干燥大气中体积占比最高的气体是？',
    options: ['氧气', '氮气', '二氧化碳', '氩气'],
    correctIndex: 1,
    explanation: '地球干燥空气中氮气约占78%，氧气约占21%，其余约1%为氩气、二氧化碳等气体。',
  },
  {
    id: 'sci-02',
    category: 'science',
    difficulty: 'easy',
    question: '在一个标准大气压下，纯水的沸点是多少摄氏度？',
    options: ['80℃', '90℃', '100℃', '120℃'],
    correctIndex: 2,
    explanation: '在标准大气压（101.325 kPa）下，纯水冰点为0℃，沸点为100℃。',
  },
  {
    id: 'sci-03',
    category: 'science',
    difficulty: 'easy',
    question: '太阳系八大行星中，距离太阳最近的行星是？',
    options: ['水星', '金星', '地球', '火星'],
    correctIndex: 0,
    explanation: '太阳系八大行星由近及远依次为水星、金星、地球、火星、木星、土星、天王星、海王星。',
  },
  {
    id: 'sci-04',
    category: 'science',
    difficulty: 'easy',
    question: '太阳系八大行星中，体积和质量最大的行星是？',
    options: ['土星', '海王星', '天王星', '木星'],
    correctIndex: 3,
    explanation: '木星是一颗气态巨行星，质量超过太阳系其他所有行星质量总和的两倍以上。',
  },
  {
    id: 'sci-05',
    category: 'science',
    difficulty: 'easy',
    question: '光在真空中的传播速度大约是每秒多少千米？',
    options: ['3万千米', '30万千米', '300万千米', '340米'],
    correctIndex: 1,
    explanation: '真空光速精确定义为299,792,458米/秒，日常计算常取约30万千米/秒。',
  },
  {
    id: 'sci-06',
    category: 'science',
    difficulty: 'easy',
    question: '化学元素周期表中，氧元素的化学符号是？',
    options: ['O', 'Ox', 'C', 'N'],
    correctIndex: 0,
    explanation: '氧（Oxygen）的原子序数为8，元素符号是O；C代表碳，N代表氮。',
  },
  {
    id: 'sci-07',
    category: 'science',
    difficulty: 'medium',
    question: '化学元素周期表中，金元素的化学符号是？',
    options: ['Ag', 'Fe', 'Au', 'Cu'],
    correctIndex: 2,
    explanation: '金（Gold）的元素符号Au源自其拉丁语名称“Aurum”；Ag为银，Fe为铁，Cu为铜。',
  },
  {
    id: 'sci-08',
    category: 'science',
    difficulty: 'medium',
    question: '人体正常的体细胞中通常含有多少条染色体？',
    options: ['23条', '46条', '48条', '64条'],
    correctIndex: 1,
    explanation: '人类体细胞包含23对共46条染色体，其中22对为常染色体，1对为性染色体。',
  },
  {
    id: 'sci-09',
    category: 'science',
    difficulty: 'easy',
    question: '绿色植物进行光合作用的主要细胞器是？',
    options: ['线粒体', '细胞核', '液泡', '叶绿体'],
    correctIndex: 3,
    explanation: '叶绿体含有叶绿素，能吸收光能并将二氧化碳和水转化为有机物和氧气。',
  },
  {
    id: 'sci-10',
    category: 'science',
    difficulty: 'easy',
    question: '常温常压下，声音在下列哪种介质中的传播速度最慢？',
    options: ['空气', '纯水', '钢铁', '木材'],
    correctIndex: 0,
    explanation: '一般而言声音在固体中传播最快、液体次之、气体最慢；常温下空气中声速约340米/秒。',
  },
  {
    id: 'sci-11',
    category: 'science',
    difficulty: 'easy',
    question: '提出三大运动定律和万有引力定律的物理学家是？',
    options: ['伽利略', '爱因斯坦', '艾萨克·牛顿', '麦克斯韦'],
    correctIndex: 2,
    explanation: '英国科学家牛顿在1687年出版的《自然哲学的数学原理》中系统阐述了经典力学基础。',
  },
  {
    id: 'sci-12',
    category: 'science',
    difficulty: 'medium',
    question: '1928年发现青霉素（盘尼西林）的苏格兰科学家是？',
    options: ['巴斯德', '亚历山大·弗莱明', '居里夫人', '达尔文'],
    correctIndex: 1,
    explanation: '弗莱明在培养皿中偶然发现青霉菌能抑制葡萄球菌生长，开启了抗生素治疗时代。',
  },
  {
    id: 'sci-13',
    category: 'science',
    difficulty: 'easy',
    question: '人体血液中主要负责运输氧气的血细胞是？',
    options: ['红细胞', '白细胞', '血小板', '淋巴细胞'],
    correctIndex: 0,
    explanation: '红细胞内富含血红蛋白，能够与氧气结合，将其从肺部输送至全身组织。',
  },
  {
    id: 'sci-14',
    category: 'science',
    difficulty: 'easy',
    question: '地球绕地轴自西向东自转一周，直接导致的自然现象是？',
    options: ['四季更替', '潮汐涨落', '月相变化', '昼夜交替'],
    correctIndex: 3,
    explanation: '地球自转产生昼夜交替和日月星辰的东升西落；地球公转及地轴倾斜则产生四季更替。',
  },
  {
    id: 'sci-15',
    category: 'science',
    difficulty: 'easy',
    question: '下列天体中，自身能够通过核聚变发光发热的恒星是？',
    options: ['月球', '太阳', '木星', '火星'],
    correctIndex: 1,
    explanation: '太阳是太阳系中心的一颗黄矮星，核心持续发生氢聚变为氦的反应并释放光和热。',
  },
  {
    id: 'sci-16',
    category: 'science',
    difficulty: 'easy',
    question: '在国际单位制（SI）中，力的导出单位是？',
    options: ['焦耳', '瓦特', '牛顿', '帕斯卡'],
    correctIndex: 2,
    explanation: '1牛顿（N）定义为使质量1千克的物体产生1米/二次方秒加速度所需的力。',
  },
  {
    id: 'sci-17',
    category: 'science',
    difficulty: 'easy',
    question: '纯水的化学式是？',
    options: ['H₂O', 'CO₂', 'NaCl', 'O₂'],
    correctIndex: 0,
    explanation: '每个水分子由2个氢原子和1个氧原子构成，因此化学式写作H₂O。',
  },
  {
    id: 'sci-18',
    category: 'science',
    difficulty: 'medium',
    question: '雨后天空出现的彩虹，主要是太阳光通过空气中小水滴发生什么现象形成的？',
    options: ['全反射吸收', '磁化', '干涉抵消', '折射与色散'],
    correctIndex: 3,
    explanation: '不同波长的可见光在水滴中折射角不同，经反射后再折射出，形成红到紫的连续光谱。',
  },
  {
    id: 'sci-19',
    category: 'science',
    difficulty: 'easy',
    question: '下列动物中，在生物学分类上属于哺乳动物的是？',
    options: ['鲨鱼', '鲸鱼', '企鹅', '鳄鱼'],
    correctIndex: 1,
    explanation: '鲸鱼虽然终生生活在水中，但用肺呼吸、胎生并分泌乳汁哺育幼崽，属于哺乳动物。',
  },
  {
    id: 'sci-20',
    category: 'science',
    difficulty: 'easy',
    question: '健康成年人在安静状态下，正常的腋下体温范围通常约为？',
    options: ['34℃～35℃', '35℃～35.5℃', '36℃～37℃', '38℃～39℃'],
    correctIndex: 2,
    explanation: '人体正常腋温一般在36℃至37℃之间，晨间略低、下午略高，属正常生理波动。',
  },

  // ==================== 生活 (daily, 20) ====================
  {
    id: 'day-01',
    category: 'daily',
    difficulty: 'easy',
    question: '在中国大陆，遇到火灾时应拨打的专用火警电话号码是？',
    options: ['110', '119', '120', '122'],
    correctIndex: 1,
    explanation: '中国大陆常用紧急电话：110报警、119火警、120医疗急救、122交通事故报警。',
  },
  {
    id: 'day-02',
    category: 'daily',
    difficulty: 'easy',
    question: '通用交通信号灯中，表示“禁止通行”的是哪种颜色？',
    options: ['红色', '黄色', '绿色', '蓝色'],
    correctIndex: 0,
    explanation: '红灯停、绿灯行、黄灯警示减速准备停车，全球道路交通普遍采用这一颜色规范。',
  },
  {
    id: 'day-03',
    category: 'daily',
    difficulty: 'easy',
    question: '家庭炒菜时油锅突然起火，最安全有效的扑救做法是？',
    options: ['立即用水泼灭', '端起油锅跑出厨房', '迅速盖上锅盖并关火', '对着火苗用力吹气'],
    correctIndex: 2,
    explanation: '油比水轻，泼水会让热油飞溅扩大火势；盖上锅盖隔绝氧气并关闭燃气开关才能安全灭火。',
  },
  {
    id: 'day-04',
    category: 'daily',
    difficulty: 'medium',
    question: '国际标准（ISO 216）中，一张常见A4打印纸的尺寸约为？',
    options: ['182毫米 × 257毫米', '210毫米 × 297毫米', '297毫米 × 420毫米', '148毫米 × 210毫米'],
    correctIndex: 1,
    explanation: 'A系列纸张长宽比约为1:√2，其中A4为210mm × 297mm，A3是两张A4拼成的297mm × 420mm。',
  },
  {
    id: 'day-05',
    category: 'daily',
    difficulty: 'medium',
    question: '一架标准现代钢琴一共有多少个琴键（含白键与黑键）？',
    options: ['61个', '76个', '84个', '88个'],
    correctIndex: 3,
    explanation: '标准现代钢琴共有88个琴键，由52个白键和36个黑键组成，音域覆盖A0至C8。',
  },
  {
    id: 'day-06',
    category: 'daily',
    difficulty: 'easy',
    question: '标准十一人制足球比赛中，每队同时在场上（含守门员）最多有几名球员？',
    options: ['11人', '10人', '9人', '12人'],
    correctIndex: 0,
    explanation: '标准足球比赛每队上场11人（1名守门员加10名场上球员），比赛期间按规则可进行换人。',
  },
  {
    id: 'day-07',
    category: 'daily',
    difficulty: 'easy',
    question: '标准五人制篮球比赛中，每队同时在场上比赛的球员人数是？',
    options: ['3人', '4人', '5人', '6人'],
    correctIndex: 2,
    explanation: '标准室内篮球比赛每队同时有5名球员在场，通常分工为后卫、前锋与中锋。',
  },
  {
    id: 'day-08',
    category: 'daily',
    difficulty: 'easy',
    question: '二十四节气中，标志夏季开始的节气是？',
    options: ['春分', '立夏', '芒种', '夏至'],
    correctIndex: 1,
    explanation: '“四立”中的立春、立夏、立秋、立冬分别标志四季的开始，立夏通常在公历5月5日或6日。',
  },
  {
    id: 'day-09',
    category: 'daily',
    difficulty: 'medium',
    question: '电脑与充电器常见的接口简称“USB”，其中的字母“U”代表什么英文词？',
    options: ['Universal', 'Unique', 'United', 'Utility'],
    correctIndex: 0,
    explanation: 'USB是“Universal Serial Bus”的缩写，中文译为“通用串行总线”。',
  },
  {
    id: 'day-10',
    category: 'daily',
    difficulty: 'medium',
    question: '在密封、避光、干燥的常温条件下，下列哪种天然食材最不易因细菌繁殖而变质？',
    options: ['鲜牛奶', '煮熟的米饭', '鲜切西瓜', '成熟纯蜂蜜'],
    correctIndex: 3,
    explanation: '成熟纯蜂蜜含水量极低、糖浓度极高且呈弱酸性，高渗透压环境令绝大多数细菌难以生长。',
  },
  {
    id: 'day-11',
    category: 'daily',
    difficulty: 'easy',
    question: '公历一年十二个月中，哪个月份的天数最少？',
    options: ['1月', '2月', '4月', '11月'],
    correctIndex: 1,
    explanation: '公历平年2月有28天，闰年2月有29天，是全年天数最少的月份。',
  },
  {
    id: 'day-12',
    category: 'daily',
    difficulty: 'easy',
    question: '日常遥控器中常用的普通碱性干电池（如5号、7号）单节标称电压是多少？',
    options: ['1.2伏', '3.7伏', '1.5伏', '5伏'],
    correctIndex: 2,
    explanation: '普通一次性碱性干电池单节标称电压为1.5V；常见镍氢充电电池单节多为1.2V，锂离子电池多为3.6–3.7V。',
  },
  {
    id: 'day-13',
    category: 'daily',
    difficulty: 'easy',
    question: '电子屏幕显示采用的RGB加色法三原色是红、绿和哪一种颜色？',
    options: ['蓝', '黄', '紫', '白'],
    correctIndex: 0,
    explanation: '光的三原色是红（Red）、绿（Green）、蓝（Blue），等量叠加后呈现白光。',
  },
  {
    id: 'day-14',
    category: 'daily',
    difficulty: 'easy',
    question: '标准国际象棋棋盘上，一共有多少个黑白相间的方格？',
    options: ['36个', '49个', '81个', '64个'],
    correctIndex: 3,
    explanation: '国际象棋棋盘为8×8的正方形网格，共64个格子（32深32浅）。',
  },
  {
    id: 'day-15',
    category: 'daily',
    difficulty: 'easy',
    question: '时间单位换算中，1小时等于多少秒？',
    options: ['600秒', '3600秒', '1800秒', '7200秒'],
    correctIndex: 1,
    explanation: '1小时=60分钟，1分钟=60秒，因此1小时=60×60=3600秒。',
  },
  {
    id: 'day-16',
    category: 'daily',
    difficulty: 'easy',
    question: '日常生活中常提到的“pH值”用来衡量溶液的什么特性？',
    options: ['甜度', '密度', '酸碱性', '导热性'],
    correctIndex: 2,
    explanation: '常温下纯水pH约为7呈中性，小于7偏酸性，大于7偏碱性。',
  },
  {
    id: 'day-17',
    category: 'daily',
    difficulty: 'easy',
    question: '突发较强地震时如果正身处室内，下列避险动作哪项更安全？',
    options: ['迅速躲到结实桌下并护住头颈', '立即乘坐电梯下楼', '站在玻璃窗边观察外部情况', '盲目在楼梯间奔跑推挤'],
    correctIndex: 0,
    explanation: '地震时应就近选择结实家具旁“伏地、遮挡、手抓牢”，切勿乘坐电梯或靠近大片玻璃窗。',
  },
  {
    id: 'day-18',
    category: 'daily',
    difficulty: 'easy',
    question: '厨房常用的食用盐，其最主要的化学成分是？',
    options: ['碳酸氢钠', '氯化钠', '蔗糖', '硫酸钙'],
    correctIndex: 1,
    explanation: '食盐主要成分为氯化钠（NaCl），碳酸氢钠俗称小苏打，二者用途完全不同。',
  },
  {
    id: 'day-19',
    category: 'daily',
    difficulty: 'medium',
    question: '国际田联规定的标准全程马拉松比赛距离是多少？',
    options: ['21.0975千米', '40千米', '42.195千米', '50千米'],
    correctIndex: 2,
    explanation: '全程马拉松标准距离为42.195千米；半程马拉松为其一半，即21.0975千米。',
  },
  {
    id: 'day-20',
    category: 'daily',
    difficulty: 'medium',
    question: '汽车仪表盘上常亮的红色圆圈感叹号警示灯，通常提醒驾驶员检查什么？',
    options: ['雨刷水量', '导航路线', '空调风速', '制动系统或驻车制动状态'],
    correctIndex: 3,
    explanation: '红色感叹号指示灯通常表示手刹未完全放下，或制动液位过低等制动系统异常，行车前必须核查。',
  },
]

function isValidRngValue(v: number): boolean {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 && v < 1
}

function nextRandom(rng: () => number): number {
  const raw = rng()
  if (!isValidRngValue(raw)) {
    const abs = Number.isFinite(raw) ? Math.abs(raw) % 1 : 0.5
    return abs === 1 ? 0 : abs
  }
  return raw
}

/**
 * Pure Fisher-Yates shuffle returning a new array without mutating input.
 */
export function shuffleArray<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(nextRandom(rng) * (i + 1))
    const tmp = copy[i]
    copy[i] = copy[j]
    copy[j] = tmp
  }
  return copy
}

/**
 * Filter question pool by category.
 */
export function filterQuestionsByCategory(
  pool: readonly TriviaQuestion[],
  category: QuizCategoryFilter,
): TriviaQuestion[] {
  if (category === 'all') return [...pool]
  return pool.filter((q) => q.category === category)
}

/**
 * Return a new question whose options are shuffled while keeping the correct answer intact.
 */
export function shuffleQuestionOptions(
  question: TriviaQuestion,
  rng: () => number = Math.random,
): TriviaQuestion {
  const tagged = question.options.map((text, idx) => ({
    text,
    isCorrect: idx === question.correctIndex,
  }))
  const shuffled = shuffleArray(tagged, rng)
  const newCorrectIdx = shuffled.findIndex((item) => item.isCorrect) as 0 | 1 | 2 | 3
  return {
    ...question,
    options: [
      shuffled[0].text,
      shuffled[1].text,
      shuffled[2].text,
      shuffled[3].text,
    ],
    correctIndex: newCorrectIdx,
  }
}

/**
 * Select unique questions from pool (optionally filtered by category) and shuffle options.
 */
export function selectQuestions(
  pool: readonly TriviaQuestion[],
  category: QuizCategoryFilter,
  count: number,
  rng: () => number = Math.random,
): TriviaQuestion[] {
  const filtered = filterQuestionsByCategory(pool, category)
  // Deduplicate by id just in case a custom pool contains duplicates
  const seen = new Set<string>()
  const unique: TriviaQuestion[] = []
  for (const q of filtered) {
    if (!seen.has(q.id)) {
      seen.add(q.id)
      unique.push(q)
    }
  }
  const safeCount = Number.isInteger(count) && count > 0
    ? Math.min(count, unique.length)
    : Math.min(DEFAULT_CONFIG.questionCount, unique.length)
  return shuffleArray(unique, rng)
    .slice(0, safeCount)
    .map((q) => shuffleQuestionOptions(q, rng))
}

/**
 * Calculate score for a correct answer:
 *   baseScore   = 100
 *   speedBonus  = round(clamp(remainingMs / timeLimitMs, 0, 1) * 50)
 *   streakBonus = min(max(streakAfter - 1, 0), 5) * 20
 *   totalScore  = baseScore + speedBonus + streakBonus
 */
export function calculateScore(
  remainingMs: number,
  timeLimitMs: number,
  streakAfter: number,
): ScoreBreakdown {
  if (
    !Number.isFinite(remainingMs) ||
    !Number.isFinite(timeLimitMs) ||
    timeLimitMs <= 0 ||
    !Number.isInteger(streakAfter) ||
    streakAfter <= 0
  ) {
    return { baseScore: 0, speedBonus: 0, streakBonus: 0, totalScore: 0 }
  }
  const ratio = Math.min(1, Math.max(0, remainingMs / timeLimitMs))
  const speedBonus = Math.round(ratio * MAX_SPEED_BONUS)
  const streakLevel = Math.min(MAX_STREAK_BONUS_LEVEL, Math.max(0, streakAfter - 1))
  const streakBonus = streakLevel * STREAK_STEP_BONUS
  return {
    baseScore: BASE_SCORE,
    speedBonus,
    streakBonus,
    totalScore: BASE_SCORE + speedBonus + streakBonus,
  }
}

export function getRating(accuracy: number): QuizRating {
  if (!Number.isFinite(accuracy) || accuracy < 0) return 'D'
  if (accuracy >= 90) return 'S'
  if (accuracy >= 75) return 'A'
  if (accuracy >= 60) return 'B'
  if (accuracy >= 40) return 'C'
  return 'D'
}

function normalizeConfig(config?: Partial<QuizConfig>): QuizConfig {
  const category: QuizCategoryFilter =
    config?.category === 'all' || (config?.category && QUIZ_CATEGORIES.includes(config.category))
      ? config.category
      : DEFAULT_CONFIG.category
  const questionCount =
    typeof config?.questionCount === 'number' &&
    Number.isInteger(config.questionCount) &&
    config.questionCount > 0
      ? config.questionCount
      : DEFAULT_CONFIG.questionCount
  const timeLimitSeconds =
    typeof config?.timeLimitSeconds === 'number' &&
    Number.isInteger(config.timeLimitSeconds) &&
    config.timeLimitSeconds > 0
      ? config.timeLimitSeconds
      : DEFAULT_CONFIG.timeLimitSeconds
  return { category, questionCount, timeLimitSeconds }
}

/**
 * Create an idle state before starting a quiz session.
 */
export function createIdleState(config?: Partial<QuizConfig>): QuizGameState {
  const normalized = normalizeConfig(config)
  const timeLimitMs = normalized.timeLimitSeconds * 1000
  return {
    phase: 'idle',
    config: normalized,
    questions: [],
    currentIndex: 0,
    timeLimitMs,
    remainingMs: timeLimitMs,
    score: 0,
    streak: 0,
    maxStreak: 0,
    correctCount: 0,
    wrongCount: 0,
    timeoutCount: 0,
    skippedCount: 0,
    fiftyFiftyRemaining: 1,
    skipRemaining: 1,
    eliminatedOptions: [],
    usedFiftyFiftyOnCurrent: false,
    lastRecord: null,
    records: [],
  }
}

/**
 * Start a new quiz session immediately in the 'answering' phase.
 */
export function startGame(
  config?: Partial<QuizConfig>,
  rng: () => number = Math.random,
  pool: readonly TriviaQuestion[] = QUESTION_BANK,
): QuizGameState {
  const normalized = normalizeConfig(config)
  const questions = selectQuestions(pool, normalized.category, normalized.questionCount, rng)
  const timeLimitMs = normalized.timeLimitSeconds * 1000
  if (questions.length === 0) {
    return createIdleState(normalized)
  }
  return {
    phase: 'answering',
    config: {
      ...normalized,
      questionCount: questions.length,
    },
    questions,
    currentIndex: 0,
    timeLimitMs,
    remainingMs: timeLimitMs,
    score: 0,
    streak: 0,
    maxStreak: 0,
    correctCount: 0,
    wrongCount: 0,
    timeoutCount: 0,
    skippedCount: 0,
    fiftyFiftyRemaining: 1,
    skipRemaining: 1,
    eliminatedOptions: [],
    usedFiftyFiftyOnCurrent: false,
    lastRecord: null,
    records: [],
  }
}

export function getCurrentQuestion(state: QuizGameState): TriviaQuestion | null {
  if (state.phase === 'idle' || state.phase === 'finished') return null
  return state.questions[state.currentIndex] ?? null
}

/**
 * Advance game timer by a positive integer millisecond delta.
 * Returns the exact original state reference for invalid inputs or non-answering phases.
 */
export function tickGame(state: QuizGameState, dtMs: number): QuizGameState {
  if (state.phase !== 'answering') return state
  if (typeof dtMs !== 'number' || !Number.isInteger(dtMs) || dtMs <= 0) {
    return state
  }
  const current = getCurrentQuestion(state)
  if (!current) return state

  const nextRemaining = Math.max(0, state.remainingMs - dtMs)
  if (nextRemaining > 0) {
    return {
      ...state,
      remainingMs: nextRemaining,
    }
  }

  const record: AnswerRecord = {
    question: current,
    selectedIndex: null,
    outcome: 'timeout',
    earnedScore: 0,
    baseScore: 0,
    speedBonus: 0,
    streakBonus: 0,
    streakAfter: 0,
    timeSpentMs: state.timeLimitMs,
    usedFiftyFifty: state.usedFiftyFiftyOnCurrent,
  }

  return {
    ...state,
    phase: 'feedback',
    remainingMs: 0,
    streak: 0,
    timeoutCount: state.timeoutCount + 1,
    lastRecord: record,
    records: [...state.records, record],
  }
}

/**
 * Advance game timer by a positive integer number of fixed ticks (100ms each).
 * Returns the exact original state reference for non-integer or non-positive step counts.
 */
export function stepFixedTicks(state: QuizGameState, tickCount: number): QuizGameState {
  if (typeof tickCount !== 'number' || !Number.isInteger(tickCount) || tickCount <= 0) {
    return state
  }
  return tickGame(state, tickCount * FIXED_TICK_MS)
}

/**
 * Submit an answer option index (0..3).
 * Safely ignores invalid phase, non-integer/out-of-bounds index, or eliminated options
 * by returning the exact original state reference.
 */
export function submitAnswer(state: QuizGameState, optionIndex: number): QuizGameState {
  if (state.phase !== 'answering') return state
  const current = getCurrentQuestion(state)
  if (!current) return state
  if (
    typeof optionIndex !== 'number' ||
    !Number.isInteger(optionIndex) ||
    optionIndex < 0 ||
    optionIndex >= current.options.length
  ) {
    return state
  }
  if (state.eliminatedOptions.includes(optionIndex)) {
    return state
  }

  const isCorrect = optionIndex === current.correctIndex
  const timeSpentMs = Math.max(0, state.timeLimitMs - state.remainingMs)
  const nextStreak = isCorrect ? state.streak + 1 : 0
  const breakdown = isCorrect
    ? calculateScore(state.remainingMs, state.timeLimitMs, nextStreak)
    : { baseScore: 0, speedBonus: 0, streakBonus: 0, totalScore: 0 }

  const record: AnswerRecord = {
    question: current,
    selectedIndex: optionIndex,
    outcome: isCorrect ? 'correct' : 'wrong',
    earnedScore: breakdown.totalScore,
    baseScore: breakdown.baseScore,
    speedBonus: breakdown.speedBonus,
    streakBonus: breakdown.streakBonus,
    streakAfter: nextStreak,
    timeSpentMs,
    usedFiftyFifty: state.usedFiftyFiftyOnCurrent,
  }

  return {
    ...state,
    phase: 'feedback',
    score: state.score + breakdown.totalScore,
    streak: nextStreak,
    maxStreak: Math.max(state.maxStreak, nextStreak),
    correctCount: state.correctCount + (isCorrect ? 1 : 0),
    wrongCount: state.wrongCount + (isCorrect ? 0 : 1),
    lastRecord: record,
    records: [...state.records, record],
  }
}

/**
 * Use the 50/50 lifeline: eliminate 2 wrong options while keeping the correct answer.
 * Safely returns the exact original state reference if unavailable or invalid.
 */
export function useFiftyFifty(
  state: QuizGameState,
  rng: () => number = Math.random,
): QuizGameState {
  if (state.phase !== 'answering') return state
  if (state.fiftyFiftyRemaining <= 0 || state.usedFiftyFiftyOnCurrent) return state
  const current = getCurrentQuestion(state)
  if (!current) return state

  const wrongIndices: number[] = []
  for (let i = 0; i < current.options.length; i++) {
    if (i !== current.correctIndex && !state.eliminatedOptions.includes(i)) {
      wrongIndices.push(i)
    }
  }
  if (wrongIndices.length < 2) return state

  const eliminated = shuffleArray(wrongIndices, rng).slice(0, 2).sort((a, b) => a - b)
  return {
    ...state,
    fiftyFiftyRemaining: state.fiftyFiftyRemaining - 1,
    eliminatedOptions: eliminated,
    usedFiftyFiftyOnCurrent: true,
  }
}

/**
 * Use the Skip lifeline: mark current question as skipped (0 points, resets streak,
 * does not count as wrong) and transition to feedback so explanation can be viewed.
 * Safely returns the exact original state reference if unavailable or invalid.
 */
export function useSkip(state: QuizGameState): QuizGameState {
  if (state.phase !== 'answering') return state
  if (state.skipRemaining <= 0) return state
  const current = getCurrentQuestion(state)
  if (!current) return state

  const timeSpentMs = Math.max(0, state.timeLimitMs - state.remainingMs)
  const record: AnswerRecord = {
    question: current,
    selectedIndex: null,
    outcome: 'skipped',
    earnedScore: 0,
    baseScore: 0,
    speedBonus: 0,
    streakBonus: 0,
    streakAfter: 0,
    timeSpentMs,
    usedFiftyFifty: state.usedFiftyFiftyOnCurrent,
  }

  return {
    ...state,
    phase: 'feedback',
    streak: 0,
    skipRemaining: state.skipRemaining - 1,
    skippedCount: state.skippedCount + 1,
    lastRecord: record,
    records: [...state.records, record],
  }
}

/**
 * Move from feedback phase to the next question or finish the game.
 * Safely returns the exact original state reference if not in 'feedback' phase.
 */
export function nextQuestion(state: QuizGameState): QuizGameState {
  if (state.phase !== 'feedback') return state
  const nextIdx = state.currentIndex + 1
  if (nextIdx >= state.questions.length) {
    return {
      ...state,
      phase: 'finished',
      currentIndex: state.questions.length,
      eliminatedOptions: [],
      usedFiftyFiftyOnCurrent: false,
    }
  }
  return {
    ...state,
    phase: 'answering',
    currentIndex: nextIdx,
    remainingMs: state.timeLimitMs,
    eliminatedOptions: [],
    usedFiftyFiftyOnCurrent: false,
    lastRecord: null,
  }
}

/**
 * Build a complete summary from current game state (typically when finished).
 */
export function buildSummary(state: QuizGameState): QuizSummary {
  const totalQuestions = state.questions.length
  const answeredCount = state.records.length
  const accuracy =
    totalQuestions > 0 ? Math.round((state.correctCount / totalQuestions) * 1000) / 10 : 0
  const totalTimeMs = state.records.reduce((acc, r) => acc + r.timeSpentMs, 0)
  const averageTimeMs = answeredCount > 0 ? Math.round(totalTimeMs / answeredCount) : 0

  const byCat = new Map<QuizCategory, { total: number; correct: number }>()
  for (const r of state.records) {
    const prev = byCat.get(r.question.category) ?? { total: 0, correct: 0 }
    prev.total += 1
    if (r.outcome === 'correct') prev.correct += 1
    byCat.set(r.question.category, prev)
  }

  const categoryStats: CategoryStat[] = QUIZ_CATEGORIES.filter((c) => byCat.has(c)).map((c) => {
    const stat = byCat.get(c)!
    return {
      category: c,
      total: stat.total,
      correct: stat.correct,
      accuracy: stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0,
    }
  })

  return {
    totalQuestions,
    answeredCount,
    correctCount: state.correctCount,
    wrongCount: state.wrongCount,
    timeoutCount: state.timeoutCount,
    skippedCount: state.skippedCount,
    accuracy,
    score: state.score,
    maxStreak: state.maxStreak,
    averageTimeMs,
    rating: getRating(accuracy),
    categoryStats,
  }
}
