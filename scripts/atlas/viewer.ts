import {
  campaignPassed,
  contractNames,
  constructionCost,
  occupied,
  plots,
  publicCount,
  roundLabel,
  standing,
  year,
  type State,
} from '../../src/engine/index.ts'
import { annual } from '../../src/ui/campaign.ts'
import { building, detail, vignette } from '../../src/ui/illustrations.ts'
import { btn, money } from '../../src/ui/controls.ts'
import { district, folio, printMap, siteName, siteStatus } from '../../src/ui/folio.ts'
import { closingReport } from '../../src/ui/contracts.ts'
import { plotHistory } from '../../src/ui/record.ts'
import { forecastPanel } from '../../src/ui/forecast.ts'
import { report } from './report.ts'
import { shield } from '../../src/ui/art.ts'
import {
  companies,
  filters,
  flags,
  last,
  projectCount,
  replay,
  snapshot,
  tick,
  totals,
  type Company,
  type Deal,
  type Pair,
} from './model.ts'

const get = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!
const archive: { first: number; size: number; index: number[]; blocks: string[] } = JSON.parse(
  get('#archive').textContent!,
)
const { first, size, index, blocks } = archive
const seed = get<HTMLInputElement>('#seed'),
  filter = get<HTMLSelectElement>('#filter'),
  clock = get<HTMLInputElement>('#clock')
const dialog = get<HTMLDialogElement>('dialog')
const names = ['All deals', ...filters.map(([name]) => name)]
const choices = names.map((_, n) =>
  index.flatMap((mask, i) => (!n || mask & (1 << (n - 1)) ? [i + first] : [])),
)
const count = (n: number) => n.toLocaleString('en-US')
filter.innerHTML = names
  .map(
    (name, n) =>
      `<option value="${n}" ${choices[n]!.length ? '' : 'disabled'}>${name} (${count(choices[n]!.length)})</option>`,
  )
  .join('')
seed.min = String(first)
seed.max = String(first + index.length - 1)
get('#available').textContent =
  'Deals ' +
  count(first) +
  ' to ' +
  count(+seed.max) +
  ' · ' +
  count(index.length * 2) +
  ' campaigns'
let city: Pair,
  deal = first,
  current = 0,
  loaded = -1,
  section: Deal[] = []
let address = 'B5',
  company: Company = 'dividend',
  time = last,
  sequence = 0
const selected = () => choices[Number(filter.value)]!
const jumps = [
  [0, 'Opening'],
  [9, 'Winter 1'],
  [18, 'Winter 2'],
  [last, 'Closing'],
] as const
const period = (t: number) =>
  jumps.find(([n]) => n === t)?.[1] || roundLabel(city.dividend, t - Math.floor(t / 9))
const action = (id: string, name: string, pressed: boolean) =>
  btn(id, name, '', false, 'aria-pressed="' + pressed + '"')

async function openDeal(n: number) {
  const request = ++sequence
  const block = Math.floor((n - first) / size)
  get('#error').textContent = ''
  try {
    if (block !== loaded) {
      const bytes = Uint8Array.from(atob(blocks[block]!), (c) => c.charCodeAt(0))
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
      const records: Deal[] = await new Response(stream).json()
      if (sequence !== request) return
      loaded = block
      section = records
    }
    const orders = section[(n - first) % size]!
    const pair = replay(orders)
    if (orders.seed !== n || flags(pair) !== index[n - first]) throw Error('Unexpected deal')
    city = pair
    deal = n
    seed.value = String(n)
    if (!selected().includes(n)) filter.value = '0'
    current = selected().indexOf(n)
    get('#criterion').textContent = filters[Number(filter.value) - 1]?.[1] || ''
    get('#count').textContent = count(current + 1) + ' of ' + count(selected().length)
    draw()
  } catch {
    if (request !== sequence) return
    get('#error').textContent =
      'Unable to open deal ' + n + '. Use a current browser that supports gzip decompression.'
  }
}

