import {
  distinction,
  initial,
  kind,
  kindAt,
  occupied,
  plots,
  projects,
  publicCount,
  publicSite,
  roundLabel,
  standing,
  winterPreview,
  year,
  type State,
} from '../engine/index.ts'
import {
  aftermath,
  propertyAccount,
  propertyStages,
  propertyTotals,
  type PropertyStage,
} from '../engine/history.ts'
import { caseAddress } from '../engine/decisions.ts'
import { btn, money } from './controls.ts'
import { building, detail, original, vignette } from './illustrations.ts'
import { closingFacts } from './contracts.ts'
import { folded, shield } from './art.ts'

const first = (s: State) => initial(s.rng.seed, s.mode, s.season)
export const siteName = (s: State, p: string) => {
  if (s.phase === 'winter' && s.plans[p]) return projects[s.plans[p]!].name
  if (s.dead.includes(p) && !publicSite(p, s.works)) return 'Vacant lot'
  return s.works[p] ? projects[s.works[p]!].name : kind[kindAt(p)]!
}
export const siteStatus = (s: Pick<State, 'insured' | 'dead' | 'works'>, p: string) =>
  s.insured.includes(p)
    ? 'Insured'
    : publicSite(p, s.works)
      ? 'Permanent firebreak'
      : s.dead.includes(p)
        ? 'Firebreak'
        : 'Uninsured'

// Keep the same three streets in every plate, including at the edge of town.
function neighborhood(p: string) {
  const i = plots.indexOf(p)
  const x = Math.min(2, Math.max(0, (i % 5) - 1))
  const y = Math.min(2, Math.max(0, Math.floor(i / 5) - 1))
  return plots.filter(
    (_, j) => j % 5 >= x && j % 5 < x + 3 && Math.floor(j / 5) >= y && Math.floor(j / 5) < y + 3,
  )
}

export function printMap(s: State, selected: string, side?: 'start' | 'end', caption?: string) {
  const addresses = side ? plots : neighborhood(selected)
  const view = s.phase === 'winter' ? { ...s, ...winterPreview(s) } : s
  const cells = addresses
    .map((p) => {
      const art = building(s, p)
      const current = selected === p
      const insured = view.insured.includes(p)
      const avenue = p[0] === 'C' && p[1] !== '3' && addresses.includes('D' + p[1])
      const cls =
        'print-site tile engraving' + (current ? ' chosen' : '') + (avenue ? ' divide' : '')
      const text = [p, siteName(s, p), art.title, siteStatus(view, p)]
      const mark = insured ? '<span class="insured">' + shield + '</span>' : ''
      const plan =
        s.phase === 'winter' && s.plans[p] ? '<span class="paper-plan">' + folded + '</span>' : ''
      if (!side)
        return `<span class="${cls}" style="${art.style}">${current ? '<b>' + p + '</b>' : ''}${plan}</span>`
      return btn(
        '?folio:' + p + ':' + side,
        '<b>' + p + '</b>' + mark + plan,
        cls,
        false,
        `style="${art.style}" aria-pressed="${current}" aria-label="${[...new Set(text)].join(', ')}"`,
      )
    })
    .join('')
  return side
    ? `<div class="print-map" role="group" aria-label="${caption || (side === 'start' ? 'Opening' : 'Final')} properties">${cells}</div>`
    : `<div class="print-map inset-map" role="img" aria-label="Streets around ${selected}. ${selected}, ${building(s, selected).title}. ${addresses
        .filter((p) => p !== selected)
        .map((p) => p + ' ' + siteName(s, p))
        .join(', ')}">${cells}</div>`
}

function mapPanel(s: State, p: string, side: 'start' | 'end') {
  return `<section class="map-${side}">
    <div class="city-caption"><h3>${side === 'start' ? 'Opening city' : 'Final city'}</h3>
    <strong>${money(s.cash)} · ${s.insured.length} policies</strong></div>
    ${printMap(s, p, side)}
    <p>${standing(s)} buildings + ${publicCount(s)} public sites · <b>${occupied(s)} in use</b></p>
  </section>`
}

