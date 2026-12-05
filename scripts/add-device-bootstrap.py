"""Install the arcade input-mode bootstrap before the original runtime starts."""
from pathlib import Path
import sys

game_root = Path(sys.argv[1])
games = sorted(game_root.glob("*/index.html"))
if len(games) != 13:
    raise SystemExit(f"Expected 13 original game exports, found {len(games)}")
old = b"<head>"
new = b'<head>\n  <script src="../../game-device.js"></script>'
for game in games:
    data = game.read_bytes()
    if new in data[:1024]:
        continue
    if old not in data[:1024]:
        raise SystemExit(f"Unexpected game page format: {game}")
    game.write_bytes(data.replace(old, new, 1))
