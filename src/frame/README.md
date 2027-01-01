# The frame

This folder is everything a game needs around it to run as an app on a phone: installing, playing offline, taking updates, and fitting the iPhone's screen. It is the same in every game, and it knows nothing about any of them. [FIXES.md](FIXES.md) records each problem it solves and why it is solved that way.

## What a game supplies

| Where | What |
| --- | --- |
| `vite.config.ts` | The title, the name under the icon, a description, the header colour (`bar`) and the page colour (`paper`) |
| `index.html` | `#app`, holding a `header`, a `main` and, if wanted, a `footer` |
| `src/main.ts` | A call to `start()` before anything is drawn |
| `public/` | `icon-192.png`, `icon-512.png`, `maskable-512.png` and `apple-touch-icon.png` (180 × 180). The build stops if one is missing or the wrong size |
| `public/launch/` | Launch screens named by size, such as `393x852@3.png`. Optional |

The frame writes the rest of the page's head, the manifest and the offline worker. Dropping files into `public/` or importing them from `src/` is enough to make them work offline.

## Living inside it

- **`main` is the part that scrolls.** The page itself never does. A game that fits the screen can set `overflow: hidden` on `main`.
- **Padding goes on what is inside `header`, `main` and `footer`.** Their own padding keeps them clear of the status bar, the home indicator and the rounded corners, so the frame's rules win over a game's.
- **A bar at the bottom belongs in `footer`.** With `position: fixed`, iOS can cut it off.
- **Popups are `<dialog>` elements.** They already stay clear of the screen's edges.
- **`overscroll-behavior` is always `none`.** A test fails if a game's stylesheet sets `contain` or `auto`, because either one brings the bounce back in that panel.
- **`html` and `body` stay the header's colour.** iOS tints the status bar with it. Paint `main` instead. A test fails if a game's stylesheet gives either one a background.
- **Saved data needs the game's name in its key**, such as `echo:save`. Every game on `hamorjoshua.github.io` shares one `localStorage`.
- **A game saves as it is played.** Loading an update reloads the page.

The colours are available in CSS as `var(--bar)` and `var(--paper)`. The safe areas are `--t`, `--r`, `--b` and `--l`, and `--top` is the status bar plus the buffer.

`check.ts` draws the page that stands in for a game before there is one. Removing its two lines from `src/main.ts` removes it from the build.

## Changing the frame

The folder is sealed so that copies cannot quietly drift apart. `seal.json` holds a version number and a fingerprint of each file, and `npm test` fails if the two disagree. A game's own needs belong in the game. When the frame itself needs a fix:

1. The change is made here, with an entry in `FIXES.md` and a test if one is possible.
2. `npm run frame -- seal` accepts it as the next version.
3. `npm run frame -- copy ../Grove ../Loop` puts it into other games checked out alongside this one. It refuses to overwrite a newer version or an unsealed change.

`npm run frame -- check` prints the version a game is on.

## Moving an older game onto it

The seven TypeScript games with `src/frame/` already (PLIMSOLL, HARGREAVES, KUKULCAN, QUORUM, LANDFALL and LIMELIGHT, and CINDER before it moved) are the closest. This version differs from theirs in four ways:

- `theme`, `background` and `cachePrefix` are gone. `bar` and `paper` replace the first two. Caches are now named by address, and the old ones are found and deleted.
- `index.html` no longer carries the head tags or the `#game-update` element.
- `header` now owns the status bar's space, so a coloured strip added to cover it can go.
- `main` scrolls in a browser tab as well as in the installed game.

CINDER, CASTOR and ARCHIMEDES have moved.
