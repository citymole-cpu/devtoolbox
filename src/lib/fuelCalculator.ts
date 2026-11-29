import type { Language } from './i18n'

export type FuelCalcMode = 'refuel' | 'trip'

export type DisplacementTierId = 'small' | 'medium' | 'large' | 'xlarge'

export type FuelRatingLevel = 'eco' | 'normal' | 'high'

export type FuelErrorCode =
  | 'empty_distance'
  | 'invalid_distance'
  | 'zero_or_negative_distance'
  | 'empty_fuel'
  | 'invalid_fuel'
  | 'zero_or_negative_fuel'
  | 'empty_consumption'
  | 'invalid_consumption'
  | 'zero_or_negative_consumption'
  | 'empty_price'
  | 'invalid_price'
  | 'negative_price'
  | 'overflow'

export interface FuelPricePreset {
  id: 'gas92' | 'gas95' | 'gas98' | 'diesel0'
  price: number
  label: Record<Language, string>
  shortLabel: Record<Language, string>
}

export interface DisplacementTier {
  id: DisplacementTierId
  ecoMax: number
  normalMax: number
  label: Record<Language, string>
  rangeNote: Record<Language, string>
}

export interface VehiclePreset {
  id: string
  litersPer100Km: number
  tierId: DisplacementTierId
  sampleDistanceKm: number
  label: Record<Language, string>
}

export interface FuelCalcSuccess {
  ok: true
  mode: FuelCalcMode
  distanceKm: number
  fuelLiters: number
  fuelPrice: number
  litersPer100Km: number
  litersPerKm: number
  kmPerLiter: number
  costPerKm: number
  costPer100Km: number
  totalCost: number
  tier: DisplacementTier
  rating: FuelRatingLevel
}

export interface FuelCalcError {
  ok: false
  error: FuelErrorCode
}

export type FuelCalcResult = FuelCalcSuccess | FuelCalcError

export const MAX_REASONABLE_INPUT = 1_000_000

export const FUEL_PRICE_PRESETS: readonly FuelPricePreset[] = [
  {
    id: 'gas92',
    price: 7.5,
    label: {
      'zh-CN': '92 号汽油',
      'en-US': '92# Gasoline',
      'ja-JP': '92号ガソリン（レギュラー相当）',
    },
    shortLabel: {
      'zh-CN': '92#',
      'en-US': '92#',
      'ja-JP': '92#',
    },
  },
  {
    id: 'gas95',
    price: 8.0,
    label: {
      'zh-CN': '95 号汽油',
      'en-US': '95# Gasoline',
      'ja-JP': '95号ガソリン（ハイオク相当）',
    },
    shortLabel: {
      'zh-CN': '95#',
      'en-US': '95#',
      'ja-JP': '95#',
    },
  },
  {
    id: 'gas98',
    price: 9.2,
    label: {
      'zh-CN': '98 号汽油',
      'en-US': '98# Gasoline',
      'ja-JP': '98号プレミアムガソリン',
    },
    shortLabel: {
      'zh-CN': '98#',
      'en-US': '98#',
      'ja-JP': '98#',
    },
  },
  {
    id: 'diesel0',
    price: 7.15,
    label: {
      'zh-CN': '0 号柴油',
      'en-US': '0# Diesel',
      'ja-JP': '0号軽油（ディーゼル）',
    },
    shortLabel: {
      'zh-CN': '0# 柴油',
      'en-US': 'Diesel',
      'ja-JP': '軽油',
    },
  },
]

