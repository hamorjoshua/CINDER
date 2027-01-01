import {
  adjacent,
  card,
  claim,
  compareProjects,
  contractNames,
  civicTarget,
  targets,
  shortfalls,
  standing,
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
  type Use,
} from '../engine/index.ts'
import { btn, go, head, money, row, sign } from './controls.ts'
import { reachLink } from './reach.ts'
import { winterCity } from '../engine/decisions.ts'
import { annualAccounts, lossAt, propertyAccount } from '../engine/history.ts'
import {
  detail,
  designs,
  finished,
  proposal,
  vacantLand,
  vacancy,
  vignette,
} from './illustrations.ts'
import { contractStrip, contractChoices, position } from './contracts.ts'

const join = (values: string[]) => values.join(' · ') || 'None'
const addresses = (p: string, dead: string[]) =>
  plots.filter((q) => adjacent(p, q) && !dead.includes(q))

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

function projectPrint(s: State, id: Use) {
  return detail(id === 'vacant' ? vacancy(s, s.focus) : finished(s.focus, id, year(s.round)))
}

const shortName = (id: Use) =>
  ({
    timber: 'Timber',
    brick: 'Brick',
    warehouse: 'Warehouse',
    vacant: 'Vacant',
    cistern: 'Cistern',
    square: 'Square',
  })[id]

function buildOptions(s: State) {
  const current = s.plans[s.focus] || 'vacant'
  const available = s.cash - planCost(s.plans) + (current === 'vacant' ? 0 : projects[current].cost)
  const choices: Use[] = ['vacant', 'warehouse', 'cistern', 'square', 'timber', 'brick']
  const options = choices.map((id) => {
    const cost = id === 'vacant' ? 0 : projects[id].cost
    return btn(
      'build:' + id,
      projectPrint(s, id) +
        `<span>${shortName(id)}<small>${cost ? money(cost) : 'Free'}</small></span>`,
      'project',
      available < cost,
      `aria-pressed="${current === id}" aria-label="${projectLabel(id)}, ${money(cost)}. ${description(id)}" title="${description(id)}"`,
    )
  })
  return `<div class="projects" role="group" aria-label="Choose a use for ${s.focus}">${options.join('')}</div>`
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
    if (added.length) {
      const chain = [p]
      for (const hit of example.paths)
        if (hit.from === chain.at(-1) && added.includes(hit.to)) chain.push(hit.to)
      notes.push(
        chain.length === added.length + 1
          ? 'Fire spreads ' + chain.join(' → ') + '.'
          : 'Additional losses · ' + added.join(', ') + '.',
      )
    }
    if (spared.length)
      notes.push((!id ? 'The gap protects ' : 'The plan protects ') + spared.join(', ') + '.')
    if (!notes.length)
      notes.push(
        (id ? 'This building' : 'A timber cottage here') + ' burns. No extra neighbors are lost.',
      )
    const comparison = !id ? 'a timber cottage' : 'a vacant lot'
    risk = `R${numberInYear(round)} ${forecast(s, round)[0]} vs ${comparison} · ${notes.join(' ')}`
  }
  const use = id || 'vacant'
  const benefit =
    use === 'cistern' && nearby.length
      ? 'One free water at ' + join(nearby) + ' each wave.'
      : description(use)
  const prior = s.alternatives[p] || (id ? 'vacant' : 'timber')
  const comparison = btn('?compare', `Compare ${shortName(prior)} &amp; ${shortName(use)}`, 'link')
  return `<div class="brief impact">${caption}<p>${benefit}</p><p>${risk}</p></div>
    <div class="impact-links">${comparison}${recordedLink(s)}</div>`
}

