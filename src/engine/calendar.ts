import schedules from './seasons.json' with { type: 'json' }
import charter from './campaign.json' with { type: 'json' }
import type { State } from './index.ts'

export type Season = keyof typeof schedules
export const seasons: Record<Season, string> = { original: 'Original', crosswinds: 'Crosswinds' }
type Forecast = [wind: string, waves: number, sparks: string]
export const forecasts = schedules as Record<Season, Forecast[]>
export const schedule = forecasts.original
export const winds: Record<string, string> = { East: '→', West: '←', South: '↓', North: '↑' }

// A round number is unique across the whole save. Only the display and the
// forecast wrap after eight. The two historical controls remain eight rounds.
const years = [
  { name: seasons.crosswinds, incidents: forecasts.crosswinds },
  { name: seasons.original, incidents: forecasts.original },
  { name: 'High Summer', incidents: charter.summer as Forecast[] },
]
export const year = (round: number) => Math.ceil(round / 8)
export const numberInYear = (round: number) => ((round - 1) % 8) + 1
export const lastRound = (s: State) => (s.mode === 'campaign' ? years.length * 8 : 8)
export const seasonTitle = (s: State, round = s.round) =>
  s.mode === 'campaign' ? years[year(round) - 1]!.name : seasons[s.season]
export const yearSchedule = (s: State, round = s.round) =>
  s.mode === 'campaign' ? years[year(round) - 1]!.incidents : forecasts[s.season]
export const forecast = (s: State, round = s.round) =>
  yearSchedule(s, round)[numberInYear(round) - 1]!
export const roundLabel = (s: State, round = s.round) =>
  s.mode === 'campaign' ? `Y${year(round)} · R${numberInYear(round)}` : 'Round ' + round
export const inspection = (s: State) =>
  s.mode === 'campaign' ? charter.targets[year(s.round) - 1]! : 4 + Math.ceil(s.round / 2) * 2
export const inspectionDue = (s: State) => s.round % (s.mode === 'campaign' ? 8 : 2) === 0
export const waterAllowance = (mode: string) =>
  mode === 'reserve' ? charter.reserve : mode === 'drought' ? 1 : 2
