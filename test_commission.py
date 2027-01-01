"""Winter terms and the matched experiments in the Rebuilding Commission."""
import csv
from copy import deepcopy
from io import StringIO
import json
import os
from pathlib import Path
import unittest

from campaign_trials import PLANS
from city import City, SITES, Wave, YEARS
from commission_trials import RUNS, accounts, construction, one_lot, play, record, scores, study
from long_play import contract_plan, orders, play_on, wave
from scripts.long_replays import recorded_winter
from scripts.final_winter_study import AIMS, DEFAULTS, branches, study as final_winter_study
from scripts.first_winter_study import opening, second_year, study as first_winter_study
from test_campaign import first_winter


def closing(contract, cash, standing, policies=12):
    g = City(0, variant="campaign")
    g.year, g.rnd = 3, 8
    g.contract = contract
    g.dead = set(YEARS[2][7][2].split())
    g.dead.update(sorted(SITES - g.dead)[:25-standing-len(g.dead)])
    g.order = sorted(SITES - g.dead)[:policies]
    g.policies = set(g.order)
    g.works = {"A5": "square", "C5": "cistern"}
    g.cash = cash + 6 - policies // 3
    g.pile = []
    g.reveal([])
    g.fire([])
    return g


class Contracts(unittest.TestCase):
    def test_water_on_uninsured_c5_keeps_the_warehouse_at_b5(self):
        dividend = play(1078, "dividend")
        commission = play(1078, "commission")
        self.assertEqual([dividend.cash, commission.cash], [27, 35])
        self.assertFalse(commission.log[19]["waves"][0]["lost"])
        for second, claims, balance, closing, outcome in (
                ("C5", 25, 13, 27, "dividend"), ("B4", 37, 0, 16, "round 8 inspection")):
            city = City(1078, variant="campaign")
            for r in dividend.log[:19]:
                city.reveal(r["sales"])
                city.fire([Wave(w["moves"]) for w in r["waves"]])
                if city.phase == "winter":
                    plan = dividend.winters[city.year - 1]["projects"]
                    city.winter(plan, contract="dividend" if city.year == 1 else None)
                else:
                    city.equip(r.get("buy", ""))
            self.assertEqual(city.log, dividend.log[:19])
            city.reveal([])
            self.assertNotIn("C5", city.policies)
            self.assertEqual(city.hand, ["C4", "A1", "D3"])
            city.fire([wave("$ " + second, "$ D3")])
            self.assertEqual(sum(w["claims"] for w in city.log[19]["waves"]), claims)
            self.assertEqual(city.cash, balance)
            self.assertEqual("B5" in city.dead, second == "B4")
            city.equip()
            play_on(city, "dividend")
            self.assertEqual((city.cash, city.result), (closing, outcome))

    def test_inspection_and_office_take_priority(self):
        for contract in ("dividend", "commission", "unrestricted"):
            with self.subTest(contract):
                for g, why in [(closing(contract, 67, 17, 11), "inspection"),
                               (closing(contract, -1, 17), "office")]:
                    self.assertEqual(g.result, "round 8 " + why)
                    self.assertFalse(any(scores(g).values()))
        self.assertEqual(closing("unrestricted", 0, 12).result, "win")
        self.assertEqual(closing("dividend", 50, 12).result, "win")
        self.assertEqual(closing("dividend", 49, 18).result, "dividend")
        self.assertEqual(closing("commission", 0, 16).result, "win")
        missed = closing("commission", 58, 15)
        self.assertEqual(missed.result, "commission")
        self.assertEqual(scores(missed), dict(base=True, dividend=True, commission=False))

    def test_validity_and_irrevocability(self):
        g = first_winter()
        before = deepcopy(g.__dict__)
        before["rng"] = g.rng.getstate()
        for plan, contract in [({}, "charter"), ({"D5": "unknown"}, "dividend"),
                               ({"D5": "cistern", "A1": "brick", "B1": "brick"}, "commission")]:
            with self.assertRaises(ValueError):
                g.winter(plan, contract=contract)
            self.assertEqual(dict(g.__dict__, rng=g.rng.getstate()), before)
        for name in ("dividend", "commission"):
            player = deepcopy(g)
            player.winter({"D5": "brick"}, contract=name)
            self.assertEqual(player.contract, name)
            self.assertEqual(player.rng.getstate(), g.rng.getstate())
            player.phase = "winter"
            with self.assertRaises(ValueError):
                player.winter({}, contract=name)
            with self.assertRaises(ValueError):
                player.winter({}, contract="unrestricted")
            player.winter({})
            self.assertEqual(player.contract, name)
        self.assertEqual(g.contract, "unrestricted")

    def test_contract_strategies_use_visible_facts_and_share_the_opening(self):
        board = first_winter().board()
        self.assertEqual(contract_plan(board, "dividend"),
                         {"C2": "cistern", "B5": "warehouse"})
        self.assertEqual(contract_plan(board, "commission"),
                         {"C2": "cistern", "B5": "timber", "A3": "timber"})
        reference = play(0, "public").log[:8]
        for name in (*PLANS, *RUNS):
            g = play(0, name)
            self.assertEqual(g.log[:8], reference)
            self.assertIsNone(g.confidence)
            self.assertEqual(g.water, 2)
            if name.endswith("without_cisterns"):
                self.assertEqual(construction(g)["cistern"], 0)
        for seed, name, result, count, public, cash in [
            (0, "dividend", "win", 15, 2, 63),
            (0, "commission", "win", 20, 2, 25),
            (0, "dividend_with_civic_plan", "dividend", 18, 2, 27),
            (0, "commission_with_lean_plan", "commission", 15, 2, 51),
            (12, "dividend", "dividend", 14, 2, 36),
            (79, "commission", "commission", 15, 2, 31),
            (8, "commission", "round 8 inspection", 16, 2, 8),
            (146, "commission", "round 8 claims", 14, 2, -3),
        ]:
            with self.subTest(seed=seed, name=name):
                g = play(seed, name)
                stats = construction(g)
                self.assertEqual((g.result, len(SITES - g.dead), stats["cistern"], g.cash),
                                 (result, count, public, cash))
                self.assertEqual(scores(g)[g.contract], result == "win")
                self.assertEqual(stats["projects"], sum(len(w["projects"]) for w in g.winters))

    def test_cisterns_and_the_cause_of_each_blocked_spark(self):
        for name, gaps, public, fresh, supplied in [
                ("warehouse", 15, 0, 7, 0), ("public", 13, 6, 7, 10),
                ("dividend", 16, 2, 7, 10), ("commission", 12, 2, 5, 12)]:
            book = accounts(play(0, name))
            self.assertEqual([book["gap_stops"], book["public_stops"], book["fresh_stops"],
                              book["cistern_water"]], [gaps, public, fresh, supplied])
        # Failure to meet a claim occurs before the last office visit.
        self.assertEqual(accounts(play(146, "commission"))["overhead"], 6 * 23)
        self.assertEqual(accounts(play(65, "dividend"))["overhead"], 6 * 9)

    def test_one_changed_order_flips_the_objective(self):
        for p, a, b in [("C5", 53, 49), ("B3", 50, 45)]:
            gap, built = one_lot(p)
            self.assertEqual([orders(r) for r in gap.log], [orders(r) for r in built.log])
            self.assertEqual(gap.log[:16], built.log[:16])
            self.assertEqual((gap.cash, built.cash), (a, b))
            self.assertEqual(scores(gap), dict(base=True, dividend=True, commission=False))
            self.assertEqual(scores(built), dict(base=True, dividend=False, commission=True))
            self.assertEqual([len(SITES - c.dead) for c in (gap, built)], [15, 16])
            self.assertEqual(sum(r["premium"] + r["live"] // 3 for r in gap.log),
                             sum(r["premium"] + r["live"] // 3 for r in built.log))
            if p == "B3":
                self.assertEqual([r["hand"] for r in gap.log], [r["hand"] for r in built.log])
                self.assertEqual(gap.dead - built.dead, {"B4"})
                self.assertEqual(gap.policies, built.policies)
                self.assertNotIn("B4", built.policies)
            else:
                self.assertEqual([sum(r["premium"] for r in c.log) for c in (gap, built)], [186, 185])
                self.assertEqual([sum(r["live"] // 3 for r in c.log) for c in (gap, built)], [79, 80])
                self.assertEqual(gap.dead - built.dead, {"C5"})
                self.assertEqual(built.policies - gap.policies, {"C5"})

    def test_core_benchmark_retains_the_same_outcomes_and_metrics(self):
        stream = StringIO()
        core = study(1, records=stream, core=True)
        detail = study(1)
        fields = set(csv.DictReader(StringIO(stream.getvalue())).fieldnames)
        self.assertTrue({"held_on_spark", "standing", "cash"} <= fields)
        self.assertTrue(fields.isdisjoint({"gap_stops", "renewals", "winter_1", "policy_sites"}))
        for name, row in core["strategies"].items():
            for group, totals in row.items():
                self.assertEqual(totals, {k: detail["strategies"][name][group][k] for k in totals})
        for name, pair in core["pairs"].items():
            for group, totals in pair.items():
                self.assertEqual(totals, {k: detail["pairs"][name][group][k] for k in totals})

    def test_matched_pairs_sensitivity_and_csv(self):
        for n, start in ((0, 0), (1, -1), (2, 2**32-1)):
            with self.assertRaises(ValueError):
                study(n, start)
        file = StringIO()
        replay = StringIO()
        results = study(4, records=file, replays=replay)
        cases = [json.loads(line) for line in replay.getvalue().splitlines()]
        self.assertEqual([case["seed"] for case in cases], list(range(4)))
        for case in cases:
            for name in DEFAULTS:
                game = play(case["seed"], name)
                self.assertEqual(case["first"] + case["plans"][name]["rounds"],
                                 [orders(r) for r in game.log])
                self.assertEqual(case["plans"][name]["projects"],
                                 [w["projects"] for w in game.winters])
        rows = list(csv.DictReader(StringIO(file.getvalue())))
        self.assertEqual(len(rows), 4*(len(PLANS)+len(RUNS)))
        self.assertEqual(results["seeds"], [0, 3])
        first = {r["strategy"]: r for r in rows if r["deal"] == "0"}
        self.assertEqual(first["vacant"]["winter_1"], "vacant")
        self.assertEqual(first["commission"]["winter_1"], "A3=timber B5=timber C2=cistern")
        self.assertIn("D5=cistern", first["commission"]["winter_2"])
        for r in rows:
            buildings, policies = r["standing_sites"].split(), r["policy_sites"].split()
            self.assertEqual(len(buildings), int(r["standing"]))
            self.assertEqual(len(policies), int(r["policies"]))
            self.assertTrue(set(policies) <= set(buildings))
        for name, summary in results["strategies"].items():
            games = [r for r in rows if r["strategy"] == name]
            self.assertEqual([int(r["deal"]) for r in games], list(range(4)))
            for metric, value in summary["all"].items():
                self.assertEqual(sum(int(r[metric]) for r in games), value)
            for objective in ("base", "commission", "dividend"):
                self.assertEqual(sum(r[objective] == "True" for r in games),
                                 summary[objective]["deals"])
            self.assertEqual(summary["cash_thresholds"]["50"], summary["dividend"]["deals"])
            self.assertEqual(summary["building_thresholds"]["16"], summary["commission"]["deals"])
        for name, pair in results["pairs"].items():
            left, right = name.split(" vs ")
            for key in ("base", "dividend", "commission"):
                box = pair[key]
                self.assertEqual(sum(box.values()), 4)
                self.assertEqual(box["both"] + box["first_only"],
                                 results["strategies"][left][key]["deals"])
                self.assertEqual(box["both"] + box["second_only"],
                                 results["strategies"][right][key]["deals"])

    def test_final_winter_alternatives_share_two_years_and_keep_the_original_defaults(self):
        for strategy, default in DEFAULTS.items():
            base = play(0, strategy)
            games = dict(branches(0, strategy))
            self.assertEqual(list(games), list(AIMS[strategy]))
            self.assertEqual(games[default].log, base.log)
            self.assertEqual(games[default].winters, base.winters)
            self.assertGreater(len({tuple(g.winters[1]["projects"]) for g in games.values()}), 1)
            for g in games.values():
                self.assertEqual(g.log[:16], base.log[:16])
                self.assertEqual(g.winters[0], base.winters[0])
                self.assertEqual(g.contract, strategy)
        # A loss before the second winter stays in the denominator for all plans.
        failed = list(branches(65, "dividend"))
        self.assertTrue(all(len(g.winters) == 1 and g.cash < 0 for _, g in failed))
        f = StringIO()
        sample = final_winter_study(2, records=f)
        direct = study(2)
        records = list(csv.DictReader(StringIO(f.getvalue())))
        self.assertEqual(len(records), 2 * sum(map(len, AIMS.values())))
        for strategy, default in DEFAULTS.items():
            key = f"{strategy}_{default}"
            result = sample["strategies"][key]
            for field, values in direct["strategies"][strategy].items():
                self.assertEqual(result[field], values)
            for aim in AIMS[strategy]:
                name = f"{strategy}_{aim}"
                group = [row for row in records if row["strategy"] == name]
                row = sample["strategies"][name]
                self.assertEqual(row["sensitivity"]["commission_17"], row["building_thresholds"]["17"])
                self.assertEqual(row["sensitivity"]["both_17"],
                                 sum(int(r["standing"]) >= 17 and r["dividend"] == "True" for r in group))
        for args in ((0, 0), (1, -1), (2, 2**32 - 1)):
            with self.assertRaises(ValueError):
                final_winter_study(*args)

    def test_warehouse_dispatch_on_the_recorded_deal(self):
        game = recorded_winter()
        self.assertEqual(game.cash, 10)
        game.winter({"D5": "warehouse"})
        game.reveal(["D3"])
        game.fire([wave("R E1")])
        game.equip("H")
        game.reveal([])
        self.assertEqual(game.cash, 16)
        self.assertEqual(game.hand, ["H", "E4", "E1", "E5"])
        wait = deepcopy(game)
        game.fire([wave("H D5", "$ C1", "$ D5")])
        wait.fire([wave("H D5", "$ C1"), wave("$ D4")])
        self.assertEqual((game.cash, game.phase), (10, "equipment"))
        self.assertEqual((wait.cash, wait.result), (-3, "round 2 office"))
        self.assertEqual(wait.dead - game.dead, {"D5"})
        self.assertEqual([w["claims"] for w in wait.log[9]["waves"]], [12, 0])
        self.assertEqual(wait.log[9]["waves"][1]["need"], {"D4": 1})
        self.assertEqual([sum(w["cost"] for w in g.log[9]["waves"])
                          for g in (wait, game)], [4, 4])

    def test_d5_receipts_exclude_other_claims_and_other_surveyors(self):
        # Deal 213 has a second surveyor at C3. On 287 it goes to D5.
        for seed, use, expected in ((44, "timber", 3), (267, "timber", 1),
                                    (213, "warehouse", 12), (287, "warehouse", 10),
                                    (367, "brick", 5)):
            g = opening(seed)
            g.winter({"D5": use})
            flow = second_year(play_on(g, "public"))
            self.assertEqual(flow["d5_claims"], expected, seed)
            self.assertLessEqual(flow["d5_claims"], flow["claims"])

    def test_d5_experiment_counts_only_attended_incidents_on_matching_cities(self):
        before = opening(0)
        self.assertEqual(before.log, play(0, "commission").log[:8])
        self.assertIn("D5", before.dead)
        file = StringIO()
        results = first_winter_study(2, records=file)
        self.assertEqual(results["inclusion"], {"matched": 2})
        records = list(csv.DictReader(StringIO(file.getvalue())))
        self.assertEqual(len(records), 12)
        for use, totals in results["strategies"].items():
            rows = [r for r in records if r["use"] == use]
            self.assertEqual([int(r["deal"]) for r in rows], [0, 1])
            for key, value in totals["year_two"].items():
                cells = [r["y2_" + key] for r in rows]
                self.assertEqual(sum(int(c) if c.isnumeric() else c == "True" for c in cells),
                                 value, (use, key))
            g = deepcopy(before)
            g.winter({} if use == "vacant" else {"D5": use})
            play_on(g, "public")
            self.assertEqual(g.log[:8], before.log)
            self.assertEqual(g.contract, "unrestricted")
            self.assertEqual(g.cash, int(rows[0]["cash"]))
            self.assertEqual(g.result, rows[0]["result"])
            flow = second_year(g)
            self.assertEqual(flow["d5_threatened_in_north"], int(use in ("timber", "brick", "warehouse")))
            self.assertEqual(flow["d5_water"], 2 * sum(
                m == ("$", "D5") for r in g.log[8:16] for w in r["waves"] for m in w["moves"]))
            if use in ("vacant", "square", "cistern"):
                self.assertEqual(flow["d5_premiums"], 0)
                self.assertEqual(flow["d5_claims"], 0)
                self.assertEqual(flow["d4_threatened_in_north"], 0)
            if use != "vacant":
                self.assertEqual(sum(results["pairs"]["vacant vs " + use]["base"].values()), 2)
        for n, start in ((0, 0), (1, -1), (2, 2**32 - 1)):
            with self.assertRaises(ValueError):
                first_winter_study(n, start)

    @unittest.skipUnless(os.getenv("FULL_COMMISSION") == "1", "set FULL_COMMISSION=1 for all seeds")
    def test_published_study(self):
        path = Path(__file__).parent / "studies" / "commission.json"
        actual = study(10000, core=True)
        self.assertEqual(actual, json.loads(path.read_text(encoding="utf-8")))
        controls = json.loads(path.with_name("campaign.json").read_text(encoding="utf-8"))
        for name in PLANS:
            new = actual["strategies"][name]
            old = controls["strategies"][name]
            self.assertEqual(new["outcomes"], old["outcomes"])
            for source, key in (("all", "all"), ("wins", "base")):
                self.assertEqual({k: new[key][k] for k in old[source]}, old[source])

    @unittest.skipUnless(os.getenv("FULL_COMMISSION") == "1", "set FULL_COMMISSION=1 for all seeds")
    def test_validation_study(self):
        path = Path(__file__).parent / "studies" / "commission-validation.json"
        self.assertEqual(study(5500, start=10000), json.loads(path.read_text(encoding="utf-8")))

    @unittest.skipUnless(os.getenv("FULL_COMMISSION") == "1", "set FULL_COMMISSION=1 for all seeds")
    def test_final_winter_study(self):
        path = Path(__file__).parent / "studies" / "final-winter.json"
        actual = final_winter_study(9000)
        self.assertEqual(actual, json.loads(path.read_text(encoding="utf-8")))
        # Compare the default branches with independent runs over the same deals.
        direct = {}
        for seed in range(9000):
            for strategy in DEFAULTS:
                record(direct, strategy, play(seed, strategy))
        for strategy, aim in DEFAULTS.items():
            row = actual["strategies"][f"{strategy}_{aim}"]
            for field, values in direct[strategy].items():
                self.assertEqual(row[field], values)

    @unittest.skipUnless(os.getenv("FULL_COMMISSION") == "1", "set FULL_COMMISSION=1 for all seeds")
    def test_d5_study(self):
        path = Path(__file__).parent / "studies" / "first-winter.json"
        self.assertEqual(first_winter_study(10000), json.loads(path.read_text(encoding="utf-8")))


if __name__ == "__main__":
    unittest.main()
