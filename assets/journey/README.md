# Happiness Projects — Luxury Touring Coach (3D Master Asset)

## Overview
High-fidelity 12.00 m × 2.55 m × 3.55 m white luxury touring coach built in **Blender 5.3.1** from the 9 supplied multi-angle & close-up reference sheets stored in `references/`.

> **Reference note:** `/mnt/data/IMG-20261219-WA0068.jpg` was not present in this environment. All 9 uploaded reference sheets were archived into `assets/journey/references/` and used as the authoritative specification. The rear fascia is an inferred coherent touring-coach design aligned with the orthographic rear views in those sheets. Front and rear emblems use a clean unbranded geometric circular motif to preserve visual fidelity without trademark infringement.

## Dimensions & Coordinate System
- **Overall Length:** `12.00 m` (`X = -6.00 m` front nose → `X = +6.00 m` rear tail)
- **Overall Width:** `2.55 m` (`Y = ±1.275 m`)
- **Overall Height:** `3.55 m` roof crown (`3.80 m` top of mid-roof HVAC pod)
- **Wheelbase:** `6.30 m` (front axle `X = -3.45 m`, rear axle `X = +2.85 m`)
- **Ground Clearance:** `0.28 m`
- **Wheel Diameter / Tyre Width:** `0.95 m` / `0.28 m` (single front, twin rear drive tyres)
- **Axis Convention:** `-X` front, `+X` rear, `+Z` up in Blender (`+Y` up in glTF/Three.js), ground at `0.00 m`

## Blender Collections (`Happiness_Touring_Bus_Master.blend`)
1. `01_CHASSIS` — Undertray, front/rear axle beams, inner wheel-well tubs, mud flaps
2. `02_MAIN_BODY` — Curved lofted pearl-white coach body with semicircular wheel-arch cutouts and tumblehome
3. `03_FRONT_FASCIA` — **Real 3D headlights** (housing, twin chrome projector shrouds, glowing white LED DRL halos, optic lenses, 3D amber turn-signal corner blocks, clear transparent outer lenses), fog lamps with chrome rings, smiling chrome grille bar, circular emblem badge, license plate, 5 amber roof markers
4. `04_WINDSHIELD_AND_GLASS` — Curved panoramic blue-black tinted windshield, gloss-black lower brow apron, upper sun strip, dual wipers
5. `05_SIDE_WINDOWS` — Signature S-curve sweeping black frame + **9 individual curved glass bay sections per side** with narrow dark structural mullions
6. `06_WHEELS_AND_TYRES` — Independently rotatable `Wheel_FL`, `Wheel_FR`, `Wheel_RL`, `Wheel_RR` assemblies with radial tyre profiles, inner twin rear tyres, steel brake rotors, deep-dish Alcoa-style rims, hub caps, and 10 real 3D chrome lug nuts each
7. `07_MIRRORS` — A-pillar gussets, curved swan-neck arms, beveled matte-black housings, reflective mirror glass
8. `08_SIDE_DETAILS` — Soft metallic panel seams, luggage latches, 4 amber side markers per side, rear engine side louver vents
9. `09_ROOF` — Streamlined mid-roof HVAC pod with 3 circular condenser fans + front & rear emergency roof hatches
10. `10_REAR` — Rounded rear window, symmetric L-shaped vertical LED taillights, louvered rear engine grille, circular emblem, license plate, diffuser, chrome exhaust tip, reflectors & markers
11. `11_INTERIOR` — Driver dashboard cowl, steering wheel, cabin floor, 11 rows of 2+2 touring coach seats with ivory headrests visible through tinted glazing
12. `12_LIGHTING` — Ground plane + 4 automotive softbox area lights
13. `13_CAMERAS` — 6 studio cameras (hero 3/4, direct front, orthographic side elevation, rear 3/4, front fascia close-up, wheel/side close-up)
14. `14_REFERENCES` — Primary reference sheet plane (`hide_render = True`)

## Key PBR Materials
- `CoachPaintWhite` — Gloss pearl white (`metallic 0.06`, `roughness 0.20`, `clearcoat 0.52`)
- `CoachTintedGlass` — Deep blue-black translucent glazing (`roughness 0.04`, `clearcoat 1.0`, `alpha 0.64`, `IOR 1.52`)
- `CoachClearLens` — Transparent headlight outer lens (`roughness 0.03`, `alpha 0.22`)
- `CoachGlossBlack`, `CoachPlasticDark`, `CoachPillarTrim`, `CoachPanelSeam`
- `CoachChrome`, `CoachMirrorGlass`, `CoachBrakeRotor`, `CoachAlloyRim`
- `CoachTyre` (with tread normal map), `CoachGrilleLouver` (with louver normal map), `CoachACFans`
- `CoachLEDWhite`, `CoachAmberMarker`, `CoachRedMarker`, `CoachFogLens`, `CoachTaillight`

## Deliverables & Reproduction
```sh
python3 assets/journey/build_coach_textures.py
/snap/bin/blender --background --python assets/journey/build_coach_master.py
```
- `assets/journey/Happiness_Touring_Bus_Master.blend` — Full editable Blender source
- `assets/journey/Happiness_Touring_Bus.glb` — Full GLB export with embedded PBR textures
- `assets/journey/Happiness_Touring_Bus.fbx` — FBX interchange export with embedded textures
- `public/journey/luxury-coach.glb` — Slim mesh-only runtime GLB paired with same-origin WebP maps in `public/journey/coach/` (zero `blob:` fetches, keeping `next.config.ts` CSP strict)
- `assets/journey/renders/01..06_*.png` — Six `1920×1080` studio renders (AgX color management)
