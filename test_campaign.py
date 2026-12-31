"""Annual transitions and single-season controls for the three-year prototype."""
from copy import deepcopy
import json
import os
from pathlib import Path
import unittest

from campaign_trials import PLANS, metrics, study
from city import MAP, SITES, YEARS, City, Wave, confidence_after, resolve, threats
from scripts.opening_study import score
from comparison import competing
from long_play import GEOGRAPHY, QUOTES, campaign, single, wave
from player import dispatch, equipment, sales


def first_winter():
    game = City(0, variant="campaign")
    while game.phase == "sales":
        game.fire(dispatch(game.reveal(sales(game.board()))))
        if game.phase == "equipment":
            game.equip(equipment(game.board()))
    return game


class Years(unittest.TestCase):
    def test_three_distinct_terms_and_ordered_expiration(self):
        self.assertEqual([len(s) for s in YEARS], [8] * 3)
        self.assertEqual({p for y in YEARS for _, _, sites in y for p in sites.split()}, SITES)
        game = first_winter()
        self.assertEqual((game.phase, game.rnd, game.cash), ("winter", 8, 11))
        state = game.rng.getstate()
        pile, shop = game.pile.copy(), game.shop.copy()
        order, ruins = game.order.copy(), game.dead.copy()
        plans = {"D5": "warehouse", "A1": "square", "B1": "brick", "C4": "timber"}
        game.winter(plans)
        self.assertEqual(game.year, 2)
        self.assertEqual(game.rnd, 1)
        self.assertEqual(game.board().forecast, YEARS[1][0])
        self.assertEqual(game.rng.getstate(), state)
        self.assertEqual(game.shop, shop)
        self.assertEqual(game.winters[0]["expired"], ["C3", "B2", "D3"])
        self.assertEqual(game.cash, 2)
        self.assertEqual(game.dead, ruins - {"D5", "C4", "B1"})
        self.assertEqual(game.pile, pile)
        self.assertEqual(game.order, order[3:] + ["B1", "C4", "D5"])
        self.assertEqual(game.discard, ["W", "X", "B1", "C4", "D5"])
        self.assertNotIn("A1", game.board().quotes())
        plans.clear()
        self.assertEqual(len(game.winters[0]["projects"]), 4)
        with self.assertRaises(ValueError):
            game.winter({})

    def test_invalid_or_overspent_plans_have_no_partial_effect(self):
        game = first_winter()
        before = deepcopy(game.__dict__)
        before["rng"] = game.rng.getstate()
        for plans in [{"A1": "unknown"}, {"A2": "brick"}, {"F5": "timber"},
                      {"A1": "cistern", "B1": "cistern", "C2": "brick"}]:
            with self.assertRaises(ValueError):
                game.winter(plans)
            self.assertEqual({**game.__dict__, "rng": game.rng.getstate()}, before)
        game.winter({})
        self.assertEqual(game.cash, 11)
        self.assertEqual(game.dead, before["dead"])
        self.assertEqual(len(game.policies), 9)

    def test_works_change_reach_resistance_claims_and_the_choice_of_rescues(self):
        works = (("C3", "cistern"), ("D2", "cistern"), ("D3", "warehouse"),
                 ("B3", "brick"), ("C4", "timber"))
        dead = frozenset(["C3", "D2"])
        self.assertEqual(threats({"D3": 3, "B3": 2, "C4": 2, "C3": 4}, dead, works),
                         {"D3": 1, "C4": 1})
        lost, _, bill, *_ = resolve({"D3": 1}, Wave(), {"D3"}, dead, set(), 0, None, works)
        self.assertEqual((lost, bill), ({"D3"}, 12))
        demand = (("C4", 1), ("D3", 1))
        args = (demand, frozenset("B"), 0, None, frozenset(["D3"]))
        self.assertFalse(competing(*args, 11, works))
        self.assertTrue(competing(*args, 12, works))

    def test_same_eight_incidents_different_investment_and_city(self):
        commercial = campaign(0, "warehouse")
        public = campaign(0, "public")
        self.assertEqual(public.log[:8], commercial.log[:8])
        for g in [public, commercial]:
            self.assertEqual((g.result, g.year, g.rnd, len(g.log)), ("win", 3, 8, 24))
            self.assertEqual([w["after"] for w in g.winters], [8, 16])
            g.check_cards()
            self.assertEqual(len(set(g.order)), len(g.policies))
        self.assertEqual((commercial.cash, metrics(commercial)["standing"]), (71, 15))
        self.assertEqual((public.cash, metrics(public)["standing"]), (48, 14))
        self.assertEqual(metrics(public)["occupied"], 18)
        self.assertEqual(metrics(public)["competing_second_waves"], 2)
        self.assertNotEqual(public.dead, commercial.dead)
        self.assertNotEqual(commercial.works, public.works)
        self.assertEqual({MAP["D5"], MAP["C4"]}, {"C", "Y"})
        self.assertEqual(campaign(0, "vacant").result, "round 8 inspection")


