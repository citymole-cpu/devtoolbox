export type AboPhenotype = 'A' | 'B' | 'AB' | 'O'
export type AboGenotype = 'AA' | 'AO' | 'BB' | 'BO' | 'AB' | 'OO'
export type AboGenotypeInput = 'unknown' | AboGenotype

export type RhPhenotype = '+' | '-'
export type RhGenotype = 'DD' | 'Dd' | 'dd'
export type RhGenotypeInput = 'unknown' | RhGenotype

export type CalculationMode = 'predict' | 'check'
export type PopulationModel = 'east_asian' | 'global' | 'equal'

export type BloodTypeErrorCode =
  | 'INVALID_MODE'
  | 'INVALID_POPULATION_MODEL'
  | 'MISSING_PARENT_INPUT'
  | 'INVALID_ABO_TYPE'
  | 'INVALID_ABO_GENOTYPE'
  | 'MISMATCHED_ABO_GENOTYPE'
  | 'INVALID_RH_TYPE'
  | 'INVALID_RH_GENOTYPE'
  | 'MISMATCHED_RH_GENOTYPE'
  | 'MISSING_CHILD_INPUT'
  | 'INVALID_CHILD_ABO_TYPE'
  | 'INVALID_CHILD_RH_TYPE'

export interface ParentBloodInput {
  abo: AboPhenotype
  aboGenotype?: AboGenotypeInput
  rh: RhPhenotype
  rhGenotype?: RhGenotypeInput
}

export interface ChildBloodInput {
  abo: AboPhenotype
  rh: RhPhenotype
}

export interface BloodTypeInheritanceRequest {
  mode: CalculationMode
  father: ParentBloodInput
  mother: ParentBloodInput
  child?: ChildBloodInput
  populationModel?: PopulationModel
}

export interface GenotypeProbability {
  genotype: AboGenotype
  phenotype: AboPhenotype
  probability: number
}

export interface RhGenotypeProbability {
  genotype: RhGenotype
  phenotype: RhPhenotype
  probability: number
}

export interface CombinedBloodProbability {
  code: string
  abo: AboPhenotype
  rh: RhPhenotype
  probability: number
}

export interface CompatibleGenotypePair<G extends string> {
  fatherGenotype: G
  motherGenotype: G
  childProbability: number
}

export type ConsistencyStatus =
  | 'consistent'
  | 'abo_inconsistent'
  | 'rh_inconsistent'
  | 'both_inconsistent'

export type RareVariantHint =
  | 'cis_ab'
  | 'bombay_phenotype'
  | 'rh_weak_del_variant'
  | 'general_mutation_or_typing'

export interface ConsistencyCheckResult {
  child: ChildBloodInput
  status: ConsistencyStatus
  isConsistent: boolean
  aboPossible: boolean
  rhPossible: boolean
  aboProbability: number
  rhPositiveProbability: number
  rhProbability: number
  combinedProbability: number
  compatibleAboPairs: CompatibleGenotypePair<AboGenotype>[]
  compatibleRhPairs: CompatibleGenotypePair<RhGenotype>[]
  rareVariantHints: RareVariantHint[]
}

export interface ParentResolvedGenotypes {
  abo: AboPhenotype
  aboGenotypeInput: AboGenotypeInput
  aboDistribution: Partial<Record<AboGenotype, number>>
  aboIsEstimated: boolean
  rh: RhPhenotype
  rhGenotypeInput: RhGenotypeInput
  rhDistribution: Partial<Record<RhGenotype, number>>
  rhIsEstimated: boolean
}

