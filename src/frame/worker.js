// The offline worker. plugin.ts fills in BUILD when the game is built and writes the result to dist/sw.js.
const { version, files } = BUILD
const scope = self.registration.scope
// Every game on hamorjoshua.github.io can see every other game's caches. The address in the name keeps them apart.
const cacheName = `game:${scope}:${version}`
const address = (path) => new URL(path, scope).href
const urls = files.map(address)
const index = address('index.html')

const mine = (key) => key.includes(`:${scope}:`)
const windows = async () =>
  (await self.clients.matchAll({ includeUncontrolled: true })).filter((c) => c.url.startsWith(scope))

async function deleteOlder() {
  for (const key of await caches.keys()) {
    if (mine(key) && key !== cacheName) await caches.delete(key)
  }
}

async function install() {
  const existed = await caches.has(cacheName)
  const cache = await caches.open(cacheName)
  try {
    await cache.addAll(urls.map((url) => new Request(url, { cache: 'reload' })))
  } catch (error) {
    // A failed download would otherwise leave an empty cache behind.
    if (!existed) await caches.delete(cacheName)
    throw error
  }
}

async function activate() {
  // During an update the open window may still need the old files, so they are left for clean() to delete.
  if (!(await windows()).length) await deleteOlder()
  await self.clients.claim()
}

// Each page asks for this once it has loaded. Older caches stay while a second window may be using them,
// and while a newer version is on its way in, because from here the newer cache would look out of date.
async function clean() {
  if ((await windows()).length > 1 || self.registration.installing || self.registration.waiting) return
  await deleteOlder()
}

// caches.match reads without creating. caches.open here could bring a deleted cache back.
const stored = async (url, request) => (await caches.match(url, { cacheName })) ?? fetch(request)

async function fromAnyVersion(url, request) {
  for (const key of (await caches.keys()).filter(mine)) {
    const found = await caches.match(url, { cacheName: key })
    if (found) return found
  }
  return fetch(request)
}

self.addEventListener('install', (event) => event.waitUntil(install()))
self.addEventListener('activate', (event) => event.waitUntil(activate()))
self.addEventListener('message', (event) => {
  if (event.data === 'activate-update') event.waitUntil(self.skipWaiting())
  if (event.data === 'clean-caches') event.waitUntil(clean())
})
self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = request.url.split('#')[0]
  if (request.method !== 'GET' || !url.startsWith(scope)) return
  if (request.mode === 'navigate') event.respondWith(stored(index, request))
  else if (urls.includes(url)) event.respondWith(stored(url, request))
  // A window opened before an update can still ask for the previous version's hashed files.
  else if (url.startsWith(address('assets/'))) event.respondWith(fromAnyVersion(url, request))
})
