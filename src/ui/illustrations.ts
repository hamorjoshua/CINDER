import { kind, kindAt, plots, publicSite, year, type Project, type State } from '../engine/index.ts'
import { lossAt } from '../engine/history.ts'

// The town is printed in five columns. Each new plate holds six 300px views.
// Derive the edition from the address and the recorded event, never the deck.
const architecture = {
  timber: [
    'homes',
    0,
    'Workers’ cottage',
    'Timber merchant’s house',
    'Cottage with an enclosed garden',
  ],
  brick: ['homes', 3, 'Georgian townhouse', 'Brick shop with rooms above', 'Urban terrace'],
  warehouse: [
    'commerce',
    0,
    'Brick warehouse with loading doors',
    'Timber-framed store',
    'Sawtooth warehouse',
  ],
  square: ['commerce', 3, 'Paved marketplace', 'Formal garden', 'Civic monument and benches'],
  cistern: ['waterworks', 0, 'Stone reservoir', 'Pump and stone basin', 'Covered waterworks'],
} as const
const foundations = {
  timber: [0, 'Cottage scaffolding'],
  brick: [1, 'Brick foundations and scaffolding'],
  warehouse: [2, 'Warehouse timbers'],
  square: [3, 'Survey stakes and paving lines'],
  cistern: [4, 'Open stone ring'],
} as const
const vacant = [
  'Blackened foundation',
  'Chimney and rubble',
  'Broken paving',
  'Grass reclaiming the lot',
  'Remains of an industrial yard',
  'Gap between houses',
].map((title, index) => print('vacancies', index, title))
const aged = ['Wildflower meadow', 'Ivy on garden walls', 'Overgrown yard'].map((title, index) =>
  print('waterworks', 3 + index, title),
)

export const vacantLand = [...vacant, ...aged]

function print(plate: string, index: number, title: string) {
  const wide = plate === 'city' || plate === 'ash'
  const columns = wide ? 5 : 3
  const rows = wide ? 5 : 2
  const x = ((index % columns) * 100) / (columns - 1)
  const y = (Math.floor(index / columns) * 100) / (rows - 1)
  return {
    plate,
    index,
    title,
    style: `--print:var(--${plate});--px:${x}%;--py:${y}%;--size:${columns * 100}% ${rows * 100}%`,
  }
}
export type Engraving = ReturnType<typeof print>

export function original(p: string) {
  return print('city', plots.indexOf(p), kind[kindAt(p)]!)
}

export function proposal(id: Project) {
  const [index, title] = foundations[id]
  return print('proposals', index, title)
}

function edition(id: Project, index: number) {
  const [plate, offset, ...names] = architecture[id]
  return print(plate, offset + index, names[index]!)
}

export const designs = (id: Project) => [0, 1, 2].map((index) => edition(id, index))

export function finished(p: string, id: Project, winter: number) {
  const i = plots.indexOf(p)
  return edition(id, ((i % 5) + 2 * Math.floor(i / 5) + winter - 1) % 3)
}

export function ruins(s: State, p: string) {
  const replacement = s.works[p]
  // The old ash sheet depicts five kinds of street. After reconstruction
  // use the appropriate facade instead of the building that once stood here.
  const index =
    replacement === 'warehouse'
      ? 8
      : replacement === 'brick'
        ? 2
        : replacement === 'timber'
          ? 7
          : plots.indexOf(p)
  return print('ash', index, kind[kindAt(p, s.works)] + ' ruins')
}

export function vacancy(s: State, p: string) {
  const loss = lossAt(s, p)
  const i = plots.indexOf(p)
  const key = 3 * ((i % 5) + Math.floor(i / 5)) + 2 * (loss?.round || 0) + (loss?.wave || 0)
  const industrial = ['Y', 'W'].includes(kindAt(p, s.works))
  const first = loss?.demolished ? (key % 2 ? 2 : 5) : industrial ? 4 : [0, 1, 2, 3, 5][key % 5]!
  // The second winter follows the first illustration. Debris is cleared,
  // grass becomes a meadow and machinery disappears into the undergrowth.
  const winters = year(s.round) - year(loss?.round || s.round) + Number(s.phase === 'winter')
  if (winters > 1) {
    if (first === 0 || first === 1) return vacant[3]!
    if (first === 2) return vacant[5]!
    return aged[first === 4 ? 2 : first === 5 ? 1 : 0]!
  }
  return vacant[first]!
}

export function building(s: State, p: string) {
  if (s.phase === 'winter' && s.plans[p]) return proposal(s.plans[p]!)
  if (s.dead.includes(p) && !publicSite(p, s.works)) {
    const loss = lossAt(s, p)
    if (s.phase === 'winter' || (loss && year(loss.round) < year(s.round))) return vacancy(s, p)
    return ruins(s, p)
  }
  const id = s.works[p]
  if (!id) return original(p)
  const signed = s.winters.filter((w) => w.after < s.round && w.projects[p]).at(-1)
  return finished(p, id, year(signed?.after || 8))
}

export function detail(art: Engraving) {
  return `<span class="tile engraving" role="img" aria-label="${art.title}" style="${art.style}"></span>`
}

const objects = {
  dividend: 'Dividend certificate with a sailing ship and a gold seal',
  commission: 'Municipal commission with a drawing of the town hall',
  annual: 'Annual insurance statement, quill and spectacles',
  winter: 'Winter ledger of building plans',
}
export type Illustration = keyof typeof objects
export function vignette(id: Illustration) {
  return `<span class="vignette ${id}" role="img" aria-label="${objects[id]}"></span>`
}

const scenes = {
  prosperous: 'A shareholder receives her dividend in the counting house',
  insolvent: 'The clerk beside an empty cash box',
  rebuilt: 'Neighbors gather at the pump on a rebuilt street',
  neglected: 'A pedestrian passes abandoned lots and a boarded shop',
}
export function scene(id: keyof typeof scenes) {
  return `<span class="scene-print ${id}" role="img" aria-label="${scenes[id]}"></span>`
}
