import {
  adjacent,
  card,
  claim,
  lotOutlook,
  forecast,
  inspection,
  lots,
  numberInYear,
  occupied,
  planCost,
  plots,
  price,
  projects,
  publicSite,
  rate,
  roundLabel,
  seasonTitle,
  winds,
  winterPreview,
  year,
  yearSchedule,
  type Project,
  type State,
  type Winter,
} from '../engine/index.ts'
import { btn, go, head, money, row, sign } from './controls.ts'
import { reachLink } from './reach.ts'
import { annualAccounts, lossAt } from '../engine/history.ts'

const join = (values: string[]) => values.join(' · ') || 'None'
const addresses = (p: string, dead: string[]) =>
  plots.filter((q) => adjacent(p, q) && !dead.includes(q))
export const tile = (id: string) => `<span class="tile ${id}" aria-hidden="true"></span>`

export function projectLabel(id: Project | 'vacant') {
  if (id === 'vacant') return 'Vacant lot'
  return projects[id].name
}

function description(id: Project | 'vacant') {
  switch (id) {
    case 'vacant':
      return 'Stop fire here. Keep the lot available.'
    case 'square':
      return 'Permanent break. Sell policies next door.'
    case 'cistern':
      return 'Permanent break. +1 water next door every wave.'
    default: {
      const type = projects[id].kind
      return `£${rate[type]} premium · £${claim[type]} claim · ${id === 'brick' ? '1 resistance' : 'No resistance'}`
    }
  }
}

function buildOptions(s: State) {
  const current = s.plans[s.focus] || 'vacant'
  const available = s.cash - planCost(s.plans) + (current === 'vacant' ? 0 : projects[current].cost)
  const choices = [...Object.keys(projects), 'vacant'] as (Project | 'vacant')[]
  const options = choices.map((id) => {
    const cost = id === 'vacant' ? 0 : projects[id].cost
    return btn(
      'build:' + id,
      tile(id) +
        `<span>${projectLabel(id)}<small>${description(id)}</small></span><b>${cost ? money(cost) : 'Free'}</b>`,
      'project',
      available < cost,
      `aria-pressed="${current === id}"`,
    )
  })
  return `<div class="projects">${options.join('')}</div>`
}

function impact(s: State) {
  const p = s.focus
  const { sparks, example } = lotOutlook(s, p)
  const id = s.plans[p]
  const direct = sparks.length
    ? 'Sparks in ' + sparks.map((n) => 'R' + numberInYear(n)).join(' & ')
    : 'No direct sparks'
  const caption = `<div class="line"><b>${p} · ${projectLabel(id || 'vacant')}</b><strong>${direct}</strong></div>`
  let risk =
    'This gap stops fire. On this plan, a timber cottage would survive all eight fires tested separately.'
  const view = winterPreview(s)
  const nearby = addresses(p, view.dead)
  if (id === 'square') {
    const eligible = nearby.filter((q) => !view.insured.includes(q))
    risk = eligible.length
      ? 'The square allows sales at ' + eligible.join(', ') + '. No premium here.'
      : 'Permanent firebreak. No uninsured neighbors at present.'
  }
  if (id === 'cistern')
    risk = nearby.length
      ? 'Free water reaches ' + join(nearby) + '. No policy here.'
      : 'No buildings next door to receive water on this plan.'
  if (id && projects[id].kind)
    risk = 'This building survives all eight fires tested separately without crews.'
  if (example) {
    const { round, added, spared } = example
    const notes = []
    if (added.length) notes.push('Additional losses · ' + added.join(', ') + '.')
    if (spared.length)
      notes.push((!id ? 'The gap protects ' : 'The plan protects ') + spared.join(', ') + '.')
    if (!notes.length)
      notes.push(
        (id ? 'This building' : 'A timber cottage here') + ' burns. No extra neighbors are lost.',
      )
    const comparison = !id ? 'a timber cottage' : 'a vacant lot'
    risk = `R${numberInYear(round)} vs ${comparison} · ${notes.join(' ')}`
  }
  return `<div class="brief impact">${caption}<p>${risk}</p></div>`
}

