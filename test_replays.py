import unittest
from city import City, Wave, resolve, spread, threats
from player import SALES, FIRST, dispatch, play

REFILLS = {3: "E D3 B2 E1 B1 I S E4 D2 B", 6: "X B2 E W D3 B1 E4 S A3 A2 E1 D1 E3 R I"}


def wave(*orders):
    return Wave(tuple(tuple(order.split()) for order in orders))


def reference(charter=False):
    game = City(city=charter, refills=REFILLS)
    plans = [
        FIRST,
        [wave("E D5", "I C1 C1")],
        [wave("E E2", "X C4", "W B2")],
        [wave("R A1", "$ C1", "$ E1")],
        [wave("I D3 D3", "$ B1", "$ B1")],
        [wave("B A2", "E D2", "W E1")],
        [wave("H D5", "$ D5"), wave("$ A3")] if charter else [wave(), wave("$ A3", "$ E5")],
        [wave("$ E5"), wave("$ B1")],
    ]
    buys = {1: "I", 3: "R", 6: "H" if charter else ""}
    for rnd, plan in enumerate(plans, 1):
        game.reveal(SALES[rnd - 1].split())
        game.fire(plan)
        if rnd < 8:
            game.equip(buys.get(rnd, ""))
    return game


class ReplayTests(unittest.TestCase):
    def test_original_ledger(self):
        g = reference()
        self.assertEqual(g.result, "win")
        self.assertEqual([r["cash"] for r in g.log], [4, 5, 4, 3, 3, 8, 8, 9])
        self.assertEqual([r["premium"] for r in g.log], [8, 7, 8, 8, 7, 8, 8, 7])
        self.assertEqual([r["live"] for r in g.log], [5, 7, 8, 10, 10, 10, 12, 12])
        self.assertEqual([" ".join(r["hand"]) for r in g.log], [
            "B1 S D3 B E1", "D2 E4 I E B2", "A2 W X E3 E D3", "D1 A3 R B2",
            "E1 B1 I S E4", "D2 B X B2 E W D3", "E5 D4 B1", "E4 S A3 A2"])
        self.assertEqual(len(g.dead), 10)
        self.assertEqual([w["lost"] for w in g.log[6]["waves"]],
                         [["A4", "D5"], ["B4"], ["B5"], ["C5"]])
        self.assertNotIn("C4", g.log[6]["waves"][2]["need"])
        self.assertNotIn("C5", g.log[7]["waves"][0]["need"])

    def test_charter_fork(self):
        g = reference(True)
        self.assertEqual((g.result, g.cash, len(g.policies), len(g.dead)), ("win", 6, 12, 9))
        self.assertEqual([r["cash"] for r in g.log][-3:], [5, 5, 6])
        self.assertNotIn("E5", g.log[6]["waves"][1]["need"])
        self.assertEqual(g.dead ^ reference().dead, {"D5"})

    def test_save_cooperage_changes_draw(self):
        g = City()
        g.reveal(["B1"])
        g.fire([wave("B E1"), wave("$ C3", "$ C3")])
        g.equip("I")
        self.assertEqual((g.cash, len(g.policies)), (2, 6))
        g.reveal(["D2", "E4"])
        g.fire([wave("E D5", "I C1 C1")])
        g.equip()
        g.reveal(["A2"])
        self.assertEqual(g.hand, "A2 W C3 X E3".split())

    def test_geometry_and_sales(self):
        self.assertNotIn("D2", spread({"C2"}, {"C2"}, "E"))
        self.assertEqual(spread({"C3"}, {"C3"}, "E")["D3"], 2)
        self.assertEqual(threats(spread({"A1", "C1"}, {"A1", "C1"}, "S"), set())["B1"], 2)
        with self.assertRaises(ValueError):
            City().reveal(["A2", "A1"])

    def test_surveyors_and_cistern(self):
        plots = {"D3", "E3"}
        args = (plots, set(), set("SK"), 2, None)
        self.assertEqual(resolve(dict(D3=1, E3=1), wave("S D3", "K E3"), *args)[2], 14)
        with self.assertRaises(ValueError):
            resolve(dict(D3=1), wave("S D3", "K D3"), *args)
        _, _, _, crew, water, site = resolve(dict(A1=2), wave("I A1 A1"), set(),
                                               set(), {"I"}, 2, None)
        self.assertEqual(resolve(dict(A2=1), wave("I A2"), set(), {"A1"},
                                 crew, water, site)[0], set())

    def test_public_state_and_multiple_dispatches(self):
        a, b = City(), City()
        a.reveal(["B1"])
        b.reveal(["B1"])
        b.pile.reverse()
        self.assertEqual(a.board(), b.board())
        self.assertEqual(dispatch(a.board()), dispatch(b.board()))
        orders = {play(i, adaptive=True).log[5]["waves"][0]["moves"] for i in range(8)}
        self.assertGreater(len(orders), 1)


    def test_portfolio_and_charter_change_real_losses(self):
        standard = play(0, adaptive=True)
        city = play(0, adaptive=True, city=True)
        self.assertEqual((standard.cash, 25 - len(standard.dead)), (15, 12))
        self.assertEqual((city.cash, 25 - len(city.dead)), (7, 16))
        self.assertTrue("A2" in standard.dead and "A2" not in city.dead)
        self.assertEqual(standard.policies, city.policies)
        self.assertEqual(standard.result, city.result)
        self.assertEqual(city.result, "win")

    def test_protecting_a4_can_keep_a_future_ignition_alive(self):
        original = play(129)
        search = play(129, dispatch_only=True)
        self.assertEqual((original.result, search.result), ("win", "round 8 inspection"))
        self.assertNotIn("C5", original.log[7]["waves"][0]["need"])
        self.assertIn("C5", search.log[7]["waves"][0]["need"])


if __name__ == "__main__":
    unittest.main()
