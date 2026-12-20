# Monsoon • Kerala

Open **Kerala.blend** in Blender 5.3 or later. The initial frame is the approach to the bend. Press F12 to render it. Use rendered shading to inspect leaf opacity, wet patches and the atmospheric pass. Solid mode shows the supporting mesh for each cutout. The timeline spans frames 1–251 at 24 fps. Frame 76 is the Tours descent and 121 is the vehicle approach. Frame 141 matches the Vehicles stop.

The file was built from a read-only snapshot of the user's unsaved MCP scene. The original camera, cube and light are in the hidden reference collection. The source palm collection is reused as a private instance. The new camera samples the site's desktop 16∶10 pose including vertical field of view. The animated road samples the original 169 × 29 textile grid for every frame. The app remains authoritative for pointer drift, portrait framing and scroll. The bus, arch, reception and interface are still assembled by the app. The Blender study isolates the environment and road.

## Editing

- Unhide **01 | Nursery** temporarily to edit the shared meshes at the origin. Hide it again before rendering. Leaf, blade and trunk atlas coordinates are in build.py. Soft-tip motion uses shape keys. The app uses weighted vertex displacement with independent phases and honours pause.
- In **02 | Procedural groves**, select a scatter carrier and open Geometry Nodes. Its individual points are editable in Edit Mode. Size and Spin are point attributes. Each species has a Scale multiplier. The seeded spacing and terrain projection are computed in build.py before instancing. Regenerate the points after changing the terrain. Manually moved Blender instances do not automatically sync to the website.
- **03 | Laterite and high ranges** contains the ground, guard rail, curved botanical cutouts and cyclorama. The bank stores grass coverage, contact shading and hillside blend in RGB. A second UV set follows the hill face. Fine grass, moss and root detail use separate projections, with colour-driven bump in Cycles. Plant cutouts are composed for the supplied forward camera. Large viewpoint changes can expose their edges.
- **04 | Journey** carries the animated camera and road. **05 | Private hero palms** holds licensed models for the local scene. The original live scene and all existing .blend files remain separate.

The roadside grass instances and cutout strips have been removed. The hidden nursery retains the grass templates for independent reuse. The soil surface still has fine meadow texture and the rock face uses a separate slope projection.

## Website files

The [web directory](../../../../public/journey/kerala) contains three quantized mesh-only GLBs, 12 WebP textures and a deterministic layout. Use the included kerala.tsx, rain.ts and related journey components to assign the materials. A generic GLB viewer will show untextured geometry. The site loads the GLBs and maps from its own origin. The compressed alternatives in meshopt and ktx2 are for deployments with suitable decoders. The existing site policy limits WebAssembly and worker loading. No policy was relaxed.

| Asset | Material assignment |
| --- | --- |
| nursery.glb, distant.glb | leaves.webp with vertex tint, threshold alpha, double-sided. Boulder uses cliff.webp |
| banks.glb / Bank | laterite, meadow, blades, cliff, rough and normal maps |
| banks.glb / Guard | leaves atlas, vertex tint |
| banks.glb / WildGinger, Malabar, Musa | understory, cocos, musa cutouts respectively |
| Existing silk and paving | asphalt and normal maps with projected grove, sky and wetness |
| Horizon | ranges.webp and the retained grove.webp groups |

## Regeneration

The packed project and deployed assets work without the staging folder. The scripts are production sources for this checkout. Work on a copy before regenerating since build.py writes Kerala.blend and groves.json.

1. From the project root, stage the supplied material ZIPs, tropical FBX pack and Flora ZIP under /tmp/ghats with original relative paths. Place the two HDRIs two levels above the project root as supplied. Use a private copy of the live source with its Palm Tree collection as /tmp/ghats/original.blend. A snapshot is present in the current session. No scripts from downloads need to run.
2. Install gltfpack 1.3.0 and basisu 1.16.3 into /tmp/ghats/pack. The shell scripts use ImageMagick and the Linux x64 encoder. Run the commands below from the Next.js project. Replace blender with a Blender 5.3 binary if needed.

```sh
K=assets/journey/source/kerala
node --import tsx "$K/route.ts"
bash "$K/textures.sh"
bash "$K/extras.sh"
bash "$K/grass.sh"
blender -b --factory-startup --disable-autoexec --python-exit-code 1 /tmp/ghats/original.blend -P "$K/build.py"
bash "$K/pack.sh"
node "$K/audit.mjs"
CLOSEUP=1 RES=84 SAMPLES=12 blender -b --factory-startup --disable-autoexec "$K/Kerala.blend" -P "$K/preview.py"
```

The [inventory](INVENTORY.md) records the licensing review. See [image sources](manifest.md), [attribution](ATTRIBUTION.md) and [comparison](../../../../docs/qa/kerala/index.html).
