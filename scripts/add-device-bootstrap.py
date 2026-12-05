"""Install the arcade bootstraps and restore the intended Run from the Guy 2 stage."""
from pathlib import Path
import sys

game_root = Path(sys.argv[1])
games = sorted(game_root.glob("*/index.html"))
if len(games) != 13:
    raise SystemExit(f"Expected 13 original game exports, found {len(games)}")
old = b"<head>"
new = b'<head>\n  <script src="../../game-device.js?v=20261205-1813"></script>\n  <script src="../../game-audio.js?v=20261205-1813"></script>'
for game in games:
    data = game.read_bytes()
    if new in data[:1024]:
        continue
    if old not in data[:1024]:
        raise SystemExit(f"Unexpected game page format: {game}")
    patched = data.replace(old, new, 1)
    if game.parent.name == "run-from-the-guy-2":
        # Its project stores width 640 and its original itch page is 640×360,
        # but the bundled player was exported with a 480-pixel stage.
        settings = b'scaffolding.width = 480;\n      scaffolding.height = 360;\n      scaffolding.resizeMode = "dynamic-resize";'
        if data.count(settings) != 1:
            raise SystemExit(f"Unexpected Run from the Guy 2 stage: {game}")
        patched = patched.replace(settings, b'scaffolding.width = 640;\n      scaffolding.height = 360;\n      scaffolding.resizeMode = "preserve-ratio";', 1)
    game.write_bytes(patched)
