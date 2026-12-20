# The Golden Journey · real-time verification

## What changed

The first homepage used prepared stills with a translucent ribbon between them. The live path now mounts one React Three Fiber canvas and keeps the same indexed surface throughout the trip.

Blender MCP inspected the local scene. Blender 5.3.1 ran the furniture and trellis exports in an isolated background session. Playwright MCP navigated to the local homepage, and isolated Chrome contexts ran the regression checks. Context7 supplied Three.js material documentation. Existing scene concepts, earlier test results and unused composition plates are retained separately.

## Prototype and render checks

[Initial mesh study](qa/realtime/ribbon-prototype.jpg) · [Desktop](qa/realtime/desktop.jpg) · [Portrait](qa/realtime/portrait.jpg)

Before integrating the new scenery, the camera and satin mesh were tested against a neutral grid. The sequence covered the loop, extension, winding path, road, lift, canopy and closing pose. The camera returned to the hills after the closing pose. Browser review identified blown highlights, a pinched bend, a white material export, washed-out distant foliage and excessive coverage as the road rose. The passes that followed revised the bank angle, lighting, Blender node materials, foliage and lateral peel.

| Viewport | Scroll samples |
|---|---|
| [1440 × 900](qa/realtime/1440x900/) | 16 |
| [1920 × 1080](qa/realtime/1920x1080/) | 16 |
| [390 × 844](qa/realtime/390x844/) | 16 |
| [360 × 800](qa/realtime/360x800/) | 16 |
| [768 × 1024](qa/realtime/768x1024/) | 8 |

The 16 positions are 0, 6, 12, 17, 22, 30, 38, 43, 48, 56, 64, 70, 76, 84, 92 and 100 percent. The script compares the canvas DOM object at each stop, checks for overflow, reverses and jumps through the timeline and opens Munnar's package panel. Screenshot names encode the percentage. The other files in `docs/qa` predate the real-time implementation.

## Interaction and accessibility

- Tested chapter navigation, keyboard rotation, the pause control, portrait resizing, the estimator, tour hotspots and mobile taps.
- Checked the tour, vehicle and event request payloads with intercepted local HTTP responses. The tour exercise simulated a validation error, then a retry with the same idempotency key. The script checks loading, reference display, Escape dismissal, focus restoration and scroll position. No real customer request was sent.
- Exercised the reduced-motion media preference, failed horizon loading, a failed mobile illustration and unavailable WebGL. Fixed a duplicate fallback key and added a context capability check before mounting the renderer. [Fallback capture](qa/realtime/reduced-motion-fallback.jpg)
- Browser checks cover selected keyboard paths and visual inspection. A screen reader and a physical touch device were unavailable.

## Performance

The first test under concurrent screenshot load averaged about one animation callback per second in SwiftShader. A software renderer now draws fewer pixels during motion, restores detail at rest and omits multisampling. HTML controls retain native resolution. The live path shares instanced foliage and table geometry and stops rendering while the document is hidden. The sky draws after opaque surfaces.

In a separate production Chrome run at 1440 × 900, the [isolated sample](qa/realtime/isolated.json) recorded 173 animation intervals over approximately 9.5 seconds. The average was 18.1 fps and the 95th percentile interval was 117 ms. The first WebGL-ready marker arrived about 1.17 seconds after navigation began. The JavaScript heap sample was about 27 MiB. The recorded LCP in that file includes later title changes during programmatic scroll, so it is unsuitable as a startup measurement. Concurrent and isolated runs had different load. These measurements cannot establish a hardware GPU frame rate or isolate the gain from a particular optimization.

The RTX 2050 and mobile hardware remain unverified. The environment provided SwiftShader software rendering. The distant panorama and instanced palm textures provide scenery at depth. Furniture, terrain, the arcade, coach, road and fabric use geometry. The coach is an illustrative model. The booking catalogue remains the source of specifications and availability.