class Experiments(unittest.TestCase):
    def test_confidence_is_office_only_and_recovers(self):
        g = City(0, season="crosswinds", variant="confidence")
        g.confidence = 49
        self.assertEqual(g.board().demand, 1)
        with self.assertRaises(ValueError):
            g.reveal(["D2", "E4"])
        g.reveal([])
        g.fire([wave("E C2", "B B1", "$ B1")])
        self.assertEqual(g.confidence, 57)
        g.equip()
        self.assertEqual(g.board().demand, 2)
        g.reveal(["D2", "E4"])
        sample = [{"need": {"A1": 1, "B2": 1}}, {"need": {"A1": 1, "C2": 2}}]
        self.assertEqual(confidence_after(70, sample, {"B2"}, {"A1"}), 68)
        self.assertEqual(confidence_after(98, sample, set(), set()), 100)
        self.assertEqual(confidence_after(5, sample, set(), set(MAP)), 0)
        self.assertIsNone(City(0, variant="campaign").confidence)

    def test_reserve_carries_and_never_refills(self):
        g = City(0, season="crosswinds", variant="reserve")
        self.assertEqual(g.board().limit, 8)
        g.reveal([])
        g.fire([wave("$ B1", "$ B1", "$ C2", "$ C2")])
        g.equip()
        self.assertEqual((g.cash, g.water, g.board().limit), (2, 4, 4))
        self.assertEqual(metrics(g)["water_spend"], 8)
        for seed in range(4):
            for strategy in ("adaptive", "civic", "paced"):
                result = single(seed, variant="reserve", strategy=strategy)
                self.assertEqual(result.water * 2 + metrics(result)["water_spend"], 16)
                self.assertGreaterEqual(result.water, 0)
                if strategy == "paced":
                    self.assertEqual(metrics(result)["started_dry"], 0)
        with self.assertRaises(ValueError):
            City(variant="reserve", limit=1)
        with self.assertRaises(ValueError):
            City(variant="confidence", city=True)

    def test_geography_with_identical_contracts_cash_and_deck(self):
        games = {}
        for name, (quotes, plan) in GEOGRAPHY.items():
            g = City(0, limit=1, season="crosswinds")
            g.reveal(quotes)
            g.fire(plan)
            g.equip()
            games[name] = g
            self.assertEqual(g.cash, 8)
            self.assertEqual(g.pile, "W C3 X E3".split())
            self.assertEqual(g.discard, "S D3 B E1 E B2".split())
            self.assertEqual(g.order, "C3 B2 D3 E3 E1".split())
            self.assertEqual(metrics(g)["water_spend"], 2)
            self.assertEqual(metrics(g)["claims"], 0)
        self.assertEqual(games["save_both"].dead, set())
        self.assertEqual(games["leave_B1"].dead, {"B1"})
        self.assertEqual(games["leave_C2"].dead, {"C2"})
        for name, g in games.items():
            g.fire(dispatch(g.reveal(sales(g.board()))))
            g.equip()
            g.fire(dispatch(g.reveal(sales(g.board()))))
            self.assertEqual(g.log[2]["hand"], "E4 D4 X E3".split())
            self.assertEqual(g.log[2]["live"], 9)
            self.assertEqual(g.log[2]["standing"], {
                "save_both": 16, "leave_C2": 21, "leave_B1": 15,
            }[name])
            self.assertEqual(g.log[2]["waves"][0]["moves"][-1],
                             ("X", "A4" if name == "leave_C2" else "C2"))

    def test_all_first_sales_use_the_same_response(self):
        self.assertEqual(len(QUOTES), 10)
        control = single(0, opening="B1")
        self.assertEqual(single(0, quote="D2").log, control.log)
        for p in QUOTES:
            first = single(0, quote=p).log[0]
            self.assertEqual(first["hand"], [p, "S", "D3", "B", "E1"])
            self.assertEqual(first["standing"], 23)
            self.assertEqual(first["live"], 4 if p == "C2" else 5)
            for a, b in zip(first["waves"], control.log[0]["waves"], strict=True):
                self.assertEqual(a["moves"], b["moves"])
        with self.assertRaises(ValueError):
            single(0, quote="A1")

    def test_openings_change_the_deck_before_the_first_shuffle(self):
        main = single(2, opening="B1")
        second = single(2, opening="C2", strategy="hold_sales")
        default = single(2, opening="C2")
        self.assertEqual(main.log[0]["hand"], second.log[0]["hand"])
        self.assertEqual(main.log[2]["hand"], "E5 D4 W X E3".split())
        self.assertEqual(second.log[2]["hand"], "X E3 D1 C3".split())
        self.assertEqual(default.log[2]["hand"], "E5 D4 X E3".split())
        self.assertEqual((main.result, main.cash), ("win", 11))
        self.assertEqual((second.result, second.cash), ("win", 7))
        self.assertNotEqual(default.result, "win")