export function impactReport(s: State) {
  const p = s.focus
  const project = s.plans[p]
  const { examples } = lotOutlook(s, p)
  const base = project ? 'an empty lot' : 'a timber cottage'
  const title = p + ' · ' + projectLabel(project || 'vacant')
  const rows = examples.map(({ round, added, spared, falls, direct }) => {
    const [wind] = forecast(s, round)
    const notes = []
    if (spared.length) notes.push('Protected · ' + spared.join(', '))
    if (added.length) notes.push('Exposed · ' + added.join(', '))
    if (falls) notes.push(p + ' burns')
    return row(
      'R' + numberInYear(round) + ' ' + winds[wind] + (direct ? ' · Spark' : ''),
      notes.join(' / ') || 'No extra losses',
    )
  })
  return (
    `<h3>${title}</h3><p>Compare this plan with ${base} at ${p}. Each fire starts on the same proposed map with no crews. Only the selected lot changes.</p>` +
    rows.join('') +
    '<p class="note">Protected and exposed addresses are changes in losses elsewhere. A spark marks a scheduled ignition at the selected lot. Crews and earlier losses can change these outcomes.</p>'
  )
}

export function winterPanel(s: State) {
  const nextYear = year(s.round) + 1
  const next = seasonTitle(s, s.round + 1)
  const view = winterPreview(s)
  const available = lots(s)
  const editing = available.includes(s.focus)
  const title = `Winter ${year(s.round)} · Before ${next}`
  const planned = Object.keys(s.plans).length
  const equipment = Object.keys(price)
    .filter((c) => !s.shop.includes(c))
    .map((c) => card[c]!)
  const copy = available.length
    ? 'Choose a vacant lot on the map. Rebuild it, add a public work or keep the firebreak.'
    : 'No vacant lots this winter. Your city and equipment carry over.'
  const sparks = [
    ...new Set(
      yearSchedule(s, s.round + 1)
        .flatMap(([, , sites]) => sites.split(' '))
        .filter((p) => available.includes(p)),
    ),
  ]
  const setup =
    head(title, 'Rebuild the city', copy) +
    `<div class="winter-book">
      ${row('Year ' + year(s.round) + ' closed', `${money(s.cash)} · ${s.insured.length} policies`)}
      ${row('Expiring policies', join(view.expired))}
      ${row('Equipment retained', join(equipment))}
      ${row('Year ' + nextYear + ' target', inspection({ ...s, round: s.round + 1 }) + ' policies')}
    </div>
    ${reachLink(s)}
    <div class="brief"><div class="line"><b>Next year</b><strong>${next}</strong></div>
      <p>${sparks.length ? 'Scheduled sparks on vacant lots · ' + join(sparks) : 'No sparks scheduled on vacant lots.'}</p></div>
    <p>Each private project includes a policy. Its premium card enters the discard pile. Public works stay for the rest of the campaign.</p>`
  const controls = `<div class="line winter-title"><h3>${s.focus} · Plan a lot</h3>${btn('?impact', 'All eight fires', 'link')}${btn('plot:' + s.focus, 'All lots', 'link')}</div>`
  return (
    (editing ? controls + impact(s) + buildOptions(s) : setup) +
    `<div class="line winter-links">${btn('?winter', 'How rebuilding works', 'link')}${btn('?annual', 'Year ' + year(s.round) + ' accounts', 'link')}</div>
    <div class="actions settle winter-total">${btn('?plans', `<b>${planned} planned · ${money(view.cost)}</b><span>${view.insured.length} policies · ${25 - view.dead.length} standing</span>`, 'link budget')}
    ${go('!sign', `Year ${nextYear} · ${money(view.cash)} →`)}</div>`
  )
}

export function worksList(w: Winter) {
  return (
    Object.entries(w.projects)
      .map(([p, id]) => row(p + ' · ' + projectLabel(id), money(-projects[id].cost)))
      .join('') || row('No construction', '£0')
  )
}

