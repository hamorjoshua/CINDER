"""Change only D5 in winter one. Follow actual draws through the second winter."""
import argparse
from collections import Counter
from copy import deepcopy
import csv
import json
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from city import CLAIM, City, PROJECTS, VALUE
from commission_trials import record, paired
from long_play import play_on
from player import dispatch, equipment, sales


def opening(seed):
    """Use the strategy study's common opening. The playable deal 16 has its own orders."""
    g = City(seed, variant="campaign")
    while g.phase == "sales":
        g.fire(dispatch(g.reveal(sales(g.board()))))
        if g.phase == "equipment":
            g.equip(equipment(g.board()))
    return g


def second_year(game):
    rows = game.log[8:16]
    project = game.winters[0]["projects"].get("D5")
    kind = PROJECTS[project]["kind"] if project else ""
    rate = VALUE.get(kind, 0)
    fires = [w for r in rows for w in r["waves"]]
    north = rows[1]["waves"] if len(rows) >= 2 else []
    # A new private project is insured until it falls or the winter arrives.
    # Attribute only its own claim, with any survey reduction at this site.
    loss = next((w for w in fires if "D5" in w["lost"]), None)
    surveyed = loss and any(m[0] in ("S", "K") and m[1] == "D5" for m in loss["moves"])
    return dict(
        reached_north=int(len(rows) >= 2),
        d5_threatened_in_north=int(any("D5" in w["need"] for w in north)),
        d5_lost_in_north=int(any("D5" in w["lost"] for w in north)),
        d4_threatened_in_north=int(any("D4" in w["need"] for w in north)),
        d4_lost_in_north=int(any("D4" in w["lost"] for w in north)),
        d3_lost_in_north=int(any("D3" in w["lost"] for w in north)),
        d5_lost_in_year=int(loss is not None),
        d5_claims=CLAIM[kind] - 2 * int(surveyed) if loss else 0,
        d5_premiums=sum(rate for r in rows if "D5" in r["hand"]),
        d5_water=2*sum(tuple(m) == ("$", "D5") for w in fires for m in w["moves"]),
        water_spend=sum(w["cost"] for w in fires),
        claims=sum(w["claims"] for w in fires),
        passed_second=len(game.winters) == 2,
    )


def study(count, start=0, *, records=None):
    if count < 1 or start < 0 or start + count > 2**32:
        raise ValueError("Use a positive count and deals from 0 to 4294967295")
    uses = ("vacant", *PROJECTS)
    strategies, pairs = {}, {}
    included, writer = Counter(), None
    for seed in range(start, start+count):
        before = opening(seed)
        if before.phase != "winter":
            included["failed_first_year"] += 1
        elif "D5" not in before.dead:
            included["still_standing"] += 1
        elif before.cash < max(p["cost"] for p in PROJECTS.values()):
            included["insufficient_funds"] += 1
        else:
            included["matched"] += 1
            results = {}
            for use in uses:
                city = deepcopy(before)
                city.winter({} if use == "vacant" else {"D5": use})
                play_on(city, "public")
                results[use] = record(strategies, use, city)
                flow = second_year(city)
                strategies[use].setdefault("year_two", Counter()).update(flow)
                if records is not None:
                    stats, scores = results[use]
                    data = dict(deal=seed, use=use, result=city.result, year=city.year,
                                **scores, **stats, **{"y2_"+k: v for k,v in flow.items()})
                    if writer is None:
                        writer = csv.DictWriter(records, fieldnames=list(data))
                        writer.writeheader()
                    writer.writerow(data)
            for use in PROJECTS:
                paired(pairs.setdefault("vacant vs "+use, {}), results["vacant"], results[use])
    return dict(seeds=[start, start+count-1], inclusion=included, strategies=strategies, pairs=pairs)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--count", type=int, default=10000)
    parser.add_argument("--start", type=int, default=0)
    parser.add_argument("--records", type=argparse.FileType("w", encoding="utf-8"))
    args = parser.parse_args()
    print(json.dumps(study(args.count, args.start, records=args.records), indent=2, sort_keys=True))
