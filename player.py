"""Visible-information planning and published controls for CINDER."""
from functools import lru_cache
from itertools import combinations
from city import City, MAP, PRICE, VALUE, SITES, Wave, resolve, threats, spread, neighbors

SALES = ["B1", "D2 E4", "A2", "D1 A3", "", "", "E5 D4", ""]
RH = {3: "R", 4: "H"}
CROSSWINDS_QUOTES = "D2 D1 E4 E5 D4 E2 C1 C2 B4 A2 A5 B5 B1 A3 C4".split()
FIRST = [Wave((("B", "E1"),)), Wave((("S", "C3"),))]


def scripted(board):
    """Return the reference priorities, or None when the plan runs out of water."""
    if board.rnd == 1:
        return FIRST
    targets = [[], [dict(D5=2, C1=1)], [dict(E2=2, B2=1)], [dict(A1=2, C1=1, E1=1)],
               [dict(D3=1, B1=2)], [dict(A2=1, D2=2, E1=1)],
               [dict(D5=2), dict(A3=1)] if board.city else [{}, dict(A3=1, E5=1)],
               [dict(E5=1), dict(B1=1)]]
    crew, water, plan = set(board.crews), board.limit, []
    for need in targets[board.rnd - 1]:
        moves = [("X", "C4")] if board.rnd == 3 else []
        for card in "ERWBHI":
            if card not in crew:
                continue
            sites = sorted((p for p in need if need[p]), key=lambda p: (-need[p], p))
            if not sites:
                break
            if card in "ER" and "W" in crew and len(sites) == 2 and need[sites[0]] == 1:
                continue
            selected = sites[:2 if card == "W" else 1]
            moves.append(("I", selected[0], selected[0]) if card == "I" else (card, *selected))
            for p in selected:
                need[p] = max(0, need[p] - (2 if card in "ER" else 1))
            crew.remove(card)
        water -= sum(need.values())
        if water < 0:
            return None
        moves += [("$", p) for p, n in need.items() for _ in range(n)]
        plan.append(Wave(tuple(moves)))
    return plan


@lru_cache(25000)
def allocations(demand, crews, left, site):
    """All useful simultaneous saves with a deliberately local cistern policy.

    Collapse equivalent assignments. No partial rescue is worth paying for.
    Use the cistern at its first target, then allow neighboring uses.
    """
    sites = tuple(p for p, _ in demand)
    initial = tuple(n for _, n in demand)
    results = {}
    cards = [c for c in "ERWBHI" if c in crews]

    def visit(j, needs, moves, used, location):
        pending = [i for i, n in enumerate(needs) if n]
        if j < len(cards) and pending:
            card = cards[j]
            visit(j + 1, needs, moves, used, location)
            groups = [(i,) for i in pending]
            if card == "W":
                groups.extend(combinations(pending, 2))
            for group in groups:
                target = sites[group[0]]
                if card == "I" and location and target != location and target not in neighbors(location).values():
                    continue
                after = list(needs)
                for i in group:
                    after[i] = max(0, needs[i] - (2 if card in "ER" else 1))
                move = (card, *(sites[i] for i in group))
                new_site = location
                if card == "I" and location is None:
                    move = ("I", target, target)
                    new_site = target
                visit(j + 1, tuple(after), moves + (move,), used + card, new_site)
            return
        for size in range(min(len(pending), left) + 1):
            for extra in combinations(pending, size):
                paid = sum(needs[i] for i in extra)
                if paid > left:
                    continue
                lost = tuple(i for i in pending if i not in extra)
                if any(needs[i] != initial[i] for i in lost):
                    continue
                water = tuple(("$", sites[i]) for i in extra for _ in range(needs[i]))
                for x in (None, *lost) if "X" in crews else (None,):
                    key = (lost, x, used, location, paid)
                    demo = (("X", sites[x]),) if x is not None else ()
                    results[key] = (moves + water + demo, tuple(sites[i] for i in lost))

    visit(0, initial, (), "", site)
    return tuple(results.values())


