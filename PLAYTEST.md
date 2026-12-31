# Can players find the Crosswinds opening?

**Status** · Ready to run. No human observations are included. The [simulation](studies/opening.json) tests the consequences of choices. It cannot establish which choices people will find or why.

## Before the session

Give the participant the playable build without this guide, the walkthroughs or the trial results. Use **New game → Try the Drought opening**. This exercise uses its own save. The fixed opening deck makes the first hand reproducible without a participant ID.

Ask whether the player has seen the opening or the planner’s route. Keep experienced and first-time attempts separate. Explain the ordinary controls if needed. Avoid advice about sales, water, addresses or later incidents. Use consistent instructions for every participant.

> Keep your business solvent and pass the inspections in rounds 2, 4, 6 and 8. Play the first incident as you would in a full season. The game will then ask you to try another hand and make two predictions.

The first attempt is unprompted within the game’s ordinary forecast, spread and policy displays. The second starts with D2 already insured. Players see their first fire before the second, so any difference combines the specified hand with practice. The exercise cannot separate those effects.

## What to observe

1. Let the player complete both responses before discussing strategy. Record whether they checked Forecast, the property record, the draw or the wave costs. Do not open panels on their behalf.
2. The exercise supplies a hypothetical opening. Ask the player to explain their two predictions **before** selecting **Compare the openings**. Record the explanation in your own notes with consent. The game stores only moves and selections.
3. Compare the two routes. After revealing the explanation, offer **B1 saved** or **C2 saved** to play onward from deal 2. Record whether the player changes their round 3 sales and whether they can explain what that buys. Keep these follow-up observations separate from the first attempt. Then use **Compare the three maps** to revisit the longer hand. Ask how the location of an earlier loss affected the use of demolition.
4. With permission, use **Download my choices and predictions** once for this participant. Do this before starting another exercise. No upload occurs. Skip the export if the player declines.

## Score a group locally

Store one original file per participant in a private folder outside the repository. From the checkout run `python3 scripts/opening_study.py /path/to/first-attempts/*.json`. The script replays both responses under Drought, rejects illegal orders and prints counts. Use separate folders for different cohorts. The files contain no name, identifier or timestamp. A facilitator must exclude repeats. Two people may make identical decisions.

| Count | Interpretation |
| --- | --- |
| `completed` | Denominator for the completed exercises. Log any non-completions separately. |
| `free_no_sale` | Chose to draw the longer opening hand without making any sales. |
| `free_save_both`, `free_leave_C2`, `free_leave_B1` | No sales and either no losses, only C2 lost, or only B1 lost. These three outcomes have identical first-round cash and cards. Other outcomes are possible. |
| `free_firebreaks` | B1 survived and C2 and C3 fell on the free attempt, regardless of the sale or survey. |
| `free_planner` | The player also sold only D2 and surveyed C3. |
| `fixed_firebreaks`, `fixed_planner` | Same criteria after D2 was supplied. |
| `fixed_only_planner` | Matched the planner only on the second attempt. |
| `spark_correct`, `cart_correct`, `both_correct` | Predicted the blocked C2 spark, the cart in round 3, or both. |
| `free_firebreaks_and_both_correct` | Created both firebreaks on the free attempt and answered both questions correctly. Counts alternative first sales too. |
| `free_planner_and_both_correct` | Matched the planner before the prompt and answered both questions correctly. |

## Interpret with care

Report counts and denominators. A player can hit on the sequence by accident. Two correct multiple-choice answers can also be guesses. Use the explanation to check whether the player connects firebreaks to missing sparks and lost policy cards to the third-policy draw limit. Record intentional alternatives separately, including a decision to protect an uninsured district at the cost of a claim elsewhere. If the player made no sale, ask what they expected the engine to achieve. The longer hand can save both buildings. Letting C2 burn and saving C3 can also be a deliberate choice. Do not count this as failing to understand firebreaks.

If the player understands the firebreak but misses the cart, test a clearer pile display. If they find the line only with D2 supplied, check whether the effect of a sale on the first draw is legible. If they knowingly choose another viable route, record the tradeoff. Keep the existing Drought control fixed during these tests.
