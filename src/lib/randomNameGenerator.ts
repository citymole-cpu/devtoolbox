export type NameLanguage = 'zh' | 'en'
export type NameGender = 'any' | 'male' | 'female'
export type NameFormat = 'lines' | 'comma'
export type SupportedLocale = 'zh-CN' | 'en-US' | 'ja-JP'

export type RandomFn = () => number

export type NameGeneratorErrorCode =
  | 'INVALID_LANGUAGE'
  | 'INVALID_GENDER'
  | 'INVALID_COUNT'
  | 'COUNT_OUT_OF_RANGE'
  | 'INVALID_RNG'
  | 'EMPTY_POOL'

export const ALLOWED_LANGUAGES: readonly NameLanguage[] = ['zh', 'en'] as const
export const ALLOWED_GENDERS: readonly NameGender[] = ['any', 'male', 'female'] as const
export const ALLOWED_FORMATS: readonly NameFormat[] = ['lines', 'comma'] as const
export const PRESET_COUNTS = [1, 5, 10, 20, 50] as const

export const MIN_COUNT = 1
export const MAX_COUNT = 100
export const DEFAULT_COUNT = 10

export const ZH_SURNAMES: readonly string[] = [
  '王', '李', '张', '刘', '陈', '杨', '黄', '赵', '吴', '周',
  '徐', '孙', '马', '朱', '胡', '郭', '何', '林', '罗', '高',
  '郑', '梁', '谢', '宋', '唐', '许', '韩', '冯', '邓', '曹',
  '彭', '曾', '肖', '田', '董', '袁', '潘', '于', '蒋', '蔡',
  '余', '杜', '叶', '程', '苏', '魏', '吕', '丁', '任', '沈',
  '姚', '卢', '姜', '崔', '钟', '谭', '陆', '汪', '范', '金',
  '石', '廖', '贾', '夏', '韦', '付', '方', '白', '邹', '孟',
  '熊', '秦', '邱', '江', '尹', '薛', '闫', '段', '雷', '侯',
  '龙', '史', '陶', '黎', '贺', '顾', '毛', '郝', '龚', '邵',
  '万', '钱', '严', '覃', '武', '戴', '莫', '孔', '向', '汤',
  '欧阳', '司马', '上官', '诸葛', '夏侯', '南宫', '慕容', '东方',
] as const

export const ZH_MALE_GIVEN_NAMES: readonly string[] = [
  '子轩', '浩宇', '宇航', '俊杰', '志远', '泽洋', '铭轩', '景澄', '思远', '博文',
  '天宇', '明哲', '皓轩', '宇轩', '子墨', '泽宇', '睿渊', '致远', '俊驰', '昊天',
  '星河', '嘉树', '修远', '承泽', '景行', '清风', '朗月', '旭东', '振华', '建国',
  '文博', '弘文', '伟诚', '嘉禾', '柏然', '奕辰', '浩然', '沐阳', '锦程', '云起',
  '逸飞', '展鹏', '锐泽', '宸宇', '知行', '书恒', '青云', '川柏', '晏清', '怀瑾',
  '明辉', '宇泽', '子昂', '亦凡', '嘉懿', '晨曦', '骏驰', '博涛', '正阳', '安邦',
  '鸿涛', '冠宇', '立诚', '思齐', '泽楷', '景瑞', '文轩', '翰林', '培风', '松涛',
  '海岳', '东升', '长风', '景明', '彦博', '绍辉', '哲瀚', '承宇', '明朗', '耀阳',
  '君豪', '天成', '博瀚', '泽明', '思源', '宇辰', '宏远', '嘉鸣', '智宸', '睿智',
  '德厚', '凯旋', '凌云', '振宇', '卓然', '峻峰', '清扬', '谦益', '言澈', '朗宁',
  '伟', '强', '磊', '洋', '勇', '军', '杰', '涛', '明', '超',
  '辉', '宇', '浩', '凯', '鹏', '华', '飞', '斌', '波', '刚',
] as const