@lru_cache(300000)
def best(wind, city, policies, dead, crews, left, site, demand, waves, budget, hard=False, works=()):
    """Search to the end of the current incident. All waves share one budget."""
    if not demand or not waves:
        return (0, 0, 0), ()
    # A soft budget is a preference for keeping office and sales reserves.
    # A hard budget is the actual purse before this wave's assignments.
    if hard:
        left = min(left, budget // 2)
    best_score, best_plan = None, None
    need = dict(demand)
    for moves, lost in allocations(demand, crews, left, site):
        claims = sorted(policies.intersection(lost))
        survey = tuple(zip(sorted(crews.intersection("SK")), claims))
        wave = Wave(moves + survey)
        fallen, fire, cost, cards, water, loc = resolve(
            need, wave, policies, dead, crews, left, site, works)
        if best_score is not None and best_score[0:2] == (False, 0):
            lower_bound = (cost + (left - water) * 2) * 2 + len(fallen) * (6 if city else 1)
            if claims or lower_bound > best_score[2]:
                continue
        after = dead | fallen
        nxt = ()
        if waves > 1 and fire:
            heat = spread(fire, after, wind)
            nxt = tuple(threats(heat, after, works).items())
        future, path = (0, 0, 0), ()
        remaining = budget - cost - 2 * (left - water)
        if nxt and (not hard or remaining >= 0):
            future, path = best(wind, city, policies - fallen, after, cards, water, loc,
                                nxt, waves - 1, max(0, remaining), hard, works)
        loss = len(claims) + future[0]
        charge = cost + (left - water) * 2 + future[1]
        damage = len(fallen) + future[2]
        score = (charge > budget, loss, charge * 2 + damage * (6 if city else 1), damage, charge)
        if best_score is None or score < best_score:
            best_score = score
            # Keep the per-wave bills to check water before claims, including
            # which planned orders the company can still reach.
            best_plan = ((loss, charge, damage), ((wave, 2 * (left - water), cost),) + path)
            if not (loss or charge or damage):
                break
    return best_plan


def dispatch(board, *, firebreak=False, published=False):
    wind, waves, sparks = board.forecast
    need = threats({p: 2 for p in sparks.split()}, board.dead, board.works)
    reserve = 6 - len(board.policies) // 3
    if board.season == "original" and board.city and board.rnd == 5 and "B1" not in board.policies:
        # Reserve cash for the brigade and the two pre-inspection sales.
        reserve += 5
    if board.rnd == 7:
        reserve += max(0, 12 - len(board.policies))
    budget = max(0, min(board.limit * 2, board.cash - reserve))
    # In Crosswinds both strategies conserve cash in the third incident.
    # A break at A4 cuts the northbound route and cancels a later spark.
    civic = board.city and not (board.season == "crosswinds" and board.rnd == 3)

    def search(dead, demand, cap):
        args = (wind, civic, board.policies, dead, board.crews, board.limit, None,
                tuple(demand.items()), cap)
        (_, bill, _), plan = best(*args, budget, works=board.works)
        if bill > board.cash and not published:
            cash = board.cash
            for _, water, claims in plan:
                if water > cash:
                    # Give up the reserve and search again with the real
                    # purse as a hard limit on each water purchase.
                    _, plan = best(*args, board.cash, True, board.works)
                    break
                cash -= water + claims
                if cash < 0:  # This legal claim ends play before later orders.
                    break
        return tuple(wave for wave, _, _ in plan)

    # Optional forecast-aware comparison. C4 will ignite again in the west
    # wind. Beside an insured B3, let the uninsured yard go a round early.
    # Without demolition the crew still has to contain the eastbound fire.
    if (firebreak and board.season == "crosswinds" and board.rnd == 7
            and "B3" in board.policies and "C4" not in board.policies
            and set(need) == {"C4"}):
        if "X" in board.crews:
            return (Wave((("X", "C4"),)),)
        dead = board.dead | {"C4"}
        following = threats(spread({"C4"}, dead, wind), dead)
        return (Wave(),) + search(dead, following, waves - 1)

    return search(board.dead, need, waves)


def sales(board):
    if board.season == "crosswinds":
        # Delay the cheaper E2 sale for a deeper round-four hand. Leave the
        # western corridors open. Quote again if a fire has cut off a sale.
        target = (6, 8, 9, 10, 10, 10, 12, 12)[board.rnd - 1]
        count = min(2, board.cash, max(0, target - len(board.policies)))
        sparks = board.forecast[2].split()

        def quote(p):
            rank = CROSSWINDS_QUOTES.index(p) if p in CROSSWINDS_QUOTES else len(CROSSWINDS_QUOTES)
            return (p in sparks, rank, p)

        return sorted(board.quotes(), key=quote)[:count]
    if board.rnd <= 4:
        return ["D2", "D1 E4", "E5", "D4 E2"][board.rnd - 1].split()
    count = min(2, board.cash, max(0, (10 if board.rnd <= 6 else 12) - len(board.policies)))
    # Delay the cheaper policy for a deeper hand if firefighting is short.
    if (board.rnd == 7 and board.city and count == 2 and board.cash >= 4
            and len(board.dead) >= 6 and "I" in board.shop):
        count = 1
    risks = set(board.forecast[2].split())
    def priority(p):
        return (p in risks, p not in ("C1", "C2"), -VALUE[MAP[p]], p)
    return sorted(board.quotes(), key=priority)[:count]


def equipment(b):
    if b.season == "crosswinds":
        # An engine can cover C4 in the west wind. Hold the extra brigade
        # until the two adjoining districts are both exposed in round 7.
        item = {3: "R", 6: "H"}.get(b.rnd)
        return item if item and b.cash >= PRICE[item] else ""
    if b.rnd == 3:
        return "R"
    if b.rnd == 5 and b.cash >= 3:
        # With fewer than three policies left, any remaining brigade or engine
        # must surface next round, without needing to know its position.
        if len(b.remaining & SITES) < 3 and b.remaining.intersection("EB") and b.limit == 2:
            return ""
        return "H"
    if b.city and b.rnd in (6, 7):
        reserve = (12 - len(b.policies)) + (1 if b.rnd == 7 else 2)
        if "H" in b.shop and b.cash >= 3 + reserve:
            return "H"
        if "I" in b.shop and b.cash >= 5 + reserve:
            return "I"
    return ""


def play(seed, adaptive=None, city=False, limit=2, purchases=RH, dispatch_only=False,
         season="original", firebreak=False, published=False):
    game = City(seed, limit, city, season=season)
    # The printed priorities and sales are a replay of the original only.
    if adaptive is None:
        adaptive = season != "original"
    if season != "original" and (not adaptive or dispatch_only or published):
        raise ValueError("The published controls require the original season")
    if firebreak and season != "crosswinds":
        raise ValueError("The C4 firebreak comparison requires Crosswinds")
    while not game.result:
        rnd = game.rnd
        quotes = sales(game.board()) if adaptive else SALES[rnd - 1].split()
        if game.cash < len(quotes) or not set(quotes).issubset(game.board().quotes()):
            game.result = f"round {rnd} sales"
            break
        board = game.reveal(quotes)
        if season == "crosswinds" or ((adaptive or dispatch_only) and rnd >= 4):
            plan = dispatch(board, firebreak=firebreak, published=published)
        else:
            plan = scripted(board)
        if plan is None:
            game.result = f"round {rnd} water"
            break
        game.fire(plan, published=published)
        if not game.result:
            item = equipment(game.board()) if adaptive else purchases.get(rnd, "")
            game.equip(item)
    return game
