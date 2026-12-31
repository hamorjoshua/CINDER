"""Refresh the browser fixtures or stream a larger cross-engine replay test."""
import argparse
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import player
from long_play import campaign

# Keep the six published controls byte-for-byte, including their implicit
# season. The new cases cover quiet rounds, inspections, the charter and office losses.
CASES = {
    "original": [(0, "standard"), (0, "charter"), (3, "charter"),
                 (1, "drought"), (22, "charter"), (9, "standard")],
    "crosswinds": [(0, "standard"), (0, "charter"), (0, "drought"),
                   (16, "charter"), (58, "standard"), (3, "standard"), (59, "charter")],
}


def fixture(seed, mode, season, firebreak=False):
    game = player.play(seed, adaptive=True, city=mode == "charter",
                       limit=1 if mode == "drought" else 2, season=season, firebreak=firebreak)
    case = dict(seed=seed, mode=mode)
    if season != "original":
        case["season"] = season
    if firebreak:
        case["firebreak"] = True
    case.update(win=game.result == "win", cash=game.cash,
                dead=sorted(game.dead), rounds=game.log)
    return case


def two_cities(seed=0):
    """Export orders only. The app calculates every outcome from the seed."""
    def orders(row):
        result = dict(sales=" ".join(row["sales"]),
                      waves=[[" ".join(m) for m in w["moves"]] for w in row["waves"]])
        if row.get("buy"):
            result["buy"] = row["buy"]
        return result

    data = dict(seed=seed, plans={})
    for name in ["warehouse", "public"]:
        game = campaign(seed, name)
        assert game.result == "win"
        rounds = [orders(r) for r in game.log]
        data.setdefault("first", rounds[:8])
        assert data["first"] == rounds[:8]
        data["plans"][name] = dict(projects=[w["projects"] for w in game.winters],
                                    rounds=rounds[8:])
    return data


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--sweep", type=int, help="stream seven plays per seed as JSON lines")
    args = parser.parse_args()
    if args.sweep is None:
        fixtures = [fixture(seed, mode, season) for season, cases in CASES.items()
                    for seed, mode in cases]
        (ROOT / "test" / "fixtures.json").write_text(
            json.dumps(fixtures, indent=2) + "\n", encoding="utf-8",
        )
        (ROOT / "src" / "engine" / "cities.json").write_text(
            json.dumps(two_cities(), indent=2) + "\n", encoding="utf-8",
        )
    elif args.sweep < 1:
        parser.error("--sweep must be positive")
    else:
        for seed in range(args.sweep):
            for season in CASES:
                for mode in ("standard", "charter", "drought"):
                    print(json.dumps(fixture(seed, mode, season)))
            print(json.dumps(fixture(seed, "standard", "crosswinds", firebreak=True)))