## Opening heritage arch update (2026-12-19)

- Replaced the plain extruded arcade cutout with a carved South-Indian heritage sandstone arch built in Blender 5.3.1 (`assets/journey/build_arch.py`, `assets/journey/build_arch_textures.py`, `assets/journey/opening-arch.blend`).
- Added slim mesh-only runtime export (`public/journey/opening-arch.glb`, 586 KB) paired with 20 same-origin WebP PBR maps (`public/journey/arch/*.webp`, 572 KB) loaded via `useTexture` so `connect-src 'self'` remains strict with zero `blob:` CSP violations and zero console errors.
- Aligned the veranda wall cutout (`ARCH_X = 3.61`, `ARCH_RADIUS = 1.65`, `ARCH_SPRING_Y = 3.89`, `ARCH_BASE_Y = -0.02`, `ARCH_FRONT_Z = 2.52`), wall plaster UV span (`ClampToEdgeWrapping` with zero seam streaks), recessed plaster wall depth (`0.40 m`) so the ribbon can physically weave behind the arch pillars/shoulder, and opening camera framing (`flight[0]` and `flight[2]`) in `src/components/journey/landscape.tsx`, `src/components/journey/flight.ts`, `src/components/journey/ribbon.ts`, and `src/components/journey/satin.tsx`.
- Reshaped the opening golden ribbon into a single continuous arc-length follow-the-leader silk rail (`railCurve`) with parallel-transport width framing in `src/components/journey/flight.ts` and `src/components/journey/ribbon.ts`. At `p = 0` both ends stay hidden behind the arch (left end tucked behind the left pilaster, right end tucked behind the upper-right arch shoulder) with the thicker pleated satin width (`openWidth ≈ 0.46–0.69`). On scroll (`0%` → `19%`) the leading end rotates over the upper-right shoulder and dives dead-center straight through the opening while the trailing end follows the exact same path behind it, blending unchanged into Tours (`22%`).
- Matched the opening homepage UI (`src/components/journey/journey.tsx`, `src/components/journey/journey.css`, `public/journey/fonts/*.woff2`) to the provided `Happiness Projects – Homepage.html` design spec while preserving the live 3D carved arch, thick follow-the-leader golden ribbon, and interactive enquiry/catalogue wiring: self-hosted `Playfair Display`, `Jost`, and `Yellowtail` fonts (`font-src 'self'` unchanged), exact staggered `Explore` / `Beyond` / rotated gold `the Journey` headline + curve swoosh SVG, exact pill navbar, gold-rimmed `Enquire` & dual-tone `Book Now` buttons, 3-segment bottom progress bar, and exact WhatsApp/Phone/Bot FAB SVGs.
- Verified live WebGL renders across `1440×900` (`0%`, `30%`), `1920×1080`, `768×1024`, and `390×844` with `0` console/page errors, plus `npm run typecheck` and `npm test` (63 passed, 38 DB-dependent skipped).

## Exact corner foliage & heritage skyline update (2026-12-20)

- Extracted transparent RGBA master PNGs (`assets/journey/source/ui/{leaf-tl,leaf-tr,leaf-bl,heritage-skyline}.png`) and optimized WebP derivatives (`public/journey/ui/*.webp`, `82.8 KB` total) from the clean `1600×900` embedded artwork in `Happiness Projects – Homepage.html`, removing the `Book Now` and bottom pill bar shadows and keeping both curved prows of the Kerala houseboat plus all etched monument details intact.
- Replaced the old procedural corner leaves (`palm-soft.webp`, `palm-corner.webp`, `monstera-leaf.webp` removed from `public/journey/ui/`) and hand-coded `<svg className="gj-skyline">` in `src/components/journey/journey.tsx` and `src/components/journey/journey.css` with exact aspect-ratio placement (`leaf-bl` and `heritage-skyline` hidden cleanly on portrait/mobile).
- Verified `npm run typecheck` and `npm test` (`63` passed, `38` DB-dependent skipped), plus live Playwright WebGL captures against `http://127.0.0.1:3100/` at `1440×900` (`0%` and `30%` confirming clean fade-out on scroll), `1920×1080`, `768×1024`, and `390×844` with `0` console/page errors.
- Updated the floating top pill menu in `src/components/journey/journey.tsx` to `Tours | Vehicles | Events`, mapping directly to the `tours`, `vehicles`, and `events` chapters (with the logo returning to `opening`). Removed the delayed `color` transition on `.gj-top-nav button` in `src/components/journey/journey.css` so the active emerald pill label switches straight to `#fff` without a dark-on-dark frame during scroll transitions. Re-verified `1440×900` (`0%`, `30%`) and `390×844` with `0` console/page errors.

