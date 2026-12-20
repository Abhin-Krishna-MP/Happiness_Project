#!/usr/bin/env bash
set -eu
K=assets/journey/source/kerala
W=public/journey/kerala
D=/tmp/ghats
T=$D/textures
mkdir -p "$K/ktx2" "$W"
# Build 2k cutout atlas with a separate tile for each species.
node "$K/spray.cjs" > "$D/spray.svg"
convert -background none "$D/spray.svg" -resize '768x768!' "$D/spray.png"
convert -size 2048x2048 xc:none \
 \( "$T/T_MZRa_Palm_B08a_BC.png" -resize '1024x1024!' \) -geometry +0+0 -composite \
 \( "$T/T_MZRa_Banana_B09a_BC.png" -resize '1024x1024!' \) -geometry +1024+0 -composite \
 \( "$T/T_MZRa_Fern_B053_BC.png" -resize '512x1024!' \) -geometry +0+1024 -composite \
 \( "$T/MI_MZRa_Monstera_B07a1_BC.png" -resize '512x512!' \) -geometry +512+1024 -composite \
 \( "$T/T_MZRa_Banana_B09_BC.png" -resize '512x512!' \) -geometry +512+1536 -composite \
 "$D/spray.png" -geometry +1024+1024 -composite \
 \( "$T/rocky_terrain_diff_2k.jpg" -resize '256x768!' -modulate 121,48,100 \) -geometry +1792+1024 -composite \
 \( "$T/aerial_grass_rock_diff_2k.jpg" -resize '768x256!' -modulate 105,64,106 \) -geometry +1024+1792 -composite \
 \( -size 256x256 xc:white \) -geometry +1792+1792 -composite \
 -depth 8 PNG32:"$D/leaves.png"
convert "$T/brown_mud_leaves_01_diff_2k.jpg" "$T/forrest_ground_01_diff_2k.jpg" -define compose:args=36 -compose blend -composite -resize 1024 -channel RGB -evaluate Multiply 1.21 +channel -channel R -evaluate Multiply 1.38 +channel -channel B -evaluate Multiply .84 +channel "$D/laterite.png"
convert "$T/sparse_grass_diff_2k.jpg" "$T/aerial_grass_rock_diff_2k.jpg" -define compose:args=24 -compose blend -composite -resize 1024 -modulate 94,94,112 "$D/meadow.png"
convert "$T/brown_mud_leaves_01_nor_gl_2k.exr" -set colorspace sRGB -resize 512 -depth 8 "$D/normal.png"
convert "$T/brown_mud_leaves_01_rough_2k.exr" -set colorspace sRGB -resize 512 -depth 8 "$D/rough.png"
for n in leaves laterite meadow normal rough; do
 convert "$D/$n.png" -quality 86 "$W/$n.webp"
 args=()
 case "$n" in normal|rough) args=(-linear -uastc);; esac
 "$D/pack/node_modules/basisu/bin/linux/x64/basisu" -ktx2 -mipmap -q 180 "${args[@]}" "$D/$n.png" -output_file "$K/ktx2/$n.ktx2"
done