class Studies(unittest.TestCase):
    def test_opening_receipt_distinguishes_decisions_from_predictions(self):
        example = dict(protocol="cinder-opening-1",
                       free=dict(sales=[], orders=[[["E", "C2"]], [["B", "B2"]]]),
                       fixed=dict(sales=["D2"], orders=[[["B", "B1"], ["$", "B1"]],
                                                          [["S", "C3"]]]),
                       prediction=dict(spark="blocked", cart="3"))
        result = score(example)
        self.assertFalse(result["free_planner"])
        self.assertTrue(result["free_no_sale"])
        for name, (quotes, plan) in GEOGRAPHY.items():
            free = dict(sales=quotes, orders=[[list(m) for m in w.moves] for w in plan])
            counts = score({**example, "free": free})
            self.assertTrue(counts["free_" + name])
            self.assertEqual(sum(counts["free_" + k] for k in GEOGRAPHY), 1)
            self.assertFalse(counts["free_planner"])
        self.assertTrue(result["fixed_only_planner"])
        self.assertTrue(result["both_correct"])
        self.assertFalse(result["free_planner_and_both_correct"])
        example["free"] = example["fixed"]
        self.assertTrue(score(example)["free_planner_and_both_correct"])
        other = score({**example, "free": {**example["fixed"], "sales": ["D4"]}})
        self.assertTrue(other["free_firebreaks_and_both_correct"])
        self.assertFalse(other["free_planner_and_both_correct"])
        example["prediction"]["cart"] = "2"
        self.assertFalse(score(example)["both_correct"])
        example["fixed"]["orders"][0].append(["$", "C2"])
        with self.assertRaises(ValueError):
            score(example)

    def test_matched_totals(self):
        n = 3
        results = study("campaign", n)["strategies"]
        self.assertEqual(set(results), set(PLANS))
        for k, r in results.items():
            self.assertEqual(sum(r["outcomes"].values()), n)
            if k != "vacant":
                self.assertEqual(sum(r["paired"].values()), n)
        self.assertEqual(sum(results["public"]["vs_warehouse"]["paired"].values()), n)
        self.assertEqual(study("crosswinds", n)["seeds"], [0, n - 1])
        self.assertEqual(study("quotes", 1, 10000)["seeds"], [10000, 10000])
        with self.assertRaises(ValueError):
            study("quotes", 2, 2**32 - 1)
        self.assertEqual(study("opening", n)["strategies"]["C2"]["outcomes"]["win"], 0)
        with self.assertRaises(ValueError):
            study("opening", 0)

    @unittest.skipUnless(os.getenv("FULL_CAMPAIGN") == "1", "set FULL_CAMPAIGN=1 for all seeds")
    def test_stored_studies(self):
        for name in ("original", "crosswinds", "opening", "geography", "quotes", "campaign"):
            with self.subTest(study=name):
                path = Path(__file__).parent / "studies" / (name + ".json")
                self.assertEqual(study(name, 10000), json.loads(path.read_text(encoding="utf-8")))

    @unittest.skipUnless(os.getenv("FULL_CAMPAIGN") == "1", "set FULL_CAMPAIGN=1 for validation")
    def test_validation_sample(self):
        path = Path(__file__).parent / "studies" / "quotes-validation.json"
        self.assertEqual(study("quotes", 10000, 10000), json.loads(path.read_text(encoding="utf-8")))


if __name__ == "__main__":
    unittest.main()