export interface BloodTypeInheritanceResult {
  mode: CalculationMode
  populationModel: PopulationModel
  fatherResolved: ParentResolvedGenotypes
  motherResolved: ParentResolvedGenotypes
  aboProbabilities: Record<AboPhenotype, number>
  aboGenotypeProbabilities: GenotypeProbability[]
  rhPositiveProbability: number
  rhNegativeProbability: number
  rhGenotypeProbabilities: RhGenotypeProbability[]
  combinedProbabilities: CombinedBloodProbability[]
  impossibleAboPhenotypes: AboPhenotype[]
  impossibleRhPhenotypes: RhPhenotype[]
  usedPopulationAssumption: boolean
  consistency: ConsistencyCheckResult | null
  disclaimerNotice: {
    mentionsRareVariants: true
    mentionsNonPaternity: true
    mentionsNonMedical: true
  }
}

export type BloodTypeCalculationResponse =
  | { ok: true; data: BloodTypeInheritanceResult }
  | { ok: false; error: BloodTypeErrorCode; field?: string; message: string }

export const ABO_PHENOTYPES: readonly AboPhenotype[] = ['A', 'B', 'AB', 'O']
export const ALL_ABO_GENOTYPES: readonly AboGenotype[] = ['AA', 'AO', 'BB', 'BO', 'AB', 'OO']
export const RH_PHENOTYPES: readonly RhPhenotype[] = ['+', '-']
export const ALL_RH_GENOTYPES: readonly RhGenotype[] = ['DD', 'Dd', 'dd']

export const VALID_ABO_GENOTYPES_BY_PHENOTYPE: Record<AboPhenotype, readonly AboGenotype[]> = {
  A: ['AA', 'AO'],
  B: ['BB', 'BO'],
  AB: ['AB'],
  O: ['OO'],
}

export const VALID_RH_GENOTYPES_BY_PHENOTYPE: Record<RhPhenotype, readonly RhGenotype[]> = {
  '+': ['DD', 'Dd'],
  '-': ['dd'],
}

export interface PopulationPriorInfo {
  id: PopulationModel
  alleleA: number
  alleleB: number
  alleleO: number
  alleleRhD: number
  alleleRhd: number
  /** Conditional prior for A phenotype: [P(AA|A), P(AO|A)] */
  aWeights: { AA: number; AO: number }
  /** Conditional prior for B phenotype: [P(BB|B), P(BO|B)] */
  bWeights: { BB: number; BO: number }
  /** Conditional prior for Rh+ phenotype: [P(DD|+), P(Dd|+)] */
  rhPosWeights: { DD: number; Dd: number }
}

function buildHardyWeinbergPrior(
  id: PopulationModel,
  alleleA: number,
  alleleB: number,
  alleleO: number,
  alleleRhd: number
): PopulationPriorInfo {
  const alleleRhD = 1 - alleleRhd
  const aa = alleleA * alleleA
  const ao = 2 * alleleA * alleleO
  const bb = alleleB * alleleB
  const bo = 2 * alleleB * alleleO
  const ddPos = alleleRhD * alleleRhD
  const dHet = 2 * alleleRhD * alleleRhd

  return {
    id,
    alleleA,
    alleleB,
    alleleO,
    alleleRhD,
    alleleRhd,
    aWeights: {
      AA: aa / (aa + ao),
      AO: ao / (aa + ao),
    },
    bWeights: {
      BB: bb / (bb + bo),
      BO: bo / (bb + bo),
    },
    rhPosWeights: {
      DD: ddPos / (ddPos + dHet),
      Dd: dHet / (ddPos + dHet),
    },
  }
}

export const POPULATION_PRIORS: Record<PopulationModel, PopulationPriorInfo> = {
  // East Asian / Chinese reference allele frequencies: I^A=0.20, I^B=0.20, i=0.60, d=0.10
  east_asian: buildHardyWeinbergPrior('east_asian', 0.2, 0.2, 0.6, 0.1),
  // Global / European-like reference allele frequencies: I^A=0.21, I^B=0.16, i=0.63, d=0.39
  global: buildHardyWeinbergPrior('global', 0.21, 0.16, 0.63, 0.39),
  // Uniform equal prior (50% / 50%) when genotype is unknown
  equal: {
    id: 'equal',
    alleleA: 0.25,
    alleleB: 0.25,
    alleleO: 0.5,
    alleleRhD: 0.5,
    alleleRhd: 0.5,
    aWeights: { AA: 0.5, AO: 0.5 },
    bWeights: { BB: 0.5, BO: 0.5 },
    rhPosWeights: { DD: 0.5, Dd: 0.5 },
  },
}

