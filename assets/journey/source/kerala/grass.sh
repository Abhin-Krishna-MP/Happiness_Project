#!/usr/bin/env bash
set -eu
K=assets/journey/source/kerala
D=/tmp/ghats
W=public/journey/kerala
# Keep detail in the slope texture, reduce bright yellow grass saturation.
convert "$K/cliff.png" -resize 1248 -quality 89 "$W/cliff.webp"
convert "$K/blades.png" -resize 1024 -modulate 86,63,100 -quality 87 "$W/blades.webp"
for name in cliff blades; do
 convert "$W/$name.webp" "$D/$name.png"
 "$D/pack/node_modules/basisu/bin/linux/x64/basisu" -ktx2 -mipmap -q 171 "$D/$name.png" -output_file "$K/ktx2/$name.ktx2"
done