export const DISPLACEMENT_TIERS: readonly DisplacementTier[] = [
  {
    id: 'small',
    ecoMax: 5.5,
    normalMax: 7.5,
    label: {
      'zh-CN': '≤ 1.5L / 混动紧凑型',
      'en-US': '≤ 1.5L / Hybrid & Compact',
      'ja-JP': '≤ 1.5L / ハイブリッド・コンパクト',
    },
    rangeNote: {
      'zh-CN': '省油 < 5.5 · 正常 5.5–7.5 · 偏高 > 7.5 L/100km',
      'en-US': 'Eco < 5.5 · Normal 5.5–7.5 · High > 7.5 L/100km',
      'ja-JP': '低燃費 < 5.5 · 標準 5.5–7.5 · 高め > 7.5 L/100km',
    },
  },
  {
    id: 'medium',
    ecoMax: 6.5,
    normalMax: 9.0,
    label: {
      'zh-CN': '1.6L – 2.0L / 家用轿车',
      'en-US': '1.6L – 2.0L / Family Sedan',
      'ja-JP': '1.6L – 2.0L / 普通セダン',
    },
    rangeNote: {
      'zh-CN': '省油 < 6.5 · 正常 6.5–9.0 · 偏高 > 9.0 L/100km',
      'en-US': 'Eco < 6.5 · Normal 6.5–9.0 · High > 9.0 L/100km',
      'ja-JP': '低燃費 < 6.5 · 標準 6.5–9.0 · 高め > 9.0 L/100km',
    },
  },
  {
    id: 'large',
    ecoMax: 8.0,
    normalMax: 11.5,
    label: {
      'zh-CN': '2.0T – 2.5L / SUV·中大型车',
      'en-US': '2.0T – 2.5L / SUV & Mid-Large',
      'ja-JP': '2.0T – 2.5L / SUV・中大型車',
    },
    rangeNote: {
      'zh-CN': '省油 < 8.0 · 正常 8.0–11.5 · 偏高 > 11.5 L/100km',
      'en-US': 'Eco < 8.0 · Normal 8.0–11.5 · High > 11.5 L/100km',
      'ja-JP': '低燃費 < 8.0 · 標準 8.0–11.5 · 高め > 11.5 L/100km',
    },
  },
  {
    id: 'xlarge',
    ecoMax: 10.0,
    normalMax: 14.0,
    label: {
      'zh-CN': '≥ 3.0L / 硬派越野·MPV',
      'en-US': '≥ 3.0L / Off-Road & MPV',
      'ja-JP': '≥ 3.0L / クロカン・大型 MPV',
    },
    rangeNote: {
      'zh-CN': '省油 < 10.0 · 正常 10.0–14.0 · 偏高 > 14.0 L/100km',
      'en-US': 'Eco < 10.0 · Normal 10.0–14.0 · High > 14.0 L/100km',
      'ja-JP': '低燃費 < 10.0 · 標準 10.0–14.0 · 高め > 14.0 L/100km',
    },
  },
]

export const VEHICLE_PRESETS: readonly VehiclePreset[] = [
  {
    id: 'hybrid-sedan',
    litersPer100Km: 4.5,
    tierId: 'small',
    sampleDistanceKm: 600,
    label: {
      'zh-CN': '混动轿车 (~4.5L)',
      'en-US': 'Hybrid Sedan (~4.5L)',
      'ja-JP': 'ハイブリッド (~4.5L)',
    },
  },
  {
    id: 'compact-sedan',
    litersPer100Km: 6.5,
    tierId: 'small',
    sampleDistanceKm: 500,
    label: {
      'zh-CN': '紧凑型 1.5L (~6.5L)',
      'en-US': 'Compact 1.5L (~6.5L)',
      'ja-JP': 'コンパクト 1.5L (~6.5L)',
    },
  },
  {
    id: 'midsize-sedan',
    litersPer100Km: 8.0,
    tierId: 'medium',
    sampleDistanceKm: 500,
    label: {
      'zh-CN': '家用轿车 2.0L (~8.0L)',
      'en-US': 'Sedan 2.0L (~8.0L)',
      'ja-JP': 'セダン 2.0L (~8.0L)',
    },
  },
  {
    id: 'suv-20t',
    litersPer100Km: 9.8,
    tierId: 'large',
    sampleDistanceKm: 500,
    label: {
      'zh-CN': 'SUV 2.0T (~9.8L)',
      'en-US': 'SUV 2.0T (~9.8L)',
      'ja-JP': 'SUV 2.0T (~9.8L)',
    },
  },
  {
    id: 'offroad-mpv',
    litersPer100Km: 12.5,
    tierId: 'xlarge',
    sampleDistanceKm: 400,
    label: {
      'zh-CN': '硬派越野/MPV (~12.5L)',
      'en-US': 'Off-Road / MPV (~12.5L)',
      'ja-JP': 'オフロード/MPV (~12.5L)',
    },
  },
]

export function getDisplacementTier(tierId: DisplacementTierId): DisplacementTier {
  return DISPLACEMENT_TIERS.find(t => t.id === tierId) ?? DISPLACEMENT_TIERS[1]
}

export function evaluateFuelRating(
  litersPer100Km: number,
  tierId: DisplacementTierId
): FuelRatingLevel {
  const tier = getDisplacementTier(tierId)
  if (litersPer100Km < tier.ecoMax) return 'eco'
  if (litersPer100Km <= tier.normalMax) return 'normal'
  return 'high'
}

function parseNumericInput(raw: string): { status: 'empty' | 'invalid' | 'ok'; value: number } {
  const trimmed = raw.trim()
  if (!trimmed) return { status: 'empty', value: NaN }
  const num = Number(trimmed)
  if (!Number.isFinite(num)) return { status: 'invalid', value: NaN }
  return { status: 'ok', value: num }
}