type AboAllele = 'A' | 'B' | 'O'
type RhAllele = 'D' | 'd'

const ABO_GAMETES: Record<AboGenotype, readonly { allele: AboAllele; prob: number }[]> = {
  AA: [{ allele: 'A', prob: 1 }],
  AO: [
    { allele: 'A', prob: 0.5 },
    { allele: 'O', prob: 0.5 },
  ],
  BB: [{ allele: 'B', prob: 1 }],
  BO: [
    { allele: 'B', prob: 0.5 },
    { allele: 'O', prob: 0.5 },
  ],
  AB: [
    { allele: 'A', prob: 0.5 },
    { allele: 'B', prob: 0.5 },
  ],
  OO: [{ allele: 'O', prob: 1 }],
}

const RH_GAMETES: Record<RhGenotype, readonly { allele: RhAllele; prob: number }[]> = {
  DD: [{ allele: 'D', prob: 1 }],
  Dd: [
    { allele: 'D', prob: 0.5 },
    { allele: 'd', prob: 0.5 },
  ],
  dd: [{ allele: 'd', prob: 1 }],
}

export function aboGenotypeToPhenotype(genotype: AboGenotype): AboPhenotype {
  if (genotype === 'AA' || genotype === 'AO') return 'A'
  if (genotype === 'BB' || genotype === 'BO') return 'B'
  if (genotype === 'AB') return 'AB'
  return 'O'
}

export function rhGenotypeToPhenotype(genotype: RhGenotype): RhPhenotype {
  return genotype === 'dd' ? '-' : '+'
}

function combineAboAlleles(a1: AboAllele, a2: AboAllele): AboGenotype {
  if (a1 === 'A' && a2 === 'A') return 'AA'
  if ((a1 === 'A' && a2 === 'O') || (a1 === 'O' && a2 === 'A')) return 'AO'
  if (a1 === 'B' && a2 === 'B') return 'BB'
  if ((a1 === 'B' && a2 === 'O') || (a1 === 'O' && a2 === 'B')) return 'BO'
  if ((a1 === 'A' && a2 === 'B') || (a1 === 'B' && a2 === 'A')) return 'AB'
  return 'OO'
}

function combineRhAlleles(r1: RhAllele, r2: RhAllele): RhGenotype {
  if (r1 === 'D' && r2 === 'D') return 'DD'
  if ((r1 === 'D' && r2 === 'd') || (r1 === 'd' && r2 === 'D')) return 'Dd'
  return 'dd'
}

export function crossAboGenotypes(
  fatherGenotype: AboGenotype,
  motherGenotype: AboGenotype
): Record<AboGenotype, number> {
  const result: Record<AboGenotype, number> = {
    AA: 0,
    AO: 0,
    BB: 0,
    BO: 0,
    AB: 0,
    OO: 0,
  }
  for (const g1 of ABO_GAMETES[fatherGenotype]) {
    for (const g2 of ABO_GAMETES[motherGenotype]) {
      const childGenotype = combineAboAlleles(g1.allele, g2.allele)
      result[childGenotype] += g1.prob * g2.prob
    }
  }
  return result
}

export function crossRhGenotypes(
  fatherGenotype: RhGenotype,
  motherGenotype: RhGenotype
): Record<RhGenotype, number> {
  const result: Record<RhGenotype, number> = {
    DD: 0,
    Dd: 0,
    dd: 0,
  }
  for (const r1 of RH_GAMETES[fatherGenotype]) {
    for (const r2 of RH_GAMETES[motherGenotype]) {
      const childGenotype = combineRhAlleles(r1.allele, r2.allele)
      result[childGenotype] += r1.prob * r2.prob
    }
  }
  return result
}

