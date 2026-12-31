"""Measure choices available on the board, independently of the chosen response."""
from collections import Counter
from functools import lru_cache

from city import (CHARTER, CLAIM, PROJECTS, SEASONS, SITES, START, YEARS, confidence_after,
                  kind_at, spread, threats)
from player import allocations, play


@lru_cache(25000)
def competing(demand, crews, water, site, insured, cash, works=()):
    """Can the crew afford two different maximal sets of rescues this wave?

    Check actual cards, reach, emergency limits and immediate bills. A cart
    that covers both threats isn't a dilemma. Demolition cannot count as a
    save. For this single wave a new cistern can always sit on its target.
    """
    if len(demand) < 2:
        return False
    # Every feasible rescue is in the union. A unique maximal plan would
    # rescue that whole union. No partial watering can improve a plan.
    possible = set()
    most = 0
    surveyors = len(crews.intersection("SK"))
    built = dict(works)
    for moves, lost in allocations(demand, crews, water, site):
        claims = insured.intersection(lost)
        bill = (sum(CLAIM[kind_at(p, built)] for p in claims) - 2 * min(surveyors, len(claims))
                + 2 * sum(m[0] == "$" for m in moves))
        if bill > cash:
            continue
        if not lost:
            return False
        possible.update(p for p, _ in demand if p not in lost)
        most = max(most, len(demand) - len(lost))
    return len(possible) > most


