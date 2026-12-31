"""Rescore completed local Drought exercises. Each input is one first attempt."""
import argparse
from collections import Counter
import json
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from city import City, Wave


def attempt(data, fixed):
    game = City(0, limit=1, season="crosswinds")
    if not isinstance(data["sales"], list) or fixed and data["sales"] != ["D2"]:
        raise ValueError("Incorrect opening hand")
    game.reveal(data["sales"])
    orders = data["orders"]
    if not isinstance(orders, list) or not all(isinstance(w, list) for w in orders):
        raise ValueError("Expected an order list per wave")
    if any(not isinstance(m, list) for w in orders for m in w):
        raise ValueError("Expected card and targets")
    game.fire([Wave(tuple(tuple(move) for move in moves)) for moves in orders])
    if len(orders) != len(game.log[0]["waves"]):
        raise ValueError("Incomplete or extra wave")
    path = "B1" not in game.dead and {"C2", "C3"} <= game.dead
    survey = any(["S", "C3"] in w for w in orders)
    return {"firebreaks": path, "planner": path and survey and data["sales"] == ["D2"],
            "no_sale": not data["sales"], "losses": game.dead}


def score(receipt):
    if receipt["protocol"] != "cinder-opening-1":
        raise ValueError("Unknown study version")
    free = attempt(receipt["free"], False)
    fixed = attempt(receipt["fixed"], True)
    spark = receipt["prediction"]["spark"]
    cart = receipt["prediction"]["cart"]
    if spark not in ("same", "blocked", "moves") or cart not in ("2", "3", "later"):
        raise ValueError("Incomplete predictions")
    both = spark == "blocked" and cart == "3"
    return dict(completed=1, free_no_sale=free["no_sale"],
                free_save_both=free["no_sale"] and not free["losses"],
                free_leave_C2=free["no_sale"] and free["losses"] == {"C2"},
                free_leave_B1=free["no_sale"] and free["losses"] == {"B1"},
                free_firebreaks=free["firebreaks"], free_planner=free["planner"],
                fixed_firebreaks=fixed["firebreaks"], fixed_planner=fixed["planner"],
                fixed_only_planner=fixed["planner"] and not free["planner"],
                spark_correct=spark == "blocked", cart_correct=cart == "3", both_correct=both,
                free_firebreaks_and_both_correct=free["firebreaks"] and both,
                free_planner_and_both_correct=free["planner"] and both)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("files", type=Path, nargs="+")
    args = parser.parse_args()
    totals = Counter()
    seen = set()
    for path in args.files:
        if path.resolve() in seen:
            parser.error(f"File supplied twice: {path}")
        seen.add(path.resolve())
        try:
            totals.update(score(json.loads(path.read_text(encoding="utf-8"))))
        except (OSError, ValueError, TypeError, KeyError) as error:
            parser.error(f"{path}: {error}")
    print(json.dumps(totals, indent=2, sort_keys=True))


if __name__ == "__main__":
    main()