export const ZH_FEMALE_GIVEN_NAMES: readonly string[] = [
  '诗涵', '雨萱', '欣怡', '思琪', '梦瑶', '清雅', '若曦', '嘉悦', '书瑶', '语嫣',
  '静怡', '晓彤', '梓涵', '可欣', '雅萱', '依诺', '艺涵', '婉清', '微澜', '舒窈',
  '安然', '锦瑟', '知夏', '听雨', '初晴', '含烟', '芷若', '凌霜', '素馨', '清越',
  '映雪', '凝霜', '落霞', '采薇', '星澜', '南栀', '暮雪', '云舒', '浅夏', '宛白',
  '乐怡', '佳琪', '美琳', '雪晴', '月瑶', '曼青', '希音', '念慈', '忆柳', '梦洁',
  '悦心', '嘉怡', '婧琪', '沛珊', '宛如', '诗韵', '语桐', '雅宁', '沐晴', '楚然',
  '欣妍', '雪莲', '雨桐', '妙可', '晴空', '思颖', '嘉宁', '羽墨', '婉仪', '心怡',
  '静姝', '兰芝', '秋月', '疏影', '若兰', '惠心', '敏慧', '淑芬', '晓晴', '芳菲',
  '灵均', '明珠', '如画', '景然', '嘉音', '清禾', '书宁', '惜朝', '瑾萱', '紫凝',
  '晨露', '语晨', '诗琪', '瑞雪', '雅琴', '若水', '晚晴', '青黛', '映月', '柔嘉',
  '芳', '娜', '敏', '静', '丽', '艳', '娟', '霞', '燕', '玲',
  '琳', '颖', '雯', '婷', '欣', '洁', '瑶', '彤', '晴', '雪',
] as const

export const ZH_NEUTRAL_GIVEN_NAMES: readonly string[] = [
  '林蹊', '青梧', '清晏', '望舒', '予安', '知微', '闻笛', '临川', '归鸿', '栖迟',
  '景言', '一诺', '可心', '向晚', '初见', '白露', '谷雨', '小满', '芒种', '寒露',
  '星野', '云帆', '山川', '江晚', '舟遥', '秋实', '春华', '南风', '北辰', '西洲',
  '东篱', '听澜', '观海', '溯洄', '逢春', '枕书', '墨染', '竹青', '松韵', '荷风',
] as const

export const EN_LAST_NAMES: readonly string[] = [
  'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez',
  'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin',
  'Lee', 'Perez', 'Thompson', 'White', 'Harris', 'Sanchez', 'Clark', 'Ramirez', 'Lewis', 'Robinson',
  'Walker', 'Young', 'Allen', 'King', 'Wright', 'Scott', 'Torres', 'Nguyen', 'Hill', 'Flores',
  'Green', 'Adams', 'Nelson', 'Baker', 'Hall', 'Rivera', 'Campbell', 'Mitchell', 'Carter', 'Roberts',
  'Gomez', 'Phillips', 'Evans', 'Turner', 'Diaz', 'Parker', 'Cruz', 'Edwards', 'Collins', 'Reyes',
  'Stewart', 'Morris', 'Morales', 'Murphy', 'Cook', 'Rogers', 'Gutierrez', 'Ortiz', 'Morgan', 'Cooper',
  'Peterson', 'Bailey', 'Reed', 'Kelly', 'Howard', 'Ramos', 'Kim', 'Cox', 'Ward', 'Richardson',
  'Watson', 'Brooks', 'Chavez', 'Wood', 'James', 'Bennett', 'Gray', 'Mendoza', 'Ruiz', 'Hughes',
  'Price', 'Alvarez', 'Castillo', 'Sanders', 'Patel', 'Myers', 'Long', 'Ross', 'Foster', 'Jimenez',
  'Powell', 'Jenkins', 'Perry', 'Russell', 'Sullivan', 'Bell', 'Coleman', 'Butler', 'Henderson', 'Barnes',
  'Gonzales', 'Fisher', 'Vasquez', 'Simmons', 'Romero', 'Jordan', 'Patterson', 'Alexander', 'Hamilton', 'Graham',
  'Reynolds', 'Griffin', 'Wallace', 'Moreno', 'West', 'Cole', 'Hayes', 'Bryant', 'Herrera', 'Gibson',
  'Ellis', 'Tran', 'Medina', 'Aguilar', 'Stevens', 'Murray', 'Ford', 'Castro', 'Marshall', 'Owens',
  'Harrison', 'Fernandez', 'McDonald', 'Woods', 'Washington', 'Kennedy', 'Wells', 'Vargas', 'Henry', 'Chen',
] as const