def measure(game, *, score_confidence=False):
    """Count events on the path actually played, including an unfinished last round."""
    metrics = Counter(competing_second_waves=0, competing_after_opening=0,
                      shielding_rescues=0, second_waves=0)
    policies = SITES.intersection(START)
    dead = frozenset()
    cash = 8
    water = CHARTER["reserve"] if game.variant == "reserve" else game.limit
    confidence = CHARTER["confidence"]["initial"]
    built, works = {}, ()
    winters = {w["after"]: w for w in game.winters}
    for rnd, row in enumerate(game.log, 1):
        # Reconstruct each opening map from the orders signed up to this
        # point. A cistern or warehouse from a later year cannot affect it.
        if rnd - 1 in winters:
            winter = winters[rnd - 1]
            cash -= winter["cost"]
            built.update(winter["projects"])
            works = tuple(sorted(built.items()))
            new = {p for p, v in winter["projects"].items() if PROJECTS[v]["kind"]}
            policies = policies.difference(winter["expired"]).union(new)
            dead = dead.difference(new)
        if game.variant == "campaign":
            wind, cap, sparks = YEARS[(rnd - 1) // 8][(rnd - 1) % 8]
            metrics["quiet_incidents"] += int(not row["waves"])
        else:
            wind, cap, sparks = SEASONS[game.season][rnd - 1]
        metrics["blocked_sparks"] += len(dead.intersection(sparks.split()))
        policies = policies.union(row["sales"])
        cash += row["premium"] - len(row["sales"])
        metrics["premiums"] += row["premium"]
        crews = frozenset(row["hand"]) - SITES
        if game.variant != "reserve":
            water = game.limit
        site = None
        insured = policies
        for i, w in enumerate(row["waves"], 1):
            if i == 2:
                metrics["second_waves"] += 1
                if competing(tuple(w["need"].items()), crews, water, site,
                             policies.intersection(w["need"]), cash, works):
                    metrics["competing_second_waves"] += 1
                    if rnd > 1:
                        metrics["competing_after_opening"] += 1
            rescued = w["need"].keys() - set(w["lost"]) - policies
            metrics["uninsured_rescues"] += len(rescued)
            metrics["demolitions"] += len(w["lost"]) - len(w["burned"])
            metrics["water_spend"] += w["cost"]
            metrics["claims"] += w["claims"]
            dead = dead.union(w["lost"])
            policies = policies.difference(w["lost"])
            if rescued and i < cap:
                # Hold all other assignments fixed. Would letting just this
                # uninsured rescue burn increase an insured neighbor's need?
                fires = set(w["burned"])
                actual = threats(spread(fires, dead, wind), dead, works)
                for p in rescued:
                    other = threats(spread(fires | {p}, dead | {p}, wind), dead | {p}, works)
                    if any(other[q] > actual.get(q, 0) for q in policies.intersection(other)):
                        metrics["shielding_rescues"] += 1
            for card, *targets in w["moves"]:
                if card == "I":
                    if not site:
                        site = targets[0]
                else:
                    crews = crews.difference({card})
            cash -= w["cost"] + w["claims"]
            water -= w["cost"] // 2
        cash = row.get("cash", cash)
        if score_confidence and "cash" in row:
            confidence = confidence_after(confidence, row["waves"], insured, dead)
    if score_confidence:
        metrics["confidence"] = confidence
        metrics["below_50"] = int(confidence < CHARTER["confidence"]["threshold"])
    metrics["standing"] = len(SITES - dead)
    metrics["cash"] = game.cash
    metrics["at_least_16"] = int(metrics["standing"] >= 16)
    metrics["had_competition"] = int(metrics["competing_second_waves"] > 0)
    metrics["had_later_competition"] = int(metrics["competing_after_opening"] > 0)
    return metrics


def _report():
    fields = ("outcomes", "buildings_on_wins", "totals_all_deals",
              "totals_on_wins", "totals_on_joint_wins")
    report = {field: {s: Counter() for s in SEASONS} for field in fields}
    report["paired_wins"] = Counter(original=0, crosswinds=0, both=0, neither=0)
    return report


def _pair(report, games):
    """Keep every attempt, each season's wins and the intersection separate."""
    wins = {}
    for season, game in games.items():
        report["outcomes"][season][game.result] += 1
        stats = measure(game)
        report["totals_all_deals"][season].update(stats)
        if game.result == "win":
            report["buildings_on_wins"][season][stats["standing"]] += 1
            report["totals_on_wins"][season].update(stats)
            wins[season] = stats
    if len(wins) == 2:
        report["paired_wins"]["both"] += 1
        for season, stats in wins.items():
            report["totals_on_joint_wins"][season].update(stats)
    else:
        report["paired_wins"][next(iter(wins), "neither")] += 1
    return wins


def _objectives(report, standard, charter):
    # A charter win also passes Standard. Its orders demonstrate that a
    # shortfall on the same seed was avoidable under the same physical rules.
    for season in standard.keys() & charter.keys():
        a, b = standard[season], charter[season]
        report[season]["both_won"] += 1
        if a["standing"] < 16:
            report[season]["reached_16_from_below"] += 1
        if a["standing"] < b["standing"] and a["cash"] > b["cash"]:
            report[season]["more_buildings_less_cash"] += 1


def _firebreak(report, game, other):
    report["transitions"][f"{game.result} -> {other.result}"] += 1
    if other.result == "win":
        report["totals_on_wins"].update(measure(other))
        if game.result == "win":
            delta = len(game.dead) - len(other.dead)
            change = "more" if delta > 0 else "fewer" if delta < 0 else "same"
            report["standing_on_joint_wins"][change] += 1


def compare(n):
    """Pair identical seed numbers, across seasons and across objectives."""
    if n < 1:
        raise ValueError("At least one seed is required")
    modes = {"standard": {}, "charter": {"city": True}, "drought": {"limit": 1}}
    results = {name: _report() for name in modes}
    objectives = {season: Counter() for season in SEASONS}
    alternative = dict(transitions=Counter(), totals_on_wins=Counter(),
                       standing_on_joint_wins=Counter())
    for seed in range(n):
        wins = {}
        for name, rules in modes.items():
            games = {s: play(seed, adaptive=True, season=s, **rules) for s in SEASONS}
            wins[name] = _pair(results[name], games)
            if name == "standard":
                # Apply the same visible-board rule to every seed, without
                # using hindsight to pick only the failed deals.
                other = play(seed, season="crosswinds", firebreak=True)
                _firebreak(alternative, games["crosswinds"], other)
        _objectives(objectives, wins["standard"], wins["charter"])
    return dict(seeds=[0, n - 1], modes=results, charter_vs_standard=objectives,
                crosswinds_standard_with_break=alternative)
