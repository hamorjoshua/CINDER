import {
  card,
  contractNames,
  campaignPassed,
  distinction,
  standing,
  publicCount,
  kind,
  kindAt,
  numberInYear,
  occupied,
  projects,
  publicSite,
  roundLabel,
  seasonTitle,
  year,
  worksAt,
  type Incident,
  type State,
} from '../engine/index.ts'
import { reachLink } from './reach.ts'
import { closingMeasure } from './experiments.ts'
import { worksList } from './campaign.ts'
import { detail, finished } from './illustrations.ts'
import { propertySummary } from './folio.ts'
import { canReplay, caseAddress, examples, pairFor } from '../engine/decisions.ts'
import { aftermath, changes, lossAt, losses, propertyAccount } from '../engine/history.ts'
import { btn, go, head, money, row } from './controls.ts'

export function incidentNotes(s: State, entry: Incident) {
  const { paths, stops, blocked, shields, supplied } = aftermath(s, entry)
  const notes: string[] = []
  for (const plot of blocked) {
    const loss = lossAt(s, plot)
    if (publicSite(plot, s.works))
      notes.push(
        `The ${projects[s.works[plot]!].name.toLowerCase()} at <b>${plot}</b> stopped its scheduled spark.`,
      )
    else if (loss)
      notes.push(
        `The spark at <b>${plot}</b> went out on the ${loss.demolished ? 'lot cleared' : 'ruins left'} in ${roundLabel(s, loss.round)}.`,
      )
  }
  for (const p of new Set(paths.map((r) => r.from))) {
    const rescue = s.history
      .slice()
      .reverse()
      .find((r) => r.round < entry.round && r.waves.some((w) => w.saved.includes(p)))
    const rebuilt = s.winters.filter((w) => w.after < entry.round && w.projects[p]).at(-1)
    if (rebuilt && (!rescue || rescue.round <= rebuilt.after)) {
      const targets = paths.filter((r) => r.from === p).map((r) => r.to)
      notes.push(
        `The ${projects[rebuilt.projects[p]!].name.toLowerCase()} at <b>${p}</b> replaced a firebreak in winter ${year(rebuilt.after)} and carried fire to <b>${targets.join(' and ')}</b>.`,
      )
    } else if (rescue) {
      const targets = paths.filter((r) => r.from === p).map((r) => r.to)
      notes.unshift(
        `<b>${p}</b> survived ${roundLabel(s, rescue.round)}. This time it carried fire to <b>${targets.join(' and ')}</b>.`,
      )
    }
  }
  for (const { from, to, water } of shields)
    notes.push(
      `Saving uninsured <b>${from}</b> cut the next wave’s water need at insured <b>${to}</b> by ${water}.`,
    )
  for (const { to, sources, water } of supplied)
    notes.push(
      `Cistern supply from <b>${sources.join(' and ')}</b> cut the water needed at <b>${to}</b> by ${water}.`,
    )
  if (!notes.length && stops.length) {
    const { from, to, heat } = stops[0]!
    const loss = lossAt(s, to)
    if (loss)
      notes.push(
        `The firebreak at <b>${to}</b> from ${roundLabel(s, loss.round)} stopped ${heat} heat from <b>${from}</b>.`,
      )
  }
  return notes.length ? `<p class="note">${notes.join(' ')}</p>` : ''
}

