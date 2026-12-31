"""CINDER. Card zones, simultaneous fire waves and accounts."""
from collections import Counter
from dataclasses import dataclass
from functools import lru_cache
import json
from pathlib import Path
from random import Random

# Cottage, yard, brick, terrace
MAP = {col + str(i): kind
       for i, row in enumerate(("CYBTB", "BBCYC", "YCCTT", "CBYBB", "BYCCT"), 1)
       for col, kind in zip("ABCDE", row)}
SITES = frozenset(MAP)
VALUE = dict(C=1, B=2, Y=3, T=3)
CLAIM = dict(C=3, B=5, Y=8, T=9)
PRICE = dict(I=5, R=4, H=3, K=3)
START = "S D3 B E1 E B2 W C3 X E3".split()
# One public forecast per season, shared with the browser. Keep FORECAST as
# the original schedule for published replays.
SEASONS = {
    season: [(wind[0], waves, sparks) for wind, waves, sparks in incidents]
    for season, incidents in json.loads(
        (Path(__file__).parent / "src/engine/seasons.json").read_text(encoding="utf-8")
    ).items()
}
FORECAST = SEASONS["original"]
WINDS = dict(E=(1, 0), N=(0, -1), W=(-1, 0), S=(0, 1))


@lru_cache(None)
def neighbors(site):
    return {d: chr(ord(site[0]) + x) + str(int(site[1]) + y)
            for d, (x, y) in WINDS.items()
            if chr(ord(site[0]) + x) + str(int(site[1]) + y) in SITES}


def spread(burning, dead, wind):
    hits = Counter()
    for site in sorted(burning):
        for direction, target in neighbors(site).items():
            if target in dead or ({site[0], target[0]} == {"C", "D"} and site[1] != "3"):
                continue
            if direction == wind:
                hits[target] += 2
            elif direction + wind not in ("NS", "SN", "EW", "WE"):
                hits[target] += 1
    return hits


def threats(heat, dead):
    return {site: n - (MAP[site] in "BT") for site, n in sorted(heat.items())
            if site not in dead and n > (MAP[site] in "BT")}


@dataclass(frozen=True)
class Wave:
    # Tuples of (card, target...), e.g. ("W","A1","E1") or ("I",site,target).
    # Use "$" for one emergency unit. S and K specify a claim to reduce.
    moves: tuple = ()


@dataclass(frozen=True)
class Board:
    rnd: int
    cash: int
    policies: frozenset
    dead: frozenset
    shop: frozenset
    crews: frozenset
    limit: int
    city: bool
    remaining: frozenset  # deducible unordered cards, no hidden order or RNG
    season: str = "original"

    @property
    def forecast(self):
        return SEASONS[self.season][self.rnd - 1]

    def quotes(self):
        return sorted(p for p in SITES - self.dead - self.policies
                      if not self.policies or self.policies.intersection(neighbors(p).values()))


def resolve(need, wave, policies, dead, crew, water, cistern):
    """Check every assignment before applying losses. Returns state deltas."""
    allocated = Counter()
    demolish, surveyed = set(), set()
    spent, used = 0, set()
    for card, *targets in wave.moves:
        if card != "$":
            if card not in crew or card in used:
                raise ValueError("Unavailable response")
            used.add(card)
        if card == "I" and len(targets) == 2:
            site = targets.pop(0)
            if cistern or site not in SITES - dead:
                raise ValueError("Invalid cistern placement")
            cistern = site
        if (not 1 <= len(targets) <= (2 if card == "W" else 1)
                or len(set(targets)) != len(targets) or not set(targets) <= need.keys()):
            raise ValueError("Invalid targets")
        target = targets[0]
        if card == "X":
            demolish.add(target)
        elif card in ("S", "K"):
            if target in surveyed or target not in policies:
                raise ValueError("Invalid claim")
            surveyed.add(target)
        else:
            if card == "I" and (not cistern or
                    (target != cistern and target not in neighbors(cistern).values())):
                raise ValueError("Cistern out of range")
            if card == "$":
                spent += 1
            for p in targets:
                allocated[p] += 2 if card in ("E", "R") else 1
    if spent > water:
        raise ValueError("Emergency limit")
    burned = {p for p in need if allocated[p] < need[p]} - demolish
    lost = burned | demolish
    if not surveyed <= lost:
        raise ValueError("Survey without loss")
    claims = sum(CLAIM[MAP[p]] for p in lost & policies) - 2 * len(surveyed)
    return (frozenset(lost), frozenset(burned), claims, crew - (used - {"I"}),
            water - spent, cistern)


