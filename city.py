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
VALUE = dict(C=1, B=2, Y=3, T=3, W=4)
CLAIM = dict(C=3, B=5, Y=8, T=9, W=12)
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
CHARTER = json.loads((Path(__file__).parent / "src/engine/campaign.json").read_text(encoding="utf-8"))
PROJECTS = CHARTER["projects"]
YEARS = [SEASONS["crosswinds"], FORECAST,
         [(w[0], n, p) for w, n, p in CHARTER["summer"]]]
OPENING_POLICIES = "C3 B2 D3 E3 E1".split()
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


def kind_at(site, works):
    return PROJECTS[works[site]]["kind"] if site in works else MAP[site]


def threats(heat, dead, works=()):
    if not works:
        return {site: n - (MAP[site] in "BT") for site, n in sorted(heat.items())
                if site not in dead and n > (MAP[site] in "BT")}
    built, need = dict(works), {}
    for p, n in sorted(heat.items()):
        if p not in dead:
            n -= kind_at(p, built) in ("B", "T")
            n -= sum(built.get(q) == "cistern" for q in neighbors(p).values())
            if n > 0:
                need[p] = n
    return need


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
    year: int = 1
    variant: str = ""
    works: tuple = ()
    confidence: int | None = None

    @property
    def forecast(self):
        schedule = YEARS[self.year - 1] if self.variant == "campaign" else SEASONS[self.season]
        return schedule[self.rnd - 1]

    @property
    def demand(self):
        if self.confidence is not None and self.confidence < CHARTER["confidence"]["threshold"]:
            return 1
        return 2

    def quotes(self):
        origins = self.policies.union(p for p, v in self.works if v == "square")
        return sorted(p for p in SITES - self.dead - self.policies
                      if not self.policies or origins.intersection(neighbors(p).values()))


def resolve(need, wave, policies, dead, crew, water, cistern, works=()):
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
    built = dict(works) if works else {}
    claims = sum(CLAIM[kind_at(p, built)] for p in lost & policies) - 2 * len(surveyed)
    return (frozenset(lost), frozenset(burned), claims, crew - (used - {"I"}),
            water - spent, cistern)


def confidence_after(before, waves, insured, dead):
    """One result per uninsured address that needed a response in this incident."""
    rules = CHARTER["confidence"]
    affected = {p for w in waves for p in w["need"]} - insured
    delta = len(affected - dead) * rules["rescue"] - len(affected & dead) * rules["loss"]
    return min(100, max(0, before + delta))


