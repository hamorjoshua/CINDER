"""Replay the playable decisions with the reference rules, without browser state."""
from copy import deepcopy
from itertools import combinations_with_replacement
import json
from pathlib import Path
import unittest

from city import City, FORECAST, SEASONS, SITES, Wave, spread, threats
from comparison import compare, competing, measure
from player import dispatch, play
from test_replays import wave

DECISIONS = json.loads(
    (Path(__file__).parent / "src/engine/decisions.json").read_text(encoding="utf-8")
)


def decision(seed, charter=False):
    case = DECISIONS[str(seed)]
    g = City(seed, city=charter, season=case["season"])
    for r in case["rounds"]:
        g.reveal(r["sales"].split())
        if "waves" not in r:
            break
        g.fire([wave(*orders) for orders in r["waves"]])
        g.equip(r.get("buy", ""))
    return g


def bucket_endings(game):
    """Enumerate every allocation, including holding water and partial saves.

    This test is specific to a final hand without crews. Use the actual rules
    to settle each complete path, independently of the adaptive player.
    """
    assert game.rnd == 8 and not game.board().crews
    wind, cap, sparks = game.board().forecast

    def visit(heat, dead, left, plan):
        need = threats(heat, dead)
        if not need or len(plan) == cap:
            branch = deepcopy(game)
            branch.fire(plan)
            if branch.result == "win":
                yield branch.cash, 25 - len(branch.dead)
            return
        for n in range(left + 1):
            for targets in combinations_with_replacement(need, n):
                lost = {p for p, units in need.items() if targets.count(p) < units}
                nxt = spread(lost, dead | lost, wind)
                orders = Wave(tuple(("$", p) for p in targets))
                yield from visit(nxt, dead | lost, left - n, plan + [orders])

    return set(visit({p: 2 for p in sparks.split()}, game.dead, game.limit, []))


