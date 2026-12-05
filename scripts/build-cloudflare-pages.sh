#!/usr/bin/env bash
# Assemble the same static arcade published by the GitHub Pages build.
set -euo pipefail
cd "$(dirname "$0")/.."
[[ ! -e site ]] || { echo "Remove the existing site directory before building." >&2; exit 1; }
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
GITHUB_SERVER_URL=https://github.com
GITHUB_REPOSITORY=ItsMeChristian5129/itsmechristian-arcade

curl --fail --show-error --silent --location --retry 2 "$GITHUB_SERVER_URL/$GITHUB_REPOSITORY/releases/download/arcade-v1/ItsMeChristian-Arcade.zip" --output "$tmp/arcade.zip"
echo "8d0b96a0a0d00748e166e6ee330ca012e65f406e72cd4d2a5460492e63c98865  $tmp/arcade.zip" | sha256sum -c -
unzip -q "$tmp/arcade.zip" -d site
curl --fail --show-error --silent --location --retry 2 "$GITHUB_SERVER_URL/$GITHUB_REPOSITORY/releases/download/arcade-v2/ItsMeChristian-Arcade-Update.zip" --output "$tmp/arcade-update.zip"
echo "6e7758d15aa273a751cd4873175fd6ae6210850ca5d212d2c1623b6e64c21f0d  $tmp/arcade-update.zip" | sha256sum -c -
unzip -oq "$tmp/arcade-update.zip" -d site
# Restore fonts referenced separately by the original game projects.
while read -r game upload hash; do
  dest="site/games/$game/assets/$hash.ttf"
  curl --fail --show-error --silent --location --retry 2 "https://html-classic.itch.zone/html/$upload/assets/$hash.ttf" --output "$dest"
  echo "$hash  $dest" | md5sum -c -
done <<'FONTS'
circle-battles-beta 16261895 56a75fee1aa037b0299d6c3cdb2a8d36
super-falling-cubes-2-demo 20011993 e0008b580192405f144f2cb595100969
ultra-blobs-1v1 19131522 e0008b580192405f144f2cb595100969
weapon-ball-battles-the-remake 17947249 3fdf812eb0b8b2568d2f733e61e724b8
FONTS
cp -a arcade-title-overlay/. site/
python3 scripts/add-device-bootstrap.py site/games
test -s site/titles/ultra-blobs-1v1.webp
# Include a release marker so the public site can be verified after caching.
printf '%s\n' "${CF_PAGES_COMMIT_SHA:-$(git rev-parse HEAD)}" > site/build-revision.txt
test "$(find site/games -path '*/assets/project.json' | wc -l)" -eq 6
test -f site/index.html
test "$(find site/games -mindepth 2 -maxdepth 2 -name index.html | wc -l)" -eq 13
python3 scripts/split-pages-payloads.py site