export const EN_MALE_FIRST_NAMES: readonly string[] = [
  'Liam', 'Noah', 'Oliver', 'Elijah', 'James', 'William', 'Benjamin', 'Lucas', 'Henry', 'Theodore',
  'Jack', 'Levi', 'Mateo', 'Daniel', 'Michael', 'Mason', 'Sebastian', 'Ethan', 'Logan', 'Owen',
  'Samuel', 'Jacob', 'Asher', 'Aiden', 'John', 'Joseph', 'Wyatt', 'David', 'Leo', 'Luke',
  'Julian', 'Hudson', 'Grayson', 'Matthew', 'Ezra', 'Gabriel', 'Carter', 'Isaac', 'Jayden', 'Luca',
  'Anthony', 'Dylan', 'Lincoln', 'Thomas', 'Maverick', 'Elias', 'Josiah', 'Charles', 'Caleb', 'Christopher',
  'Ezekiel', 'Miles', 'Jaxon', 'Isaiah', 'Andrew', 'Joshua', 'Nathan', 'Nolan', 'Adrian', 'Cameron',
  'Santiago', 'Eli', 'Aaron', 'Ryan', 'Angel', 'Cooper', 'Waylon', 'Easton', 'Kai', 'Christian',
  'Landon', 'Colton', 'Roman', 'Axel', 'Brooks', 'Jonathan', 'Robert', 'Jameson', 'Ian', 'Everett',
  'Greyson', 'Wesley', 'Jeremiah', 'Hunter', 'Leonardo', 'Jose', 'Bennett', 'Silas', 'Nicholas', 'Beau',
  'Weston', 'Austin', 'Connor', 'Carson', 'Dominic', 'Xavier', 'Jaxson', 'Jace', 'Emmett', 'Adam',
  'Declan', 'Rowan', 'Micah', 'Kayden', 'Gael', 'Vincent', 'George', 'Edward', 'Arthur', 'Felix',
  'Oscar', 'Jasper', 'Finn', 'Simon', 'Victor', 'Grant', 'Marcus', 'Evan', 'Peter', 'Max',
] as const

