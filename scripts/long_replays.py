"""Stream complete campaigns and isolated experiments to the browser rule tests."""
import argparse
from copy import deepcopy
import json
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from campaign_trials import PLANS
from city import PROJECTS, SEASONS, City
from commission_trials import RUNS, accounts, play, scores
from long_play import GEOGRAPHY, QUOTES, campaign, play_on, single, wave


def trace(seed, game, strategy):
    return dict(seed=seed, mode=game.variant or "drought", strategy=strategy,
                season="crosswinds" if game.variant == "campaign" else game.season,
                rounds=game.log, winters=game.winters, before=game.log_before,
                won=game.result == "win", cash=game.cash, policies=sorted(game.policies),
                order=game.order, dead=sorted(game.dead), works=game.works, shop=sorted(game.shop),
                pile=game.pile, discard=game.discard, confidence=game.confidence, water=game.water)


def fixtures(seeds):
    for seed in seeds:
        for plan in PLANS:
            yield trace(seed, campaign(seed, plan), plan)
        for season in SEASONS:
            for variant in ("reserve", "confidence"):
                strategies = ("adaptive", "civic")
                if variant == "reserve":
                    strategies += ("paced",)
                for strategy in strategies:
                    yield trace(seed, single(seed, season, variant, strategy=strategy), strategy)
        # Compare the two playable alternatives from the opening exercise.
        for source, strategy in (("B1", "adaptive"), ("C2", "hold_sales")):
            yield trace(seed, single(seed, opening=source, strategy=strategy), source)


def contract_cases(seeds):
    for seed in seeds:
        for name in RUNS:
            game = play(seed, name)
            yield dict(trace(seed, game, name), contract=game.contract, scores=scores(game),
                       accounts=accounts(game))


def geography_cases(seeds):
    """Play opening alternatives with identical finances and policy cards."""
    for seed in seeds:
        for name in GEOGRAPHY:
            yield trace(seed, single(seed, opening=name), name)


def quote_cases(seeds):
    """Keep the B1 response fixed across all ten alternative first sales."""
    for seed in seeds:
        for policy in QUOTES:
            yield trace(seed, single(seed, quote=policy), "quote_" + policy)


def recorded_winter():
    """Reproduce the exact first year in the playable deal 16 exercise."""
    path = Path(__file__).resolve().parents[1] / "src/engine/decisions.json"
    game = City(16, variant="campaign")
    for r in json.loads(path.read_text(encoding="utf-8"))["16"]["rounds"]:
        game.reveal(r["sales"].split())
        game.fire([wave(*w) for w in r.get("waves", [["$ E5"], ["$ C3"], []])])
        if game.phase == "equipment":
            game.equip(r.get("buy", ""))
    return game


def winter_cases():
    """Try all uses of D5 on the exact playable closing city of deal 16."""
    game = recorded_winter()
    for use in ("vacant", *PROJECTS):
        branch = deepcopy(game)
        branch.winter({} if use == "vacant" else {"D5": use})
        yield trace(16, play_on(branch, "public"), use)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--count", type=int, default=3)
    parser.add_argument("--start", type=int, default=0, help="first deal in this sample")
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--contracts", action="store_true", help="contract plans and controls")
    group.add_argument("--winter", action="store_true", help="six reconstruction paths on deal 16")
    group.add_argument("--geography", action="store_true", help="three equal-cost Drought openings")
    group.add_argument("--quotes", action="store_true", help="all first sales with B1 rescued")
    args = parser.parse_args()
    if args.count < 1:
        parser.error("count must be positive")
    if args.start < 0 or args.start + args.count > 2**32:
        parser.error("Use deal numbers from 0 to 4294967295")
    seeds = range(args.start, args.start + args.count)
    if args.winter:
        cases = winter_cases()
    elif args.contracts:
        cases = contract_cases(seeds)
    elif args.quotes:
        cases = quote_cases(seeds)
    elif args.geography:
        cases = geography_cases(seeds)
    else:
        cases = fixtures(seeds)
    for case in cases:
        print(json.dumps(case, separators=(",", ":")))
