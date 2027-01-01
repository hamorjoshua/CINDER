"""Matched three-year contracts. All strategies see only public forecasts and ordinary draws."""
import argparse
import csv
from collections import Counter
import json

from campaign_trials import PLANS, metrics
from city import (CHARTER, PRICE, PROJECTS, SITES, VALUE, YEARS, City, Wave,
                  kind_at, neighbors, spread)
from long_play import campaign, orders


TARGETS = CHARTER["contracts"]
# The first name controls capital works. The second controls sales, dispatch,
# equipment and the signed objective. Omitting cisterns leaves their cost in cash.
RUNS = {
    "dividend": ("dividend", "dividend", False),
    "commission": ("commission", "commission", False),
    "dividend_with_civic_plan": ("commission", "dividend", False),
    "commission_with_lean_plan": ("dividend", "commission", False),
    "dividend_without_cisterns": ("dividend", "dividend", True),
    "commission_without_cisterns": ("commission", "commission", True),
}


def play(seed, name):
    if name in PLANS:
        return campaign(seed, name)
    plan, contract, omit = RUNS[name]
    return campaign(seed, plan, contract=contract, omit_cisterns=omit)


# Selected illustrations, outside the matched strategy totals. Each pair
# replays one sequence of orders. An altered draw must still pay for exactly
# the same orders, even when a cistern makes some of the water redundant.
ONE_LOT = {"C5": (47, "dividend", "brick"), "B3": (86, "brick", "cistern")}


def one_lot(site):
    seed, strategy, project = ONE_LOT[site]
    script = play(seed, strategy)
    games = []
    for build in (False, True):
        g = City(seed, variant="campaign")
        for r in script.log:
            g.reveal(r["sales"])
            g.fire([Wave(w["moves"]) for w in r["waves"]])
            if g.phase == "equipment":
                g.equip(r.get("buy", ""))
            elif g.phase == "winter":
                plan = script.winters[g.year - 1]["projects"].copy()
                if g.year == 2 and build:
                    assert site not in plan
                    plan[site] = project
                g.winter(plan)
        assert g.result == "win"
        games.append(g)
    return games