export function plans(s: State, confirm: boolean) {
  const v = winterPreview(s)
  const next = s.round + 1
  const n = year(next)
  const target = inspection({ ...s, round: next })
  const missing = target - (25 - v.dead.length)
  const shortfall =
    missing > 0
      ? `<p class="note bad">Even with every building insured, this plan falls ${missing} short of the year ${n} inspection. Rebuild at least ${missing} more private ${missing === 1 ? 'property' : 'properties'} to reach ${target} policies.</p>`
      : ''
  const budget =
    v.cash < 3
      ? '<p class="note bad">Little cash remains for sales and emergencies. You can revise the plan before signing.</p>'
      : ''
  return (
    `<p>${seasonTitle(s, next)} opens with ${winds[forecast(s, next)[0]]} wind toward the ${forecast(s, next)[0].toLowerCase()}. Each private project adds one policy.</p>` +
    row('Expiring', join(v.expired)) +
    worksList({ after: s.round, projects: s.plans, ...v }) +
    row('Opening cash', money(v.cash)) +
    row('Policies · Target', `${v.insured.length} / ${target}`) +
    row('Buildings · Occupied plots', `${25 - v.dead.length} · ${occupied({ ...s, ...v })}`) +
    reachLink(s, true) +
    shortfall +
    budget +
    (confirm
      ? `<p class="note">Signing commits this winter. Empty lots stay open as firebreaks.</p><div class="actions">${btn('!close', 'Revise')}${go('!begin', 'Start year ' + n)}</div>`
      : '')
  )
}

export function annual(s: State, n: number) {
  const a = annualAccounts(s, n)
  return (
    `<h3>Year ${n} · ${seasonTitle(s, (n - 1) * 8 + 1)}</h3>` +
    row('Brought forward', money(a.opening)) +
    (n > 1 ? row('Construction', money(-a.construction)) : '') +
    row('Premiums', money(a.premiums)) +
    (n > 1 ? `<p class="earned">Includes ${money(a.rebuilt)} from rebuilt properties</p>` : '') +
    row('Renewals', money(a.renewals)) +
    row('Overhead', money(-a.overhead)) +
    row('Sales fees', money(-a.fees)) +
    row('Claims', money(-a.claims)) +
    row('Emergency water', money(-a.water)) +
    row('Equipment', money(-a.purchases)) +
    row('Change in cash', sign(a.closing - a.opening)) +
    row('Balance', money(a.closing)) +
    row('Buildings lost', a.lost)
  )
}

export function siteDetails(s: State, p: string) {
  const project = s.works[p]
  const prior = lossAt(s, p)
  const loss = prior
    ? `${prior.demolished ? 'Cleared' : 'Burned'} · ${roundLabel(s, prior.round)}.`
    : ''
  if (publicSite(p, s.works))
    return `<div class="note"><b>${p} · ${projectLabel(project!)}</b><p>${description(project!)} No policy income. ${loss}</p></div>`
  return ''
}

export const winterRules =
  () => `<p>Carry your cash, buildings, crews, equipment, draw pile and discard into the next year. The three oldest live contracts expire. Remove their cards. You can write fresh policies on eligible buildings.</p>
  <p>Private projects include insurance. Their cards enter the discard pile in map order. No premium is paid until the card is drawn.</p>
  <p>Public works are permanent firebreaks. A public square permits sales next door. A built cistern automatically supplies one water to each orthogonal neighbor every wave, even across Grand Avenue. It works alongside the portable cistern card.</p>
  <p>Compare each project with the lot empty. Select an empty lot to see what a timber cottage would change. The map shows a round where this plan changes the most losses. Each example starts from the proposed map without earlier losses or crew response.</p>
  <h3>Year three</h3><p>Keep 12 policies to pass. Earn a civic distinction as well by finishing with 16 occupied plots. Buildings, public squares and cisterns count.</p>`