class City:
    def __init__(self, seed=0, limit=2, city=False, refills=None, season="original", variant=""):
        if variant not in ("", "campaign", "confidence", "reserve"):
            raise ValueError("Unknown variant")
        if variant and (limit != 2 or city):
            raise ValueError("Variants use Standard rules")
        if variant == "campaign":
            season = "crosswinds"
        if season not in SEASONS:
            raise ValueError("Unknown season")
        self.season = season
        self.variant, self.year, self.winters = variant, 1, []
        self.works, self.order = {}, OPENING_POLICIES.copy()
        self.contract = "unrestricted"
        self.confidence = CHARTER["confidence"]["initial"] if variant == "confidence" else None
        self.water = CHARTER["reserve"] if variant == "reserve" else limit
        self.rng, self.refills = Random(seed), refills
        self.rnd, self.cash, self.result = 1, 8, ""
        self.limit, self.city = limit, city
        self.hand, self.pile, self.discard = [], START.copy(), []
        self.shop, self.policies, self.dead = set(PRICE), set(START) & SITES, set()
        self.log, self.phase = [], "sales"
        self.log_before = []

    def board(self):
        return Board(self.rnd, self.cash, frozenset(self.policies), frozenset(self.dead),
                     frozenset(self.shop), frozenset(self.hand) - SITES, self.water,
                     self.city, frozenset(self.pile), self.season, self.year,
                     self.variant, tuple(sorted(self.works.items())), self.confidence)

    def reveal(self, sales):
        board = self.board()
        if (self.phase != "sales" or len(set(sales)) != len(sales) or
                len(sales) > min(board.demand, self.cash) or not set(sales) <= set(board.quotes())):
            raise ValueError("Illegal sales")
        self.cash -= len(sales)
        self.policies.update(sales)
        self.order.extend(sales)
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
        premium = sum(VALUE[kind_at(p, self.works)] for p in self.hand if p in SITES)
        self.cash += premium
        self.log.append(dict(sales=list(sales), hand=list(self.hand), premium=premium, waves=[]))
        self.phase = "fire"
        return self.board()

    def fire(self, plan, *, published=False):
        if self.phase != "fire":
            raise ValueError("Wrong phase")
        board = self.board()
        wind, count, sparks = board.forecast
        heat = {s: 2 for s in sparks.split()}
        crew, water, cistern = board.crews, self.water, None
        row = self.log[-1]
        for i in range(count):
            need = threats(heat, self.dead, board.works)
            if not need:
                break
            wave = plan[i] if i < len(plan) else Wave()
            lost, burned, claims, crew, left, cistern = resolve(
                need, wave, self.policies, self.dead, crew, water, cistern, board.works)
            cost = 2 * (water - left)
            # Revision 0.2 recorded a proposed order and immediately lost
            # on the combined bill. Playable orders must fund water first.
            if cost > self.cash and not published:
                raise ValueError("Cannot afford emergency water")
            row["waves"].append(dict(need=need, moves=wave.moves, lost=sorted(lost),
                                     burned=sorted(burned), claims=claims, cost=cost))
            water = left
            if self.variant == "reserve":
                self.water = left
            self.cash -= claims + cost
            self.dead.update(lost)
            self.policies.difference_update(lost)
            self.order = [p for p in self.order if p not in lost]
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
        if self.confidence is not None:
            self.confidence = confidence_after(self.confidence, row["waves"], board.policies, self.dead)
        if self.cash < 0:
            self.result = f"round {self.rnd} office"
        elif self.variant == "campaign":
            if self.rnd == 8:
                if live < CHARTER["targets"][self.year - 1]:
                    self.result = f"round {self.rnd} inspection"
                elif self.year == len(YEARS):
                    scores = dict(dividend=self.cash, commission=len(SITES - self.dead))
                    target = CHARTER["contracts"].get(self.contract)
                    self.result = ("win" if target is None or scores[self.contract] >= target
                                   else self.contract)
        elif not self.rnd % 2 and live < self.rnd + 4:
            self.result = f"round {self.rnd} inspection"
        elif self.rnd == 8:
            self.result = "city charter" if self.city and len(self.dead) > 9 else "win"
        row.update(live=live, standing=25 - len(self.dead), cash=self.cash)
        self.discard.extend(self.hand)
        self.hand.clear()
        self.phase = "done" if self.result else "winter" if self.rnd == 8 else "equipment"

    def winter(self, plans, *, contract=None):
        """Commit a validated plan once. New policies enter discard in map order."""
        if self.phase != "winter":
            raise ValueError("Wrong phase")
        if contract is not None and (self.year != 1 or
                contract not in ("unrestricted", *CHARTER["contracts"])):
            raise ValueError("Select a valid contract in the first winter only")
        lots = self.dead - {p for p, v in self.works.items() if not PROJECTS[v]["kind"]}
        if not plans.keys() <= lots or not set(plans.values()) <= PROJECTS.keys():
            raise ValueError("Invalid winter project")
        cost = sum(PROJECTS[v]["cost"] for v in plans.values())
        if cost > self.cash:
            raise ValueError("Insufficient funds")
        expired = self.order[:CHARTER["expiring"]]
        built = [p for p in MAP if p in plans and PROJECTS[plans[p]]["kind"]]
        if contract is not None:
            self.contract = contract
        self.cash -= cost
        self.works.update(plans)
        self.dead.difference_update(built)
        self.order = self.order[len(expired):] + built
        self.policies = set(self.order)
        self.pile = [c for c in self.pile if c not in expired]
        self.discard = [c for c in self.discard if c not in expired] + built
        self.winters.append(dict(after=8 * self.year, expired=expired, projects=plans.copy(), cost=cost))
        self.year += 1
        self.rnd, self.phase = 1, "sales"
        self.season = "original" if self.year == 2 else "summer"
        self.check_cards()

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
        self.check_cards()

    def check_cards(self):
        assert len(self.order) == len(self.policies) and set(self.order) == self.policies
        assert sorted(self.pile + self.discard) == sorted(
            self.policies | (set(START) - SITES) | (PRICE.keys() - self.shop))