export function calculateRefuelMode(
  fuelLitersRaw: string,
  distanceKmRaw: string,
  fuelPriceRaw: string,
  tierId: DisplacementTierId = 'medium'
): FuelCalcResult {
  const fuelParsed = parseNumericInput(fuelLitersRaw)
  if (fuelParsed.status === 'empty') return { ok: false, error: 'empty_fuel' }
  if (fuelParsed.status === 'invalid') return { ok: false, error: 'invalid_fuel' }
  if (fuelParsed.value <= 0) return { ok: false, error: 'zero_or_negative_fuel' }

  const distParsed = parseNumericInput(distanceKmRaw)
  if (distParsed.status === 'empty') return { ok: false, error: 'empty_distance' }
  if (distParsed.status === 'invalid') return { ok: false, error: 'invalid_distance' }
  if (distParsed.value <= 0) return { ok: false, error: 'zero_or_negative_distance' }

  const priceParsed = parseNumericInput(fuelPriceRaw)
  if (priceParsed.status === 'empty') return { ok: false, error: 'empty_price' }
  if (priceParsed.status === 'invalid') return { ok: false, error: 'invalid_price' }
  if (priceParsed.value < 0) return { ok: false, error: 'negative_price' }

  if (
    fuelParsed.value > MAX_REASONABLE_INPUT ||
    distParsed.value > MAX_REASONABLE_INPUT ||
    priceParsed.value > MAX_REASONABLE_INPUT
  ) {
    return { ok: false, error: 'overflow' }
  }

  const fuelLiters = fuelParsed.value
  const distanceKm = distParsed.value
  const fuelPrice = priceParsed.value

  const litersPerKm = fuelLiters / distanceKm
  const litersPer100Km = litersPerKm * 100
  const kmPerLiter = distanceKm / fuelLiters
  const totalCost = fuelLiters * fuelPrice
  const costPerKm = totalCost / distanceKm
  const costPer100Km = litersPer100Km * fuelPrice

  if (!Number.isFinite(litersPer100Km) || !Number.isFinite(totalCost)) {
    return { ok: false, error: 'overflow' }
  }

  const tier = getDisplacementTier(tierId)
  const rating = evaluateFuelRating(litersPer100Km, tierId)

  return {
    ok: true,
    mode: 'refuel',
    distanceKm,
    fuelLiters,
    fuelPrice,
    litersPer100Km,
    litersPerKm,
    kmPerLiter,
    costPerKm,
    costPer100Km,
    totalCost,
    tier,
    rating,
  }
}

export function calculateTripMode(
  distanceKmRaw: string,
  litersPer100KmRaw: string,
  fuelPriceRaw: string,
  tierId: DisplacementTierId = 'medium'
): FuelCalcResult {
  const distParsed = parseNumericInput(distanceKmRaw)
  if (distParsed.status === 'empty') return { ok: false, error: 'empty_distance' }
  if (distParsed.status === 'invalid') return { ok: false, error: 'invalid_distance' }
  if (distParsed.value <= 0) return { ok: false, error: 'zero_or_negative_distance' }

  const consParsed = parseNumericInput(litersPer100KmRaw)
  if (consParsed.status === 'empty') return { ok: false, error: 'empty_consumption' }
  if (consParsed.status === 'invalid') return { ok: false, error: 'invalid_consumption' }
  if (consParsed.value <= 0) return { ok: false, error: 'zero_or_negative_consumption' }

  const priceParsed = parseNumericInput(fuelPriceRaw)
  if (priceParsed.status === 'empty') return { ok: false, error: 'empty_price' }
  if (priceParsed.status === 'invalid') return { ok: false, error: 'invalid_price' }
  if (priceParsed.value < 0) return { ok: false, error: 'negative_price' }

  if (
    distParsed.value > MAX_REASONABLE_INPUT ||
    consParsed.value > MAX_REASONABLE_INPUT ||
    priceParsed.value > MAX_REASONABLE_INPUT
  ) {
    return { ok: false, error: 'overflow' }
  }

  const distanceKm = distParsed.value
  const litersPer100Km = consParsed.value
  const fuelPrice = priceParsed.value

  const litersPerKm = litersPer100Km / 100
  const fuelLiters = distanceKm * litersPerKm
  const kmPerLiter = 100 / litersPer100Km
  const totalCost = fuelLiters * fuelPrice
  const costPerKm = litersPerKm * fuelPrice
  const costPer100Km = litersPer100Km * fuelPrice

  if (!Number.isFinite(fuelLiters) || !Number.isFinite(totalCost)) {
    return { ok: false, error: 'overflow' }
  }

  const tier = getDisplacementTier(tierId)
  const rating = evaluateFuelRating(litersPer100Km, tierId)

  return {
    ok: true,
    mode: 'trip',
    distanceKm,
    fuelLiters,
    fuelPrice,
    litersPer100Km,
    litersPerKm,
    kmPerLiter,
    costPerKm,
    costPer100Km,
    totalCost,
    tier,
    rating,
  }
}

export function formatFuelNumber(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '0'
  return value.toFixed(decimals)
}