## Exact reference visual parity update (2026-12-20)

- Added representative Kerala backwaters golden-hour portal scene (`assets/journey/source/arch-backwaters.png` -> `public/journey/arch-backwaters.webp`) framed inside the opening heritage arch (`src/components/journey/landscape.tsx`), dissolving cleanly (`p = 0.08` -> `0.185`) as the camera flies through into the 3D Munnar valley.
- Warmed the carved sandstone arch albedos (`public/journey/arch/*_albedo.webp`) and rebuilt tapered `palm_frond.webp`, removed the horizontal floor seam across the left backdrop and top portrait gap by extending the plaster wall (`arcade()` hole geometry + soft alpha-faded arch floor patch), and tuned opening camera framing (`flight[0]`).
- Reshaped `railCurve` (`src/components/journey/flight.ts`) so the 24k metallic gold satin ribbon (`src/components/journey/ribbon.ts`, `src/components/journey/satin.tsx`) sweeps cleanly in front of both pillars and tucks behind the upper-right arch ring with zero protruding cut edge.
- Updated the opening UI (`src/components/journey/journey.tsx`, `src/components/journey/journey.css`): `Home | Fleet | Services | Contact` pill navbar (`Home` active on opening), tapered golden brush swoosh beneath `the Journey`, seamless `heritage-skyline` ground blend, and `01 TOURS` progress bar with gold dot + centered `02 VEHICLES` and `03 EVENTS`.
- Verified live WebGL renders via headless Chrome CDP against `http://127.0.0.1:3000/` at `1440×900` (`0%`, `30%`, `56%`, `84%`, `100%`), `1920×1080` (`0%`), and `390×844` (`0%`) with `0` console/page errors, plus `npm run typecheck` and `npm test` (`63` passed, `38` DB-dependent skipped).

## Luxury touring coach 3D reconstruction & swap (2026-12-20)