function account(s: State, p: string) {
  const { premiums, claims, construction, water } = propertyTotals(s, p)
  return `<div class="site-funds">
    <div><small>Premiums</small><b>${money(premiums)}</b></div>
    <div><small>Claims</small><b>${money(claims)}</b></div>
    <div><small title="Emergency water purchased here">Water cost</small><b>${money(water)}</b></div>
    <div><small>Works</small><b>${money(construction)}</b></div>
  </div>`
}

export function propertySummary(s: State, p: string) {
  const current = siteName(s, p)
  const names = kind[kindAt(p)] === current ? current : kind[kindAt(p)] + ' → ' + current
  return `<div class="site-summary">
    <div class="site-portraits">${detail(original(p))}<b aria-hidden="true">→</b>${detail(building(s, p))}</div>
    <div class="site-title"><h3>${p} · ${names}</h3>
    <p>${siteStatus(s, p)} · ${building(s, p).plate === 'city' ? 'Original building' : building(s, p).title}</p></div>
    ${account(s, p)}
  </div>`
}

// Prefer a site that has changed hands or form. The winter exercise opens on
// the same address as its forecast, even if the player left the gap open.
function featured(s: State) {
  const site = caseAddress(s.previous?.example)
  if (site) return site
  if (
    s.rng.seed === 16 &&
    s.history.some((r) => r.round === 3 && aftermath(s, r).fallen.includes('D5'))
  )
    return 'D5'
  const orders = s.winters.flatMap((w) => Object.keys(w.projects))
  return (
    orders.find((p, i) => orders.indexOf(p) !== i) ||
    orders.find((p) => s.works[p] === 'warehouse') ||
    orders[0] ||
    s.dead[0] ||
    'C3'
  )
}

export function folio(s: State, address?: string, side = 'end') {
  const p = address && plots.includes(address) ? address : featured(s)
  const tabs = ['start', 'end'].map((id) =>
    btn(
      '?folio:' + p + ':' + id,
      id === 'start' ? 'Opening city' : 'Final city',
      '',
      false,
      `aria-pressed="${id === side}"`,
    ),
  )
  return `<div class="folio" data-side="${side}">
    <div class="folio-tabs" role="group" aria-label="Choose a map">${tabs.join('')}</div>
    <div class="folio-maps">${mapPanel(first(s), p, 'start')}${mapPanel(s, p, 'end')}</div>
    <p class="folio-key"><span>${shield}</span> Insured · Select a plot to trace its history.</p>
    <div aria-live="polite">${propertySummary(s, p)}</div>
    <div class="actions folio-actions">${btn('?plot:' + p, p + ' ledger')}${btn('?district:' + p, 'See the neighborhood', 'go')}</div>
  </div>`
}

function plate(stage: PropertyStage, p: string) {
  const { moment, view: v } = stage
  const n = year(v.round)
  const id = v.plans[p] || v.works[p]
  const date =
    moment === 'opening'
      ? 'Year 1'
      : moment === 'plan'
        ? 'Winter ' + n
        : moment === 'built' || moment === 'vacant'
          ? 'Year ' + n + ' opens'
          : roundLabel(v)
  const heading = {
    opening: 'Before the fires',
    burned: 'After the fire',
    demolished: 'After demolition',
    plan: 'The proposal',
    built: 'Rebuilt',
    vacant: 'Left vacant',
    closing: 'Final city',
  }
  let caption = siteName(v, p) + ' · ' + siteStatus(v, p).toLowerCase()
  if (moment === 'plan' && id) caption = siteName(v, p) + ' · ' + money(projects[id].cost)
  if (moment === 'burned' || moment === 'demolished') {
    const bill = propertyAccount(v, v.history.find((r) => r.round === v.round)!, p).claim
    caption = kind[kindAt(p, v.works)] + ' · ' + (bill ? money(bill) + ' claim' : 'no claim')
  }
  return `<section><small>${date}</small><h3>${heading[moment]}</h3>
    ${printMap(v, p)}<p>${caption}</p></section>`
}

