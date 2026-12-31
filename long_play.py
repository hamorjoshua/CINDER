"""Visible-board players for the campaign and isolated single-season experiments."""
from dataclasses import replace

from city import CHARTER, PRICE, City, MAP, PROJECTS, VALUE, YEARS, Wave, neighbors, kind_at
from player import dispatch, equipment, sales, scripted


def wave(*orders):
    return Wave(tuple(tuple(m.split()) for m in orders))


# All five branches use one emergency unit at most. Only the first incident
# is forced. Recalculate all subsequent quotes, equipment and dispatches.
OPENINGS = {
    "B1": (["D2"], [wave("B B1", "$ B1"), wave("S C3")]),
    "C2": (["D2"], [wave("B C2", "$ C2"), wave("S B2")]),
    "B2": (["D2"], [wave(), wave("B B2", "$ B2", "S C3")]),
    "no_sale": ([], [wave("E C2"), wave("B B2")]),
    "no_sale_A1": ([], [wave("E C2"), wave("B B2", "$ A1")]),
}


# No sales, no claims, one emergency purchase. Every route reaches the
# second incident with the same £8, policies, equipment and deck. Only
# the survival of B1 and C2 differs.
GEOGRAPHY = {
    "save_both": ([], [wave("E B1", "B C2", "$ C2")]),
    "leave_C2": ([], [wave("E B1"), wave("B C3", "$ C3")]),
    "leave_B1": OPENINGS["no_sale_A1"],
}


# Hold the response fixed while varying exactly one first-round contract.
# Use a separate name to distinguish saving B1 from selling a policy at B1.
QUOTES = tuple(City(limit=1, season="crosswinds").board().quotes())


def single(seed, season="crosswinds", variant="", opening=None, strategy="adaptive", quote=None):
    """Control sales and purchases as in Standard when the rules permit it."""
    if quote is not None:
        if opening or quote not in QUOTES:
            raise ValueError("Choose one eligible opening policy")
        opening = "B1"
    g = City(seed, season=season, limit=1 if opening else 2, variant=variant)

    if opening and season != "crosswinds":
        raise ValueError("Opening trials require Crosswinds")
    while not g.result:
        b = g.board()
        if variant:
            g.log_before.append(dict(confidence=g.confidence, water=g.water,
                                     demand=b.demand))
        if opening and g.rnd == 1:
            quotes, plan = (GEOGRAPHY if opening in GEOGRAPHY else OPENINGS)[opening]
            g.reveal([quote] if quote is not None else quotes)
        else:
            # Use whatever demand is available. If a previous loss broke the
            # scripted chain of Original quotes, take the best eligible substitute.
            # Matched counterfactual. Change only the choice to sell in
            # incident three, then let the same visible-board policy adapt.
            requested = [] if strategy == "hold_sales" and g.rnd == 3 else sales(b)
            eligible = b.quotes()
            if variant:
                g.log_before[-1]["requested"] = len(requested)
            quotes = [q for q in requested if q in eligible]
            if len(quotes) < len(requested):
                extra = sorted(set(eligible) - set(quotes), key=lambda p: (-VALUE[MAP[p]], p))
                quotes += extra[:len(requested) - len(quotes)]
            b = g.reveal(quotes[:min(b.demand, b.cash)])
            if strategy in ("civic", "paced"):
                # Give more weight to survival in dispatch only. Sales and
                # inspections are unchanged. Hold two units for rounds 7–8
                # in the paced variant and at least one for round 8.
                if strategy == "paced":
                    b = replace(b, limit=max(0, b.limit - min(2, 8 - b.rnd)))
                b = replace(b, city=True)
            if season == "original" and g.rnd <= 3:
                plan = scripted(b)
            else:
                plan = None
            if not plan:
                plan = dispatch(b)
        g.fire(plan)
        if not g.result:
            board = g.board()
            item = equipment(replace(board, limit=2) if variant == "reserve" else board)
            if item and (item not in g.shop or g.cash < PRICE[item]):
                item = ""
            g.equip(item)
    return g


def risk(forecast, p):
    """Count public ignitions and adjacent ignition sites. No draw order."""
    return sum((5 if p == q else 1 if q in neighbors(p).values() else 0)
               for _, _, sparks in forecast for q in sparks.split())


def development(board, strategy):
    if strategy == "vacant":
        return {}
    works = dict(board.works)
    lots = [p for p in sorted(board.dead) if works.get(p) not in ("square", "cistern")]
    schedule = YEARS[board.year]
    plans, purse = {}, board.cash - 5
    if strategy == "public":
        # Choose an empty plot serving heavily exposed surviving neighbors.
        def service(p):
            return sum(risk(schedule, q) for q in neighbors(p).values() if q not in board.dead)

        if lots and purse >= PROJECTS["cistern"]["cost"]:
            location = max(lots, key=service)
            plans[location] = "cistern"
            lots.remove(location)
            purse -= PROJECTS["cistern"]["cost"]
        # Keep the most exposed remaining gap open to reach its neighbors.
        if lots and purse >= PROJECTS["square"]["cost"]:
            location = max(lots, key=lambda p: risk(schedule, p))
            plans[location] = "square"
            lots.remove(location)
            purse -= PROJECTS["square"]["cost"]
        strategy = "timber"
    price = PROJECTS[strategy]["cost"]
    for p in sorted(lots, key=lambda q: risk(schedule, q))[:2]:
        if price <= purse:
            plans[p] = strategy
            purse -= price
    return plans


def expansion(board):
    target = CHARTER["targets"][board.year - 1] + 1
    count = min(2, board.cash, max(0, target - len(board.policies)))
    schedule = YEARS[board.year - 1][board.rnd - 1:]
    built = dict(board.works)

    def priority(p):
        return (p in board.forecast[2].split(), -VALUE[kind_at(p, built)], risk(schedule, p), p)
    return sorted(board.quotes(), key=priority)[:count]


def campaign(seed, strategy="public"):
    return play_on(City(seed, variant="campaign"), strategy)


def play_on(g, strategy):
    """Continue a campaign from sales, including a signed historical winter."""
    while not g.result:
        b = g.board()
        quotes = sales(b) if g.year == 1 else expansion(b)
        g.reveal(quotes)
        g.fire(dispatch(g.board()))
        if g.phase == "winter":
            g.winter(development(g.board(), strategy))
        elif g.phase == "equipment":
            if g.year == 1:
                item = equipment(g.board())
            else:
                item = next((c for c in "RHIK" if c in g.shop and
                             g.cash >= PRICE[c] + 5), "")
            g.equip(item)
    return g
