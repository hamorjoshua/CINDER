import {
  forecast,
  adjacent,
  resistance,
  publicSite,
  map,
  kindAt,
  rate,
  claim,
  price,
  year,
  officeBalance,
  worksAt,
  routes,
  needs,
  spread,
  type Incident,
  type Route,
  type State,
  type WaveRecord,
} from './index.ts'

export const losses = (wave: WaveRecord) => (wave.demo ? [...wave.burned, wave.demo] : wave.burned)

export function lossAt(s: State, plot: string) {
  // The same address may have been rebuilt and lost more than once.
  for (let i = s.history.length - 1; i >= 0; i--) {
    const entry = s.history[i]!
    if (entry.round > s.round) continue
    for (const w of entry.waves) {
      if (w.demo === plot || w.burned.includes(plot))
        return { round: entry.round, wave: w.wave, demolished: w.demo === plot }
    }
  }
}

// Reconstruct from recorded simultaneous outcomes, never the final set of ruins.
// An address can survive an early wave and burn in a later one.
export function aftermath(s: State, entry: Incident) {
  const [wind, cap, sparks] = forecast(s, entry.round)
  const works = worksAt(s, entry.round)
  const fallen = entry.waves.flatMap(losses)
  const dead = [...entry.dead, ...fallen]
  const insured = entry.insured.filter((p) => !fallen.includes(p))
  const saved = [...new Set(entry.waves.flatMap((w) => w.saved))]
  const blocked = entry.partial ? [] : sparks.split(' ').filter((p) => entry.dead.includes(p))
  const paths: Route[] = []
  const stops: Route[] = []
  const shields: { from: string; to: string; water: number }[] = []
  // Count water only when it reduced a real need, including when automatic
  // service stopped the entire wave before dispatch was necessary.
  const cisterns = Object.keys(works).filter((p) => works[p] === 'cistern')
  const supplied: { to: string; sources: string[]; water: number; wave: number }[] = []
  function assistance(heat: Record<string, number>, wave: number) {
    for (const [to, n] of Object.entries(heat)) {
      const sources = cisterns.filter((q) => adjacent(q, to))
      const water = Math.min(sources.length, n - resistance(to, works))
      if (water > 0) supplied.push({ to, sources, water, wave })
    }
  }
  if (cisterns.length)
    assistance(
      Object.fromEntries(
        sparks
          .split(' ')
          .filter((p) => !entry.dead.includes(p))
          .map((p) => [p, 2]),
      ),
      1,
    )
  const breaks = [...entry.dead]
  for (const [i, wave] of entry.waves.entries()) {
    const next = entry.waves[i + 1]
    if (wave.wave >= cap) break
    const hits = routes(wave.burned, wind)
    stops.push(...hits.filter((r) => breaks.includes(r.to) || wave.demo === r.to))
    breaks.push(...losses(wave))
    if (next) {
      const targets = [...next.saved, ...losses(next)]
      paths.push(...hits.filter((r) => targets.includes(r.to)))
    }
    // Change only the rescued source. Count additional water an insured
    // neighbor would have needed, including combined hits against brick.
    const incoming = spread(wave.burned, breaks, wind)
    if (cisterns.length && (next || !entry.unpaid)) assistance(incoming, wave.wave + 1)
    const actual = needs(incoming, works)
    for (const from of wave.saved) {
      if (entry.insured.includes(from)) continue
      const other = needs(spread([...wave.burned, from], [...breaks, from], wind), works)
      for (const to of entry.insured) {
        const extra = (other[to] || 0) - (actual[to] || 0)
        if (extra > 0) shields.push({ from, to, water: extra })
      }
    }
  }
  return { fallen, dead, insured, saved, blocked, paths, stops, shields, supplied }
}

// Reconstruct cash flow from the actual draws and losses. A replacement
// building can earn a different premium from the old one on the same site.
export function propertyAccount(s: State, entry: Incident, p: string) {
  const type = kindAt(p, worksAt(s, entry.round))
  const premium = entry.draw.includes(p) ? rate[type]! : 0
  const loss = entry.insured.includes(p) && entry.waves.find((w) => losses(w).includes(p))
  const surveyed =
    loss && loss.moves.some(([c, target]) => (c === 'S' || c === 'K') && target === p)
  return { premium, claim: loss ? claim[type]! - (surveyed ? 2 : 0) : 0 }
}

export function annualAccounts(s: State, n: number) {
  const entries = s.history.filter((r) => year(r.round) === n)
  const opening = n === 1 ? 8 : s.history[(n - 1) * 8 - 1]!.cash
  const construction = s.winters.find((w) => w.after === (n - 1) * 8)?.cost || 0
  const works = worksAt(s, (n - 1) * 8 + 1)
  let premiums = 0,
    rebuilt = 0,
    renewals = 0,
    overhead = 0,
    fees = 0,
    water = 0,
    claims = 0,
    purchases = 0,
    lost = 0
  for (const r of entries) {
    for (const p of r.draw) {
      if (!Object.hasOwn(map, p)) continue
      const amount = rate[kindAt(p, works)]!
      premiums += amount
      if (works[p]) rebuilt += amount
    }
    fees += r.sales.length
    purchases += price[r.equipment] || 0
    for (const w of r.waves) {
      water += w.paid * 2
      claims += w.claims
      lost += losses(w).length
    }
    // Immediate insolvency ends play before the company reaches the office.
    if (!r.unpaid) {
      const live = aftermath(s, r).insured.length
      const office = officeBalance(0, live)
      renewals += office.renew
      overhead += office.renew - office.balance
    }
  }
  const closing =
    opening + premiums + renewals - construction - fees - water - claims - purchases - overhead
  return {
    opening,
    construction,
    premiums,
    rebuilt,
    renewals,
    overhead,
    fees,
    water,
    claims,
    purchases,
    lost,
    closing,
  }
}

// A read-only view. The session retains the real, completed state and never
// dispatches actions or autosaves while the player browses this record.
export function review(s: State, round: number): State {
  const entry = s.history.find((r) => r.round === round)
  if (!s.result || !entry) return s
  const { dead, insured } = aftermath(s, entry)
  return {
    ...s,
    round,
    dead,
    insured,
    cash: entry.cash,
    phase: 'review',
    focus: '',
    works: worksAt(s, round),
    confidence: entry.confidence ?? null,
    water: entry.reserve ?? s.water,
  }
}

// Compare only like rounds. A failed season can be shorter than its replay.
export function changes(s: State) {
  if (!s.result) return
  const prior = s.previous?.rounds.find((r) => r.round === s.round)
  if (!prior) return
  const missing = s.dead.filter((p) => !prior.dead.includes(p)).sort()
  return {
    prior,
    replaced: missing.filter((p) => publicSite(p, s.works)),
    replanned: Object.keys({ ...s.works, ...prior.works }).filter(
      (p) => s.works[p] !== prior.works?.[p],
    ),
    gained: prior.dead.filter((p) => !s.dead.includes(p)).sort(),
    lost: missing.filter((p) => !publicSite(p, s.works)),
  }
}
