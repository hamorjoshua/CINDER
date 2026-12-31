"""Run the seeded controls, adaptive trials, or single-seed traces."""
import argparse
import json
from collections import Counter
from city import SEASONS
from comparison import compare
from player import play, best, allocations

MODES = {
    "reference": dict(purchases={1: "I", 3: "R"}),
    "RH": {}, "one unit": dict(limit=1), "charter": dict(city=True),
    "dispatch only": dict(dispatch_only=True),
    "charter dispatch only": dict(dispatch_only=True, city=True),
    "planner": dict(adaptive=True), "planner charter": dict(adaptive=True, city=True),
    "planner one unit": dict(adaptive=True, limit=1),
}
PAIRED = {"dispatch only": "RH", "charter dispatch only": "charter",
          "planner": "RH", "planner charter": "charter", "planner one unit": "one unit"}


def run(n):
    """Reproduce the paper study, including its pre-payment dispatch counts."""
    statuses = {}
    results = {}
    for key, kwargs in MODES.items():
        best.cache_clear()
        allocations.cache_clear()
        status, examples = [], {}
        standing, choices, waves, purchases, sales = (Counter() for _ in range(5))
        cash = []
        for seed in range(n):
            game = play(seed, published=True, **kwargs)
            status.append(game.result)
            examples.setdefault(game.result, seed)
            if game.result == "win":
                standing[25 - len(game.dead)] += 1
                cash.append(game.cash)
                waves[sum(len(r["waves"]) > 1 for r in game.log)] += 1
            if key in PAIRED:
                purchases[",".join(str(i) + r["buy"] for i, r in enumerate(game.log, 1)
                                   if r.get("buy")) or "none"] += 1
                sales["/".join(" ".join(r["sales"]) for r in game.log)] += 1
                for i, r in enumerate(game.log, 1):
                    choices[i, tuple(w["moves"] for w in r["waves"])] += 1
        statuses[key] = status
        entry = dict(outcomes=Counter(status), example_seeds=examples,
                     buildings_on_wins=standing, incidents_with_spread_on_wins=waves,
                     total_cash_on_wins=sum(cash))
        if key in PAIRED:
            entry["paired"] = Counter(f"{x} -> {y}" for x, y in zip(statuses[PAIRED[key]], status))
            entry["purchases"] = purchases
            entry["sales"] = sales
            entry["distinct_dispatches_per_round"] = Counter(i for i, _ in choices)
        results[key] = entry
    return dict(seeds=[0, n - 1], plans=results)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--count", type=int, default=10000)
    task = parser.add_mutually_exclusive_group()
    task.add_argument("--seed", type=int)
    task.add_argument("--compare", action="store_true",
                      help="pair the two seasons on each seed in all three rule sets")
    parser.add_argument("--season", choices=SEASONS, default="original")
    parser.add_argument("--firebreak", action="store_true",
                        help="try the round-seven C4 firebreak on a Crosswinds seed")
    parser.add_argument("--mode", choices=MODES, default="planner")
    args = parser.parse_args()
    if args.count <= 0:
        parser.error("--count must be positive")
    if args.season != "original" and args.seed is None:
        parser.error("use --season with --seed, or --compare to run both forecasts")
    if args.firebreak and args.season != "crosswinds":
        parser.error("use --firebreak with --season crosswinds and --seed")
    if args.compare:
        report = compare(args.count)
    elif args.seed is None:
        report = run(args.count)
    else:
        if args.season != "original" and not MODES[args.mode].get("adaptive"):
            parser.error("scripted controls are for the original season only")
        g = play(args.seed, season=args.season, firebreak=args.firebreak, **MODES[args.mode])
        report = dict(log=g.log, outcome=g.result)
    print(json.dumps(report, indent=2, sort_keys=True))
