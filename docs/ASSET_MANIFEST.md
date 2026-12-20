# Real-time scene assets

The live stage uses original project geometry and the following local assets. The visual work is representative. It should not be presented as a record of fleet availability or past events.

| Runtime | Source and purpose |
| --- | --- |
| `/journey/valley.webp` | Generated mountain panorama on the distant horizon. |
| `/journey/tea.webp` | Generated tileable canopy texture mapped over shaped hills and banks. |
| `/journey/grove.webp` | Generated transparent coconut grove atlas on instanced planes. |
| `/journey/opening-arch.glb`, `/journey/arch/*.webp` | Project-created ornate carved heritage arch, trailing vines and palm fronds from `assets/journey/opening-arch.blend`. Runtime uses slim 586 KB geometry GLB plus same-origin WebP PBR maps (warm honey sandstone albedos and tapered palm fronds, zero blob fetches). |
| `/journey/arch-backwaters.webp` | Representative Kerala backwaters golden-hour landscape (houseboat, coconut palms, sunrise, and water reflections) viewed through the opening heritage arch (`assets/journey/source/arch-backwaters.png`), fading seamlessly into the 3D Munnar valley on scroll. |
| `/journey/ui/leaf-tl.webp`, `/journey/ui/leaf-tr.webp`, `/journey/ui/leaf-bl.webp`, `/journey/ui/heritage-skyline.webp` | Representative opening-chapter decorative corner foliage and etched heritage skyline artwork (hills, Kerala houseboat, palms, Taj Mahal palace, Gateway arch and temple gopuram) extracted from the supplied `Happiness Projects – Homepage.html` reference artwork. Transparent RGBA master PNGs live in `assets/journey/source/ui/`; optimized runtime WebP derivatives live in `public/journey/ui/` (82.8 KB total). |
| `/story/studio.webp` | Generated plaster and light texture on the arcade wall and floor. |
| `/journey/zedone.glb` | Active Vehicles-chapter coach: user-supplied `Zedone.glb` prepared losslessly via `assets/journey/prepare_zedone.py` (`assets/journey/zedone_prepared.blend`, 14.11 MB, zero embedded images so `connect-src 'self'` CSP remains strict). Stray orphan wheel `prakash-Wheel.Bk.R.004` removed, front nose (`-Y`) aligned to `-X`, centered on road axis and grounded at `y = 0`. Styled at runtime in `src/components/journey/subjects.tsx` with pure glossy white clearcoat paint, sky-reflective laminated glass, flashing LED headlights/roof strobes, and radial lens flares. Representative vehicle model; catalogue remains authoritative for fleet availability and specs. |
| `/journey/luxury-coach.glb`, `/journey/coach/*.webp` | Project-created 12.00 m × 2.55 m × 3.55 m white luxury touring coach retained as alternate asset. Built in Blender 5.3.1 (`assets/journey/build_coach_master.py`, `assets/journey/Happiness_Touring_Bus_Master.blend`, plus `Happiness_Touring_Bus.glb`, `Happiness_Touring_Bus.fbx`, and 6 `1920×1080` studio renders in `assets/journey/renders/`). |
| `/story/coach.glb`, `/story/coach.webp` | Legacy project model retained for the older story route. Rebuild with `node scripts/build-coach.mjs`. |
| `/journey/supper.glb`, `/journey/trellis.glb` | Original Blender geometry and materials from `assets/journey/garden.blend`. Run `blender -b -t 2 -P assets/journey/build_garden.py` from the project root to regenerate. Save hand edits separately before regenerating. |
| Scene lighting | Three.js RoomEnvironment with generated PMREM, hemisphere and directional lights, local reception lamps and point sprites. Three.js is MIT licensed. |

Generated master PNGs are in `assets/journey/source`. The imagegen prompts are retained in [the texture brief](../assets/journey/texture-brief.md). WebP derivatives were encoded with Sharp at quality 88. The panorama retains its original width. The plant textures are 900 px wide.

## Earlier artwork and fallbacks

The original static compositions below are retained for review and for unsupported WebGL or asset-loading failures. In fallback mode, only a single service illustration is selected. The intermediate plates and concept ribbon export are outside the live rendering path.

The source PNGs live in `assets/journey/source/`. The runtime derivatives are WebP files in `public/journey/`. The supplied reference was used to guide composition and lighting. Each generated plate is an editorial illustration of the service, including the vehicle and reception scene.

| Plate | Source and direction | Portrait version |
| --- | --- | --- |
| Opening | `opening.png`. Warm ivory arcade, palm shadows, tropical garden and a sculptural champagne loop. | Independently composed `opening-portrait.png` with the loop below the text area. |
| Threshold | `threshold.png`. Camera passes through the opening arches into the Munnar horizon, with silk close to the lens. Edited using the opening and tours plates. | Subject-centered crop. |
| Tours | `tours.png`. Tea terraces and a winding satin path in golden dawn haze. | Subject-centered crop. |
| Road | `road-match.png`. Existing vehicle camera and landmarks retained from the vehicle plate. Satin lies along the asphalt and the minibus approaches from the bend. | Subject-centered crop. |
| Vehicles | `vehicles.png`. White passenger minibus on the tea estate road. | Independently recomposed `vehicles-portrait.png` shows the same unbranded reference vehicle with a complete silhouette. |
| Canopy | `canopy.png`. Silk peels up above a tropical road and reveals garden lights. | Subject-centered crop. |
| Events | `events.png`. Tropical reception design, with draped cloth, linen, jasmine and warm light by the water. | Subject-centered crop. |
| Closing | `closing.png`. Dusk backwaters and a restrained closing gold wave. | Subject-centered crop. |

`road.png` is the earlier generated road composition retained in source for future editorial work. The eight shipped scenes and the two independently composed portraits were produced using the built-in OpenAI image generation tool. The runtime contains no flattened reference UI. Generated scenes do not represent specific owned vehicles, venues or completed projects.

| Additional asset | Provenance and rights information |
| --- | --- |
| `assets/journey/golden-ribbon.blend` and `golden-ribbon.glb` | Project-created geometry, materials, cameras and shape-key animation. No third-party model, HDRI or embedded texture. See `build_ribbon.py` for reproducible export. |
| `assets/journey/ribbon-poses.json` | Control points for the initial Blender concept. The runtime uses its own parametric path. Export contains seven morph targets including opening idle deformation and one animation. |
| `public/brand/logo-mark-256.png` | Existing Happiness Projects artwork. Preserved from the repository. |
| Cormorant Garamond and Manrope | Existing local Fontsource packages. The installed packages contain SIL Open Font License 1.1 texts. |
| Dashboard and service media | Existing catalogue and administration media. The site uses the source's representative-image flag and photographer attribution where supplied. The earlier story plates and fallbacks are described in `story-assets.md`. |

Runtime derivatives use 1672 × 941 desktop plates and 540–690 px-wide portrait versions, compressed at WebP quality 80–82. The real-time stage requests the GLBs and texture maps together. The Blender source, GLB export and master PNGs stay outside the public path.
