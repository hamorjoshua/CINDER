import {
  campaignPassed,
  civicTarget,
  constructionCost,
  contractNames,
  distinction,
  occupied,
  publicCount,
  shortfalls,
  standing,
  targets,
  winterPreview,
  year,
  type Contract,
  type State,
} from '../engine/index.ts'
import { campaignAccounts } from '../engine/history.ts'
import { btn, money, row, stat } from './controls.ts'
import { scene, vignette } from './illustrations.ts'

const terms: Record<Contract, string> = {
  unrestricted: 'Pass the annual inspections and stay solvent.',
  dividend: `Finish with at least ${money(targets.dividend)} after all bills.`,
  commission: `Keep at least ${targets.commission} buildings standing, insured or uninsured.`,
}

const gapText = (id: Contract, n: number) =>
  n === 0
    ? 'Target reached'
    : id === 'dividend'
      ? money(n) + ' to go'
      : n + (n === 1 ? ' building' : ' buildings') + ' to go'

const editable = (s: State) => s.phase === 'winter' && s.round === 8 && !s.result
export function contractChoices(s: State) {
  const choices = (Object.keys(contractNames) as Contract[]).map((id) =>
    btn(
      'contract:' + id,
      vignette(id === 'unrestricted' ? 'annual' : id) +
        `<span><b>${contractNames[id]}</b><small>${terms[id]}</small></span>`,
      'contract-option',
      false,
      `aria-pressed="${id === s.contract}"`,
    ),
  )
  return `<div class="contract-options" role="group" aria-label="Campaign contract">${choices.join('')}</div>`
}

// Only one city total carries a target on the compact board. Public works can
// earn the civic distinction, but can never fill a gap in the Commission.
export function cityStats(s: Pick<State, 'dead' | 'works'>, contract: Contract) {
  const commissioned = contract === 'commission'
  return (
    stat('Buildings', standing(s) + (commissioned ? ' / ' + targets.commission : '')) +
    stat('Plots in use', occupied(s) + (commissioned ? '' : ' / ' + civicTarget))
  )
}

export function contractStrip(s: State) {
  const { contract: id } = s
  const winter = s.phase === 'winter'
  if (s.mode !== 'campaign' || (!winter && id === 'unrestricted')) return ''
  const preview = winter ? winterPreview(s) : undefined
  const view = preview || s
  const spent = constructionCost(s) + (preview?.cost || 0)
  const title = contractNames[id]
  const detail =
    id === 'dividend'
      ? `${money(view.cash)} of ${money(targets.dividend)} · ${money(spent)} reconstruction`
      : id === 'commission'
        ? `${standing(view)} of ${targets.commission} buildings · ${occupied(view)} plots in use`
        : editable(s)
          ? 'Choose a goal before signing'
          : 'Annual inspections only'
  const badge =
    id === 'unrestricted' ? (editable(s) ? 'Choose' : 'Terms') : gapText(id, shortfalls(view)[id])
  return btn(
    '?terms',
    vignette(id === 'unrestricted' ? 'annual' : id) +
      `<span><b>${title}</b><small>${detail}</small></span><strong>${badge} ›</strong>`,
    'contract-strip',
  )
}

export function position(s: State, inspectionTarget?: number) {
  const preview = s.phase === 'winter' ? winterPreview(s) : undefined
  const v = preview || s
  const gap = shortfalls(v)
  const closed = s.result && s.round === s.history.at(-1)?.round
  const status = (id: Exclude<Contract, 'unrestricted'>) => {
    if (!closed) return gapText(id, gap[id])
    if (!campaignPassed(s)) return 'Ineligible'
    if (!gap[id]) return 'Met'
    return (id === 'dividend' ? money(gap[id]) : gap[id]) + ' short'
  }
  return `<div class="position">
    ${row(inspectionTarget ? 'Opening cash' : preview ? 'Cash after signing' : 'Cash balance', money(v.cash))}
    ${row('Reconstruction to date', money(constructionCost(s) + (preview?.cost || 0)))}
    ${row('Dividend · ' + money(targets.dividend), status('dividend'))}
    ${row('Commission · ' + targets.commission + ' buildings', status('commission'))}
    ${inspectionTarget ? row('Policies · Target', v.insured.length + ' / ' + inspectionTarget) : row('Active policies', v.insured.length)}
    ${row('Occupied plots', standing(v) + ' buildings + ' + publicCount(v) + ' public = ' + occupied(v))}
    </div>`
}

