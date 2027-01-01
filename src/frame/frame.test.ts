import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { changed } from './tools.ts'

const here = import.meta.dirname

test('this copy of the frame matches its seal', () => {
  assert.deepEqual(changed(here), [], 'The frame was changed in this game alone. See "Changing the frame" in src/frame/README.md.')
})

test('no game stylesheet brings the rubber band back', () => {
  const styles = readdirSync(join(here, '..'), { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.css'))
  for (const file of styles) {
    const css = readFileSync(join(here, '..', file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    const rule = css.match(/overscroll-behavior(-y|-block)?\s*:\s*(auto|contain)[^;}]*/)
    assert.equal(rule, null, `src/${file} has "${rule?.[0]}". Only "none" stops the bounce on iPhone. See src/frame/FIXES.md.`)
  }
})

/* The worker runs here against stand-ins for the browser's caches and windows. */

const origin = 'https://hamorjoshua.github.io'

type Handler = (event: object) => void

class Browser {
  caches = new Map<string, Map<string, string>>()
  offline = false

  /** Build `version` of the game at `path`, and give back a running worker for it. */
  worker(path: string, version: string, files = ['index.html', `assets/${version}.js`]) {
    const scope = `${origin}/${path}/`
    const handlers: Record<string, Handler> = {}
    const windows: { url: string }[] = []
    const registration: { scope: string; installing?: object; waiting?: object } = { scope }
    const stores = this.caches
    const browser = this
    const fetch = async (request: { url: string } | string) => {
      if (browser.offline) throw new TypeError('offline')
      return `network:${typeof request === 'string' ? request : request.url}`
    }
    const caches = {
      keys: async () => [...stores.keys()],
      has: async (key: string) => stores.has(key),
      delete: async (key: string) => stores.delete(key),
      open: async (key: string) => {
        if (!stores.has(key)) stores.set(key, new Map())
        const store = stores.get(key)!
        return {
          addAll: async (requests: { url: string }[]) => {
            if (browser.offline) throw new TypeError('offline')
            for (const { url } of requests) store.set(url, `${version}:${url}`)
          },
        }
      },
      match: async (url: string, { cacheName }: { cacheName: string }) => stores.get(cacheName)?.get(url),
    }
    const self = {
      registration,
      clients: { matchAll: async () => windows, claim: async () => {} },
      skipWaiting: async () => {},
      addEventListener: (name: string, handler: Handler) => (handlers[name] = handler),
    }
    const source = readFileSync(join(here, 'worker.js'), 'utf8').replace('= BUILD', `= ${JSON.stringify({ version, files })}`)
    class Request {
      url: string
      constructor(url: string) {
        this.url = url
      }
    }
    runInNewContext(source, { self, caches, fetch, URL, Request })
    const run = async (name: string, event: object = {}) => {
      let work: Promise<unknown> = Promise.resolve()
      handlers[name]!({ ...event, waitUntil: (p: Promise<unknown>) => (work = p), respondWith: (p: Promise<unknown>) => (work = p) })
      return work
    }
    return {
      windows,
      registration,
      open: () => windows.push({ url: scope }),
      install: () => run('install'),
      activate: () => run('activate'),
      pageLoaded: () => run('message', { data: 'clean-caches' }),
      get: (path: string, mode = 'cors') => run('fetch', { request: { method: 'GET', mode, url: scope + path } }),
    }
  }

  stored(path: string) {
    return [...this.caches.keys()].filter((key) => key.includes(`/${path}/:`)).map((key) => key.split(':').at(-1))
  }
}

test('ten updates taken with the game open leave one version stored', async () => {
  const browser = new Browser()
  for (let n = 1; n <= 10; n++) {
    const worker = browser.worker('Echo', `v${n}`)
    worker.open()
    await worker.install()
    await worker.activate()
    await worker.pageLoaded()
  }
  assert.deepEqual(browser.stored('Echo'), ['v10'])
})

test('an update never touches another game', async () => {
  const browser = new Browser()
  await browser.worker('Grove', 'g1').install()
  await browser.worker('Echo-2', 'e1').install()
  await browser.worker('Echo', 'v1').install()
  const next = browser.worker('Echo', 'v2')
  await next.install()
  await next.activate()
  assert.deepEqual(browser.stored('Echo'), ['v2'])
  assert.deepEqual(browser.stored('Grove'), ['g1'])
  assert.deepEqual(browser.stored('Echo-2'), ['e1'])
})

test('caches left by the older frame are cleared too', async () => {
  const browser = new Browser()
  browser.caches.set(`plimsoll:${origin}/Echo/:abc`, new Map())
  const worker = browser.worker('Echo', 'v1')
  await worker.install()
  await worker.pageLoaded()
  assert.deepEqual(browser.stored('Echo'), ['v1'])
})

test('a failed download leaves nothing behind and the current version still opens', async () => {
  const browser = new Browser()
  const current = browser.worker('Echo', 'v1')
  await current.install()
  browser.offline = true
  await assert.rejects(browser.worker('Echo', 'v2').install())
  assert.deepEqual(browser.stored('Echo'), ['v1'])
  assert.match(String(await current.get('', 'navigate')), /^v1:.*index\.html$/)
})

test('a second window keeps its files until it is the only one', async () => {
  const browser = new Browser()
  await browser.worker('Echo', 'v1').install()
  const next = browser.worker('Echo', 'v2')
  next.open()
  next.open()
  await next.install()
  await next.activate()
  await next.pageLoaded()
  assert.deepEqual(browser.stored('Echo'), ['v1', 'v2'])
  browser.offline = true
  assert.match(String(await next.get('assets/v1.js')), /^v1:/)
  next.windows.pop()
  await next.pageLoaded()
  assert.deepEqual(browser.stored('Echo'), ['v2'])
})

test('a version still downloading is not mistaken for an old one', async () => {
  const browser = new Browser()
  const current = browser.worker('Echo', 'v1')
  current.open()
  await current.install()
  await browser.worker('Echo', 'v2').install()
  current.registration.waiting = {}
  await current.pageLoaded()
  assert.deepEqual(browser.stored('Echo'), ['v1', 'v2'])
})

test('a retired worker cannot bring its deleted cache back', async () => {
  const browser = new Browser()
  const old = browser.worker('Echo', 'v1')
  await old.install()
  const next = browser.worker('Echo', 'v2')
  await next.install()
  await next.activate()
  await old.get('index.html')
  assert.deepEqual(browser.stored('Echo'), ['v2'])
})
