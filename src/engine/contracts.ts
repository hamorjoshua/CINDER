import charter from './campaign.json' with { type: 'json' }
import { inspection, lastRound } from './calendar.ts'
import { occupied, standing } from './city.ts'
import type { State } from './index.ts'

export const targets = charter.contracts
export const civicTarget = charter.civic
export type Contract = 'unrestricted' | keyof typeof targets
export const contractNames: Record<Contract, string> = {
  unrestricted: 'Unrestricted',
  dividend: 'Shareholders’ Dividend',
  commission: 'Rebuilding Commission',
}

// Score targets after paying the last office bill. A winter preview can use the
// same calculations without signing, expiring a policy or making a draw.
export function shortfalls(city: Pick<State, 'cash' | 'dead'>) {
  return {
    unrestricted: 0,
    dividend: Math.max(0, targets.dividend - city.cash),
    commission: Math.max(0, targets.commission - standing(city)),
  }
}

export function campaignPassed(s: State) {
  return (
    s.mode === 'campaign' &&
    Boolean(s.result) &&
    s.round === lastRound(s) &&
    s.cash >= 0 &&
    s.insured.length >= inspection(s)
  )
}

export function distinction(s: State) {
  return campaignPassed(s) && occupied(s) >= civicTarget
}

export function constructionCost(s: State) {
  return s.winters.filter((w) => w.after < s.round).reduce((total, w) => total + w.cost, 0)
}