export function contractReport(s: State) {
  const select = editable(s)
  const art = s.contract === 'unrestricted' ? 'annual' : s.contract
  return (
    (select
      ? '<h3>Choose your contract</h3>'
      : `<div class="plate-title">${vignette(art)}<h3>${contractNames[s.contract]}</h3></div>`) +
    '<p>Hold at least 10, 11 and 12 live policies at the three annual inspections. Pay every claim and office bill. A contract adds a target at the close of year 3.</p>' +
    (select ? contractChoices(s) : `<p class="note">${terms[s.contract]}</p>`) +
    (select ? '<p>Change your selection until you sign winter 1.</p>' : '') +
    `<h3>${s.phase === 'winter' ? 'If you sign this plan' : 'Year ' + year(s.round)}</h3>` +
    position(s) +
    `<p class="note">Each standing building counts once for the Commission. A public square or cistern counts only toward the civic distinction for ${civicTarget} occupied plots. The distinction also requires solvency and every inspection.</p>`
  )
}

// The statement and the printed neighborhood settle the same accounts.
export function closingFacts(s: State) {
  const passed = campaignPassed(s)
  const result = passed
    ? s.contract === 'unrestricted'
      ? 'All inspections passed'
      : s.won
        ? 'Contract fulfilled'
        : 'Contract missed'
    : s.cash < 0
      ? 'Company insolvent'
      : 'Inspection failed'
  const signed = s.winters.length ? contractNames[s.contract] : 'Before the first signing'
  const { years, total, receipts } = campaignAccounts(s)
  const amount = (
    field:
      | 'premiums'
      | 'rebuilt'
      | 'claims'
      | 'water'
      | 'construction'
      | 'renewals'
      | 'fees'
      | 'purchases'
      | 'overhead',
    expense = false,
  ) => money((expense ? -1 : 1) * total(field))
  return { result, signed, years, receipts, amount, passed }
}

// A prosperous office and a city with empty streets can coexist. Use a scene
// for each outcome only when supported by the player's actual closing figures.
export function closingReport(s: State) {
  const { passed, signed, years, receipts, amount, result } = closingFacts(s)
  const gap = shortfalls(s)
  const office =
    s.cash < 0 ? scene('insolvent') : passed && !gap.dividend ? scene('prosperous') : ''
  const city =
    occupied(s) < civicTarget
      ? scene('neglected')
      : passed && !gap.commission && s.winters.some((w) => w.cost)
        ? scene('rebuilt')
        : ''
  const sparks = receipts.gap_stops + receipts.public_stops + receipts.fresh_stops
  const links = years.map((_, i) => btn('?statement:' + (i + 1), 'Year ' + (i + 1), '')).join('')
  return `<div class="plate-title">${vignette(s.contract === 'unrestricted' ? 'annual' : s.contract)}
    <div><small>${signed}</small><h3>${result}</h3></div></div>
    ${office}
    ${row('Required inspections', passed ? 'All three passed' : s.winters.length + ' of 3 passed')}
    ${position(s)}
    ${row('Civic distinction', distinction(s) ? 'Awarded' : 'Not awarded')}
    ${city}
    <p class="note">${passed ? 'Only the signed terms decide victory. The civic distinction counts buildings and public sites. You can earn it even if you miss a contract target.' : 'Both contracts and the civic distinction require three successful inspections and payment of every bill.'}</p>
    <h3>Company accounts</h3>
    ${row('Opening balance', money(years[0]!.opening))}
    ${row('Premiums', amount('premiums'))}
    ${row('Included from rebuilt sites', amount('rebuilt'))}
    ${row('Renewals', amount('renewals'))}
    ${row('Policy fees', amount('fees', true))}
    ${row('Claims', amount('claims', true))}
    ${row('Emergency water', amount('water', true))}
    ${row('Equipment', amount('purchases', true))}
    ${row('Office expenses', amount('overhead', true))}
    ${row('Reconstruction', amount('construction', true))}
    ${row('Closing balance', money(s.cash))}
    <div class="actions statements" role="group" aria-label="Annual statements">${links}</div>
    <h3>Public protection</h3>
    ${row('Sparks stopped by firebreaks', sparks)}
    ${row('At lots left vacant in winter', receipts.gap_stops)}
    ${row('At squares and cisterns', receipts.public_stops)}
    ${row('At ruins from the same year', receipts.fresh_stops)}
    ${row('Water supplied by public cisterns', receipts.cistern_water)}
    <p class="note">A firebreak can stop more than one spark. Cistern water counts only when it reduced the heat left after resistance.</p>
    ${btn('?folio', 'See the city record', 'go full')}`
}
