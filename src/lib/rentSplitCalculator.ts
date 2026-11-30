export const MIN_ROOMS = 2
export const MAX_ROOMS = 6
export const MAX_MONETARY_AMOUNT = 100_000_000
export const MAX_ROOM_AREA = 100_000
export const MAX_ROOM_OCCUPANTS = 100

export interface UtilityItemInput {
  id: string
  name: string
  amount: string
}

export interface RoomInput {
  id: string
  name: string
  area: string
  occupants: string
}

export interface RentSplitInput {
  totalRent: string
  utilities: UtilityItemInput[]
  rooms: RoomInput[]
}

export type RentSplitErrorCode =
  | 'rooms_count_out_of_range'
  | 'invalid_total_rent'
  | 'negative_total_rent'
  | 'zero_total_rent'
  | 'total_rent_out_of_range'
  | 'invalid_utility_amount'
  | 'negative_utility_amount'
  | 'utility_amount_out_of_range'
  | 'invalid_room_area'
  | 'negative_room_area'
  | 'zero_room_area'
  | 'room_area_out_of_range'
  | 'invalid_room_occupants'
  | 'negative_room_occupants'
  | 'non_integer_room_occupants'
  | 'room_occupants_out_of_range'
  | 'total_occupants_zero'

export interface RentSplitError {
  code: RentSplitErrorCode
  roomIndex?: number
  roomName?: string
  utilityIndex?: number
  utilityName?: string
}

export interface SplitShareDetail {
  amount: number
  ratioPercent: number
  pricePerSqm: number
  perPerson: number | null
  roundingAdjustment: number
}

export interface RoomSplitResult {
  id: string
  index: number
  name: string
  area: number
  occupants: number
  areaSplit: SplitShareDetail
  headcountSplit: SplitShareDetail
  /** areaSplit.amount - headcountSplit.amount */
  difference: number
}

export interface RoundingAdjustmentInfo {
  adjustedRoomId: string
  adjustedRoomIndex: number
  adjustedRoomName: string
  /** Positive means cents were added to match total; negative means cents were subtracted */
  adjustmentAmount: number
}

export interface RentSplitResult {
  totalRent: number
  utilitiesTotal: number
  totalExpense: number
  totalArea: number
  totalOccupants: number
  averagePricePerSqm: number
  averagePerPerson: number
  rooms: RoomSplitResult[]
  areaMethodTotal: number
  headcountMethodTotal: number
  areaRounding: RoundingAdjustmentInfo
  headcountRounding: RoundingAdjustmentInfo
}

export type RentSplitOutcome =
  | { ok: true; data: RentSplitResult }
  | { ok: false; errors: RentSplitError[] }

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

function parseFiniteNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (trimmed === '') return null
  const num = Number(trimmed)
  return Number.isFinite(num) ? num : null
}

function parseOptionalNumber(raw: string): number | null {
  const trimmed = raw.trim()
  if (trimmed === '') return 0
  const num = Number(trimmed)
  return Number.isFinite(num) ? num : null
}

interface ParsedRoom {
  id: string
  index: number
  name: string
  area: number
  occupants: number
}

interface ReconciledAllocation {
  amounts: number[]
  adjustments: number[]
  rounding: RoundingAdjustmentInfo
}

/**
 * Allocate totalCents proportionally by weights, rounding each share to cents
 * and assigning any rounding discrepancy to the largest room.
 */