function notableFires(s: State, p: string) {
  let stopsHere = 0,
    rescues = 0
  const service = new Set<string>()
  const incidents = s.history.flatMap((r) => {
    const { saved, fallen, stops, paths, blocked, shields, supplied } = aftermath(s, r)
    const notes: string[] = []
    if (saved.includes(p)) {
      if (!fallen.includes(p)) rescues++
      notes.push(fallen.includes(p) ? 'Saved, then lost' : 'Saved')
    } else if (fallen.includes(p))
      notes.push(r.waves.some((w) => w.demo === p) ? 'Demolished' : 'Burned')
    if (blocked.includes(p)) {
      stopsHere++
      notes.push('Spark stopped')
    }
    const heat = stops.filter((hit) => hit.to === p).reduce((sum, hit) => sum + hit.heat, 0)
    if (heat) notes.push('Blocked ' + heat + ' heat')
    const links = paths.filter((hit) => hit.from === p).map((hit) => hit.to)
    if (links.length) notes.push('Carried fire to ' + links.join(', '))
    const shielded = shields.filter((hit) => hit.from === p).map((hit) => hit.to)
    if (shielded.length) notes.push('Shielded ' + shielded.join(', '))
    const served = supplied.filter((hit) => hit.sources.includes(p)).map((hit) => hit.to)
    for (const q of served) service.add(q)
    if (served.length) notes.push('Supplied ' + [...new Set(served)].join(', '))
    const aid = supplied.filter((hit) => hit.to === p).reduce((sum, hit) => sum + hit.water, 0)
    if (aid) notes.push('Received ' + aid + ' cistern water')
    return notes.length
      ? [
          btn(
            '!see:' + r.round,
            `<b>${roundLabel(s, r.round)}</b><span>${notes.join(' · ')}</span><strong aria-hidden="true">›</strong>`,
            'fire-entry',
          ),
        ]
      : []
  })
  const facts = [
    rescues && 'Rescued in ' + rescues + (rescues === 1 ? ' incident' : ' incidents'),
    stopsHere && 'Stopped ' + stopsHere + (stopsHere === 1 ? ' spark' : ' sparks'),
    service.size && 'Supplied water to ' + [...service].sort().join(', '),
  ].filter(Boolean)
  const summary = facts.length ? `<p class="site-service">${facts.join(' · ')}</p>` : ''
  const list = incidents.length
    ? `<h3>Fires at ${p}</h3><p>Choose an incident to see the whole city that day.</p>
    <div class="fire-index">${incidents.join('')}</div>`
    : ''
  return { summary, list }
}

// The printed edition uses the same maps and property plates as the dialog.
// No image export service, remote fonts or saved snapshots are needed.
function printHeading(s: State, p: string) {
  const { signed, result, amount } = closingFacts(s)
  return `<div class="print-heading" inert>
    <div class="masthead"><h2>CINDER</h2>
      <div><strong>${signed}</strong><p>${result}${distinction(s) ? ' · Civic distinction' : ''}</p></div>
      ${vignette(s.contract === 'unrestricted' ? 'annual' : s.contract)}
    </div>
    <div class="folio-maps">${mapPanel(first(s), p, 'start')}${mapPanel(s, p, 'end')}</div>
    <p class="folio-key"><span>${shield}</span> Insured · ${p} is outlined on both maps</p>
    <p class="print-accounts"><b>Company</b> · Premiums ${amount('premiums')} · Claims ${amount('claims')} · Emergency water ${amount('water')} · Works ${amount('construction')}</p>
    </div>`
}

export function district(s: State, p: string) {
  const stages = propertyStages(s, p)
  const fires = notableFires(s, p)
  const start = siteName(stages[0]!.view, p),
    end = siteName(s, p)
  const story =
    start === end ? 'The original ' + start.toLowerCase() : start + ' to ' + end.toLowerCase()
  return `<div class="district">
    ${printHeading(s, p)}
    <div class="neighborhood">
    <div class="plate-heading"><small>Cinder · Deal ${s.rng.seed} · Property record</small>
      <h3>${p} · ${story}</h3></div>
    <div class="print-series" style="--plates:${stages.length <= 5 ? stages.length : Math.ceil(stages.length / 2)}">
    ${stages.map((stage) => plate(stage, p)).join('')}</div>
    ${account(s, p)}${fires.summary}</div>
    <div class="actions folio-actions">${btn('?folio:' + p, 'City record')}${btn('?plot:' + p, p + ' ledger')}</div>
    ${btn('!print', 'Print city and neighborhood', 'link full')}
    ${fires.list}
  </div>`
}
