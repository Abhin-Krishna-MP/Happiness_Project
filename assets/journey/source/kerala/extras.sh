#!/usr/bin/env bash
set -eu
K=assets/journey/source/kerala
W=public/journey/kerala
D=/tmp/ghats
for spec in ranges:1942x809:88 understory:1536x512:87 cocos:x1280:88 musa:896x:87 asphalt:1024x1024:90; do
  IFS=: read -r name resize quality <<<"$spec"
  if [[ ! -f "$W/$name.webp" ]]; then convert "$K/$name.png" -resize "$resize" -quality "$quality" "$W/$name.webp"; fi
  read -r width height < <(identify -format "%w %h\n" "$W/$name.webp")
  convert "$K/$name.png" -resize "$((width/4*4))x$((height/4*4))!" "$D/$name-ktx.png"
  "$D/pack/node_modules/basisu/bin/linux/x64/basisu" -ktx2 -mipmap -q 162 "$D/$name-ktx.png" -output_file "$K/ktx2/$name.ktx2"
done
