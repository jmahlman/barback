#!/bin/sh
# Renders the installed-app icons from public/icon.svg. Rerun after changing it.
# Needs rsvg-convert (librsvg: `brew install librsvg`) and ImageMagick.
#
#   icon-*.png       the rounded icon as drawn, for browsers and desktops
#   maskable-*.png   a full square: Android crops it to the phone's own shape,
#                    so the glass sits in the middle where any crop keeps it
#   apple-touch-icon a full square too: iOS rounds the corners itself, and
#                    shows black wherever an icon is transparent
set -e
cd "$(dirname "$0")/.."
out=public/icons
mkdir -p "$out"
square="$(mktemp -t barback-icon).svg"
sed 's/ rx="14"//' public/icon.svg > "$square"
for size in 192 512; do
  rsvg-convert -w "$size" -h "$size" public/icon.svg -o "$out/icon-$size.png"
  rsvg-convert -w "$size" -h "$size" "$square" -o "$out/maskable-$size.png"
done
rsvg-convert -w 180 -h 180 "$square" -o "$out/apple-touch-icon.png"

# iOS launch screens: what an installed Barback shows while it starts, instead
# of plain white. iOS only uses one whose size matches the device exactly, so
# there is one per screen size (portrait), in points and pixel density.
# Keep in sync with the list in src/app/layout.tsx.
launch="$out/launch"
mkdir -p "$launch"
glass="$(mktemp -t barback-glass).png"
rsvg-convert -w 384 -h 384 public/icon.svg -o "$glass"
for spec in 375x667x2 375x812x3 390x844x3 393x852x3 402x874x3 414x896x2 414x896x3 \
            428x926x3 430x932x3 440x956x3 768x1024x2 820x1180x2 834x1194x2 1024x1366x2; do
  w=${spec%%x*}; rest=${spec#*x}; h=${rest%%x*}; r=${rest#*x}
  magick -size "$((w * r))x$((h * r))" xc:"#0b0a0c" \
    \( "$glass" -resize "$((96 * r))x$((96 * r))" \) -gravity center -composite \
    -strip "$launch/launch-${w}x${h}@${r}x.png"
done
rm -f "$glass" "$square"
echo "Wrote $(ls "$out"/*.png | wc -l | tr -d ' ') icons and $(ls "$launch" | wc -l | tr -d ' ') launch screens to $out/"
