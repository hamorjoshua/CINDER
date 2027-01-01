# CINDER

*Insure a city. Decide what burns.*

Insure buildings in a five-by-five city. The third policy ends your draw, so selling more coverage can leave you with fewer crews when the wind changes.

**Three years or one season** · Solo, portrait first, with a two-column layout for desktop.

A fresh installation opens the **[three-year campaign](CAMPAIGN.md)**. Play eight incidents each in Crosswinds, Original and High Summer. Keep your cash, surviving buildings, equipment and deck. After each of the first two inspections, three contracts expire. Rebuild a neighborhood, install a cistern or leave a gap to stop next year’s fire.

**Choose your terms in winter 1.** Keep the unrestricted campaign, sign the **Shareholders’ Dividend** for £50 at closing or accept the **Rebuilding Commission** for 16 surviving buildings. Every company must stay solvent and hold 10, 11 and 12 policies at its annual inspections. The separate civic distinction counts 16 occupied plots, including public works.

**Try reconstruction now.** Open **New game → Three years → Try the first winter**. Select D5 and propose a warehouse, then a cistern. Compare your last two plans on the same map. **With crews** opens six deal 16 histories. **Take over this dispatch** lets you decide where to spend the last £2 water order. Choose **City record → See the neighborhood** to follow the site from cottage to firebreak to rebuilt street, or print the city you created.

**Change one decision.** In **Three years**, choose **Compare two cities** for the original pair and the contract pair on deal 0. **Change one lot** lets you take over either company in winter 2 on deals 47 and 86. Inspect both outcomes or play the last eight fires yourself. The [contract study](COMMISSION.md) explains how to reproduce each one.

**Try a dispatch.** Choose **Three years → Two water orders · Deal 1078**. The wind is blowing north. Your two warehouses stand near an uninsured cottage, and you have no crews in hand. Decide where the last two water orders go. Compare the bill after all three waves and try the same fire again.

## Single-season games

**Crosswinds** opens with two uninsured fires converging on a brick policy. Saving one cottage can protect two policies. The cottage you save ignites again two rounds later. Choose **Original** for the first season, including the seed 129 reversal.

Choose **New game → One season**. Both seasons last eight incidents. **Standard** checks solvency and live policies. **City charter** also requires 16 surviving buildings. **Drought** cuts emergency water to one unit per incident. The same city, prices, crews and inspection targets apply to these three rules.

The **Public confidence** and **Seasonal reserve** experiments each change one part of Standard and have separate saves. Use **Try the Drought opening** in Games & saves to test your own choices before seeing the planner’s approach. The [playtest guide](PLAYTEST.md) covers the optional local export.

## Play

Use Node.js 22.18 or later. From the repository root, run `npm ci` and `npm run dev`. Open the local address Vite prints. The book opens the rules, the ledger shows your actions and deal number, and the circular arrow starts another game. Undo revises selections until a draw or commitment.

Progress saves locally after each action. Existing games resume on their original rules and schedule. **New game** opens Games & saves. Choose a game and enter a deal number from 0 to 4294967295 or leave it blank. Starting replaces only the named save. Standard, City charter and Drought share one single-season save. Use **Other saves** to return to a different game. Tap the season name to reuse your current deal number. The opening deck is fixed. The number controls the subsequent shuffles. Repeat the same actions to reproduce the same draws.

Tap a dotted plot to write a policy. After the draw, select a response and tap a threat. Amber arrows and water needs show what will happen next. A barrier marks a firebreak. Vacancies can be rebuilt in winter. Public squares and built cisterns remain permanent. Scroll the response panel for later sparks or tap the projected balance for claims and lost premium cards.

**Try a decision in under a minute.** Open **New game → Play a decision from a recorded deal**. Choose **The last two buckets** for a choice between reserves and buildings, **The yard at C4** for a wind reversal, or **The western cottages** for Original deal 129. Each starts at a real draw after replaying the earlier orders.

At the end, choose a year or round in **City history** and tap any plot to trace what happened. **Replay from round** lets you change earlier decisions and compare which buildings lived or fell on the two runs. See the [Crosswinds walkthrough](CROSSWINDS.md) for both endings of each decision.

## Build and install

Use `npm run portable` to produce `dist/Cinder.html`. Open the file directly in a desktop browser. It embeds the game, artwork, fonts and licenses. Local file saves depend on browser storage and may not follow a file when you move it.

