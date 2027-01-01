import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { HtmlTagDescriptor, Plugin } from 'vite'

export type Game = {
  /** Full title, shown in the browser tab. */
  name: string
  /** The name under the home-screen icon. */
  shortName: string
  description: string
  /** The header's colour. iOS also shows it behind the status bar, so the two have to match. */
  bar: string
  /** The page's background colour. */
  paper: string
}

const icons = { 'icon-192.png': 192, 'icon-512.png': 512, 'maskable-512.png': 512, 'apple-touch-icon.png': 180 }

const escape = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')

export function frame(game: Game): Plugin {
  let publicDir = 'public'

  const manifest = JSON.stringify({
    name: game.name,
    short_name: game.shortName,
    description: game.description,
    start_url: './',
    scope: './',
    display: 'standalone',
    orientation: 'portrait',
    theme_color: game.bar,
    background_color: game.bar,
    icons: ['icon-192.png', 'icon-512.png', 'maskable-512.png'].map((file) => ({
      src: './' + file,
      sizes: file === 'icon-192.png' ? '192x192' : '512x512',
      type: 'image/png',
      purpose: file.startsWith('maskable') ? 'maskable' : 'any',
    })),
  })

  /** Launch screens are named by size, such as 393x852@3.png, and matched to the phone by that name. */
  function launchScreens(): HtmlTagDescriptor[] {
    const dir = join(publicDir, 'launch')
    if (!existsSync(dir)) return []
    return readdirSync(dir).flatMap((file) => {
      const size = file.match(/^(\d+)x(\d+)@(\d)\.png$/)
      if (!size) return []
      const [w, h, scale] = size.slice(1).map(Number) as [number, number, number]
      const media = [
        `(device-width: ${Math.min(w, h)}px)`,
        `(device-height: ${Math.max(w, h)}px)`,
        `(-webkit-device-pixel-ratio: ${scale})`,
        `(orientation: ${w < h ? 'portrait' : 'landscape'})`,
      ].join(' and ')
      return [{ tag: 'link', attrs: { rel: 'apple-touch-startup-image', href: './launch/' + file, media } }]
    })
  }

  return {
    name: 'game-frame',
    config: () => ({ base: './' }),
    configResolved(config) {
      publicDir = config.publicDir
    },
    configureServer(server) {
      server.middlewares.use('/manifest.webmanifest', (_request, response) => {
        response.setHeader('Content-Type', 'application/manifest+json')
        response.end(manifest)
      })
    },
    buildStart() {
      for (const [file, size] of Object.entries(icons)) {
        const path = join(publicDir, file)
        if (!existsSync(path)) this.error(`public/${file} is missing. It should be a ${size} × ${size} PNG.`)
        const png = readFileSync(path)
        const [w, h] = [png.readUInt32BE(16), png.readUInt32BE(20)]
        if (w !== size || h !== size) this.error(`public/${file} is ${w} × ${h}. It should be ${size} × ${size}.`)
      }
    },
    transformIndexHtml: {
      order: 'post',
      handler: () => [
        // viewport-fit=cover and black-translucent let the page draw behind the status bar. frame.css relies on both.
        meta('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover'),
        meta('apple-mobile-web-app-status-bar-style', 'black-translucent'),
        meta('mobile-web-app-capable', 'yes'),
        meta('apple-mobile-web-app-capable', 'yes'),
        meta('apple-mobile-web-app-title', game.shortName),
        meta('theme-color', game.bar),
        meta('description', game.description),
        link('icon', './icon-192.png'),
        link('apple-touch-icon', './apple-touch-icon.png'),
        link('manifest', './manifest.webmanifest'),
        { tag: 'title', children: escape(game.name) },
        // Inline, so the first thing painted is already the right colour.
        { tag: 'style', children: `:root{--bar:${game.bar};--paper:${game.paper}}html,body{background-color:${game.bar}}` },
        ...launchScreens(),
      ],
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'manifest.webmanifest', source: manifest })
    },
    writeBundle(options) {
      const out = options.dir!
      const files = readdirSync(out, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => join(entry.parentPath, entry.name).slice(out.length + 1).replaceAll('\\', '/'))
        // iOS fetches the launch screens itself when the game is added to the home screen.
        .filter((file) => file !== 'sw.js' && !file.startsWith('launch/'))
        .sort()
      const hash = createHash('sha256')
      for (const file of files) hash.update(file).update(readFileSync(join(out, file)))
      const build = JSON.stringify({ version: hash.digest('hex').slice(0, 12), files })
      const worker = readFileSync(new URL('./worker.js', import.meta.url), 'utf8')
      writeFileSync(join(out, 'sw.js'), worker.replace('= BUILD', () => '= ' + build))
    },
  }
}

const meta = (name: string, content: string): HtmlTagDescriptor => ({ tag: 'meta', attrs: { name, content } })
const link = (rel: string, href: string): HtmlTagDescriptor => ({ tag: 'link', attrs: { rel, href } })