function allocateAndReconcile(
  totalCents: number,
  weights: number[],
  rooms: ParsedRoom[]
): ReconciledAllocation {
  const weightSum = weights.reduce((acc, w) => acc + w, 0)
  const roundedCents = weights.map(w =>
    weightSum > 0 ? Math.round((totalCents * w) / weightSum) : 0
  )
  const currentSum = roundedCents.reduce((acc, c) => acc + c, 0)
  const diffCents = totalCents - currentSum

  // Choose target room for rounding discrepancy: largest room by area among active (weight > 0) rooms,
  // tie-breaking by weight then earliest index.
  let targetIndex = -1
  for (let i = 0; i < rooms.length; i++) {
    if (weights[i] <= 0) continue
    if (targetIndex === -1) {
      targetIndex = i
      continue
    }
    const areaDiff = rooms[i].area - rooms[targetIndex].area
    if (areaDiff > 1e-9) {
      targetIndex = i
    } else if (Math.abs(areaDiff) <= 1e-9 && weights[i] > weights[targetIndex] + 1e-9) {
      targetIndex = i
    }
  }
  if (targetIndex === -1) targetIndex = 0

  // Fallback for ultra-tiny totals (e.g. ¥0.02 across 4 rooms) so no room becomes negative.
  if (roundedCents[targetIndex] + diffCents < 0) {
    let maxIdx = 0
    for (let i = 1; i < roundedCents.length; i++) {
      if (roundedCents[i] > roundedCents[maxIdx]) maxIdx = i
    }
    targetIndex = maxIdx
  }

  const adjustmentsCents = rooms.map(() => 0)
  if (diffCents !== 0) {
    roundedCents[targetIndex] += diffCents
    adjustmentsCents[targetIndex] = diffCents
  }

  return {
    amounts: roundedCents.map(c => round2(c / 100)),
    adjustments: adjustmentsCents.map(c => round2(c / 100)),
    rounding: {
      adjustedRoomId: rooms[targetIndex].id,
      adjustedRoomIndex: rooms[targetIndex].index,
      adjustedRoomName: rooms[targetIndex].name,
      adjustmentAmount: round2(adjustmentsCents[targetIndex] / 100),
    },
  }
}

