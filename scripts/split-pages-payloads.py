"""Externalize oversized inline game payloads for Cloudflare Pages.

Keep the loader and data in their original order. Only how the same data is
delivered changes: smaller JavaScript files call the original decode routine.
"""
import json
from pathlib import Path
import re
import sys

site = Path(sys.argv[1])
asset_limit = 25 * 1024**2
batch_limit = 8 * 1024**2
chunk = re.compile(rb'<script data="([^"]+)"[^>]*>decodeChunk\((\d+)\);?</script>')

for page in sorted((site / "games").glob("*/index.html")):
    if page.stat().st_size <= asset_limit:
        continue
    raw = page.read_bytes()
    records = list(chunk.finditer(raw))
    if not records:
        raise SystemExit(f"No recognizable inline game payload in {page}")
    old_call = b'base85decode(document.currentScript.getAttribute("data"), projectDecodeBuffer, projectDecodeIndex);'
    head = raw[:records[0].start()]
    tail = raw[records[-1].end():]
    assert head.count(old_call) == 1 and head.count(b"const decodeChunk = (size) =>") == 1, page
    assert head.count(b"document.currentScript.remove();") == 1, page
    assert all(not raw[a.end():b.start()].strip() for a, b in zip(records, records[1:])), page
    size = re.search(rb'new Uint8Array\(buffer, 0, (\d+)\)', tail)
    assert size and sum(int(m[2]) for m in records) == int(size[1]), page
    head = head.replace(b"const decodeChunk = (size) =>", b"const decodeChunk = (size, encoded) =>")
    head = head.replace(old_call, b"base85decode(encoded, projectDecodeBuffer, projectDecodeIndex);")
    head = head.replace(b"document.currentScript.remove();", b"")
    tags = []
    batch = bytearray()

    def flush():
        if batch:
            name = f"arcade-payload-{len(tags)+1:02}.js"
            (page.parent / name).write_bytes(batch)
            tags.append(f'  <script src="{name}"></script>\n'.encode())
            batch.clear()

    for record in records:
        encoded = json.dumps(record[1].decode("ascii")).encode()
        row = b"decodeChunk(" + record[2] + b"," + encoded + b");\n"
        if len(batch) + len(row) > batch_limit:
            flush()
        batch.extend(row)
    flush()
    page.write_bytes(head + b"".join(tags) + tail)
    print(f"{page.parent.name}: kept original loader, moved data into {len(tags)} files")

assets = [path for path in site.rglob("*") if path.is_file()]
for path in assets:
    if path.stat().st_size > asset_limit:
        raise SystemExit(f"Exceeds Cloudflare Pages asset size: {path}")
if len(assets) > 20000:
    raise SystemExit(f"Exceeds Cloudflare Pages free-plan file count: {len(assets)}")
print(f"Cloudflare Pages build: {len(assets)} assets; all within size limit")
