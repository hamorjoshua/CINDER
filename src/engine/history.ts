import {
  forecasts,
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
  for (const entry of s.history) {
    if (entry.round > s.round) break
    for (const w of entry.waves) {
      if (w.demo === plot || w.burned.includes(plot))
        return { round: entry.round, wave: w.wave, demolished: w.demo === plot }
    }
  }
}

// Reconstruct from recorded simultaneous outcomes, never the final set of ruins.
// An address can survive an early wave and burn in a later one.
export function aftermath(s: State, entry: Incident) {
  const [wind, cap, sparks] = forecasts[s.season][entry.round - 1]!
  const fallen = entry.waves.flatMap(losses)
  const dead = [...entry.dead, ...fallen]
  const insured = entry.insured.filter((p) => !fallen.includes(p))
  const saved = [...new Set(entry.waves.flatMap((w) => w.saved))]
  const blocked = entry.partial ? [] : sparks.split(' ').filter((p) => entry.dead.includes(p))
  const paths: Route[] = []
  const stops: Route[] = []
  const shields: { from: string; to: string; water: number }[] = []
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
    const actual = needs(spread(wave.burned, breaks, wind))
    for (const from of wave.saved) {
      if (entry.insured.includes(from)) continue
      const other = needs(spread([...wave.burned, from], [...breaks, from], wind))
      for (const to of entry.insured) {
        const extra = (other[to] || 0) - (actual[to] || 0)
        if (extra > 0) shields.push({ from, to, water: extra })
      }
    }
  }
  return { fallen, dead, insured, saved, blocked, paths, stops, shields }
}

// A read-only view. The session retains the real, completed state and never
// dispatches actions or autosaves while the player browses this record.
export function review(s: State, round: number): State {
  const entry = s.history.find((r) => r.round === round)
  if (!s.result || !entry) return s
  const { dead, insured } = aftermath(s, entry)
  return { ...s, round, dead, insured, cash: entry.cash, phase: 'review', focus: '' }
}

// Compare only like rounds. A failed season can be shorter than its replay.
export function changes(s: State) {
  if (!s.result) return
  const prior = s.previous?.rounds.find((r) => r.round === s.round)
  if (!prior) return
  return {
    prior,
    gained: prior.dead.filter((p) => !s.dead.includes(p)).sort(),
    lost: s.dead.filter((p) => !prior.dead.includes(p)).sort(),
  }
}
