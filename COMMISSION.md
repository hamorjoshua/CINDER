# The Rebuilding Commission

**Is a £5 water supply worth more than a £5 dividend?** On deal 86 there are 15 buildings left if you keep the money. Spend it on B3 and the uninsured property across the street survives. Every draw, policy sale and crew order is the same. One company closes at £50. The other closes at £45 with the sixteenth building.

Try **New game → Three years → Change one lot**. Take over in the second winter under either contract. To see the recorded answers, select **Compare recorded outcomes**.

## What the company promises

The [three-year campaign](CAMPAIGN.md) still starts with Crosswinds. Pass the inspections with at least 10, 11 and 12 **active policies** and stay solvent throughout. Choose your contract before signing the first winter. It changes the final test only. Reopen winter 1 in a replay to change the promise.

| Contract | What else must be true at the close of year 3? |
| --- | --- |
| Unrestricted | Nothing. This is the original campaign and the default for older saves. |
| Shareholders’ Dividend | At least £50 cash after claims, renewals and the final office bill. |
| Rebuilding Commission | At least 16 standing buildings, insured or uninsured. |

A **building** can carry a policy. A square or cistern is a permanent public site. **Occupied plots** are buildings plus public sites. A solvent company passing all three inspections earns a civic distinction with 16 occupied plots, even if it misses a separate contract target. An unpaid bill or a failed inspection takes precedence over both targets and the distinction.

Read the board from left to right. **Policies** counts active contracts, **Buildings** counts all standing private properties and **Plots in use** adds the public sites. In a Commission game, the board puts the 16 target beside buildings. In the other campaigns it marks the civic target beside plots in use. The two goals can diverge even on a solvent final map with 13 buildings, four public works and 12 policies.

The winter totals preview the plan after the oldest three policies expire and the new private properties enter the portfolio. Tap the contract to check the shortfall and cumulative construction expenditure. A private project brings a policy and adds its card to the discard pile. It pays when drawn. Each new policy can shorten the next draw, and a new roof can reopen a route for fire.

## The first winter

In **New game → Three years → Try the first winter**, start planning on deal 16. Select **D5**. The company has £10 and 13 surviving policies, three due to expire. The little sheet in the lower corner means unfinished work. A shield in the opposite corner indicates insurance. A central plus marks a buildable gap.

| D5, with all other lots empty | Cash if signed | Policies | Buildings | In use | Risk without crews |
| --- | ---: | ---: | ---: | ---: | --- |
| Vacant | £10 | 10 | 13 | 13 | The northbound spark in year 2, round 2 dies at D5. |
| Warehouse | £7 | 11 | 14 | 14 | The fire runs D5 → D4 → D3. A draw can earn £4. The warehouse alone can cost £12 in claims. |
| Cistern | £5 | 10 | 13 | 14 | The gap stays open. In round 8 the water helps E5 resist ignition, sparing E5, E4, E3 and E2 compared with leaving D5 empty. |

- **How rebuilding works → Illustrated building guide** shows each proposal beside its three completed designs. The address tag marks the one this site would receive. You can inspect the terms for projects beyond your budget.
- **On the map**, the chosen work is measured against a gap. A gap is measured against a timber cottage. The arrows and labels highlight the incident with the largest difference in losses away from the site. **All eight fires** shows each comparison.
- **Compare** remembers the last two distinct uses for this address. Try warehouse, then cistern. Both sides keep every other current project, including later edits. The round 8 comparison now also includes D4 and D3. If the earlier plan no longer fits the budget, the comparison shows the shortage.
- **Without crews** tests each ignition on a fresh copy of the proposed city. It includes resistance, built cisterns and the proposed insurance book. It omits new sales, draws, earlier fires, crews, emergency water and surveys. Adding the eight claim estimates would double-count property.
- **With crews** opens six unrestricted runs with real draws. All start with the recorded first year, change only D5 at the first signing and let the same public works planner adapt from there. Your edits elsewhere are saved separately. Select a row to see year 2, round 2. **Back to my plan** returns to your unsigned winter.

