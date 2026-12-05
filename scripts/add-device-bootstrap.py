"""Prepare the original games with arcade bootstraps and their own tab icons."""
from base64 import b64encode
import json
from pathlib import Path
import re
import sys

game_root = Path(sys.argv[1])
site = game_root.parent
games = sorted(game_root.glob("*/index.html"))
catalog = site / "games.js"
prefix, suffix = "window.ARCADE_GAMES = ", ";\n"
text = catalog.read_text()
if not text.startswith(prefix) or not text.endswith(suffix):
    raise SystemExit("Unexpected arcade catalog format")
entries = json.loads(text[len(prefix):-len(suffix)])
items = {entry["slug"]: entry for entry in entries}
if len(games) != 13 or set(items) != {game.parent.name for game in games}:
    raise SystemExit("Game pages do not match the arcade catalog")

blobs = "ultra-blobs-1v1"
for slug, item in items.items():
    if not re.fullmatch(r"covers/[a-z0-9-]+\.(png|jpeg|svg)", item["cover"]):
        raise SystemExit(f"Unexpected cover path: {slug}")
    if not (site / item["cover"]).is_file():
        raise SystemExit(f"Missing cover: {slug}")

def crop_view(source, target, mime, width, height, top, trimmed_height):
    """Make a clipped view without changing the original cover art."""
    pixels = b64encode(source.read_bytes()).decode("ascii")
    target.write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" '
        f'width="{width}" height="{trimmed_height}" viewBox="0 {top} {width} {trimmed_height}">'
        f'<image width="{width}" height="{height}" xlink:href="data:{mime};base64,{pixels}"/>'
        '</svg>\n'
    )

crop_view(site / "covers/ultra-blobs-1v1.png", site / "covers/ultra-blobs-1v1-trim.svg",
          "image/png", 315, 250, 20, 210)
crop_view(site / "backdrops/ultra-blobs-1v1.webp", site / "backdrops/ultra-blobs-1v1-trim.svg",
          "image/webp", 224, 178, 14, 150)
items[blobs]["cover"] = "covers/ultra-blobs-1v1-trim.svg"
catalog.write_text(prefix + json.dumps(entries, ensure_ascii=False, indent=2) + suffix)

old = b"<head>"
boot = b'  <script src="../../game-device.js?v=20261205-1813"></script>\n  <script src="../../game-audio.js?v=20261205-1813"></script>'
old_icon = re.compile(rb"""<link\b[^>]*\brel\s*=\s*['"](?:shortcut icon|icon|apple-touch-icon(?:-precomposed)?)['"][^>]*>""", re.I)
for game in games:
    data = game.read_bytes()
    head, end, body = data.partition(b"</head>")
    slug = game.parent.name
    icon = "tab-icons/ultra-blobs-1v1.png" if slug == blobs else items[slug]["cover"]
    if not (site / icon).is_file():
        raise SystemExit(f"Missing tab icon: {icon}")
    mime = "image/png" if icon.endswith(".png") else "image/jpeg"
    href = f"../../{icon}?v=cover-tabs-1"
    links = (
        f'  <link rel="icon" type="{mime}" href="{href}">\n'
        f'  <link rel="apple-touch-icon" href="{href}">'
    ).encode("ascii")
    if boot in head[:1024] and links in head[:1024]:
        continue
    if old not in head[:1024] or not end:
        raise SystemExit(f"Unexpected game page format: {game}")
    head = old_icon.sub(b"", head)
    patched = head.replace(old, old + b"\n" + links + b"\n" + boot, 1) + end + body
    if slug == "run-from-the-guy-2":
        # Keep the game's intended 640×360 stage instead of letting the host
        # viewport overwrite its coordinates.
        settings = b'scaffolding.width = 480;\n      scaffolding.height = 360;\n      scaffolding.resizeMode = "dynamic-resize";'
        if data.count(settings) != 1:
            raise SystemExit(f"Unexpected Run from the Guy 2 stage: {game}")
        patched = patched.replace(settings, b'scaffolding.width = 640;\n      scaffolding.height = 360;\n      scaffolding.resizeMode = "preserve-ratio";', 1)
    game.write_bytes(patched)
