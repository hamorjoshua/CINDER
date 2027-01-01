// A separate read-only study aid. Both maps use the same rules as the playable examples.
import {
  campaignPassed,
  constructionCost,
  distinction,
  initial,
  shortfalls,
  standing,
  winterPreview,
  type State,
  type Works,
} from '../../src/engine/index.ts'
import { continueCity, type RecordedOrders } from '../../src/engine/decisions.ts'
import { review } from '../../src/engine/history.ts'

export const companies = ['dividend', 'commission'] as const
export type Company = (typeof companies)[number]
export type Pair = Record<Company, State>
export type Deal = {
  seed: number
  first: RecordedOrders[]
  plans: Record<Company, { rounds: RecordedOrders[]; projects: Works[] }>
}

export function replay(deal: Deal): Pair {
  function play(name: Company) {
    const path = deal.plans[name]
    const city = continueCity(
      initial(deal.seed, 'campaign'),
      [...deal.first, ...path.rounds],
      path.projects,
      name,
    )
    if (!city.result) throw Error('Unfinished ' + name + ' record on deal ' + deal.seed)
    return city
  }
  return { dividend: play('dividend'), commission: play('commission') }
}

export const projectCount = (s: State) =>
  s.winters.reduce((total, w) => total + Object.keys(w.projects).length, 0)

// A bit per comparison keeps the navigation index small. Generate it at
// export time. Only the selected block of orders needs decoding in the page.
export const filters = [
  [
    'Each meets its own target only',
    'Both fulfill their contracts. Swap the final tests and both would miss.',
    ({ dividend: d, commission: c }) =>
      d.won && c.won && shortfalls(d).commission > 0 && shortfalls(c).dividend > 0,
  ],
  [
    'Dividend meets both targets',
    'Dividend passes with at least £50 and at least 16 buildings.',
    ({ dividend: d }) => d.won && !shortfalls(d).commission,
  ],
  [
    'More spent, more standing',
    'Both pass the base campaign. Commission spends more on works and finishes with more buildings.',
    ({ dividend: d, commission: c }) =>
      campaignPassed(d) &&
      campaignPassed(c) &&
      constructionCost(c) > constructionCost(d) &&
      standing(c) > standing(d),
  ],
  [
    'Only Dividend passes',
    'Only Dividend stays solvent and passes all three inspections. It can still miss £50.',
    ({ dividend: d, commission: c }) => campaignPassed(d) && !campaignPassed(c),
  ],
  [
    'Only Commission passes',
    'Only Commission stays solvent and passes all three inspections. It can still miss 16 buildings.',
    ({ dividend: d, commission: c }) => !campaignPassed(d) && campaignPassed(c),
  ],
  [
    'Both fail the base campaign',
    'Each company fails an inspection or runs out of cash. Neither can earn a distinction.',
    ({ dividend: d, commission: c }) => !campaignPassed(d) && !campaignPassed(c),
  ],
  [
    'Fewer projects, more cash',
    'Both pass the base campaign. Dividend orders fewer projects and finishes with more cash.',
    ({ dividend: d, commission: c }) =>
      campaignPassed(d) &&
      campaignPassed(c) &&
      projectCount(d) < projectCount(c) &&
      d.cash > c.cash,
  ],
  [
    'Civic award under 16 buildings',
    'At least one company earns the civic distinction with public sites and fewer than 16 buildings.',
    (pair) => companies.some((id) => distinction(pair[id]) && shortfalls(pair[id]).commission > 0),
  ],
] satisfies [string, string, (pair: Pair) => boolean][]
export const flags = (pair: Pair) =>
  filters.reduce((mask, [, , match], i) => (match(pair) ? mask | (1 << i) : mask), 0)

// Opening, eight fires, the first signing, eight more fires, the second
// signing, then the final eight fires. Stop a failed run at its own last fire.
export const tick = (round: number) => round + Math.max(0, Math.floor((round - 1) / 8))
export const last = tick(24)
export function snapshot(city: State, time: number) {
  if (time === 0) return initial(city.rng.seed, 'campaign')
  if (time >= tick(city.round)) return city
  if (time === 9 || time === 18) {
    const winter = city.winters[time === 9 ? 0 : 1]!
    return { ...review(city, winter.after), phase: 'winter', plans: winter.projects }
  }
  return review(city, time - Math.floor(time / 9))
}
export const totals = (s: State) => (s.phase === 'winter' ? winterPreview(s) : s)