All six runs pass with 13 policies. Their [closing balances and orders](CAMPAIGN.md#three-years-in-cinder) show why the stress test is only a warning. In the warehouse run the second brigade and £2 of emergency water save D5 in round 2. Another £2 goes to C1. D5 survives later threats, earns £12 in premiums and uses £6 of emergency water over the campaign. Construction cost £3. The resulting £3 surplus at the address excludes the cost of equipment, changes elsewhere in the deck and work diverted from other properties.

### Take over the response

From **With crews**, choose **Take over this dispatch**. The warehouse replay pauses with £16 in hand, the second brigade at D5 and one unit of water assigned to C1. Both options below finish with the same £4 water bill. The player can also clear and replace the orders.

| Second unit of water | Claim | Second wave | After renewals and overhead |
| --- | ---: | --- | ---: |
| Spend £2 at D5 now | £0 | No spread | £10 before equipment |
| Commit the first wave and spend £2 at D4 | £12 | D4 survives | −£3, insolvent |

The company with a warehouse can either save D5 or pay the claim. The first choice also preserves a policy. That brings the renewal payment to £4, against £3 with eleven policies. The original company uses £5 of its £10 for equipment. Both the [Python](test_commission.py) and [TypeScript](test/commission.test.ts) tests play both branches.

## Recorded cities

**Compare two cities** has two paired records on deal 0. All four companies end year 1 with £11, 12 policies and 15 buildings. Switch maps on the same incident or revise a winter.

| Plan | Total works | Cash | Policies | Buildings | Public | Occupied | Dividend | Commission |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- |
| Warehouses | £12 | £71 | 13 | 15 | 0 | 15 | Yes | No |
| Public works | £14 | £48 | 13 | 14 | 4 | 18 | No | No |
| Dividend | £22 | £63 | 12 | 15 | 2 | 17 | Yes | No |
| Commission | £28 | £25 | 13 | 20 | 2 | 22 | No | Yes |

The public works city earns the civic distinction with **14 buildings and four public sites**. Both contract planners install cisterns at C2 and D5. One builds a warehouse at B5 in winter 1, then three more warehouses in winter 2. The other builds cottages at B5 and A3, then four brick buildings. Inspect B5 on each record to see the difference.

### One order changes the winner

In **Change one lot**, the demonstration pairs are unrestricted so both paths can be scored against both goals. The playable companies have already signed their chosen terms in winter 1. Each pair holds the first 16 incidents, all other projects, sales, equipment buys and responses fixed. Some orders may be redundant after a change. The two deals were selected to illustrate tradeoffs. Their extra variants are excluded from the strategy counts.

| Deal and order in winter 2 | Cash | Policies | Buildings | Occupied | Target met |
| --- | ---: | ---: | ---: | ---: | --- |
| 47 · Leave C5 open | £53 | 12 | 15 | 17 | Dividend |
| 47 · Add £4 brick at C5 | £49 | 13 | 16 | 18 | Commission |
| 86 · Leave B3 open | £50 | 13 | 15 | 15 | Dividend |
| 86 · Add £5 cistern at B3 | £45 | 13 | 16 | 17 | Commission |

**Deal 47** starts winter 2 at £30. The other five projects cost £17. The cisterns at C2 and D5 count toward occupied plots on both paths. Building on C5 changes the deck. C5 earns £2, but total premiums fall from £186 to £185 while renewals rise from £79 to £80. The same fires cause the same losses. The owner pays the entire £4 from the closing balance in return for one more insured building.

**Deal 86** starts winter 2 at £33. Both companies rebuild A1 and C3 in brick. With the B3 cistern, one automatic unit saves uninsured B4 in year 3, round 4. Every hand stays identical. The permanent water supply adds zero buildings directly and protects the one that counts. Both companies still have 13 policies.

The game reconstructs these histories from [orders](src/engine/commission-orders.json) and the [original pair](src/engine/cities.json). The normal engine draws the cards, propagates the fires and settles the claims. The examples contain no saved boards or scripted closing balances.

## Two water orders

Open **New game → Three years → Two water orders · Deal 1078**. The first 19 incidents and both signed plans come from the Dividend planner. The engine draws C4, A1 and D3. That third policy ends the draw. The company has £45, a £50 target and no crews in hand. The north wind has three waves.

The warehouses at B5 and C3 stand near the uninsured cottage at C5. D5’s cistern takes one point of heat off C5. C5, B4 and D3 each need one more unit. You can afford two £2 orders, use them on separate waves or decline to buy.

**Try the hand before reading the table.** At settlement, choose **Compare responses**. The game replays the same hand three ways, using both units immediately. **Try this hand again** restores the original fire. The exercise has its own save. You can also continue through the last four incidents.

| Water at | Wave 1 losses | Wave 2 losses | Wave 3 losses | Claims | Cash after the office |
| --- | --- | --- | --- | ---: | ---: |
| C5 and D3 | B4 | C4 | C3 | £25 | £13 |
| B4 and C5 | D3 | D2 | D1 | £26 | £12 |
| B4 and D3 | C5 | C4 and B5 | C3 and B4 | £37 | £0 |

**Protecting both insured properties avoids every first-wave claim.** The cottage burns for £0, then B5 and C4 cost £20. The last wave takes the warehouse at C3 and returns to the brick building at B4 for £17 more. Protecting C5 instead of B4 cuts claims by £12 and earns £1 more in renewals. On that path the company later passes inspection with £27, missing the dividend. Protecting B4 and D3 leaves only eleven buildings after the fire. Even insuring every survivor cannot reach twelve policies.

This hand also explains an unusual result in the [study viewer](#browse-the-two-companies). Enter **1078** and select year 3, round 4. On the other map, the Commission company has already lost uninsured C3, kept a cottage at B5 and drawn three response cards. It stops all three initial fires. It closes at £35 with 16 buildings, £8 richer than Dividend. Only 14 of the 7,545 shared base passes in the first sample leave Commission with more cash. These two companies took different actions over three years. Only the water comparison above holds earlier orders fixed.

## Matched strategy study

The [primary study](studies/commission.json) covers deals 0–9,999. Every strategy plays the same first year on a given deal. The runner asserts that equality for every incident, including orders and actual draws. The first five rows repeat the [published campaign controls](studies/campaign.json). Only the two contract planners and the four checks below were added. Confidence and the seasonal reserve remain separate one-season rules.

**Base pass** means all three inspections and solvency. Each path is scored again against both additional targets. A base pass can meet both, either or neither. All columns below count deals out of 10,000, including early failures in the denominator.

| Strategy | Base passes | Dividend | Commission | Both |
| --- | ---: | ---: | ---: | ---: |
| Leave vacant | 1,355 | 830 | 0 | 0 |
| Timber | 5,774 | 995 | 499 | 91 |
| Brick | 6,541 | 1,567 | 585 | 112 |
| Warehouse | 5,758 | 4,019 | 450 | 439 |
| Public works and timber | 7,673 | 269 | 2,321 | 67 |
| Dividend planner | 8,772 | **7,322** | 3,369 | 3,138 |
| Commission planner | 8,387 | 0 | **8,070** | 0 |

Of the Dividend runs, 1,450 pass all inspections and miss £50. Of the Commission runs, 317 pass all inspections and miss 16 buildings. Most of the Commission planner’s failures happen before its extra test. Its aggressive spending leaves little margin for bills and sales. The Dividend planner meets **both** conditions on 3,138 deals, so the conflict is substantial without making the goals mutually exclusive.

### What the planners do

The [planners](long_play.py) know the city, cash, scheduled ignitions, crews in hand and the unordered cards remaining. They cannot see hidden draws. Both reserve cash, try to install a cistern each winter and prefer less exposed sites for private projects. Risk is five points per scheduled spark here and one per spark on an adjacent lot. Cisterns maximize the sum of that risk at neighboring buildings still standing. Each planner reassesses in winter 2.

- **Dividend** keeps £2 aside. In winter 1 it tries one warehouse. In winter 2 it builds warehouses toward 16 standing buildings. It fills toward 15 with cottages if needed. Sales aim at 12 policies. It uses ordinary dispatch priorities and buys the reserve engine and second brigade when affordable.
- **Commission** keeps £3 aside. In winter 1 it tries at least two cottages and aims for 16 buildings. In winter 2 it budgets for 20 buildings, allowing for losses. Surplus funds upgrade the more exposed of those cottages to brick. Sales aim one policy above the inspection target. The planner favors survival during dispatch and includes the portable cistern on its equipment list.

Both require a £5 cushion on later equipment purchases. In this study signing the different terms by itself never changes the deck. Construction, sales, equipment and losses can change it. The plans are examples of rational play and do not attempt an exhaustive search.

### What survives, and what it costs

Each row uses its own **base passes** as the denominator, including those missing an optional target. Values are means across a whole campaign. Totals over all runs and the two contract-success subsets are stored separately in the JSON. A claim is the bill after any survey reduction. Premiums exclude renewals.

| Strategy | Cash | Buildings | Occupied | Public sites | Policies | Premiums | Claims | Works |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Vacant | £51.73 | 12.45 | 12.45 | 0 | 12.28 | £166.19 | £2.22 | £0 |
| Timber | £41.34 | 13.63 | 13.63 | 0 | 12.69 | £160.20 | £6.10 | £3.97 |
| Brick | £43.53 | 13.96 | 13.96 | 0 | 12.86 | £168.48 | £3.99 | £13.95 |
| Warehouse | £55.19 | 13.65 | 13.65 | 0 | 12.73 | £184.89 | £9.34 | £11.30 |
| Public works | £37.02 | 14.89 | 18.71 | 3.82 | 12.92 | £161.58 | £4.02 | £14.87 |
| Dividend | £57.99 | 15.12 | 17.11 | 1.99 | 12.02 | £179.94 | £4.49 | £20.52 |
| Commission | £22.24 | 18.23 | 20.19 | 1.97 | 13.19 | £156.81 | £5.36 | £25.75 |

| Strategy | Uninsured rescues | Of these, shielded a policy | Competing second waves | Emergency water | Demolitions | Lots held vacant | Of these, spark sites | Blocked sparks |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Vacant | 8.79 | 3.99 | 1.16 | £32.07 | 1.83 | 22.41 | 16.63 | 27.91 |
| Timber | 9.58 | 4.72 | 1.26 | £32.89 | 2.13 | 17.61 | 14.82 | 26.41 |
| Brick | 9.09 | 4.12 | 1.22 | £31.12 | 2.02 | 18.63 | 15.36 | 27.15 |
| Warehouse | 9.47 | 4.59 | 1.25 | £33.03 | 2.13 | 17.97 | 14.97 | 26.68 |
| Public works | 8.82 | 4.50 | 1.24 | £29.32 | 2.01 | 12.34 | 11.15 | 26.05 |
| Dividend | 8.81 | 4.62 | 1.20 | £29.50 | 1.96 | 15.39 | 13.64 | 27.22 |
| Commission | 12.02 | 6.60 | 1.29 | £34.34 | 1.88 | 10.64 | 10.36 | 22.06 |

An uninsured rescue counts one threatened address saved in one wave. It shields a policy when letting that building burn, holding other orders fixed, would increase next-wave water demand at an insured neighbor. A competing second wave admits more than one affordable maximal rescue set. [Measurement rules](comparison.py) are shared with the earlier studies.

Each winter plan counts every buildable lot left vacant at signing. The same lot can count twice. A spark site is scheduled to ignite at least once next year. A blocked spark counts an actual ignition on a nonburnable address, including public sites and fresh ruins. Several sparks can strike one site. A building that survives through automatic resistance or water is a separate event.

### What changes on the same deals?

- The two planners choose different sites in winter 1 on **9,629** deals. Both reach winter 2 on 8,759 deals. Their orders differ on 8,758 of those, including 8,748 with different sites.
- Both pass the base campaign on **7,545** deals. Only Dividend passes on 1,227, only Commission on 842, and neither on 386. These are results for the two strategies, with no claim that a defeat is inevitable.
- On the shared passes, Commission leaves more buildings and less cash **7,129** times. Dividend builds fewer projects and closes richer **7,133** times. On **3,503** pairs each meets only its own target.
- Commission minus Dividend on those 7,545 pairs averages **3.09 more buildings, 3.08 more occupied plots and £36.34 less cash**. Commission spends £5.45 more rebuilding, earns £23.18 less in premiums, pays £1.12 more in claims and spends £4.84 more on emergency water. It makes 3.19 additional uninsured rescues, 2.02 of them shielding a policy. It reopens 2.58 more scheduled ignition sites with private buildings.

### Separating reconstruction from dispatch

The [comparison runner](commission_trials.py) exchanges winter policies while holding each company’s sales, dispatch and equipment rules fixed. A different city can still change the hand and the actions chosen. Another pair removes the proposed cisterns after planning, leaves the cost in cash and lets future decisions adapt. These are four extra runs per deal.

| Sales and response | Winter plan | Base | Dividend | Commission |
| --- | --- | ---: | ---: | ---: |
| Dividend | Commission | 8,351 | 2 | 8,096 |
| Commission | Dividend | 9,053 | 5,300 | 4,374 |
| Dividend | Dividend without cisterns | 5,275 | 4,105 | 770 |
| Commission | Commission without cisterns | 6,424 | 1 | 4,547 |

Keeping Dividend operations and switching to the Commission building plan raises the building score from 3,369 to 8,096. With Commission operations, the same switch raises it from 4,374 to 8,070. The 26-deal lead of the first combination over the specialist on the Commission goal is small. The main difference is where the winter money goes. The strongest base result, 9,053, also leaves room to try a less aggressive building strategy.

**A public investment can help pay the dividend.** With the cisterns, the Dividend planner meets its own goal on 3,671 deals it would otherwise miss. Removing them instead helps on 454. Across 4,982 shared base passes, including cisterns costs £7.80 more in total works and saves £5.22 in claims and £3.65 in emergency water on average. The closing balance rises by £0.37 after all other effects. For Commission, the corresponding counts are 4,114 gained and 591 lost. On 5,722 shared base passes it finishes with 1.73 additional buildings. This measures the full downstream response to those projects. It cannot establish the value of a single unit of water.

### Thresholds

These are rescored endings with the same orders. Each column already requires a base pass. A player told to aim for a higher target might change plans.

| Cash required | £40 | £45 | £50 | £55 | £60 | £65 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Dividend | 8,396 | 8,029 | 7,322 | 6,001 | 4,161 | 2,239 |
| Warehouse | 5,232 | 4,715 | 4,019 | 3,170 | 2,249 | 1,271 |
| Commission | 91 | 13 | 0 | 0 | 0 | 0 |

| Buildings required | 14 | 15 | 16 | 17 | 18 | 19 | 20 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Commission | 8,329 | 8,275 | 8,070 | 7,463 | 6,576 | 3,755 | 1,371 |
| Public works | 6,596 | 4,678 | 2,321 | 817 | 154 | 15 | 0 |
| Dividend | 8,408 | 6,859 | 3,369 | 1 | 0 | 0 | 0 |

**Recommendation. Keep £50 and 16 for player testing.** The objectives lead to markedly different choices. Seventeen buildings would bring the specialist’s simulated rate closer to Dividend’s, but only one Dividend run would reach 17. Its own construction rule aims at 16. Raising the bar on that evidence alone would reward a particular planner assumption. Test 17 separately if players routinely finish the Commission with room to spare.

### Checking the recommendation

The [second sample](studies/commission-validation.json) covers 5,500 new deals, from 10,000 through 15,499. The Dividend planner met its own target 3,978 times and the Commission planner met its own 4,430 times. Both passed the base campaign on 4,129 deals. In 3,888 of those pairs the Commission left more buildings and less cash. In 1,919 pairs each company met only its own target.

The [final winter experiment](studies/final-winter.json) changes the building count each company aims to enter year 3 with, leaving its first two years fixed. Across 9,000 deals, raising Dividend’s construction aim from 16 to 17 increased joint successes from 2,813 to 4,750 while reducing Dividend successes from 6,572 to 5,876. Aiming for 18 reduced the two counts to 4,206 and 4,799. The proposed contracts reward different decisions even when a player can build for both. The default plans matched the main study on all 18,000 corresponding runs.

Both follow-up samples include only complete batches at the time testing stopped. The main benchmark and first winter study each cover the full 10,000 deals.

### D5 in isolation

The [first-winter study](studies/first-winter.json) starts with the same first year as the main strategy study. Every deal from 0 to 9,999 reaches winter with D5 empty. Of these, 64 cannot afford all five options. The remaining **9,936** each supply six runs. The only winter 1 order is the indicated use of D5. After signing, the same public works planner adapts sales, purchases, dispatches and winter 2. The [recorded exercise](#the-first-winter) uses its own first year. On deal 16 it differs from the study in rounds 4, 6, 7 and 8, even though both finish year 1 with £10.

| D5 in winter 1 | Reach north fire | D5 lost then | D5 lost in year 2 | Pass year 2 | Base passes | Dividend | Commission |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Vacant | 9,936 | 0 | 0 | 4,223 | 4,051 | 1,238 | 229 |
| Timber | 9,936 | 20 | 530 | 6,993 | 6,776 | 629 | 531 |
| Brick | 9,934 | 0 | 4 | 7,070 | 6,855 | 1,298 | 738 |
| Warehouse | 9,934 | 0 | 248 | 6,905 | 6,695 | 2,795 | 536 |
| Square | 9,936 | 0 | 0 | 4,556 | 4,337 | 985 | 237 |
| Cistern | 9,926 | 0 | 0 | 4,188 | 4,083 | 715 | 423 |

**The warehouse forecast shows a route that crews can close.** They save D5 in all 9,934 warehouse runs reaching the north wind in round 2. Timber lets the fire reach D4 on 16 deals. Neither D4 nor D3 is lost in that incident on any path. The 248 warehouse losses come later in the year. A vacancy, square or cistern blocks the spark without a dispatch to D5.

| D5 in winter 1 | D5 premiums | Water bought at D5 | All claims | All emergency water |
| --- | ---: | ---: | ---: | ---: |
| Vacant | £0 | £0 | £4.55 | £7.67 |
| Timber | £1.37 | £2.20 | £5.63 | £10.00 |
| Brick | £2.73 | £1.01 | £5.77 | £8.48 |
| Warehouse | £5.51 | £2.43 | £6.10 | £10.07 |
| Square | £0 | £0 | £4.83 | £7.73 |
| Cistern | £0 | £0 | £4.69 | £6.93 |

These means cover all 9,936 year 2 starts per option, including early exits. One emergency unit costs £2. All claims and all emergency water cover the entire city.

**Does D5 pay for itself?** First subtract £3 and the emergency water ordered at D5 from the warehouse premiums. That leaves a positive amount on 5,508 deals and a total of £776 across the whole sample. Then charge the warehouse’s own losses. On 236 deals it costs £12. On 12 more a surveyor reduces the claim to £10. This £2,952 bill leaves a combined loss of £2,176, or 22p per start. The distribution matters. **5,391** starts still show a direct surplus.

| Private order | D5 claims in year 2 | Mean direct return | Positive | Break even | Negative |
| --- | ---: | ---: | ---: | ---: | ---: |
| Timber | £1,318 | −£1.95 | 1,607 | 2,066 | 6,263 |
| Brick | £20 | −£2.28 | 7 | 2,201 | 7,728 |
| Warehouse | £2,952 | −£0.22 | 5,391 | 0 | 4,545 |

The direct return is `y2_d5_premiums − first project cost − y2_d5_water − y2_d5_claims`. This calculation omits renewals, equipment, the value of reaching inspection, year 3 income and the effects of a different deck or a different fire on other lots. In particular, a paid claim elsewhere in the same wave is excluded. On deal 213 a surveyor goes to C3 and D5 still costs £12. On deal 287 the surveyor goes to D5.

**A loss at one address can accompany a better result for the company.** On 1,557 deals the warehouse shows a direct loss in year 2, yet the company passes the campaign while the gap fails. On 598 deals D5 shows a direct profit and the company fails where the gap passes. Both planners see the same first year. Later changes to the draw and the response are part of this comparison.

| D5 direct return | Both pass | Warehouse alone passes | Gap alone passes | Both fail |
| --- | ---: | ---: | ---: | ---: |
| Positive | 1,314 | 2,433 | 598 | 1,046 |
| Negative | 1,391 | 1,557 | 748 | 849 |

The gap wins the base game on 1,346 deals where the warehouse fails. The warehouse reverses that result on 3,990 others. Between vacancy and the cistern, 745 pass only with the gap and 777 only with the cistern. Their net difference of 32 conceals 1,522 changed results. The public works planner still has to survive the inspection with one fewer new policy than a private building provides.

## The illustrated record

The closing statement separates company and city results. A rich office can appear alongside neglected streets. **City record** uses the actual opening and closing positions. On a phone, flip between them while keeping the same address selected. Select an address on either map and open **See the neighborhood**. The same nine plots stay in frame, even at the edge of the city.

A property can be lost, deliberately left empty, rebuilt, lost again and built a second time. The proposal comes from the signed winter order. The completed view is the opening position before the next sales. An early loss of the campaign stops the story at the actual final incident. The ledger lists premiums, claims after surveys, emergency purchases, sparks stopped, heat carried and cistern service. Choose a fire to see the entire city that day. Browsing a property never issues another policy or advances the shuffle.

**Print city and neighborhood** opens local printing. The portrait sheet includes both 25-site maps, the selected street over time and two sets of figures. The top line is company-wide. Figures under the street belong to that address across all its uses. Water cost counts paid emergency orders there. Built cistern service is free. Use the browser’s PDF option to keep a copy.

### Production plates

The [street illustrations](public/art) use the original grid and palette. New street sheets are 900 × 600 WebP images with six 300-pixel cells. All are local, precached by the scoped service worker and embedded in the portable build.

| Plate | Subjects |
| --- | --- |
| [Vacancies](public/art/vacancies.webp) | Blackened foundation, chimney, broken paving, grass, industrial remains, a quiet gap |
| [Homes](public/art/homes.webp) | Workers’ cottage, merchant’s house, garden cottage, Georgian townhouse, brick shop with rooms, terrace |
| [Commerce](public/art/commerce.webp) | Brick loading doors, timber store, sawtooth roof, marketplace, formal garden, monument |
| [Waterworks](public/art/waterworks.webp) | Reservoir, public pump, covered cistern, wildflower meadow, ivy, overgrown yard |
| [Proposals](public/art/proposals.webp) | Timber scaffolding, masonry works, warehouse frame, paving stakes, open stone ring |
| [Office](public/art/office.webp) | Dividend certificate, municipal commission, annual statement, winter ledger |
| [Company](public/art/company.webp) and [municipality](public/art/municipality.webp) | Prosperity and insolvency, rebuilding and neglect |

The [illustration selector](src/ui/illustrations.ts) uses the address and signing winter for architecture. Vacancies also use the latest recorded loss, its wave, demolition and former use. Unbuilt sites age at the following winter. These choices never touch the deck or city rules. A folded drawing and a shield have separate corners. Arrows use street edges. Text alternatives include the project, insurance, eligibility, forecast and recorded loss as applicable. Completion fades only at the sites just signed, accepts the next order immediately and respects reduced motion.

## Browse the two companies

The optional [study viewer](scripts/atlas) is a separate, read-only HTML file. It contains the Dividend and Commission planners’ orders for each deal in the supplied studies. It never opens or changes a saved game. To build a small copy first, run these commands from the project directory.

```sh
npm ci
npm run build
python3 commission_trials.py --count 40 --replays sample.jsonl > sample.json
npm run atlas -- Two-companies.html sample.jsonl
```

Open the HTML in a current browser with gzip decompression support. The review copy contains 4,500 pairs from deals 0 through 4,499. The file includes the artwork, fonts and replay code. It needs no server after loading. The viewer decodes one block of up to 100 deals at a time. The installable game carries only its own short examples.

1. Start on deal 0. Select B5 in either city and move from **Opening** to **Winter 1**. The companies face the same demolition. Inspect **Signed plan** to see what each paid for the replacement.
2. Use the slider to follow the new properties through the next 16 fires. **Fire report** shows the draw, wave orders, losses and the actual routes after settlement. Fires that needed no crews have a report too.
3. **Ledger**, **Statement** and **Neighborhood** cover the entire run. A company that fails early stops at its own last incident. On a phone, use the company buttons to compare the same date and street.
4. Filter on the pair of closing results or enter a deal directly. A deal outside the chosen set clears the filter. Counts refer to the imported sample. The viewer follows the two specialists, so its deal 16 starts from their common first year. Use the game for the specific D5 exercise, the unrestricted examples and editable replays.

## Reproduce the evidence

Use Python 3.12 and Node.js 22.18 or later. The CSV outputs are optional. Use a small count such as 10 for a quick sample. The two main samples each contain 11 strategies per deal. The first-winter experiment has six runs per qualifying deal. The last-winter experiment has 11 paths per deal. The primary benchmark uses the original columns. Omit `--core` to include itemized accounts, classifications of blocked sparks and street lists. The study viewer needs consecutive deals in increasing order.

```sh
npm ci
npm test
python3 -m unittest discover
python3 scripts/export_fixtures.py
git diff --exit-code -- test/fixtures.json src/engine/cities.json src/engine/commission-orders.json
python3 commission_trials.py --core --count 10000 --records commission.csv --replays commission.jsonl > commission.json
python3 commission_trials.py --start 10000 --count 5500 --records commission-validation.csv > commission-validation.json
python3 scripts/first_winter_study.py --count 10000 --records first-winter.csv > first-winter.json
python3 scripts/final_winter_study.py --count 9000 --records final-winter.csv > final-winter.json
npm run build
head -n 4500 commission.jsonl > viewer.jsonl
npm run atlas -- Two-companies.html viewer.jsonl
FULL_COMMISSION=1 python3 -m unittest -v test_commission
CAMPAIGN_SEEDS=10000 node --test --test-name-pattern='contract campaigns' test/long-replays.test.ts
python3 scripts/long_replays.py --contracts --count 1
python3 scripts/long_replays.py --winter
```

The larger commands above are for reproduction. Four batches of 1,000 deals completed the broader cross-engine replay suite, covering 144,000 plays on deals 0–3,999. The original [season](TRIALS.md) and [campaign studies](CAMPAIGN.md#reproduce-the-studies) have their own full replay commands. The contract replay command streams six campaigns per deal. It compares the Python traces with TypeScript decisions, hands, sales, insurance order, equipment, maps, cash, fire protection, both closing scores and winter settlements. Selected cases additionally restore state and replay every incident.

The extended CSVs in the replay archive cover deals 0–4,499 and 10,000–13,749. In those files, `winter_1` and `winter_2` list signed projects by address. A blank means the company never signed that winter. `vacant` means it signed without ordering any work. `standing_sites` lists the buildings at closing, in address order. `policy_sites` lists the active policies from oldest to newest. In each line of the paired orders file, `first` contains the shared year and `plans` gives each company's signed work and subsequent rounds. Only the engine can determine which cards those orders will draw.

Each strategy stores `outcomes` and counters for `all`, `base`, `dividend` and `commission`. Divide totals by `deals` within that group for means. Empty groups have zero successes. The raw `civic` and `at_least_16` fields are map conditions. Only the base subset can earn an award. Paired tables name the first and second strategy. Signed changes use second minus first on deals where both pass the base game. Missing count keys are zero.

`held_vacant` and `held_on_spark` count decisions at signing. `private_projects` counts new private buildings and `built_on_spark` counts the subset on a scheduled ignition site. `gap_stops`, `public_stops` and `fresh_stops` partition actual blocked sparks by winter gaps, public sites and same-year ruins. `cistern_water` credits only the heat offset after fire resistance, including a wave prevented entirely. Each cash balance reconciles to £8 plus premiums and renewals, less fees, claims, emergency water, purchases, works and office expenses. The final office is skipped on an unpaid claim.

### Browser checks

The optional smoke test uses an isolated Chromium profile and a temporary local server under `/CINDER/`. Install Playwright in a Python environment. It can use an installed Chromium on the path or one selected with `CHROMIUM`. Otherwise run `python3 -m playwright install chromium`.

```sh
npm run build
python3 -m pip install playwright
python3 scripts/check_commission.py
npm run portable
```

It checks the illustrated building guide, takes the game offline during a planned winter, decodes every cached illustration, reloads and undoes the proposal, changes the contract at signing, opens a recorded fire, tests the warehouse decision both ways, returns to the prior plan, checks a winter 2 revision and retries the two water orders after an offline reload. It runs at 320 × 568, 390 × 844 and 1366 × 850. The build also checks the dimensions, CSS references and cache entries of the artwork. For an in-place upgrade, start the earlier app under the same origin and path, leave D5 unsigned and update via the banner. Verify the old undo frames, pending assignments and other save slots before making a fresh move.

### Questions for a player trial

Run the contract exercise separately from the [Drought opening](PLAYTEST.md). Let players try D5 without revealing the outcomes. Alternate which contract is offered first. Record the choice, the stated reason and the player’s prediction before opening the replay.

1. Which sites are at risk if no crews arrive? Which could survive if the company pays for water?
2. What would the proposed project do to next year’s opening balance and policy count?
3. Does a square count toward the Commission? What about a surviving uninsured building?
4. After trying the other contract, would you change just one winter order? Ask the player to choose an address and explain why.
5. At closing, can the player find a decision that explains a changed street, an avoided loss or a missed target?

Compare first choices before discussing the examples. Keep changes made after seeing a replay separate from unaided discoveries. The simulated results establish what these strategies can do. Human discoverability and perceived difficulty still need observation.
