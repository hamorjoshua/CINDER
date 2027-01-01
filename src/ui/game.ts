import { mount } from './session.ts'
import { head, btn, go, row, money, stat } from './controls.ts'
import { board, gear } from './art.ts'
import { folio, district } from './folio.ts'
import { ending, plotHistory } from './record.ts'
import {
  winterPanel,
  annual,
  siteDetails,
  plans,
  winterRules,
  impactReport,
  projectComparison,
  continuations,
} from './campaign.ts'
import './art.css'
import './campaign.css'
import './commission.css'
import './folio.css'
import { cityStats, contractStrip, contractReport, closingReport, position } from './contracts.ts'
import {
  initial,
  step,
  card,
  price,
  effect,
  forecast,
  yearSchedule,
  year,
  numberInYear,
  seasonTitle,
  roundLabel,
  inspectionDue,
  saleLimit,
  occupied,
  kindAt,
  supply,
  confidenceRules,
  confidenceChange,
  winterPreview,
  civicTarget,
  targets,
  lastRound,
  projects,
  inspection,
  map,
  kind,
  rate,
  claim,
  resistance,
  routes,
  outlook,
  officeBalance,
  saleable,
  winds,
  type State,
} from '../engine/index.ts'
import { lossAt } from '../engine/history.ts'
import { forecastPanel, calendarButtons } from './forecast.ts'
import { reachLink, reachPanel, reachWarning } from './reach.ts'
import { reserveMeter, confidenceMeter, experimentLedger } from './experiments.ts'

const rules = `<h3>Three-year campaign</h3><p>Play Crosswinds, Original and High Summer. After eight incidents each year, hold 10, then 11, then 12 policies. You must pay claims and expenses throughout.</p>${winterRules()}
<h3>One season</h3><p>Hold 6, 8, 10 and 12 live policies after incidents 2, 4, 6 and 8. The optional city charter also needs 16 buildings standing at the end.</p>
<h3>Read the city</h3><p>All years use the same 25 plots. Check Forecast for all eight fires. Shields mark policies, dots mark possible sales and flames mark threats. Amber arrows point to the next threats if you commit now. During sales they assume no response. “Next” gives the water needed. A green “Safe” means your orders prevented a threat. A blue stop marks heat blocked by a firebreak.</p>
<h3>Write policies</h3><p>Tap a plot to see its price and risk. Write up to two policies for £1 each, beside buildings already insured at the start of the round. Draw through the third policy, including new sales. Collect their premiums. More sales mean fewer chances to draw crews. Open the inspection target to see policy reach. A gap can stop your sales as well as the fire.</p>
<h3>Fight the fire</h3><p>Each spark brings two heat. Add hits, then subtract one at brick buildings and terraces. Tap a response then a threatened plot. Give it at least its displayed need or it burns. Unused crews carry through the incident. The cistern can act every wave. Emergency water costs £2 per unit, with two per incident or one in Drought. In Seasonal reserve, eight units must last all eight incidents.</p>
<h3>Watch the wind</h3><p>Commit the whole wave at once. A burn sends two heat downwind and one to each side. Grand Avenue between C and D blocks fire except at C3–D3. A saved plot can catch again. Ruins and demolitions block fire for the rest of the season. A barrier marks the round lost, with × for demolition. “Out” marks a spark on a firebreak.</p>
<h3>Pay immediately</h3><p>Lost insured buildings cost their claims even if demolished. Each lost policy also removes its premium card from your deck. Tap the projected cash beside Commit wave to check the bill. Pay before renewals. At the office receive £1 per three policies and pay £6 overhead. Buy one new response to put it on top of the deck.</p>
<h3>Public confidence</h3><p>In this single-season experiment, start at 70 out of 100. Each uninsured building lost, including by demolition, costs 6. Each distinct uninsured building rescued and still standing at the office earns 4. Below 50, only one customer will buy per incident until you recover. Standard inspections still apply.</p>`

const modes = {
  campaign: 'Three-year campaign',
  standard: 'Standard',
  charter: 'City charter · Save 16',
  drought: 'Drought · One emergency unit',
  confidence: 'Public confidence',
  reserve: 'Seasonal reserve · Eight units',
}
const list = (plots: string[]) => plots.join(' · ') || 'None'
const demand = (values: Record<string, number>) =>
  Object.keys(values)
    .sort()
    .map((p) => `${p} (${values[p]})`)
    .join(' · ')