export const EN_FEMALE_FIRST_NAMES: readonly string[] = [
  'Olivia', 'Emma', 'Charlotte', 'Amelia', 'Sophia', 'Isabella', 'Ava', 'Mia', 'Evelyn', 'Luna',
  'Harper', 'Camila', 'Sofia', 'Scarlett', 'Elizabeth', 'Eleanor', 'Emily', 'Chloe', 'Mila', 'Violet',
  'Penelope', 'Gianna', 'Aria', 'Abigail', 'Ella', 'Hazel', 'Nora', 'Layla', 'Aurora', 'Lily',
  'Ellie', 'Zoe', 'Grace', 'Victoria', 'Hannah', 'Addison', 'Leah', 'Lucy', 'Eliana', 'Ivy',
  'Everly', 'Lillian', 'Paisley', 'Elena', 'Naomi', 'Maya', 'Natalie', 'Kinsley', 'Delilah', 'Claire',
  'Audrey', 'Aaliyah', 'Ruby', 'Brooklyn', 'Alice', 'Aubrey', 'Autumn', 'Leilani', 'Savannah', 'Valentina',
  'Kennedy', 'Madelyn', 'Josephine', 'Bella', 'Skylar', 'Genesis', 'Sophie', 'Hailey', 'Sadie', 'Natalia',
  'Quinn', 'Caroline', 'Allison', 'Gabriella', 'Anna', 'Serenity', 'Nevaeh', 'Cora', 'Ariana', 'Emery',
  'Lydia', 'Jade', 'Sarah', 'Eva', 'Adeline', 'Madeline', 'Piper', 'Rylee', 'Athena', 'Peyton',
  'Everleigh', 'Vivian', 'Clara', 'Raelynn', 'Liliana', 'Samantha', 'Maria', 'Iris', 'Ayla', 'Eloise',
  'Rose', 'Julia', 'Freya', 'Mabel', 'June', 'Sylvia', 'Nadia', 'Tessa', 'Esther', 'Beatrice',
  'Sienna', 'Phoebe', 'Margot', 'Diana', 'Laura', 'Helen', 'Rachel', 'Elise', 'Kate', 'Lauren',
] as const

export const EN_NEUTRAL_FIRST_NAMES: readonly string[] = [
  'Alex', 'Jordan', 'Taylor', 'Casey', 'Morgan', 'Riley', 'Avery', 'Jamie', 'Peyton', 'Dakota',
  'Skyler', 'Reese', 'River', 'Phoenix', 'Sage', 'Rowan', 'Finley', 'Charlie', 'Emerson', 'Hayden',
  'Blake', 'Drew', 'Cameron', 'Kendall', 'Logan', 'Parker', 'Sawyer', 'Micah', 'Arden', 'Ellis',
  'Hollis', 'Indigo', 'Jules', 'Lennox', 'Marlow', 'Noel', 'Oakley', 'Robin', 'Shiloh', 'Wren',
] as const

function uniqueStrings(list: readonly string[]): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const item of list) {
    if (!seen.has(item)) {
      seen.add(item)
      out.push(item)
    }
  }
  return out
}

const EN_FEMALE_UNIQUE = uniqueStrings(EN_FEMALE_FIRST_NAMES)
const EN_MALE_UNIQUE = uniqueStrings(EN_MALE_FIRST_NAMES)
const EN_NEUTRAL_UNIQUE = uniqueStrings(EN_NEUTRAL_FIRST_NAMES)
const ZH_FEMALE_UNIQUE = uniqueStrings(ZH_FEMALE_GIVEN_NAMES)
const ZH_MALE_UNIQUE = uniqueStrings(ZH_MALE_GIVEN_NAMES)
const ZH_NEUTRAL_UNIQUE = uniqueStrings(ZH_NEUTRAL_GIVEN_NAMES)

export interface NamePools {
  familyNames: readonly string[]
  givenNames: readonly string[]
  maxUnique: number
}

export interface PoolStats {
  familyCount: number
  givenCount: number
  maxUnique: number
}

export interface GenerateNamesOptions {
  language: NameLanguage
  gender?: NameGender
  count?: number
  dedupe?: boolean
  rng?: RandomFn
}

export interface GenerateNamesSuccess {
  ok: true
  names: string[]
  language: NameLanguage
  gender: NameGender
  requestedCount: number
  uniqueCount: number
  attempts: number
  exhausted: boolean
  maxUnique: number
}

export interface GenerateNamesError {
  ok: false
  errorCode: NameGeneratorErrorCode
  errorMessage: string
}

export type GenerateNamesResult = GenerateNamesSuccess | GenerateNamesError

export function createCryptoRandom(): RandomFn {
  return () => {
    const g = globalThis as { crypto?: { getRandomValues?: (arr: Uint32Array) => Uint32Array } }
    if (g.crypto && typeof g.crypto.getRandomValues === 'function') {
      const buf = new Uint32Array(1)
      g.crypto.getRandomValues(buf)
      return buf[0] / 0x100000000
    }
    return Math.random()
  }
}

