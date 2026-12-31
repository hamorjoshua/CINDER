import charter from './campaign.json' with { type: 'json' }
import { year, waterAllowance, yearSchedule, lastRound, forecast } from './calendar.ts'
import {
  plots,
  projects,
  publicSite,
  combined,
  needs,
  routes,
  type Route,
  type Project,
  type Works,
} from './city.ts'
import { check } from './random.ts'
import type { State } from './index.ts'

export type Winter = {
  after: number
  expired: string[]
  projects: Works
  cost: number
}

// Rebuild the map as it was at the beginning of a recorded incident. A
// rebuilding can itself burn and be replaced in a later winter.
export function worksAt(s: State, round: number) {
  const works: Works = {}
  for (const winter of s.winters) if (winter.after < round) Object.assign(works, winter.projects)
  return works
}

export const lots = (s: State) => plots.filter((p) => s.dead.includes(p) && !publicSite(p, s.works))

export function planCost(plans: Works) {
  return Object.values(plans).reduce((total, project) => total + projects[project].cost, 0)
}

function checkWinter(s: State) {
  check(
    s.mode === 'campaign' &&
      s.phase === 'winter' &&
      s.round > 0 &&
      s.round % 8 === 0 &&
      s.round < lastRound(s) &&
      !s.result,
    'Reconstruction is only available between years.',
  )
}

export function planProject(s: State, id: string) {
  checkWinter(s)
  check(lots(s).includes(s.focus), 'Select a vacant lot on the map.')
  check(id === 'vacant' || Object.hasOwn(projects, id), 'Unknown project.')
  const plans = { ...s.plans }
  if (id === 'vacant') delete plans[s.focus]
  else plans[s.focus] = id as Project
  check(planCost(plans) <= s.cash, 'The plan exceeds your cash.')
  s.plans = plans
}

// Do not spend money, expire a card, or touch the shuffle until the whole
// winter is signed. Write new contracts in map order regardless of edit order.
export function winterPreview(s: State) {
  const expired = s.insured.slice(0, charter.expiring)
  const built = plots.filter((p) => s.plans[p] && projects[s.plans[p]!].kind)
  const cost = planCost(s.plans)
  return {
    cost,
    expired,
    built,
    cash: s.cash - cost,
    works: { ...s.works, ...s.plans },
    dead: s.dead.filter((p) => !built.includes(p)),
    insured: [...s.insured.slice(expired.length), ...built],
  }
}

export function beginYear(s: State) {
  checkWinter(s)
  const available = lots(s)
  for (const [p, id] of Object.entries(s.plans))
    check(available.includes(p) && Object.hasOwn(projects, id), 'Invalid winter plan.')
  const { cost, expired, built, cash, works, dead, insured } = winterPreview(s)
  check(cash >= 0, 'The plan exceeds your cash.')
  const kept = (c: string) => !expired.includes(c)
  s.pile = s.pile.filter(kept)
  s.discard = [...s.discard.filter(kept), ...built]
  s.cash = cash
  s.works = works
  s.insured = insured
  s.dead = dead
  s.winters.push({ after: s.round, expired, projects: { ...s.plans }, cost })
  const orders = plots.filter((p) => s.plans[p]).map((p) => p + ' ' + projects[s.plans[p]!].name)
  s.log.push(
    `Winter ${year(s.round)} · Expired ${expired.join(', ')}. ${orders.join(', ') || 'No construction'}. Spent £${cost}. Balance £${cash}.`,
  )
  s.plans = {}
  s.focus = ''
  s.site = ''
  s.wave = 0
  s.round++
  s.water = waterAllowance(s.mode)
  s.phase = 'sales'
  s.summary = ''
  s.lock++
}

// A winter comparison starts each scheduled fire on the same planned map.
// It neither predicts draws nor assumes that earlier fires destroyed anything.
export function exposure(s: State, p: string) {
  const view = winterPreview(s)
  function unattended(round: number, empty: boolean) {
    const works = { ...view.works }
    if (empty) delete works[p]
    const dead = [...view.dead]
    if (empty && !dead.includes(p)) dead.push(p)
    const [wind, cap, sparks] = forecast(s, round)
    let heat: Record<string, number> = Object.fromEntries(
      sparks
        .split(' ')
        .filter((q) => !dead.includes(q))
        .map((q) => [q, 2]),
    )
    const fallen: string[] = []
    const paths: Route[] = []
    for (let wave = 1; wave <= cap; wave++) {
      const burned = Object.keys(needs(heat, works))
      if (!burned.length) break
      fallen.push(...burned)
      dead.push(...burned)
      if (wave === cap) break
      const hits = routes(burned, wind)
      heat = combined(hits, dead)
      const next = needs(heat, works)
      paths.push(...hits.filter((r) => next[r.to]))
    }
    return { fallen, paths }
  }
  const examples = yearSchedule(s, s.round + 1).map(([, , sparks], i) => {
    const round = s.round + 1 + i
    const plan = unattended(round, false)
    const gap = unattended(round, true)
    const added = plan.fallen.filter((q) => q !== p && !gap.fallen.includes(q))
    const spared = gap.fallen.filter((q) => !plan.fallen.includes(q))
    const direct = sparks.split(' ').includes(p)
    const paths = plan.paths.filter((r) => r.from === p || r.to === p || added.includes(r.from))
    return { round, added, spared, direct, falls: plan.fallen.includes(p), paths }
  })
  const impact = (r: (typeof examples)[number]) => r.added.length + r.spared.length
  const strongest = examples.reduce((best, r) => (impact(r) > impact(best) ? r : best))
  const sparks = examples.filter((r) => r.direct).map((r) => r.round)
  return {
    sparks,
    examples,
    example: impact(strongest) ? strongest : examples.find((r) => r.falls),
  }
}

// A gap has no effects against itself. While the lot is still empty, show
// what the cheapest private replacement would expose. Keep the real plan,
// budget and map untouched, even when the player has no money left.
export function lotOutlook(s: State, p: string) {
  if (s.plans[p]) return exposure(s, p)
  const timber = exposure({ ...s, plans: { ...s.plans, [p]: 'timber' } }, p)
  const gap = (r: (typeof timber.examples)[number]) => ({
    ...r,
    added: r.spared,
    spared: r.added,
    paths: [],
    falls: false,
  })
  return {
    sparks: timber.sparks,
    examples: timber.examples.map(gap),
    example: timber.example && gap(timber.example),
  }
}