Run `npm run build` and `npm run preview` to test the production build. Serve `dist/` over HTTPS or localhost for offline play. After the first online load completes, reopen offline to check the cache. In Safari on iPhone, use Share → Add to Home Screen. Each installation keeps its own save. Load an available update from the banner.

The project follows the TypeScript and Vite layout of PLIMSOLL, HARGREAVES and KUKULCAN. The pure rules live in `src/engine/`, the interactive board and save handling in `src/ui/`, and the manifest, service worker, updates and iPhone screen fit in the shared [`src/frame/`](src/frame/README.md). The build generates icons and iPhone launch images from `public/icon-512.png`. Both fonts and their licenses ship locally. All asset paths are relative to the app.

The Pages workflow builds and tests pushes to `main` and supports a manual run. Select GitHub Actions as the Pages source before publishing.

## Artwork

The city and its ruins share the same five-by-five grid. Each plot uses the same coordinates before and after a fire. The crew and equipment buttons use the first two rows of the stock sheet. Winter uses 300-pixel illustrations for six kinds of vacant lot, land returning to grass, five unfinished projects and three editions of each completed property. The address and recorded events determine the art without touching the shuffle. Use **How rebuilding works → Illustrated building guide** to see which design a lot will receive. See the [illustration guide](COMMISSION.md#the-illustrated-record).

The service worker caches the illustrations in `public/art/` for offline play. The production build checks the Apple touch icon, browser icon, manifest icons, launch screens and offline cache entries before deployment. Launch screens stay out of the cache because iOS fetches them itself.

## Verify the rules

- `npm test` checks the game engine against recorded plays and verifies Python-compatible seeded shuffles across a save and reload.
- `python3 -m unittest discover` runs the Python replay and trial tests.
- `python3 scripts/export_fixtures.py` regenerates `test/fixtures.json`, `src/engine/cities.json` and `src/engine/commission-orders.json` from the Python player. Review any differences before committing them.
- `npm run balance` reproduces the Original study. `python3 trials.py --compare` compares both forecasts on 10,000 matched deals across all three rule sets.
- `FULL_TRIALS=1 python3 -m unittest -v` checks both stored studies. `REPLAY_SEEDS=10000 npm test` streams 70,000 Python plays through the TypeScript rules, previews, history and replay controls. Use a smaller count for a quick sample.
- `CAMPAIGN_SEEDS=10000 npm test` adds 360,000 cross-engine plays covering the campaigns, six contract strategies and controls, the isolated experiments, both Drought practice routes, three equal-cost openings and ten first-sale alternatives. The quick default runs 108 of these plus continuations from the recorded winter. Set `CAMPAIGN_START` to change the first seed. These tests use Python 3.12. The built game runs entirely on the device.
- `FULL_CAMPAIGN=1 python3 -m unittest -v test_campaign` checks all six [new matched studies](studies) and the separate first-sale validation sample. See [how to reproduce the experiments](CAMPAIGN.md#reproduce-the-studies).
- `FULL_COMMISSION=1 python3 -m unittest -v test_commission` reproduces the two contract samples and both winter experiments. See [study commands](COMMISSION.md#reproduce-the-evidence) for smaller runs and individual CSV records.
- [Build a study viewer](COMMISSION.md#browse-the-two-companies) to inspect the two specialist companies on any sampled deal, using the original engine and artwork. It is a separate read-only file.
- After `npm run build`, the optional `python3 scripts/check_commission.py` runs Chromium through an offline winter, signing, historical maps and a resumed plan on phones and desktop. See [browser setup](COMMISSION.md#browser-checks).

## Design and evidence

- [The Rebuilding Commission, contract replays and balance](COMMISSION.md)

- [Campaign rules, matched results and limits](CAMPAIGN.md)
- [Drought opening playtest](PLAYTEST.md)
- [Crosswinds forecast and playable decisions](CROSSWINDS.md)
- [Matched seasons and tradeoffs](TRIALS.md#matched-seasons)
- [Rules and turn sequence](DESIGN.md)
- [Original eight-incident walkthrough](DESIGN.md#a-season-you-can-replay)
- [An alternative ending that saves one more building](DESIGN.md#the-city-charter)
- [Shuffle trials and limitations](DESIGN.md#shuffle-trials)
- [Adaptive player, replay tests and reproducible results](TRIALS.md)
