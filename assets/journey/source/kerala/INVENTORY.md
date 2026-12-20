# Kerala environment • pre-build inventory

Inspected 20 December 2026 in Blender 5.3.1, before scene changes. The MCP session had an unsaved scene with 42 objects, a 50 mm camera, a light, the default cube and a 38-mesh Palm Tree under an empty. No actions or road. The saved project contains the following separate Blender sources.

| Source | Objects | Cameras | Actions | Materials |
| --- | ---: | ---: | ---: | ---: |
| golden-ribbon | 5 | 1 | 1 | 1 |
| luxury-coach | 178 | 4 | 0 | 19 |
| Happiness_Touring_Bus_Master | 224 | 6 | 0 | 24 |
| opening-arch | 32 | 1 | 0 | 11 |
| garden | 15 | 0 | 0 | 8 |
| zedone_prepared | 48 | 0 | 0 | 53 |

The live journey is assembled in React Three Fiber. In metres, forward is −Z, ground −4, road centre 1 + 2.65 sin(0.166(d − 54)), half-width 4.65. Fixed paving covers d = 37–80 after 55% scroll. The actual animated satin surface comes from flight.ts and ribbon.ts. The 15-stop Hermite camera, aspect correction, pointer drift, vehicle turn, peeling ribbon and reception at d = 77 must remain in the web engine. Existing terrain uses one tea map with vertex tint and repeated flat palm groups, backed by valley.webp. The garden flattens after d = 68. Preserve that clearing.

## Supplied downloads

| File stem | Contents and use |
| --- | --- |
| rocky_terrain_2k | Blender material, JPG diffuse, GL normal and roughness EXRs, PNG displacement. Stones |
| moss_01_4k | 73-object Blender moss library with Geometry Nodes, strand atlas, alpha, GL normal and roughness. The atlas is for strands |
| sparse_grass_2k | Blender material, diffuse, GL normal, roughness, mask, displacement. Shoulder |
| aerial_grass_rock_2k | Blender material, diffuse, GL normal, roughness, displacement. Hills and lichen |
| brown_mud_leaves_01_2k | Blender material, diffuse, GL normal, roughness, displacement. Damp roadside |
| forrest_ground_01_2k | Blender material, diffuse, GL normal, roughness, displacement. Leaf litter |
| mossy_forest_4k | 4096 × 2048 OpenEXR environment, forest canopy |
| overcast_soil_2k | 2048 × 1024 OpenEXR environment, diffuse lighting |
| tropical-plants-pack-m02p | FBX imported successfully. 15 plants and display disc, 19 image files. 2 bananas, 3 palms, 6 ferns and 4 monstera. Separate textures need rebinding from sibling directory |
| flora_coconut_v102 | Blender library of 48 collections, 8 stages × 3 variants × 2 tiers. 378–12,008 proxy triangles, 1,998–265,488 hero. One mature FBX, glTF + BIN and OBJ + MTL with stem and crown maps |
| blenderkit-v3.21.12.261213 | GPL-2.0-or-later add-on per manifest, already active. No installation needed |

Poly Haven supplies the six material/model sets and two EXRs under [CC0](https://polyhaven.com/license), matched by asset names. [Tropical Plants Pack M02P](https://sketchfab.com/3d-models/tropical-plants-pack-m02p-2f093afb792742438f0f7ba7eaab90f0) by MozzarellaARC is CC Attribution. Retain author, source, license and adaptations with exports.

Peak&Tower Flora v1.0 license in the ZIP limits editable access to the designated licensee. Finished interactive use is permitted under its integration conditions. Keep editable assets private. BlenderKit API records identify Palm Tree by Jan Hecl (b549671d-9836-4f62-a269-1a3a85902247) and Grass by Mohammed Hossain (1f9b15c5-1ab0-445c-bc51-59d24dc5c4d9) as royalty_free. Only Palm Tree was loaded. Keep both out of the public asset library. No additional account access or purchases needed.