class City:
    def __init__(self, seed=0, limit=2, city=False, refills=None, season="original"):
        if season not in SEASONS:
            raise ValueError("Unknown season")
        self.season = season
        self.rng, self.refills = Random(seed), refills
        self.rnd, self.cash, self.result = 1, 8, ""
        self.limit, self.city = limit, city
        self.hand, self.pile, self.discard = [], START.copy(), []
        self.shop, self.policies, self.dead = set(PRICE), set(START) & SITES, set()
        self.log, self.phase = [], "sales"

    def board(self):
        return Board(self.rnd, self.cash, frozenset(self.policies), frozenset(self.dead),
                     frozenset(self.shop), frozenset(self.hand) - SITES, self.limit,
                     self.city, frozenset(self.pile), self.season)

    def reveal(self, sales):
        if (self.phase != "sales" or len(set(sales)) != len(sales) or
                len(sales) > min(2, self.cash) or not set(sales) <= set(self.board().quotes())):
            raise ValueError("Illegal sales")
        self.cash -= len(sales)
        self.policies.update(sales)
        self.hand = list(sales)
        count = len(sales)
        while count < 3 and (self.pile or self.discard):
            if not self.pile:
                if self.refills is None:
                    self.rng.shuffle(self.discard)
                else:
                    order = self.refills[self.rnd].split()
                    if sorted(order) != sorted(self.discard):
                        raise ValueError("Invalid refill")
                    self.discard = order
                self.pile, self.discard = self.discard, []
            c = self.pile.pop(0)
            self.hand.append(c)
            count += c in SITES
        premium = sum(VALUE[MAP[p]] for p in self.hand if p in SITES)
        self.cash += premium
        self.log.append(dict(sales=list(sales), hand=list(self.hand), premium=premium, waves=[]))
        self.phase = "fire"
        return self.board()

    def fire(self, plan, *, published=False):
        if self.phase != "fire":
            raise ValueError("Wrong phase")
        wind, count, sparks = SEASONS[self.season][self.rnd - 1]
        heat = {s: 2 for s in sparks.split()}
        crew, water, cistern = self.board().crews, self.limit, None
        row = self.log[-1]
        for i in range(count):
            need = threats(heat, self.dead)
            if not need:
                break
            wave = plan[i] if i < len(plan) else Wave()
            lost, burned, claims, crew, left, cistern = resolve(
                need, wave, self.policies, self.dead, crew, water, cistern)
            cost = 2 * (water - left)
            # Revision 0.2 recorded a proposed order and immediately lost
            # on the combined bill. Playable orders must fund water first.
            if cost > self.cash and not published:
                raise ValueError("Cannot afford emergency water")
            row["waves"].append(dict(need=need, moves=wave.moves, lost=sorted(lost),
                                     burned=sorted(burned), claims=claims, cost=cost))
            water = left
            self.cash -= claims + cost
            self.dead.update(lost)
            self.policies.difference_update(lost)
            for zone in (self.hand, self.pile, self.discard):
                zone[:] = [c for c in zone if c not in lost]
            if self.cash < 0:
                self.result = f"round {self.rnd} claims"
                self.phase = "done"
                return
            heat = spread(burned, self.dead, wind)
        if any(w.moves for w in plan[len(row["waves"]):]):
            raise ValueError("Dispatch beyond final wave")
        live = len(self.policies)
        self.cash += live // 3 - 6
        if self.cash < 0:
            self.result = f"round {self.rnd} office"
        elif not self.rnd % 2 and live < self.rnd + 4:
            self.result = f"round {self.rnd} inspection"
        elif self.rnd == 8:
            self.result = "city charter" if self.city and len(self.dead) > 9 else "win"
        row.update(live=live, standing=25 - len(self.dead), cash=self.cash)
        self.discard.extend(self.hand)
        self.hand.clear()
        self.phase = "done" if self.result else "equipment"

    def equip(self, card=""):
        if self.phase != "equipment":
            raise ValueError("Wrong phase")
        if card:
            if card not in self.shop or PRICE[card] > self.cash:
                raise ValueError("Unavailable equipment")
            self.shop.remove(card)
            self.cash -= PRICE[card]
            self.pile.insert(0, card)
        self.log[-1].update(buy=card, cash=self.cash)
        self.rnd += 1
        self.phase = "sales"
        assert sorted(self.pile + self.discard) == sorted(
            self.policies | (set(START) - SITES) | (PRICE.keys() - self.shop))
