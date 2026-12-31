import charter from './campaign.json' with { type: 'json' }
import type { Incident, State } from './index.ts'

export const confidenceRules = charter.confidence
export const saleLimit = (s: State) =>
  s.confidence !== null && s.confidence < confidenceRules.threshold ? 1 : 2

type Pending = { need: Record<string, number>; lost: string[] }

// Give each uninsured address one outcome per incident. A rescue remains
// provisional through the last wave and clearing a site is still a loss.
export function confidenceReport(entry: Incident, before: number, pending?: Pending) {
  const affected = new Set(entry.waves.flatMap((w) => [...w.saved, ...w.burned, w.demo]))
  if (pending) for (const p of Object.keys(pending.need)) affected.add(p)
  const uninsured = [...affected].filter((p) => p && !entry.insured.includes(p))
  const fallen = new Set([
    ...entry.waves.flatMap((w) => [...w.burned, w.demo]),
    ...(pending?.lost || []),
  ])
  const lost = uninsured.filter((p) => fallen.has(p))
  const saved = uninsured.filter((p) => !fallen.has(p))
  const score = before - lost.length * confidenceRules.loss + saved.length * confidenceRules.rescue
  return { before, lost, saved, after: Math.max(0, Math.min(100, score)) }
}

export function confidenceChange(s: State, pending?: Pending) {
  return confidenceReport(s.history.at(-1)!, s.confidence!, pending)
}
