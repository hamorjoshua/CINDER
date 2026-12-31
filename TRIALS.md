# CINDER shuffle trials

**On Original, the adaptive player passed all 10,000 standard inspections. Only 1,682 of those wins left 16 buildings standing.** When the city charter made those buildings part of the objective, the player met both requirements 8,088 times.

[Compare Original and Crosswinds on the same seeds](#matched-seasons)

## Results for revision 0.2

Each row uses 10,000 seeds and the same public forecast. R is the reserve engine, H the second brigade and I the cistern.

| Rules | Strategy | Wins |
| --- | --- | ---: |
| Standard | Reference sales and fires, I after round 1 and R after 3 | 2,960 |
| Standard | Reference sales and fires, R after round 3 and H after 4 | 6,328 |
| Standard | Same sales and R/H purchases, search dispatch only | 5,891 |
| Standard | New portfolio, conditional equipment and dispatch search | 10,000 |
| City charter | R/H control, save D5 in round 7 | 1,880 |
| City charter | Same sales and R/H purchases, search dispatch only | 4,777 |
| City charter | Full planner | 8,088 |
| One emergency unit | R/H control | 32 |
| One emergency unit | Full planner | 1,820 |

The four controls match [the published table](DESIGN.md#shuffle-trials). Under one emergency unit, the scripted water failures occurred in rounds 4 through 8 with counts of 7,527, 1,429, 789, 189 and 34 respectively. The script stops when it cannot reproduce a target outcome. The adaptive player resolves actual waves and inspections.

**Why changing dispatch alone can hurt.** Keeping the standard R/H finances and searching just the response lost 437 of the original wins. On seed 129, saving A4 in round 7 interrupts a chain that would have cleared C5. C5 ignites in round 8, and the resulting dispatch loses B1 and misses the inspection. The search sees all waves of the current fire but does not optimize every future incident together.

## What the player changes

The new opening writes D2, then D1 and E4, then E5, then D4 and E2. It leaves the western fire corridor uninsured. Later quotes account for standing buildings, inspection needs, adjacency, the current ignition sites and cash. All standard trials could finish the portfolio with C1 and C2. Under the charter, the player can delay a sale to expose more crews.

After round 3 the player buys R. After round 5 it checks whether a brigade or engine is certain to arrive before the third policy. It can save the £3 price of H when the remaining pile has fewer than three properties and contains one of those crews. The charter policy can also buy H or I late. It infers only the unordered set of cards from exposed draws, discards and purchases.

The first three incidents use the published protection priorities. From round 4, the player searches alternative assignments, demolition targets, emergency purchases and conserving responses through the final wave. It scores affordability, insured losses, cost and buildings lost, weighting property survival more heavily under the charter. It places a cistern at its first target and can reuse it nearby. These choices restrict the search. Perfect results in a sample do not prove guaranteed victory.

The full standard run used 33 different round 6 dispatches and 84 different round 8 dispatches. In 6,135 wins at least four incidents had multiple active waves. The charter player recovered 6,448 control failures and lost 240 control wins. All 1,912 of its failures missed the building target.

## Matched seasons

We played seeds 0 through 9,999 on both schedules under each rule set. [comparison.json](comparison.json) includes every outcome, survival histograms and event totals for all attempts, each season’s wins, and seeds where both seasons won. Counts under “only” are exclusive.

| Rules | Original wins | Crosswinds wins | Both won | Original only | Crosswinds only | Neither |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Standard | 10,000 | 9,832 | 9,832 | 168 | 0 | 0 |
| City charter | 8,088 | 9,102 | 7,346 | 742 | 1,756 | 156 |
| Drought | 1,820 | 9,202 | 1,698 | 122 | 7,504 | 676 |

**How often could a different player preserve the city?** Original left at least 16 buildings on 1,682 Standard wins. Crosswinds did so on 2,257. Of the remaining 7,575 Crosswinds wins, the charter player saved at least 16 and passed the financial inspection on 6,896 of those same seeds (91.0%). Original’s corresponding figure was 6,427 of 8,318 (77.3%). That establishes a lower bound on avoidable civic shortfalls for these deals. The remaining failures could have other solutions.

On 9,090 Crosswinds seeds both objectives passed under their respective strategies. On 8,929 of them, the charter player saved more buildings and finished with less cash. The two strategies can make different sales and see different cards. [Deal 16](CROSSWINDS.md#deal-16--the-last-two-buckets) isolates the final dispatch by fixing the entire earlier game and hand.

### What happened on the same winning seeds

Each cell gives the **Original / Crosswinds** means per completed season on the intersection of wins for that row. Cash is after closing the office. Water is spending in pounds.

| Rules | Pairs | Uninsured rescues | Shielding rescues | Competing second waves | Emergency water | Demolitions | Standing | Cash |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Standard | 9,832 | 6.20 / 7.12 | 0.13 / 3.12 | 0.31 / 1.21 | £11.45 / £12.50 | 1.41 / 1.64 | 13.60 / 14.63 | £12.23 / £12.77 |
| City charter | 7,346 | 9.29 / 10.42 | 0.46 / 3.32 | 0.28 / 1.73 | £16.54 / £20.04 | 1.30 / 1.31 | 17.88 / 17.25 | £4.50 / £5.71 |
| Drought | 1,698 | 5.90 / 8.06 | 0.13 / 2.45 | 0.31 / 0.22 | £9.36 / £10.22 | 1.39 / 1.65 | 13.47 / 13.51 | £12.33 / £13.95 |

[The measurement code](comparison.py) walks each played wave with the policies, crews, placed cistern, cash and emergency supply available at that moment.

- An **uninsured rescue** is a threatened uninsured plot that survives a wave. A later rescue of that plot counts again. Demolition always costs the building.
- A **shielding rescue** is one such rescue where letting that plot burn, with all other decisions fixed, would raise the next wave’s water need at a standing insured neighbor. Combine all hits, apply resistance once and respect the wave limit. Count the source once even if it shields two policies. This measures a physical effect. The player might still have had spare water.
- A **competing second wave** has at least two feasible rescue sets where no affordable assignment can save their union. Enumerate the sets achievable by the actual crews and remaining water, allowing surveyors to reduce immediate claims. Count the wave once. A cart that can cover both one-unit threats removes that particular conflict. This test concerns this wave’s resources and bills. Future inspections can favor one option strongly.

The shared Crosswinds opening accounts for one competing wave on every paired Standard and charter win. The single remaining brigade can save A1 or insured B2. After round 1, competition occurred on **2,999 / 2,053** Standard pairs, **1,936 / 5,399** charter pairs and **518 / 344** drought pairs. Crosswinds produces more later competition under the charter, less under the other two strategies. The charter player reaches the threshold more often, but preserves fewer buildings on average among joint wins.

### Is a failed inspection inevitable?

All 168 Crosswinds Standard losses occurred at the last inspection. We ran a separate rule on **every** seed. In round 7, if B3 is insured and the only live spark is uninsured C4, demolish C4 if possible. Otherwise let it burn and dispatch against the eastbound spread. Keep all other priorities. This uses the public forecast and visible cards.

That rule retained 9,832 wins and recovered all 168 misses. On the 9,832 shared wins it left fewer buildings 455 times, more 358 times and the same count 9,019 times. It reached 16 on 2,267 of its 10,000 wins. [Deal 58](CROSSWINDS.md#deal-58--the-yard-at-c4) demonstrates the demolition branch and deal 109 works without demolition. The observed sample supplies a winning strategy for each tested Standard seed. The study makes no guarantee for other seeds or objectives.

### Players and limits of the comparison

Original uses the published portfolio and opening priorities above. Crosswinds searches dispatch from the first fire. It aims for 6, 8, 9, 10, 10, 10, 12 and 12 policies, avoiding current ignitions when another quote is available. It starts with D2, D1 and E4 and keeps the western route mostly uninsured. It buys R after round 3 and H after round 6 when affordable. Both objectives use the cash-conserving weights in round 3 to make a break at A4. The charter player gives greater weight to survival in the other rounds.

The players see the forecast and visible cards. The shuffle stream starts at the same seed, but choices change the cards in a refill. These results compare strategies adapted to each forecast. They cannot isolate the effect of geography or predict human win rates. Drought in particular is much easier for this Crosswinds strategy. Its one-unit opening saves B1, lets C2 and C3 burn and surveys C3. That breaks the route to the cooperage and changes both the deck and subsequent sales.

The revision 0.2 study counts proposed dispatches before the bill is settled. On 431 Original drought deals that procedure proposed water after earlier claims left less than £2. The old study remains reproducible with `python3 trials.py`. In matched trials and individual traces, the planner checks the cash left before each purchase it can actually reach. If the order would exceed that cash, it searches again with a hard limit. An unpaid claim still ends the run immediately. The correction preserves every published win count. On 21 Crosswinds charter deals, including deal 59, it shifts a failure from paying for the last wave to paying the office.

### Reproduce the matched study

~~~sh
python3 trials.py --compare --count 10000
python3 trials.py --season crosswinds --seed 58
python3 trials.py --season crosswinds --seed 58 --firebreak
python3 trials.py --season crosswinds --seed 0 --mode "planner charter"
python3 scripts/export_fixtures.py
npm test
REPLAY_SEEDS=10000 npm test
~~~

The optional sweep streams six adaptive plays and the Crosswinds Standard firebreak variant for each seed into TypeScript. It checks draws, immediate bills, water, losses, next-wave needs and results. It also reloads assignments and reconstructs every earlier draw from recorded orders. The short suite covers the three playable decisions, a completely blocked incident, a cash shortage and old saves.

## Reproduce the published controls

From the repository root use Python 3.12 with its standard library.

~~~sh
python3 -m unittest -v
python3 trials.py --seed 0
python3 trials.py --seed 0 --mode "planner charter"
python3 trials.py --seed 129 --mode "dispatch only"
python3 trials.py --count 10000
FULL_TRIALS=1 python3 -m unittest -v
~~~

The last command compares fresh runs against [results.json](results.json) and [comparison.json](comparison.json). Each strategy resets a local random generator for each seed from 0 to 9,999. Surviving cards enter the discard in draw order. Only refills shuffle. Different policy sales, losses or purchases can change what gets shuffled, even on the same seed. In the trace, a dollar sign marks a purchased unit of emergency water.

[city.py](city.py) resolves the deck, sales, simultaneous heat, claims, office and equipment. [player.py](player.py) contains the controls and search. [test_replays.py](test_replays.py) checks the £9 ledger, £6 charter fork, cooperage alternative, firebreaks, surveyors, cistern reuse, information boundary and the seed 129 reversal.
