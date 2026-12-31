# CINDER

*Insure a city. Decide what burns.*

Insure buildings in a five-by-five city. The third policy ends your draw, so selling more coverage can leave you with fewer crews when the wind changes.

**Two fire seasons** · Solo, portrait first, with a wider two-column layout for desktop.

**Crosswinds** opens with two uninsured fires converging on a brick policy. Saving one cottage can protect two policies. The cottage you save ignites again two rounds later. Choose **Original** for the first season, including the seed 129 reversal.

Both seasons last eight incidents. **Standard** checks solvency and live policies. **City charter** also requires 16 surviving buildings. **Drought** cuts emergency water to one unit per incident. The same city, prices, crews and inspection targets apply throughout.

## Play

Use Node.js 22.18 or later. From the repository root, run `npm ci` and `npm run dev`. Open the local address Vite prints. The book opens the rules, the ledger shows your actions and deal number, and the circular arrow starts another game. Undo revises selections until a draw or commitment.

Progress saves locally after each action. Older saves resume on Original. **New game** lets you choose a season, rules and a deal number from 0 to 4294967295 or leave it blank. Starting replaces the current save. Tap the season name to reuse your current deal number. The opening deck is fixed. The number controls the subsequent shuffles. Repeat the same actions to reproduce the same draws.

Tap a dotted plot to write a policy. After the draw, select a response and tap a threat. Amber arrows and water needs show what will happen next. A barrier marks a permanent firebreak. Scroll the response panel for later sparks or tap the projected balance for claims and lost premium cards.

**Try a decision in under a minute.** Open **New game → Play a decision from a recorded deal**. Choose **The last two buckets** for a choice between reserves and buildings, **The yard at C4** for a wind reversal, or **The western cottages** for Original deal 129. Each starts at a real draw after replaying the earlier orders.

At the end, choose a round in **City history** and tap any plot to trace what happened. **Replay from round** lets you change earlier decisions and compare which buildings lived or fell on the two runs. See the [Crosswinds walkthrough](CROSSWINDS.md) for both endings of each decision.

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
- `npm run balance` reproduces the Original study. `python3 trials.py --compare` compares both forecasts on 10,000 matched deals across all three rule sets.
- `FULL_TRIALS=1 python3 -m unittest -v` checks both stored studies. `REPLAY_SEEDS=10000 npm test` streams 70,000 Python plays through the TypeScript rules, previews, history and replay controls. Use a smaller count for a quick sample. The app itself needs no Python process.

## Design and evidence

- [Crosswinds forecast and playable decisions](CROSSWINDS.md)
- [Matched seasons and tradeoffs](TRIALS.md#matched-seasons)
- [Rules and turn sequence](DESIGN.md)
- [Original eight-incident walkthrough](DESIGN.md#a-season-you-can-replay)
- [An alternative ending that saves one more building](DESIGN.md#the-city-charter)
- [Shuffle trials and limitations](DESIGN.md#shuffle-trials)
- [Adaptive player, replay tests and reproducible results](TRIALS.md)