const premium = (s: State, plots: string[]) =>
  plots.reduce((sum, p) => sum + rate[kindAt(p, s.works)]!, 0)

function property(state: State, p: string) {
  if (!p) return ''
  const winter = state.phase === 'winter'
  const s = winter ? { ...state, ...winterPreview(state) } : state
  if (s.works[p] && !projects[s.works[p]!].kind) return siteDetails(s, p)
  const no = winter ? 0 : numberInYear(s.round)
  const upcoming = yearSchedule(s, s.round + Number(winter)).flatMap(([, , sites], i) =>
    i >= no && sites.split(' ').includes(p) ? [i + 1] : [],
  )
  const future = upcoming.length ? `<p>Scheduled spark · Round ${upcoming.join(' and ')}</p>` : ''
  if (s.dead.includes(p)) {
    const loss = lossAt(s, p)
    const when = loss
      ? `${loss.demolished ? 'Cleared' : 'Burned'} in ${roundLabel(s, loss.round)}, wave ${loss.wave}.`
      : ''
    return `<div class="note"><b>${p} · Firebreak</b><p>${when} Blocks all heat and sparks.</p>${future}</div>`
  }
  const type = kindAt(p, s.works),
    label = s.works[p] ? projects[s.works[p]!].name : kind[type],
    aid = supply(p, s.works),
    protection =
      resistance(p, s.works) + ' resistance' + (aid ? ' − ' + aid + ' from cisterns' : ''),
    insured = s.insured.includes(p)
  const location = s.hand.includes(p)
    ? 'in hand'
    : s.pile.includes(p)
      ? 'in draw pile'
      : 'in discard'
  const quoting = s.phase === 'sales' && saleable(s, p)
  const status = insured
    ? 'Insured · ' + location
    : s.sales.includes(p)
      ? 'Selected'
      : quoting
        ? 'Eligible'
        : 'Uninsured'
  const sell = quoting
    ? btn(
        'sell:' + p,
        s.sales.includes(p) ? 'Remove' : 'Insure £1',
        '',
        !s.sales.includes(p) && s.sales.length >= Math.min(s.cash, saleLimit(s)),
      )
    : ''
  const v = outlook(s)
  const previous = s.history.at(-1)?.waves.at(-1)
  const sources = (paths: ReturnType<typeof routes>) =>
    paths
      .filter((r) => r.to === p)
      .map((r) => r.from + ' (' + r.heat + ')')
      .join(' + ')
  const arriving = previous && s.wave > 1 ? sources(routes(previous.burned, forecast(s)[0])) : ''
  const now = v.need[p]
    ? `<p class="danger">${arriving || (s.wave > 1 ? 'Current wave' : 'Spark')} · ${s.heat[p] || 2} heat − ${protection} = ${v.need[p]} water</p>`
    : ''
  const warning = v.nextNeed[p]
    ? `<p class="danger">Next from ${sources(v.paths)} · ${v.next[p]} heat − ${protection} = ${v.nextNeed[p]} water</p>`
    : v.eased.includes(p)
      ? '<p class="good">Your response stops the next threat here.</p>'
      : ''
  return `<div class="property"><h3>${p} · ${label}${p === 'C3' && !s.works[p] ? ' · Cooperage' : ''}</h3><p>${winter && state.insured.includes(p) && !insured ? 'Expires this winter · ' : ''}${status} · Resistance ${resistance(p, s.works)}${aid ? ' · ' + aid + ' free cistern water per wave' : ''}</p>${now}${warning}${future}<div class="line"><b>£${rate[type]} premium · £${claim[type]} ${insured || quoting ? 'claim' : 'if insured'}</b>${sell}</div></div>`
}

function campaignIntro(s: State) {
  const n = year(s.round)
  const last = s.winters.at(-1)
  const detail = last
    ? 'Expired ' +
      last.expired.join(' · ') +
      '. ' +
      Object.keys(last.projects).length +
      ' new projects. ' +
      money(last.cost) +
      ' spent.'
    : 'Carry this city through three fire seasons. In winter, rebuild on the lots you lose.'
  return `<div class="campaign-intro">
    ${calendarButtons(s, n)}
    <p>${detail}</p>
    ${n === 1 ? '<div class="cases-list">' + btn('!sample', 'Try the first winter · Deal 16', 'link') + btn('!cities', 'Compare two cities · Deal 0', 'link') + '</div>' : btn('?winter', 'Reconstruction rules', 'link')}
  </div>`
}

