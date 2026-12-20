#!/usr/bin/env bash
set -eu
K=assets/journey/source/kerala
D=/tmp/ghats
W=public/journey/kerala
mkdir -p "$K/meshopt"
for name in nursery distant banks reception; do
  # Keep named prototype transforms. Preserve repeating texture coordinates.
  for target in "$W" "$K/meshopt"; do
    options=()
    if [[ "$target" == "$K/meshopt" ]]; then options=(-cc -ce ext); fi
    "$D/pack/node_modules/.bin/gltfpack" -i "$D/$name.glb" -o "$target/$name.glb" -kn -kv -vtf -vp 16 "${options[@]}"
  done
done