export function isValidLanguage(value: unknown): value is NameLanguage {
  return value === 'zh' || value === 'en'
}

export function isValidGender(value: unknown): value is NameGender {
  return value === 'any' || value === 'male' || value === 'female'
}

export function validateGenerateOptions(options: {
  language: unknown
  gender: unknown
  count: unknown
}): { ok: true; language: NameLanguage; gender: NameGender; count: number } | GenerateNamesError {
  if (!isValidLanguage(options.language)) {
    return {
      ok: false,
      errorCode: 'INVALID_LANGUAGE',
      errorMessage: `Unsupported language mode: ${String(options.language)}`,
    }
  }
  if (!isValidGender(options.gender)) {
    return {
      ok: false,
      errorCode: 'INVALID_GENDER',
      errorMessage: `Unsupported gender preference: ${String(options.gender)}`,
    }
  }
  if (
    typeof options.count !== 'number' ||
    !Number.isFinite(options.count) ||
    !Number.isInteger(options.count)
  ) {
    return {
      ok: false,
      errorCode: 'INVALID_COUNT',
      errorMessage: `Count must be a finite integer, got: ${String(options.count)}`,
    }
  }
  if (options.count < MIN_COUNT || options.count > MAX_COUNT) {
    return {
      ok: false,
      errorCode: 'COUNT_OUT_OF_RANGE',
      errorMessage: `Count must be between ${MIN_COUNT} and ${MAX_COUNT}, got: ${options.count}`,
    }
  }
  return {
    ok: true,
    language: options.language,
    gender: options.gender,
    count: options.count,
  }
}

export function getNamePools(language: NameLanguage, gender: NameGender): NamePools {
  if (language === 'zh') {
    const familyNames = ZH_SURNAMES
    let givenNames: readonly string[]
    if (gender === 'male') {
      givenNames = ZH_MALE_UNIQUE
    } else if (gender === 'female') {
      givenNames = ZH_FEMALE_UNIQUE
    } else {
      givenNames = uniqueStrings([...ZH_MALE_UNIQUE, ...ZH_FEMALE_UNIQUE, ...ZH_NEUTRAL_UNIQUE])
    }
    return {
      familyNames,
      givenNames,
      maxUnique: familyNames.length * givenNames.length,
    }
  }

  const familyNames = EN_LAST_NAMES
  let givenNames: readonly string[]
  if (gender === 'male') {
    givenNames = EN_MALE_UNIQUE
  } else if (gender === 'female') {
    givenNames = EN_FEMALE_UNIQUE
  } else {
    givenNames = uniqueStrings([...EN_MALE_UNIQUE, ...EN_FEMALE_UNIQUE, ...EN_NEUTRAL_UNIQUE])
  }
  return {
    familyNames,
    givenNames,
    maxUnique: familyNames.length * givenNames.length,
  }
}

export function getPoolStats(language: NameLanguage, gender: NameGender): PoolStats {
  const pools = getNamePools(language, gender)
  return {
    familyCount: pools.familyNames.length,
    givenCount: pools.givenNames.length,
    maxUnique: pools.maxUnique,
  }
}

function drawIndex(length: number, rng: RandomFn): { ok: true; index: number } | GenerateNamesError {
  if (length <= 0) {
    return { ok: false, errorCode: 'EMPTY_POOL', errorMessage: 'Name pool is empty.' }
  }
  const raw = rng()
  if (typeof raw !== 'number' || !Number.isFinite(raw)) {
    return {
      ok: false,
      errorCode: 'INVALID_RNG',
      errorMessage: `Random source returned invalid value: ${String(raw)}`,
    }
  }
  const clamped = raw < 0 ? 0 : raw >= 1 ? 1 - Number.EPSILON : raw
  return { ok: true, index: Math.floor(clamped * length) }
}