function isAboPhenotype(val: unknown): val is AboPhenotype {
  return typeof val === 'string' && (ABO_PHENOTYPES as readonly string[]).includes(val)
}

function isAboGenotype(val: unknown): val is AboGenotype {
  return typeof val === 'string' && (ALL_ABO_GENOTYPES as readonly string[]).includes(val)
}

function isRhPhenotype(val: unknown): val is RhPhenotype {
  return typeof val === 'string' && (RH_PHENOTYPES as readonly string[]).includes(val)
}

function isRhGenotype(val: unknown): val is RhGenotype {
  return typeof val === 'string' && (ALL_RH_GENOTYPES as readonly string[]).includes(val)
}

function isPopulationModel(val: unknown): val is PopulationModel {
  return val === 'east_asian' || val === 'global' || val === 'equal'
}

function validateAndResolveParent(
  parent: unknown,
  field: 'father' | 'mother',
  prior: PopulationPriorInfo
):
  | { ok: true; data: ParentResolvedGenotypes }
  | { ok: false; error: BloodTypeErrorCode; field: string; message: string } {
  if (!parent || typeof parent !== 'object') {
    return {
      ok: false,
      error: 'MISSING_PARENT_INPUT',
      field,
      message: `Missing or invalid ${field} blood type input.`,
    }
  }

  const p = parent as Partial<ParentBloodInput>

  if (!isAboPhenotype(p.abo)) {
    return {
      ok: false,
      error: 'INVALID_ABO_TYPE',
      field,
      message: `Invalid ${field} ABO blood type. Expected A, B, AB, or O.`,
    }
  }

  const rawAboGenotype: unknown = p.aboGenotype === undefined ? 'unknown' : p.aboGenotype
  if (rawAboGenotype !== 'unknown' && !isAboGenotype(rawAboGenotype)) {
    return {
      ok: false,
      error: 'INVALID_ABO_GENOTYPE',
      field,
      message: `Invalid ${field} ABO genotype.`,
    }
  }

  if (
    rawAboGenotype !== 'unknown' &&
    !(VALID_ABO_GENOTYPES_BY_PHENOTYPE[p.abo] as readonly string[]).includes(rawAboGenotype)
  ) {
    return {
      ok: false,
      error: 'MISMATCHED_ABO_GENOTYPE',
      field,
      message: `ABO genotype ${rawAboGenotype} does not match phenotype ${p.abo}.`,
    }
  }

  if (!isRhPhenotype(p.rh)) {
    return {
      ok: false,
      error: 'INVALID_RH_TYPE',
      field,
      message: `Invalid ${field} Rh type. Expected + or -.`,
    }
  }

  const rawRhGenotype: unknown = p.rhGenotype === undefined ? 'unknown' : p.rhGenotype
  if (rawRhGenotype !== 'unknown' && !isRhGenotype(rawRhGenotype)) {
    return {
      ok: false,
      error: 'INVALID_RH_GENOTYPE',
      field,
      message: `Invalid ${field} Rh genotype.`,
    }
  }

  if (
    rawRhGenotype !== 'unknown' &&
    !(VALID_RH_GENOTYPES_BY_PHENOTYPE[p.rh] as readonly string[]).includes(rawRhGenotype)
  ) {
    return {
      ok: false,
      error: 'MISMATCHED_RH_GENOTYPE',
      field,
      message: `Rh genotype ${rawRhGenotype} does not match phenotype ${p.rh}.`,
    }
  }

  let aboDistribution: Partial<Record<AboGenotype, number>>
  let aboIsEstimated = false
  if (rawAboGenotype !== 'unknown') {
    aboDistribution = { [rawAboGenotype]: 1 }
  } else if (p.abo === 'A') {
    aboDistribution = { AA: prior.aWeights.AA, AO: prior.aWeights.AO }
    aboIsEstimated = true
  } else if (p.abo === 'B') {
    aboDistribution = { BB: prior.bWeights.BB, BO: prior.bWeights.BO }
    aboIsEstimated = true
  } else if (p.abo === 'AB') {
    aboDistribution = { AB: 1 }
  } else {
    aboDistribution = { OO: 1 }
  }

  let rhDistribution: Partial<Record<RhGenotype, number>>
  let rhIsEstimated = false
  if (rawRhGenotype !== 'unknown') {
    rhDistribution = { [rawRhGenotype]: 1 }
  } else if (p.rh === '+') {
    rhDistribution = { DD: prior.rhPosWeights.DD, Dd: prior.rhPosWeights.Dd }
    rhIsEstimated = true
  } else {
    rhDistribution = { dd: 1 }
  }

  return {
    ok: true,
    data: {
      abo: p.abo,
      aboGenotypeInput: rawAboGenotype,
      aboDistribution,
      aboIsEstimated,
      rh: p.rh,
      rhGenotypeInput: rawRhGenotype,
      rhDistribution,
      rhIsEstimated,
    },
  }
}

