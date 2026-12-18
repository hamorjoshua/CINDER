# CINDER shuffle trials

**The adaptive player passed all 10,000 standard inspections. Only 1,682 of those wins left 16 buildings standing.** When the city charter made those buildings part of the objective, the player met both requirements 8,088 times.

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

## Reproduce

From the repository root use Python 3.12 with its standard library.

~~~sh
python3 -m unittest -v
python3 trials.py --seed 0
python3 trials.py --seed 0 --mode "planner charter"
python3 trials.py --seed 129 --mode "dispatch only"
python3 trials.py --count 10000
FULL_TRIALS=1 python3 -m unittest -v
~~~

The last command compares a fresh run against [results.json](results.json). Each strategy resets a local random generator for each seed from 0 to 9,999. Surviving cards enter the discard in draw order. Only refills shuffle. Different policy sales, losses or purchases can change what gets shuffled, even on the same seed. In the trace, a dollar sign marks a purchased unit of emergency water.

[city.py](city.py) resolves the deck, sales, simultaneous heat, claims, office and equipment. [player.py](player.py) contains the controls and search. [test_replays.py](test_replays.py) checks the £9 ledger, £6 charter fork, cooperage alternative, firebreaks, surveyors, cistern reuse, information boundary and the seed 129 reversal.