export function calculateRentSplit(input: RentSplitInput): RentSplitOutcome {
  const errors: RentSplitError[] = []

  if (input.rooms.length < MIN_ROOMS || input.rooms.length > MAX_ROOMS) {
    errors.push({ code: 'rooms_count_out_of_range' })
  }

  const parsedRent = parseFiniteNumber(input.totalRent)
  let rentValue = 0
  if (parsedRent === null) {
    errors.push({ code: 'invalid_total_rent' })
  } else if (parsedRent < 0) {
    errors.push({ code: 'negative_total_rent' })
  } else if (parsedRent === 0) {
    errors.push({ code: 'zero_total_rent' })
  } else if (parsedRent > MAX_MONETARY_AMOUNT) {
    errors.push({ code: 'total_rent_out_of_range' })
  } else {
    rentValue = round2(parsedRent)
  }

  let utilitiesTotal = 0
  input.utilities.forEach((item, idx) => {
    const parsedAmt = parseOptionalNumber(item.amount)
    const utilityName = item.name.trim() || `#${idx + 1}`
    if (parsedAmt === null) {
      errors.push({ code: 'invalid_utility_amount', utilityIndex: idx, utilityName })
    } else if (parsedAmt < 0) {
      errors.push({ code: 'negative_utility_amount', utilityIndex: idx, utilityName })
    } else if (parsedAmt > MAX_MONETARY_AMOUNT) {
      errors.push({ code: 'utility_amount_out_of_range', utilityIndex: idx, utilityName })
    } else {
      utilitiesTotal = round2(utilitiesTotal + round2(parsedAmt))
    }
  })

  if (utilitiesTotal > MAX_MONETARY_AMOUNT) {
    errors.push({ code: 'utility_amount_out_of_range' })
  }

  const parsedRooms: ParsedRoom[] = []
  input.rooms.forEach((room, idx) => {
    const roomName = room.name.trim() || `#${idx + 1}`

    const areaVal = parseFiniteNumber(room.area)
    let validArea = 0
    if (areaVal === null) {
      errors.push({ code: 'invalid_room_area', roomIndex: idx, roomName })
    } else if (areaVal < 0) {
      errors.push({ code: 'negative_room_area', roomIndex: idx, roomName })
    } else if (areaVal === 0) {
      errors.push({ code: 'zero_room_area', roomIndex: idx, roomName })
    } else if (areaVal > MAX_ROOM_AREA) {
      errors.push({ code: 'room_area_out_of_range', roomIndex: idx, roomName })
    } else {
      validArea = areaVal
    }

    const occVal = parseFiniteNumber(room.occupants)
    let validOccupants = 0
    if (occVal === null) {
      errors.push({ code: 'invalid_room_occupants', roomIndex: idx, roomName })
    } else if (occVal < 0) {
      errors.push({ code: 'negative_room_occupants', roomIndex: idx, roomName })
    } else if (!Number.isInteger(occVal)) {
      errors.push({ code: 'non_integer_room_occupants', roomIndex: idx, roomName })
    } else if (occVal > MAX_ROOM_OCCUPANTS) {
      errors.push({ code: 'room_occupants_out_of_range', roomIndex: idx, roomName })
    } else {
      validOccupants = occVal
    }

    parsedRooms.push({
      id: room.id,
      index: idx,
      name: roomName,
      area: validArea,
      occupants: validOccupants,
    })
  })

  const totalOccupants = parsedRooms.reduce((acc, r) => acc + r.occupants, 0)
  const hasOccFieldError = errors.some(
    e =>
      e.code === 'invalid_room_occupants' ||
      e.code === 'negative_room_occupants' ||
      e.code === 'non_integer_room_occupants' ||
      e.code === 'room_occupants_out_of_range'
  )
  if (!hasOccFieldError && totalOccupants <= 0) {
    errors.push({ code: 'total_occupants_zero' })
  }

  if (errors.length > 0) {
    return { ok: false, errors }
  }

  const totalExpense = round2(rentValue + utilitiesTotal)
  const totalCents = Math.round(totalExpense * 100)
  const totalArea = round2(parsedRooms.reduce((acc, r) => acc + r.area, 0))

  const areaWeights = parsedRooms.map(r => r.area)
  const occupantWeights = parsedRooms.map(r => r.occupants)

  const areaAlloc = allocateAndReconcile(totalCents, areaWeights, parsedRooms)
  const headcountAlloc = allocateAndReconcile(totalCents, occupantWeights, parsedRooms)

  const roomResults: RoomSplitResult[] = parsedRooms.map((room, idx) => {
    const areaAmt = areaAlloc.amounts[idx]
    const headAmt = headcountAlloc.amounts[idx]

    return {
      id: room.id,
      index: idx,
      name: room.name,
      area: room.area,
      occupants: room.occupants,
      areaSplit: {
        amount: areaAmt,
        ratioPercent: totalArea > 0 ? round2((room.area / totalArea) * 100) : 0,
        pricePerSqm: round2(areaAmt / room.area),
        perPerson: room.occupants > 0 ? round2(areaAmt / room.occupants) : null,
        roundingAdjustment: areaAlloc.adjustments[idx],
      },
      headcountSplit: {
        amount: headAmt,
        ratioPercent: totalOccupants > 0 ? round2((room.occupants / totalOccupants) * 100) : 0,
        pricePerSqm: round2(headAmt / room.area),
        perPerson: room.occupants > 0 ? round2(headAmt / room.occupants) : null,
        roundingAdjustment: headcountAlloc.adjustments[idx],
      },
      difference: round2(areaAmt - headAmt),
    }
  })

  const areaMethodTotal = round2(roomResults.reduce((acc, r) => acc + r.areaSplit.amount, 0))
  const headcountMethodTotal = round2(
    roomResults.reduce((acc, r) => acc + r.headcountSplit.amount, 0)
  )

  return {
    ok: true,
    data: {
      totalRent: rentValue,
      utilitiesTotal,
      totalExpense,
      totalArea,
      totalOccupants,
      averagePricePerSqm: round2(totalExpense / totalArea),
      averagePerPerson: round2(totalExpense / totalOccupants),
      rooms: roomResults,
      areaMethodTotal,
      headcountMethodTotal,
      areaRounding: areaAlloc.rounding,
      headcountRounding: headcountAlloc.rounding,
    },
  }
}