function timeline(s: State, entry: Incident) {
  const years =
    s.mode === 'campaign'
      ? Array.from({ length: year(s.round) }, (_, i) => {
          const round = Math.min(s.round, (i + 1) * 8)
          const last = s.history[round - 1]!
          const standing = 25 - last.dead.length - last.waves.flatMap(losses).length
          return btn(
            '!year:' + round,
            `Year ${i + 1}<small>${money(last.cash)} · ${standing} standing</small>`,
            '',
            false,
            `aria-pressed="${i + 1 === year(entry.round)}" aria-label="Year ${i + 1}, ${money(last.cash)}, ${standing} buildings standing"`,
          )
        })
      : []
  const bars = s.history
    .filter((r) => year(r.round) === year(entry.round))
    .map((r) => {
      const standing = 25 - r.dead.length - r.waves.flatMap(losses).length
      return btn(
        '!round:' + r.round,
        `<span class="bar-chart"><i style="height:${standing * 4}%"></i></span>${numberInYear(r.round)}`,
        '',
        false,
        `aria-pressed="${r.round === entry.round}" aria-label="${roundLabel(s, r.round)}, ${standing} standing"`,
      )
    })
  return (
    (years.length ? `<div class="year-nav">${years.join('')}</div>` : '') +
    `<div class="timeline" role="group" aria-label="Buildings standing after each incident">${bars.join('')}</div>`
  )
}

function comparison(view: State) {
  const diff = changes(view)
  if (!diff) return ''
  const { prior, gained, lost, replanned, replaced } = diff
  const peer = view.previous?.example
  const other = peer ? examples[pairFor(peer).find((id) => id !== peer)!] : 'Previous run'
  return `<div class="comparison">
    <small>${other} · ${roundLabel(view, prior.round)}</small>
    <p>${money(prior.cash)} · ${prior.policies} policies · ${25 - prior.dead.length} standing</p>
    ${gained.length ? `<p class="good"><b>+ Now standing</b> · ${gained.join(' · ')}</p>` : ''}
    ${lost.length ? `<p class="bad"><b>− Now lost</b> · ${lost.join(' · ')}</p>` : ''}
    ${replaced.length ? `<p>Now public sites · ${replaced.join(' · ')}</p>` : ''}
    ${replanned.length ? `<p>Different projects · ${replanned.join(' · ')}</p>` : ''}
    ${!lost.length && !gained.length && !replaced.length && !replanned.length ? '<p>The same buildings survived.</p>' : ''}
  </div>`
}

function orderEffect(s: State, p: 'C5' | 'B3') {
  const objective = standing(s) >= 16 ? 'Commission' : 'Dividend'
  const reason =
    p === 'B3'
      ? 'The same cards and orders in both cities. In year 3, round 4, water from B3 keeps uninsured B4 standing. B4 counts toward the Commission. The cistern itself earns no credit.'
      : 'C5 earns £2 but changes the draws. Across the company, premiums fall £1 and renewals rise £1. Brick costs £4 and adds one building.'
  return `<div class="lot-effect"><b>${objective} target met</b>
    <p>${reason}</p>
    <div class="line">${p === 'B3' ? btn('!see:20', 'Revisit the fire', 'link') : btn('?district:C5', 'See C5', 'link')}${btn('!lots', 'Try it yourself', 'link')}</div></div>`
}

