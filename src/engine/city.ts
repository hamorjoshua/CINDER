import charter from './campaign.json' with { type: 'json' }
import type { State } from './index.ts'

export const columns = 'ABCDE'
export const plots = Array.from(
  { length: 25 },
  (_, i) => columns[i % 5] + String(1 + Math.floor(i / 5)),
)
export const map: Record<string, string> = Object.fromEntries(
  plots.map((p, i) => [p, 'CYBTBBBCYCYCCTTCBYBBBYCCT'[i]!]),
)
export const kind: Record<string, string> = {
  C: 'Cottage',
  B: 'Brick',
  Y: 'Yard',
  T: 'Terrace',
  W: 'Warehouse',
}
export const rate: Record<string, number> = { C: 1, B: 2, Y: 3, T: 3, W: 4 },
  claim: Record<string, number> = { C: 3, B: 5, Y: 8, T: 9, W: 12 }

export const projects = charter.projects
export type Project = keyof typeof projects
export type Works = Record<string, Project>
export function kindAt(p: string, works?: Works) {
  const site = works?.[p]
  return site ? projects[site].kind : map[p]!
}
export function publicSite(p: string, works: Works) {
  return works[p] === 'square' || works[p] === 'cistern'
}
// Public works stop heat like empty lots. Only the buildings outside "dead"
// can carry a policy, while the civic award counts both kinds of development.
type City = Pick<State, 'dead' | 'works'>
export const standing = (s: Pick<State, 'dead'>) => plots.length - s.dead.length
export const publicCount = (s: City) => s.dead.filter((p) => publicSite(p, s.works)).length
export const occupied = (s: City) => standing(s) + publicCount(s)

const dirs: Record<string, [number, number]> = {
  North: [0, -1],
  East: [1, 0],
  South: [0, 1],
  West: [-1, 0],
}
function neighbor(p: string, d: string) {
  const [x, y] = dirs[d]!
  return (columns[columns.indexOf(p[0]!) + x] || '-') + String(Number(p[1]) + y)
}
export const adjacent = (p: string, q: string) =>
  Object.keys(dirs).some((d) => neighbor(p, d) === q)
export function saleable(s: State, p: string) {
  return (
    Object.hasOwn(map, p) &&
    !s.dead.includes(p) &&
    !s.insured.includes(p) &&
    (!s.insured.length ||
      s.insured.some((q) => adjacent(p, q)) ||
      Object.entries(s.works).some(([q, project]) => project === 'square' && adjacent(p, q)))
  )
}
export const resistance = (p: string, works?: Works) =>
  Number(['B', 'T'].includes(kindAt(p, works)))
// A built cistern protects every adjacent building, independently of the
// portable cistern card. Both reach across the avenue like a water cart.
export const supply = (p: string, works?: Works) =>
  works
    ? Object.entries(works).filter(([q, project]) => project === 'cistern' && adjacent(p, q)).length
    : 0
export function needs(heat: Record<string, number>, works?: Works) {
  const need: Record<string, number> = {}
  for (const [p, value] of Object.entries(heat)) {
    const required = value - resistance(p, works) - supply(p, works)
    if (required > 0) need[p] = required
  }
  return need
}
export type Route = { from: string; to: string; heat: number }
// Keep the individual hits for the illustrated arrows, including those stopped
// at a firebreak. The rules sum only hits on surviving plots.
export function routes(burned: string[], wind: string) {
  const paths: Route[] = []
  for (const p of burned)
    for (const d of Object.keys(dirs)) {
      const q = neighbor(p, d)
      if (!Object.hasOwn(map, q)) continue
      const crossing = (p[0] === 'C' && q[0] === 'D') || (p[0] === 'D' && q[0] === 'C')
      if (crossing && p[1] !== '3') continue
      const [x, y] = dirs[d]!,
        [wx, wy] = dirs[wind]!
      const dot = x * wx + y * wy
      if (dot >= 0) paths.push({ from: p, to: q, heat: 1 + dot })
    }
  return paths
}
export function combined(paths: Route[], dead: string[]) {
  const heat: Record<string, number> = {}
  for (const { to, heat: n } of paths) if (!dead.includes(to)) heat[to] = (heat[to] || 0) + n
  return heat
}
export function spread(burned: string[], dead: string[], wind: string) {
  return combined(routes(burned, wind), dead)
}

// Follow legal chains of future sales, one street at a time. This is a
// geographic ceiling only. It assumes no subsequent losses or spending limits.
export function policyReach(s: Pick<State, 'insured' | 'dead' | 'works'>, lost: string[] = []) {
  const dead = new Set([...s.dead, ...lost])
  const standing = plots.filter((p) => !dead.has(p))
  const live = s.insured.filter((p) => !dead.has(p))
  const roots = [...live, ...plots.filter((p) => s.works[p] === 'square')]
  const distance = new Map(roots.map((p) => [p, 0]))
  if (!live.length) {
    // As with saleable(), a company with no policies may start anywhere.
    for (const p of standing) distance.set(p, 1)
  } else {
    const queue = roots.slice()
    for (let i = 0; i < queue.length; i++) {
      const p = queue[i]!
      for (const d of Object.keys(dirs)) {
        const q = neighbor(p, d)
        if (!Object.hasOwn(map, q) || dead.has(q) || distance.has(q)) continue
        distance.set(q, distance.get(p)! + 1)
        queue.push(q)
      }
    }
  }
  const isolated = standing.filter((p) => !distance.has(p))
  return { distance, isolated, count: standing.length - isolated.length, standing: standing.length }
}