def accounts(g):
    """Reconcile cash and separate deliberate breaks from this year's new ruins."""
    receipts = Counter(renewals=0, fees=0, purchases=0, overhead=0, gap_stops=0,
                       public_stops=0, fresh_stops=0, cistern_water=0)
    plans = {w["after"]: w["projects"] for w in g.winters}
    dead, public, held, works = set(), set(), set(), {}
    supply = Counter()

    def served(heat):
        # Only credit water that offset heat after resistance. The final
        # automatic stop often has no entry in a crew's list of assignments.
        return sum(min(supply[p], v - int(kind_at(p, works) in ("B", "T")))
                   for p, v in heat.items() if p in supply)

    for n, incident in enumerate(g.log):
        if n in plans:
            works.update(plans[n])
            for p, project in plans[n].items():
                if PROJECTS[project]["kind"]:
                    dead.remove(p)
                else:
                    public.add(p)
                    if project == "cistern":
                        supply.update(neighbors(p).values())
            held = dead - public
        wind, cap, sites = YEARS[n // 8][n % 8]
        sparks = set(sites.split())
        receipts["gap_stops"] += len(sparks & held)
        receipts["public_stops"] += len(sparks & public)
        receipts["fresh_stops"] += len((sparks & dead) - held - public)
        if supply:
            receipts["cistern_water"] += served({p: 2 for p in sparks - dead})
        for i, wave in enumerate(incident["waves"], 1):
            dead.update(wave["lost"])
            if supply and i < cap and ("live" in incident or i < len(incident["waves"])):
                receipts["cistern_water"] += served(spread(wave["burned"], dead, wind))
        receipts["fees"] += len(incident["sales"])
        receipts["purchases"] += PRICE.get(incident.get("buy"), 0)
        if "live" in incident:
            receipts["renewals"] += incident["live"] // 3
            receipts["overhead"] += 6
    assert dead == g.dead
    return receipts


def construction(g):
    """Score lots at the moment a plan is signed, including a second decision to wait."""
    stats = Counter(held_vacant=0, held_on_spark=0, private_projects=0, built_on_spark=0,
                    projects=0, rebuilt_premiums=0)
    stats.update({key: 0 for key in PROJECTS})
    empty, built = set(), {}
    plans = {w["after"]: w["projects"] for w in g.winters}
    for n, incident in enumerate(g.log, 1):
        stats["rebuilt_premiums"] += sum(
            VALUE[PROJECTS[built[p]]["kind"]] for p in incident["hand"] if p in built)
        for wave in incident["waves"]:
            empty.update(wave["lost"])
        if n in plans:
            works = plans[n]
            sites = {p for _, _, sparks in YEARS[n // 8] for p in sparks.split()}
            assert works.keys() <= empty
            empty.difference_update(works)
            built.update(works)
            stats["held_vacant"] += len(empty)
            stats["held_on_spark"] += len(empty & sites)
            stats["projects"] += len(works)
            stats.update(works.values())
            for p, kind in works.items():
                if PROJECTS[kind]["kind"]:
                    stats["private_projects"] += 1
                    stats["built_on_spark"] += int(p in sites)
    stats["vacancies"] = len(empty)
    assert len(SITES - g.dead) + stats["vacancies"] + stats["square"] + stats["cistern"] == len(SITES)
    return stats


def scores(g):
    # Evaluate both optional goals on every path, including the five unchanged
    # control plans. A failed base inspection cannot earn either objective.
    passed = g.result == "win" or g.result in TARGETS
    return dict(base=passed, dividend=passed and g.cash >= TARGETS["dividend"],
                commission=passed and len(SITES - g.dead) >= TARGETS["commission"])


def record(rows, name, g, *, core=False):
    row = rows.setdefault(name, dict(outcomes=Counter(), all=Counter(), base=Counter(),
                                      dividend=Counter(), commission=Counter(),
                                      cash_thresholds=Counter(), building_thresholds=Counter()))
    outcome = "win" if g.result == "win" else f"Y{g.year} {g.result}"
    row["outcomes"][outcome] += 1
    stats = metrics(g)
    stats.update(construction(g))
    if not core:
        stats.update(accounts(g))
        assert stats["gap_stops"] + stats["public_stops"] + stats["fresh_stops"] == stats["blocked_sparks"]
        assert g.cash == (8 + stats["premiums"] + stats["renewals"] - stats["fees"] - stats["purchases"]
                          - stats["overhead"] - stats["water_spend"] - stats["claims"] - stats["investment"])
    stats["deals"] = 1
    row["all"].update(stats)
    score = scores(g)
    for key, passed in score.items():
        if passed:
            row[key].update(stats)
    if score["base"]:
        row["base"]["both_contracts"] += int(score["dividend"] and score["commission"])
        for limit in range(40, 66, 5):
            row["cash_thresholds"][str(limit)] += int(g.cash >= limit)
        for limit in range(14, 21):
            row["building_thresholds"][str(limit)] += int(stats["standing"] >= limit)
    return stats, score


def paired(row, a, b):
    """Directional comparisons over identical deals, with a common denominator for deltas."""
    first, second = a[1], b[1]
    for objective in first:
        left, right = first[objective], second[objective]
        which = "both" if left and right else "first_only" if left else "second_only" if right else "neither"
        row.setdefault(objective, Counter())[which] += 1
    if not (first["base"] and second["base"]):
        return
    diff = row.setdefault("second_minus_first_on_base_pairs", Counter())
    for field, n in a[0].items():
        if field != "deals":
            diff[field] += b[0][field] - n
    x, y = a[0], b[0]
    joint = row.setdefault("base_pairs", Counter())
    joint["more_buildings_less_cash"] += int(y["standing"] > x["standing"] and y["cash"] < x["cash"])
    joint["more_buildings_more_spent"] += int(y["standing"] > x["standing"] and
                                              y["investment"] > x["investment"])
    joint["fewer_projects_more_cash_first"] += int(x["projects"] < y["projects"] and
                                                  x["cash"] > y["cash"])
    joint["opposite_successes"] += int(first["dividend"] and not first["commission"]
                                      and second["commission"] and not second["dividend"])
    joint["first_richer"] += int(x["cash"] > y["cash"])
    joint["second_richer"] += int(x["cash"] < y["cash"])


def street_record(g):
    """Keep the optional CSV independently readable down to each signed order."""
    def plan(i):
        if i >= len(g.winters):
            return ""
        projects = sorted(g.winters[i]["projects"].items())
        return " ".join(f"{p}={kind}" for p, kind in projects) or "vacant"

    return dict(winter_1=plan(0), winter_2=plan(1),
                standing_sites=" ".join(sorted(SITES - g.dead)), policy_sites=" ".join(g.order))


def study(count, start=0, *, records=None, replays=None, core=False):
    """Use core for the original benchmark, before individual receipts and street lists."""
    if count < 1 or start < 0 or start + count > 2**32:
        raise ValueError("Use a positive count and deals from 0 to 4294967295")
    strategies, pairs = {}, {}
    writer = None
    comparisons = [("dividend", "commission"), ("public", "commission"),
                   ("warehouse", "dividend"), ("dividend", "dividend_with_civic_plan"),
                   ("commission_with_lean_plan", "commission"),
                   ("dividend_without_cisterns", "dividend"),
                   ("commission_without_cisterns", "commission")]
    for seed in range(start, start + count):
        runs = {}
        first = None
        plans, book = {}, {}
        for name in (*PLANS, *RUNS):
            game = play(seed, name)
            if first is None:
                first = game.log[:8]
            assert game.log[:8] == first
            runs[name] = record(strategies, name, game, core=core)
            plans[name] = [w["projects"] for w in game.winters]
            if replays is not None and name in TARGETS:
                book[name] = dict(projects=plans[name], rounds=[orders(r) for r in game.log[8:]])
            if records is not None:
                stats, score = runs[name]
                record_row = dict(deal=seed, strategy=name, contract=game.contract,
                                  result=game.result, year=game.year, **score, **stats)
                if not core:
                    record_row.update(street_record(game))
                if writer is None:
                    writer = csv.DictWriter(records, fieldnames=list(record_row))
                    writer.writeheader()
                writer.writerow(record_row)
        if replays is not None:
            case = dict(seed=seed, first=[orders(r) for r in first], plans=book)
            print(json.dumps(case, separators=(",", ":")), file=replays)
        for left, right in comparisons:
            row = pairs.setdefault(f"{left} vs {right}", {})
            paired(row, runs[left], runs[right])
            for i, (x, y) in enumerate(zip(plans[left], plans[right]), 1):
                winter = row.setdefault(f"winter_{i}", Counter())
                winter["both_reached"] += 1
                winter["different_plans"] += int(x != y)
                winter["different_sites"] += int(x.keys() != y.keys())
                winter["first_built_less"] += int(len(x) < len(y))
    return dict(seeds=[start, start+count-1], targets=TARGETS, strategies=strategies, pairs=pairs)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--count", type=int, default=10000)
    parser.add_argument("--start", type=int, default=0)
    parser.add_argument("--records", type=argparse.FileType("w", encoding="utf-8"),
                        help="optional per-deal CSV")
    parser.add_argument("--replays", type=argparse.FileType("w", encoding="utf-8"),
                        help="optional paired specialist orders for the offline study viewer")
    parser.add_argument("--core", action="store_true",
                        help="use the original benchmark columns, omitting receipts and street lists")
    args = parser.parse_args()
    result = study(args.count, args.start, records=args.records, replays=args.replays, core=args.core)
    print(json.dumps(result, indent=2, sort_keys=True))
