import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createInterface } from 'node:readline'
import {
  initial,
  step,
  outlook,
  projection,
  resume,
  spread,
  type Season,
  type State,
} from '../src/engine/index.ts'
import { replayFrom } from '../src/engine/decisions.ts'
import { review } from '../src/engine/history.ts'

type Fixture = {
  seed: number
  mode: string
  season?: Season
  firebreak?: boolean
  cash: number
  dead: string[]
  win: boolean
  rounds: {
    sales: string[]
    hand: string[]
    buy?: string
    cash?: number
    live?: number
    standing?: number
    waves: {
      need: Record<string, number>
      moves: string[][]
      claims: number
      cost: number
      burned: string[]
      lost: string[]
    }[]
  }[]
}
const label = (f: Fixture) =>
  `Python dispatch ${f.season || 'original'} ${f.mode} deal ${f.seed}${f.firebreak ? ' with break' : ''}`

function checkDraw(s: State, round: Fixture['rounds'][number]) {
  // Firebreaks can cancel every spark. The office then discards the draw
  // inside reveal(), without presenting an empty wave to the player.
  assert.deepEqual(s.history.at(-1)!.draw, round.hand)
  if (round.waves.length) assert.deepEqual(s.hand, round.hand)
  else {
    assert.equal(s.phase, 'office')
    assert.deepEqual(s.hand, [])
    assert.deepEqual(s.discard.slice(-round.hand.length), round.hand)
  }
}

function replayFixture(f: Fixture) {
  let s = initial(f.seed, f.mode, f.season)
  for (const round of f.rounds) {
    for (const p of round.sales) step(s, 'sell:' + p)
    step(s, 'reveal')
    checkDraw(s, round)
    for (const [index, w] of round.waves.entries()) {
      for (const [c, ...targets] of w.moves) {
        for (const p of targets) {
          if (!s.tool) step(s, 'tool:' + c)
          step(s, 'plot:' + p)
        }
      }
      const v = outlook(s)
      assert.deepEqual(v.need, w.need)
      assert.equal(v.claims, w.claims)
      assert.equal(v.paid * 2, w.cost)
      assert.deepEqual([...v.burned].sort(), w.burned)
      assert.deepEqual([...v.lost].sort(), w.lost)
      if (v.cost <= s.cash) assert.deepEqual(v.nextNeed, round.waves[index + 1]?.need || {})
      s = resume(JSON.parse(JSON.stringify(s)))
      step(s, 'commit')
      const record = s.history.at(-1)!.waves.at(-1)!
      assert.deepEqual(record.moves, w.moves)
      assert.equal(record.claims, v.claims)
      assert.equal(record.paid, v.paid)
      assert.equal(record.demo, v.demo)
    }
    if (!s.result) {
      if (round.buy) step(s, 'buy:' + round.buy)
      step(s, 'next')
    }
    if (round.cash != null) assert.equal(s.cash, round.cash)
  }
  assert.equal(s.cash, f.cash)
  assert.deepEqual([...s.dead].sort(), f.dead)
  assert.ok(s.result)
  assert.equal(s.won, f.win)
  const final = structuredClone(s)
  assert.equal(s.history.length, f.rounds.length)
  for (const [i, round] of f.rounds.entries()) {
    const view = review(s, i + 1)
    assert.equal(view.round, i + 1)
    const replay = replayFrom(s, i + 1)
    assert.equal(replay.phase, 'sales')
    assert.deepEqual(replay.sales, round.sales)
    assert.deepEqual(replay.history, s.history.slice(0, i))
    step(replay, 'reveal')
    checkDraw(replay, round)
    assert.deepEqual(s.history[i]!.sales, round.sales)
    assert.equal(s.history[i]!.equipment, round.buy || '')
    if (round.cash != null) {
      assert.equal(view.cash, round.cash)
      assert.equal(view.insured.length, round.live)
      assert.equal(25 - view.dead.length, round.standing)
    }
  }
  assert.deepEqual(s, final)
}

const cases: Fixture[] = JSON.parse(readFileSync(new URL('fixtures.json', import.meta.url), 'utf8'))
for (const f of cases) test(label(f), () => replayFixture(f))

// Stream the long study to avoid a huge fixture file or thousands of test names.
const count = Number(process.env.REPLAY_SEEDS)
if (count > 0)
  test(`Python / TypeScript replay sweep · ${count} matched seeds`, async (t) => {
    assert.ok(Number.isSafeInteger(count))
    const child = spawn('python3', ['scripts/export_fixtures.py', '--sweep', String(count)], {
      stdio: ['ignore', 'pipe', 'inherit'],
      cwd: new URL('..', import.meta.url),
    })
    const closed = once(child, 'close')
    t.after(() => {
      child.kill()
    })
    let plays = 0
    for await (const line of createInterface({ input: child.stdout })) {
      const f: Fixture = JSON.parse(line)
      try {
        replayFixture(f)
      } catch (error) {
        throw new Error(label(f), { cause: error })
      }
      plays++
    }
    assert.equal((await closed)[0], 0)
    assert.equal(plays, count * 7)
  })

test('The avenue has one crossing and sales cannot chain', () => {
  const s = initial(0)
  step(s, 'sell:A2')
  assert.throws(() => step(s, 'sell:A1'))
  assert.equal(spread(['C3'], ['C3'], 'East').D3, 2)
  assert.equal(spread(['C2'], ['C2'], 'East').D2, undefined)
})

test('Cistern placement needs a target and can be cleared before committing', () => {
  const s = initial(0)
  s.pile.unshift('I')
  step(s, 'reveal')
  step(s, 'tool:I')
  step(s, 'plot:E1')
  assert.throws(() => step(s, 'commit'), /cistern/)
  assert.throws(() => step(s, 'plot:B3'), /neighbor/)
  step(s, 'clear')
  step(s, 'tool:I')
  step(s, 'plot:D1')
  step(s, 'plot:E1')
  assert.equal(projection(s).drops.E1, 1)
  step(s, 'commit')
  assert.equal(s.site, 'D1')
})
test('A cart cannot target the same building twice', () => {
  const s = initial(8)
  s.pile.unshift('W')
  for (const a of ['reveal', 'tool:W', 'plot:E1', 'tool:W']) step(s, a)
  assert.throws(() => step(s, 'plot:E1'), /distinct/)
  step(s, 'plot:B3')
  assert.deepEqual(projection(s).drops, { E1: 1, B3: 1 })
})