function salesPanel(s: State) {
  const [, cap] = forecast(s)
  const { nextNeed, need } = outlook(s)
  const current = Object.keys(need)
  const campaign = s.mode === 'campaign'
  const capSales = saleLimit(s)
  const here = numberInYear(s.round)
  const exposed = [...current, ...Object.keys(nextNeed)].filter(
    (p) => s.insured.includes(p) || s.sales.includes(p),
  )
  const due = inspection(s)
  const risk = demand(nextNeed)
  const hint = s.focus
    ? ''
    : s.previous?.from === s.round
      ? 'Replay · Keep these sales for the same draw, or change them.'
      : s.cash < 1
        ? 'Each policy costs £1. Draw without sales this round.'
        : 'Tap a dot to insure for £1. Sales shorten the draw.'
  const forecastNote = current.length
    ? risk
      ? 'Next water if left to burn · ' + risk
      : 'The sparks cannot spread further.'
    : 'The city will stop every spark.'
  return (
    head(
      `Incident ${here} · ${cap} waves · ${campaign ? 'Year ' + year(s.round) : s.mode === 'charter' ? 'City charter' : s.mode === 'confidence' ? 'Public confidence' : s.mode === 'reserve' ? 'Seasonal reserve' : s.mode}`,
      'Write policies',
      hint,
    ) +
    (s.focus
      ? property(s, s.focus)
      : `<div class="brief">
        <div class="line"><b>${current.length ? 'Sparks' : 'No live sparks'}</b><strong>${current.join(' · ')}</strong></div>
        <p>${forecastNote}</p>
        ${exposed.length ? `<p class="danger">Insured at risk · ${list(exposed)}</p>` : ''}
      </div>`) +
    reachLink(s) +
    (s.mode === 'confidence' ? confidenceMeter(s) : '') +
    (s.mode === 'reserve' ? reserveMeter(s) : '') +
    row(
      `New policies · ${s.sales.length}/${capSales}`,
      s.sales.length ? list(s.sales) + ' · £' + premium(s, s.sales) + ' premiums' : 'None selected',
    ) +
    `<div class="actions">${btn('?inspect', campaign ? due + ' by year end' : due + ' due · Round ' + (due - 4), 'link')}${go('reveal', 'Draw response')}</div>
    ${campaign ? (here === 1 && !s.focus ? campaignIntro(s) : '') : s.mode === 'drought' ? '' : s.round === 1 ? `<div class="case-link">${btn('!cases', 'Play a decision from a recorded deal', 'link')}</div>` : ''}`
  )
}

function officePanel(s: State) {
  const [wind, cap, sparks] = forecast(s, s.round + 1)
  const remaining = sparks.split(' ').filter((p) => !s.dead.includes(p))
  const record = s.history.at(-1)
  const quiet = record && !record.waves.length ? 'The city stopped every spark. ' : ''
  return (
    head('Office · ' + roundLabel(s), 'Invest in equipment', quiet + s.summary) +
    reachLink(s) +
    (s.mode === 'reserve' ? reserveMeter(s) : '') +
    (s.mode === 'confidence' ? confidenceMeter(s) : '') +
    `<div class="brief"><div class="line"><b>Next · ${winds[wind]} ${wind}</b><strong>${remaining.join(' · ') || 'No live sparks'}</strong></div>
    <p>Up to ${cap} waves. A purchase arrives in the next hand.</p></div>
    <div class="group">${s.shop
      .map((c) =>
        btn(
          'buy:' + c,
          gear(c) +
            '<span>' +
            card[c] +
            ' · £' +
            price[c] +
            '<small>' +
            effect[c] +
            '</small></span>',
          s.buy === c ? 'kit selected' : 'kit',
          s.cash < price[c]!,
          `aria-pressed="${s.buy === c}"`,
        ),
      )
      .join('')}</div>
    <p>${s.shop.length ? 'Buy one card or keep your cash.' : 'All equipment purchased.'}</p>
    <div class="actions">${go('next', `Next incident · £${s.cash - (price[s.buy] || 0)}`)}</div>`
  )
}