function recordedLink(s: State) {
  if (s.focus === 'D5' && s.round === 8 && s.rng.seed === 16)
    return btn('?continuations', 'With crews', 'link')
  return ''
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
    btn('?compare', 'Compare last two choices', 'link') +
    recordedLink(s) +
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
  const gap = shortfalls(view)
  const progress =
    s.contract === 'dividend'
      ? 'Dividend · ' + (gap.dividend ? money(gap.dividend) + ' to go' : 'On target')
      : s.contract === 'commission'
        ? 'Commission · ' + standing(view) + ' / ' + targets.commission
        : view.insured.length + ' policies · ' + standing(view) + ' buildings'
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
    `<div class="plate-title">${vignette('winter')}${head(title, 'Rebuild the city')}</div>` +
    contractStrip(s) +
    (s.rng.seed === 16 && s.round === 8 && available.includes('D5')
      ? btn(
          'plot:D5',
          `<span class="case-prints">${detail(vacancy(s, 'D5'))}${detail(finished('D5', 'warehouse', 1))}${detail(finished('D5', 'cistern', 1))}</span><span>D5 · The north wind<small>Try a gap, a warehouse or a cistern.</small></span><b>›</b>`,
          'd5-tour',
        )
      : '') +
    `<p>${copy}</p>` +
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
  const controls = `<div class="line winter-title"><h2>${s.focus} · Plan a lot</h2>${btn('?impact', 'All eight fires', 'link')}${btn('plot:' + s.focus, 'All lots', 'link')}</div>`
  return (
    '<div class="order-scroll">' +
    (editing
      ? '<div class="winter-editor">' +
        controls +
        impact(s) +
        buildOptions(s) +
        '</div>' +
        contractStrip(s)
      : setup) +
    `<div class="line winter-links">${btn('?winter', 'How rebuilding works', 'link')}${btn('?annual', 'Year ' + year(s.round) + ' accounts', 'link')}</div>
    </div><div class="actions settle winter-total">${btn('?plans', `<b>${planned} planned · ${money(view.cost)}</b><span>${progress}</span>`, 'link budget')}
    ${go('!sign', `${money(view.cash)} left · Sign →`)}</div>`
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
  const select = confirm && n === 2
  const deficit = shortfalls(v).commission
  const warning =
    s.contract === 'commission' && n === 3 && deficit
      ? `<p class="note bad">Last winter. Rebuild ${deficit} more private ${deficit === 1 ? 'building' : 'buildings'} to make ${targets.commission} possible. A public site cannot be converted later.</p>`
      : ''
  const terms = select
    ? `<h3>Choose your contract</h3><p>All three require solvency and 10, 11 and 12 policies at inspection. The extra target is due at the end of year 3.</p>${contractChoices(s)}`
    : `<div class="plate-title">${vignette('winter')}<div><small>Winter ${n - 1}</small><h3>${contractNames[s.contract]}</h3></div></div>`
  return (
    terms +
    `<p>${seasonTitle(s, next)} opens with ${winds[forecast(s, next)[0]]} wind toward the ${forecast(s, next)[0].toLowerCase()}. Each private project adds one policy.</p>` +
    row('Expiring', join(v.expired)) +
    worksList({ after: s.round, projects: s.plans, ...v }) +
    position(s, target) +
    warning +
    reachLink(s, true) +
    shortfall +
    budget +
    (confirm
      ? `<p class="note">Signing commits this winter${select ? ' and fixes your contract' : ''}. Empty lots stay open as firebreaks.</p><div class="actions">${btn('!close', 'Revise')}${go('!begin', 'Start year ' + n)}</div>`
      : '')
  )
}

export function annual(s: State, n: number) {
  const a = annualAccounts(s, n)
  return (
    `<div class="plate-title">${vignette('annual')}<div><small>Annual statement</small><h3>Year ${n} · ${seasonTitle(s, (n - 1) * 8 + 1)}</h3></div></div>` +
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

// The same plates, prices and cover as the editor. Keep the guide available
// even for projects the player cannot afford to select.
function buildingGuide(s?: State) {
  const p = s && lots(s).includes(s.focus) ? s.focus : ''
  const options = (Object.keys(projects) as Project[]).map((id) => {
    const target = p && s ? finished(p, id, year(s.round)) : null
    const views = designs(id).map((art) =>
      target?.index === art.index
        ? `<span class="selected-design">${detail(art)}<b>${p}</b></span>`
        : detail(art),
    )
    return `<section>
     <div class="line"><h3>${projects[id].name}</h3><b>${money(projects[id].cost)}</b></div>
     <div class="designs">${detail(proposal(id))}<span aria-hidden="true">→</span>${views.join('')}</div>
     <p>${description(id)}</p>
   </section>`
  })
  return `<details class="building-guide">
   <summary>Illustrated building guide</summary>
   <p>Each row shows the work in progress and three possible finished designs. All three follow the same rules.</p>
   ${p ? `<p class="note">Look for <b>${p}</b> to see which design you would build on this lot this winter.</p>` : ''}
   ${options.join('')}
   <section><div class="line"><h3>Vacant lot</h3><b>Free</b></div>
    <div class="open-land">${vacantLand.map(detail).join('')}</div>
    <p>Grass and ivy can cover the ruins in a later winter. Every gap stops fire and stays available for construction.</p>
   </section>
 </details>`
}

export const winterRules = (
  s?: State,
) => `${buildingGuide(s)}<p>Carry your cash, buildings, crews, equipment, draw pile and discard into the next year. The three oldest live contracts expire. Remove their cards. You can write fresh policies on eligible buildings.</p>
  <p>Private projects include insurance. Their cards enter the discard pile in map order. No premium is paid until the card is drawn.</p>
  <p>Public works are permanent firebreaks. A public square permits sales next door. A built cistern automatically supplies one water to each orthogonal neighbor every wave, even across Grand Avenue. It works alongside the portable cistern card.</p>
  <p>Compare each project with the lot empty. Select an empty lot to see what a timber cottage would change. The map shows a round where this plan changes the most losses. Each example starts from the proposed map without earlier losses or crew response.</p>
  <p>A plus marks a vacant lot. Scaffolds and a folded plan mark a project. The shield shows insurance after signing. Compare your last two uses at the same address with every other project held fixed.</p>
  <h3>Choose a contract</h3><p>Choose before signing winter 1. Keep 12 policies and stay solvent to pass the unrestricted campaign. The Shareholders’ Dividend also requires ${money(targets.dividend)} cash after expenses. The Rebuilding Commission also requires ${targets.commission} standing buildings, insured or uninsured.</p>
  <p>Earn the civic distinction by passing all inspections with ${civicTarget} occupied plots at closing. Buildings, public squares and cisterns count toward this distinction. Only buildings count toward the Commission.</p>`

function projectSummary(
  s: State,
  id: Use,
  previous: boolean,
  plan: ReturnType<typeof winterPreview>,
) {
  const cost = id === 'vacant' ? 0 : projects[id].cost
  return `<section>
    <small>${previous ? (s.alternatives[s.focus] ? 'Previous' : 'Reference') : 'Proposed'}</small>
    ${projectPrint(s, id)}
    <h3>${projectLabel(id)}</h3>
    <b>${money(cost)} to build</b>
    <p>${description(id)}</p>
    <p class="plan-funds ${plan.cash < 0 ? 'bad' : ''}">${plan.cash < 0 ? money(-plan.cash) + ' over budget' : money(plan.cash) + ' cash left'}
    <br>${plan.insured.length} policies<br>${standing(plan)} buildings<br>${occupied(plan)} occupied plots</p>
  </section>`
}

export function projectComparison(s: State) {
  const { current, prior, left, right, examples, example } = compareProjects(s, s.focus)
  type Fire = (typeof examples)[number]['after']
  const fire = (here: Fire, other: Fire) => {
    const labels = here.fallen.map((p) => (other.fallen.includes(p) ? p : `<strong>${p}</strong>`))
    return `<td>${labels.join(' ') || 'None'}<span>${money(here.claims)}</span></td>`
  }
  const rows = examples.map(({ round, before, after, direct }) => {
    const [wind] = forecast(s, round)
    const same =
      before.claims === after.claims &&
      before.fallen.length === after.fallen.length &&
      before.fallen.every((p) => after.fallen.includes(p))
    return `<tr class="${same ? '' : 'different'}"><th scope="row">R${numberInYear(round)} <span aria-label="${wind}">${winds[wind]}</span>${direct ? ' *' : ''}</th>${fire(before, after)}${fire(after, before)}</tr>`
  })
  const highlight =
    example && (example.added.length || example.spared.length)
      ? `<p class="note"><b>R${numberInYear(example.round)} · ${forecast(s, example.round)[0]}</b> · ${shortName(current)} versus ${shortName(prior).toLowerCase()} at ${s.focus}.
     ${example.spared.length ? 'Without crews, the new plan protects ' + example.spared.join(', ') + '.' : ''}
     ${example.added.length ? 'Without crews, fire also reaches ' + example.added.join(', ') + '.' : ''}</p>`
      : ''
  return `<p>Only ${s.focus} changes. Both plans include every other project you’ve selected.</p>
    <div class="side-by-side">${projectSummary(s, prior, true, left)}${projectSummary(s, current, false, right)}</div>
    <h3>Without crews · Year ${year(s.round) + 1}</h3>${highlight}
    <p>Each fire starts on a fresh copy of the proposed city. Read across for buildings lost and claims on opening policies. <strong>Bold addresses</strong> fall on only one plan. A star marks a spark at ${s.focus}.</p>
    <table class="fires"><thead><tr><th>Fire</th><th>${shortName(prior)}</th><th>${shortName(current)}</th></tr></thead><tbody>${rows.join('')}</tbody></table>
    <p class="note">Don’t add these bills. In play, losses carry forward. Your sales, draws, surveys and water can change every fire.</p>
    ${recordedLink(s)}
    ${s.alternatives[s.focus] ? '' : '<p>Choose another use to compare your last two choices.</p>'}`
}

export function continuations(s: State) {
  const uses: Use[] = ['vacant', 'warehouse', 'cistern', 'timber', 'brick', 'square']
  const active = s.winters[0]?.projects.D5 || s.plans.D5
  const paths = uses.map((use) => {
    const city = winterCity(use)
    const premiums = city.history
      .slice(8, 16)
      .reduce((n, r) => n + propertyAccount(city, r, 'D5').premium, 0)
    return `<tr class="${use === (active || 'vacant') ? 'different' : ''}">
      <td>${btn('!played:' + use, shortName(use), 'link')}</td>
      <td>${money(premiums)}</td><td>${money(city.cash)}</td><td>${standing(city)}</td><td>${occupied(city)}</td></tr>`
  })
  return `<h3>What happened with crews</h3>
    <p>Six unrestricted runs from the recorded first year. Only D5 changes in winter 1. All other lots stay vacant, regardless of your current plan.</p>
    <p>Fires play in order. The same planner adapts to each city. All six pass with 13 policies.</p>
    <table class="fires played"><thead><tr><th>D5</th><th>Year 2<br>income</th><th>Final<br>cash</th><th>Buildings</th><th>In use</th></tr></thead>
    <tbody>${paths.join('')}</tbody></table>
    <p>Income is D5’s premium income in year 2. The other columns show year 3 at closing. Choose a row to see the north wind in year 2, round 2.</p>
    <div class="note"><b>Where should the last water go?</b>
    <p>The second brigade covers half of D5’s need. C1 has one £2 water order. Buy the last unit for D5 or hold it for the next wave.</p>
    ${btn('!water-call', 'Take over this dispatch', 'go full')}
    <details class="recorded-order"><summary>See the recorded response</summary>
    <p>The company spent £2 at D5. The warehouse survived and the fire stopped before D4. Waiting to use that water at D4 triggers a £12 claim at D5 and leaves the company £3 short at the office.</p></details></div>
    <p>Opening a record or taking over replaces only the D5 replay save. Your unsigned plan stays in its own save.</p>`
}