function note(s: State, view: State) {
  if (view.phase === 'winter') {
    const plan = s.winters[year(view.round) - 1]!
    return 'Signed ' + money(plan.cost) + ' of work · ' + plan.expired.length + ' policies expired'
  }
  if (view === s) {
    const why = campaignPassed(s)
      ? s.won
        ? 'Contract fulfilled'
        : 'Contract missed'
      : s.cash < 0
        ? 'Insolvent'
        : 'Inspection failed'
    const n = projectCount(s)
    return why + ' · ' + roundLabel(s) + ' · ' + n + (n === 1 ? ' project' : ' projects')
  }
  if (!time) return 'Same opening city and deck'
  const entry = s.history[view.round - 1]!
  return (
    'Claims ' +
    money(entry.waves.reduce((n, w) => n + w.claims, 0)) +
    ' · Emergency water ' +
    money(entry.waves.reduce((n, w) => n + w.paid * 2, 0))
  )
}
function panel(id: Company) {
  const s = city[id]
  const view = snapshot(s, time)
  const v = totals(view)
  const p = address
  const spent = constructionCost(view) + ('cost' in v ? v.cost : 0)
  const site = siteName(view, p),
    service = siteStatus(v, p)
  const record = !time ? 'Calendar' : view.phase === 'winter' ? 'Signed plan' : 'Fire report'
  const title = contractNames[id]
  return `<section data-company="${id}" aria-label="${title}">
 <div class="company-title">${vignette(id)}<div><h2>${title}</h2><p>${note(s, view)}</p></div><div class="balance"><small>Cash</small><strong>${money(v.cash)}</strong></div></div>
 ${printMap(view, p, 'end', title)}
 <div class="figures"><span><b>${standing(v)}</b>Buildings</span><span><b>${publicCount(v)}</b>Public</span><span><b>${occupied(v)}</b>Occupied</span><span><b>${v.insured.length}</b>Policies</span><span><b>${money(spent)}</b>Works</span></div>
 <div class="address-line">${detail(building(view, p))}<div><h3>${p} · ${site}</h3><p>${service}</p></div>${btn('?plot:' + p, 'Ledger', 'link')}</div>
 <div class="actions">${btn('?report', record)}${btn('?closing', 'Statement')}${btn('?district:' + p, 'Neighborhood', 'go')}</div></section>`
}
function draw() {
  if (!city) return
  clock.value = String(time)
  clock.setAttribute('aria-valuetext', period(time))
  get('#period-name').textContent = period(time)
  get('#jumps').innerHTML = jumps.map(([t, n]) => action('jump:' + t, n, t === time)).join('')
  get('#pages').innerHTML = companies
    .map((id) => {
      const v = totals(snapshot(city[id], time))
      return action(
        'company:' + id,
        (id === 'dividend' ? 'Dividend' : 'Commission') +
          '<small>' +
          money(v.cash) +
          ' · ' +
          standing(v) +
          ' buildings</small>',
        company === id,
      )
    })
    .join('')
  get('#maps').dataset.active = company
  get('#maps').dataset.address = address
  get('#maps').innerHTML = companies.map(panel).join('')
  get('#key').innerHTML =
    '<span>' +
    shield +
    '</span> Insured · Select a plot to follow it in both cities. Ledgers and statements cover the full run.'
}
function open(title: string, body: string) {
  dialog.innerHTML =
    '<div class="bar"><h2 id="dialog-title">' +
    title +
    '</h2>' +
    btn('close', 'Close', 'link') +
    '</div><article>' +
    body +
    '</article>'
  if (!dialog.open) dialog.showModal()
  else dialog.querySelector('button')?.focus()
  dialog.scrollTop = 0
}
function guide() {
  open(
    'Reading the maps',
    `<p>Choose a deal to compare two simulated companies. They play the same first year. From winter 1 the planners make their own decisions about buildings, sales, equipment and fires. The game replays their orders from the original shuffle.</p>
 <p><b>Dividend</b> aims for £50 after bills. <b>Commission</b> aims for 16 buildings, insured or uninsured. Both must pay every bill and pass the three inspections with at least 10, 11 and 12 policies. Public sites count toward the separate distinction for 16 occupied plots.</p>
 <p>Use the arrows to browse matching deals. The filter uses final results. Entering a deal outside the selection clears the filter. Pick an address on either map. On a phone, switch between companies to keep it in view.</p>
 <p>Slide through 24 incidents and two winters. Fires show the city after settlement. Winter shows the signed proposal, including policy expirations and the cost of works. The folded drawing marks new work. The map stops when a company closes. Fire reports show the draw, crew orders and spread. Signed plans list construction costs and policy expirations.</p>
 <p>This is a read-only study. Nothing you do here touches your game or its saves.</p>`,
  )
}

// Keep the two maps on the address inspected in a ledger or a fire report.
dialog.addEventListener('close', () => {
  if (!city) return
  if (
    get('#maps').dataset.address !== address ||
    (get('#pages').offsetWidth && get('#maps').dataset.active !== company)
  ) {
    draw()
    get('[data-company="' + company + '"] .print-site.chosen').focus({ preventScroll: true })
  }
})
get('#choose').addEventListener('submit', (e) => {
  e.preventDefault()
  void openDeal(seed.valueAsNumber)
})
filter.addEventListener('change', () => {
  void openDeal(selected()[0]!)
})
clock.addEventListener('input', () => {
  time = clock.valueAsNumber
  draw()
})
document.addEventListener('click', (event) => {
  const target = (event.target as Element).closest<HTMLButtonElement>('button[data-a]')
  const a = target?.dataset.a
  if (!a || !target) return
  if (a === 'close') return dialog.close()
  if (a === 'guide') return guide()
  if (a === 'prev' || a === 'next') {
    const list = selected()
    return void openDeal(list[(current + (a === 'prev' ? -1 : 1) + list.length) % list.length]!)
  }
  if (!city) return
  if (a === '!print') return window.print()
  const [act = '', arg = '', side] = a.split(':')
  if (act === '!see') {
    dialog.close()
    time = tick(Number(arg))
    draw()
    clock.focus()
    return
  }
  if (act === 'jump' || act === 'company') {
    if (act === 'jump') time = Number(arg)
    else company = arg as Company
    draw()
    get('[data-a="' + a + '"]').focus({ preventScroll: true })
    return
  }
  const owner = target.closest<HTMLElement>('[data-company]')?.dataset.company as
    | Company
    | undefined
  if (owner) company = owner
  if (owner && act === '?folio') {
    address = arg
    draw()
    get('[data-company="' + owner + '"] [data-a="' + a + '"]').focus({ preventScroll: true })
    return
  }
  const s = city[company]
  if (act === '?closing') return open('Closing statement', closingReport(s))
  if (act === '?statement')
    return open(
      'Year ' + arg + ' accounts',
      annual(s, Number(arg)) + btn('?closing', 'Closing statement', 'link'),
    )
  const view = snapshot(s, time)
  if (act === '?report' && time) return open(...report(view))
  if (act === '?forecast' || act === '?calendar' || act === '?report') {
    const [title, rows] = forecastPanel(view, Number(arg))
    return open(title, rows + (time ? btn('?report', 'Back to fire report', 'link') : ''))
  }
  if (!['?folio', '?plot', '?district'].includes(act)) return
  if (plots.includes(arg)) address = arg
  if (act === '?plot') return open(...plotHistory(s, address))
  if (act === '?district') return open(address + ' · Neighborhood', district(s, address))
  return open('Deal ' + deal + ' · City record', folio(s, address, side))
})
void openDeal(first)