class SeasonTests(unittest.TestCase):
    def test_shared_city_and_unchanged_control(self):
        self.assertIs(FORECAST, SEASONS["original"])
        self.assertEqual(City().board().forecast, ("E", 2, "B3 E1"))
        second = City(season="crosswinds")
        self.assertEqual(second.board().forecast, ("S", 2, "B1 C2"))
        self.assertEqual(second.pile, City().pile)
        self.assertEqual(len(SEASONS["crosswinds"]), 8)
        for (_, cap, sites), (_, old_cap, old) in zip(SEASONS["crosswinds"], FORECAST):
            self.assertEqual((cap, len(set(sites.split()))), (old_cap, len(old.split())))
            self.assertLessEqual(set(sites.split()), SITES)
            self.assertNotEqual(sites, old)
        with self.assertRaises(ValueError):
            City(season="missing")
        with self.assertRaises(ValueError):
            play(0, season="crosswinds", adaptive=False)

    def test_uninsured_cottage_protects_two_policies(self):
        at_source = City(season="crosswinds")
        at_source.reveal([])
        at_policies = deepcopy(at_source)
        at_source.fire([wave("E C2"), wave("B B2")])
        at_policies.fire([wave(), wave("E B2", "B C3", "$ C3")])
        self.assertEqual(at_source.policies, at_policies.policies)
        self.assertEqual((at_source.cash, at_policies.cash), (10, 8))
        self.assertEqual(at_policies.dead - at_source.dead, {"C2"})
        self.assertEqual(at_source.log[0]["waves"][1]["need"], {"A1": 1, "B2": 1})
        self.assertEqual(at_policies.log[0]["waves"][1]["need"],
                         {"A1": 1, "B2": 2, "C3": 2})
        # Two policies shielded count as one uninsured rescue.
        self.assertEqual(measure(at_source)["shielding_rescues"], 1)
        self.assertEqual(measure(at_policies)["water_spend"], 2)

    def test_deal_16_two_distinct_efficient_endings(self):
        g = decision(16)
        self.assertEqual(g.hand, ["A2", "B2", "D3"])
        scores = bucket_endings(g)
        # Neither alternative can increase cash or standing without giving
        # up some of the other objective on this exact draw.
        frontier = {(cash, standing) for cash, standing in scores
                    if not any(c >= cash and s >= standing and (c, s) != (cash, standing)
                               for c, s in scores)}
        self.assertEqual(frontier, {(10, 13), (1, 16)})
        self.assertEqual(bucket_endings(decision(16, charter=True)), {(1, 16)})
        for orders, expected in [
            ([wave("$ E5"), wave("$ C3"), wave()], ("win", 10, 13, 13)),
            ([wave("$ C4", "$ C4"), wave()], ("win", 1, 12, 16)),
        ]:
            branch = deepcopy(g)
            branch.fire(orders)
            self.assertEqual((branch.result, branch.cash, len(branch.policies),
                              25 - len(branch.dead)), expected)
            self.assertEqual(sum(w["cost"] for w in branch.log[-1]["waves"]), 4)

    def test_58_east_to_west_reversal_with_an_identical_final_hand(self):
        saved = decision(58)
        cleared = deepcopy(saved)
        saved.fire([wave("H C4", "B C4")])
        cleared.fire([wave("X C4")])
        for g in (saved, cleared):
            self.assertEqual(g.cash, 6)
            g.equip()
            g.reveal([])
            self.assertEqual(g.hand, ["S", "E5", "D2", "B2"])
            g.fire(dispatch(g.board()))
        self.assertEqual((saved.result, saved.cash, len(saved.policies), 25 - len(saved.dead)),
                         ("round 8 inspection", 6, 11, 11))
        self.assertEqual((cleared.result, cleared.cash, len(cleared.policies), 25 - len(cleared.dead)),
                         ("win", 10, 12, 14))
        self.assertEqual(saved.log[7]["waves"][1]["need"]["B4"], 2)
        self.assertNotIn("B4", cleared.log[7]["waves"][1]["need"])
        self.assertIn("B3", saved.dead - cleared.dead)

    def test_firebreak_can_work_with_or_without_a_demolition_card(self):
        for seed, has_crew in [(58, True), (109, False)]:
            a = play(seed, season="crosswinds")
            b = play(seed, season="crosswinds", firebreak=True)
            self.assertEqual((a.result, b.result), ("round 8 inspection", "win"))
            self.assertEqual(a.log[:6], b.log[:6])
            self.assertEqual(a.log[7]["hand"], b.log[7]["hand"])
            self.assertEqual("X" in b.log[6]["hand"], has_crew)
            self.assertEqual(b.log[6]["waves"][0]["burned"], [] if has_crew else ["C4"])

    def test_buy_water_only_with_cash_still_on_hand(self):
        # £6 at the start of the fire. Spending at C5 before a £3 claim
        # would leave only £1 and make the final D3 order illegal.
        g = play(59, city=True, season="crosswinds")
        self.assertEqual(g.result, "round 7 office")
        self.assertEqual([w["cost"] for w in g.log[-1]["waves"]], [0, 0, 2])
        self.assertEqual(g.log[-1]["waves"][-1]["moves"], (("$", "D3"),))
        self.assertIn("D3", g.policies)
        no_cash = City(season="crosswinds")
        no_cash.reveal([])
        no_cash.cash = 1
        with self.assertRaisesRegex(ValueError, "afford"):
            no_cash.fire([wave("$ C2")])

    def test_original_drought_study_keeps_its_historical_orders(self):
        paper = play(89, adaptive=True, limit=1, published=True)
        legal = play(89, adaptive=True, limit=1)
        self.assertEqual(paper.result, "round 6 claims")
        self.assertEqual(paper.result, legal.result)
        self.assertEqual(paper.log[-1]["waves"][1]["moves"], (("$", "D3"),))
        self.assertEqual(len(legal.log[-1]["waves"]), 1)
        self.assertEqual(legal.log[-1]["waves"][0]["cost"], 2)
        self.assertEqual(legal.cash, -2)
        # A later purchase after an unpaid claim is never reached.
        deal = play(1, adaptive=True, limit=1)
        self.assertEqual(deal.log, play(1, adaptive=True, limit=1, published=True).log)
        self.assertEqual(deal.cash, -4)
        with self.assertRaises(ValueError):
            play(89, season="crosswinds", published=True)

    def test_public_information_and_original_recording(self):
        before = decision(58)
        after = deepcopy(before)
        after.pile.reverse()
        self.assertEqual(before.board(), after.board())
        self.assertEqual(dispatch(before.board(), firebreak=True),
                         dispatch(after.board(), firebreak=True))
        original = decision(129)
        self.assertEqual(original.season, "original")
        self.assertEqual(original.hand, ["E5", "D4", "H", "D1"])
        self.assertEqual(original.dead, {"C3", "B3", "C4"})
        self.assertEqual(original.log[:6], play(129).log[:6])


class ComparisonTests(unittest.TestCase):
    def test_competition_depends_on_real_reach_water_cash_and_claims(self):
        def choice(cards, water=0, site=None, policies=(), cash=10):
            return competing((("A1", 1), ("B2", 1)), frozenset(cards), water,
                             site, frozenset(policies), cash)

        self.assertTrue(choice("B"))
        self.assertFalse(choice("X"))
        self.assertFalse(choice("W"))
        self.assertFalse(choice("B", water=1))
        self.assertTrue(choice("B", water=1, cash=1))
        self.assertTrue(choice("I", site="A2"))
        self.assertFalse(choice("I", site="C2"))
        self.assertFalse(choice("B", policies={"B2"}, cash=3))
        self.assertTrue(choice("BS", policies={"B2"}, cash=3))
        self.assertFalse(choice("", water=2, cash=1))

    def test_events_and_paired_denominators(self):
        stats = measure(play(0, season="crosswinds"))
        metrics = ("uninsured_rescues", "shielding_rescues", "competing_second_waves",
                   "competing_after_opening", "water_spend", "demolitions", "standing")
        self.assertEqual(tuple(stats[k] for k in metrics), (8, 3, 2, 1, 14, 3, 15))
        comparison = compare(4)
        for report in comparison["modes"].values():
            paired = report["paired_wins"]
            self.assertEqual(sum(paired.values()), 4)
            for season, outcomes in report["outcomes"].items():
                self.assertEqual(sum(outcomes.values()), 4)
                self.assertEqual(outcomes["win"], paired["both"] + paired[season])
                self.assertEqual(sum(report["buildings_on_wins"][season].values()), outcomes["win"])


if __name__ == "__main__":
    unittest.main()
