/* Keeps the copies of this folder the same.

   node src/frame/tools.ts check               has this copy been changed since it was sealed?
   node src/frame/tools.ts seal                accept the changes in this copy as the next version
   node src/frame/tools.ts copy ../Grove ...   put this copy into other games */
import { createHash } from 'node:crypto'
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

type Seal = { version: number; files: Record<string, string> }

const here = import.meta.dirname
const readSeal = (dir: string): Seal => JSON.parse(readFileSync(join(dir, 'seal.json'), 'utf8'))

export function digest(dir: string): Seal['files'] {
  const files = readdirSync(dir).filter((file) => file !== 'seal.json')
  return Object.fromEntries(
    files.sort().map((file) => {
      // Git on Windows may rewrite line endings, which is not a change.
      const text = readFileSync(join(dir, file), 'utf8').replaceAll('\r\n', '\n')
      return [file, createHash('sha256').update(text).digest('hex').slice(0, 16)]
    }),
  )
}

/** The names of files that differ from the seal. */
export function changed(dir: string): string[] {
  const [now, sealed] = [digest(dir), readSeal(dir).files]
  return [...new Set([...Object.keys(now), ...Object.keys(sealed)])].filter((file) => now[file] !== sealed[file])
}

function check() {
  const files = changed(here)
  if (files.length) fail(`Changed since version ${readSeal(here).version} was sealed: ${files.join(', ')}`)
  console.log(`Frame version ${readSeal(here).version}, unchanged.`)
}

function seal() {
  if (!changed(here).length) return console.log('Nothing has changed.')
  const next: Seal = { version: readSeal(here).version + 1, files: digest(here) }
  writeFileSync(join(here, 'seal.json'), JSON.stringify(next, null, 2) + '\n')
  console.log(`Sealed as version ${next.version}.`)
}

function copy(games: string[]) {
  check()
  const mine = readSeal(here)
  for (const game of games) {
    const target = resolve(game, 'src/frame')
    if (target === here) continue
    if (!existsSync(resolve(game, 'package.json'))) fail(`${game} is not a game folder.`)
    if (existsSync(join(target, 'seal.json'))) {
      const theirs = readSeal(target)
      if (changed(target).length) fail(`${game} has unsealed changes to its frame. Copying would lose them.`)
      const same = JSON.stringify(theirs.files) === JSON.stringify(mine.files)
      if (!same && theirs.version >= mine.version)
        fail(`${game} already has version ${theirs.version}, and this copy is version ${mine.version}.`)
    }
    rmSync(target, { recursive: true, force: true })
    cpSync(here, target, { recursive: true })
    console.log(`${game}: version ${mine.version}`)
  }
}

function fail(message: string): never {
  console.error(message)
  process.exit(1)
}

if (process.argv[1] === import.meta.filename) {
  const [command, ...games] = process.argv.slice(2)
  if (command === 'check') check()
  else if (command === 'seal') seal()
  else if (command === 'copy' && games.length) copy(games)
  else fail('Expected check, seal, or copy followed by one or more game folders.')
}