- Built `assets/journey/Happiness_Touring_Bus_Master.blend` (`12.00 m × 2.55 m × 3.55 m`, 14 exact Blender collections `01_CHASSIS`..`14_REFERENCES`) via `assets/journey/build_coach_textures.py` and `assets/journey/build_coach_master.py` in Blender 5.3.1, informed by the 9 supplied reference sheets archived in `assets/journey/references/` (documented that `/mnt/data/IMG-20261219-WA0068.jpg` was absent and the rear fascia is inferred coherently).
- Includes real 3D headlight assemblies (dark cavity, twin chrome projector barrels, glowing white LED DRL halos, convex optic lenses, contoured amber corner lens, transparent outer cover lens), 9 individual multi-row conformal panoramic glass panes per side (eliminating mid-belly poke-through), swan-neck side mirrors, dual rear tyres, brake rotors, Alcoa-style rims with 10 real 3D chrome lug nuts, HVAC roof pod, rear engine louver grilles, symmetric L-shaped LED taillights, and interior dashboard/steering wheel/11 rows of 2+2 seats.
- Exported `assets/journey/Happiness_Touring_Bus.glb`, `assets/journey/Happiness_Touring_Bus.fbx`, slim mesh-only `public/journey/luxury-coach.glb` (`1.07 MB`) + 13 same-origin WebP PBR maps (`public/journey/coach/*.webp`, `242 KB`), 6 `1920×1080` AgX studio renders (`assets/journey/renders/01..06_*.png`), and `assets/journey/README.md`.
- Replaced the legacy van inside `src/components/journey/subjects.tsx` (`Coach`) with `/journey/luxury-coach.glb`, grounded flush on the road plane (`ground - 0.046`), with deterministic scroll-driven wheel rotation and strict `connect-src 'self'` CSP preserved (zero `blob:` fetches).
- Verified `1440×900` (`49%`, `56%`, `62%`) and `390×844` (`56%`) live WebGL renders against `http://127.0.0.1:3100/` with `0` console/page errors, plus `npm run typecheck` and `npm test` (`63` passed, `38` DB-dependent skipped).
- Refined live coach presentation in `src/components/journey/subjects.tsx`: bumped scale to `0.80 - compact * 0.10`, brightened clearcoat body paint (`#ffffff`, `clearcoat: 0.85`, subtle white fill sheen), mapped sky-reflection laminated blue-teal gradients onto all curved `CoachTintedGlass` panes, removed the bleeding interior point light, and added a deterministic/pause-aware double-flash LED headlight animation with pulsing radial flares, a forward `SpotLight` road wash, and feathered volumetric cones (`alphaMap`). Verified `1440×900` (`49%`, `56%`) with `0` console/page errors plus `npm run typecheck` and `npm test` (`63` passed, `38` DB-dependent skipped).

## User-supplied Zedone.glb integration (2026-12-20)

- Prepared `/home/abhin-krishna-m-p/Downloads/Zedone.glb` in Blender 5.3.1 via `assets/journey/prepare_zedone.py` (`assets/journey/zedone_prepared.blend` → `public/journey/zedone.glb`, `14.11 MB` lossless geometry with zero embedded textures so `connect-src 'self'` CSP remains strict). Removed stray orphan mesh `prakash-Wheel.Bk.R.004`, rotated front nose (`-Y`) to `-X`, centered on road axis, and grounded tyre bottoms strictly at `y = 0`.
- Integrated `/journey/zedone.glb` in `src/components/journey/subjects.tsx` (`Coach`) at commanding road scale (`0.76 - compact * 0.10`), grounded flush at `ground - 0.046`, with radiant pure-white clearcoat paint (`zedone color`, `roof.001`), sky-reflective laminated blue-teal glass (`fake glass`, `door window`), chrome wheel caps, glowing red taillights, pause-aware double-flash LED headlights/roof strobes, pulsing radial flares, and a forward `SpotLight` road wash (removed geometric beam cones for clean photorealism).
- Verified `npm run typecheck`, `npm test` (`63` passed, `38` DB-dependent skipped), and live Playwright WebGL captures against `http://127.0.0.1:3100/` at `1440×900` (`49%`, `56%`, `62%`) and `390×844` (`56%`) with `0` console/page errors.
- Measured exact projector bulb vertex centers inside `Sphere.001` (`zedone_prepared.blend`), mirrored the single-sided `Sphere.001` headlight cluster onto the driver-side bumper pocket in `src/components/journey/subjects.tsx`, and locked 6 tight pulsing radial flares (`±Z` symmetric) dead-center on all 3 projector lenses per side. Re-verified `1440×900` (`49%`, `56%`, `62%`) and `390×844` (`56%`) with `0` console/page errors, plus `npm run typecheck` and `npm test` (`63` passed, `38` DB-dependent skipped).

## Reproduce locally

Use Node.js with Playwright available. Set `HP_PLAYWRIGHT` to its module path when it is installed outside the project and `HP_CHROME` to a compatible browser executable when needed. The script permits only a loopback server.

```sh
npm run typecheck
npm test
npm run build
npm run start -- --hostname 127.0.0.1 --port 3183