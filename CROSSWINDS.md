# Crosswinds

**A firebreak can cost a building. Keeping a building can cost a district.**

Both seasons use the [same city and accounts](DESIGN.md#the-city). The wind, the addresses that catch and the order in which those addresses recur are the only changes to the fire season. Each forecast has 24 scheduled sparks and the same wave limits. A spark on an empty lot dies there.

A new device opens on Crosswinds as year one of the [campaign](CAMPAIGN.md). For the walkthroughs below, tap the season name, select **One season** and choose Crosswinds or **Original** with the same deal number. **New game** also lets you select a rule set or take over a recorded decision. These are ordinary Standard deals with their earlier orders replayed. The number alone determines the shuffle stream. Getting the same hand also requires the same earlier choices.

## Read the board

- Shields identify policies. Dots mark possible sales. The sales forecast assumes every spark burns. Tap a plot to see premiums, claims, resistance and later scheduled sparks.
- During dispatch a flame shows water assigned and water needed. A drop marks a rescue. Amber arrows point to the next wave. Multiple arrows can combine before resistance applies. A blue stop marks heat meeting a firebreak. Grand Avenue permits fire across columns C and D only at C3–D3.
- Change an assignment to see the new water needs, a green **Safe** where a threat disappeared, and any later sparks this wave would cancel. Even a rescued building can face another wave. With no response selected, tap the plot for the heat calculation.
- Tap the projected cash beside **Commit wave** for an itemized bill. The projected balance pays this wave’s claims and water first. A lost policy also removes its future premium card. Renewals, overhead and inspections follow the last wave.
- On the ruins, a barrier gives the round lost. **×** indicates demolition. **Out** marks a spark stopped by a previous loss.

## Eight incidents

| Round | Wind toward | Waves | Sparks | Decision |
| --- | --- | ---: | --- | --- |
| 1 | South | 2 | B1, C2 | Both fires hit insured B2. Uninsured C2 also threatens C3. Save the source, or hold crews for two policies. C2 is on the round 3 forecast. |
| 2 | West | 3 | B4, E2 | B4 can ignite A4, B3 and B5. E2 sends two heat into D2, a lucrative early sale with an £8 claim. |
| 3 | East | 3 | A4, B2, C2, D5 | A4 opens the western route through B4 and A3. A demolition there also blocks the north wind in round 5 and the spark in round 6. D5 threatens the E5 terrace across town. |
| 4 | West | 3 | A2, C4, E1 | C4 can reach B4, C3 and C5 together. A2 exposes A3 while E1 threatens D1 and E2. Buying the reserve engine after round 3 lets it cover the yard alone. |
| 5 | North | 3 | A5, C1 | A5 reaches A4 and B5. The state of A4 determines whether fire can climb the western edge. C1 can light B1 if it survived the opening. |
| 6 | South | 3 | A4, B4, E4 | B4 can ignite B5 and C4. On the other side of the avenue, E4 points at E5. Equipment bought now takes cash out of the final two rounds. |
| 7 | East | 4 | A3, B1, C4, D5 | With the corridor intact, A3 → B3 → C3 → D3 crosses the avenue on wave four. At C4 the avenue blocks the eastward hit, but both cottages beside the yard remain exposed. |
| 8 | West | 4 | A3, B5, C4, E5 | C4 and B5 combine for three heat at brick B4. B4 needs two water and can carry fire to B3. Without C4 the single side hit from B5 is harmless to B4. The expensive E5 claim competes for the same water. |

### A profitable uninsured rescue

Start Crosswinds on Standard. **Sell nothing** in the opening. The draw is S, D3, B, E1, E, B2. Try these two approaches.

| Wave 1 | Wave 2 | Policies | Cash after office | Standing |
| --- | --- | ---: | ---: | ---: |
| Engine at C2 | Brigade at B2 | 5 | £10 | 23 |
| Hold every crew | Engine at B2, brigade and one emergency unit at C3 | 5 | £8 | 22 |

Saving C2 cancels two water at C3 and cuts B2’s need from two to one. Both policies survive either way. The engine at C2 keeps £2 in reserve and a cottage standing. It also leaves that cottage available to ignite in round 3.

## Deal 16 · The last two buckets

Choose **New game → Play a decision from a recorded deal → The last two buckets** to take over at the last draw. Or play Crosswinds Standard deal 16 from the start with these orders. Each slash separates waves. £2 means one emergency unit. The last column includes any purchase.

| Round | Write | Dispatch | Buy | Cash |
| --- | --- | --- | --- | ---: |
| 1 | D2 | £4 at C2 / brigade at B2 | — | £7 |
| 2 | D1, E4 | Engine at E2, £2 at B4 | — | £6 |
| 3 | E5 | £2 at B2, demolish A4 / cart at C3 and E5 | Reserve engine | £3 |
| 4 | D4 | Reserve engine at C4, £2 each at A2 and E1 | — | £3 |
| 5 | — | Cart at A5 and C1 | — | £8 |
| 6 | — | Brigade at E4, £2 at B4 | — | £8 |
| 7 | E2, C1 | Demolish A3, engine at C4 | — | £10 |
| 8 | A2 | Choose below | — | — |

The last hand is A2, B2, D3. You have **£16, 13 policies, 19 buildings and no crews**. A3 is already a firebreak. Both approaches spend £4.

| Objective | Wave 1 | Wave 2 | Wave 3 | Cash | Policies | Standing |
| --- | --- | --- | --- | ---: | ---: | ---: |
| Keep reserves | £2 at E5 | £2 at C3 | Commit without water | £10 | 13 | 13 |
| Preserve the city | £4 at C4 | Commit without water | No third wave | £1 | 12 | 16 |

The second choice accepts a £9 terrace claim. B3, B4, C4 and C5 now stand, while E5 falls. Both pass Standard. Only the second satisfies the charter. [The exhaustive test](test_crosswinds.py) tries every legal distribution of the two units over the waves, including partial watering. These are the only two winning outcomes where improving cash or survival requires giving up some of the other.

**Change the firebreak.** Replay round 7. Send only the engine to C4. Let A3, then B3, then C3 burn. On wave four, one water is needed at D3 across Grand Avenue and another at C4. The yard can burn in the same incident that you rescued it. Spend £2 at D3 and let the yard go to stop its next spark.

**Change the sale.** After finishing, choose round 8 in City history and start a replay. Remove A2 and write C4. The yard pays £1 more up front and costs £8 if lost. The same two responses now leave £3 and £2 respectively. Skipping the extra policy altogether leaves too little insurance to sacrifice E5.

## Deal 58 · The yard at C4

Take over in round 7. C4 is the only live spark. A brigade and second brigade save it for free. Demolition also costs nothing because the yard is uninsured. Buy nothing and make no further sales. Both paths enter round 8 with £6 before premiums and draw S, E5, D2, B2.

| Round 7 | Round 8 orders | Result | Cash | Policies | Standing |
| --- | --- | --- | ---: | ---: | ---: |
| Both brigades at C4 | £2 at E5 / £2 at C3 / survey B3 | Failed inspection | £6 | 11 | 11 |
| Demolish C4 | £2 at E5 / commit without water | Passed | £10 | 12 | 14 |

The difference appears when the wind reverses. On the rescue path B4 takes the combined hit and ignites insured B3. On the demolition path the spark at C4 goes out. B4 absorbs B5’s side hit.

## Original deal 129 · The western cottages

Choose the third recorded decision to revisit the [published reversal](TRIALS.md#results-for-revision-02). Both choices start in round 7 with E5, D4, H, D1. Make no purchases or sales between rounds.

| Round 7 | Round 8 | Result |
| --- | --- | --- |
| Hold / second brigade at A3 and £2 at E5 / hold / hold | £2 at E5 / £2 at B1 | £14, 12 policies, 15 standing. Passed. |
| £4 at A4 / second brigade at E5 | £2 each at A5 and E5 / hold / hold / hold | £3, 11 policies, 15 standing. Failed. |

Saving A4 leaves C5 standing for the north wind. The two endings have the same building count and a different insured city.

## Trace a decision

At victory or defeat, select a bar in **City history**. The map, policies and cash return to that round’s recorded outcome. Tap a building for its sales, rescues, spread, losses and later blocked sparks. Browsing leaves the save untouched.

**Replay from round** starts a new save after confirmation. Earlier orders are replayed through the rules. The previous sales are selected but editable. Finish the replay to compare matching rounds. A green **+** marks a building now standing and a red **−** a new loss. Each replay keeps the immediately preceding outcomes for comparison. A run resumed from an older version may have only a partial record. Its older moves remain in the ledger.

See [the matched trials](TRIALS.md#matched-seasons) for the frequency of these tradeoffs.
