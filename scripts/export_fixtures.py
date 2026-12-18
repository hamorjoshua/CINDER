"""Refresh the browser replay cases from the Python reference player."""
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import player

fixtures = []
for seed, mode in [
    (0, "standard"), (0, "charter"), (3, "charter"),
    (1, "drought"), (22, "charter"), (9, "standard"),
]:
    game = player.play(seed, adaptive=True, city=mode == "charter",
                       limit=1 if mode == "drought" else 2)
    fixtures.append(dict(
        seed=seed, mode=mode, win=game.result == "win", cash=game.cash,
        dead=sorted(game.dead), rounds=game.log,
    ))

(ROOT / "test" / "fixtures.json").write_text(
    json.dumps(fixtures, indent=2) + "\n", encoding="utf-8",
)