function account(s: State) {
  const plan = outlook(s)
  const insured = Object.keys(plan.payouts)
  const policies = s.insured.length - insured.length
  const standing = 25 - s.dead.length - plan.lost.length
  const balance = s.cash - plan.cost
  const office = officeBalance(balance, policies)
  let warning = ''
  if (balance < 0) warning = 'Unpaid claims will end the season.'
  else if (office.balance < 0) warning = 'There is too little cash for the office.'
  else if (inspectionDue(s) && policies < inspection(s))
    warning = `Inspection needs ${inspection(s)} policies.`
  else if (s.mode === 'charter' && standing < 16) warning = 'The charter needs 16 buildings.'
  else if (
    s.mode === 'campaign' &&
    year(s.round) === 3 &&
    s.contract === 'commission' &&
    standing < targets.commission
  )
    warning = `The Commission requires ${targets.commission} buildings. There is no further winter.`
  else if (
    s.mode === 'campaign' &&
    s.round === lastRound(s) &&
    s.contract === 'dividend' &&
    office.balance < targets.dividend
  )
    warning = `Closing now would leave you ${money(targets.dividend - office.balance)} short of the dividend.`
  else warning = reachWarning(s, plan.lost)
  return { plan, insured, policies, standing, balance, office, warning }
}

function costs(s: State) {
  const { plan, insured, policies, standing, balance, office, warning } = account(s)
  const next = demand(plan.nextNeed)
  const bills = insured.map((p) => {
    const discount = plan.cuts.includes(p) ? ' · £2 survey reduction' : ''
    return row(`${p} · ${kind[kindAt(p, s.works)]} claim${discount}`, money(-plan.payouts[p]!))
  })
  const payment =
    row('Cash in hand', money(s.cash)) +
    row('Emergency water · ' + plan.paid + ' × £2', money(-2 * plan.paid)) +
    (bills.join('') || row('Claims', '£0')) +
    row('Cash after this wave', money(balance))
  const outlookNote = next
    ? `<p class="note">Next water · ${next}. Further spending or losses will change these figures.</p>`
    : ''
  const estimate =
    balance < 0
      ? ''
      : `<h3>${next ? 'If there are no further costs' : 'At the office'}</h3>` +
        row(`Renewals · ${policies} policies`, money(office.renew)) +
        row('Overhead', '−£6') +
        row('Closing cash', money(office.balance)) +
        outlookNote
  return (
    payment +
    (warning ? `<p class="note bad">${warning}</p>` : '') +
    estimate +
    `<h3>City and portfolio</h3>` +
    row('Buildings standing', standing) +
    reachLink(s, true) +
    (s.mode === 'campaign'
      ? row('Occupied · Civic goal', occupied(s) - plan.lost.length + ' / ' + civicTarget)
      : '') +
    row('Uninsured losses', list(plan.lost.filter((p) => !s.insured.includes(p)))) +
    row(
      'Premium cards removed',
      insured.map((p) => p + ' (£' + rate[kindAt(p, s.works)] + ')').join(' · ') || 'None',
    )
  )
}

function dispatchHint(s: State, available: boolean) {
  if (s.tool === 'I') {
    const site = s.site || s.placed
    return site
      ? 'Tap a threat at ' + site + ' or on a neighboring plot.'
      : 'Choose a plot for the cistern.'
  }
  if (s.tool) return effect[s.tool] + ' Tap a target.'
  if (s.moves.some((m) => m[0] === 'W' && m.length === 2))
    return 'Tap the water cart again to supply a second threat.'
  if (s.crews.length) return 'Choose a response, then tap a threat on the map.'
  return available
    ? 'Select Emergency, then tap a threat to buy water.'
    : 'No more water available. Check the losses below.'
}

