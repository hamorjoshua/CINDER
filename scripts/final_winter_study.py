"""Do the two proposed targets still separate companies that build to different margins?"""
import argparse
from collections import Counter
from copy import deepcopy
import csv
import json
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from city import City
from commission_trials import paired, record
from long_play import contract_plan, play_on


# Goals are building counts entering year 3. A company can run out of money,
# lots, or both before reaching its aim. The actual contracts never change.
AIMS = {"dividend": range(15, 21), "commission": range(16, 21)}
DEFAULTS = {"dividend": 16, "commission": 20}


def branches(seed, strategy):
    before = play_on(City(seed, variant="campaign"), strategy, pause_at_winter=2)
    for aim in AIMS[strategy]:
        if before.result:
            # All starts stay in the denominator, even when the final winter
            # is never reached. Recording an outcome does not mutate it.
            yield aim, before
            continue
        city = deepcopy(before)
        plan = contract_plan(city.board(), strategy, final_aim=aim)
        city.winter(plan)
        yield aim, play_on(city, strategy)


def study(count, start=0, *, records=None):
    if count < 1 or start < 0 or start + count > 2**32:
        raise ValueError("Use a positive count and deals from 0 to 4294967295")
    strategies, pairs = {}, {}
    writer = None
    for seed in range(start, start + count):
        for strategy in AIMS:
            previous = None
            for aim, game in branches(seed, strategy):
                name = f"{strategy}_{aim}"
                stats, score = record(strategies, name, game)
                plan = game.winters[1] if len(game.winters) == 2 else None
                threshold = dict(signed=int(plan is not None),
                                 commission_17=int(score["base"] and stats["standing"] >= 17),
                                 both_17=int(score["dividend"] and stats["standing"] >= 17))
                strategies[name].setdefault("sensitivity", Counter()).update(threshold)
                if records is not None:
                    data = dict(deal=seed, strategy=name, contract=game.contract,
                                result=game.result, year=game.year, **score, **stats, **threshold)
                    if writer is None:
                        writer = csv.DictWriter(records, fieldnames=list(data))
                        writer.writeheader()
                    writer.writerow(data)
                if previous:
                    prior, path, prior_plan = previous
                    pair = pairs.setdefault(f"{prior} vs {name}", {})
                    paired(pair, path, (stats, score))
                    change = pair.setdefault("winter_2", Counter())
                    change["both_reached"] += int(plan is not None)
                    change["different_plans"] += int(prior_plan != plan)
                previous = name, (stats, score), plan
    return dict(seeds=[start, start + count - 1], defaults=DEFAULTS,
                strategies=strategies, pairs=pairs)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--count", type=int, default=10000)
    parser.add_argument("--start", type=int, default=0)
    parser.add_argument("--records", type=argparse.FileType("w", encoding="utf-8"))
    args = parser.parse_args()
    print(json.dumps(study(args.count, args.start, records=args.records), indent=2, sort_keys=True))