export function ending(final: State, view: State) {
  const entry = final.history.find((r) => r.round === view.round)
  const tally = final.history.flatMap((r) =>
    r.waves.flatMap(losses).filter((p) => r.insured.includes(p)),
  ).length
  const total = final.history.reduce((v, r) => v + r.waves.flatMap(losses).length, 0)
  const campaign = final.mode === 'campaign'
  const complete = canReplay(final)
  const winter = final.winters.find((w) => year(w.after) === year(view.round))
  const title = campaign
    ? (final.contract === 'unrestricted' ? 'Campaign' : contractNames[final.contract]) +
      ' · Year ' +
      year(final.round)
    : seasonTitle(final) + ' · ' + (final.mode === 'charter' ? 'City charter' : final.mode)
  const example = final.previous?.example
  const oneLot = caseAddress(example)
  const toggle = example
    ? '<div class="plan-switch" role="group" aria-label="Compare recorded cities">' +
      pairFor(example)
        .map((id) =>
          btn('!example:' + id, examples[id], '', false, `aria-pressed="${id === example}"`),
        )
        .join('') +
      '</div>'
    : ''
  const award = distinction(final)
  const civic = campaign
    ? `<p class="city-ribbon${award ? ' distinction' : ''}">${award ? 'Civic distinction · ' : ''}${occupied(final)} occupied plots · ${25 - occupied(final)} vacant<br>${standing(final)} buildings + ${publicCount(final)} public sites</p>`
    : ''
  const description = final.won
    ? `Closed with ${money(final.cash)}, ${final.insured.length} policies and ${25 - final.dead.length} standing.`
    : final.result
  const heading = head(
    `${title} · Deal ${final.rng.seed}`,
    example
      ? oneLot
        ? 'One order at ' + oneLot
        : example === 'dividend' || example === 'commission'
          ? 'Two contracts'
          : 'Two cities'
      : final.won
        ? campaign
          ? final.contract === 'unrestricted'
            ? 'Campaign complete'
            : 'Contract fulfilled'
          : 'Victory'
        : campaign
          ? campaignPassed(final)
            ? 'Contract missed'
            : 'Campaign over'
          : 'Season over',
    description,
  )
  const actions = `<div class="actions">${btn('!log', 'Ledger')}${go('!new', 'New game')}</div>`
  if (!entry) return heading + actions
  const { saved, fallen } = aftermath(final, entry)
  const survivors = saved.filter((p) => !fallen.includes(p))
  const again = saved.filter((p) => fallen.includes(p))
  const demo = entry.waves.find((w) => w.demo)?.demo
  const burned = fallen.filter((p) => p !== demo)
  const claims = entry.waves.reduce((total, w) => total + w.claims, 0)
  const water = entry.waves.reduce((total, w) => total + 2 * w.paid, 0)
  return (
    heading +
    civic +
    toggle +
    (oneLot ? orderEffect(final, oneLot) : '') +
    (campaign
      ? `<div class="actions summary-links">${btn('?closing', 'Closing statement')}${btn('?folio', 'City record', 'go')}</div>`
      : '') +
    closingMeasure(view) +
    `<div class="history">
      <div class="line"><h3>City history</h3><small>Standing by round</small></div>
      ${timeline(final, entry)}
      <p>Choose a round to revisit the map. Tap a plot to trace its story.</p>
      <div class="line"><h3>${campaign ? seasonTitle(view) + ' · ' : 'Incident '}${numberInYear(entry.round)}</h3><b>${25 - view.dead.length} standing</b></div>
      ${comparison(view)}
      ${entry.partial ? '<p>Recording resumed during this fire. Older moves are in the ledger.</p>' : ''}
      ${incidentNotes(view, entry)}
      ${reachLink(view)}
      ${entry.confidence != null ? row('Public confidence', entry.confidence + ' / 100') : ''}
      ${entry.reserve != null ? row('Water left this season', entry.reserve) : ''}
      ${entry.sales.length ? row('Policies written', entry.sales.join(' · ')) : ''}
      ${row('Rescued', survivors.join(' · ') || 'None')}
      ${again.length ? row('Saved, then lost', again.join(' · ')) : ''}
      ${row('Burned', burned.join(' · ') || 'None')}
      ${demo ? row('Demolished', demo) : ''}
      ${row('Claims · Water', '£' + claims + ' · £' + water)}
      ${entry.equipment ? row('Bought', card[entry.equipment]!) : ''}
      ${complete ? row(campaign ? 'Campaign losses' : 'Season losses', `${tally} insured · ${total - tally} uninsured`) : ''}
      ${campaign ? btn('?annual', 'Year ' + year(entry.round) + ' accounts', 'link yearly-report') : ''}
      ${
        winter
          ? `<div class="winter-log"><h3>Winter ${year(winter.after)}</h3><p>Expired · ${winter.expired.join(' · ')}</p>
        ${worksList(winter)}
        ${btn('!winter-replay', 'Revise winter ' + year(winter.after), 'replay')}</div>`
          : ''
      }
      ${complete ? btn('!replay', campaign ? 'Replay year ' + year(entry.round) + ' · round ' + numberInYear(entry.round) : 'Replay from round ' + entry.round, 'replay') : ''}
    </div>` +
    actions
  )
}