function panel(s: State) {
  if (s.phase === 'winter') return winterPanel(s)
  if (s.phase === 'sales') return salesPanel(s)
  if (s.phase === 'office') return officePanel(s)
  const [, cap] = forecast(s)
  const { plan: proj, insured, policies, standing, balance, office, warning } = account(s)
  const change = s.mode === 'confidence' ? confidenceChange(s, proj) : null
  const remaining = s.water - proj.paid
  const canBuyWater = remaining > 0 && s.cash >= 2 * (proj.paid + 1)
  function response(c: string) {
    const targets = s.moves.filter((m) => m[0] === c).flatMap((m) => m.slice(1))
    const done = c === '$' ? !canBuyWater : targets.length >= (c === 'W' ? 2 : 1)
    const detail =
      c === '$'
        ? (targets.length > 2
            ? money(2 * targets.length) + ' planned'
            : targets.join(' + ') || '£2 each') +
          ' · ' +
          remaining +
          (s.mode === 'reserve' ? ' this season' : ' left')
        : targets.length
          ? targets.join(' · ')
          : c === 'I' && (s.placed || s.site)
            ? 'At ' + (s.placed || s.site)
            : 'Available'
    return btn(
      'tool:' + c,
      gear(c) + '<span>' + card[c] + '<small>' + detail + '</small></span>',
      s.tool === c ? 'kit selected' : 'kit',
      done,
      `aria-pressed="${s.tool === c}"`,
    )
  }
  const changes = proj.eased
    .map((p) => `${p} ${proj.before[p]} → ${proj.nextNeed[p] || 0}`)
    .join(' · ')
  const returning = yearSchedule(s).flatMap(([, , sparks], i) => {
    if (i < numberInYear(s.round)) return []
    const sites = sparks.split(' ').filter((p) => proj.need[p])
    if (!sites.length) return []
    const labels = sites.map((p) => p + (proj.lost.includes(p) ? ' blocked' : ' live'))
    return [`<p>Round ${i + 1} sparks · ${list(labels)}</p>`]
  })
  const summary = btn(
    '?costs',
    `<b>${money(balance)} after wave <i aria-hidden="true">i</i></b><span>${policies} policies · ${standing} standing</span>`,
    'link budget' + (warning ? ' risk' : ''),
    false,
    'title="Show wave costs and renewals"',
  )
  const settled = !Object.keys(proj.nextNeed).length && balance >= 0
  return (
    `<div class="order-scroll">${contractStrip(s)}<div class="dispatch-head">
      ${head(`Wave ${s.wave} of ${cap}`, 'Dispatch crews')}
      ${response('$')}
    </div>
    ${s.mode === 'reserve' ? reserveMeter(s, proj.paid) : ''}
    <p class="hint">${dispatchHint(s, canBuyWater)}</p>
    ${s.crews.length ? `<div class="group two">${s.crews.map(response).join('')}</div>` : ''}
    <div class="line">${btn('?hand', 'View draw', 'link')}${btn('clear', 'Clear assignments', 'link', !s.moves.length && !s.placed)}</div>
    <div class="brief preview">
      <div class="line"><b>Next wave</b><strong>${demand(proj.nextNeed) || (s.wave === cap ? 'Wave limit' : 'No further spread')}</strong></div>
      ${changes ? `<p class="good">Water need reduced · ${changes}</p>` : ''}
      ${returning.join('')}
      ${proj.demo ? `<p>${proj.demo} will become a firebreak without spreading fire.</p>` : ''}
    </div>` +
    row('Insured losses', list(insured)) +
    row('Uninsured losses', list(proj.lost.filter((p) => !s.insured.includes(p)))) +
    (insured.length ? row('Premiums removed from deck', money(premium(s, insured))) : '') +
    row('Claims · Emergency water', `£${proj.claims} · £${proj.paid * 2}`) +
    (settled ? row('After renewals and overhead', money(office.balance)) : '') +
    (change
      ? row(
          settled ? 'Confidence after incident' : 'Confidence so far',
          change.before +
            ' → ' +
            change.after +
            (change.after < confidenceRules.threshold ? ' · Low demand' : ''),
        )
      : '') +
    reachLink(s) +
    (warning ? `<p class="bad projection">${warning}</p>` : '') +
    `</div><div class="actions settle">
      ${summary}
      ${go('commit', balance < 0 ? 'Commit unpaid losses' : 'Commit wave')}
    </div>`
  )
}