function buildRareVariantHints(
  father: ParentResolvedGenotypes,
  mother: ParentResolvedGenotypes,
  child: ChildBloodInput,
  aboPossible: boolean,
  rhPossible: boolean
): RareVariantHint[] {
  const hints = new Set<RareVariantHint>()

  if (!aboPossible) {
    const parentsHaveABAndO =
      (father.abo === 'AB' && mother.abo === 'O') ||
      (father.abo === 'O' && mother.abo === 'AB')
    if (parentsHaveABAndO && (child.abo === 'O' || child.abo === 'AB')) {
      hints.add('cis_ab')
    }
    hints.add('bombay_phenotype')
    hints.add('general_mutation_or_typing')
  }

  if (!rhPossible) {
    hints.add('rh_weak_del_variant')
    hints.add('general_mutation_or_typing')
  }

  return Array.from(hints)
}

export function calculateBloodTypeInheritance(
  request: BloodTypeInheritanceRequest
): BloodTypeCalculationResponse {
  if (!request || typeof request !== 'object') {
    return {
      ok: false,
      error: 'MISSING_PARENT_INPUT',
      field: 'request',
      message: 'Request payload is required.',
    }
  }

  if (request.mode !== 'predict' && request.mode !== 'check') {
    return {
      ok: false,
      error: 'INVALID_MODE',
      field: 'mode',
      message: 'Invalid mode. Expected "predict" or "check".',
    }
  }

  const populationModel: PopulationModel =
    request.populationModel === undefined ? 'east_asian' : request.populationModel

  if (!isPopulationModel(populationModel)) {
    return {
      ok: false,
      error: 'INVALID_POPULATION_MODEL',
      field: 'populationModel',
      message: 'Invalid populationModel. Expected "east_asian", "global", or "equal".',
    }
  }

  const prior = POPULATION_PRIORS[populationModel]

  const fatherCheck = validateAndResolveParent(request.father, 'father', prior)
  if ('error' in fatherCheck) return fatherCheck

  const motherCheck = validateAndResolveParent(request.mother, 'mother', prior)
  if ('error' in motherCheck) return motherCheck

  const fatherResolved = fatherCheck.data
  const motherResolved = motherCheck.data

  let validatedChild: ChildBloodInput | null = null
  if (request.mode === 'check') {
    if (!request.child || typeof request.child !== 'object') {
      return {
        ok: false,
        error: 'MISSING_CHILD_INPUT',
        field: 'child',
        message: 'Child blood type is required in consistency check mode.',
      }
    }
    if (!isAboPhenotype(request.child.abo)) {
      return {
        ok: false,
        error: 'INVALID_CHILD_ABO_TYPE',
        field: 'child',
        message: 'Invalid child ABO blood type. Expected A, B, AB, or O.',
      }
    }
    if (!isRhPhenotype(request.child.rh)) {
      return {
        ok: false,
        error: 'INVALID_CHILD_RH_TYPE',
        field: 'child',
        message: 'Invalid child Rh type. Expected + or -.',
      }
    }
    validatedChild = { abo: request.child.abo, rh: request.child.rh }
  }

  // Compute ABO offspring genotype and phenotype probabilities
  const aboGenotypeTotals: Record<AboGenotype, number> = {
    AA: 0,
    AO: 0,
    BB: 0,
    BO: 0,
    AB: 0,
    OO: 0,
  }

  for (const fg of Object.keys(fatherResolved.aboDistribution) as AboGenotype[]) {
    const fw = fatherResolved.aboDistribution[fg] ?? 0
    if (fw <= 0) continue
    for (const mg of Object.keys(motherResolved.aboDistribution) as AboGenotype[]) {
      const mw = motherResolved.aboDistribution[mg] ?? 0
      if (mw <= 0) continue
      const pairWeight = fw * mw
      const cross = crossAboGenotypes(fg, mg)
      for (const cg of ALL_ABO_GENOTYPES) {
        aboGenotypeTotals[cg] += pairWeight * cross[cg]
      }
    }
  }

  const aboProbabilities: Record<AboPhenotype, number> = {
    A: aboGenotypeTotals.AA + aboGenotypeTotals.AO,
    B: aboGenotypeTotals.BB + aboGenotypeTotals.BO,
    AB: aboGenotypeTotals.AB,
    O: aboGenotypeTotals.OO,
  }

  const aboGenotypeProbabilities: GenotypeProbability[] = ALL_ABO_GENOTYPES.map((genotype) => ({
    genotype,
    phenotype: aboGenotypeToPhenotype(genotype),
    probability: aboGenotypeTotals[genotype],
  }))

  // Compute Rh offspring genotype and phenotype probabilities
  const rhGenotypeTotals: Record<RhGenotype, number> = {
    DD: 0,
    Dd: 0,
    dd: 0,
  }

  for (const fr of Object.keys(fatherResolved.rhDistribution) as RhGenotype[]) {
    const fw = fatherResolved.rhDistribution[fr] ?? 0
    if (fw <= 0) continue
    for (const mr of Object.keys(motherResolved.rhDistribution) as RhGenotype[]) {
      const mw = motherResolved.rhDistribution[mr] ?? 0
      if (mw <= 0) continue
      const pairWeight = fw * mw
      const cross = crossRhGenotypes(fr, mr)
      for (const cr of ALL_RH_GENOTYPES) {
        rhGenotypeTotals[cr] += pairWeight * cross[cr]
      }
    }
  }

  const rhPositiveProbability = rhGenotypeTotals.DD + rhGenotypeTotals.Dd
  const rhNegativeProbability = rhGenotypeTotals.dd

  const rhGenotypeProbabilities: RhGenotypeProbability[] = ALL_RH_GENOTYPES.map((genotype) => ({
    genotype,
    phenotype: rhGenotypeToPhenotype(genotype),
    probability: rhGenotypeTotals[genotype],
  }))

  const combinedProbabilities: CombinedBloodProbability[] = []
  for (const abo of ABO_PHENOTYPES) {
    for (const rh of RH_PHENOTYPES) {
      const rhProb = rh === '+' ? rhPositiveProbability : rhNegativeProbability
      combinedProbabilities.push({
        code: `${abo}${rh}`,
        abo,
        rh,
        probability: aboProbabilities[abo] * rhProb,
      })
    }
  }

  const EPS = 1e-12
  const impossibleAboPhenotypes = ABO_PHENOTYPES.filter((abo) => aboProbabilities[abo] <= EPS)
  const impossibleRhPhenotypes = RH_PHENOTYPES.filter(
    (rh) => (rh === '+' ? rhPositiveProbability : rhNegativeProbability) <= EPS
  )

  const usedPopulationAssumption =
    fatherResolved.aboIsEstimated ||
    motherResolved.aboIsEstimated ||
    fatherResolved.rhIsEstimated ||
    motherResolved.rhIsEstimated

  let consistency: ConsistencyCheckResult | null = null
  if (validatedChild) {
    const compatibleAboPairs: CompatibleGenotypePair<AboGenotype>[] = []
    for (const fg of Object.keys(fatherResolved.aboDistribution) as AboGenotype[]) {
      if ((fatherResolved.aboDistribution[fg] ?? 0) <= 0) continue
      for (const mg of Object.keys(motherResolved.aboDistribution) as AboGenotype[]) {
        if ((motherResolved.aboDistribution[mg] ?? 0) <= 0) continue
        const cross = crossAboGenotypes(fg, mg)
        let probForChild = 0
        for (const cg of ALL_ABO_GENOTYPES) {
          if (aboGenotypeToPhenotype(cg) === validatedChild.abo) {
            probForChild += cross[cg]
          }
        }
        if (probForChild > EPS) {
          compatibleAboPairs.push({
            fatherGenotype: fg,
            motherGenotype: mg,
            childProbability: probForChild,
          })
        }
      }
    }

    const compatibleRhPairs: CompatibleGenotypePair<RhGenotype>[] = []
    for (const fr of Object.keys(fatherResolved.rhDistribution) as RhGenotype[]) {
      if ((fatherResolved.rhDistribution[fr] ?? 0) <= 0) continue
      for (const mr of Object.keys(motherResolved.rhDistribution) as RhGenotype[]) {
        if ((motherResolved.rhDistribution[mr] ?? 0) <= 0) continue
        const cross = crossRhGenotypes(fr, mr)
        const probForChild =
          validatedChild.rh === '+' ? cross.DD + cross.Dd : cross.dd
        if (probForChild > EPS) {
          compatibleRhPairs.push({
            fatherGenotype: fr,
            motherGenotype: mr,
            childProbability: probForChild,
          })
        }
      }
    }

    const aboPossible = compatibleAboPairs.length > 0
    const rhPossible = compatibleRhPairs.length > 0
    const isConsistent = aboPossible && rhPossible

    let status: ConsistencyStatus = 'consistent'
    if (!aboPossible && !rhPossible) {
      status = 'both_inconsistent'
    } else if (!aboPossible) {
      status = 'abo_inconsistent'
    } else if (!rhPossible) {
      status = 'rh_inconsistent'
    }

    const aboProbability = aboProbabilities[validatedChild.abo]
    const rhProbability =
      validatedChild.rh === '+' ? rhPositiveProbability : rhNegativeProbability

    consistency = {
      child: validatedChild,
      status,
      isConsistent,
      aboPossible,
      rhPossible,
      aboProbability,
      rhPositiveProbability,
      rhProbability,
      combinedProbability: aboProbability * rhProbability,
      compatibleAboPairs,
      compatibleRhPairs,
      rareVariantHints: buildRareVariantHints(
        fatherResolved,
        motherResolved,
        validatedChild,
        aboPossible,
        rhPossible
      ),
    }
  }

  return {
    ok: true,
    data: {
      mode: request.mode,
      populationModel,
      fatherResolved,
      motherResolved,
      aboProbabilities,
      aboGenotypeProbabilities,
      rhPositiveProbability,
      rhNegativeProbability,
      rhGenotypeProbabilities,
      combinedProbabilities,
      impossibleAboPhenotypes,
      impossibleRhPhenotypes,
      usedPopulationAssumption,
      consistency,
      disclaimerNotice: {
        mentionsRareVariants: true,
        mentionsNonPaternity: true,
        mentionsNonMedical: true,
      },
    },
  }
}
