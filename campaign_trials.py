"""Matched experiments. No hidden deck access or simulation of human choices."""
import argparse
from collections import Counter
import json

from city import SEASONS
from comparison import measure
from long_play import GEOGRAPHY, OPENINGS, QUOTES, campaign, single
from player import play


PLANS = ("vacant", "timber", "brick", "warehouse", "public")


def pairs(a, b):
    left, right = a.result == "win", b.result == "win"
    return ("both" if left and right else "control_only" if left else
            "variant_only" if right else "neither")


def metrics(g):
    # Score the single-season controls offline with the same confidence rule.
    # Only the confidence variant changes demand during the game.
    stats = measure(g, score_confidence=g.variant in ("", "confidence") and g.limit == 2)
    stats["policies"] = len(g.policies)
    assert stats["standing"] == 25 - len(g.dead)
    if g.variant == "campaign":
        public = len(public_lots(g))
        stats.update(public=public, occupied=stats["standing"] + public,
                     civic=int(stats["standing"] + public >= 16),
                     investment=sum(w["cost"] for w in g.winters))
    if g.variant == "confidence":
        restricted = [r for r in g.log_before if r["demand"] == 1]
        recovered = False
        if restricted:
            start = g.log_before.index(restricted[0])
            recovered = any(r["demand"] == 2 for r in g.log_before[start + 1:])
        assert stats["confidence"] == g.confidence
        stats.update(low_demand=int(bool(restricted)),
                     capped_rounds=len(restricted), recovered=int(recovered),
                     constrained=int(any(r["requested"] > 1 for r in restricted)))
    if g.variant == "reserve":
        stats.update(unused=g.water, exhausted=int(g.water == 0),
                     started_dry=int(any(not r["water"] for r in g.log_before)),
                     over_two=int(any(sum(w["cost"] for w in r["waves"]) > 4 for r in g.log)))
    return stats


def public_lots(game):
    return {p for p, v in game.works.items() if v in ("square", "cistern")}


def compare_results(row, control, g):
    row.setdefault("paired", Counter())[pairs(control, g)] += 1
    if g.result != "win" or control.result != "win":
        return
    joint = row.setdefault("joint", Counter())
    joint["more_standing_less_cash"] += int(len(g.dead) < len(control.dead)
                                             and g.cash < control.cash)
    joint["extra_standing"] += len(control.dead) - len(g.dead)
    joint["extra_cash"] += g.cash - control.cash
    if g.variant == "campaign":
        # A rebuilt cottage that burned again is a vacant lot at the end.
        def visible(city):
            return {p: v for p, v in city.works.items() if p not in city.dead or
                    v in ("square", "cistern")}

        joint["other_city"] += int(g.dead != control.dead or visible(g) != visible(control))
        joint["changed_outside_projects"] += int(bool(
            (control.dead ^ g.dead) - control.works.keys() - g.works.keys()))
        openings = len(g.dead - public_lots(g))
        original = len(control.dead - public_lots(control))
        joint["more_occupied_less_cash"] += int(openings < original and g.cash < control.cash)


def record(table, name, g, control=None):
    row = table.setdefault(name, dict(outcomes=Counter(), all=Counter(), wins=Counter()))
    outcome = f"Y{g.year} {g.result}" if g.variant == "campaign" and g.result != "win" else g.result
    row["outcomes"][outcome] += 1
    stats = metrics(g)
    row["all"].update(stats)
    if g.result == "win":
        row["wins"].update(stats)
    if control is not None:
        compare_results(row, control, g)


def study(which, count, start=0):
    if count < 1:
        raise ValueError("Need at least one deal")
    if start < 0 or start + count > 2**32:
        raise ValueError("Use deal numbers from 0 to 4294967295")
    table = {}
    for seed in range(start, start + count):
        if which == "opening":
            control = single(seed, opening="B1")
            record(table, "B1", control)
            for opening in OPENINGS:
                branch = control if opening == "B1" else single(seed, opening=opening)
                if opening != "B1":
                    record(table, opening, branch, control)
                if opening in ("B1", "C2"):
                    held = single(seed, opening=opening, strategy="hold_sales")
                    record(table, opening + "_hold_round_3", held, branch)
        elif which == "quotes":
            control = single(seed, quote="D2")
            record(table, "D2", control)
            for q in QUOTES:
                if q != "D2":
                    record(table, q, single(seed, quote=q), control)
        elif which == "geography":
            games = {k: single(seed, opening=k) for k in GEOGRAPHY}
            record(table, "save_both", games["save_both"])
            for key in ("leave_C2", "leave_B1"):
                record(table, key, games[key], games["save_both"])
            compare_results(table["leave_C2"].setdefault("vs_leave_B1", {}),
                            games["leave_B1"], games["leave_C2"])
        elif which == "campaign":
            games = {plan: campaign(seed, plan) for plan in PLANS}
            record(table, "vacant", games["vacant"])
            for plan in PLANS[1:]:
                record(table, plan, games[plan], games["vacant"])
            compare_results(table["public"].setdefault("vs_warehouse", {}),
                            games["warehouse"], games["public"])
        elif which in SEASONS:
            control = play(seed, season=which, adaptive=True)
            record(table, "standard", control)
            civic_control = single(seed, which, strategy="civic")
            record(table, "standard_civic", civic_control, control)
            for variant in ("confidence", "reserve"):
                other = single(seed, which, variant)
                record(table, variant, other, control)
                civic = single(seed, which, variant, strategy="civic")
                record(table, variant + "_civic", civic, civic_control)
                if variant == "reserve":
                    paced = single(seed, which, variant, strategy="paced")
                    record(table, "reserve_paced", paced, civic)
        else:
            raise ValueError("Unknown study")
    return dict(study=which, seeds=[start, start + count - 1], strategies=table)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("study", choices=["opening", "geography", "quotes", "campaign", *SEASONS])
    parser.add_argument("--count", type=int, default=10000)
    parser.add_argument("--start", type=int, default=0, help="first deal in this sample")
    args = parser.parse_args()
    print(json.dumps(study(args.study, args.count, args.start), indent=2, sort_keys=True))
