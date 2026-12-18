# CINDER

*Insure a city. Decide what burns.*

Insure buildings in a five-by-five city. The third policy ends your draw, so selling more coverage can leave you with fewer crews when the wind changes.

**Playable prototype · Revision 0.2** · Solo, portrait first, with a wider two-column layout for desktop.

Write policies, draw response cards and direct crews across eight incidents. Select a crew and tap a threatened building. Check the next wave and estimated claims before committing. Standard checks solvency and live policies. **City charter** also requires 16 surviving buildings. **Drought** cuts emergency water to one unit per incident. On city charter deal **0** the planner finishes with exactly 16 standing.

## Play

Use Node.js 22.18 or later. From the repository root, run `npm ci` and `npm run dev`. Open the local address Vite prints. The book opens the rules, the ledger shows your actions and deal number, and the circular arrow starts another game. Undo revises selections until a draw or commitment.

Progress saves locally after each action. **New game** replaces the current save and lets you enter a deal number from 0 to 4294967295 or leave it blank. The opening deck is fixed. The number controls the subsequent shuffles. Repeat the same actions to reproduce the same draws.

## Build and install

Run `npm run build` and `npm run preview` to test the production build. Serve `dist/` over HTTPS or localhost for offline play. After the first online load completes, reopen offline to check the cache. In Safari on iPhone, use Share → Add to Home Screen. Each installation keeps its own save. Load an available update from the banner.

The project follows the TypeScript and Vite layout of PLIMSOLL, HARGREAVES and KUKULCAN. The pure rules live in `src/engine/`, the interactive board and save handling in `src/ui/`, and the manifest, scoped service worker and update code in `src/frame/`. The build generates icons and iPhone launch images from `public/icon-512.png`. Both fonts and their licenses ship locally. All asset paths are relative to the app.

The Pages workflow builds and tests pushes to `main` and supports a manual run. Select GitHub Actions as the Pages source before publishing.

## Artwork

The city and its ruins share the same five-by-five grid. Each plot uses the same coordinates before and after a fire. The crew and equipment buttons use the first two rows of the stock sheet.

The service worker caches the illustrations in `public/art/` for offline play. The production build checks the Apple touch icon, browser icon, manifest icons, launch screens and their cache entries before deployment.

## Verify the rules

- `npm test` checks the game engine against recorded plays and verifies Python-compatible seeded shuffles across a save and reload.
- `python3 -m unittest discover` runs the Python replay and trial tests.
- `python3 scripts/export_fixtures.py` regenerates `test/fixtures.json` from the Python player. Review any differences before committing them.
- `npm run balance` runs the full Python shuffle study. The app itself needs no Python process.

## Design and evidence

- [Rules and turn sequence](DESIGN.md)
- [Eight-incident walkthrough](DESIGN.md#a-season-you-can-replay)
- [An alternative ending that saves one more building](DESIGN.md#the-city-charter)
- [Shuffle trials and limitations](DESIGN.md#shuffle-trials)
- [Adaptive player, replay tests and reproducible results](TRIALS.md)
