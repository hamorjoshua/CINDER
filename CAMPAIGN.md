# Three years in Cinder

**A decision to try** · Open **New game → Three years → Try the first winter**. Pick D5. This is the real closing city of Crosswinds deal 16, with £10, 13 policies, a reserve engine and 12 vacancies. Three policies will expire.

- Keep D5 empty. Its missing roof stops the round 2 northbound fire before D4 and D3.
- Build a warehouse. It costs £3 and adds a £4 premium card. The spark at D5 can now burn through D4 into D3. Losing the warehouse costs £12 before any survey reduction.
- Put a cistern there. It costs £5 and earns nothing. In round 8 its water, together with the resistance of E5, can stop a fire that would also take E4, E3 and E2.

Select **All eight fires** to compare each possible ignition on the proposed map. These examples start each incident independently, without crews. They hold every other project fixed. Earlier losses and your actual response can change the result. An empty lot compares against a timber cottage. A project compares against the empty lot. The winter map highlights the round with the largest change in losses elsewhere.

The **Compare** link follows your last two distinct proposals at this address, even after editing other lots. The rest of the plan is identical on both sides. If other orders have used up the earlier budget, you can still see that comparison and its shortfall. Undo restores the previous pair.

The forecast is a stress test. Every use of D5 has a winning continuation on this deal. The six replays change only that lot in winter 1, then use the public works planner through year 3. Each closes with 13 policies. Select **With crews** at D5 and choose a row to open its record at year 2, round 2. Choose **Take over this dispatch** to decide where the last £2 of emergency water should go in the [warehouse fire](COMMISSION.md#take-over-the-response). **Back to my plan** returns to your saved winter, including its undo history.

| Winter 1 decision | Year 3 balance | Standing | In use |
| --- | ---: | ---: | ---: |
| Wait | £52 | 14 | 16 |
| Timber cottage | £41 | 15 | 17 |
| Brick building | £45 | 15 | 17 |
| Warehouse | £48 | 15 | 17 |
| Public square | £51 | 14 | 17 |
| Cistern | £53 | 14 | 17 |

For example, with the warehouse, insure D3 in year 2 round 1. Send the inherited reserve engine to E1 and buy the second brigade. Write no policies in round 2. Assign that brigade and one emergency unit to D5 and the other unit to C1. The warehouse survives to earn income, and the corridor remains open for a later fire. With brick at D5 you can save the same two sites for one less emergency unit. Run `python3 scripts/long_replays.py --winter` for every order in these six campaigns.

## A campaign turn

The board stays fixed at 25 addresses. The opening company, card order, rates, claims, street crossings, response cards, £6 overhead and immediate insolvency rules are shared with [the original game](DESIGN.md). Each year allows two emergency units per incident at £2 each. Select any forecast year to see later hazards.

| Year | Eight-incident forecast | Inspection after incident 8 |
| --- | --- | ---: |
| 1 | Crosswinds | 10 live policies |
| 2 | Original | 11 live policies |
| 3 | High Summer | 12 live policies |

The annual targets replace the single-season inspection schedule for this mode. A failed payment or inspection ends the campaign. A solvent company with 12 live policies at the final inspection passes the unrestricted campaign.

### Campaign contracts

Choose in winter 1, including in the signing dialog. **Unrestricted** keeps those original victory conditions. Both [optional contracts](COMMISSION.md) add one condition after the last office settlement.

- **Shareholders’ Dividend** requires at least £50 in cash. The plan shows projected cash after construction, total works expenditure and the amount still needed.
- **Rebuilding Commission** requires at least 16 buildings still standing. Uninsured buildings count. Public works cannot carry policies and contribute zero buildings.

**Occupied plots** equal buildings plus public squares and cisterns. A city with 16 occupied plots earns a civic distinction if the company passes every inspection and remains solvent. The award is independent of either extra contract target. A company can receive the award and miss its signed contract. The single-season City charter still counts surviving buildings only.

The terms become binding when you start year 2. Replaying a later incident or revising winter 2 keeps them. Revisiting winter 1 restores the unsigned plan and reopens the choice. Existing saves start unrestricted and keep their original deals, draws, projects and undo frames.

### Winter settlement

1. The office settles incident 8. Cash, survivors, vacancies, purchased equipment, draw pile, discard pile and shuffle position carry over. No cash grant or free reshuffle occurs.
2. The oldest three surviving contracts expire. The starting order is C3, B2, D3, E3, E1, then the order in which you wrote new policies. Their buildings stay. Their cards leave both piles. You can insure eligible properties again later.
3. Tap a **+** on the winter map. Select any affordable project or choose **Vacant** to remove it from the plan. Edit more than one lot. The balance, map, policy count and forecast update before signing. **Undo** can revise selections. The plan survives a reload.
4. A folded plan marks unfinished work. A shield marks cover, including a policy that will start on signing. Review the proposed uses, expiring policies, cash and contract. Sign once. Private projects enter the portfolio immediately, in row order from A1 through E5. Their premium cards enter the discard pile. Premiums arrive when drawn. A future fire can destroy these buildings and leave new vacancies. Public works last through year 3. There is no construction after the final inspection.

| Use of a vacant lot | Spend | Premium / claim | Effect |
| --- | ---: | --- | --- |
| Leave vacant | £0 | None | Blocks heat and sparks. Can be built on next winter. |
| Timber cottage | £1 | £1 / £3 | Affordable policy with no fire resistance. |
| Brick building | £4 | £2 / £5 | Subtracts one heat on each wave. |
| Warehouse | £3 | £4 / £12 | Large income and exposure. No resistance. |
| Public square | £1 | None | Permanent break. Starts sales on neighboring streets. |
| Cistern | £5 | None | Permanent break. Automatically supplies one water to each adjacent building every wave, including across Grand Avenue. |

Built cisterns can combine with each other and with the portable cistern card. Water and sales cross orthogonal streets. Fire only crosses Grand Avenue at C3–D3.

**Policy reach** follows chains of future sales from surviving contracts and public squares. It distinguishes eligible, connected and isolated buildings. It assumes enough money and time. A neighborhood can survive a fire while losing its last connection to potential customers. Inspect the map from the policy target, wave account or winter plan.

### High Summer

| Incident | Wind toward | Wave limit | Scheduled sparks |
| --- | --- | ---: | --- |
| 1 | South | 2 | B1 D1 |
| 2 | West | 3 | C2 E4 |
| 3 | East | 3 | A3 B5 D4 E2 |
| 4 | North | 3 | B4 C5 D3 |
| 5 | South | 3 | A2 E3 |
| 6 | West | 3 | C4 D1 E5 |
| 7 | East | 4 | A3 B2 C1 D5 |
| 8 | North | 4 | A5 C5 D4 E4 |

High Summer revisits district entrances from opposite sides. An A3 rebuilt for its income faces two eastbound fires. C5 and D4 can carry late fires up either side of the avenue. The three forecasts together schedule at least one spark at every address. A stopped ignition still uses an incident, draw and office settlement.

## Two cities, one opening

Select **Compare two cities** on the campaign screen. Switch between **Warehouses** and **Public works** at the same year and incident. The game calculates both records by replaying the [orders on deal 0](src/engine/cities.json).

| Closing position | Cash | Policies | Standing | Public sites | In use |
| --- | ---: | ---: | ---: | ---: | ---: |
| Common year 1 | £11 | 12 | 15 | 0 | 15 |
| Warehouses, year 2 | £39 | 12 | 15 | 0 | 15 |
| Public works, year 2 | £27 | 12 | 12 | 2 | 14 |
| Warehouses, year 3 | £71 | 13 | 15 | 0 | 15 |
| Public works, year 3 | £48 | 13 | 14 | 4 | 18 |

The first company builds at A3 and B5. The second opens a square at A1 and a cistern at C2. Both spend £6 in winter 1. In year 2, round 6, water from C2 helps the building at D2 across the avenue. The two companies earn £36 and £4 respectively from rebuilt properties over the final two years. The warehouse plan wins on cash and private buildings in this deal. The public plan earns the civic distinction.

Tap a plot for premiums, claims, losses, rebuilding and later protection. **Year accounts** reconstructs cash flow from the recorded cards, losses, purchases and office settlements. **Revise winter** restores the original unsigned plan and prior balance. **Replay year** returns to sales before a specified draw. After replay, the new city is compared with the previous run at matching rounds.

**Compare contracts** opens two more companies after the same first year. The Dividend closes with £63, 12 policies, 15 buildings and two public sites. The Commission closes with £25, 13 policies, 20 buildings and two public sites. The [contract study](COMMISSION.md) also gives two matched examples where only one order changes.

**City record** sets your opening city beside its closing map. Choose any property, then **See the neighborhood** to follow the same nine lots through demolition, fire, a decision to wait or a signed project. Select a fire to return to that incident. **Print city and neighborhood** uses the browser’s print dialog. The closing statement and annual accounts separate spending on works, emergency water and claims.

## Matched campaign results

[All campaign outcomes and totals](studies/campaign.json) cover deals 0 through 9,999. The five plans play the same first year. The planner sees legal quotes, public forecasts, held cards and the unordered remaining deck. It does not inspect the hidden draw order. After winter it aims for one policy above the target. It uses the same expansion, equipment and fire response rules for all five plans.

Each builder leaves at least £5 unspent when choosing projects if it has that much to begin with. Timber, brick and warehouse plans each rebuild up to two lots per winter, preferring fewer forecast sparks at or near the lot. The public plan buys a cistern near exposed standing properties, then a square on an exposed gap, then up to two cottages as funds allow. This is a comparison of strategies with different spending and different mixes of construction.

| Plan | Wins in 10,000 | Mean cash on wins | Standing on wins | In use on wins | Wins with 16 buildings | Civic distinctions |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Leave every lot empty | 1,355 | £51.73 | 12.45 | 12.45 | 0 | 0 |
| Timber | 5,774 | £41.34 | 13.63 | 13.63 | 499 | 499 |
| Brick | 6,541 | £43.53 | 13.96 | 13.96 | 585 | 585 |
| Warehouse | 5,758 | £55.19 | 13.65 | 13.65 | 450 | 450 |
| Public works and timber | 7,673 | £37.02 | 14.89 | 18.71 | 2,321 | 7,566 |

**Matched wins tell a more specific story.** Both the public and warehouse plans win 4,603 deals. The public plan has more buildings and less cash on 3,037 and more occupied plots and less cash on 4,249. It averages 1.36 extra standing buildings and £18.13 less cash across the shared wins. In 4,240 of them, the surviving addresses differ even after excluding all construction sites on either path. That includes effects of later income, card draws, purchases and sales as well as physical fire propagation.

Only warehouses win 1,155 deals, only public works win 3,070, and neither wins 1,172. Keeping every vacancy open still wins 244 deals that the public plan loses. These figures describe the tested policies. They do not establish which deals a player could win with different orders.

| Per winning campaign | Uninsured rescues | Competing second waves | Water spend | Demolitions | Claims | Fires stopped before dispatch |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Vacant | 8.79 | 1.16 | £32.07 | 1.83 | £2.22 | 1.06 |
| Timber | 9.58 | 1.26 | £32.89 | 2.13 | £6.10 | 1.21 |
| Brick | 9.09 | 1.22 | £31.12 | 2.02 | £3.99 | 1.37 |
| Warehouse | 9.47 | 1.25 | £33.03 | 2.13 | £9.34 | 1.25 |
| Public works | 8.82 | 1.24 | £29.32 | 2.01 | £4.02 | 1.92 |

A rescue here is a threatened uninsured address saved in a wave. The same building can need help twice. A competing second wave has two different affordable maximal sets of rescues, considering cards, water, demolition and claims. A quiet incident can follow a ruined ignition site or automatic protection. See [the measurement code](comparison.py) and the [single-season comparison](TRIALS.md#matched-seasons).

## Two single-season experiments

Use **New game → One season**. Choose either forecast and select the experiment under **Rules**. Each has its own save and uses Standard’s 6 / 8 / 10 / 12 inspections. The experiments are independent of each other and of the persistent campaign. The Original and Crosswinds controls remain available under Standard, City charter and Drought.

### Public confidence

Start at 70. Each uninsured building lost costs 6 points, including demolition. Each distinct uninsured rescue still standing at the office earns 4. A building rescued twice gets one credit. One saved then lost gets only the loss. Clamp the total to 0–100. Below 50, demand falls to one new sale per round until the score recovers. A company can win with poor confidence.

Tap the confidence indicator for an incident ledger. The preview during dispatch is provisional. An immediate failure to pay claims ends play before the confidence review. The prototype tests reduced demand alone. It adds no forced rescue, charter change or municipal intervention.

The matched runs score Standard offline using the same formula. The confidence rule changes only the sales limit. **Usual** means the existing adaptive policy. **Rescue** means the same sales, purchase and inspection rules with the civic planner’s priorities during dispatch. The rescue strategy retains the planner’s existing exceptions, including conserving cash in Crosswinds round 3.

| Forecast and dispatch | Standard wins | With confidence | End below 50 in Standard | End below 50 with rule | At least one intended sale prevented |
| --- | ---: | ---: | ---: | ---: | ---: |
| Original · Usual | 10,000 | 10,000 | 8,313 | 8,819 | 5,133 |
| Original · Rescue | 10,000 | 10,000 | 2,114 | 2,305 | 1,207 |
| Crosswinds · Usual | 9,832 | 8,848 | 8,883 | 8,999 | 5,373 |
| Crosswinds · Rescue | 9,881 | 9,881 | 890 | 890 | 0 |

All counts use 10,000 deals, including failures. Finishing below 50 may occur after the final sale. Original’s usual player wins every inspection even though demand drops before a sale on 7,577 deals. It returns to full demand in 1,841 of those. In Crosswinds the rule costs 1,060 wins and gains 76 under usual dispatch. The rescue-focused player wins exactly the same 9,881 deals under either rule. Only three of its runs start a round with low demand, and none of those requests a second sale that round.

**Design implication** · The score distinguishes the approaches. The demand penalty can compound earlier damage, and it changes the draw when it blocks a sale. These fixed players do not learn to respond to the score. Keep the penalty optional while testing whether people change their choices.

### Seasonal reserve

The company can buy **eight** emergency units at £2 each across the entire season. There is no per-incident cap or refill. A pending order holds water and cash only in the preview. Clear or undo to release it. Confirming a wave spends it. Tap the water indicator to review expenditure. Drought still allows one unit per incident, with the same maximum of eight over a full season.

| Forecast and dispatch | Reserve wins | Started an incident empty | Used over two in an incident | Mean standing on wins | Wins with 16 standing |
| --- | ---: | ---: | ---: | ---: | ---: |
| Original · Usual | 10,000 | 0 | 0 | 13.60 | 1,682 |
| Original · Rescue | 6,857 | 8,223 | 7,096 | 15.48 | 3,068 |
| Original · Paced rescue | 9,326 | 0 | 2,246 | 15.19 | 3,801 |
| Crosswinds · Usual | 9,475 | 823 | 67 | 14.63 | 2,141 |
| Crosswinds · Rescue | 2,779 | 9,906 | 10,000 | 15.50 | 1,528 |
| Crosswinds · Paced rescue | 5,134 | 0 | 10,000 | 14.70 | 1,407 |

Paced rescue sets aside two units until round 7 and at least one until round 8. It is a player choice. In Crosswinds, pacing rescues 3,174 failed deals but gives up 819 other wins. The gain in solvency also comes with fewer 16-building victories. In Original it gains 2,728 wins and gives up 259.

The pool changes where dilemmas occur. Under usual Crosswinds dispatch the mean number of competing second waves per deal falls from 1.222 in Standard to 0.118 with the reserve. Many early threats can now be met together, with the cost emerging later. Compare all counts and spending in [Original](studies/original.json) and [Crosswinds](studies/crosswinds.json) before considering a change to the default.

## What happens in Drought

**The existing difficulty is unchanged.** [Playtest instructions](PLAYTEST.md) separate finding an opening from understanding its consequences. The numbers below are planner results only. No human player data has been collected.

Sell D2 in Crosswinds. Its card, the surveyor, D3, the brigade and E1 make up the opening draw. Assign the brigade and emergency water together. The following draws assume the same new policies at D1 and E4 in round 2 and E5 and D4 in round 3, with no equipment purchase.

| First response | Round 1 cash | Round 2 draw | Round 3 draw | Round 3 live sparks |
| --- | ---: | --- | --- | --- |
| Save B1, survey C3 | £7 | D1 E4 E B2 | E5 D4 W X E3 | A4 B2 D5 |
| Save C2, survey B2 | £5 | D1 E4 E W C3 | E5 D4 X E3 | A4 C2 D5 |

E is Engine, W is Water cart and X is Demolition. No shuffle has occurred. In the first route, C3’s £3 claim falls to £1. Its premium card leaves the pile. B2 still ends the next draw. In the second route, B2’s £5 claim falls to £3 and its card leaves the pile. The water cart comes out a round earlier. The different missing buildings also block different sparks.

| Opening | Wins with usual later sales | Wins after skipping sales only in round 3 |
| --- | ---: | ---: |
| D2 sold, save B1, survey C3 | 9,202 | 7,925 |
| D2 sold, save C2, survey B2 | 0 | 4,618 |
| D2 sold, wait one wave, save B2 and survey C3 | 8,276 | — |
| No sale, engine at C2, brigade at B2 | 1,199 | — |
| Same, plus emergency water at A1 | 4,578 | — |

All rows use the same 10,000 seeds. After each specified decision, the visible-board planner adapts normally. A dash means that comparison was not run. [Opening results](studies/opening.json) include the paired counts.

**Why zero can be misleading** · On the C2 route the usual third-round sales put E5 under cover. The planner demolishes C2 and spends its emergency unit saving E5. The western fire takes eight buildings in the incident. Fourteen stand, but A2, A5 and C5 have no connection to the remaining policies. Only 11 are reachable for a final target of 12. That sequence fails every final inspection.

Declining round 3 sales leaves E5 uninsured and reaches the first shuffle. The planner can demolish A4 and spend its emergency unit on C3. All 18 survivors are connected. On deal 2, the deeper draw is X, E3, D1, C3. There is no extra crew in that hand. This line ultimately wins with £7. Saving B1 and keeping the sales wins the same deal with £11. Try both after completing the opening exercise.

### Does the first sale have to be D2?

There are ten eligible addresses at the start. There are 56 ways to sell zero, one or two policies if we ignore sale order. All two-sale hands stop at the first old policy, D3. They include the surveyor but no water crew. Drought’s one unit cannot extinguish either two-heat ignition alone. Selling one policy brings the brigade into the draw. Selling none reaches the engine. This makes the sale decision part of the rescue.

To test the importance of the address, write one policy at each possible site in turn. Hold the brigade and emergency water at B1 and the survey at C3 fixed. All ten paths lose C2 and C3. Later sales, purchases and responses use the same adaptive policy. Each row of the [first-sale study](studies/quotes.json) uses deals 0–9,999.

| First policy | Wins | Wins with 16 buildings |
| --- | ---: | ---: |
| A2 | 8,206 | 193 |
| B1 | 9,469 | 396 |
| B3 | 8,132 | 61 |
| C2 | 2,699 | 71 |
| C4 | 4,946 | 59 |
| D1 | 9,202 | 439 |
| D2 | 9,202 | 439 |
| D4 | 10,000 | 305 |
| E2 | 10,000 | 305 |
| E4 | 9,202 | 439 |

**Where the routes diverge** · D2 leads to selling E5 and D4 in round 3. The planner uses demolition at D5 to protect insured E5. It buys water to help the cart save A4. Starting with D4 or E2 leaves E5 uninsured. The planner demolishes A4 instead and lets D5 and E5 burn. It spends no emergency water that round. After buying the reserve engine, all three companies have £3 and nine policies. D2 has 22 buildings left. D4 and E2 have 20. This happens before the first shuffle.

**Second sample** · After the first comparison, the same ten strategies were tested without changes on [deals 10,000–19,999](studies/quotes-validation.json). D4 and E2 again won 10,000 each, including 316 wins each with at least 16 buildings. D2 won 9,182 including 460 with at least 16 buildings. Across both sets, each alternative had 1,616 more victories and 278 fewer victories with at least 16 buildings than D2.

A player choosing D4 or E2 can find a strong version of the strategy while missing the planner’s exact sale. That is why the [playtest](PLAYTEST.md) counts the firebreak pattern and the exact D2 sequence separately. D1 and E4 also win exactly the same deals as D2 in this sample. A perfect run on these seeds does not guarantee a win on every deal or show whether players can find the route.

### What changes if the only difference is a vacant lot?

After locking the predictions, choose **Compare the three maps**. Make no sale, take the longer draw and use one emergency unit. The engine is available. All three routes cost £2 with no claim. The opening leaves exactly £8 and the same five policies, crews, draw pile and discard. Only the map changes.

| Round 1 response | Standing after round 1 | Standing after round 3 | Wins in 10,000 | Wins with 16 standing |
| --- | ---: | ---: | ---: | ---: |
| Engine at B1, brigade and water at C2 | 25 | 16 | 6,366 | 84 |
| Engine at B1, brigade and water at C3 on the second wave | 24 | 21 | 7,867 | 514 |
| Engine at C2, brigade at B2 and water at A1 on the second wave | 24 | 15 | 4,578 | 0 |

The three hands stay identical through the first three incidents. In round 3 the planner uses emergency water on B2. If C2 stands, it demolishes C2 to protect C3. The fire from A4 takes A3, B4, B3, B5 and C4. If C2 already burned, that spark goes out. Demolition is available for A4, sparing those five buildings. All three cities hold £7 and nine policies before the next purchase. The early map difference has a consequence before any shuffle.

[Matched outcomes](studies/geography.json) show why this is a choice. Leaving C2 vacant wins 2,480 deals that saving both loses. Saving both wins 979 that leaving C2 vacant loses. On the 5,387 shared wins, the early five-building advantage has reversed on average by the end of the season. The C2 gap finishes with 0.53 fewer buildings and £3.91 less cash, despite earning more wins with 16 buildings across the full study. Later sales and dispatches adapt to the map. Different responses can change these outcomes.

## Reproduce the studies

Use Python 3.12 and Node.js 22.18 or later. The browser and simulator share [forecasts](src/engine/seasons.json) and [campaign settings](src/engine/campaign.json). The simulator does not run in the browser.

```sh
python3 campaign_trials.py campaign --count 10000
python3 campaign_trials.py original --count 10000
python3 campaign_trials.py crosswinds --count 10000
python3 campaign_trials.py opening --count 10000
python3 campaign_trials.py geography --count 10000
python3 campaign_trials.py quotes --count 10000
python3 campaign_trials.py quotes --start 10000 --count 10000
FULL_CAMPAIGN=1 python3 -m unittest -v test_campaign
CAMPAIGN_SEEDS=10000 node --test test/long-replays.test.ts
CAMPAIGN_START=10000 CAMPAIGN_SEEDS=10000 node --test --test-name-pattern='alternative first sales' test/long-replays.test.ts
```

Use smaller counts for a quick check. Each study prints JSON. The six comparisons and the independent first-sale sample are in [studies](studies). Each strategy gives outcome counts, cumulative metrics for all deals and separate totals on wins. Divide by the appropriate denominator for means. The paired counts are relative to vacancy for campaign plans, with a separate public/warehouse comparison. Experiments use the same dispatch in Standard as control, except paced rescue compares against unpaced rescue. Held sales compare against the same opening. Other openings compare against B1. The geography comparison uses saving both as its control and also pairs the two one-loss routes. The first-sales comparison uses D2 as control.

The long replay test streams 36 plays per seed through the TypeScript engine. These include five original campaigns, six contracts and controls, five experimental runs on each single-season forecast, two practice routes, three equal-cost openings and ten choices of first policy. It compares hands, water needs, legal orders, projected losses, claims, annual transitions, policy order, deck, works, closing scores and outcomes. Selected seeds also exercise serialized reloads and reconstruct every round and both winter plans where available. The quick tests replay all six D5 continuations. They also compare 1,320 winter forecasts with independent incidents played without a response, covering five projects and eight fires on all 33 lots across three recorded winter maps. The earlier [Original and Crosswinds tests](TRIALS.md) remain independent.