mount({
  name: 'Cinder',
  version: 1,
  initial,
  step,
  board,
  panel: (s) => (s.phase === 'sales' || s.phase === 'office' ? contractStrip(s) : '') + panel(s),
  ending,
  rules,
  modes,
  top(s) {
    if (s.phase === 'winter') {
      const v = winterPreview(s)
      return (
        stat('Winter', year(s.round)) +
        stat('Cash left', money(v.cash)) +
        stat('Policies', v.insured.length) +
        cityStats(v, s.contract)
      )
    }
    return (
      stat('Round', numberInYear(s.round) + ' / 8') +
      stat('Cash', money(s.cash)) +
      stat('Policies', s.insured.length + ' / ' + inspection(s)) +
      (s.mode === 'campaign' && year(s.round) > 1
        ? cityStats(s, s.contract)
        : stat(
            s.mode === 'campaign' ? 'Buildings' : 'Standing',
            25 - s.dead.length + (s.mode === 'charter' ? ' / 16' : ''),
          )) +
      (s.mode === 'confidence' ? stat('Confidence', s.confidence!) : '')
    )
  },
  help(s, topic) {
    if (topic === 'sign' || topic === 'plans')
      return [
        topic === 'sign' ? 'Sign the winter plan?' : 'Winter plan',
        plans(s, topic === 'sign'),
      ]
    if (topic === 'terms') return ['Campaign contract', contractReport(s)]
    if (topic === 'closing') return ['Closing statement', closingReport(s)]
    if (topic === 'folio' || topic.startsWith('folio:')) {
      const [, address, side] = topic.split(':')
      return ['City record · Deal ' + s.rng.seed, folio(s, address, side)]
    }
    if (topic.startsWith('district:'))
      return [topic.slice(9) + ' · Neighborhood', district(s, topic.slice(9))]
    if (topic.startsWith('statement:')) {
      const n = Number(topic.slice(10))
      return [
        'Year ' + n + ' accounts',
        annual(s, n) + btn('?closing', 'Closing statement', 'link'),
      ]
    }
    if (topic === 'reach') return reachPanel(s)
    if (topic === 'measure') return experimentLedger(s)
    if (topic === 'compare') return [s.focus + ' · Compare plans', projectComparison(s)]
    if (topic === 'continuations') return ['Deal 16 · D5', continuations(s)]
    if (topic === 'impact') return ['All eight fires', impactReport(s)]
    if (topic === 'annual') return ['Company accounts', annual(s, year(s.round))]
    if (topic === 'winter') return ['Reconstruction', winterRules(s)]
    if (topic.startsWith('plot:')) return plotHistory(s, topic.slice(5))
    if (topic.startsWith('inspect:')) return ['Property record', property(s, topic.slice(8))]
    if (topic === 'costs') return ['Wave account', costs(s)]
    if (topic === 'hand') {
      const entry = s.history.at(-1)
      const draw = entry?.draw || s.hand
      const cards = draw.map((c) =>
        row(
          card[c] || c,
          card[c]
            ? effect[c]!
            : '£' + rate[kindAt(c, s.works)] + ' premium' + (s.dead.includes(c) ? ' · Lost' : ''),
        ),
      )
      const total = entry?.partial
        ? '<p>Recording resumed mid-fire. See the ledger for earlier cards.</p>'
        : row(
            'Premiums received',
            money(
              premium(
                s,
                draw.filter((c) => c in map),
              ),
            ),
          )
      return ['Current draw', cards.join('') + total]
    }
    if (topic === 'forecast' || topic.startsWith('calendar:'))
      return forecastPanel(s, Number(topic.split(':')[1]))
    if (s.mode === 'campaign')
      return [
        'Annual inspections',
        [1, 2, 3]
          .map((n) =>
            row(
              'Year ' + n + ' · ' + seasonTitle(s, n * 8),
              inspection({ ...s, round: n * 8 }) + ' policies',
            ),
          )
          .join('') +
          reachLink(s, true) +
          position(s) +
          '<p class="note">The inspector visits after round 8 of each year. Pay claims and office expenses throughout. The optional civic distinction requires 16 plots in use at the end of year 3. Buildings, squares and cisterns count.</p>',
      ]
    return [
      'Inspections',
      [2, 4, 6, 8].map((n) => row('After round ' + n, 4 + n + ' policies')).join('') +
        reachLink(s, true) +
        `<p class="note">${s.mode === 'charter' ? 'Finish with at least 16 buildings standing.' : 'Cash may reach zero. Pay all claims before renewals.'}</p>`,
    ]
  },
})