export function plotHistory(s: State, p: string): [string, string] {
  const lines = []
  for (const entry of s.history) {
    const { paths, stops, blocked, shields, supplied } = aftermath(s, entry)
    const label = roundLabel(s, entry.round)
    const winter = s.winters.find((w) => w.after === entry.round - 1)
    if (winter) {
      if (entry.dead.includes(p) && !publicSite(p, worksAt(s, entry.round)))
        lines.push(row('Winter ' + year(winter.after), 'Left vacant · Firebreak'))
      if (winter.expired.includes(p))
        lines.push(row('Winter ' + year(winter.after), 'Policy expired'))
      const id = winter.projects[p]
      if (id)
        lines.push(
          `<div class="construction-entry">${detail(finished(p, id, year(winter.after)))}<div><small>Winter ${year(winter.after)}</small><b>${projects[id].name} · ${money(projects[id].cost)}</b><p>${projects[id].kind ? 'Policy issued' : 'Permanent firebreak'}</p></div></div>`,
        )
    }
    for (const { to, sources, water } of supplied) {
      if (to === p) lines.push(row(label, `Cistern supply · ${water} from ${sources.join(', ')}`))
      if (sources.includes(p)) lines.push(row(label, `Supplied ${to}`))
    }
    if (entry.sales.includes(p)) lines.push(row(label, 'Policy written'))
    if (s.mode === 'campaign') {
      const account = propertyAccount(s, entry, p)
      if (account.premium) lines.push(row(label, 'Premium · ' + money(account.premium)))
      if (account.claim) lines.push(row(label, 'Claim · ' + money(-account.claim)))
    }
    if (blocked.includes(p)) lines.push(row(label, 'Spark stopped by firebreak'))
    for (const wave of entry.waves) {
      const saved = wave.saved.includes(p)
      if (!saved && !losses(wave).includes(p)) continue
      const moves = wave.moves
        .filter((m) => (m[0] === 'I' ? m.at(-1) === p : m.slice(1).includes(p)))
        .map(([c]) => (c === '$' ? 'Emergency £2' : card[c!]))
      const event = saved ? 'Saved' : wave.demo === p ? 'Demolished' : 'Burned'
      lines.push(
        row(
          `${label} · Wave ${wave.wave}`,
          event + (entry.insured.includes(p) ? ' · Insured' : ' · Uninsured'),
        ),
      )
      if (moves.length) lines.push(`<p>${moves.join(' + ')}</p>`)
    }
    for (const r of paths) {
      if (r.from === p) lines.push(`<p>Carried ${r.heat} heat to ${r.to}.</p>`)
      if (r.to === p) lines.push(`<p>Received ${r.heat} heat from ${r.from}.</p>`)
    }
    for (const r of stops) {
      if (r.to === p) lines.push(row(label, `Firebreak stopped ${r.heat} heat from ${r.from}`))
    }
    for (const r of shields) {
      if (r.from === p) lines.push(`<p>Reduced water needed at ${r.to} by ${r.water}.</p>`)
      if (r.to === p)
        lines.push(row(label, `Saving ${r.from} reduced water needed here by ${r.water}`))
    }
  }
  const status = s.dead.includes(p)
    ? publicSite(p, s.works)
      ? 'Permanent firebreak'
      : s.mode === 'campaign'
        ? 'Vacant firebreak'
        : 'Firebreak'
    : s.insured.includes(p)
      ? 'Standing · Insured'
      : 'Standing · Uninsured'
  return [
    `${p} · ${s.works[p] ? projects[s.works[p]!].name : kind[kindAt(p)]}`,
    (s.mode === 'campaign'
      ? propertySummary(s, p) +
        `<div class="actions folio-actions">${btn('?folio:' + p, 'City record')}${btn('?district:' + p, 'See the neighborhood', 'go')}</div><h3>Property ledger</h3>`
      : '') +
      `<small>Final city · ${status}</small>` +
      (lines.join('') || '<p class="note">No changes recorded for this plot.</p>'),
  ]
}