function composeName(language: NameLanguage, family: string, given: string): string {
  return language === 'zh' ? `${family}${given}` : `${given} ${family}`
}

export function generateFromPools(params: {
  language: NameLanguage
  gender: NameGender
  familyNames: readonly string[]
  givenNames: readonly string[]
  count: number
  dedupe?: boolean
  rng?: RandomFn
  maxAttempts?: number
}): GenerateNamesResult {
  const validated = validateGenerateOptions({
    language: params.language,
    gender: params.gender,
    count: params.count,
  })
  if ('errorCode' in validated) return validated

  const familyNames = uniqueStrings(params.familyNames)
  const givenNames = uniqueStrings(params.givenNames)
  if (familyNames.length === 0 || givenNames.length === 0) {
    return {
      ok: false,
      errorCode: 'EMPTY_POOL',
      errorMessage: 'Name pools must not be empty.',
    }
  }

  const rng = params.rng ?? createCryptoRandom()
  if (typeof rng !== 'function') {
    return {
      ok: false,
      errorCode: 'INVALID_RNG',
      errorMessage: 'Random source must be a function.',
    }
  }

  const dedupe = params.dedupe !== false
  const maxUnique = familyNames.length * givenNames.length
  const target = dedupe ? Math.min(validated.count, maxUnique) : validated.count
  const attemptLimit = params.maxAttempts ?? Math.max(target * 20, 200)

  const names: string[] = []
  const seen = new Set<string>()
  let attempts = 0

  while (names.length < target && attempts < attemptLimit) {
    attempts += 1
    const f = drawIndex(familyNames.length, rng)
    if ('errorCode' in f) return f
    const g = drawIndex(givenNames.length, rng)
    if ('errorCode' in g) return g

    const fullName = composeName(validated.language, familyNames[f.index], givenNames[g.index])
    if (dedupe) {
      if (seen.has(fullName)) continue
      seen.add(fullName)
    }
    names.push(fullName)
  }

  // Deterministic fill when random retries miss remaining slots in a small pool
  if (dedupe && names.length < target) {
    outer: for (let fi = 0; fi < familyNames.length; fi++) {
      for (let gi = 0; gi < givenNames.length; gi++) {
        const candidate = composeName(validated.language, familyNames[fi], givenNames[gi])
        if (!seen.has(candidate)) {
          seen.add(candidate)
          names.push(candidate)
          if (names.length >= target) break outer
        }
      }
    }
  }

  return {
    ok: true,
    names,
    language: validated.language,
    gender: validated.gender,
    requestedCount: validated.count,
    uniqueCount: dedupe ? names.length : new Set(names).size,
    attempts,
    exhausted: dedupe && validated.count > maxUnique,
    maxUnique,
  }
}

export function generateSingleName(
  language: NameLanguage,
  gender: NameGender = 'any',
  rng: RandomFn = createCryptoRandom()
): string | null {
  const res = generateRandomNames({ language, gender, count: 1, dedupe: true, rng })
  return res.ok ? res.names[0] : null
}

export function generateRandomNames(options: GenerateNamesOptions): GenerateNamesResult {
  const gender = options.gender ?? 'any'
  const count = options.count ?? DEFAULT_COUNT
  const validated = validateGenerateOptions({
    language: options.language,
    gender,
    count,
  })
  if ('errorCode' in validated) return validated

  const pools = getNamePools(validated.language, validated.gender)
  return generateFromPools({
    language: validated.language,
    gender: validated.gender,
    familyNames: pools.familyNames,
    givenNames: pools.givenNames,
    count: validated.count,
    dedupe: options.dedupe,
    rng: options.rng,
  })
}

export function formatNames(names: readonly string[], format: NameFormat = 'lines'): string {
  if (format === 'comma') return names.join(', ')
  return names.join('\n')
}
